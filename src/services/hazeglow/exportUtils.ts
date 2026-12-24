import {
  ArrayBufferTarget as Mp4ArrayBufferTarget,
  Muxer as Mp4Muxer,
} from "mp4-muxer";
import {
  ArrayBufferTarget as WebmArrayBufferTarget,
  Muxer as WebmMuxer,
} from "webm-muxer";
import { parseConfig, type GradientConfig } from "./config";
import { encodeConfig } from "./encode";
import { createRenderer } from "./renderer";
import {
  IMAGE_FORMAT_OPTIONS,
  estimateHazeglowVideoBitrate,
  type HazeglowImageFormat,
  type HazeglowVideoFormat,
  type HazeglowVideoFps,
  type HazeglowVideoQuality,
} from "./studioPresets";

export function formatHazeglowJson(config: GradientConfig): string {
  return JSON.stringify(config, null, 2);
}

export function formatHazeglowReactSnippet(config: GradientConfig): string {
  const json = JSON.stringify(config, null, 2)
    .split("\n")
    .map((line, i) => (i === 0 ? line : `  ${line}`))
    .join("\n");
  return `import { Hazeglow, type GradientConfig } from "hazeglow";

const config: GradientConfig = ${json};

export function GradientBackground() {
  return (
    <div style={{ position: "relative", width: "100%", height: "480px" }}>
      <Hazeglow config={config} />
    </div>
  );
}`;
}

export function buildHazeglowShareUrl(config: GradientConfig): string {
  const encoded = encodeConfig(config);
  if (typeof window === "undefined") {
    return `#c=${encoded}`;
  }
  try {
    const url = new URL(window.location.href);
    url.hash = `c=${encoded}`;
    return url.toString();
  } catch {
    return `#c=${encoded}`;
  }
}

