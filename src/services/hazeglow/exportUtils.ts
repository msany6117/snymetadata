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

async function renderFrameExact(
  renderer: NonNullable<ReturnType<typeof createRenderer>>,
  glCanvas: HTMLCanvasElement,
  compositeCanvas: HTMLCanvasElement | null,
  compositeCtx: CanvasRenderingContext2D | null,
  config: GradientConfig,
  width: number,
  height: number,
  time: number,
  signal?: AbortSignal
): Promise<HTMLCanvasElement> {
  if (!compositeCanvas || !compositeCtx || !renderer.renderTile) {
    renderer.render(config, time);
    await renderer.waitFrameDone(signal);
    return glCanvas;
  }

  const tileSize = renderer.getBufferSize?.() ?? { width: glCanvas.width, height: glCanvas.height };
  const tileMaxW = Math.max(16, tileSize.width);
  const tileMaxH = Math.max(16, tileSize.height);

  compositeCtx.imageSmoothingEnabled = false;
  for (let dy = 0; dy < height; dy += tileMaxH) {
    const th = Math.min(tileMaxH, height - dy);
    const glOriginY = height - dy - th;
    for (let dx = 0; dx < width; dx += tileMaxW) {
      if (signal?.aborted) {
        throw new DOMException("Render cancelled", "AbortError");
      }
      const tw = Math.min(tileMaxW, width - dx);
      renderer.renderTile(config, time, width, height, dx, glOriginY, tw, th);
      await renderer.waitFrameDone(signal);
      if (signal?.aborted) {
        throw new DOMException("Render cancelled", "AbortError");
      }
      // WebGL2 canvas puts row 0 at bottom; gl.viewport(0,0,tw,th) occupies bottom-left (0, glCanvas.height - th) in 2D drawImage coords
      compositeCtx.drawImage(
        glCanvas,
        0,
        glCanvas.height - th,
        tw,
        th,
        dx,
        dy,
        tw,
        th
      );
    }
  }
  return compositeCanvas;
}

