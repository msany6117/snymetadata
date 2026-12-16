// High-Demand Commercial Tech Waves, Matrices, Grids, Speed Rays, Halftones & 70s Groovy Renderers (16 styles)
// Clean procedural Canvas2D implementations designed for 1080p, 4K & 8K fidelity with zero watermarks.

export type SignatureTechStyleId =
  | 'dotted-magenta-wave-surface'
  | 'twisted-helix-dot-ribbon'
  | 'wavy-cyan-pixel-matrix'
  | 'cobalt-mosaic-square-grid'
  | 'curved-hex-dot-wave'
  | 'vertical-binary-code-rain'
  | 'binary-laser-pulse-matrix'
  | 'dotted-audio-equalizer-wave'
  | 'cobalt-micro-square-mesh'
  | 'precision-flare-tech-grid'
  | 'crimson-binary-vignette-matrix'
  | 'crimson-side-halftone-waves'
  | 'groovy-twisted-sunburst-rays'
  | 'groovy-psychedelic-marble-waves'
  | 'neon-speed-warp-rays'
  | 'cobalt-radial-glow-grid';

export const SIGNATURE_TECH_STYLE_IDS = new Set<string>([
  'dotted-magenta-wave-surface',
  'twisted-helix-dot-ribbon',
  'wavy-cyan-pixel-matrix',
  'cobalt-mosaic-square-grid',
  'curved-hex-dot-wave',
  'vertical-binary-code-rain',
  'binary-laser-pulse-matrix',
  'dotted-audio-equalizer-wave',
  'cobalt-micro-square-mesh',
  'precision-flare-tech-grid',
  'crimson-binary-vignette-matrix',
  'crimson-side-halftone-waves',
  'groovy-twisted-sunburst-rays',
  'groovy-psychedelic-marble-waves',
  'neon-speed-warp-rays',
  'cobalt-radial-glow-grid',
]);

export function isSignatureTechStyle(styleId?: string): styleId is SignatureTechStyleId {
  return Boolean(styleId && SIGNATURE_TECH_STYLE_IDS.has(styleId));
}

export interface TechScenePalette {
  base: [number, number, number];
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
  isLight: boolean;
}

export interface TechSceneDrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  scale: number;
  lineScale: number;
  geoScale: number;
  rng: () => number;
  palette: TechScenePalette;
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

