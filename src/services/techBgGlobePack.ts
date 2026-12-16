// High-demand Commercial Cyber & Digital Globe Background Renderers (5 signature styles)
// Faithful procedural implementations matching studio stock vector/3D globe compositions with clean copy space.

export type SignatureGlobeStyleId =
  | 'dotted-globe-wave-plexus'
  | 'closeup-matrix-globe-cage'
  | 'bottom-horizon-digital-globe'
  | 'dof-macro-wireframe-horizon'
  | 'right-cut-mesh-globe-plexus';

export const SIGNATURE_GLOBE_STYLE_IDS = new Set<string>([
  'dotted-globe-wave-plexus',
  'closeup-matrix-globe-cage',
  'bottom-horizon-digital-globe',
  'dof-macro-wireframe-horizon',
  'right-cut-mesh-globe-plexus',
]);

export function isSignatureGlobeStyle(styleId?: string): styleId is SignatureGlobeStyleId {
  return Boolean(styleId && SIGNATURE_GLOBE_STYLE_IDS.has(styleId));
}

export interface GlobePalette {
  base: [number, number, number];
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
  isLight: boolean;
}

export interface GlobeDrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  scale: number;
  lineScale: number;
  geoScale: number;
  rng: () => number;
  palette: GlobePalette;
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

// ----------------------------------------------------------------------------
// Cached World Continent & Coastline Bitmap (540 x 270 -> 0.67 deg resolution)
// ----------------------------------------------------------------------------

const MAP_W = 540;
const MAP_H = 270;
let cachedLandGrid: Uint8Array | null = null;
let cachedCoastGrid: Uint8Array | null = null;

type LonLatPoly = readonly (readonly [number, number])[];

// Crisp real-world geographical continent & island polygons in [lonDeg, latDeg]
const CONTINENT_POLYGONS: readonly LonLatPoly[] = [
  // North America + Central America
  [
    [-168, 65], [-160, 71], [-140, 70], [-125, 72], [-108, 74], [-94, 72],
    [-82, 69], [-78, 62], [-94, 60], [-88, 53], [-76, 54], [-64, 60],
    [-55, 52], [-64, 45], [-70, 42], [-76, 36], [-81, 31], [-80, 25],
    [-82, 26], [-85, 30], [-90, 29], [-97, 26], [-96, 19], [-90, 21],
    [-87, 21], [-88, 15], [-83, 14], [-83, 9], [-78, 8], [-80, 7],
    [-85, 10], [-92, 14], [-105, 19], [-110, 24], [-114, 31], [-112, 24],
    [-117, 32], [-123, 38], [-125, 48], [-133, 55], [-148, 60], [-162, 56],
    [-166, 61],
  ],
  // Greenland
  [
    [-54, 60], [-42, 60], [-32, 68], [-19, 76], [-24, 82], [-44, 83],
    [-64, 81], [-72, 77], [-56, 72], [-52, 66],
  ],
  // Cuba & Hispaniola
  [[-85, 22], [-74, 20], [-74, 21], [-84, 23]],
  [[-74, 18], [-68, 18], [-69, 20], [-74, 20]],
  // South America
  [
    [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
    [-40, -22], [-48, -28], [-54, -34], [-62, -40], [-66, -47], [-68, -55],
    [-74, -53], [-74, -42], [-71, -30], [-70, -18], [-77, -12], [-81, -5],
    [-79, 2],
  ],
  // UK & Ireland
  [[-6, 50], [2, 51], [-2, 58], [-6, 58]],
  [[-10, 52], [-6, 52], [-6, 55], [-10, 54]],
  // Iceland
  [[-24, 64], [-14, 64], [-14, 66], [-24, 66]],
  // Europe & Eurasia & Asia
  [
    [-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [8, 57],
    [11, 56], [5, 61], [15, 68], [28, 71], [44, 68], [60, 70], [72, 73],
    [104, 77], [136, 72], [176, 67], [172, 62], [162, 59], [157, 51],
    [142, 54], [136, 44], [129, 36], [126, 38], [122, 40], [120, 35],
    [122, 30], [116, 23], [108, 20], [109, 12], [104, 9], [100, 13],
    [104, 2], [99, 6], [96, 16], [90, 22], [84, 18], [78, 8], [73, 18],
    [68, 23], [61, 25], [56, 26], [51, 28], [56, 23], [59, 22], [53, 16],
    [44, 13], [35, 29], [32, 31], [36, 36], [27, 37], [26, 41], [23, 37],
    [19, 41], [14, 45], [16, 39], [11, 43], [5, 43], [0, 39], [-5, 36],
  ],
  // Japan
  [
    [130, 32], [136, 34], [141, 38], [145, 44], [141, 45], [139, 40],
    [135, 36], [130, 34],
  ],
  // Philippines & Borneo & Sumatra/Java
  [[120, 18], [126, 8], [122, 6], [119, 14]],
  [[109, -3], [118, -3], [118, 6], [112, 3], [109, 1]],
  [[96, 5], [106, -6], [114, -8], [104, -7], [95, 3]],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [48, -12], [44, -19]],
  // Africa
  [
    [-6, 36], [10, 37], [12, 33], [24, 32], [32, 31], [38, 22], [43, 12],
    [51, 12], [45, 2], [40, -10], [35, -24], [28, -33], [18, -35],
    [14, -22], [12, -12], [9, 4], [2, 6], [-8, 4], [-17, 15], [-16, 23],
    [-9, 31],
  ],
  // Australia
  [
    [114, -22], [122, -16], [131, -12], [136, -12], [142, -11], [146, -18],
    [153, -27], [150, -37], [140, -38], [131, -32], [122, -34], [115, -34],
    [113, -26],
  ],
  // Papua New Guinea & New Zealand
  [[132, -2], [148, -9], [146, -10], [134, -4]],
  [[167, -46], [178, -37], [175, -36], [166, -45]],
];

function pointInPoly(x: number, y: number, poly: LonLatPoly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function ensureWorldBitmaps(): { land: Uint8Array; coast: Uint8Array } {
  if (cachedLandGrid && cachedCoastGrid) {
    return { land: cachedLandGrid, coast: cachedCoastGrid };
  }
  const land = new Uint8Array(MAP_W * MAP_H);
  const coast = new Uint8Array(MAP_W * MAP_H);

  for (let py = 0; py < MAP_H; py++) {
    const latBase = 90 - ((py + 0.5) / MAP_H) * 180;
    for (let px = 0; px < MAP_W; px++) {
      const lonBase = -180 + ((px + 0.5) / MAP_W) * 360;
      // Organic coastal perturbation for crisp natural continent contours
      const wLon =
        lonBase +
        Math.sin(latBase * 0.24 + lonBase * 0.11) * 1.65 +
        Math.cos(latBase * 0.52 - lonBase * 0.27) * 0.85;
      const wLat =
        latBase +
        Math.cos(lonBase * 0.21 - latBase * 0.14) * 1.45 +
        Math.sin(lonBase * 0.47 + latBase * 0.31) * 0.7;

      let hit = false;
      for (let p = 0; p < CONTINENT_POLYGONS.length; p++) {
        if (pointInPoly(wLon, wLat, CONTINENT_POLYGONS[p])) {
          hit = true;
          break;
        }
      }
      land[py * MAP_W + px] = hit ? 1 : 0;
    }
  }

  for (let py = 1; py < MAP_H - 1; py++) {
    for (let px = 0; px < MAP_W; px++) {
      const idx = py * MAP_W + px;
      if (!land[idx]) continue;
      const left = px === 0 ? MAP_W - 1 : px - 1;
      const right = px === MAP_W - 1 ? 0 : px + 1;
      if (
        !land[py * MAP_W + left] ||
        !land[py * MAP_W + right] ||
        !land[(py - 1) * MAP_W + px] ||
        !land[(py + 1) * MAP_W + px]
      ) {
        coast[idx] = 1;
      }
    }
  }

  cachedLandGrid = land;
  cachedCoastGrid = coast;
  return { land, coast };
}

function sampleWorldCell(latDeg: number, lonDeg: number): { isLand: boolean; isCoast: boolean } {
  const { land, coast } = ensureWorldBitmaps();
  const wrappedLon = ((((lonDeg + 180) % 360) + 360) % 360);
  const px = clamp(Math.floor((wrappedLon / 360) * MAP_W), 0, MAP_W - 1);
  const py = clamp(Math.floor(((90 - clamp(latDeg, -89.9, 89.9)) / 180) * MAP_H), 0, MAP_H - 1);
  const idx = py * MAP_W + px;
  return { isLand: land[idx] === 1, isCoast: coast[idx] === 1 };
}

// ----------------------------------------------------------------------------
// 3D Geodesic Sphere & Fast Offscreen Glow/Bokeh Sprite Cache
// ----------------------------------------------------------------------------

interface GeodesicMesh {
  verts: Array<[number, number, number]>;
  edges: Array<[number, number]>;
  faces: Array<[number, number, number]>;
}

const GEODESIC_CACHE = new Map<number, GeodesicMesh>();

function getGeodesicSphere(subdivisions: number): GeodesicMesh {
  const cached = GEODESIC_CACHE.get(subdivisions);
  if (cached) return cached;

  const phi = (1 + Math.sqrt(5)) / 2;
  const norm3 = (v: [number, number, number]): [number, number, number] => {
    const m = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / m, v[1] / m, v[2] / m];
  };
  const verts: Array<[number, number, number]> = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map((v) => norm3(v as [number, number, number]));

  let faces: Array<[number, number, number]> = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  for (let sub = 0; sub < subdivisions; sub++) {
    const midCache = new Map<string, number>();
    const getMid = (i1: number, i2: number): number => {
      const key = i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`;
      const hit = midCache.get(key);
      if (hit !== undefined) return hit;
      const a = verts[i1];
      const b = verts[i2];
      const idx = verts.length;
      verts.push(norm3([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]));
      midCache.set(key, idx);
      return idx;
    };
    const nextFaces: Array<[number, number, number]> = [];
    for (const [a, b, c] of faces) {
      const ab = getMid(a, b);
      const bc = getMid(b, c);
      const ca = getMid(c, a);
      nextFaces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = nextFaces;
  }

  const edgeSet = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (const [a, b, c] of faces) {
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      const key = u < v ? `${u}_${v}` : `${v}_${u}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([u, v]);
      }
    }
  }

  const mesh = { verts, edges, faces };
  GEODESIC_CACHE.set(subdivisions, mesh);
  return mesh;
}

