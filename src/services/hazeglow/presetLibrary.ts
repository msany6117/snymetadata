import {
  parseConfig,
  type Effect,
  type EffectColorMode,
  type GradientConfig,
  type MeshPoint,
  type Motion,
  type Shape,
} from "./config";

export const NEW_PRESET_GROUPS = [
  "Atmosphere",
  "Glassworks",
  "Liquid Metal",
  "Neon Cyber",
  "Print Lab",
  "Architectural",
  "Organic Craft",
  "Cinema Light",
  "Botanical & Earth",
  "Cosmic & Astral",
  "Chromatic Studio",
] as const;

export type NewPresetGroup = (typeof NEW_PRESET_GROUPS)[number];

export interface CuratedPresetItem {
  id: string;
  label: string;
  group: NewPresetGroup;
  config: GradientConfig;
}

type PresetTuple = readonly [
  id: string,
  label: string,
  shape: Shape,
  motion: Motion,
  effect: Effect,
  background: string,
  palette: readonly string[],
  seed: number,
  options?: {
    size?: [number, number];
    center?: [number, number];
    roundness?: number;
    softness?: number;
    rotation?: number;
    rampDirection?: number;
    angle?: number;
    warp?: number;
    warpScale?: number;
    grain?: number;
    speed?: number;
    effectSize?: number;
    effectAmount?: number;
    effectColorMode?: EffectColorMode;
  },
];

// Deterministic organic mesh layout so every mesh preset has rich, non-uniform balance
// with zero runtime randomness or allocation overhead during rendering.
function buildCuratedMesh(palette: readonly string[], seed: number): MeshPoint[] {
  const count = Math.min(Math.max(palette.length, 5), 8);
  const pts: MeshPoint[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.35) / count) * Math.PI * 2 + (seed % 37) * 0.17;
    const h1 = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const h2 = Math.sin(seed * 39.3468 + i * 11.135) * 24634.6345;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const radius = 0.24 + (i % 2 === 0 ? 0.18 : 0.08) + r1 * 0.14;
    const x = Math.min(0.95, Math.max(0.05, 0.5 + Math.cos(a) * radius + (r2 - 0.5) * 0.14));
    const y = Math.min(0.95, Math.max(0.05, 0.5 + Math.sin(a) * radius + (r1 - 0.5) * 0.12));
    pts.push([Number(x.toFixed(3)), Number(y.toFixed(3)), palette[i % palette.length]]);
  }
  return pts;
}

function buildGroup(group: NewPresetGroup, entries: readonly PresetTuple[]): CuratedPresetItem[] {
  return entries.map(([id, label, shape, motion, effect, background, palette, seed, opts = {}]) => {
    const isMesh = shape === "mesh";
    const angle = opts.angle ?? ((seed * 29) % 360);
    const rotation = opts.rotation ?? (shape === "pill" || shape === "band" || shape === "wave" ? 0 : (seed * 17) % 45);
    const center: [number, number] = opts.center ?? [
      Number((0.46 + ((seed * 13) % 9) * 0.01).toFixed(2)),
      Number((0.46 + ((seed * 7) % 9) * 0.01).toFixed(2)),
    ];
    const size: [number, number] = opts.size ?? (shape === "band" ? [1.05, 0.58] : shape === "ring" ? [0.88, 0.88] : shape === "arch" ? [0.78, 0.9] : [0.92, 0.82]);

    return {
      id,
      label,
      group,
      config: parseConfig({
        seed,
        shape,
        center,
        size,
        roundness: opts.roundness ?? (shape === "pill" ? 0.88 : 0.62),
        softness: opts.softness ?? 0.52,
        rotation,
        rampDirection: opts.rampDirection ?? (shape === "ring" || shape === "rays" ? 0.2 : 0.72),
        angle,
        warp: opts.warp ?? (isMesh ? 0.44 : 0.22),
        warpScale: opts.warpScale ?? 1.15,
        palette: [...palette],
        background,
        mesh: isMesh ? buildCuratedMesh(palette, seed) : [],
        grain: opts.grain ?? (effect === "none" ? 0.24 : 0.14),
        motion,
        speed: opts.speed ?? 0.72,
        effect,
        effectSize: opts.effectSize ?? 22,
        effectAmount: opts.effectAmount ?? 0.72,
        effectColorMode: opts.effectColorMode ?? "palette",
      }),
    };
  });
}

// 1. Atmosphere (20) — quiet editorial luxury, misty washes, soft diffusion
const ATMOSPHERE_PRESETS: readonly PresetTuple[] = [
  ["nordic-linen", "Nordic Linen", "mesh", "drift", "none", "#f2efe9", ["#ffffff", "#e5dfd3", "#c8bfb2", "#9ca8b0", "#d4cfc6"], 301, { softness: 0.78, warp: 0.34, grain: 0.28, speed: 0.48 }],
  ["kyoto-mist", "Kyoto Mist", "band", "breathe", "none", "#10161a", ["#0f172a", "#334155", "#94a3b8", "#e2e8f0", "#f8fafc"], 302, { size: [1.1, 0.56], softness: 0.72, angle: 92, grain: 0.3, speed: 0.5 }],
  ["cashmere-dawn", "Cashmere Dawn", "pill", "float", "haze_glow", "#1c1317", ["#2b1a22", "#6e4452", "#c88d8f", "#f3d1c6", "#fff5ee"], 303, { effectSize: 34, effectAmount: 0.58, effectColorMode: "blend", softness: 0.7 }],
  ["alabaster-veil", "Alabaster Veil", "blob", "glide", "soft_aura", "#eceae4", ["#fdfcfa", "#dcd6cb", "#b8b2a8", "#8f98a1", "#f4f1eb"], 304, { effectSize: 28, effectAmount: 0.52, softness: 0.68, speed: 0.45 }],
  ["midnight-velvet", "Midnight Velvet", "mesh", "flow", "velvet_glow", "#060714", ["#090b24", "#1b2459", "#3b4cca", "#7c6cf0", "#c7d2fe"], 305, { effectSize: 30, effectAmount: 0.56, effectColorMode: "blend", softness: 0.74 }],
  ["champagne-air", "Champagne Air", "arch", "bloom", "dream_haze", "#16110b", ["#241b12", "#75593b", "#c9a676", "#f3dfc1", "#fffaf0"], 306, { effectSize: 32, effectAmount: 0.54, effectColorMode: "blend" }],
  ["cloud-atelier", "Cloud Atelier", "mesh", "velvet_cascade", "none", "#edf1f7", ["#ffffff", "#dbeafe", "#e0e7ff", "#f3e8ff", "#cbd5e1"], 307, { softness: 0.8, warp: 0.38, grain: 0.22 }],
  ["slate-stillness", "Slate Stillness", "wave", "tidal_surge", "satin", "#0b0f14", ["#0f172a", "#1e293b", "#475569", "#94a3b8", "#dbeafe"], 308, { effectSize: 24, effectAmount: 0.48, angle: 78 }],
  ["blush-porcelain", "Blush Porcelain", "ring", "breathe", "soft_focus_bloom", "#fbf2f0", ["#ffe4e6", "#fecdd3", "#f5d0fe", "#e2e8f0", "#ffffff"], 309, { effectSize: 30, effectAmount: 0.52, effectColorMode: "blend" }],
  ["espresso-silk", "Espresso Silk", "mesh", "swirl", "silk_glow", "#0e0806", ["#1f120d", "#4a2b1d", "#8c583c", "#d6a782", "#f7e7d8"], 310, { effectSize: 28, effectAmount: 0.55, softness: 0.68 }],
  ["glacier-whisper", "Glacier Whisper", "band", "glide", "none", "#06131c", ["#082f49", "#0369a1", "#38bdf8", "#bae6fd", "#f0f9ff"], 311, { size: [1.15, 0.5], angle: 64, softness: 0.72, grain: 0.2 }],
  ["pebble-fog", "Pebble Fog", "pill", "drift", "vintage_grain", "#d8d5ce", ["#f5f3ef", "#c9c4b9", "#9c968b", "#646059", "#e6e2da"], 312, { effectSize: 16, effectAmount: 0.48, effectColorMode: "blend", grain: 0.36 }],
  ["lavender-quiet", "Lavender Quiet", "clover", "float", "haze_glow", "#130f1e", ["#2e1065", "#5b21b6", "#a78bfa", "#ddd6fe", "#f5f3ff"], 313, { effectSize: 32, effectAmount: 0.52, effectColorMode: "blend" }],
  ["monolith-mist", "Monolith Mist", "cross", "breathe", "none", "#0a0a0c", ["#18181b", "#3f3f46", "#71717a", "#d4d4d8", "#fafafa"], 314, { softness: 0.7, warp: 0.14, grain: 0.34, speed: 0.44 }],
  ["rosewater-drift", "Rosewater Drift", "mesh", "liquid", "watercolor", "#faf3f1", ["#fde2e4", "#fad2e1", "#e2ece9", "#cddafd", "#fff1e6"], 315, { effectSize: 26, effectAmount: 0.46, softness: 0.72 }],
  ["fjord-dusk", "Fjord Dusk", "band", "aurora", "none", "#050d17", ["#0c1f38", "#1d4e68", "#4f8fa3", "#a8c7cf", "#f0d9c8"], 316, { size: [1.08, 0.62], angle: 95, softness: 0.66 }],
  ["pearl-horizon", "Pearl Horizon", "crescent", "pendulum", "aurora_halo", "#0f1018", ["#1e1b4b", "#4338ca", "#818cf8", "#e0e7ff", "#fef3c7"], 317, { effectSize: 28, effectAmount: 0.54, rotation: 18 }],
  ["linen-apricot", "Linen Apricot", "mesh", "morphing", "none", "#fbf5ee", ["#fff7ed", "#fed7aa", "#fdba74", "#fecaca", "#f5ebe0"], 318, { softness: 0.76, warp: 0.4, grain: 0.2 }],
  ["charcoal-halo", "Charcoal Halo", "ring", "pulse", "rim_light", "#050506", ["#09090b", "#27272a", "#52525b", "#a1a1aa", "#f4f4f5"], 319, { effectSize: 20, effectAmount: 0.62, speed: 0.52 }],
  ["silver-poise", "Silver Poise", "blob", "drift", "frosted", "#12151c", ["#1e293b", "#475569", "#94a3b8", "#e2e8f0", "#ffffff"], 320, { effectSize: 18, effectAmount: 0.5, softness: 0.68 }],
];

