// Extended individual geometric & brand icon packs (133 shapes across 4 collections):
// - Sacred / Striped Pyramids, Spirals & Cubes (26)
// - Swiss & Modular Grid Marks (54)
// - Bauhaus Rounded Tiles (6)
// - Tech & Optical Vector Marks (47)
// All paths emit closed even-odd fillable subpaths normalized within [-0.96, 0.96].

export type GeoUnitCmd =
  | { op: 'M'; x: number; y: number }
  | { op: 'L'; x: number; y: number }
  | { op: 'Q'; cx: number; cy: number; x: number; y: number }
  | { op: 'Z' };

export type ExtraShapeId =
  // Sacred / Pyramids & Spirals (26)
  | 'sac-tri-horiz-stripes'
  | 'sac-tri-triforce'
  | 'sac-tri-diag-stripes'
  | 'sac-tri-3d-pyramid'
  | 'sac-tri-split-duo'
  | 'sac-tri-concentric-3'
  | 'sac-tri-6bar-pyramid'
  | 'sac-tri-outline'
  | 'sac-tri-inv-split'
  | 'sac-pine-tree'
  | 'sac-sq-concentric-frame'
  | 'sac-sq-bevel-frame'
  | 'sac-sq-circle-cutout'
  | 'sac-sq-framed-core'
  | 'sac-sq-twin-window'
  | 'sac-link-sq-circle'
  | 'sac-cube-iso-3d'
  | 'sac-circle-spiral'
  | 'sac-ring-segmented-8'
  | 'sac-circle-quad-cross'
  | 'sac-circle-diag-hatch'
  | 'sac-ring-double-thin'
  | 'sac-hexagram-circle'
  | 'sac-bars-ascend-x'
  | 'sac-bars-vertical-5'
  | 'sac-sun-micro-rays'
  // Swiss Half-Tone & Grid (26)
  | 'sws-quad-stripe-circle'
  | 'sws-double-peak'
  | 'sws-winged-stripes'
  | 'sws-mountain-line-solid'
  | 'sws-shield-split'
  | 'sws-chevron-disc'
  | 'sws-tri-half-fill'
  | 'sws-ripple-pyramid'
  | 'sws-ribbon-flag'
  | 'sws-horizon-circle'
  | 'sws-half-stripe-circle'
  | 'sws-bullseye-cross'
  | 'sws-diamond-half'
  | 'sws-chevron-shield'
  | 'sws-frame-diag-split'
  | 'sws-hex-c'
  | 'sws-three-quarter-cross'
  | 'sws-maze-circle'
  | 'sws-origami-fold'
  | 'sws-crescent-disc'
  | 'sws-hash-squares'
  | 'sws-diag-square'
  | 'sws-spiked-half-eye'
  | 'sws-ramp-line'
  | 'sws-pie-ring'
  | 'sws-pinwheel-3'
  // Modular Grid Blocks (28)
  | 'mod-double-petal'
  | 'mod-m-wave'
  | 'mod-twin-arch-tail'
  | 'mod-twin-ovals'
  | 'mod-butterfly-k'
  | 'mod-leaf-pair'
  | 'mod-chevrons-left'
  | 'mod-corner-spandrels'
  | 'mod-checker-circle'
  | 'mod-sq-donut'
  | 'mod-x-bowtie-cross'
  | 'mod-zigzag-pillar'
  | 'mod-double-b'
  | 'mod-star4-frame'
  | 'mod-pixel-diamond-frame'
  | 'mod-k-spine'
  | 'mod-pinwheel-2'
  | 'mod-stacked-tri-2'
  | 'mod-dots-2x2'
  | 'mod-diag-dot-tile'
  | 'mod-rocket-leaf'
  | 'mod-tombstone-arch'
  | 'mod-slashed-disc'
  | 'mod-quad-petals'
  | 'mod-dual-crescents'
  | 'mod-circle-diamond'
  | 'mod-quatrefoil-4'
  | 'mod-checker-diamond'
  // Bauhaus Rounded Tiles (6)
  | 'tile-teardrop-corner'
  | 'tile-quarter-round'
  | 'tile-capsule-toggle'
  | 'tile-d-pill'
  | 'tile-s-rounded-block'
  | 'tile-tall-quarter-slab'
  // Tech & Optical Vector Marks (47)
  | 'tech-hex-ribbon'
  | 'tech-woven-lattice'
  | 'tech-phyllotaxis-dots'
  | 'tech-star7-ring'
  | 'tech-circuit-maze'
  | 'tech-tri-aperture'
  | 'tech-striped-sphere'
  | 'tech-vortex-ring'
  | 'tech-eq-bars'
  | 'tech-refresh-arc'
  | 'tech-hex-link'
  | 'tech-expand-arrows'
  | 'tech-rounded-knot'
  | 'tech-diamond-arrow'
  | 'tech-s-track'
  | 'tech-ribbon-cube'
  | 'tech-bracket-cross'
  | 'tech-optical-rays16'
  | 'tech-quatrefoil-loop'
  | 'tech-corner-expand'
  | 'tech-shuriken-cross'
  | 'tech-halftone-diamond'
  | 'tech-celtic-maze'
  | 'tech-slashed-ring-ball'
  | 'tech-hex-pinwheel'
  | 'tech-chip-bars'
  | 'tech-pixel-fade'
  | 'tech-striped-cube'
  | 'tech-tri-y-prop'
  | 'tech-split-pill-ring'
  | 'tech-wire-cube'
  | 'tech-dot-sunburst'
  | 'tech-tri-shuriken'
  | 'tech-cam-aperture'
  | 'tech-n-loop'
  | 'tech-wave-globe'
  | 'tech-corner-loops'
  | 'tech-labyrinth-diamond'
  | 'tech-wavy-matrix'
  | 'tech-diag-pill-grid'
  | 'tech-maze-disc'
  | 'tech-4l-swirl'
  | 'tech-swirl-sq'
  | 'tech-corner-quads'
  | 'tech-woven-ring'
  | 'tech-4chevron-diamond'
  | 'tech-bio-knot';

export interface ExtraShapeDef {
  id: ExtraShapeId;
  label: string;
  group: 'geometric' | 'sacred' | 'swiss' | 'techmark';
}

