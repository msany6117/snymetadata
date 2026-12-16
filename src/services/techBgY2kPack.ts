// 120 Universal Geometric, Wireframe, Op-Art & Brutalist Vector Shapes (Shape 01 - Shape 120)
// Emits closed even-odd fillable subpaths normalized within [-0.95, 0.95].

import type { GeoUnitCmd } from './techBgGeoPacks';

export type Y2kShapeId =
  | 'y2k-01' | 'y2k-02' | 'y2k-03' | 'y2k-04' | 'y2k-05' | 'y2k-06'
  | 'y2k-07' | 'y2k-08' | 'y2k-09' | 'y2k-10' | 'y2k-11' | 'y2k-12'
  | 'y2k-13' | 'y2k-14' | 'y2k-15' | 'y2k-16' | 'y2k-17' | 'y2k-18'
  | 'y2k-19' | 'y2k-20' | 'y2k-21' | 'y2k-22' | 'y2k-23' | 'y2k-24'
  | 'y2k-25' | 'y2k-26' | 'y2k-27' | 'y2k-28' | 'y2k-29' | 'y2k-30'
  | 'y2k-31' | 'y2k-32' | 'y2k-33' | 'y2k-34' | 'y2k-35' | 'y2k-36'
  | 'y2k-37' | 'y2k-38' | 'y2k-39' | 'y2k-40' | 'y2k-41' | 'y2k-42'
  | 'y2k-43' | 'y2k-44' | 'y2k-45' | 'y2k-46' | 'y2k-47' | 'y2k-48'
  | 'y2k-49' | 'y2k-50' | 'y2k-51' | 'y2k-52' | 'y2k-53' | 'y2k-54'
  | 'y2k-55' | 'y2k-56' | 'y2k-57' | 'y2k-58' | 'y2k-59' | 'y2k-60'
  | 'y2k-61' | 'y2k-62' | 'y2k-63' | 'y2k-64' | 'y2k-65' | 'y2k-66'
  | 'y2k-67' | 'y2k-68' | 'y2k-69' | 'y2k-70' | 'y2k-71' | 'y2k-72'
  | 'y2k-73' | 'y2k-74' | 'y2k-75' | 'y2k-76' | 'y2k-77' | 'y2k-78'
  | 'y2k-79' | 'y2k-80' | 'y2k-81' | 'y2k-82' | 'y2k-83' | 'y2k-84'
  | 'y2k-85' | 'y2k-86' | 'y2k-87' | 'y2k-88' | 'y2k-89' | 'y2k-90'
  | 'y2k-91' | 'y2k-92' | 'y2k-93' | 'y2k-94' | 'y2k-95' | 'y2k-96'
  | 'y2k-97' | 'y2k-98' | 'y2k-99' | 'y2k-100' | 'y2k-101' | 'y2k-102'
  | 'y2k-103' | 'y2k-104' | 'y2k-105' | 'y2k-106' | 'y2k-107' | 'y2k-108'
  | 'y2k-109' | 'y2k-110' | 'y2k-111' | 'y2k-112' | 'y2k-113' | 'y2k-114'
  | 'y2k-115' | 'y2k-116' | 'y2k-117' | 'y2k-118' | 'y2k-119' | 'y2k-120';

export interface Y2kShapeDef {
  id: Y2kShapeId;
  label: string;
  group: 'y2k';
}

const LABELS: readonly string[] = [
  'Wire Grid Cube (01)', 'Acid Spike Flare (02)', 'Striped Cluster Orbs (03)', 'Comet Dash Arc (04)',
  'Razor Tri-Vortex (05)', 'Ruled Wire Torus (06)', 'Bold Hatch Disc (07)', 'Stepped Checker Cube (08)',
  'Tilted 3D Ribbon Ring (09)', 'Bulge Op-Art Checker (10)', 'Extruded Pipe Array (11)', 'Pixel Smiley Disc (12)',
  'Orbital Slash Star (13)', '3-Lobe Bio Loop (14)', 'Striped Iso Cube (15)', 'Bio Pod Ring (16)',
  'Halftone Tri Matrix (17)', 'Swirl Pinwheel Disc (18)', 'Jagged Splash Outline (19)', 'Node Circuit Ring (20)',
  'Needle Shatter Star (21)', 'Aperture Iris Globe (22)', 'Geodesic Pyramid (23)', 'Contour Squircle Ring (24)',
  'Coiled Disc Spine (25)', 'Split Bar Pyramid (26)', 'Origami 7-Star (27)', 'Skewed Blade Burst (28)',
  '4-Band Slashed Globe (29)', 'Hooked Pinwheel (30)', 'EKG Pulse Trace (31)', 'Interlocked Orbit Rings (32)',
  'Soundwave Pill Cluster (33)', 'Archimedes Spiral (34)', '3D Chamfer Frame (35)', 'Teardrop Cone Pin (36)',
  'Ellipse Tunnel (37)', '9-Point Core Star (38)', 'Meridian Torus Globe (39)', 'Atomic 8-Node Spokes (40)',
  'Curved 5-Leg Starfish (41)', 'Triple Hatched Orbs (42)', 'Hex Dot Matrix (43)', 'Interlocked L-Maze (44)',
  'Twisted Wire Torus (45)', 'Stepped Hex Target (46)', '4 Forward Chevrons (47)', 'Slotted Perspective Torus (48)',
  'Accordion Disc Stack (49)', 'Ray Ellipse Burst (50)', 'Folded Z-Ribbon (51)', 'Moire Wave Disc (52)',
  'Hyperbolic Grid Pyramid (53)', 'Radial Sunburst Ring (54)', 'Crescent Vortex Swirl (55)', 'Fractured Polygon Shards (56)',
  'Receding Tunnel Grid (57)', 'Chain Link Halo (58)', 'Concentric Moire Ring (59)', 'Tri-Fold Loop Knot (60)',
  'Brutalist Crown Burst (61)', '6-Blade Razor Pinwheel (62)', 'Shattered Fracture Disc (63)', 'Halftone Diamond Cluster (64)',
  'Offset Vortex Rings (65)', 'Optical Cutout Disc (66)', '12-Needle Ring Burst (67)', 'Swirling Wave Cloud (68)',
  'Dotted Twist Torus (69)', 'Recycle Tri-Arrow (70)', 'Perspective Fan Disc (71)', 'Tri-Ribbon Rounded Triad (72)',
  'Hex Dot Pyramid (73)', 'Triple Venn Rings (74)', 'Organic 3-Arm Boomerang (75)', 'Striped Hex Crystal (76)',
  'Squircle Contour Stack (77)', 'Curved Galaxy Thorn (78)', 'Diamond Tunnel Stack (79)', 'Fisheye Grid Target (80)',
  'Globe Meridian Sphere (81)', 'Concave Swoop Wing (82)', 'Graduated Hex Halftone (83)', 'Dotted 3D Torus (84)',
  '12-Spoke Bold Asterisk (85)', 'Vertical Bar Disc (86)', 'Concave Butterfly X (87)', 'Micro Line Sphere (88)',
  'Elliptical Orbit Track (89)', 'Dotted 3D Vortex (90)', '7-Blade Block Pinwheel (91)', 'Asymmetric Acid Star (92)',
  'Hex Honeycomb Micro-Grid (93)', '18-Blade Turbine Disc (94)', 'Diamond Dot Matrix (95)', 'Pill Meridian Capsule (96)',
  'Tri-Comma Clover (97)', 'Crackle Mosaic Disc (98)', 'Wireframe Dome Globe (99)', 'Wiggle 7-Arm Star (100)',
  'Polar Radar Target (101)', '7-Slice Pie Disc (102)', 'Fan Ray Half-Disc (103)', 'Topographic Diamond (104)',
  'Layered Hex Snowflake (105)', 'Twin Eye Ring Seal (106)', 'Perspective Plane Grid (107)', 'Pixel Cross Matrix (108)',
  'Bubbly Cluster Wreath (109)', '8-Disc Wreath (110)', '36-Ray Thin Sunburst (111)', 'Split Concentric Triad (112)',
  '5-Petal Organic Splash (113)', 'Wireframe Atom Ellipses (114)', 'Packed Bubble Disc (115)', 'Chunky 6-Arm Starfish (116)',
  'Curved 8-Blade Windmill (117)', 'Spirograph Oval Loom (118)', 'Rosebud Swirl Petals (119)', '9-Ray Alt Pinwheel (120)',
];

