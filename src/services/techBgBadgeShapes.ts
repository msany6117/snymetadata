// Individual vector shape library (417 shapes across bursts, Bauhaus geo, pyramids, Swiss grid, tech marks, Y2K/Acid & Liquid Marble)
// Used both as individual editable canvas elements and as motif sources for pattern designs.

import {
  EXTRA_SHAPE_DEFS,
  type ExtraShapeId,
  buildExtraShapeCommands,
} from './techBgGeoPacks';
import {
  Y2K_SHAPE_DEFS,
  type Y2kShapeId,
  buildY2kShapeCommands,
} from './techBgY2kPack';
import {
  ACID_SHAPE_DEFS,
  type AcidShapeId,
  buildAcidShapeCommands,
} from './techBgAcidPack';
import {
  MARBLE_SHAPE_DEFS,
  type MarbleShapeId,
  buildMarbleShapeCommands,
} from './techBgMarblePack';
import {
  TECHWIRE_SHAPE_DEFS,
  type TechWireShapeId,
  buildTechWireShapeCommands,
} from './techBgTechShapesPack';

export type BadgeShapeId =
  | 'sunburst-28'
  | 'cloud-4lobe'
  | 'daisy-12'
  | 'comic-shatter-9'
  | 'soft-wave-8'
  | 'oval-daisy-12'
  | 'oval-spike-10'
  | 'sticker-star-14'
  | 'swirl-vortex-14'
  | 'pillow-peanut'
  | 'postage-seal-24'
  | 'fine-ray-48'
  | 'retro-ticket'
  | 'sawblade-16'
  | 'ripped-plaque'
  | 'needle-burst-22'
  | 'star-8point'
  | 'wild-sparkle-12'
  | 'rayburst-44'
  | 'cookie-seal-14'
  | 'soft-hex-6'
  | 'jagged-spike-12'
  | 'clover-8'
  | 'cumulus-cloud'
  | 'wave-oval-12'
  | 'long-ray-14'
  | 'soft-star-6'
  | 'spiky-oval-32'
  | 'pinched-pill'
  | 'rough-burst-16'
  | 'blossom-8'
  | 'pill-oval'
  | 'geo-star-13'
  | 'spiral-flare-13'
  | 'splash-blob'
  | 'micro-disc-56'
  // Bauhaus & Brutalist Geometric Shapes (34)
  | 'geo-solid-circle'
  | 'geo-donut-ring'
  | 'geo-pacman-wedge'
  | 'geo-pacman-dot'
  | 'geo-half-disc'
  | 'geo-twin-half-discs'
  | 'geo-double-crescent'
  | 'geo-crescent-bowtie'
  | 'geo-double-cup'
  | 'geo-hourglass-tri'
  | 'geo-bowtie-horiz'
  | 'geo-striped-hourglass'
  | 'geo-half-disc-stripes'
  | 'geo-circle-horiz-stripes'
  | 'geo-circle-stripes-tower'
  | 'geo-bars-arch-ring'
  | 'geo-striped-spire'
  | 'geo-solid-square'
  | 'geo-diamond'
  | 'geo-diamond-target'
  | 'geo-solid-hex'
  | 'geo-hex-nut'
  | 'geo-house-pentagon'
  | 'geo-down-pentagon'
  | 'geo-play-triangle'
  | 'geo-arrow-dot'
  | 'geo-chevron-block'
  | 'geo-ramp-dot'
  | 'geo-tri-ring-dot'
  | 'geo-wedge-ring'
  | 'geo-corner-portal'
  | 'geo-chamfer-block-dot'
  | 'geo-angled-pillar'
  | 'geo-chamfer-fin'
  | ExtraShapeId
  | Y2kShapeId
  | AcidShapeId
  | MarbleShapeId
  | TechWireShapeId;

export interface BadgeShapeDefinition {
  id: BadgeShapeId;
  label: string;
  group: 'sunburst' | 'seal' | 'cloud' | 'flare' | 'geometric' | 'sacred' | 'swiss' | 'techmark' | 'y2k' | 'acid' | 'marble' | 'techwire';
}