export const EXTRA_SHAPE_DEFS: readonly ExtraShapeDef[] = [
  // Sacred / Pyramids & Spirals (26)
  { id: 'sac-tri-horiz-stripes', label: 'Striped Pyramid', group: 'sacred' },
  { id: 'sac-tri-triforce', label: 'Triforce Pyramid', group: 'sacred' },
  { id: 'sac-tri-diag-stripes', label: 'Diagonal Striped Tri', group: 'sacred' },
  { id: 'sac-tri-3d-pyramid', label: '3D Facet Pyramid', group: 'sacred' },
  { id: 'sac-tri-split-duo', label: 'Split Pyramid Duo', group: 'sacred' },
  { id: 'sac-tri-concentric-3', label: 'Concentric Triangle 3', group: 'sacred' },
  { id: 'sac-tri-6bar-pyramid', label: '6-Band Pyramid', group: 'sacred' },
  { id: 'sac-tri-outline', label: 'Hollow Triangle', group: 'sacred' },
  { id: 'sac-tri-inv-split', label: 'Split Inverted Tri', group: 'sacred' },
  { id: 'sac-pine-tree', label: 'Geometric Pine', group: 'sacred' },
  { id: 'sac-sq-concentric-frame', label: 'Concentric Frame Sq', group: 'sacred' },
  { id: 'sac-sq-bevel-frame', label: 'Bevel Picture Frame', group: 'sacred' },
  { id: 'sac-sq-circle-cutout', label: 'Square Portal Cutout', group: 'sacred' },
  { id: 'sac-sq-framed-core', label: 'Framed Core Square', group: 'sacred' },
  { id: 'sac-sq-twin-window', label: 'Twin Window Frame', group: 'sacred' },
  { id: 'sac-link-sq-circle', label: 'Interlocked Sq & Ring', group: 'sacred' },
  { id: 'sac-cube-iso-3d', label: '3D Isometric Cube', group: 'sacred' },
  { id: 'sac-circle-spiral', label: 'Spiral Bullseye Disc', group: 'sacred' },
  { id: 'sac-ring-segmented-8', label: '8-Segment Donut', group: 'sacred' },
  { id: 'sac-circle-quad-cross', label: 'Quartered Disc', group: 'sacred' },
  { id: 'sac-circle-diag-hatch', label: 'Diagonal Hatch Disc', group: 'sacred' },
  { id: 'sac-ring-double-thin', label: 'Double Orbit Ring', group: 'sacred' },
  { id: 'sac-hexagram-circle', label: 'Sacred Hexagram Disc', group: 'sacred' },
  { id: 'sac-bars-ascend-x', label: 'Ascending Bars & X', group: 'sacred' },
  { id: 'sac-bars-vertical-5', label: '5 Vertical Bars', group: 'sacred' },
  { id: 'sac-sun-micro-rays', label: 'Micro Sun Rays', group: 'sacred' },
  // Swiss Half-Tone & Grid (26)
  { id: 'sws-quad-stripe-circle', label: 'Quarter Striped Disc', group: 'swiss' },
  { id: 'sws-double-peak', label: 'Twin Asymmetric Peaks', group: 'swiss' },
  { id: 'sws-winged-stripes', label: 'Winged Stripe Notch', group: 'swiss' },
  { id: 'sws-mountain-line-solid', label: 'Wire & Solid Peaks', group: 'swiss' },
  { id: 'sws-shield-split', label: 'Split Arc Shield', group: 'swiss' },
  { id: 'sws-chevron-disc', label: 'Chevron Half-Disc', group: 'swiss' },
  { id: 'sws-tri-half-fill', label: 'Half-Filled Pyramid', group: 'swiss' },
  { id: 'sws-ripple-pyramid', label: 'Ripple Arc Pyramid', group: 'swiss' },
  { id: 'sws-ribbon-flag', label: 'Ribbon Flag Half', group: 'swiss' },
  { id: 'sws-horizon-circle', label: 'Horizon Stripe Disc', group: 'swiss' },
  { id: 'sws-half-stripe-circle', label: 'Half & Striped Disc', group: 'swiss' },
  { id: 'sws-bullseye-cross', label: 'Bullseye Crosshair', group: 'swiss' },
  { id: 'sws-diamond-half', label: 'Half-Filled Diamond', group: 'swiss' },
  { id: 'sws-chevron-shield', label: 'V-Notched Shield', group: 'swiss' },
  { id: 'sws-frame-diag-split', label: 'Diagonal Split Frame', group: 'swiss' },
  { id: 'sws-hex-c', label: 'Hex Cutout C', group: 'swiss' },
  { id: 'sws-three-quarter-cross', label: '3/4 Segmented Disc', group: 'swiss' },
  { id: 'sws-maze-circle', label: 'Swiss Orbital Seal', group: 'swiss' },
  { id: 'sws-origami-fold', label: 'Origami Pinwheel', group: 'swiss' },
  { id: 'sws-crescent-disc', label: 'Crescent & Half-Disc', group: 'swiss' },
  { id: 'sws-hash-squares', label: 'Nested Hash Squares', group: 'swiss' },
  { id: 'sws-diag-square', label: 'Diagonal Split Sq', group: 'swiss' },
  { id: 'sws-spiked-half-eye', label: 'Spiked Orbit Half', group: 'swiss' },
  { id: 'sws-ramp-line', label: 'Ramp & Parallel Line', group: 'swiss' },
  { id: 'sws-pie-ring', label: 'Pie Quadrant Ring', group: 'swiss' },
  { id: 'sws-pinwheel-3', label: '3-Blade Pinwheel', group: 'swiss' },
  // Modular Grid Blocks (28)
  { id: 'mod-double-petal', label: 'Twin Petal Shield', group: 'swiss' },
  { id: 'mod-m-wave', label: 'M-Wave Slashed Tile', group: 'swiss' },
  { id: 'mod-twin-arch-tail', label: 'Twin Arch Banner', group: 'swiss' },
  { id: 'mod-twin-ovals', label: 'Twin Stacked Ovals', group: 'swiss' },
  { id: 'mod-butterfly-k', label: 'Butterfly K-Block', group: 'swiss' },
  { id: 'mod-leaf-pair', label: 'Diagonal Leaf Pair', group: 'swiss' },
  { id: 'mod-chevrons-left', label: 'Twin Left Chevrons', group: 'swiss' },
  { id: 'mod-corner-spandrels', label: 'Concave Spandrels', group: 'swiss' },
  { id: 'mod-checker-circle', label: '2-Quad Checker Disc', group: 'swiss' },
  { id: 'mod-sq-donut', label: 'Square Donut Core', group: 'swiss' },
  { id: 'mod-x-bowtie-cross', label: 'X-Ribbon Bowtie', group: 'swiss' },
  { id: 'mod-zigzag-pillar', label: 'Zigzag Pillar', group: 'swiss' },
  { id: 'mod-double-b', label: 'Twin B-Lobes', group: 'swiss' },
  { id: 'mod-star4-frame', label: '4-Star Spandrel Frame', group: 'swiss' },
  { id: 'mod-pixel-diamond-frame', label: 'Stepped Diamond Frame', group: 'swiss' },
  { id: 'mod-k-spine', label: 'Spine & Twin Petals', group: 'swiss' },
  { id: 'mod-pinwheel-2', label: 'Dual Flip Triangles', group: 'swiss' },
  { id: 'mod-stacked-tri-2', label: 'Stacked Pyramids', group: 'swiss' },
  { id: 'mod-dots-2x2', label: '2×2 Circle Grid', group: 'swiss' },
  { id: 'mod-diag-dot-tile', label: 'Ramp & Corner Dot', group: 'swiss' },
  { id: 'mod-rocket-leaf', label: 'Orbit Leaf Icon', group: 'swiss' },
  { id: 'mod-tombstone-arch', label: 'Tombstone Arch', group: 'swiss' },
  { id: 'mod-slashed-disc', label: 'Diagonal Slashed Disc', group: 'swiss' },
  { id: 'mod-quad-petals', label: '4-Petal Flower', group: 'swiss' },
  { id: 'mod-dual-crescents', label: 'Crescent Brackets', group: 'swiss' },
  { id: 'mod-circle-diamond', label: 'Circle Diamond Seal', group: 'swiss' },
  { id: 'mod-quatrefoil-4', label: 'Quatrefoil 4-Disc', group: 'swiss' },
  { id: 'mod-checker-diamond', label: 'Checkered Diamond', group: 'swiss' },
  // Bauhaus Rounded Tiles (6)
  { id: 'tile-teardrop-corner', label: 'Teardrop Tile', group: 'geometric' },
  { id: 'tile-quarter-round', label: 'Quarter-Round Tile', group: 'geometric' },
  { id: 'tile-capsule-toggle', label: 'Toggle Arch Tile', group: 'geometric' },
  { id: 'tile-d-pill', label: 'D-Rounded Block', group: 'geometric' },
  { id: 'tile-s-rounded-block', label: 'Diagonal Leaf Tile', group: 'geometric' },
  { id: 'tile-tall-quarter-slab', label: 'Tall Quarter Slab', group: 'geometric' },
  // Tech & Optical Vector Marks (47)
  { id: 'tech-hex-ribbon', label: 'Hex Ribbon Cube', group: 'techmark' },
  { id: 'tech-woven-lattice', label: 'Woven Lattice', group: 'techmark' },
  { id: 'tech-phyllotaxis-dots', label: 'Fibonacci Dot Spiral', group: 'techmark' },
  { id: 'tech-star7-ring', label: 'Hollow 7-Point Star', group: 'techmark' },
  { id: 'tech-circuit-maze', label: 'Circuit Maze Nodes', group: 'techmark' },
  { id: 'tech-tri-aperture', label: 'Tri-Blade Aperture', group: 'techmark' },
  { id: 'tech-striped-sphere', label: 'Horizontal Pill Sphere', group: 'techmark' },
  { id: 'tech-vortex-ring', label: 'Aperture Vortex Ring', group: 'techmark' },
  { id: 'tech-eq-bars', label: '7-Bar Waveform', group: 'techmark' },
  { id: 'tech-refresh-arc', label: 'Circular Arrow Loop', group: 'techmark' },
  { id: 'tech-hex-link', label: 'Hex Chain Knot', group: 'techmark' },
  { id: 'tech-expand-arrows', label: '4-Way Expand Cross', group: 'techmark' },
  { id: 'tech-rounded-knot', label: 'Twin Rounded Knot', group: 'techmark' },
  { id: 'tech-diamond-arrow', label: 'Diamond Forward Arrow', group: 'techmark' },
  { id: 'tech-s-track', label: 'Dual S-Track Ribbon', group: 'techmark' },
  { id: 'tech-ribbon-cube', label: 'Folded X-Ribbon Knot', group: 'techmark' },
  { id: 'tech-bracket-cross', label: 'Octagonal Brackets', group: 'techmark' },
  { id: 'tech-optical-rays16', label: '16-Ray Optical Burst', group: 'techmark' },
  { id: 'tech-quatrefoil-loop', label: 'Clover Arc Loop', group: 'techmark' },
  { id: 'tech-corner-expand', label: 'Corner Arrow Stack', group: 'techmark' },
  { id: 'tech-shuriken-cross', label: '4-Blade Orbit Cross', group: 'techmark' },
  { id: 'tech-halftone-diamond', label: 'Halftone Diamond', group: 'techmark' },
  { id: 'tech-celtic-maze', label: 'Fretwork Maze Grid', group: 'techmark' },
  { id: 'tech-slashed-ring-ball', label: 'Slashed Orbit Ring', group: 'techmark' },
  { id: 'tech-hex-pinwheel', label: '6-Blade Hex Pinwheel', group: 'techmark' },
  { id: 'tech-chip-bars', label: 'Logic Chip Bars', group: 'techmark' },
  { id: 'tech-pixel-fade', label: 'Pixel Fade Matrix', group: 'techmark' },
  { id: 'tech-striped-cube', label: 'Striped Iso Cube', group: 'techmark' },
  { id: 'tech-tri-y-prop', label: 'Tri-Y Propeller', group: 'techmark' },
  { id: 'tech-split-pill-ring', label: 'Split Pill O-Ring', group: 'techmark' },
  { id: 'tech-wire-cube', label: 'Wireframe Iso Cube', group: 'techmark' },
  { id: 'tech-dot-sunburst', label: 'Radial Dot Sunburst', group: 'techmark' },
  { id: 'tech-tri-shuriken', label: '3-Blade Shuriken', group: 'techmark' },
  { id: 'tech-cam-aperture', label: '5-Blade Camera Shutter', group: 'techmark' },
  { id: 'tech-n-loop', label: 'Infinity N-Ribbon', group: 'techmark' },
  { id: 'tech-wave-globe', label: 'S-Wave Globe', group: 'techmark' },
  { id: 'tech-corner-loops', label: 'Serif Corner Frame', group: 'techmark' },
  { id: 'tech-labyrinth-diamond', label: 'Labyrinth Diamond', group: 'techmark' },
  { id: 'tech-wavy-matrix', label: 'Wavy Circuit Matrix', group: 'techmark' },
  { id: 'tech-diag-pill-grid', label: 'Diagonal Pill Hatch', group: 'techmark' },
  { id: 'tech-maze-disc', label: 'Concentric Maze Disc', group: 'techmark' },
  { id: 'tech-4l-swirl', label: '4-Bracket Swirl', group: 'techmark' },
  { id: 'tech-swirl-sq', label: 'Rounded Spiral Sq', group: 'techmark' },
  { id: 'tech-corner-quads', label: '4-Corner Quads', group: 'techmark' },
  { id: 'tech-woven-ring', label: 'Woven Orbital Halo', group: 'techmark' },
  { id: 'tech-4chevron-diamond', label: '4-Chevron Diamond', group: 'techmark' },
  { id: 'tech-bio-knot', label: 'Bio-Circuit Quatrefoil', group: 'techmark' },
] as const;

type Pt = readonly [number, number];

function addPoly(cmds: GeoUnitCmd[], pts: ReadonlyArray<Pt>) {
  for (let i = 0; i < pts.length; i++) {
    cmds.push({ op: i === 0 ? 'M' : 'L', x: pts[i][0], y: pts[i][1] });
  }
  cmds.push({ op: 'Z' });
}