export const Y2K_SHAPE_DEFS: readonly Y2kShapeDef[] = LABELS.map((label, i) => ({
  id: `y2k-${String(i + 1).padStart(2, '0')}` as Y2kShapeId,
  label,
  group: 'y2k',
}));

type Pt = readonly [number, number];

const p = (cmds: GeoUnitCmd[], pts: ReadonlyArray<Pt>) => {
  for (let i = 0; i < pts.length; i++) {
    cmds.push({ op: i === 0 ? 'M' : 'L', x: pts[i][0], y: pts[i][1] });
  }
  cmds.push({ op: 'Z' });
};

const r = (cmds: GeoUnitCmd[], x: number, y: number, w: number, h: number) =>
  p(cmds, [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);

const c = (cmds: GeoUnitCmd[], cx: number, cy: number, rad: number, steps = 32) => {
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * rad, y: cy + Math.sin(t) * rad });
  }
  cmds.push({ op: 'Z' });
};

const ov = (cmds: GeoUnitCmd[], cx: number, cy: number, rx: number, ry: number, rot = 0, steps = 32) => {
  const co = Math.cos(rot);
  const si = Math.sin(rot);
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const lx = Math.cos(t) * rx;
    const ly = Math.sin(t) * ry;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + lx * co - ly * si, y: cy + lx * si + ly * co });
  }
  cmds.push({ op: 'Z' });
};

const ln = (cmds: GeoUnitCmd[], x1: number, y1: number, x2: number, y2: number, w: number) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w * 0.5);
  const ny = (dx / len) * (w * 0.5);
  p(cmds, [
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ]);
};

const cap = (cmds: GeoUnitCmd[], x1: number, y1: number, x2: number, y2: number, rad: number) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  let first = true;
  for (let i = 0; i <= 8; i++) {
    const t = a - Math.PI / 2 + (Math.PI * i) / 8;
    cmds.push({ op: first ? 'M' : 'L', x: x2 + Math.cos(t) * rad, y: y2 + Math.sin(t) * rad });
    first = false;
  }
  for (let i = 0; i <= 8; i++) {
    const t = a + Math.PI / 2 + (Math.PI * i) / 8;
    cmds.push({ op: 'L', x: x1 + Math.cos(t) * rad, y: y1 + Math.sin(t) * rad });
  }
  cmds.push({ op: 'Z' });
};

const ring = (cmds: GeoUnitCmd[], cx: number, cy: number, rOut: number, rIn: number, steps = 36) => {
  c(cmds, cx, cy, rOut, steps);
  c(cmds, cx, cy, rIn, steps);
};

const ringArc = (
  cmds: GeoUnitCmd[],
  cx: number,
  cy: number,
  rOut: number,
  rIn: number,
  a0: number,
  a1: number,
  steps = 22
) => {
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * rOut, y: cy + Math.sin(t) * rOut });
  }
  for (let i = steps; i >= 0; i--) {
    const t = a0 + ((a1 - a0) * i) / steps;
    cmds.push({ op: 'L', x: cx + Math.cos(t) * rIn, y: cy + Math.sin(t) * rIn });
  }
  cmds.push({ op: 'Z' });
};

const frame = (cmds: GeoUnitCmd[], pts: ReadonlyArray<Pt>, scaleIn: number, cx = 0, cy = 0) => {
  p(cmds, pts);
  p(
    cmds,
    pts.map(([x, y]) => [cx + (x - cx) * scaleIn, cy + (y - cy) * scaleIn] as const)
  );
};

const sqFrame = (cmds: GeoUnitCmd[], cx: number, cy: number, half: number, thick: number, rot = 0) => {
  const co = Math.cos(rot);
  const si = Math.sin(rot);
  const corner = (x: number, y: number): Pt => [cx + x * co - y * si, cy + x * si + y * co];
  const outer: Pt[] = [corner(-half, -half), corner(half, -half), corner(half, half), corner(-half, half)];
  const hi = Math.max(0.02, half - thick);
  const inner: Pt[] = [corner(-hi, -hi), corner(hi, -hi), corner(hi, hi), corner(-hi, hi)];
  p(cmds, outer);
  p(cmds, inner);
};

const starPts = (n: number, rOut: number | ((i: number) => number), rIn: number | ((i: number) => number), twist = 0): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const aO = (i * Math.PI * 2) / n - Math.PI / 2;
    const aI = aO + Math.PI / n + twist;
    const ro = typeof rOut === 'function' ? rOut(i) : rOut;
    const ri = typeof rIn === 'function' ? rIn(i) : rIn;
    pts.push([Math.cos(aO) * ro, Math.sin(aO) * ro]);
    pts.push([Math.cos(aI) * ri, Math.sin(aI) * ri]);
  }
  return pts;
};

const isoPt = (u: number, v: number, w: number, scale = 0.44): Pt => [
  (u - v) * 0.866 * scale,
  ((u + v) * 0.5 - w) * scale,
];

const hash = (k: number) => {
  const x = Math.sin(k * 91.7 + 13.3) * 43758.5453;
  return x - Math.floor(x);
};