// 2. Glassworks (20) — refractive, fluted, reeded, prism, cathedral, tile glass
const GLASSWORKS_PRESETS: readonly PresetTuple[] = [
  ["cobalt-flute", "Cobalt Flute", "mesh", "flow", "reeded", "#030718", ["#0a1045", "#1d4ed8", "#38bdf8", "#a5f3fc", "#eef2ff"], 321, { effectSize: 22, effectAmount: 0.72, warp: 0.36 }],
  ["amber-prism-tile", "Amber Prism Tile", "mesh", "drift", "tile_refract", "#120904", ["#3b1206", "#b45309", "#f59e0b", "#fde68a", "#fff7ed"], 322, { effectSize: 28, effectAmount: 0.84, effectColorMode: "blend" }],
  ["rose-cathedral", "Rose Cathedral", "arch", "bloom", "cathedral_glass", "#120612", ["#2e1065", "#9d174d", "#f43f5e", "#fda4af", "#fef3c7"], 323, { effectSize: 24, effectAmount: 0.78 }],
  ["jade-lens-array", "Jade Lens Array", "mesh", "ripple", "lens_array", "#03120e", ["#064e3b", "#059669", "#34d399", "#a7f3d0", "#ecfdf5"], 324, { effectSize: 24, effectAmount: 0.76 }],
  ["smoked-quartz", "Smoked Quartz", "diamond", "harmonic_twist", "smoked_glass", "#09090b", ["#18181b", "#3f3f46", "#78716c", "#d6d3d1", "#fafaf9"], 325, { effectSize: 22, effectAmount: 0.72 }],
  ["dichroic-drift", "Dichroic Drift", "band", "prism", "dichroic_pane", "#060512", ["#312e81", "#06b6d4", "#ec4899", "#facc15", "#e0f2fe"], 326, { effectSize: 24, effectAmount: 0.8, angle: 42 }],
  ["rain-on-indigo", "Rain on Indigo", "mesh", "tidal_surge", "rain_glass", "#040a18", ["#0f172a", "#1e3a8a", "#3b82f6", "#93c5fd", "#e0f2fe"], 327, { effectSize: 20, effectAmount: 0.76 }],
  ["ribbed-champagne", "Ribbed Champagne", "pill", "glide", "ribbed_cylinder", "#140e07", ["#451a03", "#92400e", "#d97706", "#fcd34d", "#fffbeb"], 328, { effectSize: 22, effectAmount: 0.78 }],
  ["frosted-orchid", "Frosted Orchid", "clover", "breathe", "frosted_prism", "#12081a", ["#4c1d95", "#9333ea", "#e879f9", "#fbcfe8", "#fdf4ff"], 329, { effectSize: 24, effectAmount: 0.74 }],
  ["emerald-block", "Emerald Block", "hex", "shear", "glass_block", "#021410", ["#022c22", "#047857", "#10b981", "#6ee7b7", "#f0fdf4"], 330, { effectSize: 26, effectAmount: 0.72 }],
  ["prism-iceberg", "Prism Iceberg", "mesh", "mirage_shimmer", "water_prism", "#03131f", ["#082f49", "#0284c7", "#22d3ee", "#a5f3fc", "#f8fafc"], 331, { effectSize: 22, effectAmount: 0.74 }],
  ["ember-fluted-wall", "Ember Fluted Wall", "band", "velvet_cascade", "fluted_ember", "#120604", ["#2d0a04", "#9a2a0a", "#ea580c", "#fb923c", "#ffedd5"], 332, { effectSize: 28, effectAmount: 0.88, effectColorMode: "palette", angle: 90 }],
  ["cyan-fluted-wall", "Cyan Fluted Wall", "band", "aurora", "fluted_ember", "#031018", ["#082f49", "#0284c7", "#22d3ee", "#67e8f9", "#ecfeff"], 333, { effectSize: 26, effectAmount: 0.86, effectColorMode: "palette", angle: 90 }],
  ["bevel-sapphire", "Bevel Sapphire", "star", "spin", "bevel_mosaic", "#040818", ["#172554", "#1d4ed8", "#60a5fa", "#c4b5fd", "#f8fafc"], 334, { effectSize: 24, effectAmount: 0.78, speed: 0.45 }],
  ["ruby-facet", "Ruby Facet", "diamond", "kaleido", "crystal_facet", "#150309", ["#4c0519", "#be123c", "#fb7185", "#fda4af", "#fff1f2"], 335, { effectSize: 22, effectAmount: 0.82, speed: 0.46 }],
  ["liquid-crystal", "Liquid Crystal", "mesh", "metaballs_merging", "liquid_glass", "#040c14", ["#0f172a", "#0e7490", "#2dd4bf", "#a78bfa", "#f0f9ff"], 336, { effectSize: 26, effectAmount: 0.78 }],
  ["vermilion-tile", "Vermilion Tile", "wave", "flow", "tile_refract", "#160705", ["#450a0a", "#b91c1c", "#f97316", "#fde047", "#fff7ed"], 337, { effectSize: 24, effectAmount: 0.86, effectColorMode: "blend" }],
  ["optical-mint", "Optical Mint", "ring", "orbit", "crystal_refract", "#051412", ["#064e3b", "#0d9488", "#5eead4", "#ccfbf1", "#ffffff"], 338, { effectSize: 24, effectAmount: 0.78 }],
  ["studio-lens-orb", "Studio Lens Orb", "pill", "float", "glass_sphere", "#0a0718", ["#1e1b4b", "#4f46e5", "#06b6d4", "#f472b6", "#f8fafc"], 339, { size: [0.84, 0.84], roundness: 0.96, effectSize: 28, effectAmount: 0.78 }],
  ["opal-diamond-cut", "Opal Diamond Cut", "hex", "harmonic_twist", "diamond_lens", "#0b0816", ["#312e81", "#7c3aed", "#ec4899", "#38bdf8", "#fef9c3"], 340, { effectSize: 24, effectAmount: 0.78 }],
];

