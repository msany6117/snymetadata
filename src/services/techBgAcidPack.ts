// 80 Y2K, Acid-Graphics, Cyber-Globe, Spirograph & HUD Vector Shapes
// Emits closed even-odd fillable subpaths normalized within [-0.94, 0.94].

import type { GeoUnitCmd } from './techBgGeoPacks';

export type AcidShapeId =
  | 'acid-chrome-star-tilt'
  | 'acid-star-ring-orbit'
  | 'acid-shooting-star'
  | 'acid-alien-eyes'
  | 'acid-heart-solid'
  | 'acid-heart-double-ring'
  | 'acid-heart-wire'
  | 'acid-hearts-triple'
  | 'acid-sparkle-4-tall'
  | 'acid-sparkle-pair'
  | 'acid-saturn-ring'
  | 'acid-smiley-sad'
  | 'acid-smiley-happy'
  | 'acid-lightning-bolt'
  | 'acid-biohazard'
  | 'acid-yinyang'
  | 'acid-barcode-y2k'
  | 'acid-crosshair-target'
  | 'acid-spiral-pill-oval'
  | 'acid-comet-swoosh-star'
  | 'acid-star-petal-ring'
  | 'acid-atom-3orbit'
  | 'acid-star-bevel-5'
  | 'acid-swoosh-blade-orb'
  | 'acid-oval-ring-tilt'
  | 'acid-sparkle-comet'
  | 'acid-sparkle-thin-4'
  | 'acid-swirl-9blade'
  | 'acid-orbit-twin-dots'
  | 'acid-orbit-sparkle'
  | 'acid-drip-circle'
  | 'acid-drip-arch'
  | 'acid-pill-capsule-split'
  | 'acid-peanut-blob'
  | 'acid-metaball-3hub'
  | 'acid-metaball-4hub'
  | 'acid-hex-faceted-ring'
  | 'acid-tri-hourglass-split'
  | 'acid-chevron-pair-left'
  | 'acid-diamond-bevel-cut'
  | 'acid-cross-hollow-plus'
  | 'acid-brackets-angle'
  | 'acid-circuit-stripe-bar'
  | 'acid-flower-10-dot'
  | 'acid-globe-star'
  | 'acid-globe-saturn'
  | 'acid-globe-tilt-orbit'
  | 'acid-globe-arrow-loop'
  | 'acid-globe-dual-arrows'
  | 'acid-globe-updown'
  | 'acid-globe-eye-star'
  | 'acid-globe-double-venn'
  | 'acid-globe-atom-halo'
  | 'acid-warp-tunnel-arch'
  | 'acid-warp-wave-grid'
  | 'acid-warp-funnel'
  | 'acid-drip-globe'
  | 'acid-wave-zig-duo'
  | 'acid-wire-torus-3d'
  | 'acid-smiley-chain-3'
  | 'acid-star-burst-5ring'
  | 'acid-poly-spiral-hex'
  | 'acid-radial-web-disc'
  | 'acid-fibonacci-spiral'
  | 'acid-mandala-star-lace'
  | 'acid-twist-poly-tunnel'
  | 'acid-spiro-starburst-4'
  | 'acid-spiro-turbine-mesh'
  | 'acid-spiro-clover-4'
  | 'acid-spiro-vortex-ring'
  | 'acid-soundwave-bars'
  | 'acid-zigzag-saw'
  | 'acid-hud-maze-trace'
  | 'acid-hud-eye'
  | 'acid-hud-alert-tri'
  | 'acid-hud-question-box'
  | 'acid-iso-crystal-tetra'
  | 'acid-iso-prism-bar'
  | 'acid-hud-battery-bar'
  | 'acid-hud-math-ops';

export interface AcidShapeDef {
  id: AcidShapeId;
  label: string;
  group: 'acid';
}

