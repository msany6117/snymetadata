// 14 Liquid Marble, Vortex Planet & Marbled Geometry Vector Shapes
// Emits closed even-odd fillable subpaths normalized within [-0.94, 0.94].

import type { GeoUnitCmd } from './techBgGeoPacks';

export type MarbleShapeId =
  | 'marble-disc-arc'
  | 'marble-star-4-skew-ring'
  | 'marble-saturn-chevron'
  | 'marble-planet-vortex'
  | 'marble-rect-tall-swirl'
  | 'marble-disc-spiral-fine'
  | 'marble-rect-wide-wave'
  | 'marble-star-4-ring'
  | 'marble-saturn-vortex'
  | 'marble-strip-horiz-flow'
  | 'marble-tri-corner-top'
  | 'marble-disc-spiral-galaxy'
  | 'marble-tri-wedge-right'
  | 'marble-strip-vert-arc';

export interface MarbleShapeDef {
  id: MarbleShapeId;
  label: string;
  group: 'marble';
}

export const MARBLE_SHAPE_DEFS: readonly MarbleShapeDef[] = [
  { id: 'marble-disc-arc', label: 'Marbled Arc Sphere', group: 'marble' },
  { id: 'marble-star-4-skew-ring', label: 'Skewed 4-Point Outline', group: 'marble' },
  { id: 'marble-saturn-chevron', label: 'Chevron Marble Saturn', group: 'marble' },
  { id: 'marble-planet-vortex', label: 'Vortex Swirl Planet', group: 'marble' },
  { id: 'marble-rect-tall-swirl', label: 'Tall Swirl Marble Panel', group: 'marble' },
  { id: 'marble-disc-spiral-fine', label: 'Fine Spiral Marble Disc', group: 'marble' },
  { id: 'marble-rect-wide-wave', label: 'Wide Liquid Wave Panel', group: 'marble' },
  { id: 'marble-star-4-ring', label: 'Sparkle 4-Point Outline', group: 'marble' },
  { id: 'marble-saturn-vortex', label: 'Vortex Marble Saturn', group: 'marble' },
  { id: 'marble-strip-horiz-flow', label: 'Horizontal Agate Strip', group: 'marble' },
  { id: 'marble-tri-corner-top', label: 'Corner Marble Wedge', group: 'marble' },
  { id: 'marble-disc-spiral-galaxy', label: 'Galaxy Spiral Marble Disc', group: 'marble' },
  { id: 'marble-tri-wedge-right', label: 'Slanted Marble Triangle', group: 'marble' },
  { id: 'marble-strip-vert-arc', label: 'Vertical Arc Marble Strip', group: 'marble' },
] as const;

type Pt = readonly [number, number];

const rd = (v: number): number => Math.round(v * 10000) / 10000;

function emitPoly(cmds: GeoUnitCmd[], pts: readonly Pt[]): void {
  if (pts.length < 3) return;
  cmds.push({ op: 'M', x: rd(pts[0][0]), y: rd(pts[0][1]) });
  for (let i = 1; i < pts.length; i++) {
    cmds.push({ op: 'L', x: rd(pts[i][0]), y: rd(pts[i][1]) });
  }
  cmds.push({ op: 'Z' });
}