// 3. Liquid Metal (20) — silk chrome, mercury, oil sheen, metaballs, molten alloys
const LIQUID_METAL_PRESETS: readonly PresetTuple[] = [
  ["cobalt-silk", "Cobalt Silk", "mesh", "liquid", "liquid_silk", "#030514", ["#0b1354", "#1d4ed8", "#6366f1", "#c4b5fd", "#e0f2fe"], 341, { effectSize: 28, effectAmount: 0.92, effectColorMode: "palette" }],
  ["molten-copper-silk", "Molten Copper Silk", "mesh", "silk_ribbon", "liquid_silk", "#120603", ["#3f1204", "#b45309", "#ea580c", "#fb923c", "#ffedd5"], 342, { effectSize: 28, effectAmount: 0.92, effectColorMode: "palette" }],
  ["silver-mercury", "Silver Mercury", "mesh", "metaballs_merging", "mercury_wave", "#090a0d", ["#18181b", "#52525b", "#a1a1aa", "#e4e4e7", "#ffffff"], 343, { effectSize: 24, effectAmount: 0.84 }],
  ["emerald-mercury", "Emerald Mercury", "blob", "morphing", "mercury_wave", "#03100d", ["#022c22", "#059669", "#34d399", "#a7f3d0", "#ecfdf5"], 344, { effectSize: 26, effectAmount: 0.82 }],
  ["chrome-horizon", "Chrome Horizon", "band", "glide", "chrome_mirror", "#07090f", ["#0f172a", "#475569", "#cbd5e1", "#f8fafc", "#38bdf8"], 345, { effectSize: 24, effectAmount: 0.8, angle: 88 }],
  ["rose-gold-melt", "Rose Gold Melt", "mesh", "flow", "silk_melt", "#170b0d", ["#4c1d24", "#9f4a54", "#e6a49d", "#fce7f3", "#fff7ed"], 346, { effectSize: 28, effectAmount: 0.78 }],
  ["obsidian-oil", "Obsidian Oil", "mesh", "swirl", "oil_reflection", "#05060a", ["#09090b", "#0e7490", "#7c3aed", "#ec4899", "#facc15"], 347, { effectSize: 28, effectAmount: 0.8 }],
  ["titanium-ripple", "Titanium Ripple", "ring", "ripple", "chrome", "#090b10", ["#1e293b", "#64748b", "#cbd5e1", "#f1f5f9", "#94a3b8"], 348, { effectSize: 22, effectAmount: 0.76 }],
  ["liquid-gold-flow", "Liquid Gold Flow", "wave", "lava_lamp", "honey_drip", "#140b02", ["#451a03", "#a16207", "#eab308", "#fde047", "#fef9c3"], 349, { effectSize: 26, effectAmount: 0.8 }],
  ["pearl-iridescence", "Pearl Iridescence", "clover", "harmonic_twist", "iridescent_hologram", "#11101d", ["#a5b4fc", "#f9a8d4", "#6ee7b7", "#fde68a", "#f8fafc"], 350, { effectSize: 26, effectAmount: 0.82, effectColorMode: "palette" }],
  ["magenta-chrome", "Magenta Chrome", "pill", "metaballs_merging", "chrome_mirror", "#140512", ["#4a044e", "#a21caf", "#e879f9", "#f5d0fe", "#ffffff"], 351, { effectSize: 24, effectAmount: 0.78 }],
  ["indigo-ink-swirl", "Indigo Ink Swirl", "mesh", "vortex", "ink_swirl", "#060814", ["#1e1b4b", "#3730a3", "#06b6d4", "#818cf8", "#eef2ff"], 352, { effectSize: 28, effectAmount: 0.8, speed: 0.65 }],
  ["bronze-fresnel", "Bronze Fresnel", "arch", "bloom", "fresnel_gloss", "#120a05", ["#29150b", "#78350f", "#b45309", "#f59e0b", "#fef3c7"], 353, { effectSize: 22, effectAmount: 0.76 }],
  ["platinum-silk", "Platinum Silk", "mesh", "drift", "liquid_silk", "#0d0f14", ["#1f2937", "#4b5563", "#9ca3af", "#e5e7eb", "#ffffff"], 354, { effectSize: 30, effectAmount: 0.88, effectColorMode: "palette" }],
  ["holo-foil-wave", "Holo Foil Wave", "wave", "silk_ribbon", "iridescent", "#0c0716", ["#38bdf8", "#a855f7", "#ec4899", "#fbbf24", "#34d399"], 355, { effectSize: 26, effectAmount: 0.82 }],
  ["jade-silk-fold", "Jade Silk Fold", "mesh", "morphing", "liquid_silk", "#02120f", ["#064e3b", "#059669", "#10b981", "#6ee7b7", "#ecfdf5"], 356, { effectSize: 26, effectAmount: 0.9, effectColorMode: "palette" }],
  ["kaleido-mercury", "Kaleido Mercury", "star", "kaleido", "kaleido_mirror", "#090a12", ["#1e1b4b", "#6366f1", "#22d3ee", "#e2e8f0", "#ffffff"], 357, { effectSize: 22, effectAmount: 0.78, speed: 0.45 }],
  ["crimson-gloss", "Crimson Gloss", "heart", "pulse", "fresnel_gloss", "#180408", ["#4c0519", "#be123c", "#f43f5e", "#fda4af", "#fff1f2"], 358, { effectSize: 24, effectAmount: 0.76, speed: 0.6 }],
  ["quicksilver-lagoon", "Quicksilver Lagoon", "band", "tidal_surge", "mirror_pool", "#031116", ["#083344", "#0e7490", "#06b6d4", "#67e8f9", "#ecfeff"], 359, { effectSize: 26, effectAmount: 0.8 }],
  ["aurum-shock", "Aurum Shock", "ring", "pulse", "shock_wave", "#100a03", ["#422006", "#a16207", "#f59e0b", "#fde047", "#ffffff"], 360, { effectSize: 24, effectAmount: 0.74 }],
];

// 4. Neon Cyber (20) — cyber cyan, matrix rain, hologram, circuit trace, hyperspace
const NEON_CYBER_PRESETS: readonly PresetTuple[] = [
  ["matrix-emerald", "Matrix Emerald", "mesh", "data_stream", "matrix_rain", "#010804", ["#052e16", "#16a34a", "#4ade80", "#bbf7d0", "#ecfdf5"], 361, { effectSize: 16, effectAmount: 0.86, effectColorMode: "palette", speed: 0.85 }],
  ["cyan-matrix", "Cyan Matrix", "band", "data_stream", "matrix_rain", "#010912", ["#082f49", "#0284c7", "#22d3ee", "#67e8f9", "#ecfeff"], 362, { effectSize: 15, effectAmount: 0.86, effectColorMode: "palette", angle: 90 }],
  ["pcb-pulse", "PCB Pulse", "hex", "scan_sweep", "circuit_trace", "#030b12", ["#0f172a", "#06b6d4", "#38bdf8", "#a5f3fc", "#f0f9ff"], 363, { effectSize: 24, effectAmount: 0.84, effectColorMode: "palette" }],
  ["gold-circuit", "Gold Circuit", "diamond", "data_stream", "circuit_trace", "#0d0902", ["#451a03", "#d97706", "#fbbf24", "#fef08a", "#ffffff"], 364, { effectSize: 22, effectAmount: 0.84, effectColorMode: "palette" }],
  ["holo-biometric", "Holo Biometric", "ring", "scan_sweep", "hologram_projection", "#020b14", ["#0c4a6e", "#0ea5e9", "#38bdf8", "#bae6fd", "#f0f9ff"], 365, { effectSize: 16, effectAmount: 0.88, effectColorMode: "palette" }],
  ["magenta-holo", "Magenta Holo", "arch", "scan_sweep", "hologram_projection", "#120316", ["#4a044e", "#c026d3", "#e879f9", "#f5d0fe", "#ffffff"], 366, { effectSize: 16, effectAmount: 0.86, effectColorMode: "palette" }],
  ["warp-drive-blue", "Warp Drive Blue", "rays", "hyperspace_warp", "neon_bloom", "#020410", ["#0f172a", "#1d4ed8", "#38bdf8", "#e0f2fe", "#ffffff"], 367, { effectSize: 26, effectAmount: 0.78, speed: 0.9 }],
  ["acid-grid-wave", "Acid Grid Wave", "wave", "particle_morph", "wave_particles", "#060d04", ["#14532d", "#4d7c0f", "#a3e635", "#d9f99d", "#ffffff"], 368, { effectSize: 16, effectAmount: 0.92, effectColorMode: "palette" }],
  ["laser-coral", "Laser Coral", "cross", "hyperspace_warp", "laser_glow", "#12040a", ["#4c0519", "#e11d48", "#fb7185", "#fda4af", "#fff1f2"], 369, { effectSize: 24, effectAmount: 0.82 }],
  ["tokyo-glitch", "Tokyo Glitch", "mesh", "seismic", "glitch", "#050410", ["#06b6d4", "#7c3aed", "#ec4899", "#facc15", "#0f172a"], 370, { effectSize: 18, effectAmount: 0.68, speed: 0.78 }],
  ["cyber-chrome-edge", "Cyber Chrome Edge", "star", "spin", "neon_edge", "#050510", ["#1e1b4b", "#06b6d4", "#a855f7", "#f472b6", "#f8fafc"], 371, { effectSize: 20, effectAmount: 0.8, speed: 0.55 }],
  ["rgb-signal", "RGB Signal", "band", "quantum_flutter", "chromatic_aberration", "#04040a", ["#06b6d4", "#3b82f6", "#ec4899", "#f97316", "#f8fafc"], 372, { effectSize: 18, effectAmount: 0.72 }],
  ["crt-arcade", "CRT Arcade", "mesh", "pulse", "crt", "#06040f", ["#312e81", "#7c3aed", "#ec4899", "#22d3ee", "#fef08a"], 373, { effectSize: 14, effectAmount: 0.72 }],
  ["particle-cobalt", "Particle Cobalt", "mesh", "particle_morph", "wave_particles", "#020612", ["#172554", "#2563eb", "#38bdf8", "#a5f3fc", "#eef2ff"], 374, { effectSize: 16, effectAmount: 0.9, effectColorMode: "palette" }],
  ["plasma-violet", "Plasma Violet", "blob", "turbulence", "plasma_warp", "#080312", ["#2e1065", "#7e22ce", "#d946ef", "#38bdf8", "#f5f3ff"], 375, { effectSize: 26, effectAmount: 0.78 }],
  ["cyber-cyan-core", "Cyber Cyan Core", "pill", "orbit", "cyber_cyan", "#010d14", ["#083344", "#06b6d4", "#22d3ee", "#a5f3fc", "#ffffff"], 376, { effectSize: 26, effectAmount: 0.8 }],
  ["neural-trace", "Neural Trace", "clover", "morphing", "circuit_trace", "#040812", ["#1e1b4b", "#4f46e5", "#ec4899", "#22d3ee", "#f8fafc"], 377, { effectSize: 24, effectAmount: 0.84, effectColorMode: "palette" }],
  ["hyper-matrix", "Hyper Matrix", "mesh", "hyperspace_warp", "matrix", "#020a09", ["#064e3b", "#0d9488", "#2dd4bf", "#a7f3d0", "#ffffff"], 378, { effectSize: 14, effectAmount: 0.82 }],
  ["thermal-vision", "Thermal Vision", "mesh", "mirage_shimmer", "thermal", "#060412", ["#1e1b4b", "#7e22ce", "#f43f5e", "#f97316", "#fef08a"], 379, { effectSize: 24, effectAmount: 0.78 }],
  ["neon-synth-arch", "Neon Synth Arch", "arch", "data_stream", "dual_tone_bloom", "#090212", ["#312e81", "#c026d3", "#fb7185", "#38bdf8", "#fef9c3"], 380, { effectSize: 28, effectAmount: 0.78, effectColorMode: "blend" }],
];

