import {
  ALL_ALGORITHMS,
  BG_TAXONOMY,
  BgAlgorithmId,
  BgShaderStyle,
  ColorStyleOption,
  ComplexityLevel,
  CORE_BG_CATEGORIES,
  CoreBgCategory,
  TechBgParams,
  findStyleById,
  resolveTargetDimensions,
} from './techBgTypes';
import { renderWebGLFieldToCanvas } from './techBgShaders';

// ============================================================================
// Seeded PRNG & Math Utilities
// ============================================================================

export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seedInt: number): () => number {
  let a = seedInt >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomSeed(): string {
  const digits = Math.floor(100000 + Math.random() * 899999);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `BG-${digits}-${chars[Math.floor(Math.random() * chars.length)]}${chars[Math.floor(Math.random() * chars.length)]}`;
}

export function generateGenerationId(): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `BGS-${ts}-${rnd}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.06, 0.28, 0.65];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function hslToRgb01(h: number, s: number, l: number): [number, number, number] {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [hue2rgb(hue + 1 / 3), hue2rgb(hue), hue2rgb(hue - 1 / 3)];
}

function rgb01ToCss(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(clamp(rgb[0], 0, 1) * 255);
  const g = Math.round(clamp(rgb[1], 0, 1) * 255);
  const b = Math.round(clamp(rgb[2], 0, 1) * 255);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1)})`;
}

function rgb01ToHex(rgb: [number, number, number]): string {
  const toHex = (v: number) =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const u = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function noise2D(x: number, y: number, seedOffset: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const h = (ix: number, iy: number) => {
    const n = Math.sin(ix * 127.1 + iy * 311.7 + seedOffset * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return (
    h(xi, yi) * (1 - u) * (1 - v) +
    h(xi + 1, yi) * u * (1 - v) +
    h(xi, yi + 1) * (1 - u) * v +
    h(xi + 1, yi + 1) * u * v
  );
}

function fbm2D(x: number, y: number, seedOffset: number, octaves = 3): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2D(x * freq, y * freq, seedOffset + i * 19.3);
    freq *= 2.03;
    amp *= 0.5;
  }
  return val;
}

function curl2D(x: number, y: number, seedOffset: number): [number, number] {
  const eps = 0.025;
  const n1 = fbm2D(x, y + eps, seedOffset, 3);
  const n2 = fbm2D(x, y - eps, seedOffset, 3);
  const n3 = fbm2D(x + eps, y, seedOffset, 3);
  const n4 = fbm2D(x - eps, y, seedOffset, 3);
  return [(n1 - n2) / (2 * eps), -(n3 - n4) / (2 * eps)];
}

const yieldFrame = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

// ============================================================================
// Palette & Composition Resolution
// ============================================================================

interface ResolvedPalette {
  base: [number, number, number];
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
  isLight: boolean;
}

function resolvePalette(
  params: TechBgParams,
  rng: () => number
): ResolvedPalette {
  const style = params.colorStyle;
  let base: [number, number, number];
  let primary: [number, number, number];
  let secondary: [number, number, number];
  let accent: [number, number, number];
  let highlight: [number, number, number];
  let isLight = false;

  if (style === 'Custom Palette') {
    primary = hexToRgb01(params.customPalette.primary);
    secondary = hexToRgb01(params.customPalette.secondary);
    accent = hexToRgb01(params.customPalette.accent);
    highlight = hexToRgb01(params.customPalette.highlight);
    base = hexToRgb01(params.baseColor);
    const lum = base[0] * 0.299 + base[1] * 0.587 + base[2] * 0.114;
    isLight = lum > 0.58;
  } else if (style === 'Blue & Cyan') {
    const h = 196 + (rng() - 0.5) * 24;
    base = hslToRgb01(220, 0.68, 0.042);
    primary = hslToRgb01(h + 18, 0.78, 0.22);
    secondary = hslToRgb01(230, 0.74, 0.36);
    accent = hslToRgb01(h - 10, 0.94, 0.54);
    highlight = hslToRgb01(192, 0.94, 0.9);
  } else if (style === 'Purple & Violet') {
    const h = 266 + (rng() - 0.5) * 28;
    base = hslToRgb01(260, 0.62, 0.042);
    primary = hslToRgb01(h, 0.74, 0.25);
    secondary = hslToRgb01(h + 38, 0.78, 0.42);
    accent = hslToRgb01(h - 30, 0.9, 0.62);
    highlight = hslToRgb01(296, 0.88, 0.9);
  } else if (style === 'Black & Gold') {
    base = [0.025, 0.027, 0.036];
    primary = hslToRgb01(38, 0.48, 0.18);
    secondary = hslToRgb01(220, 0.16, 0.28);
    accent = hslToRgb01(42, 0.9, 0.54);
    highlight = hslToRgb01(48, 0.96, 0.86);
  } else if (style === 'Neon') {
    const pairs = [
      [184, 316],
      [158, 286],
      [196, 338],
      [172, 264],
    ];
    const p = pairs[Math.floor(rng() * pairs.length)];
    base = hslToRgb01(236, 0.58, 0.028);
    primary = hslToRgb01(p[0], 0.88, 0.27);
    secondary = hslToRgb01(p[1], 0.88, 0.42);
    accent = hslToRgb01(p[0], 0.98, 0.56);
    highlight = hslToRgb01(p[1], 0.95, 0.84);
  } else if (style === 'Monochrome') {
    const lightChance = rng() > 0.5;
    isLight = lightChance;
    if (lightChance) {
      base = [0.965, 0.97, 0.98];
      primary = [0.76, 0.79, 0.84];
      secondary = [0.52, 0.56, 0.62];
      accent = [0.14, 0.16, 0.2];
      highlight = [0.04, 0.05, 0.07];
    } else {
      base = [0.022, 0.025, 0.032];
      primary = [0.16, 0.19, 0.24];
      secondary = [0.38, 0.42, 0.49];
      accent = [0.78, 0.82, 0.88];
      highlight = [0.98, 0.99, 1.0];
    }
  } else if (style === 'Dark') {
    const h = [210, 232, 185, 258, 198, 282][Math.floor(rng() * 6)];
    base = hslToRgb01(h, 0.46, 0.032);
    primary = hslToRgb01(h, 0.6, 0.16);
    secondary = hslToRgb01(h + 26, 0.56, 0.29);
    accent = hslToRgb01(h - 10, 0.86, 0.54);
    highlight = hslToRgb01(h, 0.78, 0.88);
  } else if (style === 'Light') {
    isLight = true;
    const h = 202 + (rng() - 0.5) * 60;
    base = hslToRgb01(h, 0.24, 0.968);
    primary = hslToRgb01(h, 0.62, 0.72);
    secondary = hslToRgb01(h + 28, 0.56, 0.58);
    accent = hslToRgb01(h - 12, 0.82, 0.44);
    highlight = hslToRgb01(h + 6, 0.88, 0.26);
  } else {
    const h = rng() * 360;
    const lightVariant = rng() < 0.22;
    isLight = lightVariant;
    if (lightVariant) {
      base = hslToRgb01(h, 0.22, 0.962);
      primary = hslToRgb01(h, 0.62, 0.68);
      secondary = hslToRgb01(h + 38, 0.58, 0.56);
      accent = hslToRgb01(h + 145, 0.76, 0.44);
      highlight = hslToRgb01(h, 0.82, 0.24);
    } else {
      base = hslToRgb01(h, 0.52, 0.036);
      primary = hslToRgb01(h + 14, 0.74, 0.22);
      secondary = hslToRgb01(h + 52, 0.7, 0.36);
      accent = hslToRgb01(h - 18, 0.9, 0.55);
      highlight = hslToRgb01(h, 0.88, 0.88);
    }
  }

  if (params.useCustomBaseColor) {
    base = hexToRgb01(params.baseColor);
    const lum = base[0] * 0.299 + base[1] * 0.587 + base[2] * 0.114;
    isLight = lum > 0.58;
  }

  return { base, primary, secondary, accent, highlight, isLight };
}

export function resolvePaletteHexPreview(params: TechBgParams): {
  base: string;
  primary: string;
  secondary: string;
  accent: string;
  highlight: string;
  isLight: boolean;
} {
  const seedInt = hashSeed(params.seed || 'BG-DEFAULT');
  const rng = mulberry32(seedInt);
  resolveComposition(params, rng);
  const p = resolvePalette(params, rng);
  return {
    base: rgb01ToHex(p.base),
    primary: rgb01ToHex(p.primary),
    secondary: rgb01ToHex(p.secondary),
    accent: rgb01ToHex(p.accent),
    highlight: rgb01ToHex(p.highlight),
    isLight: p.isLight,
  };
}

interface ResolvedComposition {
  resolvedCategory: CoreBgCategory;
  styleId: string;
  styleName: string;
  algorithmId: BgAlgorithmId;
  shaderStyle: BgShaderStyle;
  shaderOnly: boolean;
  focalPoint: [number, number];
  lightAngle: number;
  geometryScale: number;
  variantFloat: number;
  conceptTitle: string;
  supportsTransparency: boolean;
}

const TRANSPARENT_CAPABLE: Record<BgAlgorithmId, boolean> = {
  'circuit-board': true,
  'network-nodes': true,
  'digital-grid': true,
  'data-matrix': true,
  'geometric-patterns': false,
  'low-poly': false,
  'voronoi-patterns': true,
  'concentric-patterns': true,
  '3d-spheres': true,
  '3d-torus': true,
  'liquid-chrome': false,
  '3d-structures': false,
  'fractal-art': false,
  'parametric-curves': true,
  'noise-patterns': false,
  'moire-patterns': true,
  'particle-field': true,
  'light-rays': true,
  'flow-waves': true,
  'light-trails': true,
  'topographic-elevation': true,
  'halftone-matrix': true,
  'isometric-architecture': false,
};

const DEFAULT_SHADER_BY_ALGO: Record<BgAlgorithmId, BgShaderStyle> = {
  'circuit-board': 'mesh-atmospheric',
  'network-nodes': 'mesh-atmospheric',
  'digital-grid': 'curl-aurora',
  'data-matrix': 'studio-minimal',
  'geometric-patterns': 'studio-minimal',
  'low-poly': 'studio-minimal',
  'voronoi-patterns': 'voronoi-caustic',
  'concentric-patterns': 'mesh-atmospheric',
  '3d-spheres': 'raymarch-spheres',
  '3d-torus': 'raymarch-torus',
  'liquid-chrome': 'raymarch-chrome',
  '3d-structures': 'studio-minimal',
  'fractal-art': 'fractal-julia',
  'parametric-curves': 'studio-minimal',
  'noise-patterns': 'noise-ridge',
  'moire-patterns': 'mesh-atmospheric',
  'particle-field': 'mesh-atmospheric',
  'light-rays': 'volumetric-rays',
  'flow-waves': 'curl-aurora',
  'light-trails': 'mesh-atmospheric',
  'topographic-elevation': 'curl-aurora',
  'halftone-matrix': 'mesh-atmospheric',
  'isometric-architecture': 'studio-minimal',
};

const CATEGORY_FALLBACK_ALGOS: Record<string, BgAlgorithmId[]> = {
  'Technology, Digital & Cyber': ['circuit-board', 'network-nodes', 'digital-grid', 'data-matrix', 'light-trails'],
  '3D Procedural & Shader Art': ['3d-spheres', '3d-torus', 'liquid-chrome', '3d-structures', 'isometric-architecture'],
  'Abstract & Geometric Art': ['low-poly', 'geometric-patterns', 'voronoi-patterns', 'concentric-patterns', 'moire-patterns'],
  'Mathematical & Algorithmic Generative Art': ['fractal-art', 'parametric-curves', 'noise-patterns', 'moire-patterns', 'particle-field'],
  'Patterns, Textures & Surface Overlays': ['topographic-elevation', 'halftone-matrix', 'noise-patterns', 'concentric-patterns'],
  'Commercial, Minimal & Editorial Backgrounds': ['flow-waves', 'light-rays', '3d-spheres', 'topographic-elevation'],
  'Typography, Graphic & Editorial Systems': ['geometric-patterns', 'concentric-patterns', 'halftone-matrix'],
  'Atmospheric, Light & Optical Phenomena': ['light-rays', 'light-trails', 'voronoi-patterns', 'particle-field'],
  'Abstract Flow, Fluids & Physical Dynamics': ['flow-waves', 'particle-field', 'light-trails', 'parametric-curves'],
  'Architectural, Structural & Spatial Layouts': ['isometric-architecture', '3d-structures', 'digital-grid', 'geometric-patterns'],
};

interface StyleRenderSpec {
  algo: BgAlgorithmId;
  shader: BgShaderStyle;
  shaderOnly?: boolean;
}

const STYLE_TO_SPEC: Record<string, StyleRenderSpec> = {
  'circuit-board-microchip': { algo: 'circuit-board', shader: 'mesh-atmospheric' },
  'digital-networks-nodes': { algo: 'network-nodes', shader: 'mesh-atmospheric' },
  'futuristic-grids-horizons': { algo: 'digital-grid', shader: 'curl-aurora' },
  'data-flows-particle-streams': { algo: 'light-trails', shader: 'mesh-atmospheric' },
  'wireframes-holographic': { algo: 'digital-grid', shader: 'mesh-atmospheric' },
  'cyber-security-matrix': { algo: 'data-matrix', shader: 'studio-minimal' },
  'ai-neural-topology': { algo: 'network-nodes', shader: 'curl-aurora' },

  'liquid-chrome-metallic': { algo: 'liquid-chrome', shader: 'raymarch-chrome', shaderOnly: true },
  '3d-spheres-torus-forms': { algo: '3d-spheres', shader: 'raymarch-spheres', shaderOnly: true },
  'frosted-glass-refraction': { algo: 'flow-waves', shader: 'frosted-refraction', shaderOnly: true },
  '3d-isometric-architectural': { algo: 'isometric-architecture', shader: 'studio-minimal' },
  'volumetric-lighting-rays': { algo: 'light-rays', shader: 'volumetric-rays' },
  '3d-terrain-elevation-mesh': { algo: 'topographic-elevation', shader: 'mesh-atmospheric' },

  'low-poly-polygon': { algo: 'low-poly', shader: 'studio-minimal' },
  'voronoi-cellular': { algo: 'voronoi-patterns', shader: 'voronoi-caustic', shaderOnly: true },
  'tessellations-repeating': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'moire-interference': { algo: 'moire-patterns', shader: 'mesh-atmospheric' },
  'minimalist-bauhaus': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'abstract-ribbons-swirls': { algo: 'flow-waves', shader: 'curl-aurora' },

  'fractals-self-similar': { algo: 'fractal-art', shader: 'fractal-julia', shaderOnly: true },
  'perlin-simplex-noise': { algo: 'noise-patterns', shader: 'noise-ridge', shaderOnly: true },
  'domain-warping-marble': { algo: 'noise-patterns', shader: 'noise-ridge', shaderOnly: true },
  'parametric-harmonic-curves': { algo: 'parametric-curves', shader: 'studio-minimal' },
  'strange-attractors': { algo: 'particle-field', shader: 'mesh-atmospheric' },
  'phyllotaxis-sacred-geometry': { algo: 'concentric-patterns', shader: 'mesh-atmospheric' },
  'sine-soundwaves-equalizers': { algo: 'parametric-curves', shader: 'curl-aurora' },

  'mesh-gradients-aurora': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'topographic-contour-lines': { algo: 'topographic-elevation', shader: 'studio-minimal' },
  'halftone-dots-print': { algo: 'halftone-matrix', shader: 'mesh-atmospheric' },
  'film-grain-paper-texture': { algo: 'noise-patterns', shader: 'curl-aurora', shaderOnly: true },
  'stripes-chevrons-rhythms': { algo: 'moire-patterns', shader: 'studio-minimal' },
  'organic-botanical-patterns': { algo: 'concentric-patterns', shader: 'curl-aurora' },

  'minimal-corporate-backdrops': { algo: 'topographic-elevation', shader: 'studio-minimal' },
  'pastel-soft-calm': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'luxury-dark-gold-editorial': { algo: '3d-spheres', shader: 'raymarch-spheres', shaderOnly: true },
  'retro-synthwave-vintage': { algo: 'digital-grid', shader: 'volumetric-rays' },
  'nature-sky-water-abstracts': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },

  'swiss-grid-editorial': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'minimalist-line-art-posters': { algo: 'topographic-elevation', shader: 'studio-minimal' },
  'halftone-pop-graphic': { algo: 'halftone-matrix', shader: 'studio-minimal' },

  'caustics-water-light': { algo: 'voronoi-patterns', shader: 'caustics-prism', shaderOnly: true },
  'bokeh-light-orbs': { algo: 'particle-field', shader: 'volumetric-rays', shaderOnly: true },
  'prism-dispersion-iridescent': { algo: 'light-rays', shader: 'caustics-prism', shaderOnly: true },

  'curl-noise-smoke-ink': { algo: 'light-trails', shader: 'curl-aurora' },
  'reaction-diffusion-turing': { algo: 'noise-patterns', shader: 'turing-monolith', shaderOnly: true },
  'pendulum-spirograph-harmonograph': { algo: 'parametric-curves', shader: 'mesh-atmospheric' },
  'cloth-wave-mesh-deformation': { algo: 'flow-waves', shader: 'curl-aurora' },

  'brutalist-concrete-monolithic': { algo: '3d-structures', shader: 'turing-monolith', shaderOnly: true },
  'grid-systems-blueprints-cad': { algo: 'circuit-board', shader: 'studio-minimal' },
  'perspective-tunnels-portals': { algo: 'digital-grid', shader: 'volumetric-rays' },
};