export function parseHazeglowImportInput(raw: string): GradientConfig {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed) {
    throw new Error("Paste a JSON config or a share link first.");
  }
  if (trimmed.length > 65_536) {
    throw new Error("Config input is too large.");
  }

  // Check if it looks like a share link or #c=... / ?c=...
  const hashMatch = trimmed.match(/(?:^|[?#&])c=([A-Za-z0-9_-]+)/);
  if (hashMatch && hashMatch[1]) {
    const b64 = hashMatch[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (ch) => ch.charCodeAt(0));
    const jsonText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid share link config.");
    }
    return parseConfig(parsed);
  }

  const parsedJson = JSON.parse(trimmed);
  if (!parsedJson || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
    throw new Error("Config must be a JSON object.");
  }
  return parseConfig(parsedJson);
}

export async function renderHazeglowToCanvas(
  config: GradientConfig,
  width: number,
  height: number,
  time = 0
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  const w = Math.max(16, Math.round(width));
  const h = Math.max(16, Math.round(height));
  canvas.width = w;
  canvas.height = h;

  const renderer = createRenderer(canvas, {
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    initialConfig: config,
  });
  if (!renderer) {
    throw new Error("WebGL2 is unavailable in this browser.");
  }

  try {
    const ok = await renderer.ready;
    if (!ok) {
      throw new Error("WebGL2 GPU shader failed to initialize.");
    }
    if (Math.max(w, h) > renderer.maxSize) {
      throw new Error(`This GPU supports at most ${renderer.maxSize}px per side.`);
    }
    renderer.resize(w, h);
    renderer.render(config, time);
    await renderer.waitFrameDone();
    return canvas;
  } finally {
    renderer.dispose();
  }
}

export async function exportHazeglowImageBlob(
  config: GradientConfig,
  width: number,
  height: number,
  time = 0,
  options?: { format?: HazeglowImageFormat; quality?: number }
): Promise<{ blob: Blob; ext: string; mimeType: string }> {
  const format = options?.format ?? "png";
  const formatMeta =
    IMAGE_FORMAT_OPTIONS.find((item) => item.value === format) ?? IMAGE_FORMAT_OPTIONS[0];
  const quality =
    format === "png"
      ? undefined
      : Math.min(1, Math.max(0.1, options?.quality ?? 0.98));

  const canvas = await renderHazeglowToCanvas(config, width, height, time);
  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(b);
          } else {
            reject(
              new Error(
                `Could not encode ${formatMeta.label} at ${width}×${height}. Try a smaller size or another format.`
              )
            );
          }
        },
        formatMeta.mime,
        quality
      );
    });
    return {
      blob,
      ext: formatMeta.ext,
      mimeType: blob.type || formatMeta.mime,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function exportHazeglowPngBlob(
  config: GradientConfig,
  width: number,
  height: number,
  time = 0
): Promise<Blob> {
  const res = await exportHazeglowImageBlob(config, width, height, time, { format: "png" });
  return res.blob;
}

export async function renderHazeglowThumbnailDataUrl(
  config: GradientConfig,
  width = 160,
  height = 120,
  time = 0
): Promise<string> {
  const canvas = await renderHazeglowToCanvas(config, width, height, time);
  try {
    return canvas.toDataURL("image/png");
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

interface WebCodecsCandidate {
  container: "mp4" | "webm";
  codec: string;
  mp4Codec?: "avc" | "hevc" | "vp9" | "av1";
  webmCodec?: "V_VP9" | "V_AV1";
  mimeType: string;
  codecLabel: string;
  needsAvcFormat?: boolean;
  needsHevcFormat?: boolean;
}

interface ResolvedEncoderPlan {
  candidate: WebCodecsCandidate;
  config: VideoEncoderConfig;
  bitrate: number;
  hardwareAccelerated: boolean;
}

function buildWebCodecsCandidates(
  width: number,
  height: number,
  preferredFormat: HazeglowVideoFormat,
  preferFastSoftware: boolean
): WebCodecsCandidate[] {
  const maxDim = Math.max(width, height);
  const pixels = width * height;
  const is8k = pixels > 3840 * 2160 * 1.2 || maxDim > 4096;
  const is4k = !is8k && (pixels > 1920 * 1080 * 1.2 || maxDim > 2560);

  const mp4Candidates: WebCodecsCandidate[] = is8k
    ? preferFastSoftware
      ? [
          { container: "mp4", codec: "avc1.64003D", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 6.1", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.64003C", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 6.0", needsAvcFormat: true },
          { container: "mp4", codec: "vp09.00.60.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L6.0" },
          { container: "mp4", codec: "hvc1.1.6.L180.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L6.0", needsHevcFormat: true },
          { container: "mp4", codec: "av01.0.16M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L6.0" },
          { container: "mp4", codec: "av01.0.13M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L5.1" },
        ]
      : [
          { container: "mp4", codec: "hvc1.1.6.L180.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L6.0", needsHevcFormat: true },
          { container: "mp4", codec: "hev1.1.6.L180.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L6.0", needsHevcFormat: true },
          { container: "mp4", codec: "av01.0.16M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L6.0" },
          { container: "mp4", codec: "av01.0.13M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L5.1" },
          { container: "mp4", codec: "avc1.64003D", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 6.1", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.64003C", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 6.0", needsAvcFormat: true },
          { container: "mp4", codec: "vp09.00.60.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L6.0" },
        ]
    : is4k
      ? [
          { container: "mp4", codec: "avc1.640034", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 5.2", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.640033", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 5.1", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.640032", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 5.0", needsAvcFormat: true },
          { container: "mp4", codec: "hvc1.1.6.L153.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L5.1", needsHevcFormat: true },
          { container: "mp4", codec: "av01.0.12M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L5.0" },
          { container: "mp4", codec: "av01.0.09M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L4.1" },
          { container: "mp4", codec: "vp09.00.51.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L5.1" },
        ]
      : [
          { container: "mp4", codec: "avc1.64002A", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 4.2", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.640028", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 4.0", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.4D402A", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 Main 4.2", needsAvcFormat: true },
          { container: "mp4", codec: "av01.0.08M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L4.0" },
          { container: "mp4", codec: "vp09.00.41.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L4.1" },
        ];

  const webmCandidates: WebCodecsCandidate[] = is8k
    ? preferFastSoftware
      ? [
          { container: "webm", codec: "vp09.00.60.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L6.0" },
          { container: "webm", codec: "vp09.00.52.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.2" },
          { container: "webm", codec: "vp09.00.51.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.1" },
          { container: "webm", codec: "av01.0.16M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L6.0" },
          { container: "webm", codec: "av01.0.13M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L5.1" },
        ]
      : [
          { container: "webm", codec: "vp09.00.60.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L6.0" },
          { container: "webm", codec: "av01.0.16M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L6.0" },
          { container: "webm", codec: "av01.0.13M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L5.1" },
          { container: "webm", codec: "vp09.00.52.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.2" },
          { container: "webm", codec: "vp09.00.51.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.1" },
        ]
    : is4k
      ? [
          { container: "webm", codec: "vp09.00.51.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.1" },
          { container: "webm", codec: "vp09.00.50.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.0" },
          { container: "webm", codec: "av01.0.12M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L5.0" },
          { container: "webm", codec: "av01.0.09M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L4.1" },
        ]
      : [
          { container: "webm", codec: "vp09.00.41.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L4.1" },
          { container: "webm", codec: "vp09.00.40.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L4.0" },
          { container: "webm", codec: "av01.0.08M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L4.0" },
        ];

  if (preferredFormat === "mp4") return [...mp4Candidates, ...webmCandidates];
  if (preferredFormat === "webm") return [...webmCandidates, ...mp4Candidates];
  // Auto: MP4 first for universal playback (QuickTime/Windows/Premiere/Phones); WebM fallback for 8K software
  return preferFastSoftware && is8k
    ? [...mp4Candidates.slice(0, 2), ...webmCandidates, ...mp4Candidates.slice(2)]
    : [...mp4Candidates, ...webmCandidates];
}

async function resolveWebCodecsPlan(
  width: number,
  height: number,
  fps: HazeglowVideoFps,
  targetBitrate: number,
  preferredFormat: HazeglowVideoFormat
): Promise<ResolvedEncoderPlan | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
    return null;
  }

  const hwPasses: Array<{ accel: HardwareAcceleration; preferFastSoftware: boolean; scales: number[] }> = [
    { accel: "prefer-hardware", preferFastSoftware: false, scales: [1, 0.78, 0.6] },
    { accel: "prefer-software", preferFastSoftware: true, scales: [1, 0.78, 0.6, 0.45] },
  ];

  for (const pass of hwPasses) {
    const candidates = buildWebCodecsCandidates(
      width,
      height,
      preferredFormat,
      pass.preferFastSoftware
    );

    for (const candidate of candidates) {
      for (const scale of pass.scales) {
        const bps = Math.max(8_000_000, Math.round((targetBitrate * scale) / 100_000) * 100_000);
        const cfg: VideoEncoderConfig = {
          codec: candidate.codec,
          width,
          height,
          bitrate: bps,
          framerate: fps,
          latencyMode: "quality",
          bitrateMode: "variable",
          hardwareAcceleration: pass.accel,
          ...(candidate.needsAvcFormat ? { avc: { format: "avc" } } : {}),
          ...(candidate.needsHevcFormat ? { hevc: { format: "hevc" } } : {}),
        };

        try {
          const support = await VideoEncoder.isConfigSupported(cfg);
          if (support.supported && support.config) {
            const actualBitrate = support.config.bitrate ?? bps;
            return {
              candidate,
              config: { ...cfg, ...support.config },
              bitrate: actualBitrate,
              hardwareAccelerated: pass.accel === "prefer-hardware",
            };
          }
        } catch {
          // Try next codec/bitrate combination
        }
      }
    }
  }

  return null;
}

async function exportWithWebCodecs(
  config: GradientConfig,
  renderer: ReturnType<typeof createRenderer>,
  canvas: HTMLCanvasElement,
  params: {
    width: number;
    height: number;
    seconds: number;
    startTime: number;
    fps: HazeglowVideoFps;
    quality: HazeglowVideoQuality;
    format: HazeglowVideoFormat;
    onProgress?: (fraction: number) => void;
    onStatus?: (label: string) => void;
    signal?: AbortSignal;
  }
): Promise<{
  blob: Blob;
  ext: "mp4" | "webm";
  mimeType: string;
  bitrate: number;
  fps: HazeglowVideoFps;
  codecLabel: string;
  engine: "webcodecs";
} | null> {
  if (!renderer) return null;

  const { width, height, seconds, startTime, fps, quality, format, onProgress, onStatus, signal } =
    params;

  const targetBitrate = estimateHazeglowVideoBitrate(width, height, fps, quality);
  const plan = await resolveWebCodecsPlan(width, height, fps, targetBitrate, format);
  if (!plan) return null;

  const { candidate, config: encoderConfig, bitrate } = plan;
  const pixels = width * height;
  const is8k = pixels > 3840 * 2160 * 1.2 || Math.max(width, height) > 4096;
  const is4k = !is8k && (pixels > 1920 * 1080 * 1.2 || Math.max(width, height) > 2560);
  const maxQueue = is8k ? 1 : is4k ? 2 : 4;
  const totalFrames = Math.max(1, Math.round(seconds * fps));
  const frameDurationUs = Math.round(1_000_000 / fps);
  const keyFrameInterval = Math.max(fps, fps * 2);
  const mbps = (bitrate / 1_000_000).toFixed(0);
  const accelTag = plan.hardwareAccelerated ? "GPU" : "CPU";

  let mp4Muxer: Mp4Muxer<Mp4ArrayBufferTarget> | null = null;
  let mp4Target: Mp4ArrayBufferTarget | null = null;
  let webmMuxer: WebmMuxer<WebmArrayBufferTarget> | null = null;
  let webmTarget: WebmArrayBufferTarget | null = null;

  if (candidate.container === "mp4" && candidate.mp4Codec) {
    mp4Target = new Mp4ArrayBufferTarget();
    mp4Muxer = new Mp4Muxer({
      target: mp4Target,
      video: {
        codec: candidate.mp4Codec,
        width,
        height,
        frameRate: fps,
      },
      fastStart: "in-memory",
    });
  } else {
    webmTarget = new WebmArrayBufferTarget();
    webmMuxer = new WebmMuxer({
      target: webmTarget,
      type: "webm",
      video: {
        codec: candidate.webmCodec ?? "V_VP9",
        width,
        height,
        frameRate: fps,
      },
    });
  }

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        if (mp4Muxer) {
          mp4Muxer.addVideoChunk(chunk, meta);
        } else if (webmMuxer) {
          webmMuxer.addVideoChunk(chunk, meta);
        }
      } catch (err) {
        encoderError = err instanceof Error ? err : new Error("Container muxing failed.");
      }
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err || "Video encoder error."));
    },
  });

  try {
    encoder.configure(encoderConfig);
  } catch {
    try {
      encoder.close();
    } catch {
      // ignore
    }
    return null;
  }

  try {
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) {
        throw new DOMException("Video export cancelled", "AbortError");
      }
      if (encoderError) throw encoderError;

      // Backpressure so RAM never balloons with uncompressed 4K/8K frames
      while (encoder.encodeQueueSize > maxQueue) {
        if (signal?.aborted) {
          throw new DOMException("Video export cancelled", "AbortError");
        }
        if (encoderError) throw encoderError;
        await new Promise((r) => setTimeout(r, 8));
      }

      const t = startTime + (frame / fps) * config.speed;
      renderer.render(config, t);
      await renderer.waitFrameDone(signal);

      if (signal?.aborted) {
        throw new DOMException("Video export cancelled", "AbortError");
      }
      if (encoderError) throw encoderError;

      const timestampUs = Math.round((frame * 1_000_000) / fps);
      const videoFrame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: frameDurationUs,
        alpha: "discard",
      });

      try {
        const isKey = frame === 0 || frame % keyFrameInterval === 0;
        encoder.encode(videoFrame, { keyFrame: isKey });
      } finally {
        videoFrame.close();
      }

      onProgress?.((frame + 1) / totalFrames);
      onStatus?.(
        `${candidate.codecLabel} · ${accelTag} · ${width}×${height} · ${fps} fps · ~${mbps} Mbps · Frame ${frame + 1}/${totalFrames}`
      );

      // Yield to browser event loop so progress bar & Cancel stay responsive
      await new Promise((r) => setTimeout(r, is8k ? 4 : 0));
    }

    onStatus?.(
      `Finalizing ${candidate.container.toUpperCase()} · ${candidate.codecLabel} · ${width}×${height}...`
    );
    await encoder.flush();
    if (encoderError) throw encoderError;

    if (signal?.aborted) {
      throw new DOMException("Video export cancelled", "AbortError");
    }

    if (mp4Muxer && mp4Target) {
      mp4Muxer.finalize();
      const blob = new Blob([mp4Target.buffer], { type: "video/mp4" });
      return {
        blob,
        ext: "mp4",
        mimeType: "video/mp4",
        bitrate,
        fps,
        codecLabel: candidate.codecLabel,
        engine: "webcodecs",
      };
    }

    if (webmMuxer && webmTarget) {
      webmMuxer.finalize();
      const blob = new Blob([webmTarget.buffer], { type: "video/webm" });
      return {
        blob,
        ext: "webm",
        mimeType: "video/webm",
        bitrate,
        fps,
        codecLabel: candidate.codecLabel,
        engine: "webcodecs",
      };
    }

    return null;
  } finally {
    try {
      if (encoder.state !== "closed") encoder.close();
    } catch {
      // ignore close errors on abort
    }
  }
}