function addRect(cmds: GeoUnitCmd[], x: number, y: number, w: number, h: number) {
  addPoly(cmds, [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
}

function addCircle(cmds: GeoUnitCmd[], cx: number, cy: number, r: number, steps = 40) {
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r });
  }
  cmds.push({ op: 'Z' });
}

function addOval(cmds: GeoUnitCmd[], cx: number, cy: number, rx: number, ry: number, steps = 40) {
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * rx, y: cy + Math.sin(t) * ry });
  }
  cmds.push({ op: 'Z' });
}

function addThickLine(cmds: GeoUnitCmd[], x1: number, y1: number, x2: number, y2: number, w: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w * 0.5);
  const ny = (dx / len) * (w * 0.5);
  addPoly(cmds, [
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ]);
}

function addCapsule(cmds: GeoUnitCmd[], x1: number, y1: number, x2: number, y2: number, r: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);
  const steps = 10;
  let first = true;
  for (let i = 0; i <= steps; i++) {
    const a = angle - Math.PI / 2 + (Math.PI * i) / steps;
    cmds.push({ op: first ? 'M' : 'L', x: x2 + Math.cos(a) * r, y: y2 + Math.sin(a) * r });
    first = false;
  }
  for (let i = 0; i <= steps; i++) {
    const a = angle + Math.PI / 2 + (Math.PI * i) / steps;
    cmds.push({ op: 'L', x: x1 + Math.cos(a) * r, y: y1 + Math.sin(a) * r });
  }
  cmds.push({ op: 'Z' });
}

function addRingArc(
  cmds: GeoUnitCmd[],
  cx: number,
  cy: number,
  rOut: number,
  rIn: number,
  a0: number,
  a1: number,
  steps = 28
) {
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * rOut, y: cy + Math.sin(t) * rOut });
  }
  for (let i = steps; i >= 0; i--) {
    const t = a0 + ((a1 - a0) * i) / steps;
    cmds.push({ op: 'L', x: cx + Math.cos(t) * rIn, y: cy + Math.sin(t) * rIn });
  }
  cmds.push({ op: 'Z' });
}

function addArcSector(
  cmds: GeoUnitCmd[],
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  includeCenter: boolean,
  steps = 32
) {
  if (includeCenter) cmds.push({ op: 'M', x: cx, y: cy });
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    cmds.push({ op: !includeCenter && i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r });
  }
  cmds.push({ op: 'Z' });
}

function addLeaf(cmds: GeoUnitCmd[], cx: number, cy: number, len: number, width: number, angle: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const rot = (px: number, py: number): Pt => [cx + px * c - py * s, cy + px * s + py * c];
  const p0 = rot(-len * 0.5, 0);
  const p1 = rot(len * 0.5, 0);
  const cTop = rot(0, -width);
  const cBot = rot(0, width);
  cmds.push({ op: 'M', x: p0[0], y: p0[1] });
  cmds.push({ op: 'Q', cx: cTop[0], cy: cTop[1], x: p1[0], y: p1[1] });
  cmds.push({ op: 'Q', cx: cBot[0], cy: cBot[1], x: p0[0], y: p0[1] });
  cmds.push({ op: 'Z' });
}

function addPolyFrame(cmds: GeoUnitCmd[], pts: ReadonlyArray<Pt>, innerScale: number, cx = 0, cy = 0) {
  addPoly(cmds, pts);
  addPoly(
    cmds,
    pts.map(([x, y]) => [cx + (x - cx) * innerScale, cy + (y - cy) * innerScale] as const)
  );
}

