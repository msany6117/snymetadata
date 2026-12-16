// Technology Circuit, Glowing Hex Cluster, Wireframe Network & Halftone Triangle Patterns (18 individual styles)
// Clean procedural Canvas2D implementations designed for 1080p, 4K & 8K fidelity with zero watermarks.

export interface CyberMeshStyleMeta {
  id: string;
  name: string;
  description: string;
  lightDefault?: boolean;
  creamDefault?: boolean;
  darkVioletDefault?: boolean;
}

export const SIGNATURE_CYBER_METAS: CyberMeshStyleMeta[] = [
  // Sheet 9 — Tech Circuit, Hex & Wireframe Backgrounds (9)
  {
    id: 'cyb-navy-circuit-pcb-traces',
    name: 'Midnight Circuit PCB Traces',
    description: 'Deep navy ground with branching cyan PCB traces and luminous terminal pads',
  },
  {
    id: 'cyb-blue-glowing-hex-cluster',
    name: 'Electric Cobalt Glowing Hex Cluster',
    description: 'Deep sapphire glow overlaid with translucent overlapping blue isometric hexagons',
  },
  {
    id: 'cyb-white-iso-hex-network',
    name: 'Minimal White Isometric Hex Network',
    description: 'Crisp alabaster canvas with right-sweeping slate hexagonal circuit wireframes',
    lightDefault: true,
  },
  {
    id: 'cyb-white-blue-tri-mesh',
    name: 'Ice-White Cyan Triangle Mesh',
    description: 'Minimal pale-white lattice of delicate cyan equilateral triangles and vertex nodes',
    lightDefault: true,
  },
  {
    id: 'cyb-blue-radial-tri-grid',
    name: 'Cobalt Blueprint Triangle Core',
    description: 'Radiant deep-blue geometric triangle lattice with bright center flare and nodes',
  },
  {
    id: 'cyb-violet-plexus-constellation',
    name: 'Deep Indigo Low-Poly Plexus Glow',
    description: 'Midnight blue-violet bokeh glow with faceted bottom low-poly wireframe plexus',
    darkVioletDefault: true,
  },
  {
    id: 'cyb-midnight-sparkles-isogrid',
    name: 'Isometric Skyline Sparkle Lattice',
    description: 'Stepped midnight isometric wireframe cube horizon lit with crisp star nodes',
  },
  {
    id: 'cyb-navy-diagonal-pcb-tracks',
    name: 'Diagonal Neon PCB Circuit Matrix',
    description: 'Dense 45-degree parallel electric-cyan and white circuit tracks with pad rings',
  },
  {
    id: 'cyb-violet-isometric-cube-corners',
    name: 'Ultraviolet Isometric Cube Wireframe',
    description: 'Deep purple-indigo gradient framed by neon cyan-magenta isometric corner cubes',
    darkVioletDefault: true,
  },

  // Sheet 10 — Crisp Shaded Triangles, Halftone Waves & Hex Clusters (9)
  {
    id: 'cyb-white-corner-shaded-triangles',
    name: 'Shaded Silver Corner Triangles',
    description: 'Crisp white ground framed by faceted charcoal, silver, and pearl corner triangles',
    lightDefault: true,
  },
  {
    id: 'cyb-cream-iso-cube-facets',
    name: 'Minimal White Isometric Cube Cascade',
    description: 'Clean off-white field with staggered shaded 3D isometric triangle facets',
    lightDefault: true,
  },
  {
    id: 'cyb-white-hex-fade-mosaic',
    name: 'Monochrome Shaded Hex Top Ribbon',
    description: 'Clean white canvas topped with shaded silver hexagons and delicate node links',
    lightDefault: true,
  },
  {
    id: 'cyb-cream-halftone-triangle-wave',
    name: 'Cream Halftone Triangle Undulation',
    description: 'Warm ivory triangle halftone grid swelling into smooth rhythmic dark waves',
    lightDefault: true,
    creamDefault: true,
  },
  {
    id: 'cyb-cream-halftone-tri-sweep',
    name: 'Alabaster Halftone Triangle Gradient',
    description: 'Ordered geometric triangles fading smoothly from bold ink left to whisper-fine right',
    lightDefault: true,
    creamDefault: true,
  },
  {
    id: 'cyb-white-violet-blue-isogrid',
    name: 'Neon Violet-Cyan Isometric Lattice',
    description: 'Deep navy ground with electric magenta-to-cyan isometric wireframe cubes',
    darkVioletDefault: true,
  },
  {
    id: 'cyb-white-plexus-cloud-network',
    name: 'Clean White Constellation Cloud',
    description: 'Airy minimalist white ground with a central cobalt and crimson node-link cloud',
    lightDefault: true,
  },
  {
    id: 'cyb-silver-hex-wireframe-fade',
    name: 'Silver Tech Hexagon Filigree',
    description: 'Soft studio-silver surface accented by fine fading geometric hex rings and nodes',
    lightDefault: true,
  },
  {
    id: 'cyb-white-diagonal-confetti-tris',
    name: 'Crisp Geometric Triangle Scatter',
    description: 'Bright white ground with corner geometric triangles and fine outline vertices',
    lightDefault: true,
  },
];

