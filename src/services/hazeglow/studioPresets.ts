import { parseConfig, type Effect, type GradientConfig, type HoverMode, type Motion, type Shape } from "./config";
import { presets } from "./presets";

export interface HazeglowPresetItem {
  id: string;
  label: string;
  group: "Core" | "Showcase";
  config: GradientConfig;
}

export const HAZEGLOW_PRESETS: HazeglowPresetItem[] = [
  { id: "dusk", label: "Dusk", group: "Core", config: parseConfig(presets.dusk) },
  { id: "pearl", label: "Pearl", group: "Core", config: parseConfig(presets.pearl) },
  { id: "ember", label: "Ember", group: "Core", config: parseConfig(presets.ember) },
  { id: "horizon", label: "Horizon", group: "Core", config: parseConfig(presets.horizon) },
  { id: "ultraviolet", label: "Ultraviolet", group: "Core", config: parseConfig(presets.ultraviolet) },
  { id: "candy", label: "Candy", group: "Core", config: parseConfig(presets.candy) },
  {
    id: "dither-tide",
    label: "Dither tide",
    group: "Showcase",
    config: parseConfig({
      seed: 21,
      shape: "band",
      center: [0.5, 0.5],
      size: [1, 0.7],
      angle: 75,
      rampDirection: 1,
      softness: 0.35,
      warp: 0.5,
      warpScale: 1.4,
      palette: ["#04122b", "#0b3d91", "#1fa2ff", "#a6ffcb"],
      background: "#020611",
      effect: "dither",
      effectSize: 6,
      effectAmount: 0.35,
      grain: 0,
      motion: "drift",
    }),
  },
  {
    id: "ivory",
    label: "Ivory",
    group: "Showcase",
    config: parseConfig({
      seed: 6,
      shape: "pill",
      center: [0.5, 0.5],
      size: [0.75, 0.7],
      roundness: 0.85,
      softness: 0.55,
      rampDirection: 0,
      warp: 0.1,
      palette: ["#ffffff", "#efe9dd", "#a9a49a", "#3a3834"],
      background: "#0b0b0a",
      grain: 0.5,
      motion: "breathe",
    }),
  },
  {
    id: "deep-reef",
    label: "Deep reef",
    group: "Showcase",
    config: parseConfig({
      seed: 33,
      shape: "mesh",
      softness: 0.6,
      warp: 0.5,
      warpScale: 1.5,
      background: "#011518",
      grain: 0.35,
      motion: "flow",
      mesh: [
        [0.1, 0.1, "#012a2f"],
        [0.6, 0.25, "#0b6e6e"],
        [0.3, 0.6, "#13b5a6"],
        [0.85, 0.65, "#043a4a"],
        [0.5, 0.95, "#7ff0d1"],
        [0.95, 0.15, "#0a4d68"],
      ],
    }),
  },
  {
    id: "ascii-aurora",
    label: "ASCII aurora",
    group: "Showcase",
    config: parseConfig({
      seed: 5,
      shape: "band",
      center: [0.5, 0.45],
      size: [1, 0.7],
      angle: 80,
      rampDirection: 0.85,
      softness: 0.5,
      warp: 0.7,
      warpScale: 1.1,
      palette: [
        "oklch(0.7 0.15 165)",
        "oklch(0.92 0.2 145)",
        "oklch(0.88 0.14 195)",
        "oklch(0.72 0.2 300)",
      ],
      background: "#000000",
      effect: "ascii",
      effectSize: 12,
      effectAmount: 0.6,
      grain: 0,
      motion: "drift",
    }),
  },
  {
    id: "moss",
    label: "Moss",
    group: "Showcase",
    config: parseConfig({
      seed: 31,
      shape: "blob",
      center: [0.42, 0.6],
      size: [1.2, 0.9],
      roundness: 0.5,
      softness: 0.45,
      rampDirection: 0.4,
      angle: 120,
      warp: 0.6,
      warpScale: 1.3,
      palette: [
        "oklch(0.92 0.12 115)",
        "oklch(0.72 0.16 130)",
        "oklch(0.48 0.1 150)",
        "oklch(0.3 0.06 160)",
      ],
      background: "oklch(0.16 0.02 160)",
      grain: 0.4,
      motion: "drift",
    }),
  },
  {
    id: "borealis",
    label: "Borealis",
    group: "Showcase",
    config: parseConfig({
      seed: 52,
      shape: "band",
      center: [0.5, 0.4],
      size: [1, 0.45],
      angle: 60,
      rampDirection: 0.7,
      softness: 0.55,
      warp: 0.75,
      warpScale: 0.9,
      palette: ["#0b1e3f", "#00c49a", "#7cffcb", "#a970ff", "#3b0d6b"],
      background: "#030712",
      grain: 0.35,
      motion: "drift",
    }),
  },
];

export const SHAPE_OPTIONS: Array<{ value: Shape; label: string }> = [
  { value: "pill", label: "pill" },
  { value: "band", label: "band" },
  { value: "blob", label: "blob" },
  { value: "ring", label: "ring" },
  { value: "mesh", label: "mesh" },
];

export const MOTION_OPTIONS: Array<{ value: Motion; label: string }> = [
  { value: "none", label: "none" },
  { value: "drift", label: "drift" },
  { value: "breathe", label: "breathe" },
  { value: "flow", label: "flow" },
];