export const ACID_SHAPE_DEFS: readonly AcidShapeDef[] = [
  { id: 'acid-chrome-star-tilt', label: 'Tilted Chrome Star', group: 'acid' },
  { id: 'acid-star-ring-orbit', label: 'Orbital Halo Star', group: 'acid' },
  { id: 'acid-shooting-star', label: 'Shooting Star Comet', group: 'acid' },
  { id: 'acid-alien-eyes', label: 'Cyber Alien Eyes', group: 'acid' },
  { id: 'acid-heart-solid', label: 'Y2K Bold Heart', group: 'acid' },
  { id: 'acid-heart-double-ring', label: 'Double Outline Heart', group: 'acid' },
  { id: 'acid-heart-wire', label: 'Wireframe Heart', group: 'acid' },
  { id: 'acid-hearts-triple', label: 'Triple Hearts Strip', group: 'acid' },
  { id: 'acid-sparkle-4-tall', label: 'Tall Y2K Sparkle', group: 'acid' },
  { id: 'acid-sparkle-pair', label: 'Twin Y2K Sparkles', group: 'acid' },
  { id: 'acid-saturn-ring', label: 'Saturn Planet Ring', group: 'acid' },
  { id: 'acid-smiley-sad', label: 'Melancholy Smiley', group: 'acid' },
  { id: 'acid-smiley-happy', label: 'Acid Happy Smiley', group: 'acid' },
  { id: 'acid-lightning-bolt', label: 'Cyber Lightning Bolt', group: 'acid' },
  { id: 'acid-biohazard', label: 'Biohazard Seal', group: 'acid' },
  { id: 'acid-yinyang', label: 'Yin-Yang Disc', group: 'acid' },
  { id: 'acid-barcode-y2k', label: 'Cyber Barcode Strip', group: 'acid' },
  { id: 'acid-crosshair-target', label: 'Sniper Crosshair', group: 'acid' },
  { id: 'acid-spiral-pill-oval', label: 'Swept Swoosh Pill', group: 'acid' },
  { id: 'acid-comet-swoosh-star', label: 'Comet Swoosh Star', group: 'acid' },
  { id: 'acid-star-petal-ring', label: '12-Petal Star Ring', group: 'acid' },
  { id: 'acid-atom-3orbit', label: '3-Orbit Atomic Star', group: 'acid' },
  { id: 'acid-star-bevel-5', label: 'Beveled 5-Star', group: 'acid' },
  { id: 'acid-swoosh-blade-orb', label: 'Blade Orbit Swoosh', group: 'acid' },
  { id: 'acid-oval-ring-tilt', label: 'Tilted Orbit Halo', group: 'acid' },
  { id: 'acid-sparkle-comet', label: 'Comet Tail Sparkle', group: 'acid' },
  { id: 'acid-sparkle-thin-4', label: 'Sharp Needle Sparkle', group: 'acid' },
  { id: 'acid-swirl-9blade', label: '9-Blade Cyber Vortex', group: 'acid' },
  { id: 'acid-orbit-twin-dots', label: 'Dual Star Orbit', group: 'acid' },
  { id: 'acid-orbit-sparkle', label: 'Sparkle Orbit Halo', group: 'acid' },
  { id: 'acid-drip-circle', label: 'Liquid Drip Ring', group: 'acid' },
  { id: 'acid-drip-arch', label: 'Melting Drip Arch', group: 'acid' },
  { id: 'acid-pill-capsule-split', label: 'Split Capsule Pill', group: 'acid' },
  { id: 'acid-peanut-blob', label: 'Liquid Peanut Blob', group: 'acid' },
  { id: 'acid-metaball-3hub', label: '3-Node Metaball Hub', group: 'acid' },
  { id: 'acid-metaball-4hub', label: '4-Node Metaball Cluster', group: 'acid' },
  { id: 'acid-hex-faceted-ring', label: 'Faceted Gem Hex', group: 'acid' },
  { id: 'acid-tri-hourglass-split', label: 'Split Triad Hourglass', group: 'acid' },
  { id: 'acid-chevron-pair-left', label: 'Double Chevrons Left', group: 'acid' },
  { id: 'acid-diamond-bevel-cut', label: 'Sliced Bevel Diamond', group: 'acid' },
  { id: 'acid-cross-hollow-plus', label: 'Hollow Plus Cross', group: 'acid' },
  { id: 'acid-brackets-angle', label: 'Angle Brackets HUD', group: 'acid' },
  { id: 'acid-circuit-stripe-bar', label: 'Cyber Circuit Track', group: 'acid' },
  { id: 'acid-flower-10-dot', label: '10-Petal Y2K Daisy', group: 'acid' },
  { id: 'acid-globe-star', label: 'Star Core Globe', group: 'acid' },
  { id: 'acid-globe-saturn', label: 'Starry Orbit Globe', group: 'acid' },
  { id: 'acid-globe-tilt-orbit', label: 'Tilted Halo Globe', group: 'acid' },
  { id: 'acid-globe-arrow-loop', label: 'Spinning Arrow Globe', group: 'acid' },
  { id: 'acid-globe-dual-arrows', label: 'Dual Orbit Globe', group: 'acid' },
  { id: 'acid-globe-updown', label: 'Vertical Flux Globe', group: 'acid' },
  { id: 'acid-globe-eye-star', label: 'Eye Star Globe', group: 'acid' },
  { id: 'acid-globe-double-venn', label: 'Twin Venn Globes', group: 'acid' },
  { id: 'acid-globe-atom-halo', label: 'Atomic Halo Globe', group: 'acid' },
  { id: 'acid-warp-tunnel-arch', label: 'Arch Tunnel Mesh', group: 'acid' },
  { id: 'acid-warp-wave-grid', label: 'Liquid Warp Mesh', group: 'acid' },
  { id: 'acid-warp-funnel', label: 'Hyperbolic Funnel Grid', group: 'acid' },
  { id: 'acid-drip-globe', label: 'Melting Acid Globe', group: 'acid' },
  { id: 'acid-wave-zig-duo', label: 'Triple Sine Wave', group: 'acid' },
  { id: 'acid-wire-torus-3d', label: '3D Wireframe Torus', group: 'acid' },
  { id: 'acid-smiley-chain-3', label: 'Triple Smiley Chain', group: 'acid' },
  { id: 'acid-star-burst-5ring', label: '5-Star Arch Crown', group: 'acid' },
  { id: 'acid-poly-spiral-hex', label: 'Hex Spiral Tunnel', group: 'acid' },
  { id: 'acid-radial-web-disc', label: 'Spiderweb Mesh Disc', group: 'acid' },
  { id: 'acid-fibonacci-spiral', label: 'Golden Coil Spiral', group: 'acid' },
  { id: 'acid-mandala-star-lace', label: '8-Point Lace Mandala', group: 'acid' },
  { id: 'acid-twist-poly-tunnel', label: 'Twisted Octagon Mesh', group: 'acid' },
  { id: 'acid-spiro-starburst-4', label: 'Hyperbolic 4-Astroid', group: 'acid' },
  { id: 'acid-spiro-turbine-mesh', label: 'Parabolic Mesh Sphere', group: 'acid' },
  { id: 'acid-spiro-clover-4', label: '4-Orbit Atom Spiro', group: 'acid' },
  { id: 'acid-spiro-vortex-ring', label: 'Parabolic Offset Ring', group: 'acid' },
  { id: 'acid-soundwave-bars', label: 'Seismic Soundwave', group: 'acid' },
  { id: 'acid-zigzag-saw', label: 'Sawtooth HUD Trace', group: 'acid' },
  { id: 'acid-hud-maze-trace', label: 'HUD Circuit Maze', group: 'acid' },
  { id: 'acid-hud-eye', label: 'Cyber Vision Eye', group: 'acid' },
  { id: 'acid-hud-alert-tri', label: 'Alert Warning Triad', group: 'acid' },
  { id: 'acid-hud-question-box', label: 'Query Box HUD', group: 'acid' },
  { id: 'acid-iso-crystal-tetra', label: 'Wire Tetrahedron Shard', group: 'acid' },
  { id: 'acid-iso-prism-bar', label: 'Iso Prism Slab', group: 'acid' },
  { id: 'acid-hud-battery-bar', label: 'Cyber Power Gauge', group: 'acid' },
  { id: 'acid-hud-math-ops', label: 'Cyber Ops Grid', group: 'acid' },
] as const;