export const SIGNATURE_CYBER_STYLE_IDS = new Set<string>(
  SIGNATURE_CYBER_METAS.map((m) => m.id)
);

export const SIGNATURE_CYBER_META_MAP = new Map<string, CyberMeshStyleMeta>(
  SIGNATURE_CYBER_METAS.map((m) => [m.id, m])
);

export function isSignatureCyberStyle(styleId?: string): boolean {
  return Boolean(styleId && SIGNATURE_CYBER_STYLE_IDS.has(styleId));
}

export interface CyberDrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  lineScale: number;
  geoScale: number;
  palette: {
    base: [number, number, number];
    primary: [number, number, number];
    secondary: [number, number, number];
    accent: [number, number, number];
    highlight: [number, number, number];
    isLight: boolean;
  };
  density: number;
  seedFloat: number;
  transparent: boolean;
}

const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);

function hash2D(ix: number, iy: number, seed: number): number {
  const s = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function rgbCss(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(clamp(rgb[0], 0, 1) * 255);
  const g = Math.round(clamp(rgb[1], 0, 1) * 255);
  const b = Math.round(clamp(rgb[2], 0, 1) * 255);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function drawGlowDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: [number, number, number],
  alpha = 0.9
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, rgbCss(rgb, alpha));
  g.addColorStop(0.35, rgbCss(rgb, alpha * 0.45));
  g.addColorStop(1, rgbCss(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rgb: [number, number, number],
  alpha = 0.9
): void {
  drawGlowDot(ctx, x, y, size * 0.65, rgb, alpha * 0.7);
  ctx.strokeStyle = rgbCss(rgb, alpha);
  ctx.lineWidth = Math.max(0.8, size * 0.14);
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  ctx.stroke();
}

export function renderSignatureCyberScene(s: CyberDrawState, styleId: string): void {
  const { ctx, w, h, minDim, lineScale, geoScale, palette, density, seedFloat, transparent } = s;
  const { base, primary, secondary, accent, highlight, isLight } = palette;
  const densityScale = clamp(1.18 - density * 0.36, 0.65, 1.4);
  const lw = Math.max(0.9, (minDim / 950) * 1.4 * lineScale);

  // Paint Clean Gradient / Flat Canvas Base
  if (!transparent) {
    if (isLight) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, minDim * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      grad.addColorStop(0, rgbCss(base, 1));
      grad.addColorStop(1, rgbCss(mixRgb(base, secondary, 0.08), 1));
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createRadialGradient(w * 0.55, h * 0.45, minDim * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      grad.addColorStop(0, rgbCss(mixRgb(base, primary, 0.28), 1));
      grad.addColorStop(1, rgbCss(base, 1));
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (styleId) {
    case 'cyb-navy-circuit-pcb-traces': {
      const step = Math.max(22, minDim * 0.048 * geoScale * densityScale);
      const cols = Math.ceil(w / step);
      const rows = Math.ceil(h / step);
      const pathCount = Math.round(38 * (1 / densityScale));

      for (let i = 0; i < pathCount; i++) {
        let gx = Math.floor(hash2D(i, 1, seedFloat) * (cols * 0.42));
        let gy = Math.floor(hash2D(i, 2, seedFloat) * rows);
        const segs = 4 + Math.floor(hash2D(i, 3, seedFloat) * 7);
        const startX = gx * step;
        const startY = gy * step;
        const fade = clamp(1 - startX / (w * 0.72), 0.14, 0.95);
        const c = i % 3 === 0 ? highlight : i % 2 === 0 ? accent : primary;

        ctx.strokeStyle = rgbCss(c, fade * 0.65);
        ctx.lineWidth = lw * (i % 4 === 0 ? 1.55 : 1.0);
        ctx.beginPath();
        ctx.moveTo(gx * step, gy * step);

        for (let k = 0; k < segs; k++) {
          const dir = Math.floor(hash2D(i * 17 + k, gy, seedFloat) * 4);
          const len = 1 + Math.floor(hash2D(k, gx + i, seedFloat) * 3);
          if (dir === 0) gx += len;
          else if (dir === 1) {
            gx += 1;
            gy += 1;
          } else if (dir === 2) {
            gx += 1;
            gy -= 1;
          } else {
            gy += k % 2 === 0 ? len : -len;
          }
          if (gx * step > w * 0.72) break;
          ctx.lineTo(gx * step, gy * step);
        }
        ctx.stroke();

        // Start & End Pads
        const ex = gx * step;
        const ey = gy * step;
        if (ex < w * 0.74) {
          drawGlowDot(ctx, ex, ey, lw * 3.1, highlight, fade * 0.85);
          ctx.fillStyle = rgbCss(highlight, fade);
          ctx.beginPath();
          ctx.arc(ex, ey, lw * 2.1, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = rgbCss(accent, fade * 0.85);
          ctx.lineWidth = lw * 1.1;
          ctx.beginPath();
          ctx.arc(startX, startY, lw * 2.3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      break;
    }

    case 'cyb-blue-glowing-hex-cluster': {
      // Soft atmospheric right glow
      const glow = ctx.createRadialGradient(w * 0.72, h * 0.44, minDim * 0.04, w * 0.7, h * 0.46, minDim * 0.56);
      glow.addColorStop(0, rgbCss(accent, 0.36));
      glow.addColorStop(0.5, rgbCss(primary, 0.22));
      glow.addColorStop(1, rgbCss(base, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const hexCount = Math.round(52 / densityScale);
      for (let i = 0; i < hexCount; i++) {
        const t = hash2D(i, 1, seedFloat);
        const cx = w * (0.28 + t * 0.75);
        const cy = h * (0.14 + (1 - t) * 0.55 + (hash2D(i, 2, seedFloat) - 0.5) * 0.42);
        const r = minDim * (0.045 + hash2D(i, 3, seedFloat) * 0.095) * geoScale;
        const alpha = 0.06 + hash2D(i, 4, seedFloat) * 0.16;

        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = rgbCss(i % 2 === 0 ? primary : accent, alpha);
        ctx.fill();
        ctx.strokeStyle = rgbCss(highlight, alpha * 2.2);
        ctx.lineWidth = lw * 0.9;
        ctx.stroke();

        if (i % 5 === 0) {
          const a = (Math.floor(hash2D(i, 5, seedFloat) * 6) * Math.PI) / 3 + Math.PI / 6;
          drawSparkle(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, lw * 5, highlight, 0.85);
        }
      }
      break;
    }

    case 'cyb-white-iso-hex-network': {
      const r = Math.max(24, minDim * 0.065 * geoScale * densityScale);
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3) * 0.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;

      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx;
          const cy = row * dy * 2 + (col % 2 === 0 ? 0 : dy);
          const xNorm = cx / w;
          const prob = clamp((xNorm - 0.18) * 1.1, 0, 0.95);
          if (hash2D(col, row, seedFloat) > prob) continue;

          const alpha = clamp(0.14 + xNorm * 0.48, 0.12, 0.68);
          ctx.strokeStyle = rgbCss(primary, alpha);
          ctx.lineWidth = lw * 0.85;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();

          // Horizontal lead lines + node dots
          if (hash2D(col * 3, row * 7, seedFloat) > 0.45) {
            ctx.beginPath();
            ctx.moveTo(cx - r, cy);
            ctx.lineTo(cx - r * 2.2, cy);
            ctx.stroke();
            ctx.fillStyle = rgbCss(accent, alpha * 1.25);
            ctx.beginPath();
            ctx.arc(cx - r * 2.2, cy, lw * 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'cyb-white-blue-tri-mesh':
    case 'cyb-blue-radial-tri-grid': {
      const isDarkGrid = styleId === 'cyb-blue-radial-tri-grid';
      if (isDarkGrid) {
        const flare = ctx.createRadialGradient(w * 0.5, h * 0.48, minDim * 0.02, w * 0.5, h * 0.48, minDim * 0.48);
        flare.addColorStop(0, rgbCss(highlight, 0.55));
        flare.addColorStop(0.28, rgbCss(accent, 0.35));
        flare.addColorStop(1, rgbCss(base, 0));
        ctx.fillStyle = flare;
        ctx.fillRect(0, 0, w, h);
      }

      const side = Math.max(24, minDim * 0.08 * geoScale * densityScale);
      const triH = side * (Math.sqrt(3) * 0.5);
      const cols = Math.ceil(w / side) + 3;
      const rows = Math.ceil(h / triH) + 3;
      const lineCol = isDarkGrid ? accent : primary;
      const dotCol = isDarkGrid ? highlight : accent;

      ctx.strokeStyle = rgbCss(lineCol, isDarkGrid ? 0.42 : 0.22);
      ctx.lineWidth = lw * 0.85;

      // Grid lines
      ctx.beginPath();
      for (let r = -1; r <= rows; r++) {
        const y = r * triH;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      for (let c = -rows; c <= cols + rows; c++) {
        const x = c * side;
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (h / triH) * (side * 0.5), h);
        ctx.moveTo(x, 0);
        ctx.lineTo(x - (h / triH) * (side * 0.5), h);
      }
      ctx.stroke();

      // Vertex Dots & Highlighted Edges
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const x = c * side + (r % 2 === 0 ? 0 : side * 0.5);
          const y = r * triH;
          if (hash2D(c, r, seedFloat) > (isDarkGrid ? 0.52 : 0.6)) {
            const distCenter = Math.hypot(x - w * 0.5, y - h * 0.48) / minDim;
            const alpha = isDarkGrid ? clamp(0.95 - distCenter * 0.7, 0.2, 0.95) : 0.55;
            if (isDarkGrid && hash2D(c * 2, r, seedFloat) > 0.78) {
              drawGlowDot(ctx, x, y, lw * 2.2, highlight, alpha * 0.8);
            }
            ctx.fillStyle = rgbCss(dotCol, alpha);
            ctx.beginPath();
            ctx.arc(x, y, lw * (isDarkGrid ? 1.85 : 1.55), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'cyb-violet-plexus-constellation': {
      // Soft atmospheric magenta/cyan bokeh blobs
      for (const [bx, by, br, col] of [
        [0.45, 0.42, 0.36, primary],
        [0.72, 0.68, 0.34, accent],
        [0.24, 0.72, 0.28, secondary],
      ] as Array<[number, number, number, [number, number, number]]>) {
        const g = ctx.createRadialGradient(w * bx, h * by, 0, w * bx, h * by, minDim * br);
        g.addColorStop(0, rgbCss(col, 0.35));
        g.addColorStop(1, rgbCss(col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      const cols = Math.round(14 / densityScale);
      const rows = 5;
      const pts: Array<Array<{ x: number; y: number }>> = [];
      for (let r = 0; r <= rows; r++) {
        const rowPts: Array<{ x: number; y: number }> = [];
        for (let c = 0; c <= cols; c++) {
          const x = (c / cols) * w + (hash2D(c, r, seedFloat) - 0.5) * (w / cols) * 0.55;
          const y = h * (0.48 + (r / rows) * 0.58) + (hash2D(r, c, seedFloat) - 0.5) * (h * 0.08);
          rowPts.push({ x, y });
        }
        pts.push(rowPts);
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p00 = pts[r][c];
          const p10 = pts[r][c + 1];
          const p01 = pts[r + 1][c];
          const p11 = pts[r + 1][c + 1];
          const alpha = 0.05 + (r / rows) * 0.14;
          for (const tri of [
            [p00, p10, p11],
            [p00, p11, p01],
          ]) {
            ctx.fillStyle = rgbCss((r + c) % 2 === 0 ? primary : accent, alpha);
            ctx.beginPath();
            ctx.moveTo(tri[0].x, tri[0].y);
            ctx.lineTo(tri[1].x, tri[1].y);
            ctx.lineTo(tri[2].x, tri[2].y);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = rgbCss(highlight, 0.24);
            ctx.lineWidth = lw * 0.7;
            ctx.stroke();
          }
        }
      }
      for (const row of pts) {
        for (const pt of row) {
          drawGlowDot(ctx, pt.x, pt.y, lw * 2.0, highlight, 0.8);
        }
      }
      break;
    }

    case 'cyb-midnight-sparkles-isogrid': {
      const r = Math.max(20, minDim * 0.055 * geoScale * densityScale);
      const dx = r * Math.sqrt(3);
      const dy = r * 1.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;

      for (let col = -1; col <= cols; col++) {
        const horizon = 0.42 + Math.sin(col * 0.55 + seedFloat * 5) * 0.14 + Math.cos(col * 0.25) * 0.08;
        for (let row = 0; row <= rows; row++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          if (cy < h * horizon) continue;
          const depth = clamp((cy - h * horizon) / (h * 0.5), 0, 1);

          ctx.strokeStyle = rgbCss(accent, 0.14 + (1 - depth) * 0.36);
          ctx.lineWidth = lw * 0.8;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = Math.PI / 6 + (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          for (let k = 0; k < 3; k++) {
            const a = Math.PI / 6 + (k * 2 * Math.PI) / 3;
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          ctx.stroke();

          if (cy < h * (horizon + 0.14) || hash2D(col, row, seedFloat) > 0.72) {
            drawSparkle(ctx, cx, cy - r, lw * 3.8, highlight, 0.9);
          }
        }
      }
      break;
    }

    case 'cyb-navy-diagonal-pcb-tracks': {
      const sp = Math.max(14, minDim * 0.032 * geoScale * densityScale);
      const count = Math.ceil((w + h) / sp) + 4;
      for (let i = -2; i < count; i++) {
        const baseOff = i * sp;
        const segments = 3 + (i % 3);
        let curT = -h * 0.1;
        for (let sIdx = 0; sIdx < segments; sIdx++) {
          const len = h * (0.2 + hash2D(i, sIdx, seedFloat) * 0.34);
          const jog = hash2D(i * 5, sIdx, seedFloat) > 0.5 ? sp * 0.75 : 0;
          const x1 = baseOff - curT * 0.95;
          const y1 = curT;
          const x2 = x1 - len * 0.95;
          const y2 = curT + len;
          const c = (i + sIdx) % 3 === 0 ? accent : (i + sIdx) % 2 === 0 ? highlight : primary;

          ctx.strokeStyle = rgbCss(c, (i + sIdx) % 3 === 0 ? 0.92 : 0.72);
          ctx.lineWidth = lw * ((i + sIdx) % 4 === 0 ? 1.85 : 1.15);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          if (jog > 0) {
            ctx.lineTo(x2, y2 + jog);
          }
          ctx.stroke();

          // End pad dot/ring
          const ex = x2;
          const ey = y2 + jog;
          if (sIdx % 2 === 0) {
            ctx.fillStyle = rgbCss(highlight, 0.95);
            ctx.beginPath();
            ctx.arc(ex, ey, lw * 2.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = rgbCss(base, 1);
            ctx.beginPath();
            ctx.arc(ex, ey, lw * 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = rgbCss(c, 0.95);
            ctx.lineWidth = lw * 1.25;
            ctx.stroke();
          }
          curT += len + jog + sp * 1.3;
        }
      }
      break;
    }

    case 'cyb-violet-isometric-cube-corners':
    case 'cyb-white-violet-blue-isogrid': {
      const fullGrid = styleId === 'cyb-white-violet-blue-isogrid';
      const r = Math.max(24, minDim * 0.068 * geoScale * densityScale);
      const dx = r * Math.sqrt(3);
      const dy = r * 1.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;

      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          const u = cx / w;
          const v = cy / h;

          if (!fullGrid) {
            const topLeft = u < 0.45 && v < 0.48 && u + v < 0.72;
            const botRight = u > 0.52 && v > 0.45 && (1 - u) + (1 - v) < 0.78;
            if (!topLeft && !botRight) continue;
          }

          const blend = clamp(u * 0.85 + v * 0.15, 0, 1);
          const strokeRgb = mixRgb(secondary, accent, blend);
          ctx.strokeStyle = rgbCss(strokeRgb, fullGrid ? 0.58 : 0.72);
          ctx.lineWidth = lw * 0.9;

          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = Math.PI / 6 + (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          for (let k = 0; k < 3; k++) {
            const a = Math.PI / 6 + (k * 2 * Math.PI) / 3;
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'cyb-white-corner-shaded-triangles':
    case 'cyb-white-diagonal-confetti-tris': {
      const confetti = styleId === 'cyb-white-diagonal-confetti-tris';
      const side = Math.max(22, minDim * (confetti ? 0.048 : 0.08) * geoScale * densityScale);
      const triH = side * (Math.sqrt(3) * 0.5);
      const cols = Math.ceil(w / (side * 0.5)) + 2;
      const rows = Math.ceil(h / triH) + 2;

      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const x = c * side * 0.5;
          const y = r * triH;
          const up = (r + c) % 2 === 0;
          const u = x / w;
          const v = y / h;
          const cornerWeight = confetti
            ? clamp(1.1 - Math.hypot(u - 0.5, v - 0.5) * 1.45, 0, 1)
            : clamp(Math.max(1 - (u + v) * 1.3, (u + v - 1.05) * 1.35), 0, 1);
          const n = hash2D(c, r, seedFloat);
          if (n > cornerWeight * 0.92 + 0.08) continue;

          ctx.beginPath();
          if (up) {
            ctx.moveTo(x, y + triH);
            ctx.lineTo(x + side * 0.5, y);
            ctx.lineTo(x + side, y + triH);
          } else {
            ctx.moveTo(x, y);
            ctx.lineTo(x + side, y);
            ctx.lineTo(x + side * 0.5, y + triH);
          }
          ctx.closePath();

          const shade = hash2D(c * 7, r * 3, seedFloat);
          if (shade > 0.72) {
            ctx.fillStyle = rgbCss(primary, 0.85 * cornerWeight);
            ctx.fill();
          } else if (shade > 0.34) {
            ctx.fillStyle = rgbCss(secondary, 0.35 * cornerWeight);
            ctx.fill();
          } else {
            ctx.strokeStyle = rgbCss(primary, 0.3 * cornerWeight);
            ctx.lineWidth = lw * 0.7;
            ctx.stroke();
          }
        }
      }
      break;
    }

    case 'cyb-cream-iso-cube-facets': {
      const side = Math.max(24, minDim * 0.068 * geoScale * densityScale);
      const triH = side * (Math.sqrt(3) * 0.5);
      const cols = Math.ceil(w / (side * 0.5)) + 2;
      const rows = Math.ceil(h / triH) + 2;

      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const x = c * side * 0.5;
          const y = r * triH;
          const up = (r + c) % 2 === 0;
          const u = x / w;
          const prob = clamp((u - 0.32) * 1.4, 0, 1);
          if (hash2D(c, r, seedFloat) > prob) continue;

          ctx.beginPath();
          if (up) {
            ctx.moveTo(x, y + triH);
            ctx.lineTo(x + side * 0.5, y);
            ctx.lineTo(x + side, y + triH);
          } else {
            ctx.moveTo(x, y);
            ctx.lineTo(x + side, y);
            ctx.lineTo(x + side * 0.5, y + triH);
          }
          ctx.closePath();

          const tone = hash2D(c * 11, r * 5, seedFloat);
          ctx.fillStyle = rgbCss(secondary, 0.08 + tone * 0.24);
          ctx.fill();
          ctx.strokeStyle = rgbCss(primary, 0.14 + tone * 0.12);
          ctx.lineWidth = lw * 0.6;
          ctx.stroke();
        }
      }
      break;
    }

    case 'cyb-white-hex-fade-mosaic':
    case 'cyb-silver-hex-wireframe-fade': {
      const hexMosaic = styleId === 'cyb-white-hex-fade-mosaic';
      const r = Math.max(18, minDim * (hexMosaic ? 0.044 : 0.068) * geoScale * densityScale);
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3) * 0.5;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;

      for (let row = -1; row <= rows; row++) {
        for (let col = -1; col <= cols; col++) {
          const cx = col * dx;
          const cy = row * dy * 2 + (col % 2 === 0 ? 0 : dy);
          const v = cy / h;
          const u = cx / w;
          const vis = hexMosaic
            ? clamp(1 - v * 1.9, 0, 1)
            : clamp(u * 0.7 + (1 - v) * 0.45 - 0.18, 0, 1);
          if (hash2D(col, row, seedFloat) > vis + 0.12) continue;

          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          if (hexMosaic && hash2D(col * 3, row, seedFloat) > 0.35) {
            ctx.fillStyle = rgbCss(secondary, 0.08 + hash2D(col, row * 5, seedFloat) * 0.26 * vis);
            ctx.fill();
          }
          ctx.strokeStyle = rgbCss(primary, 0.18 + vis * 0.22);
          ctx.lineWidth = lw * 0.72;
          ctx.stroke();

          if (hash2D(col * 9, row, seedFloat) > 0.7) {
            ctx.fillStyle = rgbCss(primary, 0.55 * vis);
            ctx.beginPath();
            ctx.arc(cx + r, cy, lw * 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'cyb-cream-halftone-triangle-wave':
    case 'cyb-cream-halftone-tri-sweep': {
      const waveMode = styleId === 'cyb-cream-halftone-triangle-wave';
      const side = Math.max(12, minDim * 0.03 * geoScale * densityScale);
      const triH = side * (Math.sqrt(3) * 0.5);
      const cols = Math.ceil(w / (side * 0.5)) + 2;
      const rows = Math.ceil(h / triH) + 2;

      ctx.fillStyle = rgbCss(primary, 0.88);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const x = c * side * 0.5;
          const y = r * triH;
          const up = (r + c) % 2 === 0;
          const u = x / w;
          const v = y / h;
          const scaleFactor = waveMode
            ? clamp(
                0.48 +
                  0.36 * Math.sin(u * Math.PI * 2.2 + v * Math.PI * 1.4 + seedFloat * 4) +
                  0.24 * Math.cos(v * Math.PI * 2.4 - u * Math.PI),
                0.12,
                0.92
              )
            : clamp(0.92 - u * 0.84, 0.08, 0.92);

          const cx = x + side * 0.5;
          const cy = y + (up ? triH * 0.6667 : triH * 0.3333);
          const halfS = side * 0.5 * scaleFactor;
          const hScale = triH * scaleFactor;

          ctx.beginPath();
          if (up) {
            ctx.moveTo(cx, cy - hScale * 0.6667);
            ctx.lineTo(cx + halfS, cy + hScale * 0.3333);
            ctx.lineTo(cx - halfS, cy + hScale * 0.3333);
          } else {
            ctx.moveTo(cx - halfS, cy - hScale * 0.3333);
            ctx.lineTo(cx + halfS, cy - hScale * 0.3333);
            ctx.lineTo(cx, cy + hScale * 0.6667);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'cyb-white-plexus-cloud-network': {
      const count = Math.round(58 / densityScale);
      const nodes: Array<{ x: number; y: number; dotCol: [number, number, number] }> = [];
      for (let i = 0; i < count; i++) {
        const angle = hash2D(i, 1, seedFloat) * Math.PI * 2;
        const rx = (0.12 + hash2D(i, 2, seedFloat) * 0.34) * w;
        const ry = (0.08 + hash2D(i, 3, seedFloat) * 0.24) * h;
        nodes.push({
          x: w * 0.5 + Math.cos(angle) * rx,
          y: h * 0.5 + Math.sin(angle) * ry,
          dotCol: i % 5 === 0 ? accent : primary,
        });
      }
      const maxLink = minDim * 0.22;
      ctx.lineWidth = lw * 0.68;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
          if (d < maxLink) {
            ctx.strokeStyle = rgbCss(primary, (1 - d / maxLink) * 0.42);
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        ctx.fillStyle = rgbCss(n.dotCol, 0.85);
        ctx.beginPath();
        ctx.arc(n.x, n.y, lw * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
}