// 5. Print Lab (20) — editorial halftone, risograph, dither, threshold, duotone, stipple
const PRINT_LAB_PRESETS: readonly PresetTuple[] = [
  ["editorial-ink", "Editorial Ink", "mesh", "drift", "editorial_halftone", "#f5f1e8", ["#18181b", "#3f3f46", "#d6d3d1", "#f5f1e8"], 381, { effectSize: 14, effectAmount: 0.84, effectColorMode: "palette", speed: 0.45 }],
  ["cobalt-halftone", "Cobalt Halftone", "band", "glide", "editorial_halftone", "#f4f2ec", ["#1d4ed8", "#1e3a8a", "#dbeafe", "#f8f6f0"], 382, { effectSize: 14, effectAmount: 0.84, effectColorMode: "palette", angle: 75 }],
  ["vermilion-riso", "Vermilion Riso", "pill", "breathe", "risograph", "#faf6ee", ["#dc2626", "#f97316", "#fde047", "#18181b", "#faf6ee"], 383, { effectSize: 12, effectAmount: 0.78, grain: 0.34 }],
  ["swiss-dither", "Swiss Dither", "band", "drift", "retro_dither", "#090a0d", ["#18181b", "#ef4444", "#f8fafc", "#a1a1aa"], 384, { effectSize: 10, effectAmount: 0.7, effectColorMode: "palette", angle: 90 }],
  ["lime-dither-pop", "Lime Dither Pop", "blob", "float", "retro_dither", "#050b04", ["#14532d", "#84cc16", "#ecfccb", "#09090b"], 385, { effectSize: 10, effectAmount: 0.72, effectColorMode: "palette" }],
  ["mono-threshold", "Mono Threshold", "mesh", "flow", "threshold", "#f6f5f2", ["#111111", "#f5f5f4", "#525252", "#e5e5e5"], 386, { effectSize: 32, effectAmount: 0.92, effectColorMode: "palette" }],
  ["cobalt-cutout", "Cobalt Cutout", "mesh", "morphing", "threshold", "#e0f2fe", ["#1d4ed8", "#e0f2fe", "#2563eb", "#f0f9ff"], 387, { effectSize: 30, effectAmount: 0.92, effectColorMode: "palette" }],
  ["terracotta-duo", "Terracotta Duo", "arch", "bloom", "duotone", "#1c0d09", ["#7c2d12", "#ea580c", "#fed7aa", "#fff7ed"], 388, { effectSize: 22, effectAmount: 0.85 }],
  ["stipple-cloud", "Stipple Cloud", "blob", "glide", "stipple", "#f6f3ed", ["#1e293b", "#475569", "#94a3b8", "#f6f3ed"], 389, { effectSize: 12, effectAmount: 0.74 }],
  ["engraved-ocean", "Engraved Ocean", "wave", "wave", "engraving", "#07111a", ["#0c4a6e", "#0ea5e9", "#bae6fd", "#f8fafc"], 390, { effectSize: 14, effectAmount: 0.78 }],
  ["crosshatch-plum", "Crosshatch Plum", "diamond", "drift", "crosshatch", "#f7f3f0", ["#4c0519", "#881337", "#f43f5e", "#fff1f2"], 391, { effectSize: 14, effectAmount: 0.74 }],
  ["bauhaus-poster", "Bauhaus Poster", "hex", "shear", "posterize", "#f6f1e3", ["#1d4ed8", "#ef4444", "#eab308", "#18181b", "#faf6ee"], 392, { effectSize: 18, effectAmount: 0.8 }],
  ["pop-ascii-coral", "Pop ASCII Coral", "pill", "drift", "ascii", "#0b0709", ["#be123c", "#fb7185", "#fde68a", "#ffffff"], 393, { effectSize: 12, effectAmount: 0.74 }],
  ["halftone-sunset", "Halftone Sunset", "rays", "spin", "halftone", "#140914", ["#4c1d95", "#e11d48", "#fb923c", "#fef08a"], 394, { effectSize: 12, effectAmount: 0.76, speed: 0.42 }],
  ["emerald-contour", "Emerald Contour", "mesh", "flow", "contour", "#04120e", ["#064e3b", "#10b981", "#6ee7b7", "#ecfdf5"], 395, { effectSize: 22, effectAmount: 0.8 }],
  ["solarize-violet", "Solarize Violet", "ring", "pulse", "solarize", "#090414", ["#312e81", "#9333ea", "#ec4899", "#38bdf8", "#fef08a"], 396, { effectSize: 22, effectAmount: 0.72 }],
  ["newsprint-blue", "Newsprint Blue", "band", "breathe", "dither", "#eef2f6", ["#0f172a", "#1e40af", "#60a5fa", "#dbeafe"], 397, { effectSize: 8, effectAmount: 0.56, angle: 60 }],
  ["matcha-halftone", "Matcha Halftone", "clover", "float", "editorial_halftone", "#f4f4ed", ["#14532d", "#4d7c0f", "#d9f99d", "#f4f4ed"], 398, { effectSize: 14, effectAmount: 0.84, effectColorMode: "palette" }],
  ["graphite-pixel", "Graphite Pixel", "cross", "orbit", "pixelate", "#0c0c0e", ["#27272a", "#71717a", "#e4e4e7", "#f43f5e"], 399, { effectSize: 16, effectAmount: 0.72 }],
  ["amber-engraving", "Amber Engraving", "crescent", "pendulum", "engraving", "#120c05", ["#451a03", "#d97706", "#fde68a", "#fffbeb"], 400, { effectSize: 14, effectAmount: 0.76 }],
];