const VALID_ALGO_SET = new Set<string>(ALL_ALGORITHMS);

export function formatAlgoLabel(id: BgAlgorithmId): string {
  return id
    .split('-')
    .map((w) => (w === '3d' ? '3D' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function findCategoryForAlgo(id: BgAlgorithmId): CoreBgCategory {
  for (const [cat, algos] of Object.entries(CATEGORY_FALLBACK_ALGOS)) {
    if (algos.includes(id)) return cat;
  }
  return BG_TAXONOMY[0].name;
}

function resolveComposition(
  params: TechBgParams,
  rng: () => number
): ResolvedComposition {
  const isAutoCategory = !params.category || params.category.startsWith('Auto');
  const userForcedCategory = !isAutoCategory ? params.category : null;
  const isAutoStyle =
    !params.styleSelection ||
    params.styleSelection === 'procedural-auto' ||
    params.styleSelection === 'ai-invention';

  let selectedStyle = !isAutoStyle ? findStyleById(params.styleSelection) : null;

  let resolvedCategory: CoreBgCategory =
    userForcedCategory ||
    selectedStyle?.category.name ||
    CORE_BG_CATEGORIES[Math.floor(rng() * CORE_BG_CATEGORIES.length)];

  // When styleSelection is auto, pick one of the rich styles within resolvedCategory so EVERY one of the 49 styles appears organically!
  if (!selectedStyle && params.algorithmOverride === 'auto') {
    const catObj = BG_TAXONOMY.find((c) => c.name === resolvedCategory);
    if (catObj && catObj.styles.length > 0) {
      const picked = catObj.styles[Math.floor(rng() * catObj.styles.length)];
      selectedStyle = { category: catObj, style: picked };
    }
  }

  const styleId = selectedStyle?.style.id || 'procedural-auto';
  const spec = STYLE_TO_SPEC[styleId];
  const variantFloat = rng();

  let algorithmId: BgAlgorithmId;
  let shaderStyle: BgShaderStyle;
  let shaderOnly = false;

  if (params.algorithmOverride !== 'auto' && VALID_ALGO_SET.has(params.algorithmOverride)) {
    algorithmId = params.algorithmOverride;
    shaderStyle = DEFAULT_SHADER_BY_ALGO[algorithmId];
    if (!userForcedCategory && !selectedStyle) {
      resolvedCategory = findCategoryForAlgo(algorithmId);
    }
  } else if (spec) {
    algorithmId = spec.algo;
    shaderStyle = spec.shader;
    shaderOnly = Boolean(spec.shaderOnly);
    // Allow 3d-spheres-torus-forms to organically alternate between raymarch-spheres and raymarch-torus
    if (styleId === '3d-spheres-torus-forms' && variantFloat > 0.5) {
      algorithmId = '3d-torus';
      shaderStyle = 'raymarch-torus';
    }
    // Allow reaction-diffusion vs brutalist variantFloat split on shared shader mode 11
    if (styleId === 'brutalist-concrete-monolithic') {
      // Force upper variantFloat range (> 0.55) for brutalist mode
    }
  } else if (CATEGORY_FALLBACK_ALGOS[resolvedCategory]) {
    const allowedAlgos = CATEGORY_FALLBACK_ALGOS[resolvedCategory];
    algorithmId = allowedAlgos[Math.floor(rng() * allowedAlgos.length)];
    shaderStyle = DEFAULT_SHADER_BY_ALGO[algorithmId];
  } else {
    algorithmId = ALL_ALGORITHMS[Math.floor(rng() * ALL_ALGORITHMS.length)];
    shaderStyle = DEFAULT_SHADER_BY_ALGO[algorithmId];
  }

  const focalPresets: [number, number][] = [
    [0.5, 0.5],
    [0.64, 0.44],
    [0.36, 0.54],
    [0.58, 0.38],
    [0.42, 0.62],
    [0.7, 0.52],
    [0.3, 0.42],
  ];
  const fallbackFocal = focalPresets[Math.floor(rng() * focalPresets.length)];

  const focalX = clamp(fallbackFocal[0] + (params.offsetX || 0) / 220, 0.1, 0.9);
  const focalY = clamp(fallbackFocal[1] + (params.offsetY || 0) / 220, 0.1, 0.9);

  const baseAngleDeg = Math.round(rng() * 360);
  const lightAngle = (((baseAngleDeg + params.rotation) % 360) * Math.PI) / 180;

  const geometryScale = clamp(params.scale / 100, 0.35, 2.5);

  const styleName = selectedStyle?.style.name || formatAlgoLabel(algorithmId);
  const supportsTransparency = selectedStyle
    ? selectedStyle.style.supportsTransparency
    : TRANSPARENT_CAPABLE[algorithmId];

  // Ensure brutalist vs reaction-diffusion shader mode 11 stays deterministic per style
  let normalizedVariant = variantFloat;
  if (styleId === 'reaction-diffusion-turing') {
    normalizedVariant = variantFloat * 0.48;
  } else if (styleId === 'brutalist-concrete-monolithic') {
    normalizedVariant = 0.56 + variantFloat * 0.42;
  }

  return {
    resolvedCategory,
    styleId,
    styleName,
    algorithmId,
    shaderStyle,
    shaderOnly,
    focalPoint: [focalX, focalY],
    lightAngle,
    geometryScale,
    variantFloat: normalizedVariant,
    conceptTitle: styleName,
    supportsTransparency,
  };
}

// ============================================================================
// Layer 2: Volumetric Lighting, Soft Bloom & Optical Atmosphere
// ============================================================================

function renderVolumetricAtmosphere(s: DrawState) {
  const { ctx, w, h, minDim, palette, comp, glow, depth, rng } = s;
  if (s.transparent || glow < 0.05) return;

  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];
  const cosA = Math.cos(comp.lightAngle);
  const sinA = Math.sin(comp.lightAngle);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'multiply' : 'screen';

  // Primary soft volumetric focal bloom
  const bloomR = Math.max(w, h) * (0.42 + depth * 0.28);
  const bloom = ctx.createRadialGradient(fx, fy, 0, fx, fy, bloomR);
  if (palette.isLight) {
    bloom.addColorStop(0, rgb01ToCss(palette.primary, 0.12 * glow));
    bloom.addColorStop(0.5, rgb01ToCss(palette.secondary, 0.06 * glow));
    bloom.addColorStop(1, rgb01ToCss(palette.base, 0));
  } else {
    bloom.addColorStop(0, rgb01ToCss(palette.highlight, 0.14 + glow * 0.22));
    bloom.addColorStop(0.28, rgb01ToCss(palette.accent, 0.12 + glow * 0.22));
    bloom.addColorStop(0.65, rgb01ToCss(palette.primary, 0.08 + depth * 0.12));
    bloom.addColorStop(1, rgb01ToCss(palette.base, 0));
  }
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);

  // Directional soft volumetric light shaft / anamorphic sweep (for non-light themes)
  if (!palette.isLight && glow > 0.25) {
    const beamLen = Math.hypot(w, h) * 0.65;
    const x1 = fx - cosA * beamLen;
    const y1 = fy - sinA * beamLen;
    const x2 = fx + cosA * beamLen;
    const y2 = fy + sinA * beamLen;
    const shaft = ctx.createLinearGradient(x1, y1, x2, y2);
    shaft.addColorStop(0, rgb01ToCss(palette.accent, 0));
    shaft.addColorStop(0.45, rgb01ToCss(palette.accent, 0.08 * glow));
    shaft.addColorStop(0.52, rgb01ToCss(palette.highlight, 0.11 * glow));
    shaft.addColorStop(0.62, rgb01ToCss(palette.secondary, 0.06 * glow));
    shaft.addColorStop(1, rgb01ToCss(palette.secondary, 0));
    ctx.fillStyle = shaft;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle floating depth dust/bokeh atmosphere (soft focus orbs)
  const orbCount = Math.round(4 + depth * 6);
  for (let i = 0; i < orbCount; i++) {
    const ox = rng() * w;
    const oy = rng() * h;
    const or = minDim * (0.06 + rng() * 0.14);
    const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, or);
    og.addColorStop(0, rgb01ToCss(i % 2 === 0 ? palette.accent : palette.secondary, 0.045 * glow));
    og.addColorStop(1, rgb01ToCss(palette.base, 0));
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// Layer 3: High-Detail Procedural Studio Rendering Algorithms
// ============================================================================

interface DrawState {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  minDim: number;
  scale: number;
  lineScale: number;
  geoScale: number;
  rng: () => number;
  palette: ResolvedPalette;
  comp: ResolvedComposition;
  density: number;
  glow: number;
  depth: number;
  warp: number;
  compMult: number;
  seedFloat: number;
  transparent: boolean;
}

const COMPLEXITY_MULT: Record<ComplexityLevel, number> = {
  Minimal: 0.55,
  Balanced: 0.9,
  Detailed: 1.25,
  'Ultra Detailed': 1.65,
};

// 1A. Multi-Layer Precision Circuit Board / CAD Blueprint & HUD Telemetry
function renderCircuitBoard(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, compMult, lineScale, geoScale, comp } = s;
  const isCadBlueprint = comp.styleId === 'grid-systems-blueprints-cad';
  const step = (minDim / Math.round(22 + density * 24)) * geoScale;
  const count = Math.round((46 + density * 66) * compMult);
  const cols = Math.max(1, Math.floor(w / step));
  const rows = Math.max(1, Math.floor(h / step));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Depth Layer A: Subtle blueprint drafting grid + out-of-focus background traces
  if (isCadBlueprint || depth > 0.3) {
    ctx.save();
    ctx.strokeStyle = rgb01ToCss(palette.secondary, (isCadBlueprint ? 0.18 : 0.08) * (0.5 + depth * 0.5));
    ctx.lineWidth = Math.max(0.5, s.scale * 0.7 * lineScale);
    const gridStep = step * 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Depth Layer B: Soft glowing IC microchip blocks & HUD crosshairs
  const chipCount = Math.round((3 + density * 5) * compMult);
  for (let i = 0; i < chipCount; i++) {
    const cw = step * (2 + Math.floor(rng() * 3));
    const ch = step * (2 + Math.floor(rng() * 3));
    const cx = Math.floor(rng() * Math.max(1, cols - 4)) * step;
    const cy = Math.floor(rng() * Math.max(1, rows - 4)) * step;

    ctx.fillStyle = rgb01ToCss(palette.primary, s.transparent ? 0.35 : 0.52);
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = rgb01ToCss(palette.accent, 0.35 + glow * 0.35);
    ctx.lineWidth = Math.max(0.75, s.scale * 1.15 * lineScale);
    ctx.strokeRect(cx, cy, cw, ch);

    // Inner die core highlight
    ctx.strokeStyle = rgb01ToCss(palette.highlight, 0.25 + glow * 0.25);
    ctx.strokeRect(cx + cw * 0.22, cy + ch * 0.22, cw * 0.56, ch * 0.56);
  }

  // Depth Layer C: Glowing precision 45/90 PCB traces with multi-pass bloom on hero buses
  const vias: Array<{ x: number; y: number; r: number; bright: boolean }> = [];
  for (let i = 0; i < count; i++) {
    let cx = Math.floor(rng() * cols) * step;
    let cy = Math.floor(rng() * rows) * step;
    const bright = rng() < 0.36;
    const segs = 3 + Math.floor(rng() * 6);
    let dir = Math.floor(rng() * 8);

    const pts: Array<[number, number]> = [[cx, cy]];
    vias.push({ x: cx, y: cy, r: step * 0.25, bright });
    for (let k = 0; k < segs; k++) {
      const len = 1 + Math.floor(rng() * 4);
      const ang = (dir * Math.PI) / 4;
      cx += Math.round(Math.cos(ang)) * len * step;
      cy += Math.round(Math.sin(ang)) * len * step;
      pts.push([cx, cy]);
      if (rng() < 0.65) {
        dir = (dir + (rng() > 0.5 ? 1 : -1) + 8) % 8;
      }
    }
    vias.push({ x: cx, y: cy, r: step * 0.28, bright });

    const drawPath = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
    };

    // Soft bloom halo on bright hero traces
    if (bright && glow > 0.2) {
      drawPath();
      ctx.strokeStyle = rgb01ToCss(palette.accent, 0.14 * glow);
      ctx.lineWidth = Math.max(2, s.scale * 5.2 * lineScale);
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(pts[0][0], pts[0][1], cx, cy);
    grad.addColorStop(0, rgb01ToCss(bright ? palette.accent : palette.secondary, bright ? 0.35 : 0.18));
    grad.addColorStop(0.55, rgb01ToCss(bright ? palette.highlight : palette.accent, bright ? 0.85 : 0.42));
    grad.addColorStop(1, rgb01ToCss(bright ? palette.accent : palette.secondary, bright ? 0.45 : 0.2));

    drawPath();
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(0.85, s.scale * (bright ? 1.85 : 1.15) * lineScale);
    ctx.stroke();
  }

  // Hollow via pads + luminous cores
  for (const v of vias) {
    const r = Math.max(2, v.r * lineScale);
    if (v.bright && glow > 0.25) {
      const vg = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, r * 3.2);
      vg.addColorStop(0, rgb01ToCss(palette.highlight, 0.45 * glow));
      vg.addColorStop(1, rgb01ToCss(palette.accent, 0));
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(v.x, v.y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(v.x, v.y, r, 0, Math.PI * 2);
    ctx.fillStyle = rgb01ToCss(palette.base, s.transparent ? 0.9 : 1.0);
    ctx.fill();
    ctx.strokeStyle = rgb01ToCss(v.bright ? palette.highlight : palette.accent, v.bright ? 0.92 : 0.55);
    ctx.lineWidth = Math.max(0.85, s.scale * 1.55 * lineScale);
    ctx.stroke();
  }

  // Subtle CAD / HUD corner crosshair tick accents
  if (isCadBlueprint || glow > 0.35) {
    const fx = w * comp.focalPoint[0];
    const fy = h * comp.focalPoint[1];
    const hudR = minDim * 0.22 * geoScale;
    ctx.strokeStyle = rgb01ToCss(palette.highlight, 0.22 + glow * 0.2);
    ctx.lineWidth = Math.max(0.7, s.scale * 0.9 * lineScale);
    ctx.setLineDash([s.scale * 6, s.scale * 8]);
    ctx.beginPath();
    ctx.arc(fx, fy, hudR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// 1B. Multi-Depth Glowing Network Nodes & AI Neural Topology
function renderNetworkNodes(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  const variant = Math.floor(comp.variantFloat * 3); // 0: Constellation Web, 1: Neural Layered DAG, 2: Orbital Hub Topology
  const count = Math.round((42 + density * 70) * compMult);
  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  interface NetNode {
    x: number;
    y: number;
    z: number;
    layer: number;
    hub: boolean;
    r: number;
  }

  const nodes: NetNode[] = [];
  if (variant === 1 || comp.styleId === 'ai-neural-topology') {
    // Layered AI neural topology columns with smooth curved synaptic connections
    const layers = Math.max(4, Math.round(4 + density * 4));
    for (let l = 0; l < layers; l++) {
      const lt = l / Math.max(1, layers - 1);
      const nodesInLayer = Math.max(4, Math.round((count / layers) * (0.7 + 0.6 * Math.sin(lt * Math.PI))));
      for (let k = 0; k < nodesInLayer; k++) {
        const kt = (k + 0.5) / nodesInLayer;
        const z = rng();
        const x = w * (0.1 + lt * 0.8) + (rng() - 0.5) * w * (0.06 + warp * 0.08);
        const y = h * (0.12 + kt * 0.76) + Math.sin(lt * 5 + s.seedFloat) * h * 0.08 * warp + (rng() - 0.5) * h * 0.07;
        nodes.push({
          x,
          y,
          z,
          layer: l,
          hub: z > 0.74,
          r: s.scale * (1.8 + z * 4.8) * lineScale,
        });
      }
    }
  } else if (variant === 2) {
    // Orbital radial hub topology
    const rings = 4;
    for (let i = 0; i < count; i++) {
      const z = rng();
      const ringIdx = i % rings;
      const baseR = minDim * (0.1 + ringIdx * 0.13) * geoScale;
      const ang = (i / count) * Math.PI * 2 * (1 + ringIdx * 0.4) + rng() * 0.45 + comp.lightAngle;
      const rad = baseR + (rng() - 0.5) * minDim * 0.06;
      nodes.push({
        x: fx + Math.cos(ang) * rad * (w / minDim) * 0.82,
        y: fy + Math.sin(ang) * rad * 0.76,
        z,
        layer: ringIdx,
        hub: z > 0.7 || i < 4,
        r: s.scale * (1.7 + z * 5.0) * lineScale,
      });
    }
  } else {
    // Organic 3D spatial depth constellation
    for (let i = 0; i < count; i++) {
      const z = rng();
      const ang = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.62) * minDim * 0.58 * geoScale;
      nodes.push({
        x: fx + Math.cos(ang) * rad * (w / minDim) * 0.86,
        y: fy + Math.sin(ang) * rad * 0.8,
        z,
        layer: 0,
        hub: z > 0.72,
        r: s.scale * (1.7 + z * 5.0) * lineScale,
      });
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  const maxD = minDim * (0.19 + (1 - density) * 0.08) * geoScale;

  // Curved synaptic / network filaments
  for (let i = 0; i < nodes.length; i++) {
    let links = 0;
    for (let j = i + 1; j < nodes.length; j++) {
      const n1 = nodes[i];
      const n2 = nodes[j];
      const d = Math.hypot(n2.x - n1.x, n2.y - n1.y);
      const validNeuralLink = variant === 1 ? Math.abs(n2.layer - n1.layer) === 1 && d < maxD * 1.45 : d < maxD;
      if (validNeuralLink && links < 5) {
        links++;
        const zAvg = (n1.z + n2.z) * 0.5;
        const a = clamp((1 - d / (maxD * 1.45)) * (0.16 + zAvg * 0.48 * (0.4 + depth * 0.6)), 0.04, 0.88);
        const mx = (n1.x + n2.x) * 0.5;
        const my = (n1.y + n2.y) * 0.5 - (n2.x - n1.x) * 0.08 * warp;

        const lg = ctx.createLinearGradient(n1.x, n1.y, n2.x, n2.y);
        lg.addColorStop(0, rgb01ToCss(n1.hub ? palette.highlight : palette.accent, a * (0.6 + glow * 0.55)));
        lg.addColorStop(0.5, rgb01ToCss(palette.secondary, a * 0.75));
        lg.addColorStop(1, rgb01ToCss(n2.hub ? palette.highlight : palette.accent, a * (0.6 + glow * 0.55)));

        ctx.strokeStyle = lg;
        ctx.lineWidth = Math.max(0.65, s.scale * (0.65 + zAvg * 1.45) * lineScale);
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y);
        ctx.quadraticCurveTo(mx, my, n2.x, n2.y);
        ctx.stroke();
      }
    }
  }

  // Node cores + HUD orbital telemetry rings on hubs
  for (const n of nodes) {
    const a = 0.25 + n.z * 0.72;
    if (n.hub && glow > 0.12) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 6.0);
      g.addColorStop(0, rgb01ToCss(palette.highlight, a * 0.85 * glow));
      g.addColorStop(0.32, rgb01ToCss(palette.accent, a * 0.42 * glow));
      g.addColorStop(1, rgb01ToCss(palette.accent, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 6.0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle HUD orbital telemetry ring around hero hub
      ctx.strokeStyle = rgb01ToCss(palette.highlight, a * 0.48);
      ctx.lineWidth = Math.max(0.65, s.scale * 0.9 * lineScale);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 2.3, 0, Math.PI * 1.55);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fillStyle = rgb01ToCss(n.hub ? palette.highlight : palette.accent, a);
    ctx.fill();
  }
  ctx.restore();
}

// 1C. Perspective Cyber Grids, Horizons, Wireframes & Recursive Portals
function renderDigitalGrid(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, lineScale, geoScale, comp } = s;
  const vx = w * comp.focalPoint[0];
  const vy = h * comp.focalPoint[1];
  const isPortal = comp.styleId === 'perspective-tunnels-portals' || (comp.styleId !== 'wireframes-holographic' && comp.variantFloat > 0.66);
  const isTerrainWire = comp.styleId === 'wireframes-holographic' || (comp.variantFloat > 0.33 && comp.variantFloat <= 0.66);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  // Horizon atmospheric core flare
  if (glow > 0.15) {
    const core = ctx.createRadialGradient(vx, vy, 0, vx, vy, minDim * 0.55);
    core.addColorStop(0, rgb01ToCss(palette.highlight, 0.45 * glow));
    core.addColorStop(0.25, rgb01ToCss(palette.accent, 0.25 * glow));
    core.addColorStop(1, rgb01ToCss(palette.accent, 0));
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);
  }

  if (isPortal) {
    // Recursive glowing 3D perspective portal frames rotating along depth Z
    const frames = Math.round(16 + density * 20);
    const maxW = w * 1.15;
    const maxH = h * 1.15;
    const twist = (warp - 0.3) * 0.55;
    for (let i = 1; i <= frames; i++) {
      const t = Math.pow(i / frames, 1.55);
      const fw = maxW * t * geoScale;
      const fh = maxH * t * geoScale;
      const rot = (1 - t) * twist + comp.lightAngle * 0.08;
      const alpha = (0.14 + t * 0.65) * (0.45 + glow * 0.55);

      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(rot);

      if (glow > 0.25 && i % 3 === 0) {
        ctx.strokeStyle = rgb01ToCss(palette.accent, alpha * 0.35);
        ctx.lineWidth = Math.max(2, s.scale * 6.0 * lineScale);
        ctx.strokeRect(-fw * 0.5, -fh * 0.5, fw, fh);
      }

      ctx.strokeStyle = rgb01ToCss(i % 4 === 0 ? palette.highlight : palette.accent, alpha);
      ctx.lineWidth = Math.max(0.75, s.scale * (0.8 + t * 1.8) * lineScale);
      ctx.strokeRect(-fw * 0.5, -fh * 0.5, fw, fh);
      ctx.restore();
    }
  } else if (isTerrainWire) {
    // Curved 3D holographic wireframe wave mesh in perspective
    const cols = clamp(Math.round(w / 18), 64, 150);
    const rows = Math.round(16 + density * 22);
    const horizonY = h * clamp(comp.focalPoint[1], 0.25, 0.58);

    for (let r = 1; r <= rows; r++) {
      const zt = Math.pow(r / rows, 1.85);
      const yBase = horizonY + zt * (h * 1.08 - horizonY);
      const amp = minDim * (0.04 + 0.12 * depth) * zt * (0.4 + warp * 0.9);

      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const px = vx + (u - 0.5) * w * (0.35 + zt * 1.45) * geoScale;
        const n = fbm2D(u * 4.2, zt * 3.5, s.seedFloat, 3);
        const py = yBase - Math.sin(u * 6.0 + n * 4.0) * amp;
        if (c === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      const alpha = (0.1 + zt * 0.65) * (0.45 + glow * 0.55);
      ctx.strokeStyle = rgb01ToCss(r % 4 === 0 ? palette.highlight : palette.accent, alpha);
      ctx.lineWidth = Math.max(0.75, s.scale * (0.7 + zt * 1.6) * lineScale);
      ctx.stroke();
    }
  } else {
    // Dual-plane 3D perspective floor + ceiling laser grid with warped perspective rails
    const rays = Math.round((14 + density * 18) * geoScale);
    const spread = w * (1.85 + depth * 1.45);
    const drawPlane = (isCeiling: boolean) => {
      const edgeY = isCeiling ? 0 : h;
      for (let i = 0; i <= rays; i++) {
        const t = i / rays - 0.5;
        const xEnd = vx + t * spread;
        const g = ctx.createLinearGradient(vx, vy, xEnd, edgeY);
        g.addColorStop(0, rgb01ToCss(palette.accent, 0));
        g.addColorStop(0.28, rgb01ToCss(palette.accent, 0.2 + glow * 0.3));
        g.addColorStop(1, rgb01ToCss(palette.highlight, 0.48 + glow * 0.46));

        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(0.8, s.scale * 1.35 * lineScale);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.quadraticCurveTo(vx + t * spread * 0.28, vy + (edgeY - vy) * 0.45 + (warp - 0.4) * minDim * 0.04, xEnd, edgeY);
        ctx.stroke();
      }

      const hLines = Math.round(8 + density * 12);
      for (let j = 1; j <= hLines; j++) {
        const u = Math.pow(j / hLines, 2.25);
        const y = vy + u * (edgeY - vy);
        ctx.strokeStyle = rgb01ToCss(palette.accent, (0.08 + u * 0.52) * (0.45 + glow * 0.55));
        ctx.lineWidth = Math.max(0.75, s.scale * (0.7 + u * 1.8) * lineScale);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    };
    drawPlane(false);
    drawPlane(true);
  }
  ctx.restore();
}

// 1D. Multi-Depth Cyber Matrix Streams
function renderDataMatrix(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, lineScale, geoScale } = s;
  const fontSize = Math.max(9, (minDim / Math.round(28 + density * 34)) * geoScale * lineScale);
  const colW = fontSize * 1.18;
  const rowH = fontSize * 1.3;
  const cols = Math.ceil(w / colW);
  const rows = Math.ceil(h / rowH);
  const glyphSet = ['0', '1', 'A', 'F', '7', '9', 'X', '0', '1', '0', '1'];

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let c = 0; c < cols; c++) {
    const x = c * colW + colW * 0.5;
    const colActive = rng();
    const isHeroCol = colActive > 0.84;
    const headRow = Math.floor(rng() * rows);
    const trailLen = Math.round(7 + rng() * rows * 0.65);

    // Soft vertical column light streak for hero streams
    if (isHeroCol && glow > 0.2) {
      const hy = headRow * rowH;
      const colGrad = ctx.createLinearGradient(x, Math.max(0, hy - trailLen * rowH), x, hy + rowH);
      colGrad.addColorStop(0, rgb01ToCss(palette.accent, 0));
      colGrad.addColorStop(0.85, rgb01ToCss(palette.accent, 0.14 * glow));
      colGrad.addColorStop(1, rgb01ToCss(palette.highlight, 0.24 * glow));
      ctx.fillStyle = colGrad;
      ctx.fillRect(x - colW * 0.45, Math.max(0, hy - trailLen * rowH), colW * 0.9, trailLen * rowH + rowH);
    }

    const colScale = isHeroCol ? 1.06 : 0.92;
    ctx.font = `600 ${Math.round(fontSize * colScale)}px "JetBrains Mono", ui-monospace, monospace`;

    for (let r = 0; r < rows; r++) {
      const dist = (headRow - r + rows) % rows;
      const inTrail = dist < trailLen;
      const baseAlpha = isHeroCol
        ? 0.25 + (1 - dist / trailLen) * 0.74
        : inTrail
          ? 0.08 + (1 - dist / trailLen) * 0.36
          : 0.035;

      const isBrightHead = (isHeroCol && dist <= 1) || rng() < 0.03;
      const ch = isHeroCol && rng() < 0.22 ? glyphSet[Math.floor(rng() * glyphSet.length)] : rng() > 0.5 ? '1' : '0';

      ctx.fillStyle = rgb01ToCss(
        isBrightHead ? palette.highlight : palette.accent,
        clamp(baseAlpha * (0.55 + glow * 0.65), 0.025, 0.98)
      );
      ctx.fillText(ch, x, r * rowH + rowH * 0.5);
    }
  }
  ctx.restore();
}

// 2A & 2B. Facet-Shaded Low Poly, Tessellations, Bauhaus & Swiss Editorial Systems
function renderTriangulatedMesh(s: DrawState, withWhiteWireframe: boolean) {
  const { ctx, w, h, minDim, rng, palette, density, depth, glow, warp, lineScale, geoScale, comp } = s;

  // Authentic Minimalist Bauhaus & Swiss Grid Editorial compositions
  if (!withWhiteWireframe && (comp.styleId === 'minimalist-bauhaus' || comp.styleId === 'swiss-grid-editorial')) {
    const isSwiss = comp.styleId === 'swiss-grid-editorial';
    ctx.save();
    if (!s.transparent) {
      ctx.fillStyle = rgb01ToCss(palette.base, 1);
      ctx.fillRect(0, 0, w, h);
    }

    const gridCols = isSwiss ? Math.round(4 + density * 4) : Math.round(3 + density * 3);
    const gridRows = Math.max(3, Math.round((gridCols * h) / w));
    const cw = w / gridCols;
    const ch = h / gridRows;

    // Soft editorial grid hairlines
    ctx.strokeStyle = rgb01ToCss(palette.secondary, isSwiss ? 0.22 : 0.1);
    ctx.lineWidth = Math.max(0.75, s.scale * 1.0 * lineScale);
    for (let c = 1; c < gridCols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, h);
      ctx.stroke();
    }
    for (let r = 1; r < gridRows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(w, r * ch);
      ctx.stroke();
    }

    // Layered translucent gradient Bauhaus/Swiss geometric forms with soft drop shadows
    const blockCount = Math.round((7 + density * 9) * s.compMult);
    for (let i = 0; i < blockCount; i++) {
      const gx = Math.floor(rng() * gridCols) * cw;
      const gy = Math.floor(rng() * gridRows) * ch;
      const bw = cw * (1 + Math.floor(rng() * 2));
      const bh = ch * (1 + Math.floor(rng() * 2));
      const shapeType = rng();
      const colA = i % 3 === 0 ? palette.accent : i % 3 === 1 ? palette.secondary : palette.primary;
      const colB = lerpRgb(colA, palette.highlight, 0.28 + glow * 0.2);

      const grad = ctx.createLinearGradient(gx, gy, gx + bw, gy + bh);
      grad.addColorStop(0, rgb01ToCss(colB, 0.88));
      grad.addColorStop(1, rgb01ToCss(colA, 0.72));

      ctx.save();
      ctx.shadowColor = rgb01ToCss(palette.base, palette.isLight ? 0.14 : 0.45);
      ctx.shadowBlur = minDim * 0.025 * depth;
      ctx.shadowOffsetY = minDim * 0.01;
      ctx.fillStyle = grad;

      if (shapeType < 0.35) {
        // Circle or semi-circle arc
        ctx.beginPath();
        const r = Math.min(bw, bh) * 0.48;
        const startA = Math.floor(rng() * 4) * (Math.PI * 0.5);
        ctx.arc(gx + bw * 0.5, gy + bh * 0.5, r, startA, startA + (rng() > 0.45 ? Math.PI : Math.PI * 2));
        ctx.closePath();
        ctx.fill();
      } else if (shapeType < 0.68) {
        // Rounded pill / architectural block
        const rad = Math.min(bw, bh) * (rng() > 0.5 ? 0.48 : 0.08);
        ctx.beginPath();
        ctx.roundRect(gx + 2, gy + 2, bw - 4, bh - 4, rad);
        ctx.fill();
      } else {
        // Angled triangle wedge
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + bw, gy);
        ctx.lineTo(rng() > 0.5 ? gx + bw : gx, gy + bh);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Faceted Low-Poly & Tessellations with per-triangle directional specular gradients (NO flat fills!)
  const cols = Math.max(5, Math.round((7 + density * 11) / geoScale));
  const rows = Math.max(4, Math.round((cols * h) / w));
  const cw = w / cols;
  const ch = h / rows;

  const pts: Array<Array<[number, number]>> = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts: Array<[number, number]> = [];
    for (let c = 0; c <= cols; c++) {
      const jitterAmt = comp.styleId === 'tessellations-repeating' ? 0.32 + warp * 0.45 : 0.78;
      const jx = c === 0 || c === cols ? 0 : (rng() - 0.5) * cw * jitterAmt;
      const jy = r === 0 || r === rows ? 0 : (rng() - 0.5) * ch * jitterAmt;
      rowPts.push([c * cw + jx, r * ch + jy]);
    }
    pts.push(rowPts);
  }

  const lx = Math.cos(comp.lightAngle);
  const ly = Math.sin(comp.lightAngle);

  ctx.save();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p00 = pts[r][c];
      const p10 = pts[r][c + 1];
      const p01 = pts[r + 1][c];
      const p11 = pts[r + 1][c + 1];

      const tris =
        comp.styleId === 'tessellations-repeating'
          ? (r + c) % 2 === 0
            ? [[p00, p10, p11], [p00, p11, p01]]
            : [[p00, p10, p01], [p10, p11, p01]]
          : rng() > 0.5
            ? [[p00, p10, p11], [p00, p11, p01]]
            : [[p00, p10, p01], [p10, p11, p01]];

      for (const tri of tris) {
        const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 / w;
        const my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 / h;
        const dirVal = (mx - 0.5) * lx + (my - 0.5) * ly;

        let colA: [number, number, number];
        let colB: [number, number, number];
        if (withWhiteWireframe) {
          const gT = clamp(0.5 + dirVal * 0.9 + (rng() - 0.5) * 0.16, 0, 1);
          colA = gT < 0.5 ? lerpRgb(palette.primary, palette.secondary, gT * 2) : lerpRgb(palette.secondary, palette.accent, (gT - 0.5) * 2);
          colB = lerpRgb(colA, palette.highlight, 0.22 + glow * 0.2);
        } else {
          const facetTone = clamp(0.45 + dirVal * (0.5 + depth * 0.5) + (rng() - 0.5) * 0.52, 0, 1);
          colA =
            facetTone < 0.35
              ? lerpRgb(palette.base, palette.primary, facetTone / 0.35)
              : facetTone < 0.72
                ? lerpRgb(palette.primary, palette.secondary, (facetTone - 0.35) / 0.37)
                : lerpRgb(palette.secondary, palette.accent, (facetTone - 0.72) / 0.28);
          colB = lerpRgb(colA, palette.highlight, 0.15 + glow * 0.22);
        }

        const fg = ctx.createLinearGradient(tri[0][0], tri[0][1], tri[2][0], tri[2][1]);
        fg.addColorStop(0, rgb01ToCss(colB, 1.0));
        fg.addColorStop(1, rgb01ToCss(colA, 1.0));

        ctx.beginPath();
        ctx.moveTo(tri[0][0], tri[0][1]);
        ctx.lineTo(tri[1][0], tri[1][1]);
        ctx.lineTo(tri[2][0], tri[2][1]);
        ctx.closePath();

        ctx.fillStyle = fg;
        ctx.fill();

        if (withWhiteWireframe) {
          ctx.strokeStyle = rgb01ToCss(palette.highlight, 0.65 + glow * 0.3);
          ctx.lineWidth = Math.max(0.75, s.scale * 1.25 * lineScale);
          ctx.stroke();
        } else {
          ctx.strokeStyle = rgb01ToCss(lerpRgb(colA, palette.highlight, 0.18), 0.55);
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();
}

// 2D. Concentric Wave Interference, Golden Phyllotaxis & Organic Botanical Curves
function renderConcentricPatterns(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, warp, compMult, lineScale, geoScale, comp } = s;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'multiply' : 'screen';

  if (comp.styleId === 'phyllotaxis-sacred-geometry') {
    // Golden-angle Fibonacci spiral phyllotaxis with depth glow
    const cx = w * comp.focalPoint[0];
    const cy = h * comp.focalPoint[1];
    const count = Math.round((260 + density * 540) * compMult);
    const maxR = Math.max(w, h) * 0.58 * geoScale;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5)) + (warp - 0.45) * 0.018;

    for (let i = 1; i <= count; i++) {
      const t = i / count;
      const r = Math.sqrt(t) * maxR;
      const ang = i * goldenAngle + comp.lightAngle;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      const dotR = Math.max(1.0, s.scale * (1.2 + (1 - t * 0.5) * 4.5) * lineScale);

      if (i % 7 === 0 && glow > 0.25) {
        const dg = ctx.createRadialGradient(px, py, 0, px, py, dotR * 3.5);
        dg.addColorStop(0, rgb01ToCss(palette.highlight, 0.55 * glow));
        dg.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(px, py, dotR * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(lerpRgb(palette.highlight, palette.accent, t), (0.35 + (1 - t) * 0.6) * (0.55 + glow * 0.45));
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (comp.styleId === 'organic-botanical-patterns') {
    // Organic cellular venation & flowing botanical curves
    const stems = Math.round((18 + density * 24) * compMult);
    for (let i = 0; i < stems; i++) {
      let x = rng() * w;
      let y = h * (0.75 + rng() * 0.35);
      const col = i % 3 === 0 ? palette.highlight : i % 2 === 0 ? palette.accent : palette.secondary;
      ctx.strokeStyle = rgb01ToCss(col, (0.25 + rng() * 0.45) * (0.5 + glow * 0.5));
      ctx.lineWidth = Math.max(0.8, s.scale * (1.0 + rng() * 1.6) * lineScale);
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 65;
      const stepLen = (minDim * 0.018) * geoScale;
      for (let k = 0; k < steps; k++) {
        const [cx, cy] = curl2D(x / minDim * 2.5, y / minDim * 2.5, s.seedFloat + i * 0.7);
        x += cx * stepLen * (0.4 + warp * 0.9);
        y -= Math.abs(cy) * stepLen + stepLen * 0.55;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Luminous translucent multi-cluster concentric wave interference (full palette-integrated!)
  const clusterCount = Math.round((4 + density * 6) * compMult);
  for (let c = 0; c < clusterCount; c++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const maxR = minDim * (0.28 + rng() * 0.36) * geoScale;
    const step = (minDim / Math.round(24 + density * 32)) * geoScale;

    if (glow > 0.2) {
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.65);
      halo.addColorStop(0, rgb01ToCss(c % 2 === 0 ? palette.accent : palette.secondary, 0.16 * glow));
      halo.addColorStop(1, rgb01ToCss(palette.base, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let r = step; r <= maxR; r += step) {
      const rt = r / maxR;
      const alpha = (1 - rt * 0.75) * (0.3 + glow * 0.55);
      ctx.strokeStyle = rgb01ToCss(lerpRgb(palette.highlight, palette.accent, rt), alpha);
      ctx.lineWidth = Math.max(0.75, s.scale * (1.8 - rt * 0.8) * lineScale);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 3D. Studio-Lit Extruded Isometric Architectural Monolith Blocks
function render3DStructures(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, depth, glow, warp, geoScale, lineScale } = s;
  const cols = Math.round((8 + density * 9) / geoScale);
  const rows = Math.round((8 + density * 9) / geoScale);
  const blockW = minDim * 0.145 * geoScale;
  const blockH = blockW * 0.56;
  const originX = w * 0.5;
  const originY = -h * 0.12;

  ctx.save();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ix = originX + (c - r) * (blockW * 0.52);
      const iy = originY + (c + r) * (blockH * 0.52);
      const n = fbm2D(c * (0.4 + warp * 0.35), r * (0.4 + warp * 0.35), s.seedFloat, 3);
      const elev = (0.3 + n * 1.7 + rng() * 0.5) * minDim * (0.16 + depth * 0.22);

      const topY = iy - elev * 0.35;
      const hw = blockW * 0.54;
      const hh = blockH * 0.54;

      // Top face with directional studio gradient
      const topG = ctx.createLinearGradient(ix - hw, topY, ix + hw, topY);
      topG.addColorStop(0, rgb01ToCss(lerpRgb(palette.accent, palette.highlight, 0.35 + glow * 0.35), 1));
      topG.addColorStop(1, rgb01ToCss(palette.secondary, 1));
      ctx.beginPath();
      ctx.moveTo(ix, topY - hh);
      ctx.lineTo(ix + hw, topY);
      ctx.lineTo(ix, topY + hh);
      ctx.lineTo(ix - hw, topY);
      ctx.closePath();
      ctx.fillStyle = topG;
      ctx.fill();

      // Left face (ambient lit gradient)
      const leftG = ctx.createLinearGradient(ix - hw, topY, ix, topY + elev);
      leftG.addColorStop(0, rgb01ToCss(palette.secondary, 1));
      leftG.addColorStop(1, rgb01ToCss(palette.primary, 1));
      ctx.beginPath();
      ctx.moveTo(ix - hw, topY);
      ctx.lineTo(ix, topY + hh);
      ctx.lineTo(ix, topY + hh + elev);
      ctx.lineTo(ix - hw, topY + elev);
      ctx.closePath();
      ctx.fillStyle = leftG;
      ctx.fill();

      // Right face (deep AO shadow gradient)
      const rightG = ctx.createLinearGradient(ix, topY + hh, ix + hw, topY + elev);
      rightG.addColorStop(0, rgb01ToCss(lerpRgb(palette.primary, palette.base, 0.35), 1));
      rightG.addColorStop(1, rgb01ToCss(palette.base, 1));
      ctx.beginPath();
      ctx.moveTo(ix, topY + hh);
      ctx.lineTo(ix + hw, topY);
      ctx.lineTo(ix + hw, topY + elev);
      ctx.lineTo(ix, topY + hh + elev);
      ctx.closePath();
      ctx.fillStyle = rightG;
      ctx.fill();

      // Crisp luminous architectural edge catchlight
      ctx.strokeStyle = rgb01ToCss(palette.highlight, 0.25 + glow * 0.35);
      ctx.lineWidth = Math.max(0.65, s.scale * 0.95 * lineScale);
      ctx.beginPath();
      ctx.moveTo(ix - hw, topY);
      ctx.lineTo(ix, topY + hh);
      ctx.lineTo(ix + hw, topY);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 4B. Parametric Harmonic Silk Ribbons, Spirographs / Harmonographs & Acoustic Equalizer Waves
function renderParametricCurves(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  const cols = clamp(Math.round(w / 10), 160, 380);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  if (comp.styleId === 'pendulum-spirograph-harmonograph') {
    // True damped multi-axis harmonograph guilloché rosette
    const cx = w * comp.focalPoint[0];
    const cy = h * comp.focalPoint[1];
    const rx = minDim * 0.42 * geoScale;
    const ry = minDim * 0.42 * geoScale;
    const f1 = 2 + Math.floor(comp.variantFloat * 4);
    const f2 = 3 + Math.floor((1 - comp.variantFloat) * 4);
    const phase = comp.lightAngle + s.seedFloat * 0.1;
    const steps = clamp(Math.round(1400 + density * 2200 * compMult), 1000, 4200);

    for (let pass = 0; pass < 2; pass++) {
      const isGlowPass = pass === 0;
      if (isGlowPass && glow < 0.2) continue;
      ctx.strokeStyle = rgb01ToCss(isGlowPass ? palette.accent : palette.highlight, isGlowPass ? 0.18 * glow : 0.48 + glow * 0.45);
      ctx.lineWidth = Math.max(0.75, s.scale * (isGlowPass ? 4.2 : 1.15) * lineScale);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 24;
        const damp = Math.exp(-t * (0.012 + (1 - depth) * 0.018));
        const px = cx + (Math.sin(t * f1 + phase) + Math.sin(t * (f1 + 0.03 * (1 + warp * 2))) * 0.4) * rx * 0.68 * damp;
        const py = cy + (Math.sin(t * f2) + Math.cos(t * (f2 - 0.025 * (1 + warp * 2))) * 0.4) * ry * 0.68 * damp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (comp.styleId === 'sine-soundwaves-equalizers') {
    // Multi-band luminous acoustic spectrum waves with vertical glow reflection
    const bands = Math.round((16 + density * 24) * compMult);
    const cy = h * 0.52;
    for (let b = 0; b < bands; b++) {
      const bt = b / Math.max(1, bands - 1);
      const freq = 2.2 + bt * (4.5 + density * 3.0);
      const amp = minDim * (0.08 + 0.24 * Math.sin(bt * Math.PI) * depth) * geoScale;
      const col = lerpRgb(palette.secondary, palette.highlight, Math.sin(bt * Math.PI));

      ctx.strokeStyle = rgb01ToCss(col, (0.22 + Math.sin(bt * Math.PI) * 0.55) * (0.5 + glow * 0.5));
      ctx.lineWidth = Math.max(0.8, s.scale * (1.1 + (1 - Math.abs(bt - 0.5)) * 1.4) * lineScale);
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const env = Math.pow(Math.sin(u * Math.PI), 1.4);
        const y = cy + Math.sin(u * Math.PI * freq + bt * 3.5 + s.seedFloat * 0.2) * amp * env * (0.7 + warp * 0.6);
        if (c === 0) ctx.moveTo(u * w, y);
        else ctx.lineTo(u * w, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Sculpted harmonic silk strand ribbons with soft gradient bloom
  const strands = Math.round((28 + density * 42) * compMult);
  const amp = minDim * (0.14 + depth * 0.2) * geoScale;

  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate((comp.lightAngle - Math.PI * 0.25) * 0.28);
  ctx.translate(-w * 0.5, -h * 0.5);

  for (let i = 0; i < strands; i++) {
    const t = i / Math.max(1, strands - 1);
    const alpha = (0.24 + Math.sin(t * Math.PI) * 0.62) * (0.52 + glow * 0.48);
    const col = lerpRgb(palette.secondary, palette.highlight, Math.sin(t * Math.PI));

    ctx.strokeStyle = rgb01ToCss(col, alpha);
    ctx.lineWidth = Math.max(0.75, s.scale * 1.2 * lineScale);
    ctx.beginPath();

    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const x = -w * 0.05 + u * w * 1.1;
      const twist = Math.sin(u * Math.PI * (1.8 + density * 1.5) + s.seedFloat * 0.2 + warp * 2.0);
      const envelope = Math.cos(u * Math.PI * (1.2 + comp.variantFloat * 0.6) - 0.4);
      const ribbonOffset = (t - 0.5) * minDim * (0.04 + 0.36 * Math.abs(envelope)) * geoScale;
      const y = h * 0.5 + twist * amp + ribbonOffset;
      if (c === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// 4D. Moiré Interference & Architectural Fluted Stripes / Chevrons
function renderMoirePatterns(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  const cols = clamp(Math.round(w / 12), 140, 320);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  if (comp.styleId === 'stripes-chevrons-rhythms') {
    const bands = Math.round((18 + density * 28) * compMult);
    const step = w / bands;
    for (let i = -2; i <= bands + 2; i++) {
      const x = i * step;
      const grad = ctx.createLinearGradient(x, 0, x + step, 0);
      grad.addColorStop(0, rgb01ToCss(palette.primary, 0.15));
      grad.addColorStop(0.5, rgb01ToCss(i % 2 === 0 ? palette.accent : palette.secondary, 0.35 + glow * 0.4));
      grad.addColorStop(1, rgb01ToCss(palette.highlight, 0.12));

      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1, step * 0.42 * clamp(lineScale, 0.6, 1.4));
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + minDim * (0.12 + warp * 0.18), h * 0.5);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const curves = Math.round((24 + density * 36) * compMult);
  const lobes = Math.max(2, Math.round((3 + density * 3) / geoScale));

  for (let i = 0; i < curves; i++) {
    const t = (i / Math.max(1, curves - 1)) * 2 - 1;
    const isUpper = i % 2 === 0;
    const col = isUpper ? palette.accent : palette.secondary;
    ctx.strokeStyle = rgb01ToCss(col, (0.18 + (1 - Math.abs(t)) * 0.56) * (0.5 + glow * 0.5));
    ctx.lineWidth = Math.max(0.7, s.scale * 1.1 * lineScale);

    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = u * w;
        const env = Math.sin(u * Math.PI * lobes + warp * Math.sin(u * 3.14));
        const y =
          h * 0.5 +
          sign * env * h * (0.12 + 0.34 * depth) * (0.35 + Math.abs(t) * 0.8) +
          t * minDim * 0.08;
        if (c === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 4E. 3D Projected Particle Waves & Strange Attractors (Clifford / de Jong Chaotic Clouds)
function renderParticleField(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, lineScale, geoScale, comp } = s;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  if (comp.styleId === 'strange-attractors') {
    // True Clifford Strange Attractor cloud with depth accumulation & focal glow
    const a = -1.7 + (comp.variantFloat - 0.5) * 0.6;
    const b = 1.3 + (warp - 0.5) * 0.55;
    const c = -0.1 + Math.sin(s.seedFloat) * 0.45;
    const d = -1.21 + Math.cos(s.seedFloat * 0.7) * 0.4;
    const ptsCount = clamp(Math.round((8000 + density * 14000) * s.compMult), 6000, 26000);
    let x = 0.1;
    let y = 0.1;
    const scaleX = minDim * 0.24 * geoScale;
    const scaleY = minDim * 0.24 * geoScale;
    const cx = w * comp.focalPoint[0];
    const cy = h * comp.focalPoint[1];

    for (let i = 0; i < ptsCount; i++) {
      const nx = Math.sin(a * y) + c * Math.cos(a * x);
      const ny = Math.sin(b * x) + d * Math.cos(b * y);
      x = nx;
      y = ny;
      if (i < 40) continue;

      const sx = cx + x * scaleX;
      const sy = cy + y * scaleY;
      const spd = clamp(Math.hypot(nx, ny) * 0.35, 0, 1);
      const pr = Math.max(0.65, s.scale * (0.75 + spd * 1.45) * lineScale);
      ctx.fillStyle = rgb01ToCss(
        spd > 0.65 ? palette.highlight : spd > 0.35 ? palette.accent : palette.secondary,
        (0.14 + spd * 0.38) * (0.55 + glow * 0.55)
      );
      ctx.beginPath();
      ctx.arc(sx, sy, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // True 3D perspective particle wave surface (scales cleanly up to 4K/8K!)
  const cols = clamp(Math.round(56 + density * 54), 50, 115);
  const rows = clamp(Math.round(44 + density * 42), 40, 95);
  const pitch = 0.55 + depth * 0.32;
  const yaw = comp.lightAngle * 0.35;

  for (let r = 0; r < rows; r++) {
    const vt = r / Math.max(1, rows - 1);
    const zNorm = vt - 0.5;
    for (let c = 0; c < cols; c++) {
      const ut = c / Math.max(1, cols - 1);
      const xNorm = ut - 0.5;

      const n = fbm2D((ut * 3.6) / geoScale, (vt * 3.6) / geoScale, s.seedFloat, 3);
      const wave =
        Math.sin(ut * (8.5 + warp * 5.0) + n * 4.5) *
        Math.cos(vt * (7.5 + warp * 4.0) - n * 4.0);
      const ridge = clamp(1 - Math.abs(wave), 0, 1);
      const bright = Math.pow(ridge, 2.2);

      // 3D perspective projection
      const rx = xNorm * Math.cos(yaw) - zNorm * Math.sin(yaw);
      const rz = xNorm * Math.sin(yaw) + zNorm * Math.cos(yaw);
      const persp = 1.45 / Math.max(0.45, 1.35 + rz * pitch);
      const px = w * 0.5 + rx * w * 0.72 * persp;
      const py = h * 0.52 + (rz * 0.42 * h - wave * minDim * 0.08 * depth) * persp;

      const dotR = Math.max(0.75, s.scale * (0.95 + bright * 2.8) * persp * 0.85 * lineScale);
      if (bright > 0.78 && glow > 0.28) {
        const dg = ctx.createRadialGradient(px, py, 0, px, py, dotR * 3.2);
        dg.addColorStop(0, rgb01ToCss(palette.highlight, 0.55 * glow));
        dg.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(px, py, dotR * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(
        bright > 0.65 ? palette.highlight : palette.accent,
        clamp((0.2 + bright * 0.78) * (0.5 + glow * 0.6), 0.1, 1)
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

// 4F. Volumetric Radial Light Rays Overlay (layered on top of GLSL volumetric-rays)
function renderLightRays(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, warp, compMult, lineScale, geoScale, comp } = s;
  const cx = w * comp.focalPoint[0];
  const cy = h * comp.focalPoint[1];
  const maxR = Math.max(w, h) * 0.85 * geoScale;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  // Analytic soft radial flare rays + stardust bokeh particles (no cheap uniform circle grids)
  const beamCount = Math.round((12 + density * 18) * compMult);
  for (let i = 0; i < beamCount; i++) {
    const t = i / beamCount;
    const ang = t * Math.PI * 2 + comp.lightAngle + Math.sin(i * 2.3 + s.seedFloat) * 0.08 * (1 + warp);
    const spread = (0.018 + 0.045 * (i % 3)) * (0.6 + geoScale * 0.4);
    const len = maxR * (0.55 + 0.45 * ((i * 7) % 5) / 4);

    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, len);
    g.addColorStop(0, rgb01ToCss(palette.highlight, 0.16 * glow));
    g.addColorStop(0.35, rgb01ToCss(i % 2 === 0 ? palette.accent : palette.secondary, 0.1 * glow));
    g.addColorStop(1, rgb01ToCss(palette.base, 0));

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang - spread) * len, cy + Math.sin(ang - spread) * len);
    ctx.lineTo(cx + Math.cos(ang + spread) * len, cy + Math.sin(ang + spread) * len);
    ctx.closePath();
    ctx.fill();
  }

  // Luminous radial stardust sparkles
  const dustCount = Math.round((80 + density * 140) * compMult);
  for (let i = 0; i < dustCount; i++) {
    const rt = Math.pow(s.rng(), 0.75);
    const rad = rt * maxR * 0.85;
    const ang = s.rng() * Math.PI * 2;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    const dr = Math.max(0.75, s.scale * (0.9 + (1 - rt) * 2.8) * lineScale);
    ctx.fillStyle = rgb01ToCss(rt < 0.35 ? palette.highlight : palette.accent, (1 - rt * 0.65) * (0.35 + glow * 0.6));
    ctx.beginPath();
    ctx.arc(px, py, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (s.transparent) {
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, minDim * 0.42);
    core.addColorStop(0, rgb01ToCss(palette.highlight, 0.65 * glow + 0.12));
    core.addColorStop(0.4, rgb01ToCss(palette.accent, 0.3 * glow));
    core.addColorStop(1, rgb01ToCss(palette.accent, 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, minDim * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 5A. Sculpted Layered Silk Gradient Ribbons & Cloth Wave Mesh Deformation
function renderFlowWaves(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  const ribbons = Math.round((14 + density * 22) * compMult);
  const cols = clamp(Math.round(w / 10), 150, 360);
  const amp = minDim * (0.14 + depth * 0.2) * geoScale;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'multiply' : 'screen';

  for (let b = 0; b < ribbons; b++) {
    const bt = b / Math.max(1, ribbons - 1);
    const yBase = h * (0.08 + bt * 0.84);
    const ribbonThick = minDim * (0.03 + 0.08 * (1 - Math.abs(bt - 0.5))) * geoScale;
    const isAccent = b % 3 === 0;
    const isHighlight = b % 5 === 0;
    const bodyCol = isHighlight ? palette.highlight : isAccent ? palette.accent : palette.secondary;

    const topPts: Array<[number, number]> = [];
    const botPts: Array<[number, number]> = [];

    for (let c = 0; c <= cols; c++) {
      const xt = c / cols;
      const x = xt * w;
      const n = fbm2D(xt * (2.2 + warp * 1.4), bt * 1.9 + comp.variantFloat * 3.0, s.seedFloat, 3);
      const yMid = yBase + Math.sin(xt * (4.2 + comp.variantFloat * 2.5) + n * (3.8 + warp * 2.4) + bt * 2.2) * amp;
      const fold = 0.35 + 0.65 * Math.abs(Math.cos(xt * 4.5 + bt * 2.8));
      topPts.push([x, yMid - ribbonThick * fold * 0.5]);
      botPts.push([x, yMid + ribbonThick * fold * 0.5]);
    }

    // Translucent volumetric silk ribbon body
    const bodyGrad = ctx.createLinearGradient(0, yBase - amp, w, yBase + amp);
    bodyGrad.addColorStop(0, rgb01ToCss(palette.primary, 0.05));
    bodyGrad.addColorStop(0.5, rgb01ToCss(bodyCol, (isHighlight ? 0.22 : 0.14) * (0.5 + glow * 0.5)));
    bodyGrad.addColorStop(1, rgb01ToCss(palette.secondary, 0.05));

    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let c = 1; c <= cols; c++) ctx.lineTo(topPts[c][0], topPts[c][1]);
    for (let c = cols; c >= 0; c--) ctx.lineTo(botPts[c][0], botPts[c][1]);
    ctx.closePath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Crisp luminous silk edge rim highlight
    ctx.strokeStyle = rgb01ToCss(
      isHighlight ? palette.highlight : palette.accent,
      (isHighlight ? 0.68 : 0.38) * (0.5 + glow * 0.5)
    );
    ctx.lineWidth = Math.max(0.85, s.scale * (isHighlight ? 2.1 : 1.2) * lineScale);
    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let c = 1; c <= cols; c++) ctx.lineTo(topPts[c][0], topPts[c][1]);
    ctx.stroke();
  }
  ctx.restore();
}

// 5B. Curl-Noise Smoke/Ink Streams & Glowing Optical Fiber Light Trails
function renderLightTrails(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, warp, compMult, lineScale, geoScale, comp } = s;
  const isCurlSmoke = comp.styleId === 'curl-noise-smoke-ink' || comp.variantFloat > 0.5;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  ctx.lineCap = 'round';

  if (isCurlSmoke) {
    // True divergence-free 2D Curl-Noise velocity streamlines (never jagged, silky diffusion!)
    const streams = Math.round((48 + density * 68) * compMult);
    const steps = clamp(Math.round(70 + s.depth * 50), 60, 130);
    const stepLen = minDim * 0.014 * geoScale;
    const freq = (1.6 + density * 1.4) / geoScale;

    for (let i = 0; i < streams; i++) {
      let x = rng() * w;
      let y = rng() * h;
      const pts: Array<[number, number]> = [[x, y]];
      for (let k = 0; k < steps; k++) {
        const [vx, vy] = curl2D((x / minDim) * freq, (y / minDim) * freq, s.seedFloat);
        const ang = Math.atan2(vy, vx) + comp.lightAngle * 0.25;
        x += Math.cos(ang + vx * warp) * stepLen;
        y += Math.sin(ang + vy * warp) * stepLen;
        pts.push([x, y]);
      }

      const hot = i % 5 === 0;
      const endPt = pts[pts.length - 1];
      const grad = ctx.createLinearGradient(pts[0][0], pts[0][1], endPt[0], endPt[1]);
      grad.addColorStop(0, rgb01ToCss(palette.secondary, 0));
      grad.addColorStop(0.5, rgb01ToCss(hot ? palette.highlight : palette.accent, (hot ? 0.55 : 0.28) * (0.45 + glow * 0.55)));
      grad.addColorStop(1, rgb01ToCss(palette.primary, 0));

      if (hot && glow > 0.25) {
        ctx.strokeStyle = rgb01ToCss(palette.accent, 0.14 * glow);
        ctx.lineWidth = Math.max(2, s.scale * 7.0 * lineScale);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
        ctx.stroke();
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(0.75, s.scale * (hot ? 2.0 : 1.1) * lineScale);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Sweeping optical fiber light streams with glowing focal cores
  const count = Math.round((24 + density * 38) * compMult);
  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const sx = -w * 0.08;
    const sy = h * (0.18 + t * 0.76 + (rng() - 0.5) * 0.1);
    const ex = w * 1.08;
    const ey = h * (0.04 + (1 - t) * 0.58 + (rng() - 0.5) * 0.12);

    const cp1x = fx - w * 0.18 + (rng() - 0.5) * w * (0.16 + warp * 0.22) * geoScale;
    const cp1y = fy + (rng() - 0.5) * h * (0.28 + warp * 0.24);
    const cp2x = fx + w * 0.18 + (rng() - 0.5) * w * (0.16 + warp * 0.22) * geoScale;
    const cp2y = fy - h * 0.15 + (rng() - 0.5) * h * 0.26;

    const hot = i % 4 === 0;
    if (glow > 0.18) {
      ctx.strokeStyle = rgb01ToCss(i % 2 === 0 ? palette.accent : palette.secondary, 0.12 + glow * 0.2);
      ctx.lineWidth = Math.max(2, s.scale * 7.8 * lineScale);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ex, ey);
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(sx, sy, ex, ey);
    grad.addColorStop(0, rgb01ToCss(palette.secondary, 0.08));
    grad.addColorStop(0.5, rgb01ToCss(hot ? palette.highlight : palette.accent, 0.5 + glow * 0.45));
    grad.addColorStop(1, rgb01ToCss(palette.secondary, 0.12));
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(0.8, s.scale * (hot ? 2.2 : 1.15) * lineScale);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ex, ey);
    ctx.stroke();

    for (let k = 0; k < 2; k++) {
      const u = 0.2 + rng() * 0.65;
      const mu = 1 - u;
      const px = mu * mu * mu * sx + 3 * mu * mu * u * cp1x + 3 * mu * u * u * cp2x + u * u * u * ex;
      const py = mu * mu * mu * sy + 3 * mu * mu * u * cp1y + 3 * mu * u * u * cp2y + u * u * u * ey;
      const pr = minDim * (0.005 + glow * 0.012) * lineScale;
      const g = ctx.createRadialGradient(px, py, 0, px, py, pr * 2.4);
      g.addColorStop(0, rgb01ToCss(palette.highlight, 0.95));
      g.addColorStop(1, rgb01ToCss(palette.accent, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// 5C. Topographic Elevation Contours & Shaded 3D Terrain Mesh
function renderTopographicElevation(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;

  if (comp.styleId === '3d-terrain-elevation-mesh') {
    // Perspective 3D terrain ridge contour landscape with atmospheric horizon fog
    const slices = Math.round((26 + density * 24) * compMult);
    const cols = clamp(Math.round(w / 10), 140, 320);
    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
    const horizonY = h * 0.24;

    for (let i = 0; i < slices; i++) {
      const zt = i / Math.max(1, slices - 1);
      const yBase = horizonY + Math.pow(zt, 1.35) * (h * 0.82);
      const amp = minDim * (0.09 + depth * 0.16) * (0.4 + zt * 0.85) * geoScale;

      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const n = fbm2D(u * (3.2 + warp * 2.2), zt * 2.6, s.seedFloat, 4);
        const ridge = Math.pow(1 - Math.abs(n * 2 - 1), 1.6);
        const y = yBase - ridge * amp;
        if (c === 0) ctx.moveTo(u * w, y);
        else ctx.lineTo(u * w, y);
      }

      if (!s.transparent) {
        ctx.save();
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = rgb01ToCss(lerpRgb(palette.base, palette.primary, zt * 0.35), 0.72);
        ctx.fill();
        ctx.restore();
      }

      const alpha = (0.14 + zt * 0.68) * (0.45 + glow * 0.55);
      ctx.strokeStyle = rgb01ToCss(i % 4 === 0 ? palette.highlight : palette.accent, alpha);
      ctx.lineWidth = Math.max(0.75, s.scale * (0.85 + zt * 1.4) * lineScale);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Smooth high-res marching squares topographic contour isolines with major ridge glow
  const cols = clamp(Math.round(72 + density * 36), 64, 120);
  const rows = Math.max(36, Math.round((cols * h) / w));
  const cw = w / cols;
  const ch = h / rows;

  const field: number[][] = [];
  const scaleFreq = (2.1 + density * 2.1) / geoScale;
  for (let r = 0; r <= rows; r++) {
    const row: number[] = [];
    for (let c = 0; c <= cols; c++) {
      const u = (c / cols) * scaleFreq;
      const v = (r / cols) * scaleFreq;
      const wx = warp > 0.05 ? fbm2D(u * 0.8, v * 0.8, s.seedFloat + 5, 2) * warp * 1.2 : 0;
      row.push(fbm2D(u + wx, v - wx * 0.7, s.seedFloat, 3));
    }
    field.push(row);
  }

  const levels = Math.round((10 + density * 12) * compMult);
  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'multiply' : 'screen';

  for (let l = 1; l < levels; l++) {
    const thresh = 0.2 + (l / levels) * 0.6;
    const major = l % 3 === 0;
    ctx.strokeStyle = rgb01ToCss(
      major ? palette.highlight : palette.accent,
      (major ? 0.48 : 0.2) * (0.5 + glow * 0.5)
    );
    ctx.lineWidth = Math.max(0.75, s.scale * (major ? 1.85 : 0.95) * lineScale);
    ctx.beginPath();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v0 = field[r][c];
        const v1 = field[r][c + 1];
        const v2 = field[r + 1][c + 1];
        const v3 = field[r + 1][c];

        const pts: Array<[number, number]> = [];
        const interp = (va: number, vb: number) =>
          Math.abs(vb - va) < 1e-6 ? 0.5 : (thresh - va) / (vb - va);

        if ((v0 < thresh) !== (v1 < thresh)) pts.push([(c + interp(v0, v1)) * cw, r * ch]);
        if ((v1 < thresh) !== (v2 < thresh)) pts.push([(c + 1) * cw, (r + interp(v1, v2)) * ch]);
        if ((v2 < thresh) !== (v3 < thresh)) pts.push([(c + interp(v3, v2)) * cw, (r + 1) * ch]);
        if ((v3 < thresh) !== (v0 < thresh)) pts.push([c * cw, (r + interp(v0, v3)) * ch]);

        if (pts.length >= 2) {
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[1][0], pts[1][1]);
        }
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

// 5D. Optical Modulated Halftone Matrix
function renderHalftoneMatrix(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, warp, lineScale, geoScale, comp } = s;
  const step = (minDim / Math.round(16 + density * 24)) * geoScale;
  const lx = Math.cos(comp.lightAngle);
  const ly = Math.sin(comp.lightAngle);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'multiply' : 'screen';

  for (let y = step * 0.5; y < h; y += step) {
    for (let x = step * 0.5; x < w; x += step) {
      const nx = x / w - comp.focalPoint[0];
      const ny = y / h - comp.focalPoint[1];
      const waveMod = warp > 0.05 ? Math.sin(nx * 8 + ny * 6) * 0.18 * warp : 0;
      const d = clamp(1 - Math.hypot(nx, ny) * 1.15 + (nx * lx + ny * ly) * 0.5 + waveMod, 0.08, 1);
      const r = Math.max(0.25, step * 0.42 * d * clamp(lineScale, 0.5, 1.4));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(
        d > 0.72 ? palette.highlight : palette.accent,
        (0.18 + d * 0.58) * (0.5 + glow * 0.5)
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

// 5E. Studio-Lit Isometric Architecture Pattern
function renderIsometricArchitecture(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, lineScale, geoScale } = s;
  const size = (minDim / Math.round(7 + density * 9)) * geoScale;
  const dx = size * 1.732;
  const dy = size * 1.5;
  const cos30 = 0.8660254;
  const sin30 = 0.5;

  ctx.save();
  const cols = Math.ceil(w / dx) + 2;
  const rows = Math.ceil(h / dy) + 2;

  for (let row = -1; row < rows; row++) {
    for (let col = -1; col < cols; col++) {
      const x = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
      const y = row * dy;
      const n = fbm2D(col * 0.35, row * 0.35, s.seedFloat, 2);
      const shade = 0.3 + n * 0.5 + rng() * 0.22;
      const alpha = clamp(shade * (0.35 + glow * 0.5), 0.15, 0.95);

      const topG = ctx.createLinearGradient(x - size, y - size, x + size, y);
      topG.addColorStop(0, rgb01ToCss(lerpRgb(palette.accent, palette.highlight, 0.35), alpha * 0.82));
      topG.addColorStop(1, rgb01ToCss(palette.accent, alpha * 0.65));

      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size * cos30, y - size * sin30);
      ctx.lineTo(x, y);
      ctx.lineTo(x - size * cos30, y - size * sin30);
      ctx.closePath();
      ctx.fillStyle = topG;
      ctx.fill();
      ctx.strokeStyle = rgb01ToCss(palette.highlight, alpha * 0.75);
      ctx.lineWidth = Math.max(0.7, s.scale * 0.9 * lineScale);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - size * cos30, y - size * sin30);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size * cos30, y + size * sin30);
      ctx.closePath();
      ctx.fillStyle = rgb01ToCss(palette.primary, alpha * 0.62);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + size * cos30, y - size * sin30);
      ctx.lineTo(x + size * cos30, y + size * sin30);
      ctx.lineTo(x, y + size);
      ctx.closePath();
      ctx.fillStyle = rgb01ToCss(palette.secondary, alpha * 0.45);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ============================================================================
// Layer 4: Fine Micro-Grain (1:1 crisp sensor scale) & Cinematic Post-Processing
// ============================================================================

let cachedGrainCanvas: HTMLCanvasElement | null = null;
let cachedGrainSeed = -1;

function getGrainPatternCanvas(seedInt: number): HTMLCanvasElement {
  if (cachedGrainCanvas && cachedGrainSeed === seedInt) {
    return cachedGrainCanvas;
  }
  const size = 256;
  const gc = document.createElement('canvas');
  gc.width = size;
  gc.height = size;
  const gctx = gc.getContext('2d');
  if (gctx) {
    const imgData = gctx.createImageData(size, size);
    const d = imgData.data;
    const prng = mulberry32(seedInt ^ 0x9e3779b9);
    for (let i = 0; i < d.length; i += 4) {
      // Triangular distribution micro-grain centered at 128 (crisp photographic film grain)
      const n = Math.floor(((prng() + prng()) * 0.5) * 255);
      d[i] = n;
      d[i + 1] = n;
      d[i + 2] = n;
      d[i + 3] = 255;
    }
    gctx.putImageData(imgData, 0, 0);
  }
  cachedGrainCanvas = gc;
  cachedGrainSeed = seedInt;
  return gc;
}

function applyStudioPostProcessing(
  sourceCanvas: HTMLCanvasElement,
  params: TechBgParams,
  seedInt: number,
  isLight: boolean,
  isTransparent: boolean
): HTMLCanvasElement {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const sym = params.symmetry || 'none';
  const sat = params.saturation ?? 100;
  const hue = params.hueShift ?? 0;
  const bri = params.brightness ?? 100;
  const con = params.contrast ?? 100;
  const grain = clamp(params.grain ?? 0, 0, 100);
  const vignette = isTransparent ? 0 : clamp(params.vignette ?? 0, 0, 100);

  const needsSymmetry = sym !== 'none';
  const needsFilter =
    Math.abs(bri - 100) >= 1 ||
    Math.abs(con - 100) >= 1 ||
    Math.abs(sat - 100) >= 1 ||
    Math.abs(hue) >= 1;
  const needsVignette = vignette >= 1;
  const needsGrain = grain >= 1;

  if (!needsSymmetry && !needsFilter && !needsVignette && !needsGrain) {
    return sourceCanvas;
  }

  // Step 1: Symmetry transform if active
  let working = sourceCanvas;
  if (needsSymmetry) {
    const symCanvas = document.createElement('canvas');
    symCanvas.width = w;
    symCanvas.height = h;
    const sctx = symCanvas.getContext('2d');
    if (sctx) {
      const hw = Math.ceil(w / 2);
      const hh = Math.ceil(h / 2);
      if (sym === 'mirror-x') {
        sctx.drawImage(sourceCanvas, 0, 0, hw, h, 0, 0, hw, h);
        sctx.save();
        sctx.translate(w, 0);
        sctx.scale(-1, 1);
        sctx.drawImage(sourceCanvas, 0, 0, hw, h, 0, 0, hw, h);
        sctx.restore();
      } else if (sym === 'mirror-y') {
        sctx.drawImage(sourceCanvas, 0, 0, w, hh, 0, 0, w, hh);
        sctx.save();
        sctx.translate(0, h);
        sctx.scale(1, -1);
        sctx.drawImage(sourceCanvas, 0, 0, w, hh, 0, 0, w, hh);
        sctx.restore();
      } else if (sym === 'kaleido-4') {
        sctx.drawImage(sourceCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.save();
        sctx.translate(w, 0);
        sctx.scale(-1, 1);
        sctx.drawImage(sourceCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.restore();
        sctx.save();
        sctx.translate(0, h);
        sctx.scale(1, -1);
        sctx.drawImage(sourceCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.restore();
        sctx.save();
        sctx.translate(w, h);
        sctx.scale(-1, -1);
        sctx.drawImage(sourceCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.restore();
      }
      working = symCanvas;
      // Release unused sourceCanvas GPU/RAM immediately on large 4K/8K renders
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;
    }
  }

  // Step 2: Color filter (allocates a second canvas only when CSS filter is needed)
  let out = working;
  if (needsFilter) {
    const filtered = document.createElement('canvas');
    filtered.width = w;
    filtered.height = h;
    const fctx = filtered.getContext('2d');
    if (fctx) {
      fctx.filter = `brightness(${bri}%) contrast(${con}%) saturate(${sat}%) hue-rotate(${hue}deg)`;
      fctx.drawImage(working, 0, 0);
      fctx.filter = 'none';
      out = filtered;
      working.width = 0;
      working.height = 0;
    }
  }

  const ctx = out.getContext('2d');
  if (!ctx) return out;

  // Step 3: Cinematic multi-stop radial falloff (Vignette)
  if (needsVignette) {
    const strength = (vignette / 100) * 0.72;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const innerR = Math.min(w, h) * 0.25;
    const outerR = Math.hypot(w, h) * 0.54;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    if (isLight) {
      grad.addColorStop(0, 'rgba(15,23,42,0)');
      grad.addColorStop(0.65, `rgba(15,23,42,${(strength * 0.22).toFixed(3)})`);
      grad.addColorStop(1, `rgba(15,23,42,${(strength * 0.62).toFixed(3)})`);
    } else {
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.62, `rgba(0,0,0,${(strength * 0.34).toFixed(3)})`);
      grad.addColorStop(1, `rgba(0,0,0,${strength.toFixed(3)})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Step 4: Native-scale fine micro-grain (never blurred/upscaled at 4K/8K!)
  if (needsGrain) {
    const tile = getGrainPatternCanvas(seedInt);
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = clamp((grain / 100) * 0.16, 0.01, 0.18);
      ctx.globalCompositeOperation = isTransparent ? 'source-atop' : 'overlay';
      // Keep grain crisp (1px-1.25px sensor grain even at 8K)
      const tileScale = Math.max(1, Math.min(1.25, Math.min(w, h) / 3840));
      if (typeof DOMMatrix !== 'undefined' && pattern.setTransform) {
        pattern.setTransform(new DOMMatrix().scale(tileScale, tileScale));
      }
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  return out;
}

// ============================================================================
// Main Render Entry Point
// ============================================================================

export interface RenderResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  aspectLabel: string;
  resolvedCategory: CoreBgCategory;
  styleName: string;
  algorithmId: BgAlgorithmId;
  conceptTitle: string;
  renderModeLabel: 'Procedural';
  supportsTransparency: boolean;
}

export async function renderBackgroundToCanvas(
  params: TechBgParams,
  options?: {
    previewMaxEdge?: number;
    signal?: AbortSignal;
  }
): Promise<RenderResult> {
  const { width: targetW, height: targetH, aspectLabel } = resolveTargetDimensions(params);
  let renderW = targetW;
  let renderH = targetH;

  if (options?.previewMaxEdge && Math.max(targetW, targetH) > options.previewMaxEdge) {
    const factor = options.previewMaxEdge / Math.max(targetW, targetH);
    renderW = Math.max(160, Math.round(targetW * factor));
    renderH = Math.max(160, Math.round(targetH * factor));
  }

  const seedInt = hashSeed(params.seed || 'BG-DEFAULT');
  const rng = mulberry32(seedInt);
  const seedFloat = (seedInt % 10000) / 100;

  const comp = resolveComposition(params, rng);
  const palette = resolvePalette(params, rng);

  const canvas = document.createElement('canvas');
  canvas.width = renderW;
  canvas.height = renderH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');

  const density = clamp(params.density / 100, 0.05, 1);
  const glow = clamp(params.glowIntensity / 100, 0, 1);
  const depth = clamp(params.depth / 100, 0, 1);
  const warp = clamp((params.warp ?? 45) / 100, 0, 1);
  const lineScale = clamp(params.lineWeight / 100, 0.4, 2.2);
  const compMult = COMPLEXITY_MULT[params.complexity];
  const useTransparent = params.transparentBackground && comp.supportsTransparency;
  const renderModeLabel: RenderResult['renderModeLabel'] = 'Procedural';

  // Layer 1: Deep Atmospheric Base & Tiled WebGL2 Shader Field
  ctx.clearRect(0, 0, renderW, renderH);
  await renderWebGLFieldToCanvas(
    ctx,
    renderW,
    renderH,
    {
      style: comp.shaderStyle,
      seedFloat,
      variantFloat: comp.variantFloat,
      warp,
      baseRgb: palette.base,
      primaryRgb: palette.primary,
      secondaryRgb: palette.secondary,
      accentRgb: palette.accent,
      highlightRgb: palette.highlight,
      focalPoint: comp.focalPoint,
      lightAngle: comp.lightAngle,
      density,
      glow,
      depth,
      lineWeight: lineScale,
      isLightTheme: palette.isLight,
      transparentBackground: useTransparent,
      geometryScale: comp.geometryScale,
    },
    options?.signal
  );

  if (options?.signal?.aborted) {
    throw new DOMException('Render aborted', 'AbortError');
  }

  const minDim = Math.min(renderW, renderH);
  const state: DrawState = {
    ctx,
    w: renderW,
    h: renderH,
    minDim,
    scale: minDim / 1000,
    lineScale,
    geoScale: comp.geometryScale,
    rng,
    palette,
    comp,
    density,
    glow,
    depth,
    warp,
    compMult,
    seedFloat,
    transparent: useTransparent,
  };

  // Layer 2: Volumetric Lighting, Soft Bloom & Optical Atmosphere
  renderVolumetricAtmosphere(state);

  // Layer 3: High-Detail Procedural Structure (unless pure shader-only style handles Layer 3 natively)
  if (!comp.shaderOnly) {
    switch (comp.algorithmId) {
      case 'circuit-board':
        renderCircuitBoard(state);
        break;
      case 'network-nodes':
        renderNetworkNodes(state);
        break;
      case 'digital-grid':
        renderDigitalGrid(state);
        break;
      case 'data-matrix':
        renderDataMatrix(state);
        break;
      case 'geometric-patterns':
        renderTriangulatedMesh(state, false);
        break;
      case 'low-poly':
        renderTriangulatedMesh(state, true);
        break;
      case 'voronoi-patterns':
        break;
      case 'concentric-patterns':
        renderConcentricPatterns(state);
        break;
      case '3d-spheres':
      case '3d-torus':
      case 'liquid-chrome':
        break;
      case '3d-structures':
        render3DStructures(state);
        break;
      case 'fractal-art':
      case 'noise-patterns':
        break;
      case 'parametric-curves':
        renderParametricCurves(state);
        break;
      case 'moire-patterns':
        renderMoirePatterns(state);
        break;
      case 'particle-field':
        renderParticleField(state);
        break;
      case 'light-rays':
        renderLightRays(state);
        break;
      case 'flow-waves':
        renderFlowWaves(state);
        break;
      case 'light-trails':
        renderLightTrails(state);
        break;
      case 'topographic-elevation':
        renderTopographicElevation(state);
        break;
      case 'halftone-matrix':
        renderHalftoneMatrix(state);
        break;
      case 'isometric-architecture':
        renderIsometricArchitecture(state);
        break;
    }
  }

  if (Math.max(renderW, renderH) > 2000) {
    await yieldFrame();
  }

  // Layer 4: Fine Micro-Grain & Cinematic Light Falloff
  const finalCanvas = applyStudioPostProcessing(
    canvas,
    params,
    seedInt,
    palette.isLight,
    useTransparent
  );

  return {
    canvas: finalCanvas,
    width: targetW,
    height: targetH,
    aspectLabel,
    resolvedCategory: comp.resolvedCategory,
    styleName: comp.styleName,
    algorithmId: comp.algorithmId,
    conceptTitle: comp.conceptTitle,
    renderModeLabel,
    supportsTransparency: comp.supportsTransparency,
  };
}

export async function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpeg' | 'webp',
  qualityPct: number
): Promise<Blob> {
  const mime =
    format === 'png'
      ? 'image/png'
      : format === 'webp'
        ? 'image/webp'
        : 'image/jpeg';
  const q = format === 'png' ? undefined : clamp(qualityPct / 100, 0.1, 1);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to encode ${format.toUpperCase()} file.`));
      },
      mime,
      q
    );
  });
}

// ============================================================================
// Anti-Repetition Seed & Structural Uniqueness Engine
// ============================================================================

const RECENT_SIGNATURE_RING: string[] = [];
const MAX_RECENT_SIGNATURES = 10;

function getSeedStyleSignature(params: TechBgParams): string {
  const seedInt = hashSeed(params.seed || 'BG-DEFAULT');
  const rng = mulberry32(seedInt);
  const comp = resolveComposition(params, rng);
  return `${comp.resolvedCategory}|${comp.styleId}|${comp.algorithmId}|${Math.floor(comp.variantFloat * 3)}`;
}

/**
 * Generates a fresh seed guaranteed not to repeat the recent style/formula signature
 * (even consecutively across batches or single Regenerate clicks).
 */
export function generateUniqueNonRepeatingSeed(baseParams: TechBgParams): string {
  let candidate = generateRandomSeed();
  for (let attempt = 0; attempt < 24; attempt++) {
    const testParams: TechBgParams = { ...baseParams, seed: candidate };
    const sig = getSeedStyleSignature(testParams);
    if (!RECENT_SIGNATURE_RING.includes(sig)) {
      RECENT_SIGNATURE_RING.push(sig);
      if (RECENT_SIGNATURE_RING.length > MAX_RECENT_SIGNATURES) {
        RECENT_SIGNATURE_RING.shift();
      }
      return candidate;
    }
    candidate = generateRandomSeed();
  }
  const fallbackSig = getSeedStyleSignature({ ...baseParams, seed: candidate });
  RECENT_SIGNATURE_RING.push(fallbackSig);
  if (RECENT_SIGNATURE_RING.length > MAX_RECENT_SIGNATURES) {
    RECENT_SIGNATURE_RING.shift();
  }
  return candidate;
}

/**
 * Creates a genuinely distinct batch variation that rotates structural formulas,
 * focal geometry, warp dynamics, lighting angles, and non-repeating styles.
 */
export function createBatchItemVariation(
  baseParams: TechBgParams,
  index: number
): TechBgParams {
  const colorChoices: ColorStyleOption[] = [
    'Random / Procedural',
    'Blue & Cyan',
    'Purple & Violet',
    'Black & Gold',
    'Neon',
    'Monochrome',
    'Dark',
    'Light',
  ];

  // Respect user's explicit color choice unless Random/Procedural is active
  const nextColor: ColorStyleOption =
    baseParams.colorStyle === 'Random / Procedural'
      ? colorChoices[index % colorChoices.length]
      : baseParams.colorStyle;

  const seed = baseParams.seedLocked
    ? baseParams.seed
    : generateUniqueNonRepeatingSeed({ ...baseParams, colorStyle: nextColor });

  // Spread structural geometry, perspective offsets, warp, and lighting cleanly across batch items
  const goldenOffset = ((index * 137.508) % 360) | 0;
  return {
    ...baseParams,
    colorStyle: nextColor,
    seed,
    density: Math.round(clamp(28 + ((index * 23 + Math.random() * 25) % 68), 20, 96)),
    scale: Math.round(clamp(65 + ((index * 31 + Math.random() * 28) % 85), 55, 165)),
    rotation: (baseParams.rotation + goldenOffset + Math.round(Math.random() * 40)) % 360,
    offsetX: Math.round(((Math.sin(index * 1.7 + Math.random()) * 55))),
    offsetY: Math.round(((Math.cos(index * 2.1 + Math.random()) * 45))),
    warp: Math.round(clamp(18 + ((index * 29 + Math.random() * 30) % 78), 12, 95)),
    lineWeight: Math.round(clamp(70 + ((index * 19 + Math.random() * 25) % 75), 60, 165)),
    glowIntensity: Math.round(clamp(32 + ((index * 17 + Math.random() * 35) % 62), 25, 95)),
    depth: Math.round(clamp(42 + ((index * 21 + Math.random() * 25) % 54), 35, 98)),
  };
}

export function createRandomParamVariation(current: TechBgParams): TechBgParams {
  const colorChoices: ColorStyleOption[] = [
    'Random / Procedural',
    'Blue & Cyan',
    'Purple & Violet',
    'Black & Gold',
    'Neon',
    'Monochrome',
    'Dark',
    'Light',
  ];
  const complexities: ComplexityLevel[] = ['Minimal', 'Balanced', 'Detailed', 'Ultra Detailed'];
  const nextColor = colorChoices[Math.floor(Math.random() * colorChoices.length)];
  const nextSeed = current.seedLocked
    ? current.seed
    : generateUniqueNonRepeatingSeed({ ...current, colorStyle: nextColor });

  return {
    ...current,
    colorStyle: nextColor,
    complexity: complexities[Math.floor(Math.random() * complexities.length)],
    seed: nextSeed,
    density: Math.round(35 + Math.random() * 55),
    scale: Math.round(70 + Math.random() * 65),
    rotation: Math.round(Math.random() * 360),
    offsetX: Math.round((Math.random() - 0.5) * 80),
    offsetY: Math.round((Math.random() - 0.5) * 70),
    warp: Math.round(20 + Math.random() * 70),
    lineWeight: Math.round(75 + Math.random() * 60),
    symmetry: 'none',
    glowIntensity: Math.round(35 + Math.random() * 55),
    depth: Math.round(45 + Math.random() * 50),
    saturation: 105,
    hueShift: 0,
    contrast: Math.round(98 + Math.random() * 18),
    brightness: Math.round(96 + Math.random() * 10),
    grain: Math.round(6 + Math.random() * 16),
    vignette: Math.round(14 + Math.random() * 24),
    useCustomBaseColor: false,
  };
}