export const BADGE_SHAPES: readonly BadgeShapeDefinition[] = [
  // Row 1
  { id: 'sunburst-28', label: 'Sunburst 28', group: 'sunburst' },
  { id: 'cloud-4lobe', label: 'Wide Cloud', group: 'cloud' },
  { id: 'daisy-12', label: 'Daisy 12', group: 'seal' },
  { id: 'comic-shatter-9', label: 'Comic Shatter', group: 'flare' },
  { id: 'soft-wave-8', label: 'Wave Seal 8', group: 'seal' },
  { id: 'oval-daisy-12', label: 'Oval Daisy', group: 'cloud' },
  // Row 2
  { id: 'oval-spike-10', label: 'Oval Burst 10', group: 'sunburst' },
  { id: 'sticker-star-14', label: 'Sticker Star 14', group: 'sunburst' },
  { id: 'swirl-vortex-14', label: 'Swirl Sun 14', group: 'flare' },
  { id: 'pillow-peanut', label: 'Pillow Badge', group: 'cloud' },
  { id: 'postage-seal-24', label: 'Postage Seal 24', group: 'seal' },
  { id: 'fine-ray-48', label: 'Fine Ray 48', group: 'flare' },
  // Row 3
  { id: 'retro-ticket', label: 'Retro Ticket', group: 'cloud' },
  { id: 'sawblade-16', label: 'Sawblade 16', group: 'sunburst' },
  { id: 'ripped-plaque', label: 'Notched Plaque', group: 'seal' },
  { id: 'needle-burst-22', label: 'Needle Burst 22', group: 'flare' },
  { id: 'star-8point', label: '8-Point Star', group: 'sunburst' },
  { id: 'wild-sparkle-12', label: 'Wild Sparkle', group: 'flare' },
  // Row 4
  { id: 'rayburst-44', label: 'Rayburst 44', group: 'flare' },
  { id: 'cookie-seal-14', label: 'Cookie Seal 14', group: 'seal' },
  { id: 'soft-hex-6', label: 'Soft Hex', group: 'cloud' },
  { id: 'jagged-spike-12', label: 'Jagged Burst 12', group: 'flare' },
  { id: 'clover-8', label: 'Clover 8', group: 'seal' },
  { id: 'cumulus-cloud', label: 'Cumulus Cloud', group: 'cloud' },
  // Row 5
  { id: 'wave-oval-12', label: 'Wave Oval', group: 'cloud' },
  { id: 'long-ray-14', label: 'Long Ray 14', group: 'flare' },
  { id: 'soft-star-6', label: 'Soft Star 6', group: 'seal' },
  { id: 'spiky-oval-32', label: 'Spiky Oval 32', group: 'sunburst' },
  { id: 'pinched-pill', label: 'Cushion Pill', group: 'cloud' },
  { id: 'rough-burst-16', label: 'Rough Burst 16', group: 'sunburst' },
  // Row 6
  { id: 'blossom-8', label: 'Blossom 8', group: 'seal' },
  { id: 'pill-oval', label: 'Clean Oval', group: 'cloud' },
  { id: 'geo-star-13', label: 'Geo Star 13', group: 'sunburst' },
  { id: 'spiral-flare-13', label: 'Spiral Flare 13', group: 'flare' },
  { id: 'splash-blob', label: 'Splash Blob', group: 'cloud' },
  { id: 'micro-disc-56', label: 'Micro Disc 56', group: 'seal' },
  // Bauhaus & Brutalist Geometric Shapes (34)
  { id: 'geo-solid-circle', label: 'Solid Circle', group: 'geometric' },
  { id: 'geo-hourglass-tri', label: 'Vertical Hourglass', group: 'geometric' },
  { id: 'geo-ramp-dot', label: 'Ramp Wedge & Dot', group: 'geometric' },
  { id: 'geo-half-disc', label: 'Half Disc', group: 'geometric' },
  { id: 'geo-arrow-dot', label: 'Triangle & Dot', group: 'geometric' },
  { id: 'geo-chevron-block', label: 'Chevron Block', group: 'geometric' },
  { id: 'geo-donut-ring', label: 'Donut Ring', group: 'geometric' },
  { id: 'geo-striped-hourglass', label: 'Striped Hourglass', group: 'geometric' },
  { id: 'geo-house-pentagon', label: 'House Pentagon', group: 'geometric' },
  { id: 'geo-circle-stripes-tower', label: 'Circle & Stripes Tower', group: 'geometric' },
  { id: 'geo-diamond', label: 'Solid Diamond', group: 'geometric' },
  { id: 'geo-half-disc-stripes', label: 'Half Disc & Stripes', group: 'geometric' },
  { id: 'geo-hex-nut', label: 'Hex Ring Nut', group: 'geometric' },
  { id: 'geo-play-triangle', label: 'Play Triangle', group: 'geometric' },
  { id: 'geo-twin-half-discs', label: 'Twin Half Discs', group: 'geometric' },
  { id: 'geo-striped-spire', label: 'Striped Obelisk Spire', group: 'geometric' },
  { id: 'geo-crescent-bowtie', label: 'Crescent Bowtie & Dot', group: 'geometric' },
  { id: 'geo-solid-hex', label: 'Solid Hexagon', group: 'geometric' },
  { id: 'geo-bars-arch-ring', label: 'Bars & Arch Ring', group: 'geometric' },
  { id: 'geo-circle-horiz-stripes', label: 'Circle & Horiz Stripes', group: 'geometric' },
  { id: 'geo-down-pentagon', label: 'Down Pentagon', group: 'geometric' },
  { id: 'geo-pacman-wedge', label: 'Quarter-Cut Disc', group: 'geometric' },
  { id: 'geo-double-cup', label: 'Double Cup Hourglass', group: 'geometric' },
  { id: 'geo-bowtie-horiz', label: 'Horizontal Bowtie', group: 'geometric' },
  { id: 'geo-tri-ring-dot', label: 'Slanted Ring & Dot', group: 'geometric' },
  { id: 'geo-angled-pillar', label: 'Angled Blade Pillar', group: 'geometric' },
  { id: 'geo-wedge-ring', label: 'Pitched Wedge Ring', group: 'geometric' },
  { id: 'geo-chamfer-fin', label: 'Chamfered Fin', group: 'geometric' },
  { id: 'geo-corner-portal', label: 'Corner Portal Ring', group: 'geometric' },
  { id: 'geo-pacman-dot', label: 'Quarter-Cut & Dot', group: 'geometric' },
  { id: 'geo-solid-square', label: 'Solid Square', group: 'geometric' },
  { id: 'geo-double-crescent', label: 'Double C-Crescents', group: 'geometric' },
  { id: 'geo-chamfer-block-dot', label: 'Chamfer Block & Dot', group: 'geometric' },
  { id: 'geo-diamond-target', label: 'Framed Diamond Core', group: 'geometric' },
  ...EXTRA_SHAPE_DEFS,
  ...Y2K_SHAPE_DEFS,
  ...ACID_SHAPE_DEFS,
  ...MARBLE_SHAPE_DEFS,
  ...TECHWIRE_SHAPE_DEFS,
] as const;