// 6. Architectural (20) — pleat fins, slit ribbons, stepped aurora pillars, louvers, geometry
const ARCHITECTURAL_PRESETS: readonly PresetTuple[] = [
  ["cobalt-pleats", "Cobalt Pleats", "band", "glide", "pleat_fins", "#04081a", ["#0b1354", "#1d4ed8", "#60a5fa", "#e0f2fe"], 401, { effectSize: 24, effectAmount: 0.92, effectColorMode: "palette", angle: 45 }],
  ["obsidian-louvers", "Obsidian Louvers", "mesh", "shear", "pleat_fins", "#08090c", ["#18181b", "#3f3f46", "#a1a1aa", "#f8fafc"], 402, { effectSize: 22, effectAmount: 0.9, effectColorMode: "palette" }],
  ["amber-slits", "Amber Slits", "band", "drift", "slit_ribbons", "#120604", ["#7c2d12", "#d97706", "#f59e0b", "#fef3c7"], 403, { effectSize: 28, effectAmount: 0.9, effectColorMode: "palette", angle: 90 }],
  ["emerald-slits", "Emerald Slits", "mesh", "flow", "slit_ribbons", "#03100d", ["#064e3b", "#059669", "#34d399", "#a7f3d0"], 404, { effectSize: 26, effectAmount: 0.9, effectColorMode: "palette" }],
  ["nordic-pillars", "Nordic Pillars", "band", "aurora", "aurora_pillars", "#060b1c", ["#0f172a", "#1d4ed8", "#38bdf8", "#f472b6", "#fff1f2"], 405, { effectSize: 20, effectAmount: 0.84, effectColorMode: "palette", angle: 90 }],
  ["sunset-pillars", "Sunset Pillars", "band", "bloom", "aurora_pillars", "#120714", ["#312e81", "#be123c", "#f97316", "#fde68a", "#fff7ed"], 406, { effectSize: 22, effectAmount: 0.84, effectColorMode: "palette", angle: 90 }],
  ["jade-pillars", "Jade Pillars", "band", "glide", "aurora_pillars", "#031214", ["#064e3b", "#0d9488", "#5eead4", "#e0f2fe", "#f8fafc"], 407, { effectSize: 20, effectAmount: 0.82, effectColorMode: "palette", angle: 90 }],
  ["brutalist-stripes", "Brutalist Stripes", "diamond", "shear", "stripes", "#0c0c0e", ["#18181b", "#52525b", "#e4e4e7", "#ffffff"], 408, { effectSize: 20, effectAmount: 0.8 }],
  ["honeycomb-gold", "Honeycomb Gold", "hex", "breathe", "hex", "#120b03", ["#451a03", "#b45309", "#f59e0b", "#fef08a"], 409, { effectSize: 24, effectAmount: 0.78 }],
  ["gallery-diamonds", "Gallery Diamonds", "mesh", "origami_fold", "diamonds", "#090a14", ["#1e1b4b", "#4f46e5", "#a78bfa", "#e0e7ff"], 410, { effectSize: 24, effectAmount: 0.74 }],
  ["terracotta-pleats", "Terracotta Pleats", "arch", "drift", "pleat_fins", "#160805", ["#7c2d12", "#c2410c", "#fb923c", "#ffedd5"], 411, { effectSize: 24, effectAmount: 0.9, effectColorMode: "palette" }],
  ["marble-emboss", "Marble Emboss", "cross", "glide", "emboss", "#e8e4dc", ["#292524", "#78716c", "#d6d3d1", "#fafaf9"], 412, { effectSize: 24, effectAmount: 0.72 }],
  ["wave-lattice", "Wave Lattice", "wave", "particle_morph", "wave_particles", "#060512", ["#312e81", "#7c3aed", "#ec4899", "#f5d0fe", "#ffffff"], 413, { effectSize: 16, effectAmount: 0.92, effectColorMode: "palette" }],
  ["blueprint-grid", "Blueprint Grid", "mesh", "scan_sweep", "circuit_trace", "#041226", ["#0c4a6e", "#0284c7", "#38bdf8", "#e0f2fe"], 414, { effectSize: 26, effectAmount: 0.82, effectColorMode: "palette" }],
  ["atrium-glass", "Atrium Glass", "pill", "drift", "tile_refract", "#080f18", ["#0f172a", "#334155", "#60a5fa", "#dbeafe", "#ffffff"], 415, { effectSize: 28, effectAmount: 0.84, effectColorMode: "blend" }],
  ["violet-slit-veil", "Violet Slit Veil", "ring", "harmonic_twist", "slit_ribbons", "#0c0516", ["#3b0764", "#7e22ce", "#e879f9", "#fae8ff"], 416, { effectSize: 26, effectAmount: 0.88, effectColorMode: "palette" }],
  ["sandstone-fins", "Sandstone Fins", "blob", "float", "pleat_fins", "#140e09", ["#57534e", "#a8a29e", "#d6b898", "#f5ebe0"], 417, { effectSize: 24, effectAmount: 0.9, effectColorMode: "palette" }],
  ["cobalt-arch-flute", "Cobalt Arch Flute", "arch", "bloom", "fluted_ember", "#040814", ["#172554", "#1d4ed8", "#60a5fa", "#dbeafe"], 418, { effectSize: 28, effectAmount: 0.88, effectColorMode: "palette" }],
  ["graphite-wave-grid", "Graphite Wave Grid", "mesh", "wave", "wave_particles", "#0a0a0c", ["#27272a", "#71717a", "#d4d4d8", "#ffffff"], 419, { effectSize: 16, effectAmount: 0.9, effectColorMode: "palette" }],
  ["prism-monolith", "Prism Monolith", "hex", "origami_fold", "crystal_facet", "#090612", ["#1e1b4b", "#4338ca", "#06b6d4", "#f472b6", "#fef9c3"], 420, { effectSize: 24, effectAmount: 0.8 }],
];

// 7. Organic Craft (20) — cellular web, organic islands, marble, wood, voronoi, perlin, simplex
const ORGANIC_CRAFT_PRESETS: readonly PresetTuple[] = [
  ["scarlet-cells", "Scarlet Cells", "mesh", "metaballs_merging", "cellular_web", "#fff4f4", ["#e11d48", "#fff1f2", "#be123c", "#ffe4e6"], 421, { effectSize: 28, effectAmount: 0.9, effectColorMode: "palette" }],
  ["ivory-cells", "Ivory Cells", "mesh", "morphing", "cellular_web", "#fafaf9", ["#18181b", "#fafafa", "#52525b", "#e5e5e5"], 422, { effectSize: 28, effectAmount: 0.9, effectColorMode: "palette" }],
  ["cobalt-islands", "Cobalt Islands", "mesh", "drift", "organic_islands", "#1d4ed8", ["#1d4ed8", "#dbeafe", "#2563eb", "#e0f2fe"], 423, { effectSize: 28, effectAmount: 0.56, effectColorMode: "palette" }],
  ["sage-islands", "Sage Islands", "mesh", "float", "organic_islands", "#14532d", ["#15803d", "#dcfce7", "#166534", "#ecfdf5"], 424, { effectSize: 28, effectAmount: 0.56, effectColorMode: "palette" }],
  ["carrara-marble", "Carrara Marble", "mesh", "drift", "marble_texture", "#f5f4f0", ["#27272a", "#f5f4f0", "#71717a", "#e7e5e4"], 425, { effectSize: 28, effectAmount: 0.84, effectColorMode: "palette" }],
  ["emerald-marble", "Emerald Marble", "mesh", "flow", "marble_texture", "#e9f5ef", ["#064e3b", "#ecfdf5", "#047857", "#d1fae5"], 426, { effectSize: 28, effectAmount: 0.84, effectColorMode: "palette" }],
  ["walnut-rings", "Walnut Rings", "pill", "breathe", "wood_grain", "#170d06", ["#78350f", "#d6b08a", "#451a03", "#f5ebe0"], 427, { effectSize: 26, effectAmount: 0.82, effectColorMode: "palette" }],
  ["cedar-grain", "Cedar Grain", "band", "glide", "wood_grain", "#190c06", ["#9a3412", "#fdba74", "#431407", "#ffedd5"], 428, { effectSize: 24, effectAmount: 0.8, effectColorMode: "palette", angle: 86 }],
  ["indigo-perlin", "Indigo Perlin", "mesh", "drift", "perlin_noise", "#06081a", ["#1e1b4b", "#4f46e5", "#38bdf8", "#e0f2fe"], 429, { effectSize: 28, effectAmount: 0.8, effectColorMode: "palette" }],
  ["amber-simplex", "Amber Simplex", "mesh", "flow", "simplex_noise", "#140a03", ["#7c2d12", "#f59e0b", "#fde68a", "#fffbeb"], 430, { effectSize: 26, effectAmount: 0.8, effectColorMode: "palette" }],
  ["teal-caustics", "Teal Caustics", "wave", "ripple", "caustics", "#031418", ["#083344", "#0d9488", "#5eead4", "#f0fdfa"], 431, { effectSize: 24, effectAmount: 0.8 }],
  ["amethyst-voronoi", "Amethyst Voronoi", "hex", "morphing", "voronoi", "#0b0516", ["#3b0764", "#7c3aed", "#c4b5fd", "#f5f3ff"], 432, { effectSize: 24, effectAmount: 0.78 }],
  ["coral-islands", "Coral Islands", "mesh", "liquid", "organic_islands", "#be123c", ["#be123c", "#ffe4e6", "#f43f5e", "#fff1f2"], 433, { effectSize: 28, effectAmount: 0.56, effectColorMode: "palette" }],
  ["jade-cells", "Jade Cells", "mesh", "metaballs_merging", "cellular_web", "#ecfdf5", ["#047857", "#ecfdf5", "#10b981", "#d1fae5"], 434, { effectSize: 28, effectAmount: 0.9, effectColorMode: "palette" }],
  ["ink-watercolor", "Ink Watercolor", "blob", "drift", "watercolor", "#f5f1ea", ["#0f172a", "#334155", "#60a5fa", "#dbeafe", "#f5f1ea"], 435, { effectSize: 26, effectAmount: 0.68 }],
  ["plum-marble", "Plum Marble", "diamond", "swirl", "marble_texture", "#faf5ff", ["#581c87", "#faf5ff", "#a855f7", "#f3e8ff"], 436, { effectSize: 28, effectAmount: 0.82, effectColorMode: "palette" }],
  ["birch-wood", "Birch Wood", "arch", "float", "wood_grain", "#f5efe6", ["#57534e", "#e7e0d2", "#a8a29e", "#faf6f0"], 437, { effectSize: 26, effectAmount: 0.8, effectColorMode: "palette" }],
  ["dune-contour", "Dune Contour", "band", "tidal_surge", "contour", "#160d07", ["#451a03", "#b45309", "#f59e0b", "#fde68a"], 438, { effectSize: 22, effectAmount: 0.8 }],
  ["frost-simplex", "Frost Simplex", "clover", "glide", "simplex_noise", "#06111e", ["#0c4a6e", "#38bdf8", "#bae6fd", "#f8fafc"], 439, { effectSize: 26, effectAmount: 0.8, effectColorMode: "palette" }],
  ["moss-perlin", "Moss Perlin", "mesh", "breathe", "perlin_noise", "#07120a", ["#14532d", "#22c55e", "#bbf7d0", "#f0fdf4"], 440, { effectSize: 28, effectAmount: 0.78, effectColorMode: "palette" }],
];