export const HOVER_MODE_OPTIONS: Array<{ value: HoverMode; label: string }> = [
  { value: "pull", label: "pull" },
  { value: "push", label: "push" },
];

export const EFFECT_OPTIONS: Array<{ value: Effect; label: string }> = [
  { value: "none", label: "None" },
  { value: "dither", label: "Dither" },
  { value: "ascii", label: "ASCII" },
  { value: "halftone", label: "Halftone" },
  { value: "pixelate", label: "Pixel" },
  { value: "glass", label: "Glass" },
];

export const EFFECT_META: Record<
  Exclude<Effect, "none">,
  {
    sizeLabel: string;
    amountLabel: string | null;
    defaultSize: number;
    defaultAmount: number;
  }
> = {
  dither: {
    sizeLabel: "Pixel size",
    amountLabel: "Color depth",
    defaultSize: 4,
    defaultAmount: 0.15,
  },
  ascii: {
    sizeLabel: "Cell size",
    amountLabel: "Brightness",
    defaultSize: 18,
    defaultAmount: 0.85,
  },
  halftone: {
    sizeLabel: "Dot spacing",
    amountLabel: "Dot size",
    defaultSize: 14,
    defaultAmount: 0.5,
  },
  pixelate: {
    sizeLabel: "Pixel size",
    amountLabel: null,
    defaultSize: 24,
    defaultAmount: 0.5,
  },
  glass: {
    sizeLabel: "Rib width",
    amountLabel: "Refraction",
    defaultSize: 32,
    defaultAmount: 0.5,
  },
};

export interface HazeglowExportSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const HAZEGLOW_EXPORT_SIZES: HazeglowExportSizePreset[] = [
  { id: "4:5", label: "4:5", width: 1080, height: 1350 },
  { id: "9:16", label: "9:16", width: 1080, height: 1920 },
  { id: "16:9", label: "16:9", width: 1920, height: 1080 },
  { id: "4k", label: "4K", width: 3840, height: 2160 },
  { id: "8k", label: "8K", width: 7680, height: 4320 },
];

export type HazeglowImageFormat = "png" | "webp" | "jpeg";
export type HazeglowVideoFormat = "auto" | "mp4" | "webm";
export type HazeglowVideoQuality = "standard" | "high" | "ultra" | "master";
export type HazeglowVideoFps = 30 | 60;

export const IMAGE_FORMAT_OPTIONS: Array<{
  value: HazeglowImageFormat;
  label: string;
  ext: string;
  mime: string;
}> = [
  { value: "png", label: "PNG", ext: "png", mime: "image/png" },
  { value: "webp", label: "WebP", ext: "webp", mime: "image/webp" },
  { value: "jpeg", label: "JPG", ext: "jpg", mime: "image/jpeg" },
];

export const VIDEO_FORMAT_OPTIONS: Array<{
  value: HazeglowVideoFormat;
  label: string;
}> = [
  { value: "auto", label: "Auto" },
  { value: "mp4", label: "MP4" },
  { value: "webm", label: "WebM" },
];

export const VIDEO_FPS_OPTIONS: readonly HazeglowVideoFps[] = [30, 60];

export const VIDEO_QUALITY_OPTIONS: Array<{
  value: HazeglowVideoQuality;
  label: string;
  bppf: number;
  minBps: number;
  maxBps: number;
}> = [
  { value: "standard", label: "Standard", bppf: 0.25, minBps: 18_000_000, maxBps: 90_000_000 },
  { value: "high", label: "High", bppf: 0.45, minBps: 30_000_000, maxBps: 140_000_000 },
  { value: "ultra", label: "Ultra", bppf: 0.70, minBps: 45_000_000, maxBps: 200_000_000 },
  { value: "master", label: "Master", bppf: 1.00, minBps: 65_000_000, maxBps: 280_000_000 },
];

export function estimateHazeglowVideoBitrate(
  width: number,
  height: number,
  fps: HazeglowVideoFps,
  quality: HazeglowVideoQuality
): number {
  const preset =
    VIDEO_QUALITY_OPTIONS.find((q) => q.value === quality) ?? VIDEO_QUALITY_OPTIONS[2];
  const evenW = Math.max(16, Math.floor(width / 2) * 2);
  const evenH = Math.max(16, Math.floor(height / 2) * 2);
  const raw = evenW * evenH * fps * preset.bppf;
  const clamped = Math.min(preset.maxBps, Math.max(preset.minBps, raw));
  return Math.round(clamped / 100_000) * 100_000;
}

export function buildFallbackCssGradient(config: GradientConfig): string {
  const bg = config.background || "#000000";
  if (config.shape === "mesh" && config.mesh.length > 0) {
    const layers = config.mesh
      .slice(0, 8)
      .map(
        ([x, y, c]) =>
          `radial-gradient(circle at ${Math.round(x * 100)}% ${Math.round(y * 100)}%, ${c} 0%, transparent 62%)`
      )
      .join(", ");
    return `${layers}, ${bg}`;
  }
  const stops = config.palette.length >= 2 ? config.palette : ["#6a3df5", "#35aef2"];
  const angle = Math.round(config.angle || 90);
  return `linear-gradient(${angle}deg, ${stops.join(", ")})`;
}
