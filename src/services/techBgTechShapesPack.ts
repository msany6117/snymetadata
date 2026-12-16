// 30 Abstract Technology Design Elements (Wireframe Globes, Circuit Graphs, Halftone Matrices & Parametric Meshes)
// Emits closed even-odd fillable subpaths normalized within [-0.92, 0.92].

import type { GeoUnitCmd } from './techBgGeoPacks';

export type TechWireShapeId =
  | 'techwire-halftone-globe-dots'
  | 'techwire-geodesic-tri-sphere'
  | 'techwire-twisted-torus-ribbon'
  | 'techwire-radial-sonar-burst'
  | 'techwire-striped-horizon-disc'
  | 'techwire-concentric-sonar-target'
  | 'techwire-pixel-matrix-scatter'
  | 'techwire-antenna-signal-rings'
  | 'techwire-curved-ribbon-swirl'
  | 'techwire-gyro-crosshair-globe'
  | 'techwire-warped-lattice-square'
  | 'techwire-spiral-latitude-sphere'
  | 'techwire-double-spiral-shell'
  | 'techwire-dual-sine-oscilloscope'
  | 'techwire-cpu-chip-traces'
  | 'techwire-pixel-bar-skyline'
  | 'techwire-circuit-node-cluster'
  | 'techwire-cone-lattice-sweep'
  | 'techwire-horizontal-scan-sphere'
  | 'techwire-nautilus-tri-vortex'
  | 'techwire-radial-circuit-hub'
  | 'techwire-neural-node-fan'
  | 'techwire-isometric-cube-chain'
  | 'techwire-sacred-hex-lattice'
  | 'techwire-hyperbolic-peak-fan'
  | 'techwire-brain-wireframe-net'
  | 'techwire-curved-ribbon-helix'
  | 'techwire-toroidal-orbital-cage'
  | 'techwire-radial-dash-cyclone'
  | 'techwire-isometric-crystal-hex';

export interface TechWireShapeDef {
  id: TechWireShapeId;
  label: string;
  group: 'techwire';
}

