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
  const url = new URL(window.location.href);
  url.hash = `c=${encoded}`;
  return url.toString();
}

export function parseHazeglowImportInput(raw: string): GradientConfig {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Paste a JSON config or a share link first.");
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
    renderer.flush();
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
    throw new Error("Video recording is not supported in this browser.");
  }

  const maxDim = Math.max(width, height);
  const pixels = width * height;
  const is8k = pixels > 3840 * 2160 * 1.2 || maxDim > 4096;
  const is4k = !is8k && (pixels > 1920 * 1080 * 1.2 || maxDim > 2560);

  const mp4Candidates: VideoMimeChoice[] = is8k
    ? [
        { mimeType: "video/mp4;codecs=av01.0.16M.08", ext: "mp4", codecLabel: "AV1" },
        { mimeType: "video/mp4;codecs=av01.0.13M.08", ext: "mp4", codecLabel: "AV1" },
        { mimeType: "video/mp4;codecs=avc1.64003D", ext: "mp4", codecLabel: "H.264 High 6.1" },
        { mimeType: "video/mp4;codecs=avc1.64003C", ext: "mp4", codecLabel: "H.264 High 6.0" },
        { mimeType: "video/mp4;codecs=vp09.00.60.08", ext: "mp4", codecLabel: "VP9" },
        { mimeType: "video/mp4;codecs=av01", ext: "mp4", codecLabel: "AV1" },
        { mimeType: "video/mp4;codecs=avc1.640034", ext: "mp4", codecLabel: "H.264 High 5.2" },
        { mimeType: "video/mp4;codecs=avc1.640033", ext: "mp4", codecLabel: "H.264 High 5.1" },
        { mimeType: "video/mp4", ext: "mp4", codecLabel: "MP4" },
      ]
    : is4k
      ? [
          { mimeType: "video/mp4;codecs=avc1.640034", ext: "mp4", codecLabel: "H.264 High 5.2" },
          { mimeType: "video/mp4;codecs=avc1.640033", ext: "mp4", codecLabel: "H.264 High 5.1" },
          { mimeType: "video/mp4;codecs=avc1.640032", ext: "mp4", codecLabel: "H.264 High 5.0" },
          { mimeType: "video/mp4;codecs=av01.0.12M.08", ext: "mp4", codecLabel: "AV1" },
          { mimeType: "video/mp4;codecs=av01.0.09M.08", ext: "mp4", codecLabel: "AV1" },
          { mimeType: "video/mp4;codecs=vp09.00.51.08", ext: "mp4", codecLabel: "VP9" },
          { mimeType: "video/mp4;codecs=avc1.64002A", ext: "mp4", codecLabel: "H.264 High 4.2" },
          { mimeType: "video/mp4", ext: "mp4", codecLabel: "MP4" },
        ]
      : [
          { mimeType: "video/mp4;codecs=avc1.64002A", ext: "mp4", codecLabel: "H.264 High 4.2" },
          { mimeType: "video/mp4;codecs=avc1.640028", ext: "mp4", codecLabel: "H.264 High 4.0" },
          { mimeType: "video/mp4;codecs=av01.0.08M.08", ext: "mp4", codecLabel: "AV1" },
          { mimeType: "video/mp4;codecs=avc1.4D402A", ext: "mp4", codecLabel: "H.264 Main 4.2" },
          { mimeType: "video/mp4;codecs=avc1", ext: "mp4", codecLabel: "H.264" },
          { mimeType: "video/mp4", ext: "mp4", codecLabel: "MP4" },
        ];

  const webmCandidates: VideoMimeChoice[] = is8k
    ? [
        { mimeType: "video/webm;codecs=av01.0.16M.08", ext: "webm", codecLabel: "AV1" },
        { mimeType: "video/webm;codecs=av01.0.13M.08", ext: "webm", codecLabel: "AV1" },
        { mimeType: "video/webm;codecs=vp09.00.60.08", ext: "webm", codecLabel: "VP9 L6.0" },
        { mimeType: "video/webm;codecs=vp09.00.52.08", ext: "webm", codecLabel: "VP9 L5.2" },
        { mimeType: "video/webm;codecs=vp09.00.51.08", ext: "webm", codecLabel: "VP9 L5.1" },
        { mimeType: "video/webm;codecs=vp9", ext: "webm", codecLabel: "VP9" },
        { mimeType: "video/webm;codecs=vp8", ext: "webm", codecLabel: "VP8" },
        { mimeType: "video/webm", ext: "webm", codecLabel: "WebM" },
      ]
    : is4k
      ? [
          { mimeType: "video/webm;codecs=vp09.00.51.08", ext: "webm", codecLabel: "VP9 L5.1" },
          { mimeType: "video/webm;codecs=vp09.00.50.08", ext: "webm", codecLabel: "VP9 L5.0" },
          { mimeType: "video/webm;codecs=vp9", ext: "webm", codecLabel: "VP9" },
          { mimeType: "video/webm;codecs=av01.0.12M.08", ext: "webm", codecLabel: "AV1" },
          { mimeType: "video/webm;codecs=av01.0.09M.08", ext: "webm", codecLabel: "AV1" },
          { mimeType: "video/webm;codecs=vp8", ext: "webm", codecLabel: "VP8" },
          { mimeType: "video/webm", ext: "webm", codecLabel: "WebM" },
        ]
      : [
          { mimeType: "video/webm;codecs=vp09.00.41.08", ext: "webm", codecLabel: "VP9 L4.1" },
          { mimeType: "video/webm;codecs=vp09.00.40.08", ext: "webm", codecLabel: "VP9 L4.0" },
          { mimeType: "video/webm;codecs=vp9", ext: "webm", codecLabel: "VP9" },
          { mimeType: "video/webm;codecs=av01.0.08M.08", ext: "webm", codecLabel: "AV1" },
          { mimeType: "video/webm;codecs=vp8", ext: "webm", codecLabel: "VP8" },
          { mimeType: "video/webm", ext: "webm", codecLabel: "WebM" },
        ];

  const ordered: VideoMimeChoice[] =
    preferredFormat === "webm"
      ? [...webmCandidates, ...mp4Candidates]
      : preferredFormat === "mp4"
        ? [...mp4Candidates, ...webmCandidates]
        : is8k
          ? [...webmCandidates, ...mp4Candidates]
          : [...mp4Candidates, ...webmCandidates];

  for (const candidate of ordered) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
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

  // Final fallback letting browser pick default bitrate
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
    throw new Error("Pick a motion mode (drift, breathe, or flow) to export video.");
  }

  const evenW = Math.max(16, Math.floor(width / 2) * 2);
  const evenH = Math.max(16, Math.floor(height / 2) * 2);
  const canvas = document.createElement("canvas");
  canvas.width = evenW;
  canvas.height = evenH;
  canvas.style.position = "fixed";
  canvas.style.left = "-99999px";
  canvas.style.top = "0";
  canvas.style.width = "1px";
  canvas.style.height = "1px";
  canvas.style.opacity = "0.001";
  canvas.style.pointerEvents = "none";
  document.body.appendChild(canvas);

  const renderer = createRenderer(canvas, {
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  if (!renderer) {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    throw new Error("WebGL2 is unavailable in this browser.");
  }

  let stream: MediaStream | null = null;

  try {
    const ok = await renderer.ready;
    if (!ok) {
      throw new Error("WebGL2 GPU shader failed to initialize.");
    }
    if (Math.max(evenW, evenH) > renderer.maxSize) {
      throw new Error(`This GPU renders at most ${renderer.maxSize}px on a side.`);
    }

    renderer.resize(evenW, evenH);
    // Warm up GPU pipeline with initial frame before recording starts
    renderer.render(config, startTime);
    renderer.flush();

    const { mimeType, ext, codecLabel } = pickSupportedVideoMime(evenW, evenH, format);
    const targetBitrate = estimateHazeglowVideoBitrate(evenW, evenH, fps, quality);

    // Prefer manual frame-by-frame capture so encoders never sample stale/incomplete frames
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

    const { recorder, actualBitrate } = createMediaRecorderWithRetry(
      stream,
      mimeType,
      targetBitrate
    );

    const mbps = (actualBitrate / 1_000_000).toFixed(0);
    onStatus?.(`${codecLabel} · ${evenW}×${evenH} · ${fps} fps · ~${mbps} Mbps`);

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
      recorder.onerror = () => reject(new Error("Video recording failed."));
    });

    const totalFrames = Math.max(1, Math.round(seconds * fps));
    const frameDurationMs = 1000 / fps;

    recorder.start(250);

    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) {
        if (recorder.state !== "inactive") recorder.stop();
        throw new DOMException("Video export cancelled", "AbortError");
      }

      const frameStart = performance.now();
      const t = startTime + (frame / fps) * config.speed;
      renderer.render(config, t);
      renderer.flush();
      if (useManualFrame && typeof videoTrack?.requestFrame === "function") {
        videoTrack.requestFrame();
      }
      onProgress?.((frame + 1) / totalFrames);

      const elapsed = performance.now() - frameStart;
      const waitMs = Math.max(4, frameDurationMs - elapsed);
      await new Promise((r) => setTimeout(r, waitMs));
    }

    // Brief settle so the final flushed frame is encoded before stopping
    await new Promise((r) => setTimeout(r, Math.max(16, Math.round(frameDurationMs))));

    if (recorder.state === "recording") {
      try {
        recorder.requestData();
      } catch {
        // ignore if unsupported in current state
      }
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
    };
  } finally {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    renderer.dispose();
    if (canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}