function circlePts(cx: number, cy: number, r: number, segs = 48): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function rectPts(x: number, y: number, w: number, h: number): Pt[] {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

function emitCircle(cmds: GeoUnitCmd[], cx: number, cy: number, r: number, segs = 48): void {
  emitPoly(cmds, circlePts(cx, cy, r, segs));
}

function emitRing(cmds: GeoUnitCmd[], cx: number, cy: number, rOut: number, rIn: number, segs = 48): void {
  emitCircle(cmds, cx, cy, rOut, segs);
  emitCircle(cmds, cx, cy, rIn, segs);
}

function emitRectFrame(cmds: GeoUnitCmd[], x: number, y: number, w: number, h: number, border: number): void {
  emitPoly(cmds, rectPts(x, y, w, h));
  emitPoly(cmds, rectPts(x + border, y + border, w - border * 2, h - border * 2));
}

// Clip a polygon against a convex CCW clip polygon (Sutherland-Hodgman)
function clipPolyToConvex(subject: readonly Pt[], clip: readonly Pt[]): Pt[] {
  if (subject.length < 3 || clip.length < 3) return [];
  // Ensure CCW orientation of clip polygon via signed area
  let area2 = 0;
  for (let i = 0; i < clip.length; i++) {
    const [x1, y1] = clip[i];
    const [x2, y2] = clip[(i + 1) % clip.length];
    area2 += x1 * y2 - x2 * y1;
  }
  const ccwClip = area2 >= 0 ? clip : [...clip].reverse();

  let output: Pt[] = [...subject];
  for (let i = 0; i < ccwClip.length; i++) {
    if (output.length < 3) return [];
    const edgeA = ccwClip[i];
    const edgeB = ccwClip[(i + 1) % ccwClip.length];
    const ex = edgeB[0] - edgeA[0];
    const ey = edgeB[1] - edgeA[1];
    const isInside = (p: Pt): boolean => ex * (p[1] - edgeA[1]) - ey * (p[0] - edgeA[0]) >= -1e-7;

    const intersect = (s: Pt, e: Pt): Pt => {
      const sx = e[0] - s[0];
      const sy = e[1] - s[1];
      const denom = sx * ey - sy * ex;
      if (Math.abs(denom) < 1e-9) return e;
      const t = ((edgeA[0] - s[0]) * ey - (edgeA[1] - s[1]) * ex) / denom;
      return [s[0] + t * sx, s[1] + t * sy];
    };

    const input = output;
    output = [];
    for (let j = 0; j < input.length; j++) {
      const curr = input[j];
      const prev = input[(j + input.length - 1) % input.length];
      const currIn = isInside(curr);
      const prevIn = isInside(prev);
      if (currIn) {
        if (!prevIn) output.push(intersect(prev, curr));
        output.push(curr);
      } else if (prevIn) {
        output.push(intersect(prev, curr));
      }
    }
  }

  // Deduplicate near-identical consecutive points
  const cleaned: Pt[] = [];
  for (const p of output) {
    if (
      cleaned.length === 0 ||
      Math.hypot(p[0] - cleaned[cleaned.length - 1][0], p[1] - cleaned[cleaned.length - 1][1]) > 1e-4
    ) {
      cleaned.push(p);
    }
  }
  if (
    cleaned.length > 1 &&
    Math.hypot(cleaned[0][0] - cleaned[cleaned.length - 1][0], cleaned[0][1] - cleaned[cleaned.length - 1][1]) <= 1e-4
  ) {
    cleaned.pop();
  }
  return cleaned.length >= 3 ? cleaned : [];
}

function swirlWarp(
  x: number,
  y: number,
  vortices: readonly { cx: number; cy: number; strength: number; radius: number }[],
  waveAx = 0,
  waveFx = 0,
  waveAy = 0,
  waveFy = 0
): Pt {
  let px = x + waveAx * Math.sin(waveFx * y + x * 1.3);
  let py = y + waveAy * Math.sin(waveFy * x + y * 1.1);
  for (const v of vortices) {
    const dx = px - v.cx;
    const dy = py - v.cy;
    const d2 = dx * dx + dy * dy;
    const ang = v.strength * Math.exp(-d2 / (v.radius * v.radius));
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    px = v.cx + dx * c - dy * s;
    py = v.cy + dx * s + dy * c;
  }
  return [px, py];
}

// Build a non-overlapping variable-width ribbon along a centerline and warp + clip cleanly
function buildWarpedRibbon(
  steps: number,
  tMin: number,
  tMax: number,
  centerAt: (t: number) => Pt,
  halfWidthAt: (t: number) => number,
  warp: (p: Pt) => Pt,
  clipMask: readonly Pt[]
): Pt[] {
  const leftEdge: Pt[] = [];
  const rightEdge: Pt[] = [];
  const eps = 1e-3;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = tMin + u * (tMax - tMin);
    const [cx, cy] = centerAt(t);
    const [nx0, ny0] = centerAt(t + eps);
    const [px0, py0] = centerAt(t - eps);
    let tx = nx0 - px0;
    let ty = ny0 - py0;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;
    const hw = Math.max(0.002, halfWidthAt(t));
    leftEdge.push(warp([cx + nx * hw, cy + ny * hw]));
    rightEdge.push(warp([cx - nx * hw, cy - ny * hw]));
  }
  const poly = [...leftEdge, ...rightEdge.reverse()];
  return clipPolyToConvex(poly, clipMask);
}

