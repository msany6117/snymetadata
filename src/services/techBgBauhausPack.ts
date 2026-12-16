// Colorful Mid-Century, 3D Isometric, Neo-Bauhaus Mosaic & Monochrome Op-Art Line Patterns (34 individual styles)
// Clean procedural Canvas2D implementations designed for 1080p, 4K & 8K fidelity with zero watermarks.

export interface BauhausStyleMeta {
  id: string;
  name: string;
  description: string;
  monochromeOpArt?: boolean;
}

export const SIGNATURE_BAUHAUS_METAS: BauhausStyleMeta[] = [
  // Sheet 5 — Colorful Mid-Century & Isometric (6)
  { id: 'bhs-midcentury-diamond-kaleidoscope', name: 'Mid-Century Teal & Amber Kaleidoscope', description: 'Rich teal, crimson, mustard, and navy symmetrical diamond & chevron kaleidoscope' },
  { id: 'bhs-isometric-zigzag-triangles', name: 'Teal & Coral Isometric Triangle Ribbons', description: 'Crisp folded 3D isometric ribbons in turquoise, tangerine, coral, and cream' },
  { id: 'bhs-slate-harlequin-diamond-grid', name: 'Multicolor Harlequin Diamond Matrix', description: 'Slate navy, jade mint, marigold, and coral repeating harlequin diamonds' },
  { id: 'bhs-faceted-bauhaus-mirror-prism', name: 'Muted Terracotta & Slate Bauhaus Prism', description: 'Warm terracotta, dusty teal, cream, and deep navy mirrored prism facets' },
  { id: 'bhs-pastel-mint-concentric-diamonds', name: 'Pastel Mint & Coral Concentric Diamonds', description: 'Soft mint, coral, blush peach, and charcoal nested diamond rings' },
  { id: 'bhs-crimson-cream-3d-cubes', name: 'Crimson, Peach & Black 3D Isometric Cubes', description: 'High-contrast scarlet red, warm cream, and jet-black 3D tumbling cubes' },

  // Sheet 6 — 3D Isometric, Low-Poly & Striped Chevrons (7)
  { id: 'bhs-plum-coral-striped-ribbons', name: 'Plum & Coral Striped Chevron Ribbons', description: 'Warm coral, deep plum, and cream stepped isometric blocks with fine pinstripes' },
  { id: 'bhs-crimson-navy-lowpoly-mosaic', name: 'Crimson & Navy Low-Poly Triangle Mosaic', description: 'Dynamic ruby red, midnight navy, and cool silver chaotic triangle confetti' },
  { id: 'bhs-terracotta-3d-extruded-maze', name: 'Terracotta & Cream 3D Isometric Maze', description: 'Extruded 3D tumbling labyrinth bars in terracotta, cream, and charcoal' },
  { id: 'bhs-cobalt-tangerine-split-chevrons', name: 'Cobalt & Tangerine Split Triangle Chevrons', description: 'Bold royal blue, tangerine orange, and cream diagonal chevron columns' },
  { id: 'bhs-pastel-pink-3d-floating-cubes', name: 'Pink & Slate-Blue 3D Isometric Cubes', description: 'Playful bubblegum pink, indigo slate, and midnight 3D stacked cubes' },
  { id: 'bhs-multicolor-bauhaus-zig-ribbons', name: 'Bauhaus Multicolor Striped Hex Chevrons', description: 'Bold crimson, gold, navy, and pink diagonal striped Bauhaus cube bands' },
  { id: 'bhs-rose-navy-3d-arrow-ribbons', name: 'Rose, Coral & Navy 3D Arrow Ribbons', description: 'Layered dimensional chevron ribbon arrows in crimson, blush, and navy' },

  // Sheet 7 — Colorful Bauhaus & Neo-Geometric Grid Mosaics (9)
  { id: 'bhs-cream-navy-petal-bauhaus', name: 'Cream, Navy & Gold Bauhaus Petal Grid', description: 'Warm ivory Bauhaus mosaic with 4-petal blossoms, semicircles, and bullseyes' },
  { id: 'bhs-dark-slate-neo-mosaic', name: 'Dark Charcoal Vibrant Neo-Geometric Grid', description: 'Deep slate canvas filled with coral, mustard, cyan circles, stars, and petals' },
  { id: 'bhs-flat-pastel-semicircle-mosaic', name: 'Cobalt & Blush Flat Geometric Mosaic', description: 'Playful flat Bauhaus tiles with cobalt, pink, coral, and cream quarter-circles' },
  { id: 'bhs-sunny-cobalt-diagonal-bauhaus', name: 'Sunny Yellow & Cobalt Bauhaus Circles', description: 'High-energy canary yellow, royal blue, and crimson interlocking geometric tiles' },
  { id: 'bhs-navy-magenta-collage-grid', name: 'Navy & Magenta Neo-Bauhaus Collage', description: 'Midnight indigo collage of magenta, cyan, and marigold arches and stripes' },
  { id: 'bhs-primary-bold-bauhaus-blocks', name: 'Primary Red, Yellow & Blue Bauhaus Blocks', description: 'Classic modernist primary-color Bauhaus block tessellation with quarter fans' },
  { id: 'bhs-folk-crimson-quilt-tiles', name: 'Crimson, Gold & Navy Folk-Bauhaus Quilt', description: 'Ornate folk-modernist geometric mosaic of botanical leaves and target discs' },
  { id: 'bhs-terracotta-teal-eye-mosaic', name: 'Terracotta & Teal Mid-Century Eye Grid', description: 'Muted terracotta, dusty teal, and peach curved eye & semicircle mosaic' },
  { id: 'bhs-cobalt-yellow-large-quatrefoil', name: 'Oversized Cobalt & Gold Quatrefoil Bauhaus', description: 'Large-scale bold navy, yellow, and crimson petals and geometric rings' },

  // Sheet 8 — Monochrome Op-Art & Japanese Isometric Line Patterns (12)
  { id: 'bhs-opart-ribbed-hex-cubes', name: 'Op-Art Ribbed Hexagon Cube Illusion', description: 'Monochrome ribbed striped isometric cubes accented with crisp dark wedges', monochromeOpArt: true },
  { id: 'bhs-opart-triple-ribbed-chevrons', name: 'Triple-Tone Ribbed Vertical Chevrons', description: 'Dense hatched vertical chevron bands cycling through crisp contrast tones', monochromeOpArt: true },
  { id: 'bhs-opart-striped-iso-cubes', name: 'Striped Ribbed Isometric Cube Tessellation', description: 'Precision parallel-lined 3D tumbling hexagon cubes on white', monochromeOpArt: true },
  { id: 'bhs-opart-herringbone-woven-strips', name: 'Ribbed Herringbone Woven Bands', description: 'Crisp diagonally hatched interlocking herringbone ribbons on warm ivory', monochromeOpArt: true },
  { id: 'bhs-opart-double-line-iso-cubes', name: 'Double-Line Isometric Cube Wireframe', description: 'Clean delicate double-edged monochrome isometric hexagon lattice', monochromeOpArt: true },
  { id: 'bhs-opart-layered-corner-chevrons', name: 'Nested Corner Chevron Diamond Grid', description: 'Bold black-and-white nested right-angle chevron diamonds', monochromeOpArt: true },
  { id: 'bhs-opart-striped-folded-panels', name: 'Striped Folded Diamond Optical Panels', description: 'Vertical pinstripe facets folding into high-contrast optical diamonds', monochromeOpArt: true },
  { id: 'bhs-opart-asanoha-chevron-scales', name: 'Japanese Nested Chevron Scales', description: 'High-contrast bold nested black-and-white triangular chevron waves', monochromeOpArt: true },
  { id: 'bhs-opart-striped-hex-maze', name: 'Interlocking Striped Hexagonal Maze', description: 'Intricate multi-angle hatched interlocking hexagonal labyrinth ribbons', monochromeOpArt: true },
  { id: 'bhs-opart-checkered-fan-blocks', name: 'Checkered & Fan Optical Tunnel Blocks', description: 'Alternating diagonal checker diamonds and nested curved arc fans', monochromeOpArt: true },
  { id: 'bhs-opart-vertical-ribbed-hexes', name: 'Vertical Ribbed Hexagon Columns', description: 'Precision vertical parallel ribbed hexagons in interlocking columns', monochromeOpArt: true },
  { id: 'bhs-opart-overlapping-corner-frames', name: 'Overlapping 3D Corner Bracket Maze', description: 'Bold stepped monochrome right-angle corner frames interlocking cleanly', monochromeOpArt: true },
];