export const TECHWIRE_SHAPE_DEFS: readonly TechWireShapeDef[] = [
  { id: 'techwire-halftone-globe-dots', label: 'Halftone Dot Sphere', group: 'techwire' },
  { id: 'techwire-geodesic-tri-sphere', label: 'Geodesic Wire Sphere', group: 'techwire' },
  { id: 'techwire-twisted-torus-ribbon', label: 'Twisted Mobius Mesh', group: 'techwire' },
  { id: 'techwire-radial-sonar-burst', label: 'Optical Pulse Matrix', group: 'techwire' },
  { id: 'techwire-striped-horizon-disc', label: 'Horizon Stripe Sphere', group: 'techwire' },
  { id: 'techwire-concentric-sonar-target', label: 'Radar Signal Disc', group: 'techwire' },
  { id: 'techwire-pixel-matrix-scatter', label: 'Dissolve Pixel Grid', group: 'techwire' },
  { id: 'techwire-antenna-signal-rings', label: 'Telemetry Beacon Rings', group: 'techwire' },
  { id: 'techwire-curved-ribbon-swirl', label: 'Parametric Wave Fan', group: 'techwire' },
  { id: 'techwire-gyro-crosshair-globe', label: 'Orbital Reticle Globe', group: 'techwire' },
  { id: 'techwire-warped-lattice-square', label: 'Bulge Distortion Grid', group: 'techwire' },
  { id: 'techwire-spiral-latitude-sphere', label: 'Helical Meridian Sphere', group: 'techwire' },
  { id: 'techwire-double-spiral-shell', label: 'Twin Nautilus Wireframe', group: 'techwire' },
  { id: 'techwire-dual-sine-oscilloscope', label: 'Harmonic Oscilloscope', group: 'techwire' },
  { id: 'techwire-cpu-chip-traces', label: 'Microchip Trace Frame', group: 'techwire' },
  { id: 'techwire-pixel-bar-skyline', label: 'Data Skyline Equalizer', group: 'techwire' },
  { id: 'techwire-circuit-node-cluster', label: 'PCB Orthogonal Traces', group: 'techwire' },
  { id: 'techwire-cone-lattice-sweep', label: 'Hyperbolic Dot Funnel', group: 'techwire' },
  { id: 'techwire-horizontal-scan-sphere', label: 'Scan-Line Wire Sphere', group: 'techwire' },
  { id: 'techwire-nautilus-tri-vortex', label: 'Spiral Mesh Vortex', group: 'techwire' },
  { id: 'techwire-radial-circuit-hub', label: 'Radial Circuit Hub', group: 'techwire' },
  { id: 'techwire-neural-node-fan', label: 'Neural Graph Network', group: 'techwire' },
  { id: 'techwire-isometric-cube-chain', label: 'Iso Cube Node Chain', group: 'techwire' },
  { id: 'techwire-sacred-hex-lattice', label: 'Hexagram Wire Graph', group: 'techwire' },
  { id: 'techwire-hyperbolic-peak-fan', label: 'Hyperbolic Vertex Peak', group: 'techwire' },
  { id: 'techwire-brain-wireframe-net', label: 'Neural Cortex Wireframe', group: 'techwire' },
  { id: 'techwire-curved-ribbon-helix', label: 'Sculpted Helix Ribbon', group: 'techwire' },
  { id: 'techwire-toroidal-orbital-cage', label: 'Toroidal Orbital Cage', group: 'techwire' },
  { id: 'techwire-radial-dash-cyclone', label: 'Kinetic Vortex Pinwheel', group: 'techwire' },
  { id: 'techwire-isometric-crystal-hex', label: 'Isometric Crystal Hex', group: 'techwire' },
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

function emitRect(cmds: GeoUnitCmd[], x: number, y: number, w: number, h: number): void {
  emitPoly(cmds, [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
}

function emitCircle(cmds: GeoUnitCmd[], cx: number, cy: number, r: number, segs = 12): void {
  const pts: Pt[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  emitPoly(cmds, pts);
}

function emitRing(cmds: GeoUnitCmd[], cx: number, cy: number, rOut: number, rIn: number, segs = 28): void {
  emitCircle(cmds, cx, cy, rOut, segs);
  if (rIn > 0.002) emitCircle(cmds, cx, cy, rIn, segs);
}

function emitEllipseRing(
  cmds: GeoUnitCmd[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  thick: number,
  rot = 0,
  segs = 28
): void {
  const ca = Math.cos(rot);
  const sa = Math.sin(rot);
  const ptsOut: Pt[] = [];
  const ptsIn: Pt[] = [];
  const rxIn = Math.max(0.005, rx - thick);
  const ryIn = Math.max(0.005, ry - thick);
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ox = Math.cos(a) * rx;
    const oy = Math.sin(a) * ry;
    ptsOut.push([cx + ox * ca - oy * sa, cy + ox * sa + oy * ca]);
    const ix = Math.cos(a) * rxIn;
    const iy = Math.sin(a) * ryIn;
    ptsIn.push([cx + ix * ca - iy * sa, cy + ix * sa + iy * ca]);
  }
  emitPoly(cmds, ptsOut);
  emitPoly(cmds, ptsIn);
}

function emitSeg(cmds: GeoUnitCmd[], x1: number, y1: number, x2: number, y2: number, halfW = 0.012): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-5) return;
  const nx = (-dy / len) * halfW;
  const ny = (dx / len) * halfW;
  emitPoly(cmds, [
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ]);
}

function emitPolylineRibbon(cmds: GeoUnitCmd[], pts: readonly Pt[], halfW = 0.011): void {
  for (let i = 0; i < pts.length - 1; i++) {
    emitSeg(cmds, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], halfW);
  }
}

export function buildTechWireShapeCommands(id: TechWireShapeId): GeoUnitCmd[] {
  const cmds: GeoUnitCmd[] = [];

  switch (id) {
    case 'techwire-halftone-globe-dots': {
      const grid = 13;
      const maxR = 0.88;
      for (let r = -6; r <= 6; r++) {
        for (let c = -6; c <= 6; c++) {
          const x = (c / (grid * 0.5)) * maxR;
          const y = (r / (grid * 0.5)) * maxR;
          const dist = Math.hypot(x, y) / maxR;
          if (dist > 0.98) continue;
          const rad = 0.016 + (1 - dist * dist) * 0.045;
          emitRect(cmds, x - rad, y - rad, rad * 2, rad * 2);
        }
      }
      return cmds;
    }

    case 'techwire-geodesic-tri-sphere': {
      const rings = [0.28, 0.58, 0.86];
      const pts: Pt[] = [[0, 0]];
      const ringCounts = [6, 12, 16];
      for (let ri = 0; ri < rings.length; ri++) {
        const rad = rings[ri];
        const count = ringCounts[ri];
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + ri * 0.2;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
          if (d < 0.42) {
            emitSeg(cmds, pts[i][0], pts[i][1], pts[j][0], pts[j][1], 0.0085);
          }
        }
      }
      emitRing(cmds, 0, 0, 0.88, 0.855, 36);
      return cmds;
    }

    case 'techwire-twisted-torus-ribbon': {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const cx = Math.cos(a) * 0.36;
        const cy = Math.sin(a) * 0.28 - Math.abs(Math.cos(a)) * 0.08;
        emitEllipseRing(cmds, cx, cy, 0.44, 0.26, 0.014, a + 0.65, 22);
      }
      return cmds;
    }

    case 'techwire-radial-sonar-burst': {
      const step = 0.085;
      for (let r = 0.08; r <= 0.88; r += step) {
        emitRing(cmds, 0, 0, r, r - 0.014, 30);
      }
      emitRect(cmds, -0.88, -0.88, 1.76, 0.025);
      emitRect(cmds, -0.88, 0.855, 1.76, 0.025);
      return cmds;
    }

    case 'techwire-striped-horizon-disc': {
      const bars = 13;
      const r = 0.86;
      for (let i = 0; i < bars; i++) {
        const t = i / (bars - 1);
        const y = -r + t * r * 2;
        const halfChord = Math.sqrt(Math.max(0, r * r - y * y));
        if (halfChord < 0.05) continue;
        const h = 0.022 + Math.pow(t, 1.5) * 0.042;
        emitRect(cmds, -halfChord, y - h * 0.5, halfChord * 2, h);
      }
      return cmds;
    }

    case 'techwire-concentric-sonar-target': {
      for (const [rOut, rIn] of [
        [0.88, 0.72],
        [0.64, 0.50],
        [0.42, 0.30],
        [0.22, 0.10],
      ] as const) {
        emitRing(cmds, 0, 0, rOut, rIn, 32);
      }
      return cmds;
    }

    case 'techwire-pixel-matrix-scatter': {
      const cols = 12;
      const rows = 7;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const prob = 1 - c / cols;
          const h = Math.sin(c * 17.3 + r * 31.7) * 43758.5453;
          const rnd = h - Math.floor(h);
          if (rnd > prob + 0.15) continue;
          const x = -0.86 + (c / (cols - 1)) * 1.56;
          const y = -0.52 + (r / (rows - 1)) * 0.92;
          const s = 0.052 * (0.45 + 0.55 * prob);
          emitRect(cmds, x, y, s, s);
        }
      }
      return cmds;
    }

    case 'techwire-antenna-signal-rings': {
      for (const r of [0.88, 0.68, 0.48, 0.28]) {
        emitRing(cmds, 0, -0.05, r, r - 0.026, 30);
      }
      emitSeg(cmds, 0, -0.05, -0.26, 0.86, 0.024);
      emitSeg(cmds, 0, -0.05, 0.26, 0.86, 0.024);
      emitSeg(cmds, -0.17, 0.52, 0.17, 0.52, 0.02);
      emitCircle(cmds, 0, -0.05, 0.075, 14);
      return cmds;
    }

    case 'techwire-curved-ribbon-swirl': {
      const strands = 16;
      for (let i = 0; i < strands; i++) {
        const t = i / (strands - 1);
        const pts: Pt[] = [];
        for (let k = 0; k <= 14; k++) {
          const u = k / 14;
          const ang = u * Math.PI * 1.6 + t * 0.65;
          const rad = 0.14 + u * (0.62 + t * 0.16);
          pts.push([Math.cos(ang) * rad * 0.95, Math.sin(ang) * rad * 0.72]);
        }
        emitPolylineRibbon(cmds, pts, 0.0085);
      }
      return cmds;
    }

    case 'techwire-gyro-crosshair-globe': {
      emitRing(cmds, 0, 0, 0.88, 0.855, 36);
      emitRing(cmds, 0, 0, 0.68, 0.655, 32);
      emitRing(cmds, 0, 0, 0.46, 0.435, 28);
      for (const rx of [0.16, 0.34]) {
        emitEllipseRing(cmds, 0, 0, rx, 0.46, 0.015, 0, 24);
      }
      for (const ry of [0.15, 0.32]) {
        emitEllipseRing(cmds, 0, 0, 0.46, ry, 0.015, 0, 24);
      }
      emitSeg(cmds, -0.92, 0, 0.92, 0, 0.012);
      emitSeg(cmds, 0, -0.92, 0, 0.92, 0.012);
      return cmds;
    }

    case 'techwire-warped-lattice-square': {
      const n = 9;
      const warp = (u: number, v: number): Pt => {
        const d = Math.hypot(u, v);
        const k = 1 + 0.36 * (1 - d * 0.65);
        return [Math.max(-0.88, Math.min(0.88, u * 0.72 * k)), Math.max(-0.88, Math.min(0.88, v * 0.72 * k))];
      };
      for (let i = 0; i <= n; i++) {
        const f = -1 + (2 * i) / n;
        const rowPts: Pt[] = [];
        const colPts: Pt[] = [];
        for (let j = 0; j <= 12; j++) {
          const g = -1 + (2 * j) / 12;
          rowPts.push(warp(g, f));
          colPts.push(warp(f, g));
        }
        emitPolylineRibbon(cmds, rowPts, 0.011);
        emitPolylineRibbon(cmds, colPts, 0.011);
      }
      return cmds;
    }

    case 'techwire-spiral-latitude-sphere': {
      emitRing(cmds, 0, 0, 0.86, 0.83, 36);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI;
        emitEllipseRing(cmds, 0, 0, 0.85, 0.34, 0.014, a, 24);
      }
      return cmds;
    }

    case 'techwire-double-spiral-shell': {
      for (const sign of [-1, 1] as const) {
        for (let k = 0; k < 6; k++) {
          const cx = sign * (0.28 - k * 0.035);
          const cy = sign * 0.06;
          emitEllipseRing(cmds, cx, cy, 0.22 + k * 0.08, 0.18 + k * 0.065, 0.013, sign * 0.4, 24);
        }
      }
      return cmds;
    }

    case 'techwire-dual-sine-oscilloscope': {
      emitRect(cmds, -0.9, -0.52, 1.8, 0.022);
      emitRect(cmds, -0.9, 0.498, 1.8, 0.022);
      emitRect(cmds, -0.9, -0.52, 0.022, 1.04);
      emitRect(cmds, 0.878, -0.52, 0.022, 1.04);
      emitSeg(cmds, -0.88, 0, 0.88, 0, 0.01);
      for (const [amp, freq, phase] of [
        [0.36, 2.0, 0],
        [0.24, 2.0, Math.PI * 0.65],
        [0.14, 3.0, Math.PI * 0.25],
      ] as const) {
        const pts: Pt[] = [];
        for (let k = 0; k <= 36; k++) {
          const u = -1 + (2 * k) / 36;
          pts.push([u * 0.86, Math.sin(u * Math.PI * freq + phase) * amp]);
        }
        emitPolylineRibbon(cmds, pts, 0.011);
      }
      return cmds;
    }

    case 'techwire-cpu-chip-traces': {
      emitRect(cmds, -0.34, -0.34, 0.68, 0.68);
      emitRect(cmds, -0.26, -0.26, 0.52, 0.52);
      emitRect(cmds, -0.84, -0.84, 1.68, 0.032);
      emitRect(cmds, -0.84, 0.808, 1.68, 0.032);
      emitRect(cmds, -0.84, -0.84, 0.032, 1.68);
      emitRect(cmds, 0.808, -0.84, 0.032, 1.68);
      for (const off of [-0.22, 0, 0.22]) {
        emitSeg(cmds, off, -0.34, off, -0.78, 0.016);
        emitSeg(cmds, off, 0.34, off, 0.78, 0.016);
        emitSeg(cmds, -0.34, off, -0.78, off, 0.016);
        emitSeg(cmds, 0.34, off, 0.78, off, 0.016);
        emitCircle(cmds, off, -0.78, 0.036, 10);
        emitCircle(cmds, off, 0.78, 0.036, 10);
      }
      return cmds;
    }

    case 'techwire-pixel-bar-skyline': {
      const cols = 16;
      const cell = 0.095;
      for (let c = 0; c < cols; c++) {
        const h = 3 + Math.round(Math.abs(Math.sin(c * 1.45) * 6 + Math.cos(c * 2.9) * 3));
        const x = -0.84 + c * 0.105;
        for (let r = 0; r < h; r++) {
          const y = 0.74 - r * 0.105;
          emitRect(cmds, x, y, cell * 0.72, cell * 0.72);
        }
      }
      return cmds;
    }

    case 'techwire-circuit-node-cluster': {
      const traces: Pt[][] = [
        [[-0.86, 0.4], [-0.42, 0.4], [-0.22, 0.2], [0.24, 0.2], [0.44, 0.42], [0.84, 0.42]],
        [[-0.82, 0.0], [-0.36, 0.0], [-0.12, -0.24], [0.36, -0.24], [0.58, -0.02], [0.86, -0.02]],
        [[-0.64, -0.48], [-0.18, -0.48], [0.06, -0.68], [0.66, -0.68]],
        [[-0.56, 0.68], [-0.14, 0.68], [0.04, 0.48], [0.52, 0.48]],
      ];
      for (const tr of traces) {
        emitPolylineRibbon(cmds, tr, 0.014);
        emitCircle(cmds, tr[0][0], tr[0][1], 0.038, 10);
        emitCircle(cmds, tr[tr.length - 1][0], tr[tr.length - 1][1], 0.038, 10);
      }
      return cmds;
    }

    case 'techwire-cone-lattice-sweep': {
      const rows = 10;
      const cols = 14;
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1);
          const x = -0.82 + u * 1.64;
          const spread = 0.14 + Math.abs(u - 0.35) * 0.92;
          const y = (v - 0.5) * spread + Math.sin(u * Math.PI * 1.4) * 0.24;
          const rad = 0.015 + (1 - Math.abs(v - 0.5) * 1.4) * 0.018;
          emitCircle(cmds, x, y, Math.max(0.01, rad), 8);
        }
      }
      return cmds;
    }

    case 'techwire-horizontal-scan-sphere': {
      const rows = 15;
      const r = 0.84;
      for (let i = 0; i < rows; i++) {
        const t = i / (rows - 1);
        const y = -r + t * r * 2;
        const dx = Math.sqrt(Math.max(0, r * r - y * y));
        if (dx > 0.04) {
          emitSeg(cmds, -dx, y, dx, y, 0.016);
        }
      }
      return cmds;
    }

    case 'techwire-nautilus-tri-vortex': {
      const steps = 28;
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const a = t * Math.PI * 3.6;
        const r = 0.14 + t * 0.74;
        const cx = Math.cos(a) * r * 0.52;
        const cy = Math.sin(a) * r * 0.52;
        const r2 = 0.14 + (t + 0.18) * 0.5;
        const p1: Pt = [cx + Math.cos(a) * r2 * 0.45, cy + Math.sin(a) * r2 * 0.45];
        const p2: Pt = [cx + Math.cos(a + 2.1) * r2 * 0.4, cy + Math.sin(a + 2.1) * r2 * 0.4];
        const p3: Pt = [cx + Math.cos(a + 4.2) * r2 * 0.4, cy + Math.sin(a + 4.2) * r2 * 0.4];
        emitSeg(cmds, p1[0], p1[1], p2[0], p2[1], 0.009);
        emitSeg(cmds, p2[0], p2[1], p3[0], p3[1], 0.009);
        emitSeg(cmds, p3[0], p3[1], p1[0], p1[1], 0.009);
      }
      return cmds;
    }

    case 'techwire-radial-circuit-hub': {
      const rays = 24;
      emitRing(cmds, 0, 0, 0.24, 0.21, 24);
      emitRing(cmds, 0, 0, 0.62, 0.59, 32);
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const rEnd = i % 2 === 0 ? 0.88 : 0.72;
        const x1 = Math.cos(a) * 0.24;
        const y1 = Math.sin(a) * 0.24;
        const x2 = Math.cos(a) * rEnd;
        const y2 = Math.sin(a) * rEnd;
        emitSeg(cmds, x1, y1, x2, y2, 0.011);
        emitCircle(cmds, x2, y2, 0.028, 8);
      }
      return cmds;
    }

    case 'techwire-neural-node-fan': {
      const layers: Pt[][] = [
        [[-0.78, -0.35], [-0.78, 0.0], [-0.78, 0.35]],
        [[-0.24, -0.64], [-0.24, -0.22], [-0.24, 0.22], [-0.24, 0.64]],
        [[0.32, -0.44], [0.32, 0.0], [0.32, 0.44]],
        [[0.80, -0.18], [0.80, 0.18]],
      ];
      for (let l = 0; l < layers.length - 1; l++) {
        for (const p1 of layers[l]) {
          for (const p2 of layers[l + 1]) {
            emitSeg(cmds, p1[0], p1[1], p2[0], p2[1], 0.009);
          }
        }
      }
      for (const layer of layers) {
        for (const [x, y] of layer) {
          emitRing(cmds, x, y, 0.065, 0.032, 14);
        }
      }
      return cmds;
    }

    case 'techwire-isometric-cube-chain': {
      for (const [cx, cy, s] of [
        [-0.45, -0.38, 0.26],
        [0.0, 0.0, 0.32],
        [0.45, 0.38, 0.26],
      ] as const) {
        const pts: Pt[] = [];
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3;
          pts.push([cx + Math.cos(a) * s, cy + Math.sin(a) * s]);
        }
        for (let k = 0; k < 6; k++) {
          emitSeg(cmds, pts[k][0], pts[k][1], pts[(k + 1) % 6][0], pts[(k + 1) % 6][1], 0.013);
          if (k % 2 === 0) emitSeg(cmds, cx, cy, pts[k][0], pts[k][1], 0.012);
        }
      }
      return cmds;
    }

    case 'techwire-sacred-hex-lattice': {
      const outer: Pt[] = [];
      const inner: Pt[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        outer.push([Math.cos(a) * 0.84, Math.sin(a) * 0.84]);
        inner.push([Math.cos(a) * 0.42, Math.sin(a) * 0.42]);
      }
      for (let k = 0; k < 6; k++) {
        emitSeg(cmds, outer[k][0], outer[k][1], outer[(k + 1) % 6][0], outer[(k + 1) % 6][1], 0.014);
        emitSeg(cmds, outer[k][0], outer[k][1], outer[(k + 2) % 6][0], outer[(k + 2) % 6][1], 0.011);
        emitSeg(cmds, 0, 0, outer[k][0], outer[k][1], 0.011);
        emitSeg(cmds, inner[k][0], inner[k][1], inner[(k + 1) % 6][0], inner[(k + 1) % 6][1], 0.011);
        emitCircle(cmds, outer[k][0], outer[k][1], 0.042, 10);
      }
      emitCircle(cmds, 0, 0, 0.055, 12);
      return cmds;
    }

    case 'techwire-hyperbolic-peak-fan': {
      const top: Pt = [0, -0.84];
      const baseCount = 15;
      for (let i = 0; i < baseCount; i++) {
        const u = i / (baseCount - 1);
        const bx = -0.86 + u * 1.72;
        const by = 0.72 - Math.cos((u - 0.5) * Math.PI) * 0.24;
        emitSeg(cmds, top[0], top[1], bx, by, 0.01);
        emitCircle(cmds, bx, by, 0.028, 8);
      }
      emitCircle(cmds, top[0], top[1], 0.048, 12);
      return cmds;
    }

    case 'techwire-brain-wireframe-net': {
      const nodes: Pt[] = [
        [-0.56, -0.18], [-0.36, -0.52], [0.02, -0.62], [0.42, -0.48], [0.64, -0.14],
        [0.58, 0.24], [0.22, 0.42], [0.06, 0.72], [-0.14, 0.42], [-0.52, 0.22],
        [-0.18, -0.16], [0.20, -0.14], [0.16, 0.14], [-0.16, 0.16],
      ];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
          if (d < 0.52) {
            emitSeg(cmds, nodes[i][0], nodes[i][1], nodes[j][0], nodes[j][1], 0.012);
          }
        }
      }
      for (const [x, y] of nodes) {
        emitCircle(cmds, x, y, 0.04, 10);
      }
      return cmds;
    }

    case 'techwire-curved-ribbon-helix': {
      const count = 14;
      for (let i = 0; i < count; i++) {
        const f = i / (count - 1);
        const pts: Pt[] = [];
        for (let k = 0; k <= 16; k++) {
          const u = k / 16;
          const a = u * Math.PI * 2;
          const x = Math.cos(a) * (0.58 + f * 0.24) + Math.sin(a * 2 + f) * 0.14;
          const y = Math.sin(a) * (0.48 + f * 0.22) - Math.cos(a * 2 - f) * 0.16;
          pts.push([x * 0.88, y * 0.88]);
        }
        emitPolylineRibbon(cmds, pts, 0.0085);
      }
      return cmds;
    }

    case 'techwire-toroidal-orbital-cage': {
      emitRing(cmds, 0, 0, 0.86, 0.835, 36);
      for (const rx of [0.22, 0.46, 0.68]) {
        emitEllipseRing(cmds, 0, 0, rx, 0.84, 0.014, 0, 28);
      }
      for (const ry of [0.24, 0.54]) {
        emitEllipseRing(cmds, 0, 0, 0.84, ry, 0.014, 0, 28);
      }
      emitSeg(cmds, -0.9, 0, 0.9, 0, 0.011);
      emitSeg(cmds, 0, -0.9, 0, 0.9, 0.011);
      return cmds;
    }

    case 'techwire-radial-dash-cyclone': {
      const arms = 18;
      const rings = 5;
      for (let r = 1; r <= rings; r++) {
        const rad = 0.14 + r * 0.14;
        for (let i = 0; i < arms; i++) {
          const a = (i / arms) * Math.PI * 2 + r * 0.22;
          const x1 = Math.cos(a) * rad;
          const y1 = Math.sin(a) * rad;
          const x2 = Math.cos(a + 0.12) * (rad + 0.09);
          const y2 = Math.sin(a + 0.12) * (rad + 0.09);
          emitSeg(cmds, x1, y1, x2, y2, 0.014);
        }
      }
      return cmds;
    }

    case 'techwire-isometric-crystal-hex': {
      const outer: Pt[] = [];
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        outer.push([Math.cos(a) * 0.84, Math.sin(a) * 0.84]);
      }
      const mid: Pt[] = [];
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        mid.push([Math.cos(a) * 0.44, Math.sin(a) * 0.44]);
      }
      for (let k = 0; k < 6; k++) {
        emitSeg(cmds, outer[k][0], outer[k][1], outer[(k + 1) % 6][0], outer[(k + 1) % 6][1], 0.014);
        emitSeg(cmds, mid[k][0], mid[k][1], mid[(k + 1) % 6][0], mid[(k + 1) % 6][1], 0.011);
        emitSeg(cmds, 0, 0, outer[k][0], outer[k][1], 0.011);
        emitSeg(cmds, outer[k][0], outer[k][1], mid[(k + 1) % 6][0], mid[(k + 1) % 6][1], 0.009);
        emitCircle(cmds, outer[k][0], outer[k][1], 0.036, 10);
      }
      emitCircle(cmds, 0, 0, 0.048, 10);
      return cmds;
    }

    default:
      return cmds;
  }
}