export type UnitPathCmd =
  | { op: 'M'; x: number; y: number }
  | { op: 'L'; x: number; y: number }
  | { op: 'Q'; cx: number; cy: number; x: number; y: number }
  | { op: 'Z' };

const HASH_VAL = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

const sgnPow = (v: number, p: number): number =>
  (v >= 0 ? 1 : -1) * Math.pow(Math.abs(v), p);

function buildCircleUnionCommands(
  circles: Array<{ cx: number; cy: number; r: number }>,
  samples = 160,
  scaleX = 1,
  scaleY = 1
): UnitPathCmd[] {
  const cmds: UnitPathCmd[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const ux = Math.cos(t);
    const uy = Math.sin(t);
    let bestD = 0.05;
    for (let j = 0; j < circles.length; j++) {
      const c = circles[j];
      const dot = c.cx * ux + c.cy * uy;
      const cSq = c.cx * c.cx + c.cy * c.cy;
      const disc = c.r * c.r - cSq + dot * dot;
      if (disc > 0) {
        const d = dot + Math.sqrt(disc);
        if (d > bestD) bestD = d;
      }
    }
    const px = ux * bestD * scaleX;
    const py = uy * bestD * scaleY;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: px, y: py });
  }
  cmds.push({ op: 'Z' });
  return cmds;
}

function buildPolarCurveCommands(
  samples: number,
  radiusAt: (t: number) => number,
  scaleX = 1,
  scaleY = 1
): UnitPathCmd[] {
  const cmds: UnitPathCmd[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const r = radiusAt(t);
    cmds.push({
      op: i === 0 ? 'M' : 'L',
      x: Math.cos(t) * r * scaleX,
      y: Math.sin(t) * r * scaleY,
    });
  }
  cmds.push({ op: 'Z' });
  return cmds;
}

function buildStarCommands(
  points: number,
  innerFn: (i: number) => number,
  outerFn: (i: number) => number,
  scaleX = 1,
  scaleY = 1,
  tipPhaseOffset = 0
): UnitPathCmd[] {
  const cmds: UnitPathCmd[] = [];
  const step = (Math.PI * 2) / points;
  for (let i = 0; i < points; i++) {
    const aValley = i * step;
    const aTip = aValley + step * (0.5 + tipPhaseOffset);
    const ri = innerFn(i);
    const ro = outerFn(i);
    const vx = Math.cos(aValley) * ri * scaleX;
    const vy = Math.sin(aValley) * ri * scaleY;
    const tx = Math.cos(aTip) * ro * scaleX;
    const ty = Math.sin(aTip) * ro * scaleY;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: vx, y: vy });
    cmds.push({ op: 'L', x: tx, y: ty });
  }
  cmds.push({ op: 'Z' });
  return cmds;
}

function buildSpiralBladeCommands(
  blades: number,
  innerR: number,
  outerR: number,
  sweepRad: number
): UnitPathCmd[] {
  const cmds: UnitPathCmd[] = [];
  const step = (Math.PI * 2) / blades;
  for (let i = 0; i < blades; i++) {
    const a0 = i * step;
    const aTip = a0 + step * 0.5 + sweepRad;
    const a1 = (i + 1) * step;
    const x0 = Math.cos(a0) * innerR;
    const y0 = Math.sin(a0) * innerR;
    const xt = Math.cos(aTip) * outerR;
    const yt = Math.sin(aTip) * outerR;
    const x1 = Math.cos(a1) * innerR;
    const y1 = Math.sin(a1) * innerR;

    const midR = innerR + (outerR - innerR) * 0.52;
    const c1a = a0 + sweepRad * 0.28;
    const c2a = a1 + sweepRad * 0.62;

    if (i === 0) cmds.push({ op: 'M', x: x0, y: y0 });
    cmds.push({
      op: 'Q',
      cx: Math.cos(c1a) * midR,
      cy: Math.sin(c1a) * midR,
      x: xt,
      y: yt,
    });
    cmds.push({
      op: 'Q',
      cx: Math.cos(c2a) * (midR * 0.94),
      cy: Math.sin(c2a) * (midR * 0.94),
      x: x1,
      y: y1,
    });
  }
  cmds.push({ op: 'Z' });
  return cmds;
}

function appendPoly(cmds: UnitPathCmd[], pts: ReadonlyArray<readonly [number, number]>) {
  for (let i = 0; i < pts.length; i++) {
    cmds.push({ op: i === 0 ? 'M' : 'L', x: pts[i][0], y: pts[i][1] });
  }
  cmds.push({ op: 'Z' });
}