// Legacy MediaRecorder fallback only if WebCodecs is completely unavailable
interface VideoMimeChoice {
  mimeType: string;
  ext: "mp4" | "webm";
  codecLabel: string;
}

function pickSupportedVideoMime(
  width: number,
  height: number,
  preferredFormat: HazeglowVideoFormat
): VideoMimeChoice {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video rendering is not supported in this browser.");
  }

  const maxDim = Math.max(width, height);
  const pixels = width * height;
  const is8k = pixels > 3840 * 2160 * 1.2 || maxDim > 4096;
  const is4k = !is8k && (pixels > 1920 * 1080 * 1.2 || maxDim > 2560);

  const mp4Candidates: VideoMimeChoice[] = is8k
    ? [
        { mimeType: "video/mp4;codecs=avc1.64003D", ext: "mp4", codecLabel: "H.264 High 6.1" },
        { mimeType: "video/mp4;codecs=avc1.64003C", ext: "mp4", codecLabel: "H.264 High 6.0" },
        { mimeType: "video/mp4;codecs=av01.0.16M.08", ext: "mp4", codecLabel: "AV1" },
        { mimeType: "video/mp4;codecs=vp09.00.60.08", ext: "mp4", codecLabel: "VP9" },
        { mimeType: "video/mp4", ext: "mp4", codecLabel: "MP4" },
      ]
    : is4k
      ? [
          { mimeType: "video/mp4;codecs=avc1.640034", ext: "mp4", codecLabel: "H.264 High 5.2" },
          { mimeType: "video/mp4;codecs=avc1.640033", ext: "mp4", codecLabel: "H.264 High 5.1" },
          { mimeType: "video/mp4;codecs=vp09.00.51.08", ext: "mp4", codecLabel: "VP9" },
          { mimeType: "video/mp4", ext: "mp4", codecLabel: "MP4" },
        ]
      : [
          { mimeType: "video/mp4;codecs=avc1.64002A", ext: "mp4", codecLabel: "H.264 High 4.2" },
          { mimeType: "video/mp4;codecs=avc1.640028", ext: "mp4", codecLabel: "H.264 High 4.0" },
          { mimeType: "video/mp4", ext: "mp4", codecLabel: "MP4" },
        ];

  const webmCandidates: VideoMimeChoice[] = is8k
    ? [
        { mimeType: "video/webm;codecs=vp09.00.60.08", ext: "webm", codecLabel: "VP9 L6.0" },
        { mimeType: "video/webm;codecs=vp09.00.52.08", ext: "webm", codecLabel: "VP9 L5.2" },
        { mimeType: "video/webm;codecs=vp9", ext: "webm", codecLabel: "VP9" },
        { mimeType: "video/webm", ext: "webm", codecLabel: "WebM" },
      ]
    : is4k
      ? [
          { mimeType: "video/webm;codecs=vp09.00.51.08", ext: "webm", codecLabel: "VP9 L5.1" },
          { mimeType: "video/webm;codecs=vp9", ext: "webm", codecLabel: "VP9" },
          { mimeType: "video/webm", ext: "webm", codecLabel: "WebM" },
        ]
      : [
          { mimeType: "video/webm;codecs=vp09.00.41.08", ext: "webm", codecLabel: "VP9 L4.1" },
          { mimeType: "video/webm;codecs=vp9", ext: "webm", codecLabel: "VP9" },
          { mimeType: "video/webm", ext: "webm", codecLabel: "WebM" },
        ];

  const ordered =
    preferredFormat === "webm"
      ? [...webmCandidates, ...mp4Candidates]
      : [...mp4Candidates, ...webmCandidates];

  for (const candidate of ordered) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) return candidate;
  }
  return { mimeType: "", ext: "webm", codecLabel: "WebM" };
}