// Build a tapered brush arc ribbon around center (cx, cy) clipped against clipMask
function emitTaperedArcBand(
  cmds: GeoUnitCmd[],
  cx: number,
  cy: number,
  rBase: number,
  aStart: number,
  aEnd: number,
  maxHalfW: number,
  wobbleAmp: number,
  wobbleFreq: number,
  phase: number,
  clipMask: readonly Pt[],
  segs = 36
): void {
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = aStart + u * (aEnd - aStart);
    const taper = Math.sin(u * Math.PI);
    const mod = 0.5 + 0.5 * Math.sin(u * wobbleFreq + phase);
    const hw = maxHalfW * (0.15 + 0.85 * Math.pow(taper, 0.55)) * (0.45 + 0.55 * mod);
    const rCenter = rBase + wobbleAmp * Math.sin(a * 2.5 + phase);
    outer.push([cx + Math.cos(a) * (rCenter + hw), cy + Math.sin(a) * (rCenter + hw)]);
    inner.push([cx + Math.cos(a) * Math.max(0.01, rCenter - hw), cy + Math.sin(a) * Math.max(0.01, rCenter - hw)]);
  }
  const clipped = clipPolyToConvex([...outer, ...inner.reverse()], clipMask);
  emitPoly(cmds, clipped);
}

// Build tilted Saturn orbit ring broken cleanly outside planetR so evenodd never inverts
function emitBrokenSaturnRing(
  cmds: GeoUnitCmd[],
  rx: number,
  ry: number,
  halfThickness: number,
  tilt: number,
  planetClearR: number
): void {
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const segs = 120;
  let activeOuter: Pt[] = [];
  let activeInner: Pt[] = [];

  const flushSeg = () => {
    if (activeOuter.length >= 2) {
      emitPoly(cmds, [...activeOuter, ...activeInner.reverse()]);
    }
    activeOuter = [];
    activeInner = [];
  };

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const lxOut = Math.cos(a) * (rx + halfThickness);
    const lyOut = Math.sin(a) * (ry + halfThickness);
    const lxIn = Math.cos(a) * (rx - halfThickness);
    const lyIn = Math.sin(a) * (ry - halfThickness);

    const ox = lxOut * cosT - lyOut * sinT;
    const oy = lxOut * sinT + lyOut * cosT;
    const ix = lxIn * cosT - lyIn * sinT;
    const iy = lxIn * sinT + lyIn * cosT;

    const rMid = Math.hypot((ox + ix) * 0.5, (oy + iy) * 0.5);
    if (rMid >= planetClearR) {
      activeOuter.push([ox, oy]);
      activeInner.push([ix, iy]);
    } else {
      flushSeg();
    }
  }
  flushSeg();
}