type Pt = readonly [number, number];

const p = (cmds: GeoUnitCmd[], pts: ReadonlyArray<Pt>) => {
  for (let i = 0; i < pts.length; i++) {
    cmds.push({ op: i === 0 ? 'M' : 'L', x: pts[i][0], y: pts[i][1] });
  }
  cmds.push({ op: 'Z' });
};

const r = (cmds: GeoUnitCmd[], x: number, y: number, w: number, h: number) =>
  p(cmds, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

const c = (cmds: GeoUnitCmd[], cx: number, cy: number, rad: number, steps = 32) => {
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + Math.cos(t) * rad, y: cy + Math.sin(t) * rad });
  }
  cmds.push({ op: 'Z' });
};

const ov = (cmds: GeoUnitCmd[], cx: number, cy: number, rx: number, ry: number, rot = 0, steps = 32) => {
  const co = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const lx = Math.cos(t) * rx, ly = Math.sin(t) * ry;
    cmds.push({ op: i === 0 ? 'M' : 'L', x: cx + lx * co - ly * si, y: cy + lx * si + ly * co });
  }
  cmds.push({ op: 'Z' });
};

const ln = (cmds: GeoUnitCmd[], x1: number, y1: number, x2: number, y2: number, w: number) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w * 0.5), ny = (dx / len) * (w * 0.5);
  p(cmds, [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]]);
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

const ringArc = (cmds: GeoUnitCmd[], cx: number, cy: number, rOut: number, rIn: number, a0: number, a1: number, steps = 20) => {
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

const ovRing = (cmds: GeoUnitCmd[], cx: number, cy: number, rx: number, ry: number, thick: number, rot = 0, steps = 32) => {
  ov(cmds, cx, cy, rx, ry, rot, steps);
  ov(cmds, cx, cy, Math.max(0.02, rx - thick), Math.max(0.02, ry - thick), rot, steps);
};

const starPts = (cx: number, cy: number, n: number, rOut: number, rIn: number, rot = 0): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2 + rot;
    const rad = i % 2 === 0 ? rOut : rIn;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
};

const sparkle = (cmds: GeoUnitCmd[], cx: number, cy: number, rx: number, ry: number, pinch = 0.24) => {
  const steps = 32;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const cs = Math.cos(t), sn = Math.sin(t);
    const x = cx + (cs >= 0 ? 1 : -1) * Math.pow(Math.abs(cs), 1 + (1 - pinch) * 1.8) * rx;
    const y = cy + (sn >= 0 ? 1 : -1) * Math.pow(Math.abs(sn), 1 + (1 - pinch) * 1.8) * ry;
    cmds.push({ op: i === 0 ? 'M' : 'L', x, y });
  }
  cmds.push({ op: 'Z' });
};

const heartPts = (cx: number, cy: number, scale: number, steps = 36): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([cx + (hx / 18) * scale, cy + (hy / 18) * scale]);
  }
  return pts;
};

const frame = (cmds: GeoUnitCmd[], pts: ReadonlyArray<Pt>, scaleIn: number, cx = 0, cy = 0) => {
  p(cmds, pts);
  p(cmds, pts.map(([x, y]) => [cx + (x - cx) * scaleIn, cy + (y - cy) * scaleIn] as const));
};

const globeGrid = (cmds: GeoUnitCmd[], cx: number, cy: number, rad: number, thick = 0.05) => {
  ring(cmds, cx, cy, rad, rad - thick, 36);
  ln(cmds, cx - rad + thick * 0.4, cy, cx + rad - thick * 0.4, cy, thick);
  ln(cmds, cx, cy - rad + thick * 0.4, cx, cy + rad - thick * 0.4, thick);
  ovRing(cmds, cx, cy, rad * 0.52, rad - thick * 0.3, thick, 0, 28);
  ln(cmds, cx - rad * 0.84, cy - rad * 0.48, cx + rad * 0.84, cy - rad * 0.48, thick * 0.85);
  ln(cmds, cx - rad * 0.84, cy + rad * 0.48, cx + rad * 0.84, cy + rad * 0.48, thick * 0.85);
};