export async function renderHazeglowToCanvas(
  config: GradientConfig,
  width: number,
  height: number,
  time = 0
): Promise<HTMLCanvasElement> {
  const glCanvas = document.createElement("canvas");
  const w = Math.max(16, Math.round(width));
  const h = Math.max(16, Math.round(height));
  glCanvas.width = w;
  glCanvas.height = h;

  const renderer = createRenderer(glCanvas, {
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    initialConfig: config,
  });
  if (!renderer) {
    throw new Error("WebGL2 is unavailable in this browser.");
  }

  let compositeCanvas: HTMLCanvasElement | null = null;
  try {
    const ok = await renderer.ready;
    if (!ok) {
      throw new Error("WebGL2 GPU shader failed to initialize.");
    }
    renderer.resize(w, h);
    const actual = renderer.getBufferSize?.() ?? { width: glCanvas.width, height: glCanvas.height };
    const needsTiling = actual.width < w || actual.height < h;

    if (!needsTiling) {
      renderer.render(config, time);
      await renderer.waitFrameDone();
      return glCanvas;
    }

    // Browser/GPU silently clamped the WebGL2 drawing buffer — render exact native 1:1 pixels via tiles
    if (Math.max(w, h) > renderer.maxSize && !renderer.renderTile) {
      throw new Error(`This GPU supports at most ${renderer.maxSize}px per side.`);
    }
    const safeTileW = Math.max(256, Math.min(actual.width, 4096, w));
    const safeTileH = Math.max(256, Math.min(actual.height, 4096, h));
    renderer.resize(safeTileW, safeTileH);

    compositeCanvas = document.createElement("canvas");
    compositeCanvas.width = w;
    compositeCanvas.height = h;
    const ctx = compositeCanvas.getContext("2d", { alpha: false, colorSpace: "srgb" });
    if (!ctx) {
      throw new Error(`Could not allocate ${w}×${h} image canvas.`);
    }
    await renderFrameExact(renderer, glCanvas, compositeCanvas, ctx, config, w, h, time);
    glCanvas.width = 0;
    glCanvas.height = 0;
    return compositeCanvas;
  } catch (err) {
    if (compositeCanvas) {
      compositeCanvas.width = 0;
      compositeCanvas.height = 0;
    }
    glCanvas.width = 0;
    glCanvas.height = 0;
    throw err;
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
  supportsQuantizer?: boolean;
  is10Bit?: boolean;
}

interface ResolvedEncoderPlan {
  candidate: WebCodecsCandidate;
  config: VideoEncoderConfig;
  bitrate: number;
  bitrateMode: VideoEncoderBitrateMode;
  quantizer?: number;
  hardwareAccelerated: boolean;
}

const QUANTIZER_BY_QUALITY: Record<HazeglowVideoQuality, number> = {
  standard: 20,
  high: 12,
  ultra: 6,
  master: 2,
};

const BT709_FULL_RANGE: VideoColorSpaceInit = {
  primaries: "bt709",
  transfer: "bt709",
  matrix: "bt709",
  fullRange: true,
};

const BT709_LIMITED_RANGE: VideoColorSpaceInit = {
  primaries: "bt709",
  transfer: "bt709",
  matrix: "bt709",
  fullRange: false,
};

function buildWebCodecsCandidates(
  width: number,
  height: number,
  preferredFormat: HazeglowVideoFormat,
  preferHighBitDepth: boolean
): WebCodecsCandidate[] {
  const maxDim = Math.max(width, height);
  const pixels = width * height;
  const is8k = pixels > 3840 * 2160 * 1.2 || maxDim > 4096;
  const is4k = !is8k && (pixels > 1920 * 1080 * 1.2 || maxDim > 2560);

  const mp4Candidates: WebCodecsCandidate[] = is8k
    ? [
        ...(preferHighBitDepth
          ? [
              { container: "mp4" as const, codec: "av01.0.16M.10", mp4Codec: "av1" as const, mimeType: "video/mp4", codecLabel: "AV1 10-bit L6.0", supportsQuantizer: true, is10Bit: true },
              { container: "mp4" as const, codec: "vp09.02.60.10", mp4Codec: "vp9" as const, mimeType: "video/mp4", codecLabel: "VP9 10-bit L6.0", supportsQuantizer: true, is10Bit: true },
              { container: "mp4" as const, codec: "hvc1.2.4.L180.B0", mp4Codec: "hevc" as const, mimeType: "video/mp4", codecLabel: "HEVC 10-bit L6.0", needsHevcFormat: true, is10Bit: true },
            ]
          : []),
        { container: "mp4", codec: "hvc1.1.6.L180.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L6.0", needsHevcFormat: true },
        { container: "mp4", codec: "hev1.1.6.L180.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L6.0", needsHevcFormat: true },
        { container: "mp4", codec: "av01.0.16M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L6.0", supportsQuantizer: true },
        { container: "mp4", codec: "av01.0.13M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L5.1", supportsQuantizer: true },
        { container: "mp4", codec: "vp09.00.60.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L6.0", supportsQuantizer: true },
        { container: "mp4", codec: "avc1.64003D", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 6.1", needsAvcFormat: true },
        { container: "mp4", codec: "avc1.64003C", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 6.0", needsAvcFormat: true },
      ]
    : is4k
      ? [
          ...(preferHighBitDepth
            ? [
                { container: "mp4" as const, codec: "av01.0.12M.10", mp4Codec: "av1" as const, mimeType: "video/mp4", codecLabel: "AV1 10-bit L5.0", supportsQuantizer: true, is10Bit: true },
                { container: "mp4" as const, codec: "vp09.02.51.10", mp4Codec: "vp9" as const, mimeType: "video/mp4", codecLabel: "VP9 10-bit L5.1", supportsQuantizer: true, is10Bit: true },
                { container: "mp4" as const, codec: "hvc1.2.4.L153.B0", mp4Codec: "hevc" as const, mimeType: "video/mp4", codecLabel: "HEVC 10-bit L5.1", needsHevcFormat: true, is10Bit: true },
              ]
            : []),
          { container: "mp4", codec: "hvc1.1.6.L153.B0", mp4Codec: "hevc", mimeType: "video/mp4", codecLabel: "HEVC L5.1", needsHevcFormat: true },
          { container: "mp4", codec: "av01.0.12M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L5.0", supportsQuantizer: true },
          { container: "mp4", codec: "vp09.00.51.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L5.1", supportsQuantizer: true },
          { container: "mp4", codec: "avc1.640034", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 5.2", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.640033", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 5.1", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.640032", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 5.0", needsAvcFormat: true },
          { container: "mp4", codec: "av01.0.09M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L4.1", supportsQuantizer: true },
        ]
      : [
          ...(preferHighBitDepth
            ? [
                { container: "mp4" as const, codec: "vp09.02.41.10", mp4Codec: "vp9" as const, mimeType: "video/mp4", codecLabel: "VP9 10-bit L4.1", supportsQuantizer: true, is10Bit: true },
                { container: "mp4" as const, codec: "av01.0.08M.10", mp4Codec: "av1" as const, mimeType: "video/mp4", codecLabel: "AV1 10-bit L4.0", supportsQuantizer: true, is10Bit: true },
              ]
            : []),
          { container: "mp4", codec: "avc1.64002A", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 4.2", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.640028", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 High 4.0", needsAvcFormat: true },
          { container: "mp4", codec: "avc1.4D402A", mp4Codec: "avc", mimeType: "video/mp4", codecLabel: "H.264 Main 4.2", needsAvcFormat: true },
          { container: "mp4", codec: "av01.0.08M.08", mp4Codec: "av1", mimeType: "video/mp4", codecLabel: "AV1 L4.0", supportsQuantizer: true },
          { container: "mp4", codec: "vp09.00.41.08", mp4Codec: "vp9", mimeType: "video/mp4", codecLabel: "VP9 L4.1", supportsQuantizer: true },
        ];

  const webmCandidates: WebCodecsCandidate[] = is8k
    ? [
        ...(preferHighBitDepth
          ? [
              { container: "webm" as const, codec: "vp09.02.60.10", webmCodec: "V_VP9" as const, mimeType: "video/webm", codecLabel: "VP9 10-bit L6.0", supportsQuantizer: true, is10Bit: true },
              { container: "webm" as const, codec: "av01.0.16M.10", webmCodec: "V_AV1" as const, mimeType: "video/webm", codecLabel: "AV1 10-bit L6.0", supportsQuantizer: true, is10Bit: true },
            ]
          : []),
        { container: "webm", codec: "vp09.00.60.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L6.0", supportsQuantizer: true },
        { container: "webm", codec: "av01.0.16M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L6.0", supportsQuantizer: true },
        { container: "webm", codec: "vp09.00.52.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.2", supportsQuantizer: true },
        { container: "webm", codec: "vp09.00.51.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.1", supportsQuantizer: true },
        { container: "webm", codec: "av01.0.13M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L5.1", supportsQuantizer: true },
      ]
    : is4k
      ? [
          ...(preferHighBitDepth
            ? [
                { container: "webm" as const, codec: "vp09.02.51.10", webmCodec: "V_VP9" as const, mimeType: "video/webm", codecLabel: "VP9 10-bit L5.1", supportsQuantizer: true, is10Bit: true },
                { container: "webm" as const, codec: "av01.0.12M.10", webmCodec: "V_AV1" as const, mimeType: "video/webm", codecLabel: "AV1 10-bit L5.0", supportsQuantizer: true, is10Bit: true },
              ]
            : []),
          { container: "webm", codec: "vp09.00.51.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.1", supportsQuantizer: true },
          { container: "webm", codec: "vp09.00.50.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L5.0", supportsQuantizer: true },
          { container: "webm", codec: "av01.0.12M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L5.0", supportsQuantizer: true },
          { container: "webm", codec: "av01.0.09M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L4.1", supportsQuantizer: true },
        ]
      : [
          ...(preferHighBitDepth
            ? [
                { container: "webm" as const, codec: "vp09.02.41.10", webmCodec: "V_VP9" as const, mimeType: "video/webm", codecLabel: "VP9 10-bit L4.1", supportsQuantizer: true, is10Bit: true },
                { container: "webm" as const, codec: "av01.0.08M.10", webmCodec: "V_AV1" as const, mimeType: "video/webm", codecLabel: "AV1 10-bit L4.0", supportsQuantizer: true, is10Bit: true },
              ]
            : []),
          { container: "webm", codec: "vp09.00.41.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L4.1", supportsQuantizer: true },
          { container: "webm", codec: "vp09.00.40.08", webmCodec: "V_VP9", mimeType: "video/webm", codecLabel: "VP9 L4.0", supportsQuantizer: true },
          { container: "webm", codec: "av01.0.08M.08", webmCodec: "V_AV1", mimeType: "video/webm", codecLabel: "AV1 L4.0", supportsQuantizer: true },
        ];

  if (preferredFormat === "mp4") return [...mp4Candidates, ...webmCandidates];
  if (preferredFormat === "webm") return [...webmCandidates, ...mp4Candidates];
  // Auto: prioritize crisp VP9/AV1 WebM for 8K/4K software/high-quality gradients so encoders never crush gradients; MP4 otherwise
  return is8k
    ? [...webmCandidates, ...mp4Candidates]
    : [...mp4Candidates, ...webmCandidates];
}

async function resolveWebCodecsPlan(
  width: number,
  height: number,
  fps: HazeglowVideoFps,
  targetBitrate: number,
  quality: HazeglowVideoQuality,
  preferredFormat: HazeglowVideoFormat
): Promise<ResolvedEncoderPlan | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
    return null;
  }

  const maxDim = Math.max(width, height);
  const pixels = width * height;
  const isHighRes = pixels > 1920 * 1080 * 1.2 || maxDim > 2560;
  const isHighQuality = quality === "ultra" || quality === "master" || isHighRes;
  const quantizer = QUANTIZER_BY_QUALITY[quality];
  const colorSpaceOptions: Array<VideoColorSpaceInit | undefined> = [
    BT709_FULL_RANGE,
    BT709_LIMITED_RANGE,
    undefined,
  ];

  // For 4K/8K Ultra/Master, try software CQP (VP9/AV1 quantizer) first if Auto/WebM because it guarantees razor-sharp frames with zero gradient starvation
  const preferSoftwareFirst = isHighQuality && preferredFormat !== "mp4";
  const hwPasses: Array<{ accel: HardwareAcceleration; scales: number[] }> = preferSoftwareFirst
    ? [
        { accel: "prefer-software", scales: [1, 0.9, 0.8] },
        { accel: "prefer-hardware", scales: [1, 0.9, 0.8] },
      ]
    : [
        { accel: "prefer-hardware", scales: [1, 0.9, 0.8] },
        { accel: "prefer-software", scales: [1, 0.9, 0.8] },
      ];

  for (const pass of hwPasses) {
    const candidates = buildWebCodecsCandidates(
      width,
      height,
      preferredFormat,
      isHighQuality
    );

    // First try true Constant Quality (quantizer mode) on VP9/AV1 — immune to VBR starvation on smooth gradients
    for (const candidate of candidates) {
      if (!candidate.supportsQuantizer) continue;
      for (const colorSpace of colorSpaceOptions) {
        const cfg: VideoEncoderConfig = {
          codec: candidate.codec,
          width,
          height,
          framerate: fps,
          latencyMode: "quality",
          bitrateMode: "quantizer",
          hardwareAcceleration: pass.accel,
          ...(colorSpace ? { colorSpace } : {}),
        };
        try {
          const support = await VideoEncoder.isConfigSupported(cfg);
          if (support.supported && support.config) {
            return {
              candidate,
              config: {
                ...cfg,
                ...support.config,
                width,
                height,
                bitrateMode: "quantizer",
                ...(colorSpace ? { colorSpace } : {}),
              },
              bitrate: targetBitrate,
              bitrateMode: "quantizer",
              quantizer,
              hardwareAccelerated: pass.accel === "prefer-hardware",
            };
          }
        } catch {
          // Try next option
        }
      }
    }

    // Then try CBR ("constant") at full bitrate so hardware encoders never starve gradients, followed by VBR ("variable")
    const rateModes: VideoEncoderBitrateMode[] = ["constant", "variable"];
    for (const mode of rateModes) {
      for (const candidate of candidates) {
        for (const scale of pass.scales) {
          const bps = Math.max(
            isHighRes ? 25_000_000 : 12_000_000,
            Math.round((targetBitrate * scale) / 100_000) * 100_000
          );
          for (const colorSpace of colorSpaceOptions) {
            const cfg: VideoEncoderConfig = {
              codec: candidate.codec,
              width,
              height,
              bitrate: bps,
              framerate: fps,
              latencyMode: "quality",
              bitrateMode: mode,
              hardwareAcceleration: pass.accel,
              ...(colorSpace ? { colorSpace } : {}),
              ...(candidate.needsAvcFormat ? { avc: { format: "avc" } } : {}),
              ...(candidate.needsHevcFormat ? { hevc: { format: "hevc" } } : {}),
            };
            try {
              const support = await VideoEncoder.isConfigSupported(cfg);
              if (support.supported && support.config) {
                const actualBitrate = support.config.bitrate ?? bps;
                return {
                  candidate,
                  config: {
                    ...cfg,
                    ...support.config,
                    width,
                    height,
                    bitrate: actualBitrate,
                    bitrateMode: mode,
                    ...(colorSpace ? { colorSpace } : {}),
                  },
                  bitrate: actualBitrate,
                  bitrateMode: mode,
                  hardwareAccelerated: pass.accel === "prefer-hardware",
                };
              }
            } catch {
              // Try next codec/bitrate/colorSpace combination
            }
          }
        }
      }
    }
  }

  return null;
}

async function exportWithWebCodecs(
  config: GradientConfig,
  renderer: ReturnType<typeof createRenderer>,
  glCanvas: HTMLCanvasElement,
  compositeCanvas: HTMLCanvasElement | null,
  compositeCtx: CanvasRenderingContext2D | null,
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
  const plan = await resolveWebCodecsPlan(width, height, fps, targetBitrate, quality, format);
  if (!plan) return null;

  const { candidate, config: encoderConfig, bitrate, bitrateMode, quantizer } = plan;
  const pixels = width * height;
  const is8k = pixels > 3840 * 2160 * 1.2 || Math.max(width, height) > 4096;
  const is4k = !is8k && (pixels > 1920 * 1080 * 1.2 || Math.max(width, height) > 2560);
  const maxQueue = is8k ? 1 : is4k ? 2 : 4;
  const totalFrames = Math.max(1, Math.round(seconds * fps));
  const frameDurationUs = Math.round(1_000_000 / fps);
  // Shorter keyframes for Ultra/Master so smooth gradients never accumulate drift or banding
  const keyFrameInterval = quality === "ultra" || quality === "master" ? fps : Math.max(fps, fps * 2);
  const mbps = (bitrate / 1_000_000).toFixed(0);
  const accelTag = plan.hardwareAccelerated ? "GPU" : "CPU";
  const rateTag =
    bitrateMode === "quantizer" && quantizer !== undefined
      ? `CQ ${quantizer}`
      : `~${mbps} Mbps ${bitrateMode === "constant" ? "CBR" : "VBR"}`;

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

  let totalEncodedBytes = 0;
  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        totalEncodedBytes += chunk.byteLength;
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
      const frameSource = await renderFrameExact(
        renderer,
        glCanvas,
        compositeCanvas,
        compositeCtx,
        config,
        width,
        height,
        t,
        signal
      );

      if (signal?.aborted) {
        throw new DOMException("Video export cancelled", "AbortError");
      }
      if (encoderError) throw encoderError;

      const timestampUs = Math.round((frame * 1_000_000) / fps);
      const videoFrame = new VideoFrame(frameSource, {
        timestamp: timestampUs,
        duration: frameDurationUs,
        alpha: "discard",
      });

      try {
        const isKey = frame === 0 || frame % keyFrameInterval === 0;
        const encodeOpts: VideoEncoderEncodeOptions = { keyFrame: isKey };
        if (bitrateMode === "quantizer" && quantizer !== undefined) {
          if (candidate.mp4Codec === "vp9" || candidate.webmCodec === "V_VP9") {
            (encodeOpts as VideoEncoderEncodeOptions & { vp9?: { quantizer: number } }).vp9 = {
              quantizer,
            };
          } else if (candidate.mp4Codec === "av1" || candidate.webmCodec === "V_AV1") {
            (encodeOpts as VideoEncoderEncodeOptions & { av1?: { quantizer: number } }).av1 = {
              quantizer,
            };
          }
        }
        encoder.encode(videoFrame, encodeOpts);
      } finally {
        videoFrame.close();
      }

      onProgress?.((frame + 1) / totalFrames);
      onStatus?.(
        `${candidate.codecLabel} · ${accelTag} · ${width}×${height} · ${fps} fps · ${rateTag} · Frame ${frame + 1}/${totalFrames}`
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

    const achievedBitrate =
      totalEncodedBytes > 0
        ? Math.round((totalEncodedBytes * 8) / Math.max(0.1, seconds))
        : bitrate;

    const codecDisplay =
      bitrateMode === "quantizer" && quantizer !== undefined
        ? `${candidate.codecLabel} CQ${quantizer}`
        : `${candidate.codecLabel} ${bitrateMode === "constant" ? "CBR" : "VBR"}`;

    if (mp4Muxer && mp4Target) {
      mp4Muxer.finalize();
      const blob = new Blob([mp4Target.buffer], { type: "video/mp4" });
      return {
        blob,
        ext: "mp4",
        mimeType: "video/mp4",
        bitrate: achievedBitrate,
        fps,
        codecLabel: codecDisplay,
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
        bitrate: achievedBitrate,
        fps,
        codecLabel: codecDisplay,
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
  let compositeCanvas: HTMLCanvasElement | null = null;
  let compositeCtx: CanvasRenderingContext2D | null = null;

  try {
    const ok = await renderer.ready;
    if (!ok) {
      throw new Error("WebGL2 GPU shader failed to initialize.");
    }

    renderer.resize(evenW, evenH);
    const actual = renderer.getBufferSize?.() ?? { width: canvas.width, height: canvas.height };
    const needsTiling = actual.width < evenW || actual.height < evenH;

    if (needsTiling) {
      if (Math.max(evenW, evenH) > renderer.maxSize && !renderer.renderTile) {
        throw new Error(`This GPU renders at most ${renderer.maxSize}px on a side.`);
      }
      const safeTileW = Math.max(256, Math.min(actual.width, 4096, evenW));
      const safeTileH = Math.max(256, Math.min(actual.height, 4096, evenH));
      renderer.resize(safeTileW, safeTileH);

      compositeCanvas = document.createElement("canvas");
      compositeCanvas.width = evenW;
      compositeCanvas.height = evenH;
      compositeCtx = compositeCanvas.getContext("2d", { alpha: false, colorSpace: "srgb" });
      if (!compositeCtx) {
        throw new Error(`Could not allocate ${evenW}×${evenH} video buffer.`);
      }
    }

    const activeCanvas = await renderFrameExact(
      renderer,
      canvas,
      compositeCanvas,
      compositeCtx,
      config,
      evenW,
      evenH,
      startTime,
      signal
    );
    if (signal?.aborted) {
      throw new DOMException("Video export cancelled", "AbortError");
    }

    // 1) Primary Path: True offline frame-by-frame WebCodecs rendering (1:1 native resolution, BT.709 color, CQP/CBR, zero dropped frames)
    const rendered = await exportWithWebCodecs(
      config,
      renderer,
      canvas,
      compositeCanvas,
      compositeCtx,
      {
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
      }
    );
    if (rendered) {
      return rendered;
    }

    // 2) Fallback Path: Legacy MediaRecorder (only when WebCodecs cannot encode this resolution/browser)
    activeCanvas.style.position = "fixed";
    activeCanvas.style.left = "-99999px";
    activeCanvas.style.top = "0";
    activeCanvas.style.width = `${evenW}px`;
    activeCanvas.style.height = `${evenH}px`;
    activeCanvas.style.opacity = "0.001";
    activeCanvas.style.pointerEvents = "none";
    document.body.appendChild(activeCanvas);
    attachedToDom = true;

    const { mimeType, ext, codecLabel } = pickSupportedVideoMime(evenW, evenH, format);
    const targetBitrate = estimateHazeglowVideoBitrate(evenW, evenH, fps, quality);

    const probeStream = activeCanvas.captureStream(0);
    const probeTrack = probeStream.getVideoTracks()[0] as
      | (MediaStreamTrack & { requestFrame?: () => void })
      | undefined;
    const useManualFrame = typeof probeTrack?.requestFrame === "function";
    if (useManualFrame) {
      stream = probeStream;
    } else {
      probeStream.getTracks().forEach((t) => t.stop());
      stream = activeCanvas.captureStream(fps);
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
      await renderFrameExact(
        renderer,
        canvas,
        compositeCanvas,
        compositeCtx,
        config,
        evenW,
        evenH,
        t,
        signal
      );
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
    if (attachedToDom) {
      if (compositeCanvas?.parentNode) compositeCanvas.parentNode.removeChild(compositeCanvas);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    if (compositeCanvas) {
      compositeCanvas.width = 0;
      compositeCanvas.height = 0;
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}