export function buildY2kShapeCommands(id: Y2kShapeId): GeoUnitCmd[] {
  const cmds: GeoUnitCmd[] = [];
  switch (id) {
    case 'y2k-01': {
      const s = 0.46;
      const n = 5;
      for (let i = 0; i <= n; i++) {
        const t = -1 + (2 * i) / n;
        const a1 = isoPt(t, -1, 1, s), a2 = isoPt(t, 1, 1, s);
        const b1 = isoPt(-1, t, 1, s), b2 = isoPt(1, t, 1, s);
        ln(cmds, a1[0], a1[1], a2[0], a2[1], 0.032);
        ln(cmds, b1[0], b1[1], b2[0], b2[1], 0.032);
        const c1 = isoPt(t, 1, -1, s), c2 = isoPt(t, 1, 1, s);
        const d1 = isoPt(-1, 1, t, s), d2 = isoPt(1, 1, t, s);
        ln(cmds, c1[0], c1[1], c2[0], c2[1], 0.032);
        ln(cmds, d1[0], d1[1], d2[0], d2[1], 0.032);
        const e1 = isoPt(1, t, -1, s), e2 = isoPt(1, t, 1, s);
        const f1 = isoPt(1, -1, t, s), f2 = isoPt(1, 1, t, s);
        ln(cmds, e1[0], e1[1], e2[0], e2[1], 0.032);
        ln(cmds, f1[0], f1[1], f2[0], f2[1], 0.032);
      }
      return cmds;
    }

    case 'y2k-02': {
      p(cmds, starPts(9, (i) => 0.68 + hash(i * 3) * 0.28, (i) => 0.14 + hash(i * 7) * 0.1, 0.12));
      return cmds;
    }

    case 'y2k-03': {
      const centers: Pt[] = [[-0.36, -0.34], [0.42, -0.26], [0.06, 0.4]];
      for (const [cx, cy] of centers) {
        c(cmds, cx, cy, 0.4, 28);
        ln(cmds, cx - 0.42, cy - 0.16, cx + 0.42, cy + 0.16, 0.08);
      }
      return cmds;
    }

    case 'y2k-04': {
      for (let i = 0; i < 14; i++) {
        const a = -Math.PI * 0.85 + (i / 13) * Math.PI * 1.45;
        cap(cmds, Math.cos(a) * 0.36, Math.sin(a) * 0.36, Math.cos(a) * (0.68 + hash(i) * 0.24), Math.sin(a) * (0.68 + hash(i) * 0.24), 0.03);
      }
      return cmds;
    }

    case 'y2k-05': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(-0.18, -0.22), rot(0.14, -0.88), rot(0.32, -0.45), rot(0.74, -0.18), rot(0.16, 0.02)]);
      }
      return cmds;
    }

    case 'y2k-06': {
      ring(cmds, 0, 0, 0.88, 0.44, 44);
      ring(cmds, 0, 0, 0.74, 0.58, 36);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ln(cmds, Math.cos(a) * 0.44, Math.sin(a) * 0.44, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.028);
      }
      return cmds;
    }

    case 'y2k-07': {
      for (let i = -3; i <= 3; i++) {
        const off = i * 0.24;
        const hw = Math.sqrt(Math.max(0.02, 0.88 * 0.88 - off * off));
        const a = -Math.PI / 4;
        const px = -Math.sin(a) * off;
        const py = Math.cos(a) * off;
        cap(cmds, px - Math.cos(a) * hw * 0.9, py - Math.sin(a) * hw * 0.9, px + Math.cos(a) * hw * 0.9, py + Math.sin(a) * hw * 0.9, 0.055);
      }
      return cmds;
    }

    case 'y2k-08': {
      const cells = [[-0.86, -0.86], [0.02, -0.86], [-0.42, -0.42], [0.46, -0.42], [-0.86, 0.02], [0.02, 0.02], [-0.42, 0.46], [0.46, 0.46]];
      for (const [x, y] of cells) r(cmds, x, y, 0.4, 0.4);
      return cmds;
    }

    case 'y2k-09': {
      ov(cmds, 0, 0, 0.86, 0.5, -Math.PI / 5, 44);
      ov(cmds, 0, 0, 0.72, 0.36, -Math.PI / 5, 40);
      ov(cmds, 0.06, 0.08, 0.86, 0.5, -Math.PI / 5, 44);
      ov(cmds, 0.06, 0.08, 0.78, 0.42, -Math.PI / 5, 40);
      return cmds;
    }

    case 'y2k-10': {
      const g = 7;
      for (let row = 0; row < g; row++) {
        for (let col = 0; col < g; col++) {
          if ((row + col) % 2 === 0) {
            const nx = (col + 0.5) / g * 2 - 1;
            const ny = (row + 0.5) / g * 2 - 1;
            const d = Math.hypot(nx, ny);
            const bul = 1 - 0.14 * d * d;
            const cx = nx * 0.86 * bul;
            const cy = ny * 0.86 * bul;
            const sz = 0.22 * (1 - 0.18 * d);
            r(cmds, cx - sz * 0.5, cy - sz * 0.5, sz, sz);
          }
        }
      }
      return cmds;
    }

    case 'y2k-11': {
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const cx = -0.58 + col * 0.38;
          const cy = -0.58 + row * 0.38;
          c(cmds, cx, cy, 0.15, 16);
          c(cmds, cx, cy, 0.075, 12);
        }
      }
      return cmds;
    }

    case 'y2k-12': {
      c(cmds, 0, 0, 0.86, 36);
      r(cmds, -0.34, -0.44, 0.16, 0.34);
      r(cmds, 0.18, -0.44, 0.16, 0.34);
      ringArc(cmds, 0, 0.08, 0.54, 0.38, 0.25, Math.PI - 0.25, 18);
      return cmds;
    }

    case 'y2k-13': {
      ov(cmds, 0, 0, 0.82, 0.42, -Math.PI / 6, 36);
      ov(cmds, 0, 0, 0.72, 0.32, -Math.PI / 6, 32);
      p(cmds, starPts(6, 0.92, 0.16, 0.08));
      return cmds;
    }

    case 'y2k-14': {
      const pts: Pt[] = [[0, -0.62], [0.58, 0.42], [-0.58, 0.42]];
      for (let i = 0; i < 3; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % 3];
        cap(cmds, a[0], a[1], b[0], b[1], 0.24);
      }
      for (const pt of pts) c(cmds, pt[0], pt[1], 0.1, 14);
      return cmds;
    }

    case 'y2k-15': {
      const s = 0.44;
      for (let i = 0; i <= 7; i++) {
        const t = -1 + (2 * i) / 7;
        const a1 = isoPt(t, -1, 1, s), a2 = isoPt(t, 1, 1, s);
        ln(cmds, a1[0], a1[1], a2[0], a2[1], 0.04);
        const c1 = isoPt(t, 1, -1, s), c2 = isoPt(t, 1, 1, s);
        ln(cmds, c1[0], c1[1], c2[0], c2[1], 0.04);
        const f1 = isoPt(1, -1, t, s), f2 = isoPt(1, 1, t, s);
        ln(cmds, f1[0], f1[1], f2[0], f2[1], 0.04);
      }
      return cmds;
    }

    case 'y2k-16': {
      const pts: Pt[] = [[0, -0.44], [0.44, 0], [0, 0.44], [-0.44, 0]];
      for (const [cx, cy] of pts) {
        c(cmds, cx, cy, 0.38, 22);
        c(cmds, cx, cy, 0.16, 16);
      }
      return cmds;
    }

    case 'y2k-17': {
      const rows = 8;
      for (let row = 0; row < rows; row++) {
        const y = -0.78 + (row / (rows - 1)) * 1.56;
        const cols = row + 1;
        for (let col = 0; col < cols; col++) {
          const x = (col - row * 0.5) * 0.22;
          p(cmds, [[x, y - 0.08], [x + 0.08, y + 0.08], [x - 0.08, y + 0.08]]);
        }
      }
      return cmds;
    }

    case 'y2k-18': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const pts: Pt[] = [[0, 0]];
        for (let s = 1; s <= 10; s++) {
          const rad = (s / 10) * 0.9;
          const ang = a + (s / 10) * 1.1;
          pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
        }
        for (let s = 10; s >= 1; s--) {
          const rad = (s / 10) * 0.9;
          const ang = a + 0.36 + (s / 10) * 1.1;
          pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
        }
        p(cmds, pts);
      }
      return cmds;
    }

    case 'y2k-19': {
      frame(cmds, starPts(11, (i) => 0.68 + hash(i * 5) * 0.26, (i) => 0.38 + hash(i * 9) * 0.12), 0.72);
      return cmds;
    }

    case 'y2k-20': {
      const n = 10;
      const pts: Pt[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n;
        const rad = 0.58 + (i % 2 === 0 ? 0.18 : -0.1);
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        cap(cmds, a[0], a[1], b[0], b[1], 0.055);
        c(cmds, a[0], a[1], 0.1, 14);
      }
      return cmds;
    }

    case 'y2k-21': {
      p(cmds, starPts(15, (i) => 0.66 + hash(i * 11) * 0.3, (i) => 0.16 + hash(i * 3) * 0.14));
      return cmds;
    }

    case 'y2k-22': {
      c(cmds, 0, 0, 0.88, 44);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ln(cmds, Math.cos(a) * 0.24, Math.sin(a) * 0.24, Math.cos(a + 0.9) * 0.78, Math.sin(a + 0.9) * 0.78, 0.05);
      }
      c(cmds, 0, 0, 0.24, 18);
      return cmds;
    }

    case 'y2k-23': {
      const pts: Pt[] = [[0, -0.9], [0.82, -0.18], [0.54, 0.74], [-0.54, 0.74], [-0.82, -0.18], [0, 0.16]];
      const edges: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
        [0, 5], [1, 5], [2, 5], [3, 5], [4, 5],
        [1, 4], [2, 4], [1, 3],
      ];
      for (const [i, j] of edges) ln(cmds, pts[i][0], pts[i][1], pts[j][0], pts[j][1], 0.055);
      return cmds;
    }

    case 'y2k-24': {
      for (let k = 0; k < 4; k++) {
        const rO = 0.9 - k * 0.14;
        const rI = rO - 0.075;
        const makeSquircle = (rad: number): Pt[] => {
          const out: Pt[] = [];
          for (let i = 0; i < 36; i++) {
            const t = (i / 36) * Math.PI * 2;
            const d = rad * (1 + 0.08 * Math.cos(3 * t));
            out.push([Math.cos(t) * d, Math.sin(t) * d]);
          }
          return out;
        };
        p(cmds, makeSquircle(rO));
        p(cmds, makeSquircle(rI));
      }
      return cmds;
    }

    case 'y2k-25': {
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI * 0.75 + (i / 15) * Math.PI * 1.5;
        const rad = 0.2 + (i % 2) * 0.02;
        c(cmds, Math.cos(a) * 0.56, Math.sin(a) * 0.56, rad, 18);
        c(cmds, Math.cos(a) * 0.56, Math.sin(a) * 0.56, rad * 0.55, 14);
      }
      return cmds;
    }

    case 'y2k-26': {
      p(cmds, [[0, -0.88], [0.46, 0], [-0.46, 0]]);
      for (let i = 0; i < 5; i++) {
        const y0 = 0.08 + i * 0.16;
        const hw = 0.46 + i * 0.1;
        r(cmds, -hw, y0, hw * 2, 0.09);
      }
      return cmds;
    }

    case 'y2k-27': {
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(0, -0.9), rot(0.32, -0.52), rot(0.18, -0.18), rot(-0.24, -0.34)]);
      }
      return cmds;
    }

    case 'y2k-28': {
      p(cmds, starPts(11, 0.9, 0.24, 0.22));
      return cmds;
    }

    case 'y2k-29': {
      c(cmds, 0, 0, 0.88, 44);
      ln(cmds, -0.92, 0.36, 0.36, -0.92, 0.16);
      ln(cmds, -0.76, 0.76, 0.76, -0.76, 0.16);
      ln(cmds, -0.36, 0.92, 0.92, -0.36, 0.16);
      return cmds;
    }

    case 'y2k-30': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(-0.08, -0.88), rot(0.24, -0.68), rot(0.14, -0.22), rot(-0.1, -0.22)]);
      }
      return cmds;
    }

    case 'y2k-31': {
      const pts: Pt[] = [[-0.86, 0.1], [-0.46, 0.1], [-0.26, -0.74], [0.02, 0.76], [0.28, -0.28], [0.46, 0.1], [0.86, 0.1]];
      for (let i = 0; i < pts.length - 1; i++) cap(cmds, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.075);
      c(cmds, -0.86, 0.1, 0.11, 14);
      c(cmds, 0.86, 0.1, 0.11, 14);
      return cmds;
    }

    case 'y2k-32': {
      ring(cmds, -0.14, 0, 0.68, 0.54, 36);
      ring(cmds, 0.14, 0, 0.68, 0.54, 36);
      return cmds;
    }

    case 'y2k-33': {
      const bars = [[-0.68, 0.34, 0.08], [-0.42, 0.54, 0.09], [-0.14, 0.42, 0.09], [0.14, 0.66, 0.11], [0.44, 0.48, 0.09], [0.7, 0.3, 0.08]];
      for (const [x, hh, rad] of bars) cap(cmds, x, -hh, x, hh, rad);
      return cmds;
    }

    case 'y2k-34': {
      const pts: Pt[] = [];
      const turns = 3.2;
      const steps = 110;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = t * turns * Math.PI * 2;
        const rad = 0.08 + t * 0.78;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      for (let i = 0; i < pts.length - 1; i++) cap(cmds, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.065);
      return cmds;
    }

    case 'y2k-35': {
      sqFrame(cmds, -0.1, -0.06, 0.64, 0.14, 0.16);
      sqFrame(cmds, 0.1, 0.06, 0.64, 0.1, 0.16);
      return cmds;
    }

    case 'y2k-36': {
      c(cmds, 0, -0.22, 0.62, 36);
      p(cmds, [[-0.58, -0.02], [0.58, -0.02], [0, 0.9]]);
      return cmds;
    }

    case 'y2k-37': {
      for (let i = 0; i < 6; i++) {
        ov(cmds, 0, 0, 0.88 - i * 0.12, 0.54 - i * 0.075, 0, 32);
        ov(cmds, 0, 0, 0.83 - i * 0.12, 0.49 - i * 0.075, 0, 32);
      }
      return cmds;
    }

    case 'y2k-38': {
      p(cmds, starPts(9, 0.9, 0.42));
      c(cmds, 0, 0, 0.24, 20);
      return cmds;
    }

    case 'y2k-39': {
      ring(cmds, 0, 0, 0.88, 0.8, 40);
      ov(cmds, 0, 0, 0.84, 0.34, 0, 32);
      ov(cmds, 0, 0, 0.8, 0.28, 0, 32);
      ov(cmds, 0, 0, 0.34, 0.84, 0, 32);
      ov(cmds, 0, 0, 0.28, 0.8, 0, 32);
      return cmds;
    }

    case 'y2k-40': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        cap(cmds, 0, 0, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.055);
        c(cmds, Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0.12, 14);
      }
      c(cmds, 0, 0, 0.16, 18);
      return cmds;
    }

    case 'y2k-41': {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        cap(cmds, 0, 0, Math.cos(a) * 0.68 + Math.cos(a + 1.2) * 0.2, Math.sin(a) * 0.68 + Math.sin(a + 1.2) * 0.2, 0.14);
      }
      return cmds;
    }

    case 'y2k-42': {
      const centers: Pt[] = [[-0.38, -0.32], [0.38, -0.28], [0, 0.38]];
      for (const [cx, cy] of centers) {
        c(cmds, cx, cy, 0.38, 26);
        for (let k = -2; k <= 2; k++) ln(cmds, cx - 0.38, cy + k * 0.12, cx + 0.38, cy + k * 0.12 - 0.08, 0.055);
      }
      return cmds;
    }

    case 'y2k-43': {
      for (let rIdx = -3; rIdx <= 3; rIdx++) {
        const rowLim = 3 - Math.floor(Math.abs(rIdx) * 0.5);
        for (let cIdx = -rowLim; cIdx <= rowLim; cIdx++) {
          const cx = (cIdx + (rIdx % 2 === 0 ? 0 : 0.5)) * 0.24;
          const cy = rIdx * 0.22;
          if (Math.hypot(cx, cy) <= 0.84) c(cmds, cx, cy, 0.075, 12);
        }
      }
      return cmds;
    }

    case 'y2k-44': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(-0.78, -0.78), rot(0.18, -0.78), rot(0.18, -0.34), rot(-0.34, -0.34), rot(-0.34, 0.18), rot(-0.78, 0.18)]);
      }
      return cmds;
    }

    case 'y2k-45': {
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI * 2) / 20;
        ov(cmds, Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.54, 0.42, a, 28);
        ov(cmds, Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.49, 0.37, a, 28);
      }
      return cmds;
    }

    case 'y2k-46': {
      const hex = (rad: number): Pt[] =>
        Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * rad, Math.sin((i * Math.PI) / 3) * rad] as const);
      frame(cmds, hex(0.9), 0.78);
      frame(cmds, hex(0.56), 0.72);
      p(cmds, hex(0.24));
      return cmds;
    }

    case 'y2k-47': {
      for (let i = 0; i < 4; i++) {
        const x = -0.82 + i * 0.42;
        p(cmds, [[x, -0.44], [x + 0.34, 0], [x, 0.44], [x + 0.14, 0.44], [x + 0.48, 0], [x + 0.14, -0.44]]);
      }
      return cmds;
    }

    case 'y2k-48': {
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI * 2) / 18;
        const x = Math.cos(a) * 0.62;
        const y = Math.sin(a) * 0.42 - 0.08 * Math.cos(a);
        ov(cmds, x, y, 0.2, 0.24, a * 0.5, 16);
        ov(cmds, x, y, 0.14, 0.18, a * 0.5, 14);
      }
      return cmds;
    }

    case 'y2k-49': {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const cx = -0.46 + t * 0.92;
        const cy = Math.sin(t * Math.PI) * -0.18 + 0.08;
        c(cmds, cx, cy, 0.44, 24);
        c(cmds, cx, cy, 0.38, 22);
      }
      return cmds;
    }

    case 'y2k-50': {
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        ln(cmds, 0, 0, Math.cos(a) * 0.9, Math.sin(a) * 0.54, 0.03);
      }
      return cmds;
    }

    case 'y2k-51': {
      p(cmds, [[-0.64, -0.78], [0.64, -0.78], [0.1, 0], [0.64, 0.78], [-0.64, 0.78], [-0.1, 0]]);
      return cmds;
    }

    case 'y2k-52': {
      for (let i = -5; i <= 5; i++) {
        const off = i * 0.14;
        const hw = Math.sqrt(Math.max(0.02, 0.86 * 0.86 - off * off));
        const pts: Pt[] = [];
        for (let s = 0; s <= 16; s++) {
          const x = -hw + (s / 16) * hw * 2;
          pts.push([x, off + Math.sin(x * 3.2) * 0.1]);
        }
        for (let s = 0; s < pts.length - 1; s++) cap(cmds, pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], 0.028);
      }
      return cmds;
    }

    case 'y2k-53': {
      const top: Pt = [-0.24, -0.88];
      const bl: Pt = [-0.88, 0.84];
      const br: Pt = [0.88, 0.84];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        ln(cmds, top[0], top[1], bl[0] + (br[0] - bl[0]) * t, bl[1], 0.032);
        const lx = top[0] + (bl[0] - top[0]) * t;
        const rx = top[0] + (br[0] - top[0]) * t;
        const y = top[1] + (bl[1] - top[1]) * t;
        ln(cmds, lx, y, rx, y, 0.032);
      }
      return cmds;
    }

    case 'y2k-54': {
      ring(cmds, 0, 0, 0.88, 0.8, 36);
      ring(cmds, 0, 0, 0.34, 0.26, 24);
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        ln(cmds, Math.cos(a) * 0.3, Math.sin(a) * 0.3, Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0.032);
      }
      return cmds;
    }

    case 'y2k-55': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ringArc(cmds, Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.8, 0.62, a, a + 1.8, 18);
      }
      return cmds;
    }

    case 'y2k-56': {
      p(cmds, [[-0.82, -0.78], [0.1, -0.84], [-0.14, 0.04], [-0.74, -0.1]]);
      p(cmds, [[0.2, -0.74], [0.84, -0.2], [0.3, 0.44], [0.02, 0.08]]);
      p(cmds, [[-0.78, 0.12], [0.22, 0.42], [0.76, 0.84], [-0.62, 0.82]]);
      return cmds;
    }

    case 'y2k-57': {
      for (let i = 0; i < 6; i++) sqFrame(cmds, 0, 0, 0.88 - i * 0.12, 0.035);
      for (let i = -3; i <= 3; i++) {
        ln(cmds, i * 0.28, -0.88, i * 0.09, -0.26, 0.028);
        ln(cmds, i * 0.28, 0.88, i * 0.09, 0.26, 0.028);
        ln(cmds, -0.88, i * 0.28, -0.26, i * 0.09, 0.028);
        ln(cmds, 0.88, i * 0.28, 0.26, i * 0.09, 0.028);
      }
      return cmds;
    }

    case 'y2k-58': {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const cx = Math.cos(a) * 0.68;
        const cy = Math.sin(a) * 0.68;
        ov(cmds, cx, cy, 0.2, 0.12, a + Math.PI / 2, 16);
        ov(cmds, cx, cy, 0.12, 0.06, a + Math.PI / 2, 12);
      }
      return cmds;
    }

    case 'y2k-59': {
      for (let i = 0; i < 9; i++) {
        const rO = 0.9 - i * 0.065;
        ring(cmds, 0, 0, rO, rO - 0.034, 36);
      }
      return cmds;
    }

    case 'y2k-60': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const cx = Math.cos(a) * 0.34;
        const cy = Math.sin(a) * 0.34;
        ov(cmds, cx, cy, 0.46, 0.26, a + Math.PI / 2, 22);
        ov(cmds, cx, cy, 0.3, 0.12, a + Math.PI / 2, 18);
      }
      return cmds;
    }

    case 'y2k-61': {
      p(cmds, [[-0.86, -0.54], [-0.4, -0.34], [0, -0.86], [0.4, -0.34], [0.86, -0.54], [0.56, 0.1], [0.76, 0.64], [0, 0.34], [-0.76, 0.64], [-0.56, 0.1]]);
      return cmds;
    }

    case 'y2k-62': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(0, -0.18), rot(0.42, -0.86), rot(0.06, -0.86), rot(-0.18, -0.26)]);
      }
      c(cmds, 0, 0, 0.14, 16);
      return cmds;
    }

    case 'y2k-63': {
      c(cmds, 0, 0, 0.88, 44);
      ln(cmds, -0.9, -0.32, 0.9, 0.56, 0.08);
      ln(cmds, -0.44, -0.88, 0.32, 0.88, 0.08);
      ln(cmds, 0.14, -0.88, -0.78, 0.62, 0.08);
      return cmds;
    }

    case 'y2k-64': {
      for (let rIdx = -3; rIdx <= 3; rIdx++) {
        for (let cIdx = -3; cIdx <= 3; cIdx++) {
          const d = Math.abs(rIdx) + Math.abs(cIdx);
          if (d <= 3) {
            const sz = Math.max(0.06, 0.21 - d * 0.04);
            r(cmds, cIdx * 0.24 - sz * 0.5, rIdx * 0.24 - sz * 0.5, sz, sz);
          }
        }
      }
      return cmds;
    }

    case 'y2k-65': {
      for (let i = 0; i < 7; i++) {
        const off = i * 0.045;
        ring(cmds, off, 0, 0.88 - off, 0.84 - off, 36);
      }
      return cmds;
    }

    case 'y2k-66': {
      c(cmds, 0, 0, 0.88, 44);
      p(cmds, starPts(6, 0.72, 0.14));
      return cmds;
    }

    case 'y2k-67': {
      p(cmds, starPts(12, 0.92, 0.44));
      c(cmds, 0, 0, 0.22, 20);
      return cmds;
    }

    case 'y2k-68': {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ringArc(cmds, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.46, 0.34, a - 0.8, a + 1.3, 16);
      }
      return cmds;
    }

    case 'y2k-69': {
      for (let arm = 0; arm < 12; arm++) {
        const a0 = (arm * Math.PI * 2) / 12;
        for (let s = 0; s < 6; s++) {
          const rad = 0.26 + s * 0.11;
          const a = a0 + s * 0.26;
          c(cmds, Math.cos(a) * rad, Math.sin(a) * rad, 0.042, 10);
        }
      }
      return cmds;
    }

    case 'y2k-70': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(-0.46, -0.22), rot(-0.1, -0.82), rot(0.32, -0.44), rot(0.12, -0.3), rot(-0.08, -0.5), rot(-0.28, -0.14)]);
      }
      return cmds;
    }

    case 'y2k-71': {
      for (let i = 0; i < 18; i++) {
        const a = -0.7 + (i / 17) * 1.4;
        ln(cmds, -0.78, 0.14, Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.032);
      }
      return cmds;
    }

    case 'y2k-72': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const cx = Math.cos(a) * 0.28;
        const cy = Math.sin(a) * 0.28;
        p(cmds, [[cx, cy - 0.56], [cx + 0.52, cy + 0.34], [cx - 0.52, cy + 0.34]]);
      }
      return cmds;
    }

    case 'y2k-73': {
      for (let row = 0; row < 6; row++) {
        const y = -0.74 + row * 0.29;
        for (let col = 0; col <= row; col++) {
          const x = (col - row * 0.5) * 0.28;
          c(cmds, x, y, 0.11, 6);
        }
      }
      return cmds;
    }

    case 'y2k-74': {
      const pts: Pt[] = [[0, -0.34], [0.34, 0.26], [-0.34, 0.26]];
      for (const [cx, cy] of pts) ring(cmds, cx, cy, 0.5, 0.36, 32);
      return cmds;
    }

    case 'y2k-75': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + 0.3;
        cap(cmds, 0, 0, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.14);
      }
      return cmds;
    }

    case 'y2k-76': {
      p(cmds, [[0, -0.9], [0.78, -0.44], [0, 0], [-0.78, -0.44]]);
      for (let i = 0; i < 5; i++) {
        const y = 0.1 + i * 0.16;
        const hw = Math.max(0.08, 0.78 - i * 0.15);
        r(cmds, -hw, y, hw * 2, 0.085);
      }
      return cmds;
    }

    case 'y2k-77': {
      for (let i = 0; i < 6; i++) {
        sqFrame(cmds, 0, 0, 0.88 - i * 0.08, 0.042);
      }
      return cmds;
    }

    case 'y2k-78': {
      p(cmds, starPts(9, 0.92, 0.18, 0.45));
      return cmds;
    }

    case 'y2k-79': {
      for (let i = 0; i < 6; i++) sqFrame(cmds, 0, 0, 0.68 - i * 0.075, 0.038, Math.PI / 4);
      return cmds;
    }

    case 'y2k-80': {
      for (let i = -3; i <= 3; i++) {
        ln(cmds, -0.84, i * 0.24, 0.84, i * 0.24, 0.032);
        ln(cmds, i * 0.24, -0.84, i * 0.24, 0.84, 0.032);
      }
      r(cmds, -0.14, -0.14, 0.28, 0.28);
      return cmds;
    }

    case 'y2k-81': {
      c(cmds, 0, 0, 0.88, 44);
      r(cmds, -0.04, -0.9, 0.08, 1.8);
      r(cmds, -0.9, -0.04, 1.8, 0.08);
      ov(cmds, 0, 0, 0.44, 0.9, 0, 28);
      ov(cmds, 0, 0, 0.36, 0.9, 0, 28);
      return cmds;
    }

    case 'y2k-82': {
      p(cmds, [[-0.84, -0.64], [0.1, -0.26], [0.84, -0.34], [0.34, 0.16], [0.54, 0.78], [-0.14, 0.42], [-0.82, 0.72], [-0.42, 0.08]]);
      return cmds;
    }

    case 'y2k-83': {
      for (let rIdx = -4; rIdx <= 4; rIdx++) {
        for (let cIdx = -4; cIdx <= 4; cIdx++) {
          const cx = (cIdx + (rIdx % 2 === 0 ? 0 : 0.5)) * 0.2;
          const cy = rIdx * 0.18;
          if (Math.hypot(cx, cy) <= 0.82) {
            const rad = 0.03 + ((cx + 0.84) / 1.68) * 0.06;
            c(cmds, cx, cy, rad, 10);
          }
        }
      }
      return cmds;
    }

    case 'y2k-84': {
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI * 2) / 20;
        for (let k = 0; k < 3; k++) {
          const rx = 0.62 + (k - 1) * 0.14;
          const ry = 0.32 + (k - 1) * 0.1;
          c(cmds, Math.cos(a) * rx, Math.sin(a) * ry, 0.045, 10);
        }
      }
      return cmds;
    }

    case 'y2k-85': {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ln(cmds, Math.cos(a) * 0.2, Math.sin(a) * 0.2, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.11);
      }
      return cmds;
    }

    case 'y2k-86': {
      const bars = 13;
      for (let i = 0; i < bars; i++) {
        const x = -0.82 + (i / (bars - 1)) * 1.64;
        const hh = Math.sqrt(Math.max(0.02, 0.88 * 0.88 - x * x));
        r(cmds, x - 0.036, -hh, 0.072, hh * 2);
      }
      return cmds;
    }

    case 'y2k-87': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ov(cmds, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.56, 0.2, a, 20);
      }
      return cmds;
    }

    case 'y2k-88': {
      const lines = 17;
      for (let i = 0; i < lines; i++) {
        const y = -0.82 + (i / (lines - 1)) * 1.64;
        const hw = Math.sqrt(Math.max(0.02, 0.88 * 0.88 - y * y));
        r(cmds, -hw, y - 0.02, hw * 2, 0.04);
      }
      return cmds;
    }

    case 'y2k-89': {
      ov(cmds, 0, 0, 0.88, 0.42, 0, 36);
      ov(cmds, 0, 0, 0.72, 0.26, 0, 32);
      ov(cmds, 0, 0, 0.34, 0.4, 0, 24);
      ov(cmds, 0, 0, 0.22, 0.28, 0, 20);
      return cmds;
    }

    case 'y2k-90': {
      for (let k = 0; k < 4; k++) {
        const rx = 0.84 - k * 0.18;
        const ry = 0.46 - k * 0.1;
        const count = 20 - k * 4;
        for (let i = 0; i < count; i++) {
          const a = (i * Math.PI * 2) / count + k * 0.2;
          const x = Math.cos(a) * rx;
          const y = Math.sin(a) * ry;
          c(cmds, x * 0.86 - y * 0.4, x * 0.4 + y * 0.86, 0.045 - k * 0.006, 10);
        }
      }
      return cmds;
    }

    case 'y2k-91': {
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(-0.14, -0.24), rot(0.08, -0.88), rot(0.36, -0.76), rot(0.18, -0.22)]);
      }
      return cmds;
    }

    case 'y2k-92': {
      p(cmds, starPts(7, (i) => 0.62 + hash(i * 19) * 0.34, 0.12, 0.34));
      return cmds;
    }

    case 'y2k-93': {
      for (let rIdx = -4; rIdx <= 4; rIdx++) {
        for (let cIdx = -4; cIdx <= 4; cIdx++) {
          const cx = (cIdx + (rIdx % 2 === 0 ? 0 : 0.5)) * 0.18;
          const cy = rIdx * 0.16;
          if (Math.abs(cx) + Math.abs(cy) * 0.6 <= 0.84) c(cmds, cx, cy, 0.065, 6);
        }
      }
      return cmds;
    }

    case 'y2k-94': {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ov(cmds, Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0.42, 0.12, a + 0.4, 14);
      }
      c(cmds, 0, 0, 0.22, 18);
      return cmds;
    }

    case 'y2k-95': {
      for (let rIdx = -3; rIdx <= 3; rIdx++) {
        for (let cIdx = -3; cIdx <= 3; cIdx++) {
          const d = Math.abs(rIdx) + Math.abs(cIdx);
          if (d <= 3) c(cmds, cIdx * 0.25, rIdx * 0.25, Math.max(0.04, 0.12 - d * 0.02), 12);
        }
      }
      return cmds;
    }

    case 'y2k-96': {
      ov(cmds, 0, 0, 0.88, 0.36, 0, 36);
      r(cmds, -0.88, -0.04, 1.76, 0.08);
      r(cmds, -0.44, -0.36, 0.07, 0.72);
      r(cmds, -0.04, -0.36, 0.07, 0.72);
      r(cmds, 0.36, -0.36, 0.07, 0.72);
      return cmds;
    }

    case 'y2k-97': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        c(cmds, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.4, 24);
        c(cmds, Math.cos(a + 0.6) * 0.24, Math.sin(a + 0.6) * 0.24, 0.14, 14);
      }
      return cmds;
    }

    case 'y2k-98': {
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI * 2) / 18;
        const rad = 0.28 + (i % 3) * 0.2;
        c(cmds, Math.cos(a) * rad, Math.sin(a) * rad, 0.16, 6);
        c(cmds, Math.cos(a) * rad, Math.sin(a) * rad, 0.08, 6);
      }
      return cmds;
    }

    case 'y2k-99': {
      ring(cmds, 0, 0, 0.88, 0.82, 36);
      for (let i = 1; i <= 3; i++) {
        ov(cmds, 0, 0, 0.24 * i, 0.85, 0, 28);
        ov(cmds, 0, 0, 0.24 * i - 0.05, 0.85, 0, 28);
        ln(cmds, -0.85, -0.6 + i * 0.3, 0.85, -0.6 + i * 0.3, 0.036);
      }
      return cmds;
    }

    case 'y2k-100': {
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        const mx = Math.cos(a + 0.14) * 0.42;
        const my = Math.sin(a + 0.14) * 0.42;
        const ex = Math.cos(a) * 0.78;
        const ey = Math.sin(a) * 0.78;
        cap(cmds, 0, 0, mx, my, 0.08);
        cap(cmds, mx, my, ex, ey, 0.08);
        c(cmds, ex, ey, 0.12, 14);
      }
      return cmds;
    }

    case 'y2k-101': {
      for (let i = 0; i < 4; i++) ring(cmds, 0, 0, 0.88 - i * 0.2, 0.82 - i * 0.2, 32);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 8;
        ln(cmds, -Math.cos(a) * 0.86, -Math.sin(a) * 0.86, Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.034);
      }
      return cmds;
    }

    case 'y2k-102': {
      for (let i = 0; i < 7; i++) {
        const a0 = (i * Math.PI * 2) / 7 + 0.06;
        const a1 = ((i + 1) * Math.PI * 2) / 7 - 0.06;
        ringArc(cmds, 0, 0, 0.88, 0.14, a0, a1, 12);
      }
      return cmds;
    }

    case 'y2k-103': {
      for (let i = 0; i < 20; i++) {
        const a = -Math.PI + (i / 19) * Math.PI;
        ln(cmds, 0, 0.54, Math.cos(a) * 0.86, 0.54 + Math.sin(a) * 1.28, 0.03);
      }
      return cmds;
    }

    case 'y2k-104': {
      for (let i = 0; i < 5; i++) sqFrame(cmds, 0, 0, 0.66 - i * 0.1, 0.042, Math.PI / 4);
      return cmds;
    }

    case 'y2k-105': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        r(cmds, -0.84, -0.1, 1.68, 0.2);
        ln(cmds, Math.cos(a) * -0.84, Math.sin(a) * -0.84, Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0.16);
      }
      return cmds;
    }

    case 'y2k-106': {
      ring(cmds, 0, 0, 0.88, 0.7, 36);
      c(cmds, -0.34, 0, 0.34, 24);
      c(cmds, -0.34, 0, 0.16, 18);
      c(cmds, 0.34, 0, 0.34, 24);
      c(cmds, 0.34, 0, 0.16, 18);
      return cmds;
    }

    case 'y2k-107': {
      for (let row = 0; row < 5; row++) {
        const y = -0.6 + row * 0.32;
        const span = 0.36 + row * 0.13;
        for (let col = 0; col < 5; col++) {
          if ((row + col) % 2 === 0) {
            const x0 = -span + (col / 5) * span * 2;
            const x1 = -span + ((col + 1) / 5) * span * 2;
            p(cmds, [[x0, y], [x1, y], [x1 * 1.08, y + 0.26], [x0 * 1.08, y + 0.26]]);
          }
        }
      }
      return cmds;
    }

    case 'y2k-108': {
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          r(cmds, sx * 0.36 - 0.14, sy * 0.36 - 0.14, 0.28, 0.28);
          r(cmds, sx * 0.68 - 0.1, sy * 0.68 - 0.1, 0.2, 0.2);
          r(cmds, sx * 0.68 - 0.1, sy * 0.22 - 0.08, 0.16, 0.16);
          r(cmds, sx * 0.22 - 0.08, sy * 0.68 - 0.1, 0.16, 0.16);
        }
      }
      return cmds;
    }

    case 'y2k-109': {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const rad = 0.56 + (i % 2) * 0.12;
        c(cmds, Math.cos(a) * rad, Math.sin(a) * rad, 0.16 - (i % 3) * 0.03, 14);
      }
      return cmds;
    }

    case 'y2k-110': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        c(cmds, Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.26, 20);
      }
      return cmds;
    }

    case 'y2k-111': {
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI * 2) / 32;
        ln(cmds, Math.cos(a) * 0.22, Math.sin(a) * 0.22, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.028);
      }
      return cmds;
    }

    case 'y2k-112': {
      frame(cmds, [[0, -0.88], [0.86, 0.78], [-0.86, 0.78]], 0.7, 0, 0.24);
      p(cmds, [[0, -0.14], [0.32, 0.48], [-0.32, 0.48]]);
      return cmds;
    }

    case 'y2k-113': {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ov(cmds, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.44, 0.18 + (i % 2) * 0.06, a, 20);
      }
      return cmds;
    }

    case 'y2k-114': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        ov(cmds, 0, 0, 0.86, 0.3, a, 28);
        ov(cmds, 0, 0, 0.8, 0.24, a, 28);
      }
      return cmds;
    }

    case 'y2k-115': {
      const specs: Array<[number, number, number]> = [
        [0, 0, 0.22], [-0.46, -0.34, 0.18], [0.46, -0.38, 0.2],
        [-0.5, 0.36, 0.16], [0.44, 0.4, 0.2], [0, -0.62, 0.15],
        [0, 0.62, 0.15], [-0.72, 0, 0.12], [0.72, 0, 0.12],
      ];
      for (const [cx, cy, rad] of specs) c(cmds, cx, cy, rad, 18);
      return cmds;
    }

    case 'y2k-116': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        cap(cmds, 0, 0, Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.16);
      }
      return cmds;
    }

    case 'y2k-117': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(0, -0.14), rot(0.32, -0.84), rot(0.42, -0.58), rot(0.14, -0.14)]);
      }
      return cmds;
    }

    case 'y2k-118': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 6;
        ov(cmds, 0, 0, 0.86, 0.28, a * 0.35 - 0.3, 28);
        ov(cmds, 0, 0, 0.82, 0.24, a * 0.35 - 0.3, 28);
      }
      return cmds;
    }

    case 'y2k-119': {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ringArc(cmds, Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.68, 0.42, a, a + 2.2, 20);
      }
      return cmds;
    }

    case 'y2k-120': {
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(-0.06, -0.18), rot(0.14, -0.88), rot(-0.18, -0.84), rot(-0.14, -0.18)]);
      }
      return cmds;
    }
  }
}