function projectUnitVec(
  vx: number,
  vy: number,
  vz: number,
  rotY: number,
  tiltX: number,
  cx: number,
  cy: number,
  R: number
): { x: number; y: number; z: number } {
  const cY = Math.cos(rotY);
  const sY = Math.sin(rotY);
  const x1 = vx * cY + vz * sY;
  const z1 = -vx * sY + vz * cY;
  const cX = Math.cos(tiltX);
  const sX = Math.sin(tiltX);
  const y2 = vy * cX - z1 * sX;
  const z2 = vy * sX + z1 * cX;
  return { x: cx + x1 * R, y: cy - y2 * R, z: z2 };
}

function latLonToUnit(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cl = Math.cos(lat);
  return [cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)];
}

function createDotSprite(rgb: [number, number, number], mode: 'sharp' | 'bokeh'): HTMLCanvasElement {
  const size = mode === 'bokeh' ? 64 : 32;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (!gctx) return c;
  const half = size * 0.5;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  if (mode === 'sharp') {
    grad.addColorStop(0, rgbCss([1, 1, 1], 1));
    grad.addColorStop(0.28, rgbCss(rgb, 0.92));
    grad.addColorStop(0.62, rgbCss(rgb, 0.25));
    grad.addColorStop(1, rgbCss(rgb, 0));
  } else {
    grad.addColorStop(0, rgbCss(rgb, 0.34));
    grad.addColorStop(0.55, rgbCss(rgb, 0.26));
    grad.addColorStop(0.84, rgbCss(rgb, 0.14));
    grad.addColorStop(1, rgbCss(rgb, 0));
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return c;
}

function drawOpticalFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  coreColor: [number, number, number],
  haloColor: [number, number, number],
  alpha: number
) {
  if (radius <= 0.5 || alpha <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgbCss(coreColor, alpha));
  g.addColorStop(0.22, rgbCss(haloColor, alpha * 0.62));
  g.addColorStop(0.58, rgbCss(haloColor, alpha * 0.16));
  g.addColorStop(1, rgbCss(haloColor, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 4-point cross glint spikes
  const spike = radius * 1.15;
  const wSpike = Math.max(0.7, radius * 0.08);
  ctx.fillStyle = rgbCss(coreColor, alpha * 0.72);
  ctx.beginPath();
  ctx.moveTo(x - spike, y);
  ctx.lineTo(x, y - wSpike);
  ctx.lineTo(x + spike, y);
  ctx.lineTo(x, y + wSpike);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x, y - spike);
  ctx.lineTo(x + wSpike, y);
  ctx.lineTo(x, y + spike);
  ctx.lineTo(x - wSpike, y);
  ctx.closePath();
  ctx.fill();
}

function paintSignatureBackdrop(
  s: GlobeDrawState,
  glowX: number,
  glowY: number,
  glowR: number,
  brightMidStrength: number
) {
  const { ctx, w, h, palette, transparent } = s;
  if (transparent) return;

  ctx.save();
  if (palette.isLight) {
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, Math.max(4, glowR));
    rg.addColorStop(0, rgbCss(palette.primary, 0.28));
    rg.addColorStop(0.55, rgbCss(palette.secondary, 0.12));
    rg.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Rich obsidian-navy base + luminous cyber radial field matching stock globe lighting
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, Math.max(4, glowR));
    rg.addColorStop(0, rgbCss(lerpRgb(palette.primary, palette.secondary, 0.45), brightMidStrength));
    rg.addColorStop(0.45, rgbCss(palette.primary, brightMidStrength * 0.58));
    rg.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

// ============================================================================
// STYLE 1: Dotted Continent Globe, Triangulation Plexus & Sweeping Wave
// ============================================================================

function renderDottedGlobeWavePlexus(s: GlobeDrawState) {
  const { ctx, w, h, minDim, rng, palette, glow, density, lineScale, geoScale, seedFloat } = s;
  const cx = w * 0.34;
  const cy = h * 0.51;
  const R = minDim * 0.335 * clamp(geoScale, 0.72, 1.24);
  const rotY = -0.32 + ((seedFloat % 1) - 0.5) * 0.45;
  const tiltX = 0.24;

  const isLight = palette.isLight;
  const dotCol: [number, number, number] = isLight ? palette.primary : lerpRgb(palette.accent, [0.45, 0.96, 1], 0.45);
  const coreCol: [number, number, number] = isLight ? palette.accent : palette.highlight;
  const dotSprite = createDotSprite(dotCol, 'sharp');
  const whiteSprite = createDotSprite(coreCol, 'sharp');

  paintSignatureBackdrop(s, cx + R * 0.18, cy - R * 0.12, Math.max(w, h) * 0.62, 0.72);

  ctx.save();
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'screen';

  // 1. Sweeping 3D Dotted Ribbon Waves arcing behind/across globe into right-bottom copy space
  const strandCount = Math.round(7 + density * 5);
  const steps = 115;
  for (let st = 0; st < strandCount; st++) {
    const lane = (st / (strandCount - 1)) - 0.5;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      // Graceful S-wave sweeping from top-left (-0.02..0.28) across equator to lower-right loop
      const px = w * (-0.02 + u * 0.86 + Math.sin(u * Math.PI * 2.1) * 0.08 * lane);
      const waveCenterY =
        h *
        (0.24 +
          u * 0.52 +
          Math.sin(u * Math.PI * 1.9 + 0.4) * 0.22 -
          Math.sin(u * Math.PI * 3.1) * 0.07);
      const spread = minDim * (0.045 + Math.sin(u * Math.PI * 2.4) * 0.055);
      const py = waveCenterY + lane * spread;
      const distG = Math.hypot(px - cx, py - cy);
      if (distG < R * 0.96 && u > 0.2 && u < 0.52) continue; // Keep front hemisphere wave clean on backside

      const fade = Math.sin(u * Math.PI) * (0.28 + 0.62 * (1 - Math.abs(lane)));
      const dSize = Math.max(1.2, s.scale * (2.3 - Math.abs(lane) * 0.9));
      ctx.globalAlpha = clamp(fade * (0.48 + glow * 0.4), 0.05, 0.85);
      ctx.drawImage(dotSprite, px - dSize, py - dSize, dSize * 2, dSize * 2);
    }
  }
  ctx.globalAlpha = 1;

  // 2. Globe Atmospheric Outer Glow & Shaded Sphere Ocean
  if (!isLight) {
    const aura = ctx.createRadialGradient(cx + R * 0.25, cy - R * 0.25, R * 0.4, cx, cy, R * 1.38);
    aura.addColorStop(0, rgbCss(dotCol, 0.24 * (0.5 + glow * 0.5)));
    aura.addColorStop(0.65, rgbCss(palette.primary, 0.16));
    aura.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.38, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  const sphereBg = ctx.createRadialGradient(cx + R * 0.34, cy - R * 0.32, R * 0.06, cx - R * 0.1, cy + R * 0.1, R * 1.12);
  if (isLight) {
    sphereBg.addColorStop(0, rgbCss(palette.highlight, 0.95));
    sphereBg.addColorStop(0.55, rgbCss(palette.primary, 0.35));
    sphereBg.addColorStop(1, rgbCss(palette.secondary, 0.55));
  } else {
    sphereBg.addColorStop(0, rgbCss(lerpRgb(palette.secondary, dotCol, 0.55), 0.92));
    sphereBg.addColorStop(0.52, rgbCss(palette.primary, 0.88));
    sphereBg.addColorStop(1, rgbCss(palette.base, 0.96));
  }
  ctx.fillStyle = sphereBg;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();

  // Sharp glowing crescent limb highlight on upper-right edge
  ctx.strokeStyle = rgbCss(coreCol, isLight ? 0.45 : 0.72);
  ctx.lineWidth = Math.max(1.1, s.scale * 2.1 * lineScale);
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.996, -Math.PI * 0.52, Math.PI * 0.24);
  ctx.stroke();

  // 3. World Continent Dotted Matrix + Crisp Glowing Shorelines
  const latStep = clamp(2.1 - density * 0.55, 1.35, 2.3);
  for (let lat = -76; lat <= 78; lat += latStep) {
    const cosL = Math.max(0.24, Math.cos((lat * Math.PI) / 180));
    const lonStep = latStep / cosL;
    for (let lon = -180; lon < 180; lon += lonStep) {
      const cell = sampleWorldCell(lat, lon);
      if (!cell.isLand) continue;
      const u = latLonToUnit(lat, lon);
      const p = projectUnitVec(u[0], u[1], u[2], rotY, tiltX, cx, cy, R);
      if (p.z < 0.04) continue;

      const rimBoost = 0.45 + 0.55 * clamp((p.x - (cx - R)) / (R * 1.85), 0, 1);
      const dRad = Math.max(1.1, s.scale * (cell.isCoast ? 2.8 : 2.1) * (0.65 + p.z * 0.45));
      ctx.globalAlpha = clamp((cell.isCoast ? 0.92 : 0.62) * p.z * rimBoost, 0.12, 0.96);
      ctx.drawImage(cell.isCoast ? whiteSprite : dotSprite, p.x - dRad, p.y - dRad, dRad * 2, dRad * 2);
    }
  }
  ctx.globalAlpha = 1;

  // 4. Triangulated 3D Plexus Network Over Globe & Branching Left/Right Outward
  const geo = getGeodesicSphere(2);
  const projNodes = geo.verts.map((v) => projectUnitVec(v[0], v[1], v[2], rotY + 0.18, tiltX, cx, cy, R * 1.04));

  for (const [ia, ib] of geo.edges) {
    const a = projNodes[ia];
    const b = projNodes[ib];
    if (a.z < -0.05 || b.z < -0.05) continue;
    const vis = clamp(((a.z + b.z) * 0.5 + 0.08) / 1.08, 0.12, 1);
    ctx.strokeStyle = rgbCss(dotCol, vis * (isLight ? 0.44 : 0.58));
    ctx.lineWidth = Math.max(0.7, s.scale * 1.15 * lineScale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Branching left & right external polygonal plexus wings (matching image_ce30e96d.png)
  const wingPts: Array<{ x: number; y: number; major: boolean }> = [];
  const leftWings = Math.round(11 + density * 6);
  for (let i = 0; i < leftWings; i++) {
    wingPts.push({
      x: cx - R * (0.95 + rng() * 0.95),
      y: cy + (rng() - 0.5) * R * 1.45,
      major: i % 3 === 0,
    });
  }
  const rightWings = Math.round(12 + density * 6);
  for (let i = 0; i < rightWings; i++) {
    wingPts.push({
      x: cx + R * (0.92 + rng() * 0.98),
      y: cy + (rng() - 0.42) * R * 1.5,
      major: i % 3 === 0,
    });
  }
  // Anchor closest geodesic rim verts into wing graph
  const rimAnchors = projNodes.filter((n) => n.z > 0.05 && n.z < 0.65);
  for (let i = 0; i < wingPts.length; i++) {
    const wp = wingPts[i];
    let links = 0;
    for (let j = i + 1; j < wingPts.length && links < 3; j++) {
      const d = Math.hypot(wingPts[j].x - wp.x, wingPts[j].y - wp.y);
      if (d < R * 0.68) {
        links++;
        ctx.strokeStyle = rgbCss(dotCol, isLight ? 0.34 : 0.48);
        ctx.lineWidth = Math.max(0.65, s.scale * 1.0 * lineScale);
        ctx.beginPath();
        ctx.moveTo(wp.x, wp.y);
        ctx.lineTo(wingPts[j].x, wingPts[j].y);
        ctx.stroke();
      }
    }
    // Link wing to nearest globe rim vertex
    let bestAnchor: { x: number; y: number } | null = null;
    let bestD = R * 0.72;
    for (const anc of rimAnchors) {
      const d = Math.hypot(anc.x - wp.x, anc.y - wp.y);
      if (d < bestD) {
        bestD = d;
        bestAnchor = anc;
      }
    }
    if (bestAnchor) {
      ctx.strokeStyle = rgbCss(dotCol, isLight ? 0.32 : 0.46);
      ctx.beginPath();
      ctx.moveTo(wp.x, wp.y);
      ctx.lineTo(bestAnchor.x, bestAnchor.y);
      ctx.stroke();
    }
  }

  for (const wp of wingPts) {
    if (wp.major) {
      drawOpticalFlare(ctx, wp.x, wp.y, Math.max(7, s.scale * 14), coreCol, dotCol, 0.88);
    } else {
      const dr = Math.max(2, s.scale * 4.2);
      ctx.drawImage(whiteSprite, wp.x - dr, wp.y - dr, dr * 2, dr * 2);
    }
  }

  // Highlight optical flares on key front globe vertices
  for (let i = 0; i < projNodes.length; i++) {
    const pt = projNodes[i];
    if (pt.z < 0.25) continue;
    if (i % 13 === 0) {
      drawOpticalFlare(ctx, pt.x, pt.y, Math.max(7, s.scale * 16), coreCol, dotCol, 0.92 * pt.z);
    }
  }

  ctx.restore();
}

// ============================================================================
// STYLE 2: Macro Close-Up Dotted Globe & Floating Geodesic Cage
// ============================================================================

function renderCloseupMatrixGlobeCage(s: GlobeDrawState) {
  const { ctx, w, h, minDim, palette, glow, density, lineScale, geoScale, seedFloat } = s;
  const cx = w * 0.16;
  const cy = h * 0.74;
  const R = minDim * 0.62 * clamp(geoScale, 0.75, 1.25);
  const rotY = -0.75 + ((seedFloat % 1) - 0.5) * 0.4;
  const tiltX = 0.28;

  const isLight = palette.isLight;
  const dotCol: [number, number, number] = isLight ? palette.primary : lerpRgb(palette.accent, [0.15, 0.94, 1], 0.55);
  const coreCol: [number, number, number] = isLight ? palette.accent : palette.highlight;
  const sharpSprite = createDotSprite(dotCol, 'sharp');
  const bokehSprite = createDotSprite(dotCol, 'bokeh');
  const whiteSprite = createDotSprite(coreCol, 'sharp');

  paintSignatureBackdrop(s, cx + R * 0.35, cy - R * 0.35, Math.max(w, h) * 0.65, 0.55);

  ctx.save();
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'screen';

  // Glowing limb atmospheric halo on upper-right sphere curve
  if (!isLight) {
    const rimGlow = ctx.createRadialGradient(cx + R * 0.2, cy - R * 0.2, R * 0.72, cx, cy, R * 1.18);
    rimGlow.addColorStop(0, rgbCss(dotCol, 0));
    rimGlow.addColorStop(0.65, rgbCss(dotCol, 0.32 * (0.5 + glow * 0.5)));
    rimGlow.addColorStop(0.84, rgbCss(palette.primary, 0.18));
    rimGlow.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = rimGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shallow DoF focal point situated cleanly on crisp continental coast cluster
  const focalX = cx + R * 0.34;
  const focalY = cy - R * 0.42;

  const latStep = clamp(1.45 - density * 0.35, 0.95, 1.65);
  for (let lat = -65; lat <= 80; lat += latStep) {
    const cosL = Math.max(0.22, Math.cos((lat * Math.PI) / 180));
    const lonStep = latStep / cosL;
    for (let lon = -180; lon < 180; lon += lonStep) {
      const cell = sampleWorldCell(lat, lon);
      if (!cell.isLand) continue;
      const u = latLonToUnit(lat, lon);
      const p = projectUnitVec(u[0], u[1], u[2], rotY, tiltX, cx, cy, R);
      if (p.z < -0.02) continue;

      const dFocal = Math.hypot(p.x - focalX, p.y - focalY) / (R * 0.68);
      const dof = clamp((dFocal - 0.32) / 0.78, 0, 1);

      if (dof < 0.28) {
        const dRad = Math.max(1.4, s.scale * (cell.isCoast ? 3.2 : 2.5) * (0.7 + p.z * 0.4));
        ctx.globalAlpha = clamp((0.68 + (cell.isCoast ? 0.28 : 0)) * (1 - dof), 0.2, 0.96);
        ctx.drawImage(cell.isCoast ? whiteSprite : sharpSprite, p.x - dRad, p.y - dRad, dRad * 2, dRad * 2);
      } else {
        const bRad = Math.max(2.2, s.scale * (3.2 + dof * 6.4));
        ctx.globalAlpha = clamp((1 - dof * 0.62) * 0.48 * Math.max(0.25, p.z + 0.1), 0.06, 0.56);
        ctx.drawImage(bokehSprite, p.x - bRad, p.y - bRad, bRad * 2, bRad * 2);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Outer hovering geodesic polygonal cage floating cleanly outside the dotted matrix
  const geo = getGeodesicSphere(2);
  const cageR = R * 1.072;
  const projVerts = geo.verts.map((v) => projectUnitVec(v[0], v[1], v[2], rotY + 0.1, tiltX, cx, cy, cageR));

  for (const [ia, ib] of geo.edges) {
    const a = projVerts[ia];
    const b = projVerts[ib];
    if (a.z < -0.18 || b.z < -0.18) continue;
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    const dof = clamp((Math.hypot(midX - focalX, midY - focalY) / (R * 0.78) - 0.25) / 0.8, 0, 1);
    const vis = clamp(((a.z + b.z) * 0.5 + 0.18) / 1.18, 0.14, 1);
    ctx.strokeStyle = rgbCss(dotCol, vis * (1 - dof * 0.45) * (isLight ? 0.48 : 0.65));
    ctx.lineWidth = Math.max(0.8, s.scale * (1.2 + dof * 1.4) * lineScale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (const pt of projVerts) {
    if (pt.z < -0.12) continue;
    const dFocal = Math.hypot(pt.x - focalX, pt.y - focalY) / (R * 0.78);
    const dof = clamp((dFocal - 0.25) / 0.8, 0, 1);
    const nRad = Math.max(2.6, s.scale * (5.2 + dof * 4.5));
    ctx.globalAlpha = clamp((1 - dof * 0.4) * 0.92, 0.25, 0.96);
    ctx.drawImage(dof > 0.5 ? bokehSprite : whiteSprite, pt.x - nRad, pt.y - nRad, nRad * 2, nRad * 2);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// STYLE 3: Centered Bottom Horizon Digital Globe & Copy Space
// ============================================================================

function renderBottomHorizonDigitalGlobe(s: GlobeDrawState) {
  const { ctx, w, h, minDim, rng, palette, glow, density, lineScale, geoScale, seedFloat } = s;
  const cx = w * 0.5;
  const cy = h * 0.91;
  const R = minDim * 0.52 * clamp(geoScale, 0.74, 1.24);
  const rotY = -0.95 + ((seedFloat % 1) - 0.5) * 0.35; // Frames North America, Atlantic, Greenland, Europe
  const tiltX = 0.44;

  const isLight = palette.isLight;
  const dotCol: [number, number, number] = isLight ? palette.primary : lerpRgb(palette.accent, [0.22, 0.92, 1], 0.55);
  const coreCol: [number, number, number] = isLight ? palette.accent : palette.highlight;
  const sharpSprite = createDotSprite(dotCol, 'sharp');
  const whiteSprite = createDotSprite(coreCol, 'sharp');

  paintSignatureBackdrop(s, cx, cy - R * 0.55, Math.max(w, h) * 0.65, 0.64);

  ctx.save();
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'screen';

  // Subtle low-contrast horizontal circuit telemetry wings left & right behind Earth horizon
  ctx.lineWidth = Math.max(0.75, s.scale * 1.15 * lineScale);
  const traceRows = Math.round(10 + density * 6);
  for (let i = 0; i < traceRows; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const y0 = h * (0.46 + (i / traceRows) * 0.42);
    const xStart = cx + side * R * 0.65;
    const xEnd = side < 0 ? w * (0.04 + rng() * 0.16) : w * (0.8 + rng() * 0.16);
    const midX = (xStart + xEnd) * 0.5 + side * w * 0.04;
    const stepY = y0 + (rng() > 0.5 ? 1 : -1) * h * 0.035;
    ctx.strokeStyle = rgbCss(dotCol, isLight ? 0.12 : 0.14);
    ctx.beginPath();
    ctx.moveTo(xStart, y0);
    ctx.lineTo(midX, y0);
    ctx.lineTo(midX + side * h * 0.035, stepY);
    ctx.lineTo(xEnd, stepY);
    ctx.stroke();

    ctx.fillStyle = rgbCss(dotCol, isLight ? 0.2 : 0.22);
    ctx.beginPath();
    ctx.arc(xEnd, stepY, Math.max(1.2, s.scale * 2.2), 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizon Earth atmospheric glow halo
  if (!isLight) {
    const horizonGlow = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.24);
    horizonGlow.addColorStop(0, rgbCss(palette.base, 0));
    horizonGlow.addColorStop(0.45, rgbCss(dotCol, 0.36 * (0.5 + glow * 0.5)));
    horizonGlow.addColorStop(0.72, rgbCss(palette.primary, 0.2));
    horizonGlow.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = horizonGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.24, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Dark inner globe sphere occlusion so background circuitry cleanly sits behind globe
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  const ocean = ctx.createRadialGradient(cx, cy - R * 0.65, R * 0.1, cx, cy, R);
  if (isLight) {
    ocean.addColorStop(0, rgbCss(palette.highlight, 0.94));
    ocean.addColorStop(1, rgbCss(palette.primary, 0.35));
  } else {
    ocean.addColorStop(0, rgbCss(palette.primary, 0.72));
    ocean.addColorStop(0.55, rgbCss(palette.base, 0.92));
    ocean.addColorStop(1, rgbCss(palette.base, 0.98));
  }
  ctx.fillStyle = ocean;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();

  // Sharp upper horizon rim arc
  ctx.strokeStyle = rgbCss(coreCol, isLight ? 0.45 : 0.78);
  ctx.lineWidth = Math.max(1.2, s.scale * 2.1 * lineScale);
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.998, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();

  // High-precision continent dot matrix
  const latStep = clamp(1.35 - density * 0.3, 0.95, 1.55);
  for (let lat = -50; lat <= 82; lat += latStep) {
    const cosL = Math.max(0.22, Math.cos((lat * Math.PI) / 180));
    const lonStep = latStep / cosL;
    for (let lon = -180; lon < 180; lon += lonStep) {
      const cell = sampleWorldCell(lat, lon);
      if (!cell.isLand) continue;
      const u = latLonToUnit(lat, lon);
      const p = projectUnitVec(u[0], u[1], u[2], rotY, tiltX, cx, cy, R);
      if (p.z < 0.02 || p.y > h + 4) continue;
      const dRad = Math.max(1.1, s.scale * (cell.isCoast ? 2.6 : 1.95) * (0.65 + p.z * 0.35));
      ctx.globalAlpha = clamp((cell.isCoast ? 0.94 : 0.64) * (0.35 + p.z * 0.65), 0.14, 0.96);
      ctx.drawImage(cell.isCoast ? whiteSprite : sharpSprite, p.x - dRad, p.y - dRad, dRad * 2, dRad * 2);
    }
  }
  ctx.globalAlpha = 1;

  // Geodesic wireframe triangulation cage hovering cleanly over dome
  const geo = getGeodesicSphere(3);
  const cageR = R * 1.022;
  const proj = geo.verts.map((v) => projectUnitVec(v[0], v[1], v[2], rotY + 0.12, tiltX, cx, cy, cageR));

  for (const [ia, ib] of geo.edges) {
    const a = proj[ia];
    const b = proj[ib];
    if (a.z < -0.08 || b.z < -0.08 || (a.y > h + 10 && b.y > h + 10)) continue;
    const vis = clamp(((a.z + b.z) * 0.5 + 0.1) / 1.1, 0.1, 1);
    ctx.strokeStyle = rgbCss(dotCol, vis * (isLight ? 0.34 : 0.46));
    ctx.lineWidth = Math.max(0.6, s.scale * 0.95 * lineScale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (let i = 0; i < proj.length; i++) {
    const pt = proj[i];
    if (pt.z < 0.06 || pt.y > h + 6) continue;
    const major = i % 11 === 0;
    if (major) {
      drawOpticalFlare(ctx, pt.x, pt.y, Math.max(6, s.scale * 13), coreCol, dotCol, 0.85 * pt.z);
    } else {
      const nr = Math.max(1.5, s.scale * 2.8);
      ctx.globalAlpha = 0.65 * pt.z;
      ctx.drawImage(whiteSprite, pt.x - nr, pt.y - nr, nr * 2, nr * 2);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// STYLE 4: Shallow Depth-of-Field Macro Wireframe Globe Horizon & Bokeh Nodes
// ============================================================================

function renderDofMacroWireframeHorizon(s: GlobeDrawState) {
  const { ctx, w, h, palette, glow, density, lineScale, geoScale, seedFloat } = s;
  const R = Math.max(w, h) * 0.96 * clamp(geoScale, 0.82, 1.18);
  const cx = w * 0.5;
  const cy = h * 0.24 + R;
  const rotY = -0.35 + ((seedFloat % 1) - 0.5) * 0.6;
  const tiltX = 0.82;

  const isLight = palette.isLight;
  const wireCol: [number, number, number] = isLight ? palette.primary : lerpRgb(palette.accent, [0.55, 0.9, 1], 0.5);
  const nodeCol: [number, number, number] = isLight ? palette.accent : [0.95, 0.99, 1];
  const sharpSprite = createDotSprite(nodeCol, 'sharp');
  const bokehSprite = createDotSprite(lerpRgb(wireCol, nodeCol, 0.5), 'bokeh');

  paintSignatureBackdrop(s, cx, h * 0.34, Math.max(w, h) * 0.65, 0.62);

  ctx.save();
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'screen';

  // Soft horizon atmospheric glow crest + translucent vertical volumetric horizon wisps
  if (!isLight) {
    const horizonHalo = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.12);
    horizonHalo.addColorStop(0, rgbCss(palette.base, 0));
    horizonHalo.addColorStop(0.55, rgbCss(wireCol, 0.28 * (0.5 + glow * 0.5)));
    horizonHalo.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = horizonHalo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.fill();
  }

  // Translucent oceanic continental map layer inside the macro sphere cap
  const latStep = 1.9;
  for (let lat = 5; lat <= 82; lat += latStep) {
    const cosL = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    for (let lon = -180; lon < 180; lon += latStep / cosL) {
      const cell = sampleWorldCell(lat, lon);
      if (!cell.isLand) continue;
      const u = latLonToUnit(lat, lon);
      const p = projectUnitVec(u[0], u[1], u[2], rotY, tiltX, cx, cy, R);
      if (p.z < 0.05 || p.x < -30 || p.x > w + 30 || p.y < 0 || p.y > h + 30) continue;
      const dof = clamp((Math.abs(p.y - h * 0.56) - h * 0.1) / (h * 0.24), 0, 1);
      const patchR = Math.max(4, s.scale * (11 + dof * 14));
      ctx.globalAlpha = (isLight ? 0.1 : 0.14) * p.z * (1 - dof * 0.5);
      ctx.drawImage(bokehSprite, p.x - patchR, p.y - patchR, patchR * 2, patchR * 2);
    }
  }
  ctx.globalAlpha = 1;

  // High-density spherical Delaunay geodesic wireframe with real optical DoF falloff
  const sub = density > 0.55 ? 4 : 3;
  const geo = getGeodesicSphere(sub);
  const proj = geo.verts.map((v) => projectUnitVec(v[0], v[1], v[2], rotY, tiltX, cx, cy, R));
  const yFocus = h * 0.57;
  const dofAt = (y: number) => clamp((Math.abs(y - yFocus) - h * 0.095) / (h * 0.24), 0, 1);

  // Subtle crystalline facet glints strictly inside focal band
  for (const [ia, ib, ic] of geo.faces) {
    const a = proj[ia];
    const b = proj[ib];
    const c = proj[ic];
    if (a.z < 0.08 || b.z < 0.08 || c.z < 0.08) continue;
    const my = (a.y + b.y + c.y) / 3;
    const mx = (a.x + b.x + c.x) / 3;
    if (mx < -40 || mx > w + 40 || my < h * 0.14 || my > h + 40) continue;
    const dof = dofAt(my);
    if (dof > 0.45) continue;
    const shade = ((ia * 7 + ib * 13 + ic * 19) % 11) / 11;
    if (shade < 0.65) continue;
    ctx.fillStyle = rgbCss(wireCol, (1 - dof * 2) * (shade - 0.65) * 0.22);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
  }

  for (const [ia, ib] of geo.edges) {
    const a = proj[ia];
    const b = proj[ib];
    if (a.z < 0.02 || b.z < 0.02) continue;
    if ((a.x < -40 && b.x < -40) || (a.x > w + 40 && b.x > w + 40) || (a.y > h + 40 && b.y > h + 40)) continue;
    const my = (a.y + b.y) * 0.5;
    const dof = dofAt(my);
    const vis = clamp(((a.z + b.z) * 0.5) * 1.15, 0.12, 1);
    ctx.strokeStyle = rgbCss(
      dof < 0.3 ? nodeCol : wireCol,
      vis * (1 - dof * 0.68) * (isLight ? 0.42 : 0.62)
    );
    ctx.lineWidth = Math.max(0.65, s.scale * (0.95 + dof * 2.2) * lineScale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Vertex nodes: sharp pinpoint dots in center band, wide luminous bokeh orbs at top & bottom
  for (const pt of proj) {
    if (pt.z < 0.04 || pt.x < -30 || pt.x > w + 30 || pt.y < h * 0.1 || pt.y > h + 30) continue;
    const dof = dofAt(pt.y);
    if (dof < 0.24) {
      const r = Math.max(1.8, s.scale * 3.8);
      ctx.globalAlpha = 0.92 * pt.z;
      ctx.drawImage(sharpSprite, pt.x - r, pt.y - r, r * 2, r * 2);
    } else {
      const bR = Math.max(3.5, s.scale * (4.8 + dof * 14));
      ctx.globalAlpha = clamp((1 - dof * 0.42) * 0.58 * pt.z, 0.08, 0.72);
      ctx.drawImage(bokehSprite, pt.x - bR, pt.y - bR, bR * 2, bR * 2);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// STYLE 5: Right-Side Illuminated Low-Poly Mesh Globe & Left Plexus Copy Space
// ============================================================================

function renderRightCutMeshGlobePlexus(s: GlobeDrawState) {
  const { ctx, w, h, minDim, rng, palette, glow, density, lineScale, geoScale, seedFloat } = s;
  const cx = w * 0.96;
  const cy = h * 0.51;
  const R = minDim * 0.58 * clamp(geoScale, 0.76, 1.24);
  const rotY = 0.45 + ((seedFloat % 1) - 0.5) * 0.4; // Western hemisphere Americas curving onto left limb
  const tiltX = 0.22;

  const isLight = palette.isLight;
  const edgeCol: [number, number, number] = isLight ? palette.primary : lerpRgb(palette.accent, [0.85, 0.95, 1], 0.55);
  const pureCol: [number, number, number] = isLight ? palette.accent : [0.98, 0.99, 1];
  const whiteSprite = createDotSprite(pureCol, 'sharp');
  const glowSprite = createDotSprite(edgeCol, 'bokeh');

  // Vibrant royal cyber-blue left field wash matching image_00166ff1.png
  if (!s.transparent) {
    ctx.save();
    ctx.fillStyle = rgbCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);

    const royalBg = ctx.createRadialGradient(w * 0.48, h * 0.48, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    if (isLight) {
      royalBg.addColorStop(0, rgbCss(palette.primary, 0.34));
      royalBg.addColorStop(1, rgbCss(palette.base, 0));
    } else {
      royalBg.addColorStop(0, rgbCss(lerpRgb(palette.primary, palette.secondary, 0.48), 0.92));
      royalBg.addColorStop(0.56, rgbCss(palette.primary, 0.62));
      royalBg.addColorStop(1, rgbCss(palette.base, 0));
    }
    ctx.fillStyle = royalBg;
    ctx.fillRect(0, 0, w, h);

    // Bright halo around western globe limb
    const limbGlow = ctx.createRadialGradient(cx - R * 0.6, cy, R * 0.05, cx - R * 0.4, cy, R * 0.92);
    limbGlow.addColorStop(0, rgbCss(edgeCol, isLight ? 0.22 : 0.42 * (0.5 + glow * 0.5)));
    limbGlow.addColorStop(0.55, rgbCss(palette.secondary, isLight ? 0.08 : 0.24));
    limbGlow.addColorStop(1, rgbCss(palette.base, 0));
    ctx.fillStyle = limbGlow;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'screen';

  // 1. Delicate Left-Field Constellation Plexus (Copy-Space Background)
  const netPts: Array<{ x: number; y: number }> = [];
  const netCount = Math.round(28 + density * 22);
  for (let i = 0; i < netCount; i++) {
    netPts.push({
      x: w * (0.01 + rng() * 0.66),
      y: h * (0.04 + rng() * 0.92),
    });
  }
  ctx.lineWidth = Math.max(0.6, s.scale * 0.85 * lineScale);
  for (let i = 0; i < netPts.length; i++) {
    let links = 0;
    for (let j = i + 1; j < netPts.length && links < 4; j++) {
      const d = Math.hypot(netPts[j].x - netPts[i].x, netPts[j].y - netPts[i].y);
      if (d < minDim * 0.28) {
        links++;
        ctx.strokeStyle = rgbCss(edgeCol, isLight ? 0.16 : 0.22 * (1 - d / (minDim * 0.34)));
        ctx.beginPath();
        ctx.moveTo(netPts[i].x, netPts[i].y);
        ctx.lineTo(netPts[j].x, netPts[j].y);
        ctx.stroke();
      }
    }
    const nr = Math.max(1.6, s.scale * 3.1);
    ctx.globalAlpha = 0.52;
    ctx.drawImage(whiteSprite, netPts[i].x - nr, netPts[i].y - nr, nr * 2, nr * 2);
  }
  ctx.globalAlpha = 1;

  // 2. Cosmic Stardust Micro-Particles Across Scene & Limb
  const dustCount = Math.round(240 + density * 220);
  for (let i = 0; i < dustCount; i++) {
    const px = w * (0.18 + Math.pow(rng(), 0.72) * 0.8);
    const py = h * rng();
    const pr = Math.max(0.9, s.scale * (1.1 + rng() * 1.9));
    ctx.globalAlpha = clamp(0.18 + rng() * 0.5, 0.1, 0.72);
    ctx.drawImage(whiteSprite, px - pr, py - pr, pr * 2, pr * 2);
  }
  ctx.globalAlpha = 1;

  // 3. Dark Globe Interior + Illuminated Low-Poly Faceted Continents
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  const sphereGrad = ctx.createRadialGradient(cx - R * 0.45, cy, R * 0.08, cx, cy, R * 1.05);
  sphereGrad.addColorStop(0, rgbCss(palette.primary, isLight ? 0.25 : 0.78));
  sphereGrad.addColorStop(0.68, rgbCss(palette.base, isLight ? 0.45 : 0.94));
  sphereGrad.addColorStop(1, rgbCss(palette.base, 0.98));
  ctx.fillStyle = sphereGrad;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();

  const geo = getGeodesicSphere(4);
  const proj = geo.verts.map((v) => {
    const p = projectUnitVec(v[0], v[1], v[2], rotY, tiltX, cx, cy, R);
    // Compute world lat/lon of raw unit vector for continent check
    const latDeg = (Math.asin(clamp(v[1], -1, 1)) * 180) / Math.PI;
    const lonDeg = (Math.atan2(v[0], v[2]) * 180) / Math.PI;
    const cell = sampleWorldCell(latDeg, lonDeg);
    return { ...p, isLand: cell.isLand, isCoast: cell.isCoast };
  });

  // Draw illuminated faceted triangles & edges (bright white-blue on land, subtle on ocean)
  for (const [ia, ib, ic] of geo.faces) {
    const a = proj[ia];
    const b = proj[ib];
    const c = proj[ic];
    if (a.z < -0.02 || b.z < -0.02 || c.z < -0.02) continue;
    const landCount = (a.isLand ? 1 : 0) + (b.isLand ? 1 : 0) + (c.isLand ? 1 : 0);
    const zVis = clamp((a.z + b.z + c.z) / 3, 0.08, 1);

    if (landCount >= 2) {
      const shimmer = 0.14 + (((ia * 11 + ib * 7 + ic * 5) % 9) / 9) * 0.24;
      ctx.fillStyle = rgbCss(lerpRgb(edgeCol, pureCol, shimmer), shimmer * (0.45 + zVis * 0.55));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rgbCss(pureCol, (0.55 + zVis * 0.4) * (isLight ? 0.72 : 0.92));
      ctx.lineWidth = Math.max(0.75, s.scale * 1.1 * lineScale);
      ctx.stroke();
    } else if (landCount === 1) {
      ctx.strokeStyle = rgbCss(edgeCol, 0.34 * zVis);
      ctx.lineWidth = Math.max(0.55, s.scale * 0.8 * lineScale);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.strokeStyle = rgbCss(edgeCol, 0.14 * zVis);
      ctx.lineWidth = Math.max(0.45, s.scale * 0.65 * lineScale);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Western rim sparkle & optical hub flares along illuminated coastal continents
  let flareCount = 0;
  for (let i = 0; i < proj.length; i++) {
    const pt = proj[i];
    if (pt.z < 0.05 || !pt.isLand || pt.x > w + 20) continue;
    const rDot = Math.max(1.3, s.scale * 2.5);
    ctx.globalAlpha = 0.78 * pt.z;
    ctx.drawImage(whiteSprite, pt.x - rDot, pt.y - rDot, rDot * 2, rDot * 2);

    if (pt.isCoast && i % 17 === 0 && flareCount < 10) {
      flareCount++;
      drawOpticalFlare(ctx, pt.x, pt.y, Math.max(10, s.scale * 24), pureCol, edgeCol, 0.92);
    }
  }
  // Subtle glow nodes on outer western limb
  ctx.globalAlpha = 0.25;
  ctx.drawImage(glowSprite, cx - R - s.scale * 45, cy - s.scale * 45, s.scale * 90, s.scale * 90);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderSignatureGlobeScene(s: GlobeDrawState, styleId: SignatureGlobeStyleId): void {
  switch (styleId) {
    case 'dotted-globe-wave-plexus':
      renderDottedGlobeWavePlexus(s);
      return;
    case 'closeup-matrix-globe-cage':
      renderCloseupMatrixGlobeCage(s);
      return;
    case 'bottom-horizon-digital-globe':
      renderBottomHorizonDigitalGlobe(s);
      return;
    case 'dof-macro-wireframe-horizon':
      renderDofMacroWireframeHorizon(s);
      return;
    case 'right-cut-mesh-globe-plexus':
      renderRightCutMeshGlobePlexus(s);
      return;
  }
}