function appendRect(cmds: UnitPathCmd[], x: number, y: number, w: number, h: number) {
  appendPoly(cmds, [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
}

function appendCircle(cmds: UnitPathCmd[], cx: number, cy: number, r: number, steps = 48) {
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    cmds.push({
      op: i === 0 ? 'M' : 'L',
      x: cx + Math.cos(t) * r,
      y: cy + Math.sin(t) * r,
    });
  }
  cmds.push({ op: 'Z' });
}

function appendArcShape(
  cmds: UnitPathCmd[],
  cx: number,
  cy: number,
  r: number,
  aStart: number,
  aEnd: number,
  includeCenter: boolean,
  steps = 36
) {
  if (includeCenter) {
    cmds.push({ op: 'M', x: cx, y: cy });
  }
  for (let i = 0; i <= steps; i++) {
    const t = aStart + ((aEnd - aStart) * i) / steps;
    const px = cx + Math.cos(t) * r;
    const py = cy + Math.sin(t) * r;
    cmds.push({ op: !includeCenter && i === 0 ? 'M' : 'L', x: px, y: py });
  }
  cmds.push({ op: 'Z' });
}

function appendHalfCapsuleRight(
  cmds: UnitPathCmd[],
  leftX: number,
  cy: number,
  rectSpan: number,
  r: number,
  steps = 32
) {
  const arcCx = leftX + rectSpan;
  cmds.push({ op: 'M', x: leftX, y: cy - r });
  cmds.push({ op: 'L', x: arcCx, y: cy - r });
  for (let i = 1; i <= steps; i++) {
    const t = -Math.PI / 2 + (Math.PI * i) / steps;
    cmds.push({ op: 'L', x: arcCx + Math.cos(t) * r, y: cy + Math.sin(t) * r });
  }
  cmds.push({ op: 'L', x: leftX, y: cy + r });
  cmds.push({ op: 'Z' });
}

function buildCombHourglass(): UnitPathCmd[] {
  const cmds: UnitPathCmd[] = [];
  const barCount = 8;
  const xMin = -0.82;
  const xMax = 0.82;
  const totalW = xMax - xMin;
  const pitch = totalW / (barCount * 2 - 1);

  // Top comb teeth (left -> right)
  cmds.push({ op: 'M', x: xMin, y: -0.96 });
  for (let i = 0; i < barCount; i++) {
    const xL = xMin + i * 2 * pitch;
    const xR = xL + pitch;
    cmds.push({ op: 'L', x: xR, y: -0.96 });
    if (i < barCount - 1) {
      const nextXL = xR + pitch;
      const midNorm = ((xR + nextXL) * 0.5) / 0.82;
      const slotDepth = -0.58 + 0.14 * (1 - midNorm * midNorm);
      cmds.push({ op: 'L', x: xR, y: slotDepth });
      cmds.push({ op: 'L', x: nextXL, y: slotDepth });
      cmds.push({ op: 'L', x: nextXL, y: -0.96 });
    }
  }

  // Right waist curve (upper bowl -> narrow waist -> lower dome)
  cmds.push({ op: 'L', x: xMax, y: -0.44 });
  cmds.push({ op: 'Q', cx: 0.78, cy: -0.14, x: 0.15, y: -0.04 });
  cmds.push({ op: 'Q', cx: 0.78, cy: 0.08, x: xMax, y: 0.36 });
  cmds.push({ op: 'L', x: xMax, y: 0.96 });

  // Bottom comb teeth (right -> left)
  for (let i = barCount - 1; i >= 0; i--) {
    const xL = xMin + i * 2 * pitch;
    const xR = xL + pitch;
    cmds.push({ op: 'L', x: xL, y: 0.96 });
    if (i > 0) {
      const prevXR = xL - pitch;
      const midNorm = ((xL + prevXR) * 0.5) / 0.82;
      const slotTop = 0.44 - 0.12 * (1 - midNorm * midNorm);
      cmds.push({ op: 'L', x: xL, y: slotTop });
      cmds.push({ op: 'L', x: prevXR, y: slotTop });
      cmds.push({ op: 'L', x: prevXR, y: 0.96 });
    }
  }

  // Left waist curve (lower dome -> narrow waist -> upper bowl)
  cmds.push({ op: 'L', x: xMin, y: 0.36 });
  cmds.push({ op: 'Q', cx: -0.78, cy: 0.08, x: -0.15, y: -0.04 });
  cmds.push({ op: 'Q', cx: -0.78, cy: -0.14, x: xMin, y: -0.44 });
  cmds.push({ op: 'Z' });
  return cmds;
}

function buildShapeCommands(id: BadgeShapeId): UnitPathCmd[] {
  switch (id) {
    case 'sunburst-28':
      return buildStarCommands(28, () => 0.67, () => 1.0);

    case 'cloud-4lobe':
      return buildCircleUnionCommands([
        { cx: 0, cy: 0, r: 0.68 },
        { cx: -0.5, cy: 0.02, r: 0.48 },
        { cx: 0.5, cy: 0.02, r: 0.48 },
      ]);

    case 'daisy-12': {
      const lobes: Array<{ cx: number; cy: number; r: number }> = [{ cx: 0, cy: 0, r: 0.72 }];
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        lobes.push({ cx: Math.cos(a) * 0.64, cy: Math.sin(a) * 0.64, r: 0.33 });
      }
      return buildCircleUnionCommands(lobes, 168);
    }

    case 'comic-shatter-9': {
      const pts: Array<[number, number, number]> = [
        [-1.38, 1.08, 0.36],
        [-0.78, 0.78, 0.4],
        [-0.18, 0.96, 0.38],
        [0.42, 0.88, 0.36],
        [1.12, 1.05, 0.42],
        [1.72, 0.95, 0.34],
        [2.38, 0.84, 0.38],
        [3.12, 0.94, 0.42],
        [4.05, 0.82, 0.35],
      ];
      const cmds: UnitPathCmd[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [aTip, rOut, rIn] = pts[i];
        const nextA = i < pts.length - 1 ? pts[i + 1][0] : pts[0][0] + Math.PI * 2;
        const aMid = (aTip + nextA) * 0.5;
        cmds.push({ op: i === 0 ? 'M' : 'L', x: Math.cos(aTip) * rOut, y: Math.sin(aTip) * rOut });
        cmds.push({ op: 'L', x: Math.cos(aMid) * rIn, y: Math.sin(aMid) * rIn });
      }
      cmds.push({ op: 'Z' });
      return cmds;
    }

    case 'soft-wave-8':
      return buildPolarCurveCommands(128, (t) => 0.86 + 0.12 * Math.cos(8 * t));

    case 'oval-daisy-12': {
      const lobes: Array<{ cx: number; cy: number; r: number }> = [{ cx: 0, cy: 0, r: 0.72 }];
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        lobes.push({ cx: Math.cos(a) * 0.65, cy: Math.sin(a) * 0.65, r: 0.31 });
      }
      return buildCircleUnionCommands(lobes, 168, 1.16, 0.66);
    }

    case 'oval-spike-10':
      return buildStarCommands(10, () => 0.66, () => 1.02, 1.15, 0.66);

    case 'sticker-star-14':
      return buildStarCommands(14, () => 0.72, () => 1.0);

    case 'swirl-vortex-14':
      return buildSpiralBladeCommands(14, 0.64, 1.0, 0.36);

    case 'pillow-peanut': {
      const cmds: UnitPathCmd[] = [];
      const n = 128;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const x = sgnPow(Math.cos(t), 0.56) * 1.04;
        const y = sgnPow(Math.sin(t), 0.56) * (0.48 + 0.24 * (1 - Math.exp(-4.2 * Math.cos(t) * Math.cos(t))));
        cmds.push({ op: i === 0 ? 'M' : 'L', x, y });
      }
      cmds.push({ op: 'Z' });
      return cmds;
    }

    case 'postage-seal-24': {
      const lobes: Array<{ cx: number; cy: number; r: number }> = [{ cx: 0, cy: 0, r: 0.86 }];
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        lobes.push({ cx: Math.cos(a) * 0.85, cy: Math.sin(a) * 0.85, r: 0.145 });
      }
      return buildCircleUnionCommands(lobes, 192);
    }

    case 'fine-ray-48':
      return buildStarCommands(48, () => 0.57, () => 1.04);

    case 'retro-ticket': {
      const cmds: UnitPathCmd[] = [];
      const n = 128;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const s2 = Math.sin(2 * t);
        const ear = s2 * s2;
        const x = sgnPow(Math.cos(t), 0.45) * (0.86 + 0.18 * ear);
        const y = sgnPow(Math.sin(t), 0.45) * (0.58 + 0.18 * ear);
        cmds.push({ op: i === 0 ? 'M' : 'L', x, y });
      }
      cmds.push({ op: 'Z' });
      return cmds;
    }

    case 'sawblade-16':
      return buildStarCommands(16, () => 0.72, () => 1.0, 1, 1, 0.34);

    case 'ripped-plaque': {
      const cmds: UnitPathCmd[] = [];
      const n = 144;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const jitter =
          0.04 * Math.sin(14 * t) + 0.025 * Math.cos(22 * t + 0.9) + 0.03 * Math.sin(6 * t);
        const x = sgnPow(Math.cos(t), 0.38) * (0.94 + jitter);
        const y = sgnPow(Math.sin(t), 0.38) * (0.68 + jitter * 0.9);
        cmds.push({ op: i === 0 ? 'M' : 'L', x, y });
      }
      cmds.push({ op: 'Z' });
      return cmds;
    }

    case 'needle-burst-22':
      return buildStarCommands(
        22,
        (i) => 0.42 + HASH_VAL(i * 3 + 11) * 0.11,
        (i) => 0.72 + HASH_VAL(i * 5 + 17) * 0.36
      );

    case 'star-8point':
      return buildStarCommands(8, () => 0.65, () => 1.0);

    case 'wild-sparkle-12':
      return buildStarCommands(
        12,
        (i) => 0.38 + HASH_VAL(i * 7 + 3) * 0.12,
        (i) => 0.74 + HASH_VAL(i * 11 + 19) * 0.36,
        1,
        1,
        0.04
      );

    case 'rayburst-44':
      return buildStarCommands(
        44,
        (i) => 0.52 + HASH_VAL(i * 2 + 5) * 0.06,
        (i) => 0.8 + HASH_VAL(i * 9 + 29) * 0.26
      );

    case 'cookie-seal-14':
      return buildPolarCurveCommands(140, (t) => 0.86 + 0.12 * Math.cos(14 * t));

    case 'soft-hex-6':
      return buildPolarCurveCommands(120, (t) => 0.88 + 0.1 * Math.cos(6 * t));

    case 'jagged-spike-12':
      return buildStarCommands(
        12,
        (i) => 0.55 + HASH_VAL(i * 5 + 41) * 0.11,
        (i) => 0.78 + HASH_VAL(i * 13 + 7) * 0.28
      );

    case 'clover-8': {
      const lobes: Array<{ cx: number; cy: number; r: number }> = [{ cx: 0, cy: 0, r: 0.76 }];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
        lobes.push({ cx: Math.cos(a) * 0.62, cy: Math.sin(a) * 0.62, r: 0.34 });
      }
      return buildCircleUnionCommands(lobes, 128);
    }

    case 'cumulus-cloud':
      return buildCircleUnionCommands([
        { cx: 0.02, cy: 0.08, r: 0.56 },
        { cx: -0.46, cy: 0.22, r: 0.37 },
        { cx: -0.26, cy: -0.2, r: 0.39 },
        { cx: 0.18, cy: -0.22, r: 0.44 },
        { cx: 0.52, cy: 0.04, r: 0.4 },
        { cx: 0.34, cy: 0.28, r: 0.35 },
      ]);

    case 'wave-oval-12':
      return buildPolarCurveCommands(144, (t) => 0.88 + 0.095 * Math.cos(12 * t), 1.14, 0.68);

    case 'long-ray-14':
      return buildStarCommands(
        14,
        (i) => 0.36 + HASH_VAL(i * 3 + 51) * 0.09,
        (i) => 0.82 + HASH_VAL(i * 7 + 63) * 0.26
      );

    case 'soft-star-6':
      return buildPolarCurveCommands(120, (t) => 0.78 + 0.2 * Math.cos(6 * t));

    case 'spiky-oval-32':
      return buildStarCommands(32, () => 0.77, () => 1.02, 1.14, 0.69);

    case 'pinched-pill': {
      const cmds: UnitPathCmd[] = [];
      const n = 120;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const s2 = Math.sin(2 * t);
        const x = sgnPow(Math.cos(t), 0.44) * 1.0;
        const y = sgnPow(Math.sin(t), 0.44) * (0.64 + 0.08 * s2 * s2);
        cmds.push({ op: i === 0 ? 'M' : 'L', x, y });
      }
      cmds.push({ op: 'Z' });
      return cmds;
    }

    case 'rough-burst-16':
      return buildStarCommands(
        16,
        (i) => 0.61 + HASH_VAL(i * 11 + 71) * 0.1,
        (i) => 0.82 + HASH_VAL(i * 17 + 83) * 0.22
      );

    case 'blossom-8': {
      const lobes: Array<{ cx: number; cy: number; r: number }> = [{ cx: 0, cy: 0, r: 0.72 }];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        lobes.push({ cx: Math.cos(a) * 0.56, cy: Math.sin(a) * 0.56, r: 0.42 });
      }
      return buildCircleUnionCommands(lobes, 144);
    }

    case 'pill-oval':
      return buildPolarCurveCommands(96, () => 1.0, 1.06, 0.66);

    case 'geo-star-13':
      return buildStarCommands(13, () => 0.65, () => 1.0);

    case 'spiral-flare-13':
      return buildSpiralBladeCommands(13, 0.39, 1.08, 0.56);

    case 'splash-blob': {
      const lobes: Array<{ cx: number; cy: number; r: number }> = [{ cx: 0, cy: 0, r: 0.66 }];
      for (let i = 0; i < 11; i++) {
        const a = (i * Math.PI * 2) / 11 + (HASH_VAL(i + 9) - 0.5) * 0.24;
        const dist = 0.52 + HASH_VAL(i * 3 + 21) * 0.24;
        const r = 0.21 + HASH_VAL(i * 7 + 33) * 0.16;
        lobes.push({ cx: Math.cos(a) * dist, cy: Math.sin(a) * dist, r });
      }
      return buildCircleUnionCommands(lobes, 160);
    }

    case 'micro-disc-56':
      return buildStarCommands(56, () => 0.9, () => 1.0);

    // Bauhaus & Brutalist Geometric Shapes (34)
    case 'geo-solid-circle': {
      const cmds: UnitPathCmd[] = [];
      appendCircle(cmds, 0, 0, 0.92, 64);
      return cmds;
    }

    case 'geo-hourglass-tri': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.86, -0.88],
        [0.86, -0.88],
        [0, 0],
      ]);
      appendPoly(cmds, [
        [0, 0],
        [0.86, 0.88],
        [-0.86, 0.88],
      ]);
      return cmds;
    }

    case 'geo-ramp-dot': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [0.06, -0.88],
        [0.9, -0.88],
        [0.9, 0.88],
        [-0.88, 0.88],
      ]);
      appendCircle(cmds, -0.58, -0.22, 0.24, 32);
      return cmds;
    }

    case 'geo-half-disc': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, -0.45, 0, 0.9, -Math.PI / 2, Math.PI / 2, false, 44);
      return cmds;
    }

    case 'geo-arrow-dot': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.86, -0.82],
        [0.48, 0.06],
        [-0.86, 0.88],
      ]);
      appendCircle(cmds, 0.44, -0.62, 0.23, 32);
      return cmds;
    }

    case 'geo-chevron-block': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.64, 0.04],
        [0.02, -0.88],
        [0.64, -0.88],
        [0.64, 0.88],
        [-0.08, 0.88],
      ]);
      return cmds;
    }

    case 'geo-donut-ring': {
      const cmds: UnitPathCmd[] = [];
      appendCircle(cmds, 0, 0, 0.9, 64);
      appendCircle(cmds, 0, 0, 0.44, 48);
      return cmds;
    }

    case 'geo-striped-hourglass':
      return buildCombHourglass();

    case 'geo-house-pentagon': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [0, -0.9],
        [0.86, -0.14],
        [0.86, 0.88],
        [-0.86, 0.88],
        [-0.86, -0.14],
      ]);
      return cmds;
    }

    case 'geo-circle-stripes-tower': {
      const cmds: UnitPathCmd[] = [];
      appendRect(cmds, -0.68, -0.94, 1.36, 0.96);
      appendCircle(cmds, 0, -0.46, 0.37, 44);
      const count = 7;
      const pitch = 1.36 / (count * 2 - 1);
      for (let i = 0; i < count; i++) {
        appendRect(cmds, -0.68 + i * 2 * pitch, 0.08, pitch, 0.86);
      }
      return cmds;
    }

    case 'geo-diamond': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [0, -0.92],
        [0.92, 0],
        [0, 0.92],
        [-0.92, 0],
      ]);
      return cmds;
    }

    case 'geo-half-disc-stripes': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, -0.02, 0, 0.9, Math.PI / 2, Math.PI * 1.5, false, 44);
      const count = 8;
      const yMin = -0.88;
      const pitch = 1.76 / (count * 2 - 1);
      for (let i = 0; i < count; i++) {
        appendRect(cmds, 0.04, yMin + i * 2 * pitch, 0.88, pitch);
      }
      return cmds;
    }

    case 'geo-hex-nut': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.48, -0.88],
        [0.48, -0.88],
        [0.94, 0],
        [0.48, 0.88],
        [-0.48, 0.88],
        [-0.94, 0],
      ]);
      appendCircle(cmds, 0, 0, 0.46, 48);
      return cmds;
    }

    case 'geo-play-triangle': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.82, -0.9],
        [0.9, 0],
        [-0.82, 0.9],
      ]);
      return cmds;
    }

    case 'geo-twin-half-discs': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, -0.88, 0, 0.84, -Math.PI / 2, Math.PI / 2, false, 40);
      appendArcShape(cmds, 0.04, 0, 0.84, -Math.PI / 2, Math.PI / 2, false, 40);
      return cmds;
    }

    case 'geo-striped-spire': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.08, -0.96],
        [0.54, -0.04],
        [-0.7, -0.04],
      ]);
      const count = 6;
      const pitch = 1.24 / (count * 2 - 1);
      for (let i = 0; i < count; i++) {
        appendRect(cmds, -0.7 + i * 2 * pitch, 0.02, pitch, 0.94);
      }
      appendCircle(cmds, 0.68, -0.66, 0.18, 28);
      return cmds;
    }

    case 'geo-crescent-bowtie': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, -0.88, -0.1, 0.82, -Math.PI / 2, Math.PI / 2, false, 40);
      appendArcShape(cmds, 0.88, -0.1, 0.82, Math.PI / 2, Math.PI * 1.5, false, 40);
      appendCircle(cmds, 0, 0.78, 0.19, 32);
      return cmds;
    }

    case 'geo-solid-hex': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.48, -0.88],
        [0.48, -0.88],
        [0.94, 0],
        [0.48, 0.88],
        [-0.48, 0.88],
        [-0.94, 0],
      ]);
      return cmds;
    }

    case 'geo-bars-arch-ring': {
      const cmds: UnitPathCmd[] = [];
      for (let i = 0; i < 3; i++) {
        appendRect(cmds, -0.94 + i * 0.2, -0.74, 0.12, 1.48);
      }
      appendHalfCapsuleRight(cmds, -0.32, 0, 0.52, 0.74, 36);
      appendCircle(cmds, 0.28, 0, 0.34, 40);
      return cmds;
    }

    case 'geo-circle-horiz-stripes': {
      const cmds: UnitPathCmd[] = [];
      appendRect(cmds, -0.94, -0.76, 0.92, 1.52);
      appendCircle(cmds, -0.48, 0, 0.4, 44);
      const count = 6;
      const pitch = 1.52 / (count * 2 - 1);
      for (let i = 0; i < count; i++) {
        appendRect(cmds, 0.04, -0.76 + i * 2 * pitch, 0.9, pitch);
      }
      return cmds;
    }

    case 'geo-down-pentagon': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.86, -0.88],
        [0.86, -0.88],
        [0.86, 0.14],
        [0, 0.9],
        [-0.86, 0.14],
      ]);
      return cmds;
    }

    case 'geo-pacman-wedge': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, 0, 0, 0.9, Math.PI / 2, Math.PI * 2, true, 48);
      return cmds;
    }

    case 'geo-double-cup': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, 0, -0.88, 0.84, 0, Math.PI, false, 40);
      appendArcShape(cmds, 0, 0.88, 0.84, Math.PI, Math.PI * 2, false, 40);
      return cmds;
    }

    case 'geo-bowtie-horiz': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.88, -0.86],
        [0, 0],
        [-0.88, 0.86],
      ]);
      appendPoly(cmds, [
        [0.88, -0.86],
        [0.88, 0.86],
        [0, 0],
      ]);
      return cmds;
    }

    case 'geo-tri-ring-dot': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.56, -0.9],
        [0.86, 0.88],
        [-0.86, 0.88],
      ]);
      appendCircle(cmds, -0.18, 0.24, 0.29, 40);
      appendCircle(cmds, 0.56, -0.58, 0.2, 32);
      return cmds;
    }

    case 'geo-angled-pillar': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.14, -0.92],
        [0.58, -0.92],
        [0.58, 0.92],
        [-0.58, 0.92],
      ]);
      return cmds;
    }

    case 'geo-wedge-ring': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [0.78, -0.88],
        [0.78, 0.88],
        [-0.88, 0.88],
        [-0.88, 0.24],
      ]);
      appendCircle(cmds, 0.14, 0.34, 0.28, 36);
      return cmds;
    }

    case 'geo-chamfer-fin': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.54, -0.92],
        [0.48, -0.06],
        [0.48, 0.92],
        [-0.54, 0.92],
      ]);
      return cmds;
    }

    case 'geo-corner-portal': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [0.82, -0.92],
        [0.82, 0.92],
        [-0.82, 0.92],
        [-0.82, 0.14],
      ]);
      appendCircle(cmds, 0.08, 0.36, 0.34, 40);
      return cmds;
    }

    case 'geo-pacman-dot': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, 0, 0, 0.9, 0, Math.PI * 1.5, true, 48);
      appendCircle(cmds, 0.44, -0.44, 0.24, 32);
      return cmds;
    }

    case 'geo-solid-square': {
      const cmds: UnitPathCmd[] = [];
      appendRect(cmds, -0.86, -0.86, 1.72, 1.72);
      return cmds;
    }

    case 'geo-double-crescent': {
      const cmds: UnitPathCmd[] = [];
      appendArcShape(cmds, -0.04, 0, 0.84, Math.PI / 2, Math.PI * 1.5, false, 40);
      appendArcShape(cmds, 0.88, 0, 0.84, Math.PI / 2, Math.PI * 1.5, false, 40);
      return cmds;
    }

    case 'geo-chamfer-block-dot': {
      const cmds: UnitPathCmd[] = [];
      appendPoly(cmds, [
        [-0.9, -0.58],
        [-0.12, -0.58],
        [0.9, 0.16],
        [0.9, 0.86],
        [-0.9, 0.86],
      ]);
      appendCircle(cmds, 0.58, -0.44, 0.2, 32);
      return cmds;
    }

    case 'geo-diamond-target': {
      const cmds: UnitPathCmd[] = [];
      appendRect(cmds, -0.88, -0.88, 1.76, 1.76);
      appendPoly(cmds, [
        [0, -0.72],
        [0.72, 0],
        [0, 0.72],
        [-0.72, 0],
      ]);
      appendPoly(cmds, [
        [0, -0.38],
        [0.38, 0],
        [0, 0.38],
        [-0.38, 0],
      ]);
      return cmds;
    }

    default:
      if (id.startsWith('techwire-')) {
        return buildTechWireShapeCommands(id as TechWireShapeId);
      }
      if (id.startsWith('marble-')) {
        return buildMarbleShapeCommands(id as MarbleShapeId);
      }
      if (id.startsWith('acid-')) {
        return buildAcidShapeCommands(id as AcidShapeId);
      }
      return id.startsWith('y2k-')
        ? buildY2kShapeCommands(id as Y2kShapeId)
        : buildExtraShapeCommands(id as ExtraShapeId);
  }
}