export function buildAcidShapeCommands(id: AcidShapeId): GeoUnitCmd[] {
  const cmds: GeoUnitCmd[] = [];
  switch (id) {
    case 'acid-chrome-star-tilt': {
      p(cmds, starPts(0, 0, 5, 0.9, 0.36, -0.35));
      return cmds;
    }

    case 'acid-star-ring-orbit': {
      p(cmds, starPts(0, 0, 5, 0.56, 0.22, -0.25));
      ovRing(cmds, 0, 0, 0.92, 0.34, 0.1, -0.52, 36);
      return cmds;
    }

    case 'acid-shooting-star': {
      p(cmds, starPts(0.4, -0.2, 5, 0.44, 0.18, 0.2));
      p(cmds, [[0.14, -0.28], [-0.88, 0.46], [-0.46, 0.26], [-0.82, 0.72], [-0.12, 0.18], [0.24, -0.02]]);
      return cmds;
    }

    case 'acid-alien-eyes': {
      ov(cmds, -0.44, 0.06, 0.46, 0.26, -0.58, 28);
      ov(cmds, -0.42, 0.06, 0.32, 0.14, -0.58, 22);
      ov(cmds, 0.44, 0.06, 0.46, 0.26, 0.58, 28);
      ov(cmds, 0.42, 0.06, 0.32, 0.14, 0.58, 22);
      return cmds;
    }

    case 'acid-heart-solid': {
      p(cmds, heartPts(0, 0.04, 0.9));
      return cmds;
    }

    case 'acid-heart-double-ring': {
      frame(cmds, heartPts(0, 0.04, 0.9), 0.78, 0, 0.04);
      frame(cmds, heartPts(0, 0.04, 0.54), 0.72, 0, 0.04);
      return cmds;
    }

    case 'acid-heart-wire': {
      frame(cmds, heartPts(0, 0.04, 0.9), 0.76, 0, 0.04);
      return cmds;
    }

    case 'acid-hearts-triple': {
      for (const x of [-0.6, 0, 0.6]) {
        frame(cmds, heartPts(x, 0, 0.3), 0.68, x, 0);
      }
      return cmds;
    }

    case 'acid-sparkle-4-tall': {
      sparkle(cmds, 0, 0, 0.64, 0.92, 0.2);
      return cmds;
    }

    case 'acid-sparkle-pair': {
      sparkle(cmds, -0.32, -0.14, 0.52, 0.74, 0.22);
      sparkle(cmds, 0.46, 0.36, 0.34, 0.48, 0.22);
      return cmds;
    }

    case 'acid-saturn-ring': {
      c(cmds, 0, 0, 0.44, 28);
      ovRing(cmds, 0, 0, 0.92, 0.26, 0.09, -0.42, 36);
      return cmds;
    }

    case 'acid-smiley-sad': {
      ring(cmds, 0, 0, 0.88, 0.76, 36);
      c(cmds, -0.28, -0.22, 0.1, 14);
      c(cmds, 0.28, -0.22, 0.1, 14);
      ringArc(cmds, 0, 0.54, 0.46, 0.36, Math.PI * 1.18, Math.PI * 1.82, 18);
      return cmds;
    }

    case 'acid-smiley-happy': {
      c(cmds, 0, 0, 0.88, 36);
      r(cmds, -0.34, -0.38, 0.14, 0.32);
      r(cmds, 0.2, -0.38, 0.14, 0.32);
      ringArc(cmds, 0, 0.06, 0.56, 0.42, 0.2, Math.PI - 0.2, 20);
      return cmds;
    }

    case 'acid-lightning-bolt': {
      p(cmds, [[0.14, -0.92], [-0.56, 0.08], [-0.04, 0.08], [-0.24, 0.92], [0.56, -0.12], [0.04, -0.12]]);
      return cmds;
    }

    case 'acid-biohazard': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const cx = Math.cos(a) * 0.38;
        const cy = Math.sin(a) * 0.38;
        ring(cmds, cx, cy, 0.44, 0.22, 24);
      }
      ring(cmds, 0, 0, 0.28, 0.12, 20);
      return cmds;
    }

    case 'acid-yinyang': {
      ring(cmds, 0, 0, 0.88, 0.8, 36);
      ringArc(cmds, 0, 0, 0.84, 0.02, -Math.PI / 2, Math.PI / 2, 24);
      c(cmds, 0, -0.42, 0.42, 24);
      c(cmds, 0, -0.42, 0.14, 16);
      c(cmds, 0, 0.42, 0.14, 16);
      return cmds;
    }

    case 'acid-barcode-y2k': {
      const bars = [
        [-0.86, 0.1], [-0.7, 0.04], [-0.58, 0.14], [-0.36, 0.06],
        [-0.22, 0.12], [-0.02, 0.04], [0.1, 0.16], [0.34, 0.05],
        [0.46, 0.1], [0.64, 0.04], [0.76, 0.12],
      ];
      for (const [x, w] of bars) r(cmds, x, -0.58, w, 1.16);
      return cmds;
    }

    case 'acid-crosshair-target': {
      ring(cmds, 0, 0, 0.66, 0.56, 32);
      ring(cmds, 0, 0, 0.3, 0.22, 24);
      r(cmds, -0.05, -0.92, 0.1, 1.84);
      r(cmds, -0.92, -0.05, 1.84, 0.1);
      return cmds;
    }

    case 'acid-spiral-pill-oval': {
      ovRing(cmds, 0, 0, 0.9, 0.34, 0.1, 0, 36);
      ovRing(cmds, 0, 0, 0.66, 0.2, 0.08, 0, 28);
      c(cmds, 0, 0, 0.1, 14);
      return cmds;
    }

    case 'acid-comet-swoosh-star': {
      p(cmds, starPts(0.28, -0.18, 5, 0.48, 0.2, 0.24));
      ringArc(cmds, -0.08, 0.1, 0.82, 0.64, Math.PI * 0.4, Math.PI * 1.38, 22);
      return cmds;
    }

    case 'acid-star-petal-ring': {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        cap(cmds, Math.cos(a) * 0.26, Math.sin(a) * 0.26, Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.085);
      }
      return cmds;
    }

    case 'acid-atom-3orbit': {
      c(cmds, 0, 0, 0.18, 20);
      for (let i = 0; i < 3; i++) {
        ovRing(cmds, 0, 0, 0.9, 0.32, 0.08, (i * Math.PI) / 3, 32);
      }
      return cmds;
    }

    case 'acid-star-bevel-5': {
      frame(cmds, starPts(0, 0, 5, 0.9, 0.38, 0.2), 0.72);
      p(cmds, starPts(0, 0, 5, 0.42, 0.18, 0.2));
      return cmds;
    }

    case 'acid-swoosh-blade-orb': {
      p(cmds, starPts(0, 0, 4, 0.64, 0.18, 0.35));
      ringArc(cmds, 0, 0, 0.9, 0.68, -0.6, 1.8, 20);
      ringArc(cmds, 0, 0, 0.9, 0.68, Math.PI - 0.6, Math.PI + 1.8, 20);
      return cmds;
    }

    case 'acid-oval-ring-tilt': {
      ovRing(cmds, 0, 0, 0.92, 0.38, 0.11, -0.35, 36);
      c(cmds, 0.62, -0.44, 0.08, 12);
      return cmds;
    }

    case 'acid-sparkle-comet': {
      sparkle(cmds, 0.24, -0.24, 0.56, 0.56, 0.22);
      ringArc(cmds, -0.1, 0.12, 0.8, 0.64, Math.PI * 0.55, Math.PI * 1.45, 18);
      return cmds;
    }

    case 'acid-sparkle-thin-4': {
      sparkle(cmds, 0, 0, 0.92, 0.92, 0.08);
      return cmds;
    }

    case 'acid-swirl-9blade': {
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        const co = Math.cos(a), si = Math.sin(a);
        const rot = (x: number, y: number): Pt => [x * co - y * si, x * si + y * co];
        p(cmds, [rot(0, -0.14), rot(0.36, -0.84), rot(0.54, -0.58), rot(0.16, -0.1)]);
      }
      return cmds;
    }

    case 'acid-orbit-twin-dots': {
      ovRing(cmds, 0, 0, 0.92, 0.36, 0.075, -0.24, 36);
      sparkle(cmds, -0.38, -0.34, 0.24, 0.24, 0.2);
      sparkle(cmds, 0.44, -0.26, 0.18, 0.18, 0.2);
      return cmds;
    }

    case 'acid-orbit-sparkle': {
      ovRing(cmds, 0, 0, 0.92, 0.36, 0.07, 0.2, 36);
      sparkle(cmds, 0, -0.1, 0.54, 0.68, 0.18);
      return cmds;
    }

    case 'acid-drip-circle': {
      ring(cmds, 0, -0.12, 0.72, 0.54, 32);
      cap(cmds, -0.48, 0.18, -0.48, 0.82, 0.08);
      cap(cmds, -0.16, 0.32, -0.16, 0.68, 0.07);
      cap(cmds, 0.22, 0.26, 0.22, 0.88, 0.085);
      cap(cmds, 0.52, 0.12, 0.52, 0.58, 0.07);
      return cmds;
    }

    case 'acid-drip-arch': {
      ringArc(cmds, 0, -0.1, 0.74, 0.52, Math.PI, Math.PI * 2, 24);
      cap(cmds, -0.63, -0.1, -0.63, 0.78, 0.11);
      cap(cmds, 0.63, -0.1, 0.63, 0.58, 0.11);
      cap(cmds, 0, 0.1, 0, 0.86, 0.09);
      return cmds;
    }

    case 'acid-pill-capsule-split': {
      cap(cmds, -0.58, 0, -0.12, 0, 0.34);
      cap(cmds, 0.12, 0, 0.58, 0, 0.34);
      return cmds;
    }

    case 'acid-peanut-blob': {
      c(cmds, -0.34, 0, 0.46, 26);
      c(cmds, 0.34, 0, 0.46, 26);
      r(cmds, -0.34, -0.26, 0.68, 0.52);
      return cmds;
    }

    case 'acid-metaball-3hub': {
      const pts: Pt[] = [[0, -0.58], [0.56, 0.42], [-0.56, 0.42]];
      for (const [cx, cy] of pts) {
        c(cmds, cx, cy, 0.3, 22);
        cap(cmds, 0, 0.06, cx, cy, 0.14);
      }
      c(cmds, 0, 0.06, 0.24, 20);
      return cmds;
    }

    case 'acid-metaball-4hub': {
      const pts: Pt[] = [[0, -0.62], [0.62, 0], [0, 0.62], [-0.62, 0]];
      for (const [cx, cy] of pts) {
        c(cmds, cx, cy, 0.26, 20);
        cap(cmds, 0, 0, cx, cy, 0.12);
      }
      c(cmds, 0, 0, 0.32, 24);
      return cmds;
    }

    case 'acid-hex-faceted-ring': {
      const hex = (rad: number): Pt[] =>
        Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * rad, Math.sin((i * Math.PI) / 3) * rad] as const);
      frame(cmds, hex(0.9), 0.86);
      frame(cmds, hex(0.6), 0.82);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ln(cmds, Math.cos(a) * 0.56, Math.sin(a) * 0.56, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.05);
      }
      return cmds;
    }

    case 'acid-tri-hourglass-split': {
      frame(cmds, [[-0.78, -0.84], [0.78, -0.84], [0, -0.06]], 0.72, 0, -0.58);
      frame(cmds, [[0, 0.06], [0.78, 0.84], [-0.78, 0.84]], 0.72, 0, 0.58);
      return cmds;
    }

    case 'acid-chevron-pair-left': {
      p(cmds, [[-0.08, -0.64], [-0.08, -0.3], [-0.54, 0], [-0.08, 0.3], [-0.08, 0.64], [-0.88, 0]]);
      p(cmds, [[0.84, -0.64], [0.84, -0.3], [0.38, 0], [0.84, 0.3], [0.84, 0.64], [0.04, 0]]);
      return cmds;
    }

    case 'acid-diamond-bevel-cut': {
      p(cmds, [[0, -0.9], [0.9, 0], [0, 0.9], [-0.9, 0]]);
      ln(cmds, -0.6, -0.6, 0.6, 0.6, 0.08);
      ln(cmds, -0.6, 0.6, 0.6, -0.6, 0.08);
      return cmds;
    }

    case 'acid-cross-hollow-plus': {
      frame(cmds, [
        [-0.28, -0.86], [0.28, -0.86], [0.28, -0.28], [0.86, -0.28],
        [0.86, 0.28], [0.28, 0.28], [0.28, 0.86], [-0.28, 0.86],
        [-0.28, 0.28], [-0.86, 0.28], [-0.86, -0.28], [-0.28, -0.28],
      ], 0.72);
      return cmds;
    }

    case 'acid-brackets-angle': {
      p(cmds, [[-0.22, -0.58], [-0.78, 0], [-0.22, 0.58], [-0.08, 0.44], [-0.5, 0], [-0.08, -0.44]]);
      p(cmds, [[0.22, -0.58], [0.78, 0], [0.22, 0.58], [0.08, 0.44], [0.5, 0], [0.08, -0.44]]);
      return cmds;
    }

    case 'acid-circuit-stripe-bar': {
      r(cmds, -0.88, -0.26, 1.0, 0.14);
      r(cmds, -0.88, 0.12, 1.0, 0.14);
      for (let i = 0; i < 4; i++) c(cmds, 0.28 + i * 0.2, 0, 0.08, 12);
      return cmds;
    }

    case 'acid-flower-10-dot': {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        c(cmds, Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.24, 16);
      }
      c(cmds, 0, 0, 0.44, 24);
      c(cmds, 0, 0, 0.18, 18);
      return cmds;
    }

    case 'acid-globe-star': {
      globeGrid(cmds, 0, 0, 0.88, 0.05);
      p(cmds, starPts(0, 0, 5, 0.46, 0.2, 0));
      return cmds;
    }

    case 'acid-globe-saturn': {
      globeGrid(cmds, 0, 0, 0.66, 0.045);
      ovRing(cmds, 0, 0, 0.94, 0.28, 0.08, -0.42, 32);
      sparkle(cmds, -0.7, -0.42, 0.18, 0.18, 0.2);
      sparkle(cmds, 0.66, 0.42, 0.16, 0.16, 0.2);
      return cmds;
    }

    case 'acid-globe-tilt-orbit': {
      globeGrid(cmds, 0, 0, 0.72, 0.05);
      ovRing(cmds, 0, 0, 0.92, 0.34, 0.075, -0.5, 32);
      return cmds;
    }

    case 'acid-globe-arrow-loop': {
      globeGrid(cmds, 0, 0, 0.68, 0.045);
      ringArc(cmds, 0, 0, 0.9, 0.82, -0.4, Math.PI + 0.4, 28);
      p(cmds, [[0.82, -0.3], [0.94, 0.04], [0.68, 0.04]]);
      return cmds;
    }

    case 'acid-globe-dual-arrows': {
      globeGrid(cmds, 0, 0, 0.64, 0.045);
      ringArc(cmds, 0, 0, 0.88, 0.8, 0.2, Math.PI - 0.2, 20);
      ringArc(cmds, 0, 0, 0.88, 0.8, Math.PI + 0.2, Math.PI * 2 - 0.2, 20);
      p(cmds, [[0.9, -0.14], [0.72, -0.34], [0.96, -0.34]]);
      p(cmds, [[-0.9, 0.14], [-0.72, 0.34], [-0.96, 0.34]]);
      return cmds;
    }

    case 'acid-globe-updown': {
      globeGrid(cmds, 0, 0, 0.86, 0.05);
      cap(cmds, -0.24, -0.4, -0.24, 0.4, 0.05);
      p(cmds, [[-0.24, -0.56], [-0.42, -0.28], [-0.06, -0.28]]);
      cap(cmds, 0.24, -0.4, 0.24, 0.4, 0.05);
      p(cmds, [[0.24, 0.56], [0.42, 0.28], [0.06, 0.28]]);
      return cmds;
    }

    case 'acid-globe-eye-star': {
      globeGrid(cmds, 0, 0, 0.88, 0.05);
      ov(cmds, 0, 0, 0.74, 0.28, 0, 28);
      p(cmds, starPts(0, 0, 5, 0.24, 0.1, 0));
      return cmds;
    }

    case 'acid-globe-double-venn': {
      globeGrid(cmds, -0.28, 0, 0.6, 0.04);
      globeGrid(cmds, 0.28, 0, 0.6, 0.04);
      return cmds;
    }

    case 'acid-globe-atom-halo': {
      globeGrid(cmds, 0, 0, 0.56, 0.04);
      ovRing(cmds, 0, 0, 0.92, 0.36, 0.06, -0.55, 32);
      ovRing(cmds, 0, 0, 0.92, 0.36, 0.06, 0.55, 32);
      return cmds;
    }

    case 'acid-warp-tunnel-arch': {
      for (let i = 0; i < 6; i++) {
        const s = 0.86 - i * 0.12;
        frame(cmds, [[-s, -s], [s, -s], [s, s], [-s, s]], (s - 0.04) / s);
      }
      for (let i = -3; i <= 3; i++) {
        ln(cmds, i * 0.24, -0.86, i * 0.06, -0.26, 0.025);
        ln(cmds, i * 0.24, 0.86, i * 0.06, 0.26, 0.025);
      }
      return cmds;
    }

    case 'acid-warp-wave-grid': {
      for (let rIdx = -4; rIdx <= 4; rIdx++) {
        const y0 = rIdx * 0.18;
        for (let s = 0; s < 8; s++) {
          const x1 = -0.8 + s * 0.2;
          const x2 = x1 + 0.2;
          ln(cmds, x1, y0 + Math.sin(x1 * 3 + rIdx * 0.4) * 0.08, x2, y0 + Math.sin(x2 * 3 + rIdx * 0.4) * 0.08, 0.03);
        }
      }
      for (let cIdx = -4; cIdx <= 4; cIdx++) {
        const x0 = cIdx * 0.18;
        ln(cmds, x0, -0.82, x0, 0.82, 0.03);
      }
      return cmds;
    }

    case 'acid-warp-funnel': {
      for (let i = 0; i < 6; i++) {
        ring(cmds, 0, i * 0.04, 0.88 - i * 0.12, 0.84 - i * 0.12, 30);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ln(cmds, Math.cos(a) * 0.16, Math.sin(a) * 0.16, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.028);
      }
      return cmds;
    }

    case 'acid-drip-globe': {
      globeGrid(cmds, 0, -0.12, 0.68, 0.045);
      cap(cmds, -0.34, 0.32, -0.34, 0.84, 0.075);
      cap(cmds, 0.04, 0.42, 0.04, 0.72, 0.065);
      cap(cmds, 0.36, 0.28, 0.36, 0.88, 0.08);
      return cmds;
    }

    case 'acid-wave-zig-duo': {
      for (const dy of [-0.36, 0, 0.36]) {
        for (let i = 0; i < 6; i++) {
          const x1 = -0.84 + i * 0.28;
          const x2 = x1 + 0.28;
          const y1 = dy + (i % 2 === 0 ? -0.12 : 0.12);
          const y2 = dy + (i % 2 === 0 ? 0.12 : -0.12);
          cap(cmds, x1, y1, x2, y2, 0.042);
        }
      }
      return cmds;
    }

    case 'acid-wire-torus-3d': {
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI * 2) / 20;
        ovRing(cmds, Math.cos(a) * 0.32, Math.sin(a) * 0.16, 0.42, 0.28, 0.04, a * 0.4, 24);
      }
      return cmds;
    }

    case 'acid-smiley-chain-3': {
      for (const x of [-0.58, 0, 0.58]) {
        ring(cmds, x, 0, 0.27, 0.21, 22);
        c(cmds, x - 0.08, -0.06, 0.04, 10);
        c(cmds, x + 0.08, -0.06, 0.04, 10);
        ringArc(cmds, x, 0.02, 0.16, 0.11, 0.2, Math.PI - 0.2, 12);
      }
      return cmds;
    }

    case 'acid-star-burst-5ring': {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
        p(cmds, starPts(Math.cos(a) * 0.62, Math.sin(a) * 0.62 + 0.24, 5, 0.18, 0.08, 0));
      }
      return cmds;
    }

    case 'acid-poly-spiral-hex': {
      for (let i = 0; i < 8; i++) {
        const rad = 0.9 - i * 0.1;
        const rot = i * 0.12;
        const pts: Pt[] = Array.from({ length: 6 }, (_, k) => {
          const a = (k * Math.PI) / 3 + rot;
          return [Math.cos(a) * rad, Math.sin(a) * rad] as const;
        });
        frame(cmds, pts, Math.max(0.5, (rad - 0.036) / rad));
      }
      return cmds;
    }

    case 'acid-radial-web-disc': {
      for (let i = 0; i < 5; i++) ring(cmds, 0, 0, 0.88 - i * 0.16, 0.84 - i * 0.16, 28);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ln(cmds, 0, 0, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.025);
      }
      return cmds;
    }

    case 'acid-fibonacci-spiral': {
      const steps = 120;
      for (let i = 0; i < steps; i++) {
        const t1 = i / steps, t2 = (i + 1) / steps;
        const a1 = t1 * Math.PI * 8, a2 = t2 * Math.PI * 8;
        const r1 = 0.04 + t1 * 0.84, r2 = 0.04 + t2 * 0.84;
        cap(cmds, Math.cos(a1) * r1, Math.sin(a1) * r1, Math.cos(a2) * r2, Math.sin(a2) * r2, 0.024);
      }
      return cmds;
    }

    case 'acid-mandala-star-lace': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const pts = starPts(0, 0, 4, 0.88, 0.44, a);
        frame(cmds, pts, 0.9);
      }
      return cmds;
    }

    case 'acid-twist-poly-tunnel': {
      for (let i = 0; i < 8; i++) {
        const rad = 0.88 - i * 0.095;
        const rot = i * 0.16;
        const pts: Pt[] = Array.from({ length: 8 }, (_, k) => {
          const a = (k * Math.PI) / 4 + rot;
          return [Math.cos(a) * rad, Math.sin(a) * rad] as const;
        });
        frame(cmds, pts, Math.max(0.5, (rad - 0.035) / rad));
      }
      return cmds;
    }

    case 'acid-spiro-starburst-4': {
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        ln(cmds, 0, -0.9 + t * 0.9, t * 0.9, 0, 0.022);
        ln(cmds, 0, -0.9 + t * 0.9, -t * 0.9, 0, 0.022);
        ln(cmds, 0, 0.9 - t * 0.9, t * 0.9, 0, 0.022);
        ln(cmds, 0, 0.9 - t * 0.9, -t * 0.9, 0, 0.022);
      }
      return cmds;
    }

    case 'acid-spiro-turbine-mesh': {
      const n = 22;
      for (let i = 0; i < n; i++) {
        const a1 = (i * Math.PI * 2) / n;
        const a2 = a1 + Math.PI * 0.65;
        ln(cmds, Math.cos(a1) * 0.86, Math.sin(a1) * 0.86, Math.cos(a2) * 0.86, Math.sin(a2) * 0.86, 0.024);
      }
      return cmds;
    }

    case 'acid-spiro-clover-4': {
      for (let i = 0; i < 4; i++) {
        ovRing(cmds, 0, 0, 0.88, 0.34, 0.045, (i * Math.PI) / 4, 28);
      }
      return cmds;
    }

    case 'acid-spiro-vortex-ring': {
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a1 = (i * Math.PI * 2) / n;
        const a2 = a1 + Math.PI * 0.42;
        ln(cmds, Math.cos(a1) * 0.88, Math.sin(a1) * 0.88, Math.cos(a2) * 0.88, Math.sin(a2) * 0.88, 0.025);
      }
      return cmds;
    }

    case 'acid-soundwave-bars': {
      const n = 19;
      for (let i = 0; i < n; i++) {
        const x = -0.86 + (i / (n - 1)) * 1.72;
        const env = Math.sin((i / (n - 1)) * Math.PI);
        const h = 0.14 + env * (0.28 + ((i * 7) % 5) * 0.11);
        r(cmds, x - 0.026, -h, 0.052, h * 2);
      }
      return cmds;
    }

    case 'acid-zigzag-saw': {
      for (let i = 0; i < 10; i++) {
        const x1 = -0.88 + i * 0.176;
        const x2 = x1 + 0.176;
        const y1 = i % 2 === 0 ? -0.34 : 0.34;
        const y2 = i % 2 === 0 ? 0.34 : -0.34;
        cap(cmds, x1, y1, x2, y2, 0.04);
      }
      return cmds;
    }

    case 'acid-hud-maze-trace': {
      const path: Pt[] = [
        [-0.84, -0.68], [-0.24, -0.68], [-0.24, -0.18], [0.36, -0.18],
        [0.36, -0.68], [0.84, -0.68], [0.84, 0.24], [-0.52, 0.24],
        [-0.52, 0.72], [0.76, 0.72],
      ];
      for (let i = 0; i < path.length - 1; i++) {
        cap(cmds, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], 0.05);
      }
      c(cmds, -0.84, -0.68, 0.1, 14);
      c(cmds, 0.76, 0.72, 0.1, 14);
      return cmds;
    }

    case 'acid-hud-eye': {
      cmds.push({ op: 'M', x: -0.9, y: 0 });
      cmds.push({ op: 'Q', cx: 0, cy: -0.68, x: 0.9, y: 0 });
      cmds.push({ op: 'Q', cx: 0, cy: 0.68, x: -0.9, y: 0 });
      cmds.push({ op: 'Z' });
      cmds.push({ op: 'M', x: -0.74, y: 0 });
      cmds.push({ op: 'Q', cx: 0, cy: -0.5, x: 0.74, y: 0 });
      cmds.push({ op: 'Q', cx: 0, cy: 0.5, x: -0.74, y: 0 });
      cmds.push({ op: 'Z' });
      ring(cmds, 0, 0, 0.3, 0.14, 24);
      return cmds;
    }

    case 'acid-hud-alert-tri': {
      frame(cmds, [[0, -0.84], [0.88, 0.76], [-0.88, 0.76]], 0.78, 0, 0.22);
      r(cmds, -0.065, -0.34, 0.13, 0.58);
      c(cmds, 0, 0.44, 0.08, 14);
      return cmds;
    }

    case 'acid-hud-question-box': {
      frame(cmds, [[-0.84, -0.84], [0.84, -0.84], [0.84, 0.84], [-0.84, 0.84]], 0.84);
      ringArc(cmds, 0, -0.18, 0.34, 0.2, Math.PI, Math.PI * 2.25, 18);
      r(cmds, -0.06, -0.04, 0.12, 0.32);
      c(cmds, 0, 0.48, 0.085, 14);
      return cmds;
    }

    case 'acid-iso-crystal-tetra': {
      const top: Pt = [0, -0.9];
      const left: Pt = [-0.78, 0.34];
      const right: Pt = [0.78, 0.34];
      const bot: Pt = [0.12, 0.84];
      for (const [a, b] of [[top, left], [top, right], [top, bot], [left, right], [left, bot], [right, bot]] as const) {
        ln(cmds, a[0], a[1], b[0], b[1], 0.055);
      }
      return cmds;
    }

    case 'acid-iso-prism-bar': {
      frame(cmds, [[-0.86, 0.08], [-0.46, -0.38], [0.86, -0.38], [0.86, 0.06], [0.46, 0.48], [-0.86, 0.48]], 0.78);
      ln(cmds, -0.86, 0.08, 0.46, 0.08, 0.055);
      ln(cmds, 0.46, 0.08, 0.86, -0.38, 0.055);
      ln(cmds, 0.46, 0.08, 0.46, 0.48, 0.055);
      return cmds;
    }

    case 'acid-hud-battery-bar': {
      frame(cmds, [[-0.88, -0.36], [0.76, -0.36], [0.76, 0.36], [-0.88, 0.36]], 0.84, -0.06, 0);
      r(cmds, 0.78, -0.18, 0.12, 0.36);
      for (let i = 0; i < 4; i++) r(cmds, -0.7 + i * 0.34, -0.2, 0.24, 0.4);
      return cmds;
    }

    case 'acid-hud-math-ops': {
      r(cmds, -0.58, -0.5, 0.32, 0.1);
      r(cmds, -0.47, -0.61, 0.1, 0.32);
      ln(cmds, 0.28, -0.58, 0.58, -0.28, 0.1);
      ln(cmds, 0.58, -0.58, 0.28, -0.28, 0.1);
      r(cmds, -0.6, 0.38, 0.36, 0.1);
      c(cmds, -0.42, 0.24, 0.065, 12);
      c(cmds, -0.42, 0.62, 0.065, 12);
      r(cmds, 0.24, 0.3, 0.38, 0.09);
      r(cmds, 0.24, 0.48, 0.38, 0.09);
      ln(cmds, 0.3, 0.64, 0.56, 0.22, 0.08);
      return cmds;
    }
  }
}