function addBauhausTile(
  cmds: GeoUnitCmd[],
  x: number,
  y: number,
  w: number,
  h: number,
  radii: readonly [number, number, number, number]
) {
  const [tl, tr, br, bl] = radii;
  const arcCorner = (cx: number, cy: number, r: number, a0: number, a1: number, steps = 14) => {
    for (let i = 1; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      cmds.push({ op: 'L', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
  };
  cmds.push({ op: 'M', x: x + tl, y });
  cmds.push({ op: 'L', x: x + w - tr, y });
  if (tr > 0) arcCorner(x + w - tr, y + tr, tr, -Math.PI / 2, 0);
  cmds.push({ op: 'L', x: x + w, y: y + h - br });
  if (br > 0) arcCorner(x + w - br, y + h - br, br, 0, Math.PI / 2);
  cmds.push({ op: 'L', x: x + bl, y: y + h });
  if (bl > 0) arcCorner(x + bl, y + h - bl, bl, Math.PI / 2, Math.PI);
  cmds.push({ op: 'L', x, y: y + tl });
  if (tl > 0) arcCorner(x + tl, y + tl, tl, Math.PI, Math.PI * 1.5);
  cmds.push({ op: 'Z' });
}

function addStarPts(cx: number, cy: number, points: number, rOut: number, rIn: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

export function buildExtraShapeCommands(id: ExtraShapeId): GeoUnitCmd[] {
  const cmds: GeoUnitCmd[] = [];
  switch (id) {
    // --- PACK A: Sacred / Striped Pyramids, Spirals & Cubes (26) ---
    case 'sac-tri-horiz-stripes': {
      const rows = 10;
      const topY = -0.88;
      const totalH = 1.76;
      const pitch = totalH / (rows * 2 - 1);
      for (let i = 0; i < rows; i++) {
        const y0 = topY + i * 2 * pitch;
        const y1 = y0 + pitch;
        const t0 = (y0 - topY) / totalH;
        const t1 = (y1 - topY) / totalH;
        const hw0 = Math.max(0.04, t0 * 0.92);
        const hw1 = Math.max(0.08, t1 * 0.92);
        addPoly(cmds, [
          [-hw0, y0],
          [hw0, y0],
          [hw1, y1],
          [-hw1, y1],
        ]);
      }
      return cmds;
    }

    case 'sac-tri-triforce': {
      addPoly(cmds, [
        [0, -0.88],
        [0.42, -0.04],
        [-0.42, -0.04],
      ]);
      addPoly(cmds, [
        [-0.46, 0.04],
        [-0.04, 0.88],
        [-0.88, 0.88],
      ]);
      addPoly(cmds, [
        [0.46, 0.04],
        [0.88, 0.88],
        [0.04, 0.88],
      ]);
      return cmds;
    }

    case 'sac-tri-diag-stripes': {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const xBase = -0.9 + t * 1.48;
        const xTop = -0.02 + t * 0.9;
        const yTop = -0.88 + t * 1.38;
        addThickLine(cmds, xBase, 0.88, xTop, yTop, 0.11);
      }
      return cmds;
    }

    case 'sac-tri-3d-pyramid': {
      const peak: Pt = [0, -0.88];
      const bl: Pt = [-0.9, 0.84];
      const br: Pt = [0.9, 0.84];
      const c: Pt = [0, 0.24];
      addPoly(cmds, [peak, [c[0] - 0.04, c[1] - 0.02], [bl[0] + 0.02, bl[1] - 0.04]]);
      addPoly(cmds, [[peak[0] + 0.04, peak[1] + 0.04], br, [c[0] + 0.04, c[1] - 0.02]]);
      addPoly(cmds, [c, [br[0] - 0.05, br[1]], [bl[0] + 0.05, bl[1]]]);
      return cmds;
    }

    case 'sac-tri-split-duo': {
      addPoly(cmds, [
        [-0.04, -0.86],
        [-0.04, 0.88],
        [-0.86, 0.88],
      ]);
      addPoly(cmds, [
        [0.03, -0.86],
        [0.86, 0.88],
        [0.03, 0.88],
      ]);
      addPoly(cmds, [
        [0.44, -0.88],
        [0.88, -0.88],
        [0.66, -0.44],
      ]);
      return cmds;
    }

    case 'sac-tri-concentric-3': {
      addPolyFrame(cmds, [
        [0, -0.9],
        [0.92, 0.84],
        [-0.92, 0.84],
      ], 0.72, 0, 0.24);
      addPolyFrame(cmds, [
        [0, -0.42],
        [0.48, 0.56],
        [-0.48, 0.56],
      ], 0.58, 0, 0.24);
      addPoly(cmds, [
        [0, -0.02],
        [0.18, 0.36],
        [-0.18, 0.36],
      ]);
      return cmds;
    }

    case 'sac-tri-6bar-pyramid': {
      const rows = 6;
      const topY = -0.86;
      const totalH = 1.72;
      const gap = 0.06;
      const bandH = (totalH - gap * (rows - 1)) / rows;
      for (let i = 0; i < rows; i++) {
        const y0 = topY + i * (bandH + gap);
        const y1 = y0 + bandH;
        const hw0 = Math.max(0.02, ((y0 - topY) / totalH) * 0.9);
        const hw1 = Math.max(0.08, ((y1 - topY) / totalH) * 0.9);
        addPoly(cmds, [
          [-hw0, y0],
          [hw0, y0],
          [hw1, y1],
          [-hw1, y1],
        ]);
      }
      return cmds;
    }

    case 'sac-tri-outline': {
      addPolyFrame(cmds, [
        [0, -0.88],
        [0.9, 0.82],
        [-0.9, 0.82],
      ], 0.74, 0, 0.25);
      return cmds;
    }

    case 'sac-tri-inv-split': {
      addPoly(cmds, [
        [-0.86, -0.82],
        [-0.03, -0.82],
        [-0.03, 0.88],
      ]);
      addPoly(cmds, [
        [0.03, -0.82],
        [0.86, -0.82],
        [0.03, 0.88],
      ]);
      return cmds;
    }

    case 'sac-pine-tree': {
      addPoly(cmds, [
        [-0.02, -0.92],
        [-0.02, -0.3],
        [-0.56, -0.18],
        [-0.32, -0.34],
        [-0.52, -0.36],
      ]);
      addPoly(cmds, [
        [0.02, -0.92],
        [0.52, -0.36],
        [0.32, -0.34],
        [0.56, -0.18],
        [0.02, -0.3],
      ]);
      addPoly(cmds, [
        [-0.02, -0.25],
        [-0.02, 0.68],
        [-0.82, 0.68],
        [-0.44, 0.24],
        [-0.68, 0.22],
      ]);
      addPoly(cmds, [
        [0.02, -0.25],
        [0.68, 0.22],
        [0.44, 0.24],
        [0.82, 0.68],
        [0.02, 0.68],
      ]);
      addRect(cmds, -0.12, 0.72, 0.24, 0.2);
      return cmds;
    }

    case 'sac-sq-concentric-frame': {
      addPolyFrame(cmds, [
        [-0.88, -0.88],
        [0.88, -0.88],
        [0.88, 0.88],
        [-0.88, 0.88],
      ], 0.78);
      addPolyFrame(cmds, [
        [-0.56, -0.56],
        [0.56, -0.56],
        [0.56, 0.56],
        [-0.56, 0.56],
      ], 0.7);
      return cmds;
    }

    case 'sac-sq-bevel-frame': {
      addPoly(cmds, [
        [-0.86, -0.88],
        [0.86, -0.88],
        [0.44, -0.46],
        [-0.44, -0.46],
      ]);
      addPoly(cmds, [
        [0.88, -0.86],
        [0.88, 0.86],
        [0.46, 0.44],
        [0.46, -0.44],
      ]);
      addPoly(cmds, [
        [0.86, 0.88],
        [-0.86, 0.88],
        [-0.44, 0.46],
        [0.44, 0.46],
      ]);
      addPoly(cmds, [
        [-0.88, 0.86],
        [-0.88, -0.86],
        [-0.46, -0.44],
        [-0.46, 0.44],
      ]);
      return cmds;
    }

    case 'sac-sq-circle-cutout': {
      addRect(cmds, -0.84, -0.84, 1.68, 1.68);
      addCircle(cmds, 0, 0, 0.5, 44);
      return cmds;
    }

    case 'sac-sq-framed-core': {
      addPolyFrame(cmds, [
        [-0.88, -0.88],
        [0.88, -0.88],
        [0.88, 0.88],
        [-0.88, 0.88],
      ], 0.7);
      addRect(cmds, -0.38, -0.38, 0.76, 0.76);
      return cmds;
    }

    case 'sac-sq-twin-window': {
      addPolyFrame(cmds, [
        [-0.9, -0.68],
        [-0.04, -0.68],
        [-0.04, 0.68],
        [-0.9, 0.68],
      ], 0.66, -0.47, 0);
      addPolyFrame(cmds, [
        [0.04, -0.68],
        [0.9, -0.68],
        [0.9, 0.68],
        [0.04, 0.68],
      ], 0.66, 0.47, 0);
      return cmds;
    }

    case 'sac-link-sq-circle': {
      addPolyFrame(cmds, [
        [-0.92, -0.62],
        [0.24, -0.62],
        [0.24, 0.62],
        [-0.92, 0.62],
      ], 0.68, -0.34, 0);
      addRingArc(cmds, 0.28, 0, 0.66, 0.46, -Math.PI * 0.72, Math.PI * 0.72, 32);
      return cmds;
    }

    case 'sac-cube-iso-3d': {
      addPoly(cmds, [
        [0, -0.9],
        [0.78, -0.44],
        [0, 0],
        [-0.78, -0.44],
      ]);
      addPoly(cmds, [
        [-0.82, -0.38],
        [-0.03, 0.06],
        [-0.03, 0.9],
        [-0.82, 0.44],
      ]);
      addPoly(cmds, [
        [0.82, -0.38],
        [0.82, 0.44],
        [0.03, 0.9],
        [0.03, 0.06],
      ]);
      return cmds;
    }

    case 'sac-circle-spiral': {
      for (let i = 0; i < 6; i++) {
        const rO = 0.9 - i * 0.125;
        const rI = rO - 0.065;
        addCircle(cmds, 0, 0, rO, 40);
        addCircle(cmds, 0, 0, Math.max(0.06, rI), 36);
      }
      return cmds;
    }

    case 'sac-ring-segmented-8': {
      const gap = 0.04;
      for (let i = 0; i < 8; i++) {
        const a0 = (i * Math.PI * 2) / 8 + gap;
        const a1 = ((i + 1) * Math.PI * 2) / 8 - gap;
        addRingArc(cmds, 0, 0, 0.9, 0.48, a0, a1, 14);
      }
      return cmds;
    }

    case 'sac-circle-quad-cross': {
      const g = 0.03;
      addArcSector(cmds, -g, -g, 0.86, Math.PI, Math.PI * 1.5, true, 24);
      addArcSector(cmds, g, -g, 0.86, Math.PI * 1.5, Math.PI * 2, true, 24);
      addArcSector(cmds, g, g, 0.86, 0, Math.PI * 0.5, true, 24);
      addArcSector(cmds, -g, g, 0.86, Math.PI * 0.5, Math.PI, true, 24);
      return cmds;
    }

    case 'sac-circle-diag-hatch': {
      const count = 9;
      for (let i = 0; i < count; i++) {
        const offset = -0.82 + (i / (count - 1)) * 1.64;
        const halfChord = Math.sqrt(Math.max(0.04, 0.92 * 0.92 - offset * offset));
        const angle = -Math.PI / 4;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const px = -s * offset;
        const py = c * offset;
        addCapsule(
          cmds,
          px - c * halfChord * 0.92,
          py - s * halfChord * 0.92,
          px + c * halfChord * 0.92,
          py + s * halfChord * 0.92,
          0.042
        );
      }
      return cmds;
    }

    case 'sac-ring-double-thin': {
      addCircle(cmds, 0, 0, 0.9, 48);
      addCircle(cmds, 0, 0, 0.8, 44);
      addCircle(cmds, 0, 0, 0.68, 44);
      addCircle(cmds, 0, 0, 0.58, 40);
      return cmds;
    }

    case 'sac-hexagram-circle': {
      addCircle(cmds, 0, 0, 0.86, 48);
      addCircle(cmds, 0, 0, 0.76, 44);
      addPolyFrame(cmds, [
        [0, -0.81],
        [0.7, 0.41],
        [-0.7, 0.41],
      ], 0.84, 0, 0);
      addPolyFrame(cmds, [
        [0, 0.81],
        [0.7, -0.41],
        [-0.7, -0.41],
      ], 0.84, 0, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        addCircle(cmds, Math.cos(a) * 0.81, Math.sin(a) * 0.81, 0.08, 16);
      }
      return cmds;
    }

    case 'sac-bars-ascend-x': {
      addRect(cmds, -0.82, -0.48, 0.42, 0.42);
      addThickLine(cmds, -0.74, -0.4, -0.48, -0.14, 0.06);
      addThickLine(cmds, -0.48, -0.4, -0.74, -0.14, 0.06);
      addRect(cmds, -0.82, 0.2, 0.42, 0.68);
      addRect(cmds, -0.22, -0.24, 0.42, 1.12);
      addRect(cmds, 0.38, -0.86, 0.42, 1.74);
      return cmds;
    }

    case 'sac-bars-vertical-5': {
      const heights = [0.76, 1.24, 1.72, 1.38, 0.92];
      for (let i = 0; i < 5; i++) {
        const h = heights[i];
        const x = -0.72 + i * 0.32;
        addCapsule(cmds, x, 0.88 - h, x, 0.88, 0.065);
      }
      return cmds;
    }

    case 'sac-sun-micro-rays': {
      addCircle(cmds, 0, 0, 0.4, 32);
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        addCapsule(cmds, Math.cos(a) * 0.58, Math.sin(a) * 0.58, Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0.045);
      }
      return cmds;
    }

    // --- PACK B: Swiss Half-Tone & Grid Marks (26) ---
    case 'sws-quad-stripe-circle': {
      const g = 0.04;
      addArcSector(cmds, g, -g, 0.86, Math.PI * 1.5, Math.PI * 2, true, 22);
      addArcSector(cmds, g, g, 0.86, 0, Math.PI * 0.5, true, 22);
      addArcSector(cmds, -g, g, 0.86, Math.PI * 0.5, Math.PI, true, 22);
      for (let i = 0; i < 4; i++) {
        const y = -0.12 - i * 0.19;
        const w = Math.sqrt(Math.max(0.02, 0.84 * 0.84 - y * y));
        addRect(cmds, -w, y - 0.05, w - g, 0.09);
      }
      return cmds;
    }

    case 'sws-double-peak': {
      addPoly(cmds, [
        [-0.88, 0.86],
        [-0.12, -0.88],
        [0.08, 0.14],
        [0.52, -0.18],
        [0.88, 0.86],
      ]);
      return cmds;
    }

    case 'sws-winged-stripes': {
      addPoly(cmds, [
        [0.06, -0.34],
        [0.88, -0.86],
        [0.88, 0.86],
        [0.06, 0.34],
      ]);
      addPoly(cmds, [
        [-0.86, 0.86],
        [-0.02, 0.42],
        [-0.02, 0.86],
      ]);
      addArcSector(cmds, 0, -0.38, 0.5, Math.PI, Math.PI * 1.5, true, 16);
      for (let i = 0; i < 4; i++) {
        addRect(cmds, -0.78 + i * 0.08, -0.26 + i * 0.18, 0.65 - i * 0.1, 0.075);
      }
      return cmds;
    }

    case 'sws-mountain-line-solid': {
      addPoly(cmds, [
        [0.04, -0.88],
        [0.88, 0.86],
        [0.04, 0.86],
      ]);
      addThickLine(cmds, -0.9, 0.84, -0.36, -0.18, 0.08);
      addThickLine(cmds, -0.36, -0.18, 0.02, 0.48, 0.08);
      addThickLine(cmds, -0.68, 0.84, -0.36, 0.18, 0.08);
      addThickLine(cmds, -0.36, 0.18, -0.06, 0.72, 0.08);
      return cmds;
    }

    case 'sws-shield-split': {
      addPoly(cmds, [
        [-0.02, -0.88],
        [-0.02, 0.88],
        [-0.84, 0.56],
      ]);
      addRingArc(cmds, -0.02, 0, 0.88, 0.78, -Math.PI / 2, Math.PI / 2, 28);
      return cmds;
    }

    case 'sws-chevron-disc': {
      addArcSector(cmds, 0, 0, 0.88, -Math.PI / 2, Math.PI / 2, false, 32);
      for (let i = 0; i < 4; i++) {
        const off = i * 0.18;
        addThickLine(cmds, -0.14 - off, -0.72 + off * 0.75, -0.84 + off * 0.35, 0, 0.07);
        addThickLine(cmds, -0.84 + off * 0.35, 0, -0.14 - off, 0.72 - off * 0.75, 0.07);
      }
      return cmds;
    }

    case 'sws-tri-half-fill': {
      addPoly(cmds, [
        [0, -0.88],
        [0, 0.88],
        [-0.88, 0.88],
      ]);
      addPoly(cmds, [
        [0, -0.88],
        [0.88, 0.88],
        [0, 0.88],
      ]);
      addPoly(cmds, [
        [0.09, -0.52],
        [0.72, 0.78],
        [0.09, 0.78],
      ]);
      return cmds;
    }

    case 'sws-ripple-pyramid': {
      addPoly(cmds, [
        [-0.14, -0.86],
        [0.64, 0.88],
        [-0.9, 0.88],
      ]);
      for (let i = 0; i < 5; i++) {
        const r = 0.22 + i * 0.11;
        addRingArc(cmds, -0.14, 0.62, r, r - 0.055, -Math.PI * 0.72, -Math.PI * 0.28, 16);
      }
      addPoly(cmds, [
        [0.42, -0.8],
        [0.88, -0.8],
        [0.88, -0.14],
      ]);
      return cmds;
    }

    case 'sws-ribbon-flag': {
      addPoly(cmds, [
        [-0.64, -0.66],
        [0.24, -0.88],
        [0.24, 0.88],
        [-0.2, 0.68],
        [-0.64, 0.88],
      ]);
      return cmds;
    }

    case 'sws-horizon-circle': {
      addCircle(cmds, 0, 0, 0.88, 48);
      addCircle(cmds, 0, 0, 0.78, 44);
      addArcSector(cmds, 0, 0, 0.84, Math.PI * 0.5, Math.PI, true, 24);
      for (let i = 0; i < 5; i++) {
        const y = 0.1 + i * 0.14;
        const w = Math.sqrt(Math.max(0.02, 0.78 * 0.78 - y * y));
        addThickLine(cmds, 0.04, y + 0.1, w, y - 0.05, 0.06);
      }
      addRect(cmds, -0.86, -0.04, 1.72, 0.08);
      return cmds;
    }

    case 'sws-half-stripe-circle': {
      addArcSector(cmds, -0.04, 0, 0.88, Math.PI / 2, Math.PI * 1.5, false, 32);
      const count = 9;
      for (let i = 0; i < count; i++) {
        const y = -0.78 + (i / (count - 1)) * 1.56;
        const w = Math.sqrt(Math.max(0.02, 0.88 * 0.88 - y * y));
        addRect(cmds, 0.04, y - 0.04, w - 0.04, 0.08);
      }
      return cmds;
    }

    case 'sws-bullseye-cross': {
      addCircle(cmds, 0, 0, 0.9, 48);
      addCircle(cmds, 0, 0, 0.8, 44);
      addCircle(cmds, 0, 0, 0.56, 40);
      addCircle(cmds, 0, 0, 0.46, 36);
      addRect(cmds, -0.04, -0.88, 0.08, 1.76);
      addRect(cmds, -0.88, -0.04, 1.76, 0.08);
      return cmds;
    }

    case 'sws-diamond-half': {
      addPoly(cmds, [
        [0, -0.9],
        [0, 0.9],
        [-0.9, 0],
      ]);
      addPoly(cmds, [
        [0, -0.9],
        [0.9, 0],
        [0, 0.9],
      ]);
      addPoly(cmds, [
        [0.08, -0.74],
        [0.76, 0],
        [0.08, 0.74],
      ]);
      return cmds;
    }

    case 'sws-chevron-shield': {
      addPoly(cmds, [
        [-0.86, -0.86],
        [0, -0.44],
        [0.86, -0.86],
        [0.86, 0.44],
        [0, 0.88],
        [-0.86, 0.44],
      ]);
      return cmds;
    }

    case 'sws-frame-diag-split': {
      addPolyFrame(cmds, [
        [-0.88, -0.88],
        [0.88, -0.88],
        [0.88, 0.88],
        [-0.88, 0.88],
      ], 0.82);
      addPoly(cmds, [
        [-0.64, -0.64],
        [0.64, 0.64],
        [-0.64, 0.64],
      ]);
      addPoly(cmds, [
        [0.18, -0.64],
        [0.64, -0.64],
        [0.64, -0.18],
      ]);
      return cmds;
    }

    case 'sws-hex-c': {
      addPoly(cmds, [
        [0, -0.9],
        [0.78, -0.44],
        [0.24, -0.12],
        [0.02, -0.24],
        [-0.02, 0.02],
        [0.78, 0.46],
        [0, 0.9],
        [-0.78, 0.46],
        [-0.78, -0.44],
      ]);
      return cmds;
    }

    case 'sws-three-quarter-cross': {
      const g = 0.04;
      addArcSector(cmds, -g, -g, 0.86, Math.PI, Math.PI * 1.5, true, 24);
      addArcSector(cmds, g, g, 0.86, 0, Math.PI * 0.5, true, 24);
      addArcSector(cmds, -g, g, 0.86, Math.PI * 0.5, Math.PI, true, 24);
      return cmds;
    }

    case 'sws-maze-circle': {
      addCircle(cmds, 0, 0, 0.9, 48);
      addCircle(cmds, 0, 0, 0.76, 44);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const pts: Pt[] = [];
        for (let k = 0; k < 28; k++) {
          const t = (k / 28) * Math.PI * 2;
          const lx = Math.cos(t) * 0.62;
          const ly = Math.sin(t) * 0.28;
          pts.push([lx * c - ly * s, lx * s + ly * c]);
        }
        addPolyFrame(cmds, pts, 0.78);
      }
      return cmds;
    }

    case 'sws-origami-fold': {
      addPoly(cmds, [
        [-0.86, -0.86],
        [-0.22, -0.86],
        [-0.54, -0.52],
      ]);
      addPoly(cmds, [
        [0.02, -0.1],
        [0.86, -0.86],
        [0.86, -0.1],
      ]);
      addPoly(cmds, [
        [-0.86, -0.1],
        [0, -0.1],
        [0, 0.88],
      ]);
      addPolyFrame(cmds, [
        [0.02, -0.08],
        [0.86, -0.08],
        [0.02, 0.88],
      ], 0.68, 0.3, 0.24);
      return cmds;
    }

    case 'sws-crescent-disc': {
      addArcSector(cmds, 0, 0, 0.88, -Math.PI / 2, Math.PI / 2, false, 32);
      addRingArc(cmds, 0, 0, 0.88, 0.72, Math.PI / 2, Math.PI * 1.5, 32);
      return cmds;
    }

    case 'sws-hash-squares': {
      for (let i = 0; i < 4; i++) {
        const r = 0.84 - i * 0.18;
        addPolyFrame(cmds, [
          [-r, -r],
          [r, -r],
          [r, r],
          [-r, r],
        ], (r - 0.07) / r);
      }
      addRect(cmds, -0.04, -0.94, 0.08, 1.88);
      addRect(cmds, -0.94, -0.04, 1.88, 0.08);
      return cmds;
    }

    case 'sws-diag-square': {
      addPolyFrame(cmds, [
        [-0.88, -0.88],
        [0.88, -0.88],
        [0.88, 0.88],
        [-0.88, 0.88],
      ], 0.86);
      addPoly(cmds, [
        [0.88, -0.88],
        [0.88, 0.88],
        [-0.88, 0.88],
      ]);
      addRect(cmds, -0.16, -0.84, 0.12, 0.56);
      return cmds;
    }

    case 'sws-spiked-half-eye': {
      addArcSector(cmds, 0, 0, 0.78, -Math.PI / 2, Math.PI / 2, false, 28);
      addRingArc(cmds, 0, 0, 0.78, 0.64, Math.PI / 2, Math.PI * 1.5, 28);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        addPoly(cmds, [
          [c * 0.94, s * 0.94],
          [c * 0.72 - s * 0.14, s * 0.72 + c * 0.14],
          [c * 0.72 + s * 0.14, s * 0.72 - c * 0.14],
        ]);
      }
      return cmds;
    }

    case 'sws-ramp-line': {
      addPoly(cmds, [
        [0.88, -0.44],
        [0.88, 0.84],
        [-0.84, 0.84],
      ]);
      addThickLine(cmds, -0.88, 0.54, 0.88, -0.76, 0.08);
      return cmds;
    }

    case 'sws-pie-ring': {
      addCircle(cmds, 0, 0, 0.88, 48);
      addArcSector(cmds, 0.04, -0.04, 0.74, -Math.PI / 2, 0, true, 20);
      return cmds;
    }

    case 'sws-pinwheel-3': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const a1 = a + 0.55;
        const a2 = a - 0.55;
        addPoly(cmds, [
          [0, 0],
          [Math.cos(a1) * 0.9, Math.sin(a1) * 0.9],
          [Math.cos(a2) * 0.9, Math.sin(a2) * 0.9],
        ]);
      }
      return cmds;
    }

    // --- PACK C: Modular Grid Blocks (28) ---
    case 'mod-double-petal': {
      addBauhausTile(cmds, -0.84, -0.84, 1.68, 0.84, [0, 0.84, 0.42, 0.42]);
      addBauhausTile(cmds, -0.84, 0, 1.68, 0.84, [0.42, 0.42, 0.84, 0]);
      return cmds;
    }

    case 'mod-m-wave': {
      addPoly(cmds, [
        [-0.86, -0.86],
        [-0.14, -0.86],
        [0.24, -0.2],
        [0.86, -0.86],
        [0.86, 0.14],
        [0.02, 0.86],
        [-0.86, 0.86],
      ]);
      addPoly(cmds, [
        [0.86, 0.36],
        [0.86, 0.86],
        [0.36, 0.86],
      ]);
      return cmds;
    }

    case 'mod-twin-arch-tail': {
      cmds.push({ op: 'M', x: -0.84, y: -0.84 });
      cmds.push({ op: 'L', x: 0.84, y: -0.84 });
      cmds.push({ op: 'L', x: 0.84, y: 0.84 });
      cmds.push({ op: 'Q', cx: 0.35, cy: 0.84, x: 0, y: 0.12 });
      cmds.push({ op: 'Q', cx: -0.35, cy: 0.84, x: -0.84, y: 0.84 });
      cmds.push({ op: 'Z' });
      return cmds;
    }

    case 'mod-twin-ovals': {
      addOval(cmds, 0, -0.44, 0.88, 0.38, 36);
      addOval(cmds, 0, 0.44, 0.88, 0.38, 36);
      return cmds;
    }

    case 'mod-butterfly-k': {
      addPoly(cmds, [
        [-0.86, -0.84],
        [0.04, 0],
        [-0.86, 0.84],
      ]);
      addArcSector(cmds, 0.04, -0.42, 0.42, -Math.PI / 2, Math.PI / 2, false, 20);
      addArcSector(cmds, 0.04, 0.42, 0.42, -Math.PI / 2, Math.PI / 2, false, 20);
      return cmds;
    }

    case 'mod-leaf-pair': {
      addLeaf(cmds, -0.42, 0.42, 1.15, 0.34, Math.PI * 0.25);
      addLeaf(cmds, 0.42, 0.42, 1.15, 0.34, -Math.PI * 0.25);
      addLeaf(cmds, -0.42, -0.42, 1.15, 0.34, -Math.PI * 0.25);
      return cmds;
    }

    case 'mod-chevrons-left': {
      addPoly(cmds, [
        [-0.04, -0.84],
        [-0.04, 0.84],
        [-0.88, 0],
      ]);
      addPoly(cmds, [
        [0.88, -0.84],
        [0.88, 0.84],
        [0.04, 0],
      ]);
      return cmds;
    }

    case 'mod-corner-spandrels': {
      addRect(cmds, -0.86, -0.86, 1.72, 1.72);
      addCircle(cmds, 0, 0, 0.9, 48);
      return cmds;
    }

    case 'mod-checker-circle': {
      addArcSector(cmds, 0, 0, 0.88, -Math.PI / 2, 0, true, 24);
      addArcSector(cmds, 0, 0, 0.88, Math.PI / 2, Math.PI, true, 24);
      return cmds;
    }

    case 'mod-sq-donut': {
      addRect(cmds, -0.86, -0.86, 1.72, 1.72);
      addCircle(cmds, 0, 0, 0.72, 44);
      addCircle(cmds, 0, 0, 0.42, 36);
      return cmds;
    }

    case 'mod-x-bowtie-cross': {
      addThickLine(cmds, -0.84, -0.84, 0.84, 0.84, 0.14);
      addThickLine(cmds, 0.84, -0.84, -0.84, 0.84, 0.14);
      addPoly(cmds, [
        [-0.84, 0.84],
        [0, 0],
        [-0.84, 0],
      ]);
      addPoly(cmds, [
        [0.84, 0.84],
        [0, 0],
        [0.84, 0],
      ]);
      return cmds;
    }

    case 'mod-zigzag-pillar': {
      addPoly(cmds, [
        [-0.82, -0.86],
        [0.82, -0.86],
        [0.24, -0.44],
        [0.82, 0],
        [0.24, 0.44],
        [0.82, 0.86],
        [-0.82, 0.86],
        [-0.24, 0.44],
        [-0.82, 0],
        [-0.24, -0.44],
      ]);
      return cmds;
    }

    case 'mod-double-b': {
      addArcSector(cmds, -0.86, -0.42, 0.42, -Math.PI / 2, Math.PI / 2, false, 18);
      addArcSector(cmds, -0.86, 0.42, 0.42, -Math.PI / 2, Math.PI / 2, false, 18);
      addArcSector(cmds, 0.04, -0.42, 0.42, -Math.PI / 2, Math.PI / 2, false, 18);
      addArcSector(cmds, 0.04, 0.42, 0.42, -Math.PI / 2, Math.PI / 2, false, 18);
      return cmds;
    }

    case 'mod-star4-frame': {
      addRect(cmds, -0.86, -0.86, 1.72, 1.72);
      addCircle(cmds, -0.43, -0.43, 0.43, 24);
      addCircle(cmds, 0.43, -0.43, 0.43, 24);
      addCircle(cmds, 0.43, 0.43, 0.43, 24);
      addCircle(cmds, -0.43, 0.43, 0.43, 24);
      addPoly(cmds, [
        [0, -0.42],
        [0.42, 0],
        [0, 0.42],
        [-0.42, 0],
      ]);
      return cmds;
    }

    case 'mod-pixel-diamond-frame': {
      addRect(cmds, -0.52, -0.88, 1.04, 0.24);
      addRect(cmds, -0.52, 0.64, 1.04, 0.24);
      addRect(cmds, -0.88, -0.52, 0.24, 1.04);
      addRect(cmds, 0.64, -0.52, 0.24, 1.04);
      addPoly(cmds, [
        [0, -0.54],
        [0.54, 0],
        [0, 0.54],
        [-0.54, 0],
      ]);
      return cmds;
    }

    case 'mod-k-spine': {
      addRect(cmds, -0.84, -0.84, 0.24, 1.68);
      addLeaf(cmds, 0.2, -0.34, 1.1, 0.34, -Math.PI * 0.25);
      addLeaf(cmds, 0.2, 0.34, 1.1, 0.34, Math.PI * 0.25);
      return cmds;
    }

    case 'mod-pinwheel-2': {
      addPoly(cmds, [
        [-0.04, -0.86],
        [0.86, 0],
        [-0.04, 0],
      ]);
      addPoly(cmds, [
        [0.04, 0.86],
        [-0.86, 0],
        [0.04, 0],
      ]);
      return cmds;
    }

    case 'mod-stacked-tri-2': {
      addPoly(cmds, [
        [0, -0.86],
        [0.84, -0.02],
        [-0.84, -0.02],
      ]);
      addPoly(cmds, [
        [0, 0.02],
        [0.84, 0.86],
        [-0.84, 0.86],
      ]);
      return cmds;
    }

    case 'mod-dots-2x2': {
      addCircle(cmds, -0.44, -0.44, 0.38, 28);
      addCircle(cmds, 0.44, -0.44, 0.38, 28);
      addCircle(cmds, -0.44, 0.44, 0.38, 28);
      addCircle(cmds, 0.44, 0.44, 0.38, 28);
      return cmds;
    }

    case 'mod-diag-dot-tile': {
      addPoly(cmds, [
        [0.86, -0.86],
        [0.86, 0.86],
        [-0.86, 0.86],
      ]);
      addCircle(cmds, -0.44, -0.44, 0.38, 28);
      return cmds;
    }

    case 'mod-rocket-leaf': {
      addCircle(cmds, 0, -0.48, 0.34, 28);
      addLeaf(cmds, -0.36, 0.32, 1.05, 0.28, -Math.PI * 0.28);
      addLeaf(cmds, 0.36, 0.32, 1.05, 0.28, Math.PI * 0.28);
      return cmds;
    }

    case 'mod-tombstone-arch': {
      addBauhausTile(cmds, -0.78, -0.86, 1.56, 1.72, [0.78, 0.78, 0, 0]);
      return cmds;
    }

    case 'mod-slashed-disc': {
      addCircle(cmds, 0, 0, 0.88, 48);
      addThickLine(cmds, -0.95, 0.95, 0.95, -0.95, 0.34);
      return cmds;
    }

    case 'mod-quad-petals': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addLeaf(cmds, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.96, 0.28, a);
      }
      return cmds;
    }

    case 'mod-dual-crescents': {
      addArcSector(cmds, -0.14, 0, 0.88, Math.PI * 0.62, Math.PI * 1.38, false, 24);
      addArcSector(cmds, 0.14, 0, 0.88, -Math.PI * 0.38, Math.PI * 0.38, false, 24);
      addCircle(cmds, 0, 0, 0.56, 36);
      return cmds;
    }

    case 'mod-circle-diamond': {
      addCircle(cmds, 0, 0, 0.88, 48);
      addCircle(cmds, 0, 0, 0.78, 44);
      addPoly(cmds, [
        [0, -0.78],
        [0.78, 0],
        [0, 0.78],
        [-0.78, 0],
      ]);
      return cmds;
    }

    case 'mod-quatrefoil-4': {
      addCircle(cmds, -0.36, -0.36, 0.52, 28);
      addCircle(cmds, 0.36, -0.36, 0.52, 28);
      addCircle(cmds, 0.36, 0.36, 0.52, 28);
      addCircle(cmds, -0.36, 0.36, 0.52, 28);
      return cmds;
    }

    case 'mod-checker-diamond': {
      addPoly(cmds, [
        [0, -0.9],
        [0.45, -0.45],
        [0, 0],
        [-0.45, -0.45],
      ]);
      addPoly(cmds, [
        [0.45, 0.45],
        [0.9, 0],
        [0.45, -0.45],
        [0, 0],
      ]);
      addPoly(cmds, [
        [-0.45, 0.45],
        [0, 0],
        [-0.45, -0.45],
        [-0.9, 0],
      ]);
      addPoly(cmds, [
        [0, 0.9],
        [-0.45, 0.45],
        [0, 0],
        [0.45, 0.45],
      ]);
      return cmds;
    }

    // --- PACK D: Bauhaus Rounded Tiles (6) ---
    case 'tile-teardrop-corner': {
      addBauhausTile(cmds, -0.84, -0.84, 1.68, 1.68, [0.84, 0.84, 0, 0.84]);
      return cmds;
    }

    case 'tile-quarter-round': {
      addBauhausTile(cmds, -0.84, -0.84, 1.68, 1.68, [0, 1.64, 0, 0]);
      return cmds;
    }

    case 'tile-capsule-toggle': {
      addBauhausTile(cmds, -0.92, -0.62, 1.84, 1.24, [0.62, 0.62, 0.62, 0]);
      addCircle(cmds, 0.3, 0, 0.46, 36);
      return cmds;
    }

    case 'tile-d-pill': {
      addBauhausTile(cmds, -0.84, -0.84, 1.68, 1.68, [0, 0.84, 0.84, 0]);
      return cmds;
    }

    case 'tile-s-rounded-block': {
      addBauhausTile(cmds, -0.84, -0.84, 1.68, 1.68, [0.84, 0, 0.84, 0]);
      return cmds;
    }

    case 'tile-tall-quarter-slab': {
      addBauhausTile(cmds, -0.58, -0.9, 1.16, 1.8, [0, 1.12, 0, 0]);
      return cmds;
    }

    // --- PACK E: Tech & Optical Vector Marks (47) ---
    case 'tech-hex-ribbon': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(-0.74, -0.34), rot(0.32, -0.86), rot(0.56, -0.64), rot(-0.5, -0.12)]);
        addPoly(cmds, [rot(-0.74, -0.02), rot(0.68, -0.44), rot(0.76, -0.2), rot(-0.66, 0.22)]);
      }
      return cmds;
    }

    case 'tech-woven-lattice': {
      for (let i = -2; i <= 2; i++) {
        addThickLine(cmds, -0.82 + i * 0.26, -0.54 + Math.abs(i) * 0.1, 0.54 - Math.abs(i) * 0.1 + i * 0.26, 0.82, 0.1);
        addThickLine(cmds, -0.82 + i * 0.26, 0.54 - Math.abs(i) * 0.1, 0.54 - Math.abs(i) * 0.1 + i * 0.26, -0.82, 0.1);
      }
      return cmds;
    }

    case 'tech-phyllotaxis-dots': {
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 1; i <= 54; i++) {
        const r = Math.sqrt(i / 54) * 0.86;
        const a = i * golden;
        const dotR = 0.026 + 0.03 * (1 - Math.abs(r - 0.45));
        addCircle(cmds, Math.cos(a) * r, Math.sin(a) * r, dotR, 12);
      }
      return cmds;
    }

    case 'tech-star7-ring': {
      addPolyFrame(cmds, addStarPts(0, 0, 7, 0.92, 0.52), 0.54);
      return cmds;
    }

    case 'tech-circuit-maze': {
      const coords = [-0.66, -0.22, 0.22, 0.66];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 2 === 0 || (r === 1 && c === 2)) {
            addCircle(cmds, coords[c], coords[r], 0.12, 16);
          }
        }
      }
      addCapsule(cmds, -0.66, -0.66, 0.22, -0.66, 0.1);
      addCapsule(cmds, 0.22, -0.66, 0.22, 0.22, 0.1);
      addCapsule(cmds, -0.22, -0.22, -0.22, 0.66, 0.1);
      addCapsule(cmds, -0.22, 0.22, 0.66, 0.22, 0.1);
      addCapsule(cmds, 0.22, 0.66, 0.66, 0.66, 0.1);
      return cmds;
    }

    case 'tech-tri-aperture': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(-0.56, -0.84), rot(0.32, -0.84), rot(0.76, -0.2), rot(-0.24, -0.2)]);
      }
      return cmds;
    }

    case 'tech-striped-sphere': {
      const bars = 9;
      for (let i = 0; i < bars; i++) {
        const y = -0.8 + (i / (bars - 1)) * 1.6;
        const hw = Math.sqrt(Math.max(0.02, 0.88 * 0.88 - y * y));
        addCapsule(cmds, -hw, y, hw, y, 0.052);
      }
      return cmds;
    }

    case 'tech-vortex-ring': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        addRingArc(cmds, Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.84, 0.62, a, a + Math.PI * 0.82, 24);
      }
      return cmds;
    }

    case 'tech-eq-bars': {
      const heights = [0.36, 0.88, 1.44, 1.66, 1.44, 0.88, 0.36];
      for (let i = 0; i < 7; i++) {
        const x = -0.72 + i * 0.24;
        const hh = heights[i] * 0.5;
        addCapsule(cmds, x, -hh, x, hh, 0.08);
      }
      return cmds;
    }

    case 'tech-refresh-arc': {
      addRingArc(cmds, 0, 0.04, 0.82, 0.62, Math.PI * 1.68, Math.PI * 3.32, 36);
      addPoly(cmds, [
        [0.74, -0.78],
        [0.74, -0.22],
        [0.18, -0.78],
      ]);
      return cmds;
    }

    case 'tech-hex-link': {
      addPolyFrame(cmds, [
        [-0.24, -0.88],
        [0.64, -0.38],
        [0.64, 0.52],
        [-0.24, 0.86],
        [-0.64, 0.44],
        [-0.64, -0.44],
      ], 0.72, 0, 0);
      addThickLine(cmds, -0.24, -0.42, 0.24, 0.42, 0.14);
      return cmds;
    }

    case 'tech-expand-arrows': {
      addRect(cmds, -0.22, -0.68, 0.44, 1.36);
      addRect(cmds, -0.68, -0.22, 1.36, 0.44);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(0.88, 0), rot(0.38, -0.42), rot(0.38, 0.42)]);
      }
      return cmds;
    }

    case 'tech-rounded-knot': {
      for (let k = 0; k < 2; k++) {
        const a = k === 0 ? 0 : Math.PI / 4;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const pts: Pt[] = [];
        for (let i = 0; i < 36; i++) {
          const t = (i / 36) * Math.PI * 2;
          const sq = 0.72 / Math.pow(Math.pow(Math.abs(Math.cos(t)), 3.5) + Math.pow(Math.abs(Math.sin(t)), 3.5), 1 / 3.5);
          const lx = Math.cos(t) * sq;
          const ly = Math.sin(t) * sq;
          pts.push([lx * c - ly * s, lx * s + ly * c]);
        }
        addPolyFrame(cmds, pts, 0.8);
      }
      return cmds;
    }

    case 'tech-diamond-arrow': {
      addPoly(cmds, [
        [-0.1, -0.88],
        [-0.92, 0],
        [-0.1, 0.88],
        [0.06, 0.72],
        [-0.6, 0],
        [0.06, -0.72],
      ]);
      addPoly(cmds, [
        [0.14, -0.88],
        [0.92, 0],
        [0.14, 0.88],
        [-0.02, 0.72],
        [0.6, 0],
        [-0.02, -0.72],
      ]);
      addRect(cmds, -0.4, -0.1, 0.9, 0.2);
      return cmds;
    }

    case 'tech-s-track': {
      addRingArc(cmds, -0.2, -0.34, 0.56, 0.36, Math.PI * 0.5, Math.PI * 1.65, 24);
      addRingArc(cmds, 0.2, 0.34, 0.56, 0.36, -Math.PI * 0.5, Math.PI * 0.65, 24);
      addRect(cmds, -0.22, -0.9, 0.74, 0.2);
      addRect(cmds, -0.52, 0.7, 0.74, 0.2);
      addRect(cmds, -0.22, -0.1, 0.44, 0.2);
      return cmds;
    }

    case 'tech-ribbon-cube': {
      addPoly(cmds, [
        [-0.78, -0.44],
        [0, -0.88],
        [0.78, -0.44],
        [0.52, -0.28],
        [0, -0.58],
        [-0.52, -0.28],
      ]);
      addPoly(cmds, [
        [-0.78, -0.32],
        [-0.78, 0.44],
        [-0.06, 0.86],
        [-0.06, 0.08],
      ]);
      addPoly(cmds, [
        [0.78, -0.32],
        [0.78, 0.44],
        [0.06, 0.86],
        [0.06, 0.08],
      ]);
      return cmds;
    }

    case 'tech-bracket-cross': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [
          rot(-0.34, -0.86),
          rot(0.34, -0.86),
          rot(0.54, -0.66),
          rot(0.28, -0.4),
          rot(-0.28, -0.4),
          rot(-0.54, -0.66),
        ]);
      }
      addCircle(cmds, 0, 0, 0.28, 24);
      return cmds;
    }

    case 'tech-optical-rays16': {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const da = 0.095;
        addPoly(cmds, [
          [Math.cos(a - da * 0.45) * 0.26, Math.sin(a - da * 0.45) * 0.26],
          [Math.cos(a - da) * 0.9, Math.sin(a - da) * 0.9],
          [Math.cos(a + da) * 0.9, Math.sin(a + da) * 0.9],
          [Math.cos(a + da * 0.45) * 0.26, Math.sin(a + da * 0.45) * 0.26],
        ]);
      }
      return cmds;
    }

    case 'tech-quatrefoil-loop': {
      const centers: Pt[] = [
        [-0.4, -0.4],
        [0.4, -0.4],
        [0.4, 0.4],
        [-0.4, 0.4],
      ];
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = centers[i];
        const a0 = i * (Math.PI / 2) + Math.PI * 0.7;
        addRingArc(cmds, cx, cy, 0.44, 0.28, a0, a0 + Math.PI * 1.45, 20);
      }
      return cmds;
    }

    case 'tech-corner-expand': {
      addPoly(cmds, [
        [-0.86, -0.86],
        [-0.64, -0.86],
        [-0.64, 0.64],
        [0.86, 0.64],
        [0.86, 0.86],
        [-0.86, 0.86],
      ]);
      addPoly(cmds, [
        [-0.46, -0.86],
        [-0.24, -0.86],
        [-0.24, 0.24],
        [0.86, 0.24],
        [0.86, 0.46],
        [-0.46, 0.46],
      ]);
      addPoly(cmds, [
        [0.1, -0.86],
        [0.86, -0.86],
        [0.86, -0.1],
        [0.64, -0.1],
        [0.64, -0.48],
        [0.06, 0.1],
        [-0.1, -0.06],
        [0.48, -0.64],
        [0.1, -0.64],
      ]);
      return cmds;
    }

    case 'tech-shuriken-cross': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(0, -0.94), rot(0.24, -0.62), rot(0.66, -0.42), rot(0.66, -0.12), rot(0.16, -0.16), rot(-0.14, -0.64)]);
      }
      return cmds;
    }

    case 'tech-halftone-diamond': {
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dist = Math.abs(r) + Math.abs(c);
          if (dist <= 3) {
            const sz = Math.max(0.05, 0.22 - dist * 0.045);
            const cx = c * 0.28;
            const cy = r * 0.28;
            addRect(cmds, cx - sz * 0.5, cy - sz * 0.5, sz, sz);
          }
        }
      }
      return cmds;
    }

    case 'tech-celtic-maze': {
      const coords = [-0.68, -0.24, 0.24, 0.68];
      for (let i = 0; i < 4; i++) {
        addRect(cmds, -0.78, coords[i] - 0.06, 1.56, 0.12);
        addRect(cmds, coords[i] - 0.06, -0.78, 0.12, 1.56);
      }
      addRect(cmds, -0.3, -0.3, 0.6, 0.6);
      return cmds;
    }

    case 'tech-slashed-ring-ball': {
      addCircle(cmds, 0, 0, 0.88, 48);
      addCircle(cmds, 0, 0, 0.72, 44);
      addThickLine(cmds, -0.56, 0.44, 0.44, -0.56, 0.22);
      addThickLine(cmds, -0.36, 0.64, 0.64, -0.36, 0.22);
      return cmds;
    }

    case 'tech-hex-pinwheel': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(-0.18, -0.84), rot(0.36, -0.78), rot(0.54, -0.36), rot(0.06, -0.36)]);
      }
      return cmds;
    }

    case 'tech-chip-bars': {
      const spec: Array<[number, number]> = [
        [-0.64, 0.36],
        [-0.32, 0.86],
        [0, 0.64],
        [0.32, 0.86],
        [0.64, 0.36],
      ];
      for (const [y, hw] of spec) {
        addCapsule(cmds, -hw, y, hw, y, 0.085);
      }
      addCapsule(cmds, 0, -0.72, 0, 0.72, 0.1);
      return cmds;
    }

    case 'tech-pixel-fade': {
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const factor = 1 - (r + c) / 12;
          const sz = Math.max(0.04, 0.23 * factor);
          const cx = -0.7 + c * 0.28;
          const cy = 0.7 - r * 0.28;
          addRect(cmds, cx - sz * 0.5, cy - sz * 0.5, sz, sz);
        }
      }
      return cmds;
    }

    case 'tech-striped-cube': {
      addPoly(cmds, [
        [0, -0.9],
        [0.78, -0.44],
        [0, 0],
        [-0.78, -0.44],
      ]);
      for (let i = 0; i < 5; i++) {
        const y = 0.1 + i * 0.16;
        addThickLine(cmds, -0.78, y - 0.38, -0.05, y + 0.02, 0.08);
        addThickLine(cmds, 0.05, y + 0.02, 0.78, y - 0.38, 0.08);
      }
      return cmds;
    }

    case 'tech-tri-y-prop': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(-0.78, -0.62), rot(-0.22, -0.84), rot(-0.08, -0.34), rot(-0.56, -0.22)]);
      }
      return cmds;
    }

    case 'tech-split-pill-ring': {
      addBauhausTile(cmds, -0.78, -0.82, 0.72, 1.64, [0.56, 0, 0, 0.56]);
      addBauhausTile(cmds, 0.06, -0.82, 0.72, 1.64, [0, 0.56, 0.56, 0]);
      addBauhausTile(cmds, -0.36, -0.42, 0.72, 0.84, [0.24, 0.24, 0.24, 0.24]);
      return cmds;
    }

    case 'tech-wire-cube': {
      const top: Pt = [0, -0.9];
      const tr: Pt = [0.78, -0.45];
      const br: Pt = [0.78, 0.45];
      const bot: Pt = [0, 0.9];
      const bl: Pt = [-0.78, 0.45];
      const tl: Pt = [-0.78, -0.45];
      const pts: Pt[] = [top, tr, br, bot, bl, tl];
      for (let i = 0; i < 6; i++) {
        addCapsule(cmds, pts[i][0], pts[i][1], pts[(i + 1) % 6][0], pts[(i + 1) % 6][1], 0.065);
      }
      addCapsule(cmds, 0, 0, tl[0], tl[1], 0.06);
      addCapsule(cmds, 0, 0, tr[0], tr[1], 0.06);
      addCapsule(cmds, 0, 0, bot[0], bot[1], 0.06);
      return cmds;
    }

    case 'tech-dot-sunburst': {
      for (let spoke = 0; spoke < 12; spoke++) {
        const a = (spoke * Math.PI * 2) / 12;
        for (let ring = 0; ring < 3; ring++) {
          const dist = 0.34 + ring * 0.24;
          const rDot = 0.042 + ring * 0.025;
          addCircle(cmds, Math.cos(a) * dist, Math.sin(a) * dist, rDot, 14);
        }
      }
      return cmds;
    }

    case 'tech-tri-shuriken': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [rot(-0.78, -0.28), rot(-0.18, -0.28), rot(0.08, -0.78), rot(-0.44, -0.78)]);
      }
      return cmds;
    }

    case 'tech-cam-aperture': {
      addCircle(cmds, 0, 0, 0.88, 44);
      addPoly(cmds, addStarPts(0, 0, 5, 0.34, 0.28));
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        addThickLine(
          cmds,
          Math.cos(a) * 0.32,
          Math.sin(a) * 0.32,
          Math.cos(a + 0.95) * 0.9,
          Math.sin(a + 0.95) * 0.9,
          0.075
        );
      }
      return cmds;
    }

    case 'tech-n-loop': {
      addCapsule(cmds, -0.68, -0.66, -0.68, 0.66, 0.085);
      addCapsule(cmds, 0.68, -0.66, 0.68, 0.66, 0.085);
      addCapsule(cmds, -0.68, -0.66, 0.68, 0.66, 0.085);
      addRingArc(cmds, -0.44, -0.66, 0.32, 0.16, Math.PI, Math.PI * 2, 16);
      addRingArc(cmds, 0.44, 0.66, 0.32, 0.16, 0, Math.PI, 16);
      return cmds;
    }

    case 'tech-wave-globe': {
      addCircle(cmds, 0, 0, 0.88, 48);
      for (const dy of [-0.24, 0.24]) {
        cmds.push({ op: 'M', x: -0.82, y: dy - 0.06 });
        cmds.push({ op: 'Q', cx: -0.3, cy: dy - 0.34, x: 0, y: dy });
        cmds.push({ op: 'Q', cx: 0.3, cy: dy + 0.34, x: 0.82, y: dy + 0.06 });
        cmds.push({ op: 'L', x: 0.82, y: dy + 0.18 });
        cmds.push({ op: 'Q', cx: 0.3, cy: dy + 0.46, x: 0, y: dy + 0.12 });
        cmds.push({ op: 'Q', cx: -0.3, cy: dy - 0.22, x: -0.82, y: dy + 0.06 });
        cmds.push({ op: 'Z' });
      }
      return cmds;
    }

    case 'tech-corner-loops': {
      addPolyFrame(cmds, [
        [-0.64, -0.64],
        [0.64, -0.64],
        [0.64, 0.64],
        [-0.64, 0.64],
      ], 0.8);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          addPolyFrame(cmds, [
            [sx * 0.46, sy * 0.46],
            [sx * 0.86, sy * 0.46],
            [sx * 0.86, sy * 0.86],
            [sx * 0.46, sy * 0.86],
          ], 0.55, sx * 0.66, sy * 0.66);
        }
      }
      return cmds;
    }

    case 'tech-labyrinth-diamond': {
      for (let i = 0; i < 4; i++) {
        const r = 0.9 - i * 0.21;
        addPolyFrame(cmds, [
          [0, -r],
          [r, 0],
          [0, r],
          [-r, 0],
        ], Math.max(0.45, (r - 0.085) / r));
      }
      return cmds;
    }

    case 'tech-wavy-matrix': {
      const ys = [-0.56, 0, 0.56];
      const xs = [-0.72, -0.36, 0, 0.36, 0.72];
      for (const y of ys) {
        for (let i = 0; i < xs.length - 1; i++) {
          const y0 = y + (i % 2 === 0 ? -0.14 : 0.14);
          const y1 = y + (i % 2 === 0 ? 0.14 : -0.14);
          addCapsule(cmds, xs[i], y0, xs[i + 1], y1, 0.055);
          addCircle(cmds, xs[i], y0, 0.095, 14);
        }
        addCircle(cmds, xs[4], y - 0.14, 0.095, 14);
      }
      return cmds;
    }

    case 'tech-diag-pill-grid': {
      for (let row = -3; row <= 3; row++) {
        const off = row * 0.25;
        addCapsule(cmds, -0.76, off - 0.1, -0.26, off + 0.4, 0.06);
        addCapsule(cmds, -0.08, off - 0.4, 0.42, off + 0.1, 0.06);
        addCapsule(cmds, 0.36, off - 0.16, 0.76, off + 0.24, 0.06);
      }
      return cmds;
    }

    case 'tech-maze-disc': {
      addRingArc(cmds, 0, 0, 0.9, 0.76, 0, Math.PI * 1.75, 32);
      addRingArc(cmds, 0, 0, 0.64, 0.5, Math.PI * 0.3, Math.PI * 1.95, 28);
      addRingArc(cmds, 0, 0, 0.38, 0.24, -Math.PI * 0.5, Math.PI * 1.15, 24);
      addCircle(cmds, 0, 0, 0.12, 16);
      return cmds;
    }

    case 'tech-4l-swirl': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [
          rot(-0.82, -0.82),
          rot(0.32, -0.82),
          rot(0.32, -0.6),
          rot(-0.6, -0.6),
          rot(-0.6, 0.32),
          rot(-0.82, 0.32),
        ]);
      }
      return cmds;
    }

    case 'tech-swirl-sq': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        addRingArc(cmds, Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.72, 0.56, a - 0.2, a + Math.PI * 0.72, 20);
      }
      return cmds;
    }

    case 'tech-corner-quads': {
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          addPolyFrame(cmds, [
            [sx * 0.16, sy * 0.86],
            [sx * 0.86, sy * 0.86],
            [sx * 0.86, sy * 0.16],
          ], 0.48, sx * 0.62, sy * 0.62);
        }
      }
      return cmds;
    }

    case 'tech-woven-ring': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        addRingArc(cmds, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.78, 0.66, a, a + Math.PI * 0.9, 24);
      }
      return cmds;
    }

    case 'tech-4chevron-diamond': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const rot = (px: number, py: number): Pt => [px * c - py * s, px * s + py * c];
        addPoly(cmds, [
          rot(0, -0.9),
          rot(0.42, -0.48),
          rot(0.24, -0.32),
          rot(0, -0.56),
          rot(-0.24, -0.32),
          rot(-0.42, -0.48),
        ]);
      }
      return cmds;
    }

    case 'tech-bio-knot': {
      const nodes: Pt[] = [
        [0, -0.58],
        [0.48, -0.38],
        [0.58, 0],
        [0.48, 0.38],
        [0, 0.58],
        [-0.48, 0.38],
        [-0.58, 0],
        [-0.48, -0.38],
      ];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        addCapsule(cmds, a[0], a[1], b[0], b[1], 0.08);
        addCircle(cmds, a[0], a[1], 0.18, 16);
        addCircle(cmds, a[0], a[1], 0.09, 12);
      }
      addCircle(cmds, 0, 0, 0.22, 20);
      addCircle(cmds, 0, 0, 0.1, 14);
      return cmds;
    }
  }
}