function createMediaRecorderWithRetry(
  stream: MediaStream,
  mimeType: string,
  targetBitrate: number
): { recorder: MediaRecorder; actualBitrate: number } {
  const scales = [1, 0.75, 0.5, 0.35];
  let lastError: unknown;
  for (const scale of scales) {
    const bps = Math.max(8_000_000, Math.round((targetBitrate * scale) / 100_000) * 100_000);
    try {
      const options: MediaRecorderOptions = mimeType
        ? { mimeType, videoBitsPerSecond: bps }
        : { videoBitsPerSecond: bps };
      return { recorder: new MediaRecorder(stream, options), actualBitrate: bps };
    } catch (err) {
      lastError = err;
    }
  }
  try {
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    return { recorder, actualBitrate: targetBitrate };
  } catch (err) {
    throw lastError ?? err ?? new Error("Could not initialize video encoder.");
  }
}

export async function exportHazeglowVideoBlob(
  config: GradientConfig,
  options: {
    width: number;
    height: number;
    seconds: number;
    startTime: number;
    quality?: HazeglowVideoQuality;
    fps?: HazeglowVideoFps;
    format?: HazeglowVideoFormat;
    onProgress?: (fraction: number) => void;
    onStatus?: (label: string) => void;
    signal?: AbortSignal;
  }
): Promise<{
  blob: Blob;
  ext: "mp4" | "webm";
  mimeType: string;
  bitrate: number;
  fps: HazeglowVideoFps;
  codecLabel: string;
  engine: "webcodecs" | "mediarecorder";
}> {
  const {
    width,
    height,
    seconds,
    startTime,
    quality = "ultra",
    fps = 30,
    format = "auto",
    onProgress,
    onStatus,
    signal,
  } = options;

  if (config.motion === "none") {
    throw new Error("Pick a motion mode to export video.");
  }

  const evenW = Math.max(16, Math.floor(width / 2) * 2);
  const evenH = Math.max(16, Math.floor(height / 2) * 2);
  const canvas = document.createElement("canvas");
  canvas.width = evenW;
  canvas.height = evenH;

  const renderer = createRenderer(canvas, {
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    initialConfig: config,
  });
  if (!renderer) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error("WebGL2 is unavailable in this browser.");
  }

  let stream: MediaStream | null = null;
  let attachedToDom = false;

  try {
    const ok = await renderer.ready;
    if (!ok) {
      throw new Error("WebGL2 GPU shader failed to initialize.");
    }
    if (Math.max(evenW, evenH) > renderer.maxSize) {
      throw new Error(`This GPU renders at most ${renderer.maxSize}px on a side.`);
    }

    renderer.resize(evenW, evenH);
    renderer.render(config, startTime);
    await renderer.waitFrameDone(signal);
    if (signal?.aborted) {
      throw new DOMException("Video export cancelled", "AbortError");
    }

    // 1) Primary Path: True offline frame-by-frame WebCodecs rendering (1:1 pixel resolution, zero dropped frames)
    const rendered = await exportWithWebCodecs(config, renderer, canvas, {
      width: evenW,
      height: evenH,
      seconds,
      startTime,
      fps,
      quality,
      format,
      onProgress,
      onStatus,
      signal,
    });
    if (rendered) {
      return rendered;
    }

    // 2) Fallback Path: Legacy MediaRecorder (only when WebCodecs cannot encode this resolution/browser)
    canvas.style.position = "fixed";
    canvas.style.left = "-99999px";
    canvas.style.top = "0";
    canvas.style.width = `${evenW}px`;
    canvas.style.height = `${evenH}px`;
    canvas.style.opacity = "0.001";
    canvas.style.pointerEvents = "none";
    document.body.appendChild(canvas);
    attachedToDom = true;

    const { mimeType, ext, codecLabel } = pickSupportedVideoMime(evenW, evenH, format);
    const targetBitrate = estimateHazeglowVideoBitrate(evenW, evenH, fps, quality);

    const probeStream = canvas.captureStream(0);
    const probeTrack = probeStream.getVideoTracks()[0] as
      | (MediaStreamTrack & { requestFrame?: () => void })
      | undefined;
    const useManualFrame = typeof probeTrack?.requestFrame === "function";
    if (useManualFrame) {
      stream = probeStream;
    } else {
      probeStream.getTracks().forEach((t) => t.stop());
      stream = canvas.captureStream(fps);
    }

    const videoTrack = stream.getVideoTracks()[0] as
      | (MediaStreamTrack & { requestFrame?: () => void })
      | undefined;
    const { recorder, actualBitrate } = createMediaRecorderWithRetry(stream, mimeType, targetBitrate);
    const mbps = (actualBitrate / 1_000_000).toFixed(0);
    const totalFrames = Math.max(1, Math.round(seconds * fps));
    const frameDurationMs = 1000 / fps;

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        if (signal?.aborted) {
          reject(new DOMException("Video export cancelled", "AbortError"));
          return;
        }
        resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "video/webm" }));
      };
      recorder.onerror = () => reject(new Error("Video encoding failed."));
    });
    // Prevent unhandled promise rejection if abort/error occurs before awaiting donePromise
    donePromise.catch(() => {});

    recorder.start(500);
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) {
        if (recorder.state !== "inactive") recorder.stop();
        throw new DOMException("Video export cancelled", "AbortError");
      }
      const frameStart = performance.now();
      const t = startTime + (frame / fps) * config.speed;
      renderer.render(config, t);
      await renderer.waitFrameDone(signal);
      if (signal?.aborted) {
        if (recorder.state !== "inactive") recorder.stop();
        throw new DOMException("Video export cancelled", "AbortError");
      }
      if (useManualFrame && typeof videoTrack?.requestFrame === "function") {
        videoTrack.requestFrame();
      }
      onProgress?.((frame + 1) / totalFrames);
      onStatus?.(
        `${codecLabel} · Legacy · ${evenW}×${evenH} · ${fps} fps · ~${mbps} Mbps · Frame ${frame + 1}/${totalFrames}`
      );
      const elapsed = performance.now() - frameStart;
      await new Promise((r) => setTimeout(r, Math.max(12, Math.round(frameDurationMs - elapsed))));
    }

    await new Promise((r) => setTimeout(r, Math.max(32, Math.round(frameDurationMs))));
    if (recorder.state === "recording") {
      try {
        recorder.requestData();
      } catch {
        // ignore
      }
      await new Promise((r) => setTimeout(r, 0));
      recorder.stop();
    }

    const blob = await donePromise;
    return {
      blob,
      ext,
      mimeType: blob.type || mimeType || "video/webm",
      bitrate: actualBitrate,
      fps,
      codecLabel,
      engine: "mediarecorder",
    };
  } finally {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    renderer.dispose();
    if (attachedToDom && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}