// 8. Cinema Light (20) — god rays, haze glow, anamorphic, halation, sepia, starburst
const CINEMA_LIGHT_PRESETS: readonly PresetTuple[] = [
  ["cathedral-rays", "Cathedral Rays", "arch", "bloom", "god_rays", "#0d0905", ["#291808", "#a16207", "#f59e0b", "#fef3c7", "#ffffff"], 441, { effectSize: 24, effectAmount: 0.82, effectColorMode: "palette" }],
  ["arctic-rays", "Arctic Rays", "rays", "drift", "god_rays", "#030c18", ["#082f49", "#0284c7", "#7dd3fc", "#e0f2fe", "#ffffff"], 442, { effectSize: 24, effectAmount: 0.8, effectColorMode: "palette" }],
  ["kodak-halation", "Kodak Halation", "mesh", "breathe", "halation_bloom", "#140806", ["#2d0b08", "#b91c1c", "#f97316", "#fde047", "#fff7ed"], 443, { effectSize: 28, effectAmount: 0.74, grain: 0.34 }],
  ["anamorphic-blue", "Anamorphic Blue", "band", "glide", "anamorphic", "#030612", ["#0f172a", "#1d4ed8", "#38bdf8", "#bae6fd", "#ffffff"], 444, { effectSize: 28, effectAmount: 0.78, angle: 90 }],
  ["vintage-sepia", "Vintage Sepia", "pill", "drift", "sepia_tone", "#140d07", ["#2c1c0f", "#78512f", "#c79e6f", "#f2e1c4"], 445, { effectSize: 24, effectAmount: 0.88, effectColorMode: "palette", grain: 0.36 }],
  ["amber-cinema-film", "Amber Cinema Film", "mesh", "flow", "vintage_grain", "#160d06", ["#2e1808", "#9a3412", "#f59e0b", "#fde68a", "#fff7ed"], 446, { effectSize: 16, effectAmount: 0.62, effectColorMode: "blend", grain: 0.38 }],
  ["starburst-gold", "Starburst Gold", "star", "spin", "starburst_bloom", "#100a03", ["#422006", "#ca8a04", "#fde047", "#ffffff"], 447, { effectSize: 28, effectAmount: 0.78, speed: 0.38 }],
  ["velvet-vignette", "Velvet Vignette", "pill", "pulse", "vignette", "#09040a", ["#4c0519", "#9d174d", "#f472b6", "#ffe4e6"], 448, { effectSize: 26, effectAmount: 0.74 }],
  ["golden-hour-haze", "Golden Hour Haze", "band", "bloom", "golden_bloom", "#160c04", ["#451a03", "#d97706", "#fb923c", "#fde68a", "#fffbeb"], 449, { effectSize: 30, effectAmount: 0.76, angle: 78 }],
  ["dream-magenta-haze", "Dream Magenta Haze", "mesh", "float", "haze_glow", "#140514", ["#4a044e", "#a21caf", "#f472b6", "#fbcfe8", "#fff5f7"], 450, { effectSize: 34, effectAmount: 0.68, effectColorMode: "blend" }],
  ["pro-bloom-noir", "Pro Bloom Noir", "ring", "breathe", "pro_bloom", "#050507", ["#18181b", "#52525b", "#a1a1aa", "#f8fafc"], 451, { effectSize: 30, effectAmount: 0.72 }],
  ["corona-eclipse", "Corona Eclipse", "crescent", "orbit", "corona_bloom", "#05030a", ["#1e1b4b", "#7e22ce", "#f97316", "#fef08a", "#ffffff"], 452, { effectSize: 28, effectAmount: 0.78 }],
  ["prism-cinema", "Prism Cinema", "diamond", "harmonic_twist", "prism_bloom", "#060410", ["#1d4ed8", "#ec4899", "#f59e0b", "#22d3ee", "#f8fafc"], 453, { effectSize: 28, effectAmount: 0.76 }],
  ["film-noir-grain", "Film Noir Grain", "arch", "drift", "film_grain", "#070708", ["#09090b", "#27272a", "#71717a", "#e4e4e7", "#fafafa"], 454, { effectSize: 14, effectAmount: 0.74, grain: 0.42 }],
  ["peach-anamorphic", "Peach Anamorphic", "band", "glide", "anamorphic", "#180b08", ["#7c2d12", "#fb7185", "#fdba74", "#ffedd5"], 455, { effectSize: 28, effectAmount: 0.76 }],
  ["twilight-rays", "Twilight Rays", "rays", "pulse", "god_rays", "#0a0516", ["#312e81", "#7c3aed", "#ec4899", "#fde68a"], 456, { effectSize: 24, effectAmount: 0.8, effectColorMode: "palette" }],
  ["soft-focus-rose", "Soft Focus Rose", "heart", "breathe", "soft_focus_bloom", "#18090f", ["#831843", "#db2777", "#f9a8d4", "#fdf2f8"], 457, { effectSize: 30, effectAmount: 0.72 }],
  ["lens-flare-teal", "Lens Flare Teal", "blob", "mirage_shimmer", "prism_glow", "#031014", ["#083344", "#06b6d4", "#67e8f9", "#fef08a"], 458, { effectSize: 26, effectAmount: 0.74 }],
  ["chrome-cinema", "Chrome Cinema", "mesh", "velvet_cascade", "chromatic_aberration", "#090a10", ["#1e293b", "#64748b", "#38bdf8", "#f472b6", "#f8fafc"], 459, { effectSize: 16, effectAmount: 0.62 }],
  ["antique-ivory-film", "Antique Ivory Film", "clover", "drift", "sepia_tone", "#14100b", ["#3f3224", "#8c7050", "#d4b996", "#f8f0e2"], 460, { effectSize: 22, effectAmount: 0.84, effectColorMode: "palette" }],
];