export const SIGNATURE_BAUHAUS_STYLE_IDS = new Set<string>(
  SIGNATURE_BAUHAUS_METAS.map((m) => m.id)
);

export const SIGNATURE_BAUHAUS_META_MAP = new Map<string, BauhausStyleMeta>(
  SIGNATURE_BAUHAUS_METAS.map((m) => [m.id, m])
);

export function isSignatureBauhausStyle(styleId?: string): boolean {
  return Boolean(styleId && SIGNATURE_BAUHAUS_STYLE_IDS.has(styleId));
}

export interface BauhausDrawState {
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
  customColorActive?: boolean;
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

// Curated authentic color palettes matching Reference Sheets 5-7 (used cleanly when custom color isn't forced)
function resolveTileSwatches(
  styleId: string,
  p: BauhausDrawState['palette'],
  customColorActive = false
): string[] {
  const monoPalette = Math.abs(p.primary[0] - p.primary[2]) < 0.06 && Math.abs(p.accent[0] - p.accent[2]) < 0.06;
  const userSwatches = [
    rgbCss(p.primary),
    rgbCss(p.secondary),
    rgbCss(p.accent),
    rgbCss(p.highlight),
    rgbCss(p.base),
  ];

  if ((customColorActive || monoPalette) && !SIGNATURE_BAUHAUS_META_MAP.get(styleId)?.monochromeOpArt) {
    return userSwatches;
  }

  switch (styleId) {
    case 'bhs-midcentury-diamond-kaleidoscope':
      return ['#0E3D4B', '#258A7E', '#C93824', '#EB8A1C', '#EDE2C8'];
    case 'bhs-isometric-zigzag-triangles':
      return ['#00A896', '#F15B2A', '#F99D1C', '#025959', '#FAF3E6'];
    case 'bhs-slate-harlequin-diamond-grid':
      return ['#112E42', '#49B596', '#E55336', '#EAA823', '#FAF6EE'];
    case 'bhs-faceted-bauhaus-mirror-prism':
      return ['#0A2E44', '#D96B43', '#9AB0B2', '#EDE4D7', '#82341F'];
    case 'bhs-pastel-mint-concentric-diamonds':
      return ['#9ED2C6', '#F3B3A6', '#2A343D', '#F8ECE4', '#E07A5F'];
    case 'bhs-crimson-cream-3d-cubes':
      return ['#CE1200', '#F5D1AC', '#080808', '#A50B00'];
    case 'bhs-plum-coral-striped-ribbons':
      return ['#442B48', '#E55A3C', '#E8CEAF', '#FAF2E6'];
    case 'bhs-crimson-navy-lowpoly-mosaic':
      return ['#D90429', '#12183B', '#DCE1E7', '#8D0827', '#FFFFFF'];
    case 'bhs-terracotta-3d-extruded-maze':
      return ['#D45D3E', '#F2DFC6', '#18141C', '#A63C24'];
    case 'bhs-cobalt-tangerine-split-chevrons':
      return ['#0F297A', '#F16A2E', '#ECE9E2', '#1C3F9E'];
    case 'bhs-pastel-pink-3d-floating-cubes':
      return ['#F56991', '#46579E', '#1D244D', '#F993AF'];
    case 'bhs-multicolor-bauhaus-zig-ribbons':
      return ['#0E364D', '#D72638', '#F4C95D', '#F1597C', '#F7F5EE'];
    case 'bhs-rose-navy-3d-arrow-ribbons':
      return ['#E04F5F', '#1E3060', '#F6A5B0', '#4A639B'];
    case 'bhs-cream-navy-petal-bauhaus':
      return ['#0E2A47', '#F4B41A', '#EE4B3E', '#FAF2E1', '#65A3D4'];
    case 'bhs-dark-slate-neo-mosaic':
      return ['#35323E', '#F14C38', '#F7B731', '#26A69A', '#E84393', '#F5EDE0'];
    case 'bhs-flat-pastel-semicircle-mosaic':
      return ['#133C75', '#6CB2D1', '#F4A2A0', '#E85A3C', '#F7C948', '#FAF6EE'];
    case 'bhs-sunny-cobalt-diagonal-bauhaus':
      return ['#1D2E9B', '#F9C21A', '#EC382D', '#FFFFFF', '#5974D4'];
    case 'bhs-navy-magenta-collage-grid':
      return ['#0E346C', '#E62B7A', '#26A5B8', '#F6C21A', '#FAF5EB'];
    case 'bhs-primary-bold-bauhaus-blocks':
      return ['#D91E24', '#F4C414', '#163A7C', '#141418', '#F5EFE0'];
    case 'bhs-folk-crimson-quilt-tiles':
      return ['#B5121B', '#F5C216', '#122854', '#F5E7CE', '#2C6E7F'];
    case 'bhs-terracotta-teal-eye-mosaic':
      return ['#EA6835', '#2E7D8B', '#F4C1AC', '#1D202B', '#FAF3EA'];
    case 'bhs-cobalt-yellow-large-quatrefoil':
      return ['#0E3978', '#F6AE19', '#EB364B', '#FFFFFF', '#4D8CC4'];
    default:
      return userSwatches;
  }
}

export function renderSignatureBauhausScene(s: BauhausDrawState, styleId: string): void {
  const { ctx, w, h, minDim, lineScale, geoScale, palette, density, seedFloat, transparent, customColorActive } = s;
  const meta = SIGNATURE_BAUHAUS_META_MAP.get(styleId);
  const densityScale = clamp(1.24 - density * 0.42, 0.62, 1.48);
  const cell = Math.max(26, minDim * 0.135 * geoScale * densityScale);
  const lw = Math.max(1.0, (minDim / 900) * 1.85 * lineScale);

  // Op-Art Monochrome Line Styles (Sheet 8)
  if (meta?.monochromeOpArt) {
    const isLight = palette.isLight;
    const ground = isLight ? rgbCss(palette.base, 1) : rgbCss(palette.base, 1);
    const ink = isLight ? rgbCss([0.08, 0.085, 0.095], 0.96) : rgbCss(palette.highlight, 0.95);
    const midInk = isLight ? rgbCss([0.48, 0.50, 0.54], 0.72) : rgbCss(palette.accent, 0.65);

    if (!transparent) {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const r = cell * 0.62;
    const dx = r * Math.sqrt(3);
    const dy = r * 1.5;
    const cols = Math.ceil(w / dx) + 2;
    const rows = Math.ceil(h / dy) + 2;

    const drawIsoFaceHatch = (pts: Array<[number, number]>, ang: number, stepPx: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.clip();

      let minX = pts[0][0], maxX = pts[0][0], minY = pts[0][1], maxY = pts[0][1];
      for (const [px, py] of pts) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      const span = Math.hypot(maxX - minX, maxY - minY);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const nx = -sa;
      const ny = ca;
      ctx.beginPath();
      for (let d = -span; d <= span; d += Math.max(3, stepPx)) {
        ctx.moveTo(cx + nx * d - ca * span, cy + ny * d - sa * span);
        ctx.lineTo(cx + nx * d + ca * span, cy + ny * d + sa * span);
      }
      ctx.stroke();
      ctx.restore();
    };

    switch (styleId) {
      case 'bhs-opart-ribbed-hex-cubes':
      case 'bhs-opart-striped-iso-cubes':
      case 'bhs-opart-double-line-iso-cubes':
      case 'bhs-opart-vertical-ribbed-hexes':
      case 'bhs-opart-striped-hex-maze': {
        for (let row = -1; row <= rows; row++) {
          for (let col = -1; col <= cols; col++) {
            const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
            const cy = row * dy;
            const corners: Array<[number, number]> = [];
            for (let k = 0; k < 6; k++) {
              const a = Math.PI / 6 + (k * Math.PI) / 3;
              corners.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
            }
            if (styleId === 'bhs-opart-double-line-iso-cubes') {
              ctx.lineWidth = lw * 0.85;
              for (const sc of [1.0, 0.82]) {
                ctx.beginPath();
                for (let k = 0; k < 6; k++) {
                  const a = Math.PI / 6 + (k * Math.PI) / 3;
                  const x = cx + Math.cos(a) * r * sc;
                  const y = cy + Math.sin(a) * r * sc;
                  if (k === 0) ctx.moveTo(x, y);
                  else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.stroke();
              }
              ctx.beginPath();
              for (let k = 0; k < 3; k++) {
                const a = Math.PI / 6 + (k * Math.PI * 2) / 3;
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
              }
              ctx.stroke();
            } else {
              const stripeGap = Math.max(3.5, r * 0.14);
              const f0: Array<[number, number]> = [[cx, cy], corners[0], corners[1], corners[2]];
              const f1: Array<[number, number]> = [[cx, cy], corners[2], corners[3], corners[4]];
              const f2: Array<[number, number]> = [[cx, cy], corners[4], corners[5], corners[0]];

              if (styleId === 'bhs-opart-vertical-ribbed-hexes') {
                drawIsoFaceHatch(corners, Math.PI / 2, stripeGap);
              } else {
                drawIsoFaceHatch(f0, 0, stripeGap);
                drawIsoFaceHatch(f1, Math.PI / 3, stripeGap);
                drawIsoFaceHatch(f2, -Math.PI / 3, stripeGap);
              }
              if (styleId === 'bhs-opart-ribbed-hex-cubes' && (row + col) % 2 === 0) {
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(corners[1][0], corners[1][1]);
                ctx.lineTo(corners[2][0], corners[2][1]);
                ctx.closePath();
                ctx.fill();
              }
              ctx.lineWidth = lw * 1.1;
              ctx.beginPath();
              for (let k = 0; k < 6; k++) {
                if (k === 0) ctx.moveTo(corners[k][0], corners[k][1]);
                else ctx.lineTo(corners[k][0], corners[k][1]);
              }
              ctx.closePath();
              ctx.stroke();
            }
          }
        }
        break;
      }

      case 'bhs-opart-triple-ribbed-chevrons':
      case 'bhs-opart-herringbone-woven-strips': {
        const cw = cell * 0.65;
        const rh = cell * 0.42;
        const nCols = Math.ceil(w / cw) + 2;
        const nRows = Math.ceil(h / rh) + 3;
        for (let c = -1; c <= nCols; c++) {
          const x = c * cw;
          const dir = c % 2 === 0 ? 1 : -1;
          for (let row = -2; row <= nRows; row++) {
            const y = row * rh;
            const poly: Array<[number, number]> = [
              [x, y],
              [x + cw, y + dir * rh * 0.6],
              [x + cw, y + dir * rh * 0.6 + rh],
              [x, y + rh],
            ];
            if (styleId === 'bhs-opart-triple-ribbed-chevrons') {
              ctx.strokeStyle = row % 3 === 0 ? ink : row % 3 === 1 ? midInk : ink;
              drawIsoFaceHatch(poly, dir * 0.62, Math.max(3.2, cell * 0.08));
            } else {
              drawIsoFaceHatch(poly, dir * 0.65, Math.max(3.6, cell * 0.09));
            }
            ctx.strokeStyle = ink;
            ctx.beginPath();
            ctx.moveTo(poly[0][0], poly[0][1]);
            for (let k = 1; k < 4; k++) ctx.lineTo(poly[k][0], poly[k][1]);
            ctx.closePath();
            ctx.stroke();
          }
        }
        break;
      }

      case 'bhs-opart-layered-corner-chevrons':
      case 'bhs-opart-overlapping-corner-frames': {
        const T = cell * 0.92;
        const nc = Math.ceil(w / T) + 2;
        const nr = Math.ceil(h / T) + 2;
        ctx.lineWidth = lw * 1.6;
        for (let row = -1; row <= nr; row++) {
          for (let c = -1; c <= nc; c++) {
            const cx = c * T + T * 0.5;
            const cy = row * T + T * 0.5;
            for (const sFac of [0.46, 0.30, 0.14]) {
              if (styleId === 'bhs-opart-layered-corner-chevrons') {
                ctx.beginPath();
                ctx.moveTo(cx, cy - T * sFac);
                ctx.lineTo(cx + T * sFac, cy);
                ctx.lineTo(cx, cy + T * sFac);
                ctx.lineTo(cx - T * sFac, cy);
                ctx.closePath();
                ctx.stroke();
              } else {
                ctx.strokeRect(cx - T * sFac, cy - T * sFac, T * sFac * 2, T * sFac * 2);
              }
            }
          }
        }
        break;
      }

      case 'bhs-opart-striped-folded-panels': {
        const T = cell * 0.95;
        const nc = Math.ceil(w / T) + 2;
        const nr = Math.ceil(h / T) + 2;
        for (let row = -1; row <= nr; row++) {
          for (let c = -1; c <= nc; c++) {
            const x = c * T;
            const y = row * T;
            const half: Array<[number, number]> = [[x, y], [x + T, y], [x + T * 0.5, y + T * 0.5]];
            const bot: Array<[number, number]> = [[x, y + T], [x + T, y + T], [x + T * 0.5, y + T * 0.5]];
            drawIsoFaceHatch(half, Math.PI / 2, Math.max(3.5, T * 0.1));
            drawIsoFaceHatch(bot, 0, Math.max(3.5, T * 0.1));
            ctx.strokeRect(x, y, T, T);
          }
        }
        break;
      }

      case 'bhs-opart-asanoha-chevron-scales': {
        const tw = cell * 0.95;
        const th = cell * 0.72;
        const nc = Math.ceil(w / tw) + 2;
        const nr = Math.ceil(h / th) + 2;
        for (let row = -1; row <= nr; row++) {
          for (let c = -1; c <= nc; c++) {
            const cx = (c + (row % 2) * 0.5) * tw;
            const cy = row * th;
            for (const [fac, fillIt] of [[1.0, true], [0.68, false], [0.38, true]] as const) {
              ctx.fillStyle = fillIt ? ink : ground;
              ctx.beginPath();
              ctx.moveTo(cx - tw * 0.5 * fac, cy + th * fac);
              ctx.lineTo(cx, cy);
              ctx.lineTo(cx + tw * 0.5 * fac, cy + th * fac);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
        break;
      }

      case 'bhs-opart-checkered-fan-blocks': {
        const T = cell * 1.05;
        const nc = Math.ceil(w / T) + 2;
        const nr = Math.ceil(h / T) + 2;
        for (let row = -1; row <= nr; row++) {
          for (let c = -1; c <= nc; c++) {
            const x = c * T;
            const y = row * T;
            if ((row + c) % 2 === 0) {
              const sub = T / 4;
              for (let sr = 0; sr < 4; sr++) {
                for (let sc = 0; sc < 4; sc++) {
                  if ((sr + sc) % 2 === 0) ctx.fillRect(x + sc * sub, y + sr * sub, sub, sub);
                }
              }
            } else {
              for (let k = 1; k <= 4; k++) {
                ctx.beginPath();
                ctx.arc(x, y + T, (T * k) / 4, -Math.PI * 0.5, 0);
                ctx.stroke();
              }
            }
          }
        }
        break;
      }
    }

    ctx.restore();
    return;
  }

  // Colorful Mid-Century, 3D Isometric & Bauhaus Mosaic Grids (Sheets 5, 6, 7)
  const pal = resolveTileSwatches(styleId, palette, Boolean(customColorActive));
  if (!transparent) {
    ctx.fillStyle = pal[pal.length - 1] || '#FAF6EE';
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (styleId) {
    // Sheet 5 Styles
    case 'bhs-midcentury-diamond-kaleidoscope':
    case 'bhs-faceted-bauhaus-mirror-prism': {
      const tw = cell * 1.2;
      const th = cell * 1.5;
      const nc = Math.ceil(w / tw) + 2;
      const nr = Math.ceil(h / th) + 2;
      for (let r = -1; r <= nr; r++) {
        for (let c = -1; c <= nc; c++) {
          const x = c * tw;
          const y = r * th;
          const cx = x + tw * 0.5;
          const cy = y + th * 0.5;
          const colA = pal[(c + r + 10) % pal.length];
          const colB = pal[(c + r + 11) % pal.length];
          const colC = pal[(c + r + 12) % pal.length];

          ctx.fillStyle = colA;
          ctx.fillRect(x, y, tw, th);

          ctx.fillStyle = colB;
          ctx.beginPath();
          ctx.moveTo(cx, y);
          ctx.lineTo(x + tw, cy);
          ctx.lineTo(cx, y + th);
          ctx.lineTo(x, cy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = colC;
          ctx.beginPath();
          ctx.moveTo(cx, y + th * 0.22);
          ctx.lineTo(x + tw * 0.78, cy);
          ctx.lineTo(cx, y + th * 0.78);
          ctx.lineTo(x + tw * 0.22, cy);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'bhs-isometric-zigzag-triangles':
    case 'bhs-cobalt-tangerine-split-chevrons':
    case 'bhs-multicolor-bauhaus-zig-ribbons':
    case 'bhs-rose-navy-3d-arrow-ribbons': {
      const tw = cell * 0.92;
      const th = cell * 0.92;
      const nc = Math.ceil(w / tw) + 2;
      const nr = Math.ceil(h / th) + 2;
      for (let r = -1; r <= nr; r++) {
        for (let c = -1; c <= nc; c++) {
          const x = c * tw;
          const y = r * th;
          const ci = Math.abs(c * 3 + r * 5);
          ctx.fillStyle = pal[ci % pal.length];
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + tw, y);
          ctx.lineTo(x + tw, y + th);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = pal[(ci + 1) % pal.length];
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + tw, y + th);
          ctx.lineTo(x, y + th);
          ctx.closePath();
          ctx.fill();

          if (styleId === 'bhs-multicolor-bauhaus-zig-ribbons') {
            ctx.fillStyle = pal[(ci + 2) % pal.length];
            ctx.beginPath();
            ctx.moveTo(x + tw * 0.5, y);
            ctx.lineTo(x + tw, y + th * 0.5);
            ctx.lineTo(x + tw * 0.5, y + th);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'bhs-slate-harlequin-diamond-grid':
    case 'bhs-pastel-mint-concentric-diamonds': {
      const tw = cell * 0.85;
      const th = cell * 1.28;
      const nc = Math.ceil(w / tw) + 2;
      const nr = Math.ceil(h / (th * 0.5)) + 2;
      for (let r = -1; r <= nr; r++) {
        for (let c = -1; c <= nc; c++) {
          const cx = (c + (r % 2) * 0.5) * tw;
          const cy = r * th * 0.5;
          const col = pal[Math.floor(hash2D(c, r, seedFloat) * pal.length) % pal.length];
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(cx, cy - th * 0.48);
          ctx.lineTo(cx + tw * 0.48, cy);
          ctx.lineTo(cx, cy + th * 0.48);
          ctx.lineTo(cx - tw * 0.48, cy);
          ctx.closePath();
          ctx.fill();

          if (styleId === 'bhs-pastel-mint-concentric-diamonds') {
            ctx.fillStyle = pal[(c + r + 2) % pal.length];
            ctx.beginPath();
            ctx.moveTo(cx, cy - th * 0.25);
            ctx.lineTo(cx + tw * 0.25, cy);
            ctx.lineTo(cx, cy + th * 0.25);
            ctx.lineTo(cx - tw * 0.25, cy);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'bhs-crimson-cream-3d-cubes':
    case 'bhs-pastel-pink-3d-floating-cubes':
    case 'bhs-terracotta-3d-extruded-maze': {
      const r = cell * 0.65;
      const dx = r * Math.sqrt(3);
      const dy = r * 1.5;
      const nc = Math.ceil(w / dx) + 2;
      const nr = Math.ceil(h / dy) + 2;
      for (let row = -1; row <= nr; row++) {
        for (let col = -1; col <= nc; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          const pts: Array<[number, number]> = [];
          for (let k = 0; k < 6; k++) {
            const a = Math.PI / 6 + (k * Math.PI) / 3;
            pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
          }
          const faces = [
            [[cx, cy], pts[4], pts[5], pts[0]],
            [[cx, cy], pts[0], pts[1], pts[2]],
            [[cx, cy], pts[2], pts[3], pts[4]],
          ];
          faces.forEach((f, idx) => {
            ctx.fillStyle = pal[idx % pal.length];
            ctx.beginPath();
            ctx.moveTo(f[0][0], f[0][1]);
            for (let k = 1; k < f.length; k++) ctx.lineTo(f[k][0], f[k][1]);
            ctx.closePath();
            ctx.fill();
          });
        }
      }
      break;
    }

    case 'bhs-plum-coral-striped-ribbons': {
      const tw = cell * 0.95;
      const th = cell * 0.72;
      const nc = Math.ceil(w / tw) + 2;
      const nr = Math.ceil(h / th) + 2;
      for (let r = -1; r <= nr; r++) {
        for (let c = -1; c <= nc; c++) {
          const x = c * tw;
          const y = r * th;
          const ci = (r + c + 10) % pal.length;
          ctx.fillStyle = pal[ci];
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + tw, y - th * 0.3);
          ctx.lineTo(x + tw, y + th * 0.7);
          ctx.lineTo(x, y + th);
          ctx.closePath();
          ctx.fill();

          if ((r + c) % 3 === 0) {
            ctx.strokeStyle = pal[(ci + 2) % pal.length];
            ctx.lineWidth = Math.max(1, lw * 0.8);
            for (let k = 0.2; k < 0.9; k += 0.22) {
              ctx.beginPath();
              ctx.moveTo(x, y + th * k);
              ctx.lineTo(x + tw, y - th * 0.3 + th * k);
              ctx.stroke();
            }
          }
        }
      }
      break;
    }

    case 'bhs-crimson-navy-lowpoly-mosaic': {
      const T = cell * 0.65;
      const nc = Math.ceil(w / T) + 2;
      const nr = Math.ceil(h / T) + 2;
      for (let r = 0; r < nr; r++) {
        for (let c = 0; c < nc; c++) {
          const x = c * T;
          const y = r * T;
          const flip = hash2D(c, r, seedFloat) > 0.5;
          const c1 = pal[Math.floor(hash2D(c * 3, r, seedFloat) * pal.length)];
          const c2 = pal[Math.floor(hash2D(c, r * 5, seedFloat + 2) * pal.length)];
          ctx.fillStyle = c1;
          ctx.beginPath();
          if (flip) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + T, y);
            ctx.lineTo(x, y + T);
          } else {
            ctx.moveTo(x, y);
            ctx.lineTo(x + T, y);
            ctx.lineTo(x + T, y + T);
          }
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = c2;
          ctx.beginPath();
          if (flip) {
            ctx.moveTo(x + T, y);
            ctx.lineTo(x + T, y + T);
            ctx.lineTo(x, y + T);
          } else {
            ctx.moveTo(x, y);
            ctx.lineTo(x + T, y + T);
            ctx.lineTo(x, y + T);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    // Sheet 7 — Neo-Bauhaus Grid Mosaics (9 vibrant geometric tile systems)
    default: {
      const T = cell * (styleId === 'bhs-cobalt-yellow-large-quatrefoil' ? 1.55 : 1.02);
      const nc = Math.ceil(w / T) + 1;
      const nr = Math.ceil(h / T) + 1;
      for (let r = 0; r < nr; r++) {
        for (let c = 0; c < nc; c++) {
          const x = c * T;
          const y = r * T;
          const cx = x + T * 0.5;
          const cy = y + T * 0.5;
          const idx = Math.floor(hash2D(c * 7, r * 11, seedFloat) * 6);
          const bgCol = pal[Math.floor(hash2D(c + 2, r + 3, seedFloat) * pal.length)];
          const fg1 = pal[(Math.floor(hash2D(c + 5, r, seedFloat) * (pal.length - 1)) + 1) % pal.length];
          const fg2 = pal[(Math.floor(hash2D(c, r + 9, seedFloat) * (pal.length - 1)) + 2) % pal.length];

          ctx.fillStyle = bgCol;
          ctx.fillRect(x, y, T + 0.5, T + 0.5);

          if (idx === 0) {
            // Quarter circle fan
            ctx.fillStyle = fg1;
            const corner = (c + r) % 4;
            const ax = corner === 1 || corner === 2 ? x + T : x;
            const ay = corner >= 2 ? y + T : y;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.arc(ax, ay, T, (corner * Math.PI) / 2, ((corner + 1) * Math.PI) / 2);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = fg2;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.arc(ax, ay, T * 0.52, (corner * Math.PI) / 2, ((corner + 1) * Math.PI) / 2);
            ctx.closePath();
            ctx.fill();
          } else if (idx === 1) {
            // Bullseye disc
            ctx.fillStyle = fg1;
            ctx.beginPath();
            ctx.arc(cx, cy, T * 0.42, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = fg2;
            ctx.beginPath();
            ctx.arc(cx, cy, T * 0.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (idx === 2) {
            // Diagonal triangle split + center circle
            ctx.fillStyle = fg1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + T, y);
            ctx.lineTo(x, y + T);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = fg2;
            ctx.beginPath();
            ctx.arc(cx, cy, T * 0.22, 0, Math.PI * 2);
            ctx.fill();
          } else if (idx === 3) {
            // 4-petal Bauhaus flower or quatrefoil
            ctx.fillStyle = fg1;
            for (let k = 0; k < 4; k++) {
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate((k * Math.PI) / 2);
              ctx.beginPath();
              ctx.ellipse(T * 0.24, 0, T * 0.22, T * 0.12, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.fillStyle = fg2;
            ctx.beginPath();
            ctx.arc(cx, cy, T * 0.12, 0, Math.PI * 2);
            ctx.fill();
          } else if (idx === 4) {
            // Twin opposing semicircles (eye / arch)
            ctx.fillStyle = fg1;
            ctx.beginPath();
            ctx.arc(cx, y, T * 0.5, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = fg2;
            ctx.beginPath();
            ctx.arc(cx, y + T, T * 0.5, Math.PI, Math.PI * 2);
            ctx.fill();
          } else {
            // Four-dot or parallel stripes Bauhaus block
            ctx.fillStyle = fg1;
            if ((c + r) % 2 === 0) {
              for (const ox of [0.3, 0.7]) {
                for (const oy of [0.3, 0.7]) {
                  ctx.beginPath();
                  ctx.arc(x + T * ox, y + T * oy, T * 0.13, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            } else {
              for (let k = 0; k < 4; k++) {
                ctx.fillRect(x, y + k * (T * 0.25) + T * 0.05, T, T * 0.12);
              }
            }
          }
        }
      }
      break;
    }
  }

  ctx.restore();
}
