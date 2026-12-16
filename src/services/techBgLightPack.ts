// High-Demand Atmospheric Light Leaks, Anamorphic Flares, Optical Bokeh, Film Burns & Volumetric Rays (13 styles)
// Clean procedural Canvas2D implementations designed for 1080p, 4K & 8K fidelity with zero watermarks.

export type SignatureLightStyleId =
  | 'cyan-cobalt-bokeh-leak'
  | 'triple-cyan-anamorphic-bars'
  | 'golden-corner-prism-leak'
  | 'vertical-amber-beam-flare'
  | 'crimson-amber-film-burn'
  | 'solar-top-left-film-leak'
  | 'golden-diagonal-silk-leak'
  | 'crimson-amber-bokeh-orbs'
  | 'mono-grain-arch-leak'
  | 'mono-grain-prism-bloom'
  | 'silver-diagonal-god-rays'
  | 'golden-volumetric-dust-cone'
  | 'tricolor-prism-grain-leak';

export const SIGNATURE_LIGHT_STYLE_IDS = new Set<string>([
  'cyan-cobalt-bokeh-leak',
  'triple-cyan-anamorphic-bars',
  'golden-corner-prism-leak',
  'vertical-amber-beam-flare',
  'crimson-amber-film-burn',
  'solar-top-left-film-leak',
  'golden-diagonal-silk-leak',
  'crimson-amber-bokeh-orbs',
  'mono-grain-arch-leak',
  'mono-grain-prism-bloom',
  'silver-diagonal-god-rays',
  'golden-volumetric-dust-cone',
  'tricolor-prism-grain-leak',
]);

export function isSignatureLightStyle(styleId?: string): styleId is SignatureLightStyleId {
  return Boolean(styleId && SIGNATURE_LIGHT_STYLE_IDS.has(styleId));
}

export interface LightScenePalette {
  base: [number, number, number];
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
  isLight: boolean;
}

export interface LightSceneDrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  scale: number;
  lineScale: number;
  geoScale: number;
  rng: () => number;
  palette: LightScenePalette;
  density: number;
  glow: number;
  depth: number;
  warp: number;
  compMult: number;
  seedFloat: number;
  transparent: boolean;
}

const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);

function rgbCss(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(clamp(rgb[0], 0, 1) * 255);
  const g = Math.round(clamp(rgb[1], 0, 1) * 255);
  const b = Math.round(clamp(rgb[2], 0, 1) * 255);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const u = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function safeEllipseGrad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  stops: Array<[number, [number, number, number], number]>,
  alphaScale = 1
): void {
  const safeRx = Math.max(2, Number.isFinite(rx) ? rx : 2);
  const safeRy = Math.max(2, Number.isFinite(ry) ? ry : 2);
  const sx = Number.isFinite(cx) ? cx : 0;
  const sy = Number.isFinite(cy) ? cy : 0;
  const maxR = Math.max(safeRx, safeRy);

  ctx.save();
  ctx.translate(sx, sy);
  if (Number.isFinite(rot) && Math.abs(rot) > 1e-5) {
    ctx.rotate(rot);
  }
  ctx.scale(safeRx / maxR, safeRy / maxR);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, maxR);
  for (const [pos, col, a] of stops) {
    g.addColorStop(clamp(pos, 0, 1), rgbCss(col, clamp(a * alphaScale, 0, 1)));
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, maxR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Fast tileable analog grain cache (128x128 repeating tile, zero per-pixel 4K/8K loops)
const GRAIN_TILE_CACHE = new Map<string, HTMLCanvasElement>();

function getAnalogGrainTile(monochrome: boolean, seedBucket: number): HTMLCanvasElement {
  const key = `${monochrome ? 'm' : 'c'}-${seedBucket}`;
  const cached = GRAIN_TILE_CACHE.get(key);
  if (cached) return cached;

  const size = 128;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const g = tile.getContext('2d');
  if (!g) return tile;

  const img = g.createImageData(size, size);
  const d = img.data;
  let s = (seedBucket * 2654435761 + 1013904223) >>> 0;
  const nextRand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < d.length; i += 4) {
    // Soft bell-curve analog silver-halide noise around mid-neutral
    const n = (nextRand() + nextRand() - 1.0) * 0.5;
    if (monochrome) {
      const v = Math.round(clamp(128 + n * 165, 0, 255));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = Math.round(clamp(Math.abs(n) * 195 + 14, 0, 220));
    } else {
      const nr = n + (nextRand() - 0.5) * 0.16;
      const ng = n + (nextRand() - 0.5) * 0.12;
      const nb = n + (nextRand() - 0.5) * 0.16;
      d[i] = Math.round(clamp(128 + nr * 155, 0, 255));
      d[i + 1] = Math.round(clamp(128 + ng * 155, 0, 255));
      d[i + 2] = Math.round(clamp(128 + nb * 155, 0, 255));
      d[i + 3] = Math.round(clamp(Math.abs(n) * 185 + 12, 0, 210));
    }
  }
  g.putImageData(img, 0, 0);
  if (GRAIN_TILE_CACHE.size > 16) GRAIN_TILE_CACHE.clear();
  GRAIN_TILE_CACHE.set(key, tile);
  return tile;
}

function applyAnalogGrainOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  minDim: number,
  seedFloat: number,
  monochrome: boolean,
  strength: number
): void {
  const seedBucket = Math.abs(Math.floor(seedFloat * 97)) % 12;
  const tile = getAnalogGrainTile(monochrome, seedBucket);
  const pat = ctx.createPattern(tile, 'repeat');
  if (!pat) return;

  const grainScale = clamp(minDim / 950, 0.7, 3.6);
  if (typeof DOMMatrix !== 'undefined' && pat.setTransform) {
    pat.setTransform(new DOMMatrix().scale(grainScale, grainScale));
  }

  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = clamp(strength, 0.05, 0.55);
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp(strength * 0.24, 0.02, 0.14);
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function fillBackdrop(s: LightSceneDrawState, col: [number, number, number]): void {
  if (s.transparent) return;
  s.ctx.save();
  s.ctx.globalCompositeOperation = 'source-over';
  s.ctx.fillStyle = rgbCss(col, 1);
  s.ctx.fillRect(0, 0, s.w, s.h);
  s.ctx.restore();
}

// ============================================================================
// 1. Cyan & Cobalt Soft Bokeh Light Leak (image_d9ecde4a.png)
// ============================================================================
function renderCyanCobaltBokehLeak(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, palette, glow, warp, seedFloat, transparent } = s;
  const glowBoost = 0.78 + glow * 0.42;
  const drift = (seedFloat % 1 - 0.5) * 0.04 * (0.3 + warp);

  fillBackdrop(s, palette.isLight ? palette.base : lerpRgb([0, 0, 0], palette.base, 0.25));

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Left vertical deep cobalt wash
  safeEllipseGrad(
    ctx,
    w * (0.04 + drift),
    h * 0.34,
    w * 0.14,
    h * 0.42,
    -0.08,
    [
      [0, palette.primary, 0.62],
      [0.45, palette.primary, 0.32],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Lower-left soft defocused cobalt bokeh orb
  safeEllipseGrad(
    ctx,
    w * 0.095,
    h * 0.72,
    minDim * 0.145,
    minDim * 0.175,
    0.05,
    [
      [0, palette.secondary, 0.62],
      [0.62, palette.primary, 0.52],
      [0.84, palette.primary, 0.18],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Lower-left diagonal cobalt-to-cyan streak rising up to the bottom edge
  safeEllipseGrad(
    ctx,
    w * 0.22,
    h * 0.90,
    w * 0.13,
    h * 0.36,
    -0.46,
    [
      [0, palette.accent, 0.72],
      [0.35, palette.secondary, 0.58],
      [0.68, palette.primary, 0.26],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Upper center-right top edge cyan spill
  safeEllipseGrad(
    ctx,
    w * 0.535,
    h * 0.01,
    w * 0.18,
    h * 0.17,
    0.04,
    [
      [0, palette.accent, 0.75],
      [0.42, palette.secondary, 0.45],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Broad sweeping mid-right electric cyan wave envelope
  safeEllipseGrad(
    ctx,
    w * (0.72 + drift * 0.5),
    h * 0.43,
    w * 0.36,
    h * 0.25,
    0.26,
    [
      [0, palette.accent, 0.78],
      [0.42, palette.secondary, 0.46],
      [0.74, palette.primary, 0.16],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Dominant luminous bright ice-cyan oval focal core (right center)
  safeEllipseGrad(
    ctx,
    w * (0.785 + drift * 0.4),
    h * 0.41,
    w * 0.165,
    h * 0.13,
    0.22,
    [
      [0, palette.highlight, 0.94],
      [0.42, palette.accent, 0.78],
      [0.76, palette.secondary, 0.28],
      [1, palette.secondary, 0],
    ],
    glowBoost
  );

  // Lower-right faint cobalt tail
  safeEllipseGrad(
    ctx,
    w * 0.85,
    h * 0.88,
    w * 0.24,
    h * 0.16,
    0.24,
    [
      [0, palette.primary, 0.42],
      [0.55, palette.primary, 0.16],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  ctx.restore();
}

// ============================================================================
// 2. Triple Horizontal Cyan Anamorphic Flares (image_a3f17b72.png)
// ============================================================================
function renderTripleCyanAnamorphicBars(s: LightSceneDrawState): void {
  const { ctx, w, h, lineScale, palette, glow, transparent } = s;
  const glowMult = 0.82 + glow * 0.45;

  fillBackdrop(s, palette.isLight ? palette.base : palette.base);

  const bars = [
    { y: h * 0.34, hx: w * 0.502, span: w * 0.47, bloomRy: h * 0.078, intensity: 0.96 },
    { y: h * 0.50, hx: w * 0.542, span: w * 0.44, bloomRy: h * 0.056, intensity: 0.86 },
    { y: h * 0.66, hx: w * 0.494, span: w * 0.41, bloomRy: h * 0.082, intensity: 1.0 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  for (const bar of bars) {
    // Soft outer sapphire glow
    safeEllipseGrad(
      ctx,
      bar.hx,
      bar.y,
      bar.span * 0.55,
      bar.bloomRy,
      0,
      [
        [0, palette.accent, 0.55 * bar.intensity],
        [0.36, palette.secondary, 0.32 * bar.intensity],
        [0.74, palette.primary, 0.09],
        [1, palette.primary, 0],
      ],
      glowMult
    );

    // Wide anamorphic cyan flare streak
    const streakH = Math.max(2.2, 5.2 * lineScale);
    const hg = ctx.createLinearGradient(bar.hx - bar.span, bar.y, bar.hx + bar.span, bar.y);
    hg.addColorStop(0, rgbCss(palette.primary, 0));
    hg.addColorStop(0.22, rgbCss(palette.secondary, 0.32 * bar.intensity));
    hg.addColorStop(0.45, rgbCss(palette.accent, 0.86 * bar.intensity));
    hg.addColorStop(0.5, rgbCss(palette.highlight, 0.98 * bar.intensity));
    hg.addColorStop(0.55, rgbCss(palette.accent, 0.86 * bar.intensity));
    hg.addColorStop(0.78, rgbCss(palette.secondary, 0.32 * bar.intensity));
    hg.addColorStop(1, rgbCss(palette.primary, 0));

    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(bar.hx, bar.y, bar.span, streakH * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Razor-sharp bright ice-white inner filament
    const coreH = Math.max(1.2, 1.9 * lineScale);
    const cg = ctx.createLinearGradient(bar.hx - bar.span * 0.72, bar.y, bar.hx + bar.span * 0.72, bar.y);
    cg.addColorStop(0, rgbCss(palette.accent, 0));
    cg.addColorStop(0.32, rgbCss(palette.accent, 0.62 * bar.intensity));
    cg.addColorStop(0.5, rgbCss([1, 1, 1], 0.96 * bar.intensity));
    cg.addColorStop(0.68, rgbCss(palette.accent, 0.62 * bar.intensity));
    cg.addColorStop(1, rgbCss(palette.accent, 0));

    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(bar.hx, bar.y, bar.span * 0.72, coreH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tight glowing hotspot bead
    safeEllipseGrad(
      ctx,
      bar.hx,
      bar.y,
      w * 0.068,
      h * 0.024,
      0,
      [
        [0, palette.highlight, 0.92 * bar.intensity],
        [0.45, palette.accent, 0.45 * bar.intensity],
        [1, palette.accent, 0],
      ],
      glowMult
    );
  }

  ctx.restore();
}

// ============================================================================
// 3. Golden Corner Prism Arc Refraction (image_fd8fb5da.png)
// ============================================================================
function renderGoldenCornerPrismLeak(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, palette, glow, transparent } = s;
  const glowBoost = 0.85 + glow * 0.4;

  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.05, h * 0.85, 0, w * 0.05, h * 0.85, Math.max(w, h) * 0.95);
    bg.addColorStop(0, rgbCss(palette.primary, 1));
    bg.addColorStop(0.45, rgbCss(lerpRgb(palette.base, palette.primary, 0.35), 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Broad warm golden-amber ambient glow hugging lower-left
  safeEllipseGrad(
    ctx,
    w * 0.08,
    h * 0.86,
    w * 0.34,
    h * 0.56,
    -0.42,
    [
      [0, palette.secondary, 0.56],
      [0.48, palette.primary, 0.36],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Subtle multi-layer ribbon helper for crisp optical curved lens-edge prism streaks
  const drawPrismArc = (
    p0: [number, number],
    c1: [number, number],
    c2: [number, number],
    p1: [number, number],
    widthPx: number,
    col: [number, number, number],
    alpha: number,
    blurPx: number
  ) => {
    ctx.save();
    if (blurPx > 0.5) {
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgbCss(col, alpha);
    ctx.lineWidth = Math.max(1.5, widthPx);
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);
    ctx.stroke();
    ctx.restore();
  };

  // Outer upper curved refraction streak
  drawPrismArc(
    [-w * 0.02, h * 0.32],
    [w * 0.09, h * 0.49],
    [w * 0.21, h * 0.72],
    [w * 0.275, h * 0.925],
    minDim * 0.036,
    palette.secondary,
    0.42 * glowBoost,
    minDim * 0.012
  );
  drawPrismArc(
    [-w * 0.02, h * 0.33],
    [w * 0.09, h * 0.50],
    [w * 0.215, h * 0.73],
    [w * 0.278, h * 0.928],
    minDim * 0.011,
    palette.accent,
    0.72 * glowBoost,
    minDim * 0.003
  );

  // Primary bright lower-left prism flare ribbon
  drawPrismArc(
    [-w * 0.04, h * 0.53],
    [w * 0.07, h * 0.69],
    [w * 0.17, h * 0.84],
    [w * 0.265, h * 1.03],
    minDim * 0.095,
    palette.secondary,
    0.58 * glowBoost,
    minDim * 0.028
  );
  drawPrismArc(
    [-w * 0.04, h * 0.56],
    [w * 0.065, h * 0.72],
    [w * 0.165, h * 0.87],
    [w * 0.255, h * 1.03],
    minDim * 0.044,
    palette.accent,
    0.88 * glowBoost,
    minDim * 0.011
  );
  drawPrismArc(
    [-w * 0.04, h * 0.58],
    [w * 0.062, h * 0.74],
    [w * 0.16, h * 0.885],
    [w * 0.245, h * 1.03],
    minDim * 0.018,
    palette.highlight,
    0.94 * glowBoost,
    minDim * 0.004
  );

  // Soft warm bottom-left corner fill wash
  safeEllipseGrad(
    ctx,
    w * 0.03,
    h * 0.96,
    w * 0.18,
    h * 0.22,
    0.1,
    [
      [0, palette.accent, 0.68],
      [0.5, palette.secondary, 0.35],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  ctx.restore();
}

// ============================================================================
// 4. Vertical Amber Anamorphic Laser Beam (image_066c77e7.png)
// ============================================================================
function renderVerticalAmberBeamFlare(s: LightSceneDrawState): void {
  const { ctx, w, h, lineScale, palette, glow, transparent } = s;
  const glowMult = 0.85 + glow * 0.45;
  const cx = w * 0.506;
  const cy = h * 0.535;

  fillBackdrop(s, palette.isLight ? palette.base : [0, 0, 0]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Wide subtle ambient vertical aura
  safeEllipseGrad(
    ctx,
    cx,
    h * 0.51,
    w * 0.22,
    h * 0.52,
    0,
    [
      [0, palette.primary, 0.46],
      [0.45, palette.primary, 0.18],
      [1, palette.primary, 0],
    ],
    glowMult
  );

  // Medium warm orange vertical beam sheath
  safeEllipseGrad(
    ctx,
    cx,
    cy,
    w * 0.068,
    h * 0.44,
    0,
    [
      [0, palette.secondary, 0.82],
      [0.45, palette.primary, 0.38],
      [1, palette.primary, 0],
    ],
    glowMult
  );

  // Full-height razor vertical optical core
  const beamW = Math.max(2.0, 4.4 * lineScale);
  const vg = ctx.createLinearGradient(cx, 0, cx, h);
  vg.addColorStop(0, rgbCss(palette.primary, 0.04));
  vg.addColorStop(0.24, rgbCss(palette.secondary, 0.48));
  vg.addColorStop(0.46, rgbCss(palette.accent, 0.94));
  vg.addColorStop(0.54, rgbCss(palette.highlight, 1.0));
  vg.addColorStop(0.68, rgbCss(palette.accent, 0.86));
  vg.addColorStop(0.88, rgbCss(palette.secondary, 0.32));
  vg.addColorStop(1, rgbCss(palette.primary, 0.04));

  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.5, beamW * 1.4, h * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Central elongated bright gold-white hotspot
  safeEllipseGrad(
    ctx,
    cx + w * 0.004,
    cy,
    Math.max(w * 0.022, 6),
    h * 0.155,
    0,
    [
      [0, palette.highlight, 0.98],
      [0.34, palette.accent, 0.84],
      [0.7, palette.secondary, 0.34],
      [1, palette.secondary, 0],
    ],
    glowMult
  );

  // Crisp 1-2px pure white-gold axis filament
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.ellipse(cx + w * 0.003, cy, Math.max(1.2, beamW * 0.45), h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ============================================================================
// 5. Crimson & Amber Top-Right Film Burn (image_7381ebae.png)
// ============================================================================
function renderCrimsonAmberFilmBurn(s: LightSceneDrawState): void {
  const { ctx, w, h, palette, glow, transparent } = s;
  const glowBoost = 0.88 + glow * 0.36;

  fillBackdrop(s, palette.isLight ? palette.base : [0, 0, 0]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Deep crimson mid-right organic lobe curving gently down toward bottom-right
  safeEllipseGrad(
    ctx,
    w * 0.69,
    h * 0.34,
    w * 0.44,
    h * 0.56,
    0.22,
    [
      [0, palette.primary, 0.92],
      [0.48, palette.primary, 0.62],
      [0.78, palette.primary, 0.18],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  safeEllipseGrad(
    ctx,
    w * 0.86,
    h * 0.72,
    w * 0.36,
    h * 0.52,
    -0.18,
    [
      [0, palette.primary, 0.88],
      [0.52, palette.primary, 0.46],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Warm scarlet-to-tangerine diagonal film burn body
  safeEllipseGrad(
    ctx,
    w * 0.84,
    h * 0.24,
    w * 0.42,
    h * 0.42,
    0.15,
    [
      [0, palette.secondary, 0.94],
      [0.48, palette.primary, 0.68],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Intense bright amber-orange corner flare at top-right
  safeEllipseGrad(
    ctx,
    w * 0.985,
    h * 0.03,
    w * 0.26,
    h * 0.28,
    0,
    [
      [0, palette.highlight, 0.98],
      [0.28, palette.accent, 0.92],
      [0.62, palette.secondary, 0.48],
      [1, palette.secondary, 0],
    ],
    glowBoost
  );

  ctx.restore();
}

// ============================================================================
// 6. Solar Top-Left Warm Film Leak (image_3eece620.png)
// ============================================================================
function renderSolarTopLeftFilmLeak(s: LightSceneDrawState): void {
  const { ctx, w, h, palette, glow, transparent } = s;
  const glowBoost = 0.88 + glow * 0.38;

  fillBackdrop(s, palette.isLight ? palette.base : [0, 0, 0]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Deep burnt-sienna/reddish atmospheric flood across upper-left & left side
  safeEllipseGrad(
    ctx,
    w * 0.16,
    h * 0.42,
    w * 0.56,
    h * 0.68,
    -0.14,
    [
      [0, palette.primary, 0.94],
      [0.46, palette.primary, 0.68],
      [0.78, palette.primary, 0.22],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Warm upper horizontal orange spill
  safeEllipseGrad(
    ctx,
    w * 0.44,
    h * 0.05,
    w * 0.46,
    h * 0.28,
    0.04,
    [
      [0, palette.secondary, 0.88],
      [0.48, palette.primary, 0.46],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Rich tangerine halo around upper-left sun core
  safeEllipseGrad(
    ctx,
    w * 0.16,
    h * 0.14,
    w * 0.36,
    h * 0.44,
    0.06,
    [
      [0, palette.accent, 0.92],
      [0.48, palette.secondary, 0.68],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Dazzling pale cream-yellow solar film bloom in top-left
  safeEllipseGrad(
    ctx,
    w * 0.155,
    h * 0.115,
    w * 0.21,
    h * 0.28,
    0.1,
    [
      [0, palette.highlight, 1.0],
      [0.36, palette.highlight, 0.88],
      [0.68, palette.accent, 0.46],
      [1, palette.secondary, 0],
    ],
    glowBoost
  );

  ctx.restore();
}

// ============================================================================
// 7. Golden Diagonal Silk Light Leak (image_6126ca97.png)
// ============================================================================
function renderGoldenDiagonalSilkLeak(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, palette, glow, transparent } = s;
  const glowBoost = 0.86 + glow * 0.4;

  fillBackdrop(s, palette.isLight ? palette.base : [0.008, 0.004, 0]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Background deep warm amber haze on left half
  safeEllipseGrad(
    ctx,
    w * 0.16,
    h * 0.62,
    w * 0.42,
    h * 0.68,
    -0.25,
    [
      [0, palette.primary, 0.72],
      [0.52, palette.primary, 0.34],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Lower-left fiery crimson-amber secondary ribbon fold
  safeEllipseGrad(
    ctx,
    w * 0.12,
    h * 0.82,
    w * 0.26,
    h * 0.38,
    -0.44,
    [
      [0, palette.secondary, 0.88],
      [0.42, palette.primary, 0.62],
      [1, palette.primary, 0],
    ],
    glowBoost
  );
  safeEllipseGrad(
    ctx,
    w * 0.16,
    h * 0.90,
    w * 0.08,
    h * 0.32,
    -0.66,
    [
      [0, palette.accent, 0.84],
      [0.55, palette.secondary, 0.36],
      [1, palette.secondary, 0],
    ],
    glowBoost
  );

  // Dominant bright canary-gold sweeping ribbon from upper-left-center toward bottom-center
  const drawSilkRibbon = (
    pts: [number, number, number, number, number, number, number, number],
    widthPx: number,
    col: [number, number, number],
    alpha: number,
    blurPx: number
  ) => {
    ctx.save();
    if (blurPx > 0.5) ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgbCss(col, alpha);
    ctx.lineWidth = Math.max(2, widthPx);
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    ctx.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
    ctx.stroke();
    ctx.restore();
  };

  drawSilkRibbon(
    [w * 0.22, h * 0.11, w * 0.33, h * 0.38, w * 0.42, h * 0.72, w * 0.56, h * 1.05],
    minDim * 0.24,
    palette.secondary,
    0.76 * glowBoost,
    minDim * 0.075
  );
  drawSilkRibbon(
    [w * 0.24, h * 0.14, w * 0.34, h * 0.42, w * 0.44, h * 0.76, w * 0.54, h * 1.04],
    minDim * 0.14,
    palette.accent,
    0.92 * glowBoost,
    minDim * 0.042
  );
  drawSilkRibbon(
    [w * 0.36, h * 0.55, w * 0.43, h * 0.75, w * 0.48, h * 0.89, w * 0.54, h * 1.04],
    minDim * 0.16,
    palette.highlight,
    0.88 * glowBoost,
    minDim * 0.055
  );

  // Subtle dark shadow trough separating left flame fold from bright golden ribbon
  if (!transparent) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = `blur(${Math.max(4, minDim * 0.032).toFixed(1)}px)`;
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.lineWidth = Math.max(4, minDim * 0.055);
    ctx.beginPath();
    ctx.moveTo(w * 0.19, h * 0.25);
    ctx.bezierCurveTo(w * 0.27, h * 0.52, w * 0.33, h * 0.78, w * 0.38, h * 1.03);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// 8. Crimson & Amber Optical Bokeh Orbs (image_ca833b6e.png)
// ============================================================================
function renderCrimsonAmberBokehOrbs(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, rng, palette, density, glow, transparent } = s;
  const glowMult = 0.85 + glow * 0.35;

  if (!transparent) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, rgbCss(palette.base, 1));
    bg.addColorStop(0.55, rgbCss(lerpRgb(palette.base, palette.primary, 0.18), 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const drawBokehOrb = (
    x: number,
    y: number,
    r: number,
    col: [number, number, number],
    rimCol: [number, number, number],
    softness: number,
    alpha: number
  ) => {
    const safeR = Math.max(4, r);
    const g = ctx.createRadialGradient(x, y, 0, x, y, safeR * (1 + softness * 0.22));
    const innerEdge = clamp(1 - softness * 0.35, 0.52, 0.88);
    g.addColorStop(0, rgbCss(col, alpha * 0.72));
    g.addColorStop(innerEdge * 0.78, rgbCss(col, alpha * 0.88));
    g.addColorStop(innerEdge, rgbCss(rimCol, alpha * 0.96));
    g.addColorStop(clamp(innerEdge + 0.09, 0.7, 0.96), rgbCss(rimCol, alpha * 0.36));
    g.addColorStop(1, rgbCss(col, 0));

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, safeR * (1 + softness * 0.22), 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Iconic preset bokeh layers matching deep DoF optical composition + subtle seed jitter
  const j = (amt: number) => (rng() - 0.5) * amt;
  const presetOrbs = [
    // Deep background large out-of-focus red bokeh circles
    { x: 0.47, y: 0.36, r: 0.20, col: palette.primary, rim: palette.secondary, soft: 0.9, a: 0.42 },
    { x: 0.69, y: 0.55, r: 0.22, col: palette.primary, rim: palette.primary, soft: 0.95, a: 0.34 },
    { x: 0.16, y: 0.57, r: 0.14, col: palette.primary, rim: palette.secondary, soft: 0.75, a: 0.46 },
    { x: 0.44, y: 0.62, r: 0.13, col: palette.primary, rim: palette.primary, soft: 0.9, a: 0.28 },
    { x: 0.10, y: 0.88, r: 0.125, col: palette.primary, rim: palette.primary, soft: 0.95, a: 0.24 },
    { x: 0.92, y: 0.73, r: 0.11, col: palette.primary, rim: palette.secondary, soft: 0.8, a: 0.36 },
    // Mid-plane luminous crimson & scarlet discs
    { x: 0.285, y: 0.26, r: 0.118, col: palette.secondary, rim: palette.secondary, soft: 0.45, a: 0.68 },
    { x: 0.80, y: 0.44, r: 0.112, col: palette.primary, rim: palette.secondary, soft: 0.5, a: 0.56 },
    { x: 0.08, y: 0.34, r: 0.085, col: palette.secondary, rim: palette.accent, soft: 0.4, a: 0.48 },
    { x: 0.285, y: 0.57, r: 0.09, col: palette.secondary, rim: palette.accent, soft: 0.32, a: 0.76 },
    { x: 0.045, y: 0.73, r: 0.072, col: palette.primary, rim: palette.secondary, soft: 0.45, a: 0.52 },
    // Crisp bright foreground warm amber-orange bokeh orbs
    { x: 0.12, y: 0.275, r: 0.062, col: palette.accent, rim: palette.highlight, soft: 0.26, a: 0.56 },
    { x: 0.335, y: 0.645, r: 0.068, col: palette.accent, rim: palette.accent, soft: 0.35, a: 0.54 },
    { x: 0.575, y: 0.335, r: 0.052, col: palette.accent, rim: palette.highlight, soft: 0.38, a: 0.50 },
    { x: 0.71, y: 0.70, r: 0.062, col: palette.secondary, rim: palette.accent, soft: 0.3, a: 0.68 },
    { x: 0.94, y: 0.79, r: 0.064, col: palette.secondary, rim: palette.accent, soft: 0.34, a: 0.58 },
  ];

  for (const orb of presetOrbs) {
    drawBokehOrb(
      w * clamp(orb.x + j(0.03), 0.02, 0.98),
      h * clamp(orb.y + j(0.03), 0.06, 0.94),
      minDim * orb.r * (0.9 + rng() * 0.18),
      orb.col,
      orb.rim,
      orb.soft,
      clamp(orb.a * glowMult, 0.1, 0.95)
    );
  }

  // Optional extra soft orbs scaled by Density slider
  const extraCount = Math.round(clamp((density - 0.45) * 14, 0, 10));
  for (let i = 0; i < extraCount; i++) {
    const colPick = rng() < 0.55 ? palette.secondary : palette.accent;
    drawBokehOrb(
      w * (0.06 + rng() * 0.88),
      h * (0.18 + rng() * 0.66),
      minDim * (0.035 + rng() * 0.07),
      colPick,
      palette.accent,
      0.35 + rng() * 0.5,
      (0.28 + rng() * 0.35) * glowMult
    );
  }

  ctx.restore();
}

// ============================================================================
// 9. Monochrome Grainy Arched Light Leak (image_cdae091d.png)
// ============================================================================
function renderMonoGrainArchLeak(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, palette, glow, seedFloat, transparent } = s;
  const glowBoost = 0.86 + glow * 0.35;

  fillBackdrop(s, palette.isLight ? palette.base : palette.base);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Soft upper misty haze
  safeEllipseGrad(
    ctx,
    w * 0.38,
    h * 0.34,
    w * 0.36,
    h * 0.30,
    -0.2,
    [
      [0, palette.secondary, 0.48],
      [0.55, palette.primary, 0.22],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  // Sweeping arched monochrome light leak curve from bottom-left arching over right
  const drawArch = (widthPx: number, col: [number, number, number], alpha: number, blurPx: number) => {
    ctx.save();
    ctx.filter = `blur(${Math.max(2, blurPx).toFixed(1)}px)`;
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgbCss(col, alpha);
    ctx.lineWidth = Math.max(4, widthPx);
    ctx.beginPath();
    ctx.moveTo(w * 0.13, h * 1.04);
    ctx.bezierCurveTo(w * 0.22, h * 0.68, w * 0.42, h * 0.44, w * 0.66, h * 0.48);
    ctx.bezierCurveTo(w * 0.82, h * 0.51, w * 0.94, h * 0.64, w * 1.04, h * 0.78);
    ctx.stroke();
    ctx.restore();
  };

  drawArch(minDim * 0.24, palette.secondary, 0.56 * glowBoost, minDim * 0.085);
  drawArch(minDim * 0.13, palette.accent, 0.72 * glowBoost, minDim * 0.042);

  // Bright vertical/curved bottom-left origin stem
  safeEllipseGrad(
    ctx,
    w * 0.20,
    h * 0.76,
    w * 0.11,
    h * 0.36,
    0.32,
    [
      [0, palette.highlight, 0.78],
      [0.45, palette.accent, 0.44],
      [1, palette.secondary, 0],
    ],
    glowBoost
  );

  ctx.restore();

  if (!transparent) {
    applyAnalogGrainOverlay(ctx, w, h, minDim, seedFloat, true, 0.32);
  }
}

// ============================================================================
// 10. Monochrome Grainy Diagonal Prism Bloom (image_171103bc.png)
// ============================================================================
function renderMonoGrainPrismBloom(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, palette, glow, seedFloat, transparent } = s;
  const glowBoost = 0.88 + glow * 0.36;

  fillBackdrop(s, palette.isLight ? palette.base : palette.base);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  // Intense bright silver-white bloom in top-left corner and left edge
  safeEllipseGrad(
    ctx,
    w * 0.05,
    h * 0.28,
    w * 0.22,
    h * 0.58,
    -0.08,
    [
      [0, palette.highlight, 0.92],
      [0.45, palette.accent, 0.52],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  const drawFingerRay = (
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    widthPx: number,
    col: [number, number, number],
    alpha: number,
    blurPx: number
  ) => {
    ctx.save();
    ctx.filter = `blur(${Math.max(2, blurPx).toFixed(1)}px)`;
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgbCss(col, alpha);
    ctx.lineWidth = Math.max(3, widthPx);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  // Diagonal splitting prism fingers fanning down-right from upper-left
  drawFingerRay(w * 0.01, h * 0.08, w * 0.22, h * 0.44, w * 0.44, h * 0.84, minDim * 0.055, palette.accent, 0.62 * glowBoost, minDim * 0.036);
  drawFingerRay(w * 0.02, h * 0.06, w * 0.38, h * 0.40, w * 0.79, h * 0.79, minDim * 0.065, palette.highlight, 0.74 * glowBoost, minDim * 0.032);
  drawFingerRay(w * 0.02, h * 0.04, w * 0.48, h * 0.24, w * 0.93, h * 0.46, minDim * 0.072, palette.accent, 0.58 * glowBoost, minDim * 0.038);

  // Soft rounded glowing tips on the two rightward prism fingers
  safeEllipseGrad(
    ctx,
    w * 0.79,
    h * 0.795,
    w * 0.075,
    h * 0.052,
    0.58,
    [
      [0, palette.highlight, 0.94],
      [0.52, palette.accent, 0.45],
      [1, palette.primary, 0],
    ],
    glowBoost
  );
  safeEllipseGrad(
    ctx,
    w * 0.93,
    h * 0.465,
    w * 0.065,
    h * 0.058,
    0.24,
    [
      [0, palette.highlight, 0.9],
      [0.54, palette.accent, 0.42],
      [1, palette.primary, 0],
    ],
    glowBoost
  );

  ctx.restore();

  if (!transparent) {
    applyAnalogGrainOverlay(ctx, w, h, minDim, seedFloat, true, 0.28);
  }
}

// ============================================================================
// 11. Diagonal Silver Volumetric God Rays (image_eaaa26f8.png)
// ============================================================================
function renderSilverDiagonalGodRays(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, rng, palette, density, glow, transparent } = s;
  const glowBoost = 0.82 + glow * 0.42;
  const ox = w * 0.18;
  const oy = -h * 0.05;
  const maxLen = Math.hypot(w, h) * 1.18;

  fillBackdrop(s, palette.isLight ? palette.base : [0, 0, 0]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  const drawRayCone = (angleDeg: number, spreadDeg: number, lenFactor: number, alpha: number, col: [number, number, number]) => {
    const a1 = ((angleDeg - spreadDeg * 0.5) * Math.PI) / 180;
    const a2 = ((angleDeg + spreadDeg * 0.5) * Math.PI) / 180;
    const mid = (a1 + a2) * 0.5;
    const r = maxLen * lenFactor;

    const grad = ctx.createLinearGradient(ox, oy, ox + Math.cos(mid) * r, oy + Math.sin(mid) * r);
    grad.addColorStop(0, rgbCss(col, clamp(alpha, 0, 1)));
    grad.addColorStop(0.28, rgbCss(col, clamp(alpha * 0.68, 0, 1)));
    grad.addColorStop(0.62, rgbCss(palette.secondary, clamp(alpha * 0.24, 0, 1)));
    grad.addColorStop(1, rgbCss(palette.primary, 0));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(a1) * r, oy + Math.sin(a1) * r);
    ctx.lineTo(ox + Math.cos(a2) * r, oy + Math.sin(a2) * r);
    ctx.closePath();
    ctx.fill();
  };

  // Steep faint leftward ray
  drawRayCone(104, 8.5, 0.92, 0.28 * glowBoost, palette.accent);

  // Broad atmospheric base cone fanning down-right
  drawRayCone(54, 42, 1.0, 0.24 * glowBoost, palette.secondary);

  // Crisp signature bright god-ray shafts
  const shafts: Array<[number, number, number, number]> = [
    [71, 6.2, 0.96, 0.46],
    [64, 5.4, 0.92, 0.72],
    [57, 4.2, 0.95, 0.54],
    [51, 3.8, 0.92, 0.62],
    [45, 3.2, 0.98, 0.48],
    [39, 3.0, 0.96, 0.74],
    [33, 2.6, 0.94, 0.52],
    [28, 3.8, 0.88, 0.28],
  ];

  for (const [ang, spr, lf, al] of shafts) {
    drawRayCone(ang, spr, lf, al * glowBoost, palette.highlight);
    drawRayCone(ang + (rng() - 0.5) * 0.6, spr * 0.45, lf * 0.96, al * 0.55 * glowBoost, [1, 1, 1]);
  }

  // Subtle dark shadow clefts between upper crisp rays for realistic crispness
  if (!transparent) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const darkAngles = [42.5, 48.2, 60.5];
    for (const da of darkAngles) {
      const a1 = ((da - 0.6) * Math.PI) / 180;
      const a2 = ((da + 0.6) * Math.PI) / 180;
      const r = maxLen * 0.95;
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(a1) * r, oy + Math.sin(a1) * r);
      ctx.lineTo(ox + Math.cos(a2) * r, oy + Math.sin(a2) * r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Delicate tiny luminous dust motes suspended near top ray streams
  const moteCount = Math.round(28 + density * 44);
  for (let i = 0; i < moteCount; i++) {
    const t = Math.pow(rng(), 0.75) * 0.68;
    const ang = ((28 + rng() * 76) * Math.PI) / 180;
    const mx = ox + Math.cos(ang) * maxLen * t;
    const my = oy + Math.sin(ang) * maxLen * t;
    if (mx < 0 || mx > w || my < 0 || my > h) continue;
    const r = Math.max(0.7, (0.65 + rng() * 1.35) * (minDim / 900));
    ctx.fillStyle = rgbCss(palette.highlight, (0.28 + rng() * 0.6) * (1 - t * 0.8));
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// 12. Golden Volumetric Spotlight Cone & Dust (image_467fbdae.png)
// ============================================================================
function renderGoldenVolumetricDustCone(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, rng, palette, density, glow, transparent } = s;
  const glowBoost = 0.85 + glow * 0.42;
  const apexX = w * 0.532;
  const apexY = h * 0.055;
  const coneLen = h * 0.92;

  fillBackdrop(s, palette.isLight ? palette.base : [0, 0, 0]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  const drawGoldRay = (degOffVertical: number, spreadDeg: number, lenFactor: number, alpha: number, col: [number, number, number]) => {
    const baseRad = Math.PI * 0.5 + (degOffVertical * Math.PI) / 180;
    const a1 = baseRad - (spreadDeg * 0.5 * Math.PI) / 180;
    const a2 = baseRad + (spreadDeg * 0.5 * Math.PI) / 180;
    const r = coneLen * lenFactor;

    const grad = ctx.createLinearGradient(
      apexX,
      apexY,
      apexX + Math.cos(baseRad) * r,
      apexY + Math.sin(baseRad) * r
    );
    grad.addColorStop(0, rgbCss(palette.highlight, clamp(alpha, 0, 1)));
    grad.addColorStop(0.24, rgbCss(col, clamp(alpha * 0.85, 0, 1)));
    grad.addColorStop(0.62, rgbCss(palette.secondary, clamp(alpha * 0.42, 0, 1)));
    grad.addColorStop(1, rgbCss(palette.primary, 0));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX + Math.cos(a1) * r, apexY + Math.sin(a1) * r);
    ctx.lineTo(apexX + Math.cos(a2) * r, apexY + Math.sin(a2) * r);
    ctx.closePath();
    ctx.fill();
  };

  // Soft wide outer volumetric golden cone envelope
  drawGoldRay(2, 54, 0.98, 0.22 * glowBoost, palette.primary);
  drawGoldRay(1, 38, 0.95, 0.34 * glowBoost, palette.secondary);

  // Layered golden-cream rays fanning across the cone
  const raySpecs: Array<[number, number, number, number]> = [
    [-25, 9, 0.78, 0.26],
    [-18, 7.5, 0.92, 0.44],
    [-12, 6, 0.96, 0.72],
    [-6, 5.2, 1.0, 0.62],
    [-1, 6.2, 0.98, 0.88],
    [5, 5.5, 0.98, 0.76],
    [11, 5.8, 0.92, 0.68],
    [17, 6.8, 0.88, 0.46],
    [24, 8, 0.76, 0.24],
  ];

  for (const [deg, spr, lf, al] of raySpecs) {
    drawGoldRay(deg, spr, lf, al * glowBoost, palette.accent);
    drawGoldRay(deg + (rng() - 0.5) * 1.1, spr * 0.42, lf * 0.88, al * 0.58 * glowBoost, palette.highlight);
  }

  // Fine interior volumetric streaks
  const fineCount = Math.round(14 + density * 14);
  for (let i = 0; i < fineCount; i++) {
    const deg = (rng() - 0.5) * 44;
    const spr = 0.9 + rng() * 1.8;
    const lf = 0.68 + rng() * 0.34;
    drawGoldRay(deg, spr, lf, (0.16 + rng() * 0.26) * glowBoost, palette.highlight);
  }

  // Intense radiant cream-white apex glow at top tip of cone
  safeEllipseGrad(
    ctx,
    apexX,
    apexY + h * 0.08,
    w * 0.045,
    h * 0.14,
    0,
    [
      [0, palette.highlight, 0.96],
      [0.45, palette.accent, 0.55],
      [1, palette.secondary, 0],
    ],
    glowBoost
  );

  // Glistening golden atmospheric dust motes suspended inside the spotlight cone
  const dustCount = Math.round(80 + density * 160);
  for (let i = 0; i < dustCount; i++) {
    const t = 0.08 + Math.pow(rng(), 0.85) * 0.76;
    const halfConeRad = ((22 + t * 8) * Math.PI) / 180;
    const ang = Math.PI * 0.5 + (rng() - 0.5) * 2 * halfConeRad;
    const dist = coneLen * t;
    const dx = apexX + Math.cos(ang) * dist;
    const dy = apexY + Math.sin(ang) * dist;
    const r = Math.max(0.7, (0.65 + rng() * 1.9) * (minDim / 880));
    const fade = (1 - Math.abs(ang - Math.PI * 0.5) / halfConeRad) * (1 - t * 0.55);
    ctx.fillStyle = rgbCss(palette.highlight, clamp((0.25 + rng() * 0.68) * fade * glowBoost, 0, 0.95));
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// 13. Tri-Color Prism Analog Grain Light Leak (image_c7cad4d4.png)
// ============================================================================
function renderTricolorPrismGrainLeak(s: LightSceneDrawState): void {
  const { ctx, w, h, minDim, palette, glow, seedFloat, transparent } = s;
  const glowBoost = 0.9 + glow * 0.36;

  fillBackdrop(s, palette.isLight ? palette.base : [0.008, 0.008, 0.01]);

  ctx.save();
  ctx.globalCompositeOperation = transparent ? 'source-over' : 'screen';

  const isMonoPalette =
    Math.abs(palette.primary[0] - palette.primary[2]) < 0.08 &&
    Math.abs(palette.secondary[0] - palette.secondary[2]) < 0.08;

  const amberDeep: [number, number, number] = isMonoPalette ? palette.primary : [0.76, 0.36, 0.06];
  const amberBright: [number, number, number] = isMonoPalette ? palette.accent : [0.96, 0.62, 0.14];
  const amberCore: [number, number, number] = isMonoPalette ? palette.highlight : [1.0, 0.92, 0.72];
  const coralMid: [number, number, number] = isMonoPalette ? palette.secondary : [0.90, 0.24, 0.22];
  const coralLight: [number, number, number] = isMonoPalette ? palette.accent : [0.98, 0.44, 0.40];
  const cyanDeep: [number, number, number] = isMonoPalette ? palette.primary : [0.02, 0.48, 0.88];
  const cyanBright: [number, number, number] = isMonoPalette ? palette.accent : [0.18, 0.78, 0.98];
  const cyanCore: [number, number, number] = isMonoPalette ? palette.highlight : [0.82, 0.96, 1.0];

  // Bottom-left golden-amber climbing prism segment
  safeEllipseGrad(
    ctx,
    w * 0.23,
    h * 0.80,
    w * 0.25,
    h * 0.44,
    0.45,
    [
      [0, amberBright, 0.88],
      [0.48, amberDeep, 0.66],
      [0.82, amberDeep, 0.22],
      [1, amberDeep, 0],
    ],
    glowBoost
  );

  // Hot luminous cream-gold core along lower-left curve
  safeEllipseGrad(
    ctx,
    w * 0.16,
    h * 0.88,
    w * 0.105,
    h * 0.26,
    0.55,
    [
      [0, amberCore, 0.96],
      [0.42, amberBright, 0.72],
      [1, amberDeep, 0],
    ],
    glowBoost
  );

  // Center warm coral-crimson horizontal bridge
  safeEllipseGrad(
    ctx,
    w * 0.59,
    h * 0.56,
    w * 0.35,
    h * 0.21,
    -0.02,
    [
      [0, coralMid, 0.92],
      [0.48, coralMid, 0.56],
      [0.82, coralMid, 0.16],
      [1, coralMid, 0],
    ],
    glowBoost
  );

  // Mid-right vibrant coral highlight streak
  safeEllipseGrad(
    ctx,
    w * 0.73,
    h * 0.57,
    w * 0.18,
    h * 0.095,
    -0.06,
    [
      [0, coralLight, 0.92],
      [0.52, coralMid, 0.52],
      [1, coralMid, 0],
    ],
    glowBoost
  );

  // Upper-right electric cyan-blue prism lobe
  safeEllipseGrad(
    ctx,
    w * 0.73,
    h * 0.18,
    w * 0.24,
    h * 0.36,
    -0.38,
    [
      [0, cyanBright, 0.88],
      [0.46, cyanDeep, 0.68],
      [0.84, cyanDeep, 0.16],
      [1, cyanDeep, 0],
    ],
    glowBoost
  );

  // Crisp bright ice-cyan crescent rim hugging top-right edge
  safeEllipseGrad(
    ctx,
    w * 0.855,
    h * 0.14,
    w * 0.075,
    h * 0.26,
    -0.42,
    [
      [0, cyanCore, 0.94],
      [0.45, cyanBright, 0.64],
      [1, cyanBright, 0],
    ],
    glowBoost
  );

  ctx.restore();

  if (!transparent) {
    applyAnalogGrainOverlay(ctx, w, h, minDim, seedFloat, false, 0.36);
  }
}

// ============================================================================
// Master Dispatcher
// ============================================================================
export function renderSignatureLightScene(
  s: LightSceneDrawState,
  styleId: SignatureLightStyleId
): void {
  switch (styleId) {
    case 'cyan-cobalt-bokeh-leak':
      renderCyanCobaltBokehLeak(s);
      break;
    case 'triple-cyan-anamorphic-bars':
      renderTripleCyanAnamorphicBars(s);
      break;
    case 'golden-corner-prism-leak':
      renderGoldenCornerPrismLeak(s);
      break;
    case 'vertical-amber-beam-flare':
      renderVerticalAmberBeamFlare(s);
      break;
    case 'crimson-amber-film-burn':
      renderCrimsonAmberFilmBurn(s);
      break;
    case 'solar-top-left-film-leak':
      renderSolarTopLeftFilmLeak(s);
      break;
    case 'golden-diagonal-silk-leak':
      renderGoldenDiagonalSilkLeak(s);
      break;
    case 'crimson-amber-bokeh-orbs':
      renderCrimsonAmberBokehOrbs(s);
      break;
    case 'mono-grain-arch-leak':
      renderMonoGrainArchLeak(s);
      break;
    case 'mono-grain-prism-bloom':
      renderMonoGrainPrismBloom(s);
      break;
    case 'silver-diagonal-god-rays':
      renderSilverDiagonalGodRays(s);
      break;
    case 'golden-volumetric-dust-cone':
      renderGoldenVolumetricDustCone(s);
      break;
    case 'tricolor-prism-grain-leak':
      renderTricolorPrismGrainLeak(s);
      break;
  }
}