// 9. Botanical & Earth (20) — terracotta, matcha, sage, mineral clay, olive, desert dusk
const BOTANICAL_EARTH_PRESETS: readonly PresetTuple[] = [
  ["terracotta-sun", "Terracotta Sun", "arch", "bloom", "none", "#1a0b07", ["#4a1a10", "#9a3b26", "#d97757", "#f2b89b", "#fdf0e6"], 461, { softness: 0.64, grain: 0.3 }],
  ["matcha-cream", "Matcha Cream", "mesh", "drift", "none", "#f2f3e8", ["#1a3a26", "#4f772d", "#90a955", "#d9e4b5", "#f8f9f0"], 462, { softness: 0.72, grain: 0.28 }],
  ["eucalyptus-mist", "Eucalyptus Mist", "pill", "float", "haze_glow", "#0c1715", ["#132a25", "#2d6a5c", "#74a892", "#cce0d6", "#f0f7f4"], 463, { effectSize: 30, effectAmount: 0.56, effectColorMode: "blend" }],
  ["canyon-ochre", "Canyon Ochre", "band", "tidal_surge", "none", "#190c06", ["#3d1c0e", "#8c3b1c", "#c96f32", "#eab676", "#fbf1e1"], 464, { angle: 82, softness: 0.6, grain: 0.32 }],
  ["olive-silk", "Olive Silk", "mesh", "silk_ribbon", "satin", "#0e1208", ["#283618", "#606c38", "#a3b18a", "#e9edc9", "#fefae0"], 465, { effectSize: 24, effectAmount: 0.54 }],
  ["mineral-clay", "Mineral Clay", "blob", "breathe", "vintage_grain", "#231915", ["#3d2b24", "#7f5539", "#b08968", "#ddb892", "#ede0d4"], 466, { effectSize: 16, effectAmount: 0.52, effectColorMode: "blend", grain: 0.36 }],
  ["sage-porcelain", "Sage Porcelain", "clover", "glide", "soft_aura", "#eef2ec", ["#344e41", "#588157", "#a3b18a", "#dad7cd", "#f8faf5"], 467, { effectSize: 26, effectAmount: 0.52 }],
  ["desert-sage-dusk", "Desert Sage Dusk", "mesh", "morphing", "none", "#14100d", ["#2b211a", "#6d4c41", "#a1887f", "#84a59d", "#f7ede2"], 468, { softness: 0.68, warp: 0.38 }],
  ["forest-canopy", "Forest Canopy", "rays", "drift", "god_rays", "#040f08", ["#052e16", "#166534", "#4d7c0f", "#bef264", "#ecfdf5"], 469, { effectSize: 24, effectAmount: 0.72, effectColorMode: "palette" }],
  ["sand-dune-silk", "Sand Dune Silk", "wave", "flow", "liquid_silk", "#17110a", ["#5c4028", "#a47e53", "#d4b483", "#f0e2ca"], 470, { effectSize: 28, effectAmount: 0.84, effectColorMode: "palette" }],
  ["saffron-clay", "Saffron Clay", "ring", "pulse", "dream_haze", "#170b04", ["#7c2d12", "#c2410c", "#ea580c", "#fbbf24", "#fef3c7"], 471, { effectSize: 28, effectAmount: 0.6 }],
  ["basalt-moss", "Basalt Moss", "hex", "drift", "perlin_noise", "#090d0a", ["#1c2520", "#3a5a40", "#588157", "#a3b18a"], 472, { effectSize: 26, effectAmount: 0.76, effectColorMode: "palette" }],
  ["fig-velvet", "Fig Velvet", "mesh", "breathe", "velvet_glow", "#140912", ["#2d142c", "#510a32", "#801336", "#c72c41", "#f4d1ae"], 473, { effectSize: 28, effectAmount: 0.62, effectColorMode: "blend" }],
  ["sea-kelp", "Sea Kelp", "wave", "lava_lamp", "water_surface", "#041210", ["#064e3b", "#115e59", "#14b8a6", "#99f6e4", "#f0fdfa"], 474, { effectSize: 24, effectAmount: 0.68 }],
  ["lavender-herb", "Lavender Herb", "pill", "float", "watercolor", "#f2eff7", ["#4c1d95", "#7c3aed", "#a78bfa", "#c4b5fd", "#f5f3ff"], 475, { effectSize: 26, effectAmount: 0.56 }],
  ["tuscany-adobe", "Tuscany Adobe", "band", "drift", "none", "#21110b", ["#6b2d1f", "#b85d3b", "#e09f7d", "#f5d7b5", "#fff4e6"], 476, { angle: 74, softness: 0.66, grain: 0.3 }],
  ["lotus-pond", "Lotus Pond", "blob", "ripple", "caustics", "#071411", ["#064e3b", "#0d9488", "#f9a8d4", "#fbcfe8", "#f0fdf4"], 477, { effectSize: 24, effectAmount: 0.68 }],
  ["driftwood-haze", "Driftwood Haze", "crescent", "pendulum", "none", "#171411", ["#2e2822", "#5c5248", "#9e9081", "#d6ccc2", "#f5ebe0"], 478, { softness: 0.72, grain: 0.32 }],
  ["pistachio-glass", "Pistachio Glass", "diamond", "glide", "frosted", "#eef4e8", ["#3f6212", "#84cc16", "#d9f99d", "#f7fee7", "#e2e8f0"], 479, { effectSize: 20, effectAmount: 0.58 }],
  ["redwood-mist", "Redwood Mist", "arch", "aurora", "haze_glow", "#110906", ["#3b1810", "#7c2d12", "#b45309", "#d6a782", "#fdf3e7"], 480, { effectSize: 30, effectAmount: 0.58, effectColorMode: "blend" }],
];

// 10. Cosmic & Astral (20) — nebulas, eclipses, pulsars, auroras, deep space
const COSMIC_ASTRAL_PRESETS: readonly PresetTuple[] = [
  ["andromeda-bloom", "Andromeda Bloom", "mesh", "nebula_expansion", "pro_bloom", "#03020c", ["#0f172a", "#312e81", "#7c3aed", "#ec4899", "#fde68a"], 481, { effectSize: 30, effectAmount: 0.74 }],
  ["solar-eclipse", "Solar Eclipse", "ring", "orbit", "corona_bloom", "#030205", ["#09090b", "#7c2d12", "#f97316", "#fde047", "#ffffff"], 482, { effectSize: 28, effectAmount: 0.8 }],
  ["pulsar-cyan", "Pulsar Cyan", "rays", "pulse", "starburst_bloom", "#020612", ["#082f49", "#0284c7", "#38bdf8", "#a5f3fc", "#ffffff"], 483, { effectSize: 26, effectAmount: 0.76 }],
  ["lunar-crescent", "Lunar Crescent", "crescent", "float", "soft_aura", "#050710", ["#0f172a", "#334155", "#94a3b8", "#e2e8f0", "#ffffff"], 484, { effectSize: 28, effectAmount: 0.64, rotation: 22 }],
  ["carina-nebula", "Carina Nebula", "mesh", "flow", "haze_glow", "#06030d", ["#1e1b4b", "#0e7490", "#f97316", "#fbbf24", "#fff7ed"], 485, { effectSize: 34, effectAmount: 0.68, effectColorMode: "blend" }],
  ["supernova-rose", "Supernova Rose", "star", "nebula_expansion", "prism_bloom", "#09020f", ["#3b0764", "#be123c", "#f43f5e", "#fda4af", "#fef9c3"], 486, { effectSize: 28, effectAmount: 0.76 }],
  ["aurora-boreal-sky", "Aurora Boreal Sky", "band", "aurora", "aurora_halo", "#020814", ["#052e16", "#059669", "#22d3ee", "#818cf8", "#c084fc"], 487, { effectSize: 28, effectAmount: 0.74, angle: 85 }],
  ["event-horizon", "Event Horizon", "ring", "vortex", "dual_tone_bloom", "#030206", ["#09090b", "#4c1d95", "#ea580c", "#fde047", "#ffffff"], 488, { effectSize: 28, effectAmount: 0.78, speed: 0.6 }],
  ["stardust-matrix", "Stardust Matrix", "mesh", "particle_morph", "wave_particles", "#040310", ["#1e1b4b", "#6366f1", "#c084fc", "#f9a8d4", "#ffffff"], 489, { effectSize: 16, effectAmount: 0.9, effectColorMode: "palette" }],
  ["jupiter-bands", "Jupiter Bands", "band", "glide", "silk_melt", "#120906", ["#451a03", "#9a3412", "#d97706", "#fed7aa", "#e2e8f0"], 490, { effectSize: 24, effectAmount: 0.72, angle: 88 }],
  ["neptune-storm", "Neptune Storm", "blob", "swirl", "swirl_fluid", "#020618", ["#172554", "#1d4ed8", "#2563eb", "#38bdf8", "#a5f3fc"], 491, { effectSize: 26, effectAmount: 0.76 }],
  ["astral-helix", "Astral Helix", "mesh", "helix", "iridescent_hologram", "#050412", ["#312e81", "#7c3aed", "#22d3ee", "#f472b6", "#f8fafc"], 492, { effectSize: 24, effectAmount: 0.8, effectColorMode: "palette" }],
  ["quasar-beam", "Quasar Beam", "cross", "hyperspace_warp", "laser_glow", "#030310", ["#1e1b4b", "#4f46e5", "#22d3ee", "#ffffff"], 493, { effectSize: 26, effectAmount: 0.8 }],
  ["saturn-halo", "Saturn Halo", "ring", "harmonic_twist", "golden_bloom", "#0d0905", ["#291b0e", "#a16207", "#eab308", "#fde68a", "#fffbeb"], 494, { effectSize: 28, effectAmount: 0.74, size: [1.05, 0.7] }],
  ["cosmic-opal", "Cosmic Opal", "clover", "kaleido", "oil_reflection", "#060412", ["#0f172a", "#38bdf8", "#a855f7", "#ec4899", "#fef08a"], 495, { effectSize: 26, effectAmount: 0.78, speed: 0.5 }],
  ["midnight-comet", "Midnight Comet", "pill", "glide", "anamorphic", "#020512", ["#0f172a", "#1d4ed8", "#38bdf8", "#e0f2fe", "#ffffff"], 496, { effectSize: 28, effectAmount: 0.76, angle: 35 }],
  ["void-pillars", "Void Pillars", "band", "aurora", "aurora_pillars", "#04030c", ["#1e1b4b", "#7c3aed", "#c084fc", "#f9a8d4", "#f8fafc"], 497, { effectSize: 20, effectAmount: 0.84, effectColorMode: "palette", angle: 90 }],
  ["solar-flare", "Solar Flare", "mesh", "magnetic_warp", "core_ember", "#120403", ["#450a0a", "#dc2626", "#f97316", "#fde047", "#ffffff"], 498, { effectSize: 26, effectAmount: 0.78 }],
  ["deep-orbit", "Deep Orbit", "mesh", "orbit", "none", "#02040c", ["#090d24", "#1e3a8a", "#4338ca", "#0ea5e9", "#c4b5fd"], 499, { softness: 0.7, warp: 0.42, grain: 0.28 }],
  ["starlight-veil", "Starlight Veil", "arch", "bloom", "soft_focus_bloom", "#05040f", ["#1e1b4b", "#6366f1", "#c4b5fd", "#fbcfe8", "#ffffff"], 500, { effectSize: 30, effectAmount: 0.72 }],
];