function hash2D(ix: number, iy: number, seed: number): number {
  const s = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeDotSprite(rgb: [number, number, number], soft = false): HTMLCanvasElement {
  const size = soft ? 48 : 32;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const half = size * 0.5;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  if (soft) {
    grad.addColorStop(0, rgbCss(rgb, 0.85));
    grad.addColorStop(0.42, rgbCss(rgb, 0.36));
    grad.addColorStop(1, rgbCss(rgb, 0));
  } else {
    grad.addColorStop(0, rgbCss([1, 1, 1], 0.96));
    grad.addColorStop(0.32, rgbCss(rgb, 0.92));
    grad.addColorStop(0.68, rgbCss(rgb, 0.22));
    grad.addColorStop(1, rgbCss(rgb, 0));
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function drawCrossFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  coreCol: [number, number, number],
  haloCol: [number, number, number],
  alpha: number,
  horizRatio = 1,
  vertRatio = 1
) {
  if (r <= 0.5 || alpha <= 0.01) return;
  const rad = Math.max(1, r);
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, rgbCss(coreCol, alpha));
  g.addColorStop(0.26, rgbCss(haloCol, alpha * 0.6));
  g.addColorStop(1, rgbCss(haloCol, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();

  const sx = rad * 1.45 * horizRatio;
  const sy = rad * 1.45 * vertRatio;
  const w = Math.max(0.7, rad * 0.075);
  ctx.fillStyle = rgbCss(coreCol, alpha * 0.78);
  if (sx > 1) {
    ctx.beginPath();
    ctx.moveTo(x - sx, y);
    ctx.lineTo(x, y - w);
    ctx.lineTo(x + sx, y);
    ctx.lineTo(x, y + w);
    ctx.closePath();
    ctx.fill();
  }
  if (sy > 1) {
    ctx.beginPath();
    ctx.moveTo(x, y - sy);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y + sy);
    ctx.lineTo(x - w, y);
    ctx.closePath();
    ctx.fill();
  }
}

// ============================================================================
// 1. Dotted 3D Magenta Wave Surface (image_5722a39a)
// ============================================================================

function renderDottedMagentaWaveSurface(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, warp, seedFloat, transparent } = s;
  if (!transparent) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (palette.isLight) {
      bg.addColorStop(0, rgbCss(palette.primary, 0.85));
      bg.addColorStop(0.55, rgbCss(palette.base, 1));
      bg.addColorStop(1, rgbCss(palette.base, 1));
    } else {
      bg.addColorStop(0, rgbCss(lerpRgb(palette.accent, palette.secondary, 0.22), 1));
      bg.addColorStop(0.38, rgbCss(palette.primary, 1));
      bg.addColorStop(1, rgbCss(palette.base, 1));
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const dotCol = palette.isLight ? palette.accent : lerpRgb(palette.accent, palette.highlight, 0.35);
  const sprite = makeDotSprite(dotCol, false);

  const cols = Math.round(42 + density * 20);
  const rows = Math.round(28 + density * 12);
  const warpMult = 0.7 + warp * 0.7;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  for (let c = 0; c <= cols; c++) {
    const u = c / cols;
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      // 3D wave mesh fold dropping from upper-left to bottom-right
      const waveA = Math.sin(u * 4.5 + v * 2.1 + seedFloat * 0.15) * 0.17 * warpMult;
      const waveB = Math.cos(u * 8.2 - v * 3.4) * 0.08 * warpMult;
      const sx = w * (u * 1.12 - 0.06 + (1 - v) * 0.06 * Math.sin(u * 3.2));
      const baseY = h * (-0.06 + v * 0.92 + u * 0.16);
      const sy = baseY + h * (waveA + waveB) * (0.45 + 0.55 * v);

      const heightShade = clamp(1 - v * 0.72 + Math.sin(u * 5 + v * 2) * 0.2, 0.08, 1);
      const dotR = Math.max(0.9, s.scale * (1.2 + heightShade * 4.4));
      ctx.globalAlpha = clamp(heightShade * (0.48 + glow * 0.45), 0.06, 0.94);
      ctx.drawImage(sprite, sx - dotR, sy - dotR, dotR * 2, dotR * 2);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// 2. Twisted Helix Dot Ribbon (image_8ab91352)
// ============================================================================

function renderTwistedHelixDotRibbon(s: TechSceneDrawState) {
  const { ctx, w, h, minDim, palette, glow, density, warp, seedFloat, transparent } = s;
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  const dotCol = palette.isLight ? palette.primary : lerpRgb(palette.accent, palette.highlight, 0.2);
  const sprite = makeDotSprite(dotCol, false);

  const lanes = Math.round(13 + density * 6);
  const steps = Math.round(95 + density * 40);
  const twistSpan = 2.6 + warp * 1.1;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Ribbon path sweeping from left-mid, dipping into pinch twist at center, fanning wide up-right
    const cx = w * (-0.06 + t * 1.12 + Math.sin(t * Math.PI * 1.6 + seedFloat * 0.1) * 0.08);
    const cy =
      h *
      (0.36 +
        Math.sin(t * Math.PI * 1.9 + 0.25) * 0.34 -
        Math.pow(Math.max(0, t - 0.58), 1.4) * 0.95);
    const dx = w * 1.12;
    const dy =
      h *
      (Math.cos(t * Math.PI * 1.9 + 0.25) * 0.34 * Math.PI * 1.9 -
        (t > 0.58 ? 1.4 * Math.pow(t - 0.58, 0.4) * 0.95 : 0));
    const nLen = Math.hypot(dx, dy) || 1;
    const nx = -dy / nLen;
    const ny = dx / nLen;

    const twistAng = -0.35 + t * twistSpan;
    const widthEnv = minDim * (0.14 + 0.34 * Math.pow(t, 1.35) + 0.08 * (1 - t));
    const pinchBoost = 0.55 + 0.45 * (1 - Math.abs(Math.cos(twistAng)));

    for (let l = 0; l < lanes; l++) {
      const u = (l / (lanes - 1) - 0.5) * 2;
      const offset = u * widthEnv * Math.cos(twistAng);
      const px = cx + nx * offset + Math.sin(twistAng) * u * minDim * 0.05;
      const py = cy + ny * offset + Math.sin(twistAng) * u * minDim * 0.04;
      const edgeFade = 1 - Math.abs(u) * 0.28;
      const r = Math.max(1.0, s.scale * (1.8 + pinchBoost * 2.2) * edgeFade);
      ctx.globalAlpha = clamp((0.36 + 0.54 * pinchBoost) * edgeFade * (0.55 + glow * 0.4), 0.1, 0.95);
      ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// 3. Wavy Cyan Pixel Square Matrix (image_81daa7cd)
// ============================================================================

function renderWavyCyanPixelMatrix(s: TechSceneDrawState) {
  const { ctx, w, h, palette, density, warp, seedFloat, transparent } = s;
  if (!transparent) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, rgbCss(palette.primary, 1));
    bg.addColorStop(0.55, rgbCss(lerpRgb(palette.primary, palette.base, 0.55), 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(72 + density * 24);
  const cell = w / cols;
  const rows = Math.ceil(h / cell);
  const wScale = 0.75 + warp * 0.5;

  ctx.save();
  for (let ry = 0; ry < rows; ry++) {
    const ny = (ry + 0.5) / rows;
    for (let cx = 0; cx < cols; cx++) {
      const nx = (cx + 0.5) / cols;
      // Diagonal flowing wave crests across upper-left & center-right leaving bottom-left clean
      const wave =
        Math.sin(nx * 4.4 * wScale + ny * 3.1 + 0.4) * 0.42 +
        Math.cos(nx * 7.2 - ny * 4.8 * wScale + 1.2) * 0.28 +
        (1 - ny * 0.85 - nx * 0.25) * 0.45;
      const crestBand = Math.exp(-Math.pow(ny - (0.36 + 0.26 * Math.sin(nx * 3.4 - 0.5)), 2) / 0.11);
      const field = clamp(wave * 0.55 + crestBand * 0.58, 0, 1.2);
      const jitter = hash2D(cx, ry, seedFloat);
      const strength = clamp(field * (0.45 + jitter * 0.68) - 0.18, 0, 1);
      if (strength < 0.04) continue;

      const sq = cell * (0.14 + strength * 0.72);
      const col = lerpRgb(palette.secondary, lerpRgb(palette.accent, palette.highlight, 0.35), strength);
      ctx.fillStyle = rgbCss(col, clamp(0.18 + strength * 0.78, 0.1, 0.96));
      ctx.fillRect(cx * cell + (cell - sq) * 0.5, ry * cell + (cell - sq) * 0.5, sq, sq);
    }
  }
  ctx.restore();
}

// ============================================================================
// 4. Cobalt & White Mosaic Square Grid (image_7e13aea2)
// ============================================================================

function renderCobaltMosaicSquareGrid(s: TechSceneDrawState) {
  const { ctx, w, h, palette, density, warp, seedFloat, transparent } = s;
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(58 + density * 22);
  const cell = w / cols;
  const rows = Math.ceil(h / cell);
  const wM = 0.8 + warp * 0.45;

  ctx.save();
  for (let ry = 0; ry < rows; ry++) {
    const ny = (ry + 0.5) / rows;
    for (let cx = 0; cx < cols; cx++) {
      const nx = (cx + 0.5) / cols;
      const flow =
        0.5 +
        0.32 * Math.sin(nx * 5.2 * wM - ny * 4.4 + 0.6) +
        0.22 * Math.cos(nx * 3.1 + ny * 5.8 - 0.8);
      const rnd = hash2D(cx, ry, seedFloat + 11.3);
      const active = clamp(flow * 0.8 + rnd * 0.35 - 0.15, 0, 1);

      const sizeFactor = active < 0.2 ? 0.14 : 0.32 + active * 0.48;
      const sq = cell * sizeFactor;
      const tone =
        rnd > 0.82 && active > 0.52
          ? palette.highlight
          : lerpRgb(palette.secondary, palette.accent, clamp(active * 0.8 + rnd * 0.25, 0, 1));
      ctx.fillStyle = rgbCss(tone, clamp(0.22 + active * 0.74, 0.18, 0.96));
      ctx.fillRect(cx * cell + (cell - sq) * 0.5, ry * cell + (cell - sq) * 0.5, sq, sq);
    }
  }
  ctx.restore();
}

// ============================================================================
// 5. Curved 3D Hex Dot Wave Surface (image_f8b8e562)
// ============================================================================

function renderCurvedHexDotWave(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, warp, seedFloat, transparent } = s;
  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.15, h * 0.12, 0, w * 0.45, h * 0.5, Math.max(w, h) * 0.8);
    bg.addColorStop(0, rgbCss(palette.primary, 0.9));
    bg.addColorStop(0.55, rgbCss(palette.base, 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(78 + density * 28);
  const rows = Math.round(34 + density * 14);
  const warpAmt = 0.75 + warp * 0.55;

  const dotCol = palette.isLight ? palette.primary : palette.accent;
  const hiCol = palette.highlight;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = (c + (r % 2) * 0.5) / cols;
      // Sweeping perspective curve rising up-right with dramatic curved ribbon folds
      const crest = Math.sin(u * 3.8 + v * 2.4 + seedFloat * 0.1) * 0.18 * warpAmt;
      const fold = Math.cos(u * 7.6 - v * 3.2) * 0.08 * warpAmt;
      const sx = w * (u * 1.12 - 0.06 + (v - 0.5) * 0.12);
      const sy = h * (0.28 + v * 0.62 - u * 0.34 + crest + fold);

      if (sy < -10 || sy > h + 10) continue;
      // Compute surface ridge brightness from slope + fold crest
      const ridge = clamp(0.55 + Math.cos(u * 5.2 + v * 2.6) * 0.35 + (1 - v) * 0.25, 0.08, 1);
      const hexR = Math.max(1.0, s.scale * (1.2 + ridge * 3.1) * (0.65 + (1 - u) * 0.45));
      const col = lerpRgb(palette.secondary, lerpRgb(dotCol, hiCol, ridge * 0.55), ridge);
      ctx.fillStyle = rgbCss(col, clamp(ridge * (0.45 + glow * 0.5), 0.08, 0.94));

      // Crisp 6-sided hexagon micro-cell
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const hx = sx + Math.cos(a) * hexR;
        const hy = sy + Math.sin(a) * hexR;
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// 6. Electric Blue Vertical Binary Code Rain (image_48934fef)
// ============================================================================

function renderVerticalBinaryCodeRain(s: TechSceneDrawState) {
  const { ctx, w, h, rng, palette, glow, density, seedFloat, transparent } = s;
  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.55, 0, 0, w * 0.52, h * 0.3, Math.max(w, h) * 0.72);
    bg.addColorStop(0, rgbCss(lerpRgb(palette.secondary, palette.accent, 0.45), 0.96));
    bg.addColorStop(0.45, rgbCss(palette.primary, 0.92));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(78 + density * 34);
  const colW = w / cols;
  const fontPx = Math.max(7, Math.round(colW * 0.92));
  const rowStep = fontPx * 1.18;
  const rows = Math.ceil(h / rowStep);

  ctx.save();
  ctx.font = `600 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Vertical bright rain light beams behind select columns
  const beamCols = new Set<number>();
  for (let c = 0; c < cols; c++) {
    if (hash2D(c, 3, seedFloat) > 0.78) beamCols.add(c);
  }

  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  for (const c of beamCols) {
    const x = (c + 0.5) * colW;
    const len = h * (0.45 + hash2D(c, 7, seedFloat) * 0.5);
    const beamG = ctx.createLinearGradient(x, 0, x, len);
    beamG.addColorStop(0, rgbCss(palette.accent, 0.42 * (0.5 + glow * 0.5)));
    beamG.addColorStop(0.65, rgbCss(palette.secondary, 0.14));
    beamG.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = beamG;
    ctx.fillRect(x - colW * 0.45, 0, colW * 0.9, len);
  }

  // Render binary digits column by column
  for (let c = 0; c < cols; c++) {
    const x = (c + 0.5) * colW;
    const isHero = beamCols.has(c);
    const colFadeH = 0.5 + hash2D(c, 19, seedFloat) * 0.5;
    for (let r = 0; r < rows; r++) {
      const ny = (r + 0.5) / rows;
      if (ny > colFadeH && !isHero) continue;
      const bit = hash2D(c, r, seedFloat * 1.7) > 0.48 ? '1' : '0';
      const vFade = clamp(1 - ny / Math.max(0.2, colFadeH), 0.05, 1);
      const isHotDigit = isHero && hash2D(c, r + 91, seedFloat) > 0.91;

      const alpha = isHotDigit
        ? 0.98
        : isHero
          ? clamp(0.28 + vFade * 0.58, 0.1, 0.9)
          : clamp(0.08 + vFade * 0.34, 0.05, 0.45);
      ctx.fillStyle = rgbCss(isHotDigit ? palette.highlight : isHero ? palette.accent : palette.secondary, alpha);
      ctx.fillText(bit, x, (r + 0.5) * rowStep);

      if (isHotDigit && rng() < 0.45) {
        drawCrossFlare(
          ctx,
          x,
          (r + 0.5) * rowStep,
          Math.max(8, colW * 1.8),
          palette.highlight,
          palette.accent,
          0.75 * (0.5 + glow * 0.5),
          0.8,
          1.4
        );
      }
    }
  }
  ctx.restore();
}

// ============================================================================
// 7. Binary Audio Wave & Horizontal Laser Streaks (image_70e841e9)
// ============================================================================

function renderBinaryLaserPulseMatrix(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, seedFloat, transparent } = s;
  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    bg.addColorStop(0, rgbCss(palette.primary, 0.72));
    bg.addColorStop(0.55, rgbCss(palette.base, 0.96));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(52 + density * 24);
  const colW = w / cols;
  const fontPx = Math.max(8, Math.round(colW * 0.72));
  const rowStep = fontPx * 1.24;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  ctx.font = `600 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const laserYs: number[] = [h * 0.43, h * 0.51, h * 0.58];

  for (let c = 0; c < cols; c++) {
    const u = c / cols;
    const x = (c + 0.5) * colW;
    const waveHalfH =
      h *
      (0.11 +
        0.24 * Math.sin(u * Math.PI) * (0.45 + 0.55 * hash2D(c, 5, seedFloat)) +
        0.06 * Math.abs(Math.sin(u * 19)));
    const isBrightCol = hash2D(c, 13, seedFloat) > 0.76;

    if (isBrightCol) {
      const vg = ctx.createLinearGradient(x, h * 0.5 - waveHalfH * 1.2, x, h * 0.5 + waveHalfH * 1.2);
      vg.addColorStop(0, rgbCss(palette.base, 0));
      vg.addColorStop(0.5, rgbCss(palette.accent, 0.34 * (0.5 + glow * 0.5)));
      vg.addColorStop(1, rgbCss(palette.base, 0));
      ctx.fillStyle = vg;
      ctx.fillRect(x - colW * 0.38, h * 0.5 - waveHalfH * 1.2, colW * 0.76, waveHalfH * 2.4);
    }

    const rowCount = Math.floor(waveHalfH / rowStep);
    for (let r = -rowCount; r <= rowCount; r++) {
      const py = h * 0.5 + r * rowStep;
      const vFade = clamp(1 - Math.abs(r) / Math.max(1, rowCount + 0.5), 0.08, 1);
      const bit = hash2D(c, r + 40, seedFloat) > 0.48 ? '1' : '0';
      ctx.fillStyle = rgbCss(
        isBrightCol ? palette.highlight : palette.accent,
        vFade * (isBrightCol ? 0.85 : 0.46)
      );
      ctx.fillText(bit, x, py);
    }
  }

  // Sharp horizontal white-cyan laser flares intersecting the vertical columns
  for (let i = 0; i < laserYs.length; i++) {
    const ly = laserYs[i] + (hash2D(i, 7, seedFloat) - 0.5) * h * 0.05;
    const x0 = w * (0.04 + i * 0.14);
    const x1 = w * (0.64 + i * 0.16);
    const lg = ctx.createLinearGradient(x0, ly, x1, ly);
    lg.addColorStop(0, rgbCss(palette.base, 0));
    lg.addColorStop(0.35, rgbCss(palette.accent, 0.82));
    lg.addColorStop(0.5, rgbCss(palette.highlight, 0.98));
    lg.addColorStop(0.65, rgbCss(palette.accent, 0.82));
    lg.addColorStop(1, rgbCss(palette.base, 0));
    ctx.strokeStyle = lg;
    ctx.lineWidth = Math.max(1.2, s.scale * 2.2 * s.lineScale);
    ctx.beginPath();
    ctx.moveTo(x0, ly);
    ctx.lineTo(x1, ly);
    ctx.stroke();

    const hotspotX = x0 + (x1 - x0) * (0.38 + i * 0.16);
    drawCrossFlare(
      ctx,
      hotspotX,
      ly,
      Math.max(14, s.scale * 28),
      palette.highlight,
      palette.accent,
      0.95,
      2.4,
      1.6
    );
  }
  ctx.restore();
}

// ============================================================================
// 8. Dotted Audio Soundwave Equalizer (image_332b5293)
// ============================================================================

function renderDottedAudioEqualizerWave(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, seedFloat, transparent } = s;
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
    const sideGlow = ctx.createRadialGradient(w * 0.96, h * 0.52, 0, w * 0.92, h * 0.5, w * 0.45);
    sideGlow.addColorStop(0, rgbCss(palette.primary, 0.55));
    sideGlow.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = sideGlow;
    ctx.fillRect(0, 0, w, h);
  }

  const sprite = makeDotSprite(palette.isLight ? palette.primary : palette.accent, false);
  const cols = Math.round(108 + density * 48);
  const midY = h * 0.5;
  const dy = Math.max(3, s.scale * 6.2);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  for (let c = 0; c < cols; c++) {
    const u = c / (cols - 1);
    const x = w * (0.015 + u * 0.97);
    const bell = Math.pow(Math.sin(u * Math.PI), 1.3);
    const harmonic =
      0.24 +
      0.44 * Math.abs(Math.sin(u * 21 + seedFloat * 0.2)) +
      0.32 * hash2D(c, 9, seedFloat);
    const amp = h * (0.015 + 0.29 * bell * harmonic);
    const dotsEachSide = Math.max(1, Math.floor(amp / dy));

    for (let k = -dotsEachSide; k <= dotsEachSide; k++) {
      const py = midY + k * dy;
      const vFade = clamp(1 - Math.abs(k) / Math.max(1, dotsEachSide + 0.6), 0.08, 1);
      const r = Math.max(0.85, s.scale * (1.2 + vFade * 1.4));
      ctx.globalAlpha = clamp((0.25 + vFade * 0.72) * (0.55 + glow * 0.45) * (0.3 + bell * 0.7), 0.08, 0.95);
      ctx.drawImage(sprite, x - r, py - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// 9. Micro-Square Embossed Tech Mesh (image_16bdf3fa)
// ============================================================================

function renderCobaltMicroSquareMesh(s: TechSceneDrawState) {
  const { ctx, w, h, minDim, palette, glow, density, transparent } = s;
  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.92, 0, w * 0.5, h * 0.65, Math.max(w, h) * 0.85);
    bg.addColorStop(0, rgbCss(lerpRgb(palette.secondary, palette.accent, 0.35), 1));
    bg.addColorStop(0.5, rgbCss(palette.primary, 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const tileSz = Math.max(8, Math.round((minDim / (64 + density * 28))));
  const tile = document.createElement('canvas');
  tile.width = tileSz;
  tile.height = tileSz;
  const tctx = tile.getContext('2d');
  if (tctx) {
    const pad = Math.max(1, tileSz * 0.14);
    tctx.strokeStyle = rgbCss(palette.base, 0.42);
    tctx.lineWidth = Math.max(0.8, tileSz * 0.11);
    tctx.strokeRect(pad * 0.5, pad * 0.5, tileSz - pad, tileSz - pad);

    tctx.strokeStyle = rgbCss(palette.highlight, 0.14 * (0.5 + glow * 0.5));
    tctx.lineWidth = Math.max(0.6, tileSz * 0.08);
    tctx.strokeRect(pad * 1.4, pad * 1.4, tileSz - pad * 2.8, tileSz - pad * 2.8);
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

// ============================================================================
// 10. Precision Node & Laser Beam Tech Grid (image_415a6e18)
// ============================================================================

function renderPrecisionFlareTechGrid(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, lineScale, seedFloat, transparent } = s;
  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.14, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.78);
    bg.addColorStop(0, rgbCss(palette.primary, 0.95));
    bg.addColorStop(0.6, rgbCss(lerpRgb(palette.primary, palette.base, 0.6), 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(13 + density * 6);
  const cell = w / cols;
  const rows = Math.max(4, Math.round(h / cell));
  const rowH = h / rows;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  // Subtle translucent glowing square cell fills
  for (let ry = 0; ry < rows; ry++) {
    for (let cx = 0; cx < cols; cx++) {
      if (hash2D(cx, ry, seedFloat + 3.1) > 0.87) {
        ctx.fillStyle = rgbCss(palette.secondary, 0.12 + glow * 0.06);
        ctx.fillRect(cx * cell, ry * rowH, cell, rowH);
      }
    }
  }

  // Crisp blueprint grid lines
  ctx.strokeStyle = rgbCss(palette.accent, palette.isLight ? 0.28 : 0.24);
  ctx.lineWidth = Math.max(0.7, s.scale * 0.95 * lineScale);
  for (let cx = 0; cx <= cols; cx++) {
    const x = cx * cell;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let ry = 0; ry <= rows; ry++) {
    const y = ry * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Glowing laser streak segments along select grid lines + intersection flares
  for (let ry = 1; ry < rows; ry++) {
    for (let cx = 1; cx < cols; cx++) {
      const ix = cx * cell;
      const iy = ry * rowH;
      const rnd = hash2D(cx, ry, seedFloat);

      if (rnd > 0.9) {
        // Horizontal laser beam segment along grid edge
        const span = cell * 1.4;
        const hg = ctx.createLinearGradient(ix - span, iy, ix + span, iy);
        hg.addColorStop(0, rgbCss(palette.base, 0));
        hg.addColorStop(0.5, rgbCss(palette.highlight, 0.9));
        hg.addColorStop(1, rgbCss(palette.base, 0));
        ctx.strokeStyle = hg;
        ctx.lineWidth = Math.max(1.2, s.scale * 2.0 * lineScale);
        ctx.beginPath();
        ctx.moveTo(ix - span, iy);
        ctx.lineTo(ix + span, iy);
        ctx.stroke();
      } else if (rnd < 0.08) {
        // Vertical laser beam segment along grid edge
        const span = rowH * 1.4;
        const vg = ctx.createLinearGradient(ix, iy - span, ix, iy + span);
        vg.addColorStop(0, rgbCss(palette.base, 0));
        vg.addColorStop(0.5, rgbCss(palette.highlight, 0.9));
        vg.addColorStop(1, rgbCss(palette.base, 0));
        ctx.strokeStyle = vg;
        ctx.lineWidth = Math.max(1.2, s.scale * 2.0 * lineScale);
        ctx.beginPath();
        ctx.moveTo(ix, iy - span);
        ctx.lineTo(ix, iy + span);
        ctx.stroke();
      }

      const majorNode = rnd > 0.82;
      if (majorNode) {
        drawCrossFlare(
          ctx,
          ix,
          iy,
          Math.max(7, s.scale * 16),
          palette.highlight,
          palette.accent,
          0.92 * (0.5 + glow * 0.5)
        );
      } else {
        ctx.fillStyle = rgbCss(palette.accent, 0.55);
        ctx.beginPath();
        ctx.arc(ix, iy, Math.max(1.2, s.scale * 2.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ============================================================================
// 11. Crimson Binary Matrix Spotlight (image_e74a724f)
// ============================================================================

function renderCrimsonBinaryVignetteMatrix(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, seedFloat, transparent } = s;
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
    const spot = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.min(w, h) * 0.62);
    spot.addColorStop(0, rgbCss(palette.primary, 0.72));
    spot.addColorStop(0.65, rgbCss(palette.primary, 0.22));
    spot.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(76 + density * 28);
  const colW = w / cols;
  const fontPx = Math.max(7, Math.round(colW * 0.92));
  const rowStep = fontPx * 1.18;
  const rows = Math.ceil(h / rowStep);

  ctx.save();
  ctx.font = `700 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let r = 0; r < rows; r++) {
    const py = (r + 0.5) * rowStep;
    const ny = (py - h * 0.5) / (h * 0.48);
    for (let c = 0; c < cols; c++) {
      const px = (c + 0.5) * colW;
      const nx = (px - w * 0.5) / (w * 0.44);
      const radial = Math.exp(-(nx * nx + ny * ny) * 1.35);
      if (radial < 0.04) continue;

      const bit = hash2D(c, r, seedFloat * 2.1) > 0.5 ? '1' : '0';
      const isHot = radial > 0.25 && hash2D(c, r + 33, seedFloat) > 0.975;

      if (isHot) {
        const bw = colW * 0.72;
        const bh = fontPx * 1.02;
        ctx.fillStyle = rgbCss(palette.accent, 0.95);
        ctx.fillRect(px - bw * 0.5, py - bh * 0.5, bw, bh);
        const hg = ctx.createRadialGradient(px, py, 0, px, py, colW * 1.6);
        hg.addColorStop(0, rgbCss(palette.highlight, 0.55 * (0.5 + glow * 0.5)));
        hg.addColorStop(1, rgbCss(palette.base, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(px, py, colW * 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = rgbCss(
          lerpRgb(palette.primary, palette.accent, radial),
          clamp(radial * (0.35 + hash2D(c, r, seedFloat) * 0.65), 0.04, 0.92)
        );
        ctx.fillText(bit, px, py);
      }
    }
  }
  ctx.restore();
}

// ============================================================================
// 12. Side-Framed Crimson Halftone Dot Waves (image_90be3de8)
// ============================================================================

function renderCrimsonSideHalftoneWaves(s: TechSceneDrawState) {
  const { ctx, w, h, palette, density, warp, transparent } = s;
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(74 + density * 28);
  const stepX = w / cols;
  const stepY = stepX * 0.866;
  const rows = Math.ceil(h / stepY) + 1;
  const maxDotR = stepX * 0.46;
  const wScale = 0.75 + warp * 0.45;

  ctx.save();
  ctx.fillStyle = rgbCss(palette.accent, 0.95);
  for (let r = 0; r < rows; r++) {
    const py = r * stepY;
    const ny = py / h;
    // Left and right smooth S-curve halftone wave frontiers leaving crisp center copy space
    const leftEdge = 0.34 * (1 - ny * 0.52) + 0.085 * Math.sin(ny * 5.2 * wScale + 0.4);
    const rightEdge = 0.64 + 0.32 * (1 - ny) * 0.8 + 0.08 * Math.sin(ny * 4.8 * wScale + 2.4);

    for (let c = 0; c <= cols; c++) {
      const px = (c + (r % 2) * 0.5) * stepX;
      const nx = px / w;

      let strength = 0;
      if (nx < leftEdge) {
        strength = clamp((leftEdge - nx) / Math.max(0.14, leftEdge), 0, 1);
      } else if (nx > rightEdge) {
        strength = clamp((nx - rightEdge) / Math.max(0.14, 1 - rightEdge), 0, 1);
      }
      if (strength <= 0.02) continue;

      const rad = maxDotR * Math.pow(strength, 0.82);
      if (rad < 0.6) continue;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// 13. 70s Groovy Twisted Sunburst Rays (image_b4ecde6c sunburst cards)
// ============================================================================

function renderGroovyTwistedSunburstRays(s: TechSceneDrawState) {
  const { ctx, w, h, palette, density, warp, seedFloat, transparent } = s;
  const retroColors: [number, number, number][] =
    palette.isLight || s.rng() > -1
      ? [
          palette.base,
          palette.primary,
          palette.secondary,
          palette.accent,
          palette.highlight,
        ]
      : [palette.primary, palette.accent];

  if (!transparent) {
    ctx.fillStyle = rgbCss(retroColors[0], 1);
    ctx.fillRect(0, 0, w, h);
  }

  const cx = w * (0.48 + (hash2D(1, 2, seedFloat) - 0.5) * 0.24);
  const cy = h * (0.48 + (hash2D(3, 4, seedFloat) - 0.5) * 0.24);
  const maxR = Math.hypot(w, h) * 0.96;
  const rayCount = 12 + Math.round(density * 10) * 2; // Always even count for clean alternation
  const swirlAmt = (0.35 + warp * 1.15) * (hash2D(5, 6, seedFloat) > 0.5 ? 1 : -1);
  const waveAmp = 0.14 + warp * 0.22;
  const waveFreq = 3 + Math.round(density * 3);
  const ringSteps = 44;

  const angleAt = (baseA: number, rNorm: number): number =>
    baseA + swirlAmt * Math.pow(rNorm, 1.1) + waveAmp * Math.sin(rNorm * Math.PI * waveFreq);

  ctx.save();
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2;
    const a1 = ((i + 1) / rayCount) * Math.PI * 2;
    const col = retroColors[(i % (retroColors.length - 1)) + 1] || palette.accent;
    if (i % 2 === 0 && !transparent && palette.isLight && i % retroColors.length === 0) {
      ctx.fillStyle = rgbCss(palette.base, 1);
    } else {
      ctx.fillStyle = rgbCss(i % 2 === 0 ? col : lerpRgb(palette.base, palette.highlight, 0.55), 1);
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let k = 1; k <= ringSteps; k++) {
      const rn = k / ringSteps;
      const r = rn * maxR;
      const ang = angleAt(a0, rn);
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    }
    for (let k = ringSteps; k >= 1; k--) {
      const rn = k / ringSteps;
      const r = rn * maxR;
      const ang = angleAt(a1, rn);
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// 14. 70s Psychedelic Liquid Marble Contour Waves (image_b4ecde6c wave cards)
// ============================================================================

function renderGroovyPsychedelicMarbleWaves(s: TechSceneDrawState) {
  const { ctx, w, h, palette, density, warp, seedFloat, transparent } = s;
  const bandColors: [number, number, number][] = [
    palette.base,
    palette.primary,
    palette.secondary,
    palette.accent,
    palette.highlight,
  ];
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  const bands = Math.round(12 + density * 10);
  const steps = 64;
  const wAmp = 0.08 + warp * 0.14;
  const cx = w * 0.72;
  const cy = h * 0.34;
  const isConcentric = hash2D(8, 9, seedFloat) > 0.45;

  ctx.save();
  if (isConcentric) {
    const maxR = Math.hypot(w, h) * 1.15;
    for (let b = bands; b >= 1; b--) {
      const rBase = (b / bands) * maxR;
      const col = bandColors[b % bandColors.length];
      ctx.fillStyle = rgbCss(col, 1);
      ctx.beginPath();
      for (let k = 0; k <= steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const wob =
          1 +
          wAmp *
            (Math.sin(a * 3 + b * 0.45 + seedFloat * 0.2) * 0.7 +
              Math.cos(a * 5 - b * 0.3) * 0.3);
        const px = cx + Math.cos(a) * rBase * wob;
        const py = cy + Math.sin(a) * rBase * wob;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let b = 0; b <= bands; b++) {
      const yBase = ((b - 1) / bands) * h * 1.25 - h * 0.1;
      const col = bandColors[b % bandColors.length];
      ctx.fillStyle = rgbCss(col, 1);
      ctx.beginPath();
      ctx.moveTo(-10, h + 10);
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const px = u * (w + 20) - 10;
        const py =
          yBase +
          h *
            wAmp *
            (Math.sin(u * 5.2 + b * 0.6 + seedFloat * 0.2) +
              0.45 * Math.cos(u * 9.5 - b * 0.4));
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w + 10, h + 10);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// 15. Neon Hyperspace Speed Rays (image_67ecdbe7)
// ============================================================================

function renderNeonSpeedWarpRays(s: TechSceneDrawState) {
  const { ctx, w, h, minDim, palette, glow, density, lineScale, seedFloat, transparent } = s;
  if (!transparent) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  const cx = w * 0.5;
  const cy = h * 0.49;
  const maxR = Math.hypot(w, h) * 0.78;
  const rayCount = Math.round(44 + density * 36);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  for (let i = 0; i < rayCount; i++) {
    // Cluster primarily horizontally on left & right sides (plus diagonal flares), leaving clean center portal
    const sidePick = hash2D(i, 1, seedFloat);
    let ang: number;
    if (sidePick < 0.42) {
      ang = Math.PI + (hash2D(i, 2, seedFloat) - 0.5) * 1.45;
    } else if (sidePick < 0.84) {
      ang = (hash2D(i, 2, seedFloat) - 0.5) * 1.45;
    } else {
      ang = hash2D(i, 2, seedFloat) * Math.PI * 2;
    }

    const rInner = minDim * (0.14 + hash2D(i, 3, seedFloat) * 0.34);
    const rOuter = maxR * (0.85 + hash2D(i, 4, seedFloat) * 0.3);
    const x0 = cx + Math.cos(ang) * rInner;
    const y0 = cy + Math.sin(ang) * rInner;
    const x1 = cx + Math.cos(ang) * rOuter;
    const y1 = cy + Math.sin(ang) * rOuter;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);

    const halfW = Math.max(1.2, s.scale * (2.5 + hash2D(i, 5, seedFloat) * 7.5) * lineScale);
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, rgbCss(palette.base, 0));
    g.addColorStop(0.22, rgbCss(palette.accent, 0.75 * (0.45 + glow * 0.55)));
    g.addColorStop(0.75, rgbCss(palette.secondary, 0.92));
    g.addColorStop(1, rgbCss(palette.accent, 0.55));

    // Soft outer speed streak halo
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 + nx * halfW, y1 + ny * halfW);
    ctx.lineTo(x1 - nx * halfW, y1 - ny * halfW);
    ctx.closePath();
    ctx.fill();

    // Hot white-neon inner laser core on brighter streaks
    if (hash2D(i, 8, seedFloat) > 0.38) {
      const cw = halfW * 0.28;
      ctx.fillStyle = rgbCss(palette.highlight, 0.88 * (0.4 + glow * 0.6));
      ctx.beginPath();
      ctx.moveTo(x0 + Math.cos(ang) * minDim * 0.04, y0 + Math.sin(ang) * minDim * 0.04);
      ctx.lineTo(x1 + nx * cw, y1 + ny * cw);
      ctx.lineTo(x1 - nx * cw, y1 - ny * cw);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// 16. Radial Glow Wireframe Square Grid (image_5573b0e3)
// ============================================================================

function renderCobaltRadialGlowGrid(s: TechSceneDrawState) {
  const { ctx, w, h, palette, glow, density, lineScale, transparent } = s;
  if (!transparent) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.52, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.66);
    bg.addColorStop(0, rgbCss(palette.primary, 1));
    bg.addColorStop(0.62, rgbCss(lerpRgb(palette.primary, palette.base, 0.65), 1));
    bg.addColorStop(1, rgbCss(palette.base, 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const cols = Math.round(10 + density * 6);
  const cell = w / cols;
  const rows = Math.max(5, Math.round(h / cell));
  const rowH = h / rows;

  const gridGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.52);
  gridGrad.addColorStop(0, rgbCss(palette.accent, 0.92 * (0.55 + glow * 0.45)));
  gridGrad.addColorStop(0.55, rgbCss(palette.secondary, 0.52));
  gridGrad.addColorStop(1, rgbCss(palette.base, 0));

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  ctx.strokeStyle = gridGrad;
  ctx.lineWidth = Math.max(0.9, s.scale * 1.45 * lineScale);

  for (let cx = 1; cx < cols; cx++) {
    const x = cx * cell;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let ry = 1; ry < rows; ry++) {
    const y = ry * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderSignatureTechScene(s: TechSceneDrawState, styleId: SignatureTechStyleId): void {
  switch (styleId) {
    case 'dotted-magenta-wave-surface':
      renderDottedMagentaWaveSurface(s);
      return;
    case 'twisted-helix-dot-ribbon':
      renderTwistedHelixDotRibbon(s);
      return;
    case 'wavy-cyan-pixel-matrix':
      renderWavyCyanPixelMatrix(s);
      return;
    case 'cobalt-mosaic-square-grid':
      renderCobaltMosaicSquareGrid(s);
      return;
    case 'curved-hex-dot-wave':
      renderCurvedHexDotWave(s);
      return;
    case 'vertical-binary-code-rain':
      renderVerticalBinaryCodeRain(s);
      return;
    case 'binary-laser-pulse-matrix':
      renderBinaryLaserPulseMatrix(s);
      return;
    case 'dotted-audio-equalizer-wave':
      renderDottedAudioEqualizerWave(s);
      return;
    case 'cobalt-micro-square-mesh':
      renderCobaltMicroSquareMesh(s);
      return;
    case 'precision-flare-tech-grid':
      renderPrecisionFlareTechGrid(s);
      return;
    case 'crimson-binary-vignette-matrix':
      renderCrimsonBinaryVignetteMatrix(s);
      return;
    case 'crimson-side-halftone-waves':
      renderCrimsonSideHalftoneWaves(s);
      return;
    case 'groovy-twisted-sunburst-rays':
      renderGroovyTwistedSunburstRays(s);
      return;
    case 'groovy-psychedelic-marble-waves':
      renderGroovyPsychedelicMarbleWaves(s);
      return;
    case 'neon-speed-warp-rays':
      renderNeonSpeedWarpRays(s);
      return;
    case 'cobalt-radial-glow-grid':
      renderCobaltRadialGlowGrid(s);
      return;
  }
}