export function buildMarbleShapeCommands(id: MarbleShapeId): GeoUnitCmd[] {
  const cmds: GeoUnitCmd[] = [];

  switch (id) {
    case 'marble-disc-arc': {
      emitRing(cmds, 0, 0, 0.89, 0.84, 52);
      const mask = circlePts(0, 0, 0.835, 52);
      const cx = 0.62;
      const cy = -0.14;
      const arcs: [number, number, number, number, number][] = [
        [0.18, Math.PI * 0.52, Math.PI * 1.48, 0.032, 0.2],
        [0.32, Math.PI * 0.48, Math.PI * 1.54, 0.036, 1.1],
        [0.48, Math.PI * 0.44, Math.PI * 1.58, 0.042, 2.3],
        [0.64, Math.PI * 0.46, Math.PI * 1.54, 0.044, 0.7],
        [0.82, Math.PI * 0.5, Math.PI * 1.48, 0.048, 1.9],
        [0.98, Math.PI * 0.58, Math.PI * 1.42, 0.044, 3.0],
        [1.14, Math.PI * 0.66, Math.PI * 1.36, 0.046, 0.4],
        [1.3, Math.PI * 0.72, Math.PI * 1.28, 0.042, 1.7],
        [1.45, Math.PI * 0.78, Math.PI * 1.2, 0.038, 2.8],
      ];
      for (const [rBase, a0, a1, hw, ph] of arcs) {
        emitTaperedArcBand(cmds, cx, cy, rBase, a0, a1, hw, 0.04, 4.5, ph, mask, 34);
      }
      return cmds;
    }

    case 'marble-star-4-skew-ring': {
      const starPts = (rMaj: number, rMin: number, waist: number): Pt[] => {
        const raw: Pt[] = [
          [0, -rMaj],
          [waist, -waist],
          [rMin, 0],
          [waist, waist],
          [0, rMaj],
          [-waist, waist],
          [-rMin, 0],
          [-waist, -waist],
        ];
        // Skew and tilt to match the acid twisted sparkle outline
        return raw.map(([x, y]) => {
          const sx = x + y * 0.34;
          const sy = y * 0.92 - x * 0.22;
          return [sx * 0.9, sy * 0.9];
        });
      };
      emitPoly(cmds, starPts(0.92, 0.86, 0.2));
      emitPoly(cmds, starPts(0.68, 0.62, 0.11));
      return cmds;
    }

    case 'marble-saturn-chevron': {
      const rSphere = 0.56;
      emitRing(cmds, 0, 0, rSphere, rSphere - 0.038, 48);
      const mask = circlePts(0, 0, rSphere - 0.042, 48);
      const bands = 7;
      for (let i = 0; i < bands; i++) {
        const xOff = -0.58 + (i / (bands - 1)) * 1.16;
        const poly = buildWarpedRibbon(
          36,
          -0.64,
          0.64,
          (t) => [xOff + 0.1 * Math.sin(t * 9.5 + (i % 2) * 0.25), t],
          (t) => 0.044 + 0.02 * Math.sin(t * 5.2 + i * 1.4),
          ([x, y]) => {
            const rot = 0.22;
            return [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)];
          },
          mask
        );
        emitPoly(cmds, poly);
      }
      emitBrokenSaturnRing(cmds, 0.92, 0.25, 0.022, -0.44, rSphere + 0.02);
      return cmds;
    }

    case 'marble-planet-vortex': {
      emitCircle(cmds, 0, 0, 0.89, 54);
      const mask = circlePts(0, 0, 0.84, 52);
      const warp = (p: Pt): Pt =>
        swirlWarp(
          p[0],
          p[1],
          [
            { cx: -0.1, cy: -0.08, strength: 2.35, radius: 0.48 },
            { cx: 0.26, cy: 0.22, strength: -1.4, radius: 0.42 },
          ],
          0.07,
          4.2,
          0.05,
          3.4
        );

      const bandCount = 7;
      for (let i = 0; i < bandCount; i++) {
        const baseY = -0.68 + (i / (bandCount - 1)) * 1.36;
        const poly = buildWarpedRibbon(
          48,
          -0.98,
          0.98,
          (t) => [t, baseY + 0.06 * Math.sin(t * 2.6 + i)],
          (t) => 0.026 + 0.022 * (0.5 + 0.5 * Math.sin(t * 3.8 + i * 1.7)),
          warp,
          mask
        );
        emitPoly(cmds, poly);
      }
      return cmds;
    }

    case 'marble-rect-tall-swirl': {
      const x0 = -0.52;
      const y0 = -0.89;
      const w = 1.04;
      const h = 1.78;
      const border = 0.036;
      emitRectFrame(cmds, x0, y0, w, h, border);
      const mask = rectPts(x0 + border + 0.002, y0 + border + 0.002, w - (border + 0.002) * 2, h - (border + 0.002) * 2);

      const warp = (p: Pt): Pt =>
        swirlWarp(
          p[0],
          p[1],
          [
            { cx: -0.06, cy: -0.22, strength: 2.25, radius: 0.42 },
            { cx: 0.14, cy: 0.26, strength: -2.05, radius: 0.44 },
          ],
          0.08,
          4.4,
          0.04,
          3.6
        );

      const bands = 9;
      for (let i = 0; i < bands; i++) {
        const bx = -0.46 + (i / (bands - 1)) * 0.92;
        const poly = buildWarpedRibbon(
          52,
          -0.92,
          0.92,
          (t) => [bx, t],
          (t) => 0.022 + 0.02 * (0.5 + 0.5 * Math.cos(t * 4.5 + i * 1.3)),
          warp,
          mask
        );
        emitPoly(cmds, poly);
      }
      return cmds;
    }

    case 'marble-disc-spiral-fine': {
      emitRing(cmds, 0, 0, 0.88, 0.835, 52);
      const mask = circlePts(0, 0, 0.83, 52);
      for (let i = 0; i < 14; i++) {
        const rBase = 0.1 + i * 0.052;
        const a0 = i * 0.85;
        const a1 = a0 + Math.PI * (1.15 + (i % 3) * 0.28);
        emitTaperedArcBand(cmds, 0, 0, rBase, a0, a1, 0.017, 0.012, 3.8, i * 0.9, mask, 34);
        // Secondary opposite brush streak on larger rings
        if (i >= 3) {
          emitTaperedArcBand(cmds, 0, 0, rBase + 0.01, a1 + 0.35, a1 + 1.45, 0.014, 0.01, 2.5, i * 1.7, mask, 20);
        }
      }
      emitCircle(cmds, 0, 0, 0.032, 16);
      return cmds;
    }

    case 'marble-rect-wide-wave': {
      const x0 = -0.82;
      const y0 = -0.56;
      const w = 1.64;
      const h = 1.12;
      const border = 0.036;
      emitRectFrame(cmds, x0, y0, w, h, border);
      const mask = rectPts(x0 + border + 0.002, y0 + border + 0.002, w - (border + 0.002) * 2, h - (border + 0.002) * 2);

      const warp = (p: Pt): Pt =>
        swirlWarp(
          p[0],
          p[1],
          [
            { cx: -0.24, cy: -0.05, strength: 1.95, radius: 0.42 },
            { cx: 0.26, cy: 0.1, strength: -1.85, radius: 0.44 },
          ],
          0.06,
          4.2,
          0.07,
          3.8
        );

      const bands = 8;
      for (let i = 0; i < bands; i++) {
        const by = -0.48 + (i / (bands - 1)) * 0.96;
        const poly = buildWarpedRibbon(
          50,
          -0.88,
          0.88,
          (t) => [t, by],
          (t) => 0.024 + 0.024 * (0.5 + 0.5 * Math.sin(t * 3.8 + i * 1.2)),
          warp,
          mask
        );
        emitPoly(cmds, poly);
      }
      return cmds;
    }

    case 'marble-star-4-ring': {
      const star = (rx: number, ry: number, waist: number): Pt[] => [
        [0, -ry],
        [waist, -waist],
        [rx, 0],
        [waist, waist],
        [0, ry],
        [-waist, waist],
        [-rx, 0],
        [-waist, -waist],
      ];
      emitPoly(cmds, star(0.68, 0.92, 0.19));
      emitPoly(cmds, star(0.46, 0.68, 0.1));
      return cmds;
    }

    case 'marble-saturn-vortex': {
      const rSphere = 0.56;
      emitCircle(cmds, 0, 0, rSphere, 48);
      const mask = circlePts(0, 0, rSphere - 0.04, 48);
      const warp = (p: Pt): Pt =>
        swirlWarp(
          p[0],
          p[1],
          [{ cx: 0.04, cy: -0.04, strength: 2.7, radius: 0.36 }],
          0.03,
          5.0,
          0.03,
          5.0
        );

      for (let i = 0; i < 6; i++) {
        const by = -0.44 + (i / 5) * 0.88;
        const poly = buildWarpedRibbon(
          42,
          -0.62,
          0.62,
          (t) => [t, by],
          (t) => 0.017 + 0.015 * (0.5 + 0.5 * Math.sin(t * 4.6 + i * 1.5)),
          warp,
          mask
        );
        emitPoly(cmds, poly);
      }
      emitBrokenSaturnRing(cmds, 0.93, 0.24, 0.02, 0.14, rSphere + 0.025);
      return cmds;
    }

    case 'marble-strip-horiz-flow': {
      const x0 = -0.92;
      const y0 = -0.25;
      const w = 1.84;
      const h = 0.5;
      const border = 0.032;
      emitRectFrame(cmds, x0, y0, w, h, border);
      const mask = rectPts(x0 + border + 0.002, y0 + border + 0.002, w - (border + 0.002) * 2, h - (border + 0.002) * 2);

      const warp = (p: Pt): Pt =>
        swirlWarp(
          p[0],
          p[1],
          [
            { cx: -0.36, cy: 0.03, strength: 1.15, radius: 0.26 },
            { cx: 0.42, cy: -0.02, strength: -1.1, radius: 0.26 },
          ],
          0.03,
          6.0,
          0.055,
          4.8
        );

      for (let i = 0; i < 6; i++) {
        const by = -0.18 + (i / 5) * 0.36;
        const poly = buildWarpedRibbon(
          54,
          -0.94,
          0.94,
          (t) => [t, by],
          (t) => 0.017 + 0.016 * (0.5 + 0.5 * Math.sin(t * 5.2 + i * 1.4)),
          warp,
          mask
        );
        emitPoly(cmds, poly);
      }
      return cmds;
    }

    case 'marble-tri-corner-top': {
      const outer: Pt[] = [
        [-0.78, -0.78],
        [0.78, -0.78],
        [-0.78, 0.78],
      ];
      const inner: Pt[] = [
        [-0.7, -0.7],
        [0.58, -0.7],
        [-0.7, 0.58],
      ];
      emitPoly(cmds, outer);
      emitPoly(cmds, inner);
      const mask: Pt[] = [
        [-0.695, -0.695],
        [0.57, -0.695],
        [-0.695, 0.57],
      ];
      for (let i = 0; i < 6; i++) {
        const r = 0.22 + i * 0.16;
        emitTaperedArcBand(cmds, -0.72, -0.72, r, 0.0, Math.PI * 0.52, 0.036, 0.025, 3.0, i * 0.9, mask, 24);
      }
      return cmds;
    }

    case 'marble-disc-spiral-galaxy': {
      emitRing(cmds, 0, 0, 0.9, 0.855, 56);
      const mask = circlePts(0, 0, 0.85, 56);
      const arms = 6;
      for (let arm = 0; arm < arms; arm++) {
        const baseAng = (arm / arms) * Math.PI * 2;
        const poly = buildWarpedRibbon(
          46,
          0.08,
          0.86,
          (r) => {
            const theta = baseAng + r * 7.4;
            return [Math.cos(theta) * r, Math.sin(theta) * r];
          },
          (r) => 0.012 + 0.026 * Math.sin(r * Math.PI * 0.95),
          (p) => p,
          mask
        );
        emitPoly(cmds, poly);
      }
      // Subtle broken outer swirl echoes
      for (let k = 0; k < 8; k++) {
        const r = 0.34 + k * 0.065;
        const a0 = k * 0.78;
        emitTaperedArcBand(cmds, 0, 0, r, a0, a0 + 1.15, 0.015, 0.01, 4.0, k, mask, 20);
      }
      return cmds;
    }

    case 'marble-tri-wedge-right': {
      const outer: Pt[] = [
        [0.84, -0.76],
        [0.84, 0.76],
        [-0.84, 0.76],
      ];
      const inner: Pt[] = [
        [0.76, -0.58],
        [0.76, 0.68],
        [-0.64, 0.68],
      ];
      emitPoly(cmds, outer);
      emitPoly(cmds, inner);
      const mask: Pt[] = [
        [0.755, -0.57],
        [0.755, 0.675],
        [-0.63, 0.675],
      ];

      const warp = (p: Pt): Pt =>
        swirlWarp(p[0], p[1], [{ cx: 0.28, cy: 0.25, strength: 1.1, radius: 0.55 }], 0.06, 4.5, 0.03, 3.2);

      for (let i = 0; i < 8; i++) {
        const bx = -0.5 + (i / 7) * 1.24;
        const poly = buildWarpedRibbon(
          36,
          -0.65,
          0.72,
          (t) => [bx - t * 0.16, t],
          (t) => 0.026 + 0.018 * (0.5 + 0.5 * Math.sin(t * 4.5 + i * 1.1)),
          warp,
          mask
        );
        emitPoly(cmds, poly);
      }
      return cmds;
    }

    case 'marble-strip-vert-arc': {
      const x0 = -0.25;
      const y0 = -0.9;
      const w = 0.5;
      const h = 1.8;
      const border = 0.034;
      emitRectFrame(cmds, x0, y0, w, h, border);
      const mask = rectPts(x0 + border + 0.002, y0 + border + 0.002, w - (border + 0.002) * 2, h - (border + 0.002) * 2);

      const cx = -0.34;
      const cy = 0.04;
      for (let i = 0; i < 9; i++) {
        const r = 0.18 + i * 0.125;
        emitTaperedArcBand(
          cmds,
          cx,
          cy,
          r,
          -Math.PI * 0.46,
          Math.PI * 0.46,
          0.028 + (i % 2) * 0.012,
          0.025,
          4.0,
          i * 0.8,
          mask,
          36
        );
      }
      return cmds;
    }
  }
}