// 11. Chromatic Studio (20) — bold modern editorial, Y2K gloss, acid pop, pastel prism
const CHROMATIC_STUDIO_PRESETS: readonly PresetTuple[] = [
  ["acid-lime-pop", "Acid Lime Pop", "mesh", "metaballs_merging", "none", "#070b04", ["#14532d", "#4d7c0f", "#a3e635", "#fde047", "#f8fafc"], 501, { softness: 0.62, warp: 0.48, grain: 0.22 }],
  ["electric-cobalt", "Electric Cobalt", "pill", "morphing", "silk_glow", "#03071e", ["#0b1354", "#1d4ed8", "#2563eb", "#60a5fa", "#ffffff"], 502, { effectSize: 28, effectAmount: 0.74 }],
  ["strawberry-chrome", "Strawberry Chrome", "heart", "liquid", "iridescent", "#14040c", ["#881337", "#e11d48", "#fb7185", "#f9a8d4", "#fef3c7"], 503, { effectSize: 24, effectAmount: 0.76 }],
  ["y2k-bubble", "Y2K Bubble", "clover", "float", "bubble_warp", "#0b0618", ["#06b6d4", "#a855f7", "#ec4899", "#facc15", "#ffffff"], 504, { effectSize: 24, effectAmount: 0.74 }],
  ["tangerine-cobalt", "Tangerine Cobalt", "mesh", "flow", "none", "#060b24", ["#1d4ed8", "#38bdf8", "#f97316", "#fb923c", "#fff7ed"], 505, { softness: 0.64, warp: 0.46, grain: 0.24 }],
  ["vapor-lagoon", "Vapor Lagoon", "band", "silk_ribbon", "haze_glow", "#0b0518", ["#06b6d4", "#6366f1", "#ec4899", "#f9a8d4", "#fef9c3"], 506, { effectSize: 32, effectAmount: 0.62, effectColorMode: "blend" }],
  ["mint-coral-duo", "Mint Coral Duo", "mesh", "drift", "none", "#f7faf8", ["#2dd4bf", "#99f6e4", "#fb7185", "#fecdd3", "#fffbeb"], 507, { softness: 0.74, grain: 0.22 }],
  ["ultraviolet-pop", "Ultraviolet Pop", "star", "harmonic_twist", "dual_tone_bloom", "#090216", ["#3b0764", "#7e22ce", "#e879f9", "#22d3ee", "#ffffff"], 508, { effectSize: 28, effectAmount: 0.78 }],
  ["lemon-sorbet", "Lemon Sorbet", "blob", "breathe", "dream_haze", "#fdfbf2", ["#fef08a", "#fde047", "#fdba74", "#fbcfe8", "#ffffff"], 509, { effectSize: 28, effectAmount: 0.56 }],
  ["hyper-fuchsia", "Hyper Fuchsia", "ring", "pulse", "neon_bloom", "#12020e", ["#4a044e", "#c026d3", "#ec4899", "#fda4af", "#ffffff"], 510, { effectSize: 26, effectAmount: 0.78 }],
  ["cyan-peach-glass", "Cyan Peach Glass", "arch", "glide", "frosted_prism", "#071018", ["#06b6d4", "#a5f3fc", "#fb923c", "#fed7aa", "#ffffff"], 511, { effectSize: 24, effectAmount: 0.74 }],
  ["cherry-soda", "Cherry Soda", "mesh", "lava_lamp", "bubble_warp", "#160306", ["#4c0519", "#be123c", "#f43f5e", "#fda4af", "#fff1f2"], 512, { effectSize: 24, effectAmount: 0.72 }],
  ["butter-sky", "Butter Sky", "band", "float", "none", "#e8f2ff", ["#60a5fa", "#bae6fd", "#fef08a", "#fde68a", "#ffffff"], 513, { angle: 82, softness: 0.74, grain: 0.2 }],
  ["cobalt-magenta-slit", "Cobalt Magenta Slit", "band", "drift", "slit_ribbons", "#060418", ["#1d4ed8", "#ec4899", "#a855f7", "#e0f2fe"], 514, { effectSize: 28, effectAmount: 0.88, effectColorMode: "palette", angle: 90 }],
  ["neon-mango", "Neon Mango", "mesh", "morphing", "none", "#140902", ["#dc2626", "#f97316", "#fbbf24", "#fde047", "#ec4899"], 515, { softness: 0.62, warp: 0.44, grain: 0.22 }],
  ["opal-pastel-tile", "Opal Pastel Tile", "mesh", "drift", "tile_refract", "#eef2ff", ["#a5b4fc", "#f9a8d4", "#6ee7b7", "#fde68a", "#ffffff"], 516, { effectSize: 28, effectAmount: 0.82, effectColorMode: "blend" }],
  ["iris-shock", "Iris Shock", "diamond", "kaleido", "chromatic_aberration", "#080416", ["#312e81", "#7c3aed", "#ec4899", "#22d3ee", "#f8fafc"], 517, { effectSize: 18, effectAmount: 0.72 }],
  ["poolside-teal", "Poolside Teal", "wave", "tidal_surge", "water_prism", "#03141a", ["#0284c7", "#06b6d4", "#2dd4bf", "#a7f3d0", "#fef08a"], 518, { effectSize: 24, effectAmount: 0.76 }],
  ["berry-smoothie", "Berry Smoothie", "pill", "metaballs_merging", "silk_melt", "#140516", ["#581c87", "#9d174d", "#ec4899", "#a78bfa", "#fdf2f8"], 519, { effectSize: 26, effectAmount: 0.74 }],
  ["prism-confetti", "Prism Confetti", "hex", "particle_morph", "iridescent_hologram", "#070514", ["#38bdf8", "#a855f7", "#ec4899", "#fb923c", "#a3e635"], 520, { effectSize: 26, effectAmount: 0.82, effectColorMode: "palette" }],
];

export const CURATED_NEW_PRESETS: CuratedPresetItem[] = [
  ...buildGroup("Atmosphere", ATMOSPHERE_PRESETS),
  ...buildGroup("Glassworks", GLASSWORKS_PRESETS),
  ...buildGroup("Liquid Metal", LIQUID_METAL_PRESETS),
  ...buildGroup("Neon Cyber", NEON_CYBER_PRESETS),
  ...buildGroup("Print Lab", PRINT_LAB_PRESETS),
  ...buildGroup("Architectural", ARCHITECTURAL_PRESETS),
  ...buildGroup("Organic Craft", ORGANIC_CRAFT_PRESETS),
  ...buildGroup("Cinema Light", CINEMA_LIGHT_PRESETS),
  ...buildGroup("Botanical & Earth", BOTANICAL_EARTH_PRESETS),
  ...buildGroup("Cosmic & Astral", COSMIC_ASTRAL_PRESETS),
  ...buildGroup("Chromatic Studio", CHROMATIC_STUDIO_PRESETS),
];