const COMMAND_CACHE = new Map<BadgeShapeId, UnitPathCmd[]>();
const SVG_PATH_CACHE = new Map<BadgeShapeId, string>();

export function resolveBadgeShapeByIdOrIndex(idOrIndex: BadgeShapeId | number | string): BadgeShapeDefinition {
  if (typeof idOrIndex === 'number') {
    const idx = ((Math.floor(idOrIndex) % BADGE_SHAPES.length) + BADGE_SHAPES.length) % BADGE_SHAPES.length;
    return BADGE_SHAPES[idx];
  }
  const found = BADGE_SHAPES.find((s) => s.id === idOrIndex);
  return found || BADGE_SHAPES[0];
}

export function getBadgeShapeCommands(idOrIndex: BadgeShapeId | number | string): UnitPathCmd[] {
  const def = resolveBadgeShapeByIdOrIndex(idOrIndex);
  let cached = COMMAND_CACHE.get(def.id);
  if (!cached) {
    cached = buildShapeCommands(def.id);
    COMMAND_CACHE.set(def.id, cached);
  }
  return cached;
}

export function traceBadgeShapePath(
  ctx: CanvasRenderingContext2D,
  idOrIndex: BadgeShapeId | number | string,
  radius: number,
  aspectX = 1,
  aspectY = 1
) {
  const cmds = getBadgeShapeCommands(idOrIndex);
  const rx = radius * aspectX;
  const ry = radius * aspectY;
  ctx.beginPath();
  for (let i = 0; i < cmds.length; i++) {
    const cmd = cmds[i];
    if (cmd.op === 'M') {
      ctx.moveTo(cmd.x * rx, cmd.y * ry);
    } else if (cmd.op === 'L') {
      ctx.lineTo(cmd.x * rx, cmd.y * ry);
    } else if (cmd.op === 'Q') {
      ctx.quadraticCurveTo(cmd.cx * rx, cmd.cy * ry, cmd.x * rx, cmd.y * ry);
    } else {
      ctx.closePath();
    }
  }
}

export function getBadgeShapeSvgPath(idOrIndex: BadgeShapeId | number | string): string {
  const def = resolveBadgeShapeByIdOrIndex(idOrIndex);
  let cached = SVG_PATH_CACHE.get(def.id);
  if (cached) return cached;

  const cmds = getBadgeShapeCommands(def.id);
  const R = 41;
  const parts: string[] = [];
  for (let i = 0; i < cmds.length; i++) {
    const cmd = cmds[i];
    if (cmd.op === 'M') {
      parts.push(`M${(cmd.x * R).toFixed(2)} ${(cmd.y * R).toFixed(2)}`);
    } else if (cmd.op === 'L') {
      parts.push(`L${(cmd.x * R).toFixed(2)} ${(cmd.y * R).toFixed(2)}`);
    } else if (cmd.op === 'Q') {
      parts.push(
        `Q${(cmd.cx * R).toFixed(2)} ${(cmd.cy * R).toFixed(2)} ${(cmd.x * R).toFixed(2)} ${(cmd.y * R).toFixed(2)}`
      );
    } else {
      parts.push('Z');
    }
  }
  cached = parts.join(' ');
  SVG_PATH_CACHE.set(def.id, cached);
  return cached;
}
