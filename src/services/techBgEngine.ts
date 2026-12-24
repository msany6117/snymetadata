import {
  ALL_ALGORITHMS,
  BG_TAXONOMY,
  BgAlgorithmId,
  BgShaderStyle,
  ClearZoneConfig,
  ColorStyleOption,
  ComplexityLevel,
  CompositionMode,
  CORE_BG_CATEGORIES,
  CoreBgCategory,
  CustomOverlayElement,
  EraseMaskRegion,
  TechBgParams,
  findStyleById,
  resolveTargetDimensions,
} from './techBgTypes';
import { renderWebGLFieldToCanvas } from './techBgShaders';
import {
  BADGE_SHAPES,
  BadgeShapeId,
  resolveBadgeShapeByIdOrIndex,
  traceBadgeShapePath,
} from './techBgBadgeShapes';
import {
  isSignatureGlobeStyle,
  renderSignatureGlobeScene,
} from './techBgGlobePack';
import {
  isSignatureTechStyle,
  renderSignatureTechScene,
} from './techBgTechPack';
import {
  isSignatureLightStyle,
  renderSignatureLightScene,
} from './techBgLightPack';
import {
  SIGNATURE_PATTERN_METAS,
  SIGNATURE_PATTERN_META_MAP,
  isSignaturePatternStyle,
  renderSignaturePatternScene,
} from './techBgPatternPack';
import {
  SIGNATURE_MOSAIC_METAS,
  SIGNATURE_MOSAIC_META_MAP,
  isSignatureMosaicStyle,
  renderSignatureMosaicScene,
} from './techBgMosaicPack';
import {
  SIGNATURE_BAUHAUS_METAS,
  SIGNATURE_BAUHAUS_META_MAP,
  isSignatureBauhausStyle,
  renderSignatureBauhausScene,
} from './techBgBauhausPack';
import {
  SIGNATURE_CYBER_METAS,
  SIGNATURE_CYBER_META_MAP,
  isSignatureCyberStyle,
  renderSignatureCyberScene,
} from './techBgCyberMeshPack';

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

function secureRandomUnit(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  }
  return Math.random();
}

export function generateRandomSeed(): string {
  const digits = Math.floor(100000 + secureRandomUnit() * 899999);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const c1 = chars[Math.floor(secureRandomUnit() * chars.length)];
  const c2 = chars[Math.floor(secureRandomUnit() * chars.length)];
  const c3 = chars[Math.floor(secureRandomUnit() * chars.length)];
  return `BG-${digits}-${c1}${c2}${c3}`;
}

export function generateGenerationId(): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `BGS-${ts}-${rnd}`;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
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

/**
 * Perceptually uniform OKLCH -> sRGB [0..1] conversion (Björn Ottosson OKLab)
 * with smooth chroma soft-clipping so wide-gamut procedural colors never blow out hues.
 */
function linearToSrgb(c: number): number {
  const cl = clamp(c, 0, 1);
  return cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
}

function oklchToRgb01(L: number, C: number, hDeg: number): [number, number, number] {
  const hRad = ((((hDeg % 360) + 360) % 360) * Math.PI) / 180;
  let chroma = Math.max(0, C);

  // Soft-reduce chroma if a coordinate falls outside linear sRGB gamut
  for (let step = 0; step < 5; step++) {
    const a = chroma * Math.cos(hRad);
    const b = chroma * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    if (rLin >= -0.002 && gLin >= -0.002 && bLin >= -0.002 && rLin <= 1.002 && gLin <= 1.002 && bLin <= 1.002) {
      return [linearToSrgb(rLin), linearToSrgb(gLin), linearToSrgb(bLin)];
    }
    chroma *= 0.82;
  }

  const a = chroma * Math.cos(hRad);
  const b = chroma * Math.sin(hRad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    linearToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ];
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
// Custom Concept / Style Prompt Semantic Interpreter
// ============================================================================

interface PromptIntent {
  hasPrompt: boolean;
  promptHash: number;
  polarity: 'dark' | 'light' | null;
  hueDeg: number | null;
  secondaryHueDeg: number | null;
  goldLuxury: boolean;
  warmStone: boolean;
  architecturalLight: boolean;
  monochrome: boolean;
  chromaScale: number;
  preferredShaders: BgShaderStyle[];
  preferredAlgos: BgAlgorithmId[];
  preferredComposition: Exclude<CompositionMode, 'auto'> | null;
  glowBias: number;          // -0.25 .. +0.25
  densityBias: number;       // -0.25 .. +0.25
  warpBias: number;          // -0.25 .. +0.25
  surfaceDetailBias: number; // -0.25 .. +0.25
}

export function parseCustomConceptPrompt(rawPrompt?: string): PromptIntent {
  const text = (rawPrompt || '').trim().toLowerCase();
  if (!text) {
    return {
      hasPrompt: false,
      promptHash: 0,
      polarity: null,
      hueDeg: null,
      secondaryHueDeg: null,
      goldLuxury: false,
      warmStone: false,
      architecturalLight: false,
      monochrome: false,
      chromaScale: 1,
      preferredShaders: [],
      preferredAlgos: [],
      preferredComposition: null,
      glowBias: 0,
      densityBias: 0,
      warpBias: 0,
      surfaceDetailBias: 0,
    };
  }

  const has = (...words: string[]) => words.some((w) => text.includes(w));

  let polarity: 'dark' | 'light' | null = null;
  if (has('dark', 'obsidian', 'noir', 'midnight', 'night', 'black', 'luxury', 'cyber', 'neon', 'deep', 'gunmetal')) {
    polarity = 'dark';
  }
  if (has('light', 'white', 'bright', 'airy', 'clean', 'pastel', 'soft', 'minimalist', 'daylight', 'cream', 'ivory', 'beige', 'sand', 'travertine', 'alabaster', 'linen', 'plaster')) {
    // Only prefer light when dark wasn't explicitly paired (e.g. "clean dark luxury" stays dark)
    if (!has('dark', 'obsidian', 'noir', 'midnight', 'black', 'night', 'gunmetal')) {
      polarity = 'light';
    }
  }

  const warmStone = has('beige', 'sand', 'travertine', 'limestone', 'cream', 'ivory', 'linen', 'taupe', 'oat', 'alabaster', 'plaster', 'warm');

  const matchedHues: number[] = [];
  if (has('teal', 'aqua', 'turquoise', 'mint')) matchedHues.push(192);
  if (has('cyan', 'ice', 'frost')) matchedHues.push(210);
  if (has('blue', 'cobalt', 'sapphire', 'navy', 'ocean', 'sky', 'fintech')) matchedHues.push(244);
  if (has('indigo', 'violet', 'purple', 'lavender', 'plum')) matchedHues.push(292);
  if (has('magenta', 'pink', 'rose', 'fuchsia', 'blush')) matchedHues.push(342);
  if (has('coral', 'peach', 'sunset', 'crimson', 'red', 'ruby')) matchedHues.push(24);
  if (has('orange', 'amber', 'terracotta', 'copper', 'bronze')) matchedHues.push(52);
  if (has('gold', 'champagne', 'brass', 'yellow')) matchedHues.push(84);
  if (has('emerald', 'green', 'sage', 'forest', 'aurora', 'jade')) matchedHues.push(152);
  if (warmStone && matchedHues.length === 0) matchedHues.push(76);

  const goldLuxury = has('gold', 'champagne', 'luxury', 'brass');
  const architecturalLight = has('architectural', 'architecture', 'monolith', 'brutalist', 'shadow', 'sunlight', 'skylight', 'window', 'arch', 'louver', 'plinth', 'editorial', 'gallery', 'travertine', 'plaster');
  const monochrome = has('monochrome', 'grayscale', 'silver', 'chrome', 'slate', 'concrete', 'titanium', 'steel', 'aluminum', 'aluminium', 'gunmetal') && matchedHues.length === 0;

  let chromaScale = 1.0;
  if (warmStone) chromaScale = 0.42;
  else if (has('pastel', 'muted', 'calm', 'corporate', 'subtle', 'matte', 'titanium', 'concrete')) chromaScale = 0.68;
  else if (has('neon', 'vibrant', 'vivid', 'electric', 'iridescent', 'prism', 'dichroic')) chromaScale = 1.28;

  const preferredShaders: BgShaderStyle[] = [];
  const preferredAlgos: BgAlgorithmId[] = [];

  if (has('podium', 'pedestal', 'stage', 'plinth', 'cylinder', 'product display', 'mockup')) {
    if (has('tech', 'cyber', 'hologram', 'neon', 'digital')) {
      preferredShaders.push('studio-minimal');
      preferredAlgos.push('digital-grid');
    } else {
      preferredShaders.push('studio-podium');
      preferredAlgos.push('3d-structures');
    }
  }
  if (has('globe', 'world', 'earth', 'planet', 'global')) {
    preferredShaders.push('mesh-atmospheric');
    preferredAlgos.push('network-nodes');
  }
  if (has('code', 'source', 'script', 'programming', 'developer', 'terminal')) {
    preferredShaders.push('volumetric-depth-fog');
    preferredAlgos.push('digital-grid');
  }
  if (has('hud', 'holographic ring', 'telemetry', 'ellipse ring', 'radar ring')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('digital-grid');
  }
  if (has('groovy', 'retro swirl', 'liquid swirl', 'woodgrain', 'funky', 'organic blob')) {
    preferredShaders.push('noise-ridge');
    preferredAlgos.push('noise-patterns');
  }
  if (has('hexagon', 'hex', 'circuit', 'pcb', 'microchip')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('circuit-board');
  }
  if (has('paper cut', 'paper-cut', 'papercut', 'paper wave', 'relief', 'layer wave')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('paper-cut-waves');
  }
  if (has('art deco', 'scallop', 'rosette', 'seamless', 'crystal line', 'gold line', 'copper line')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('seamless-patterns');
  }
  if (has('leaf', 'leaves', 'botanical', 'floral', 'grass', 'nature border')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('concentric-patterns');
  }
  if (has('landscape', 'lake', 'pine', 'mountain lake', 'scenery', 'reflection')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('flat-landscape');
  }
  if (has('light leak', 'film burn', 'lens flare', 'sunburst', 'string light', 'fairy light', 'bokeh', 'anamorphic')) {
    preferredShaders.push('optical-flares-lights');
    preferredAlgos.push('light-rays');
  }
  if (has('linen', 'cotton', 'concrete', 'plaster', 'scratch', 'scratches', 'film dust', 'distress', 'paper texture')) {
    preferredShaders.push('surface-textures');
    preferredAlgos.push('noise-patterns');
  }
  if (has('ribbed', 'light bar', 'stripe', 'stripes', 'chevron', 'fluted light', 'heatwave')) {
    preferredShaders.push('frosted-refraction');
    preferredAlgos.push('moire-patterns');
  }
  if (has('brushed', 'anodized', 'foil', 'titanium', 'aluminum', 'aluminium', 'steel', 'gunmetal', 'brass', 'satin metal', 'lathe')) {
    preferredShaders.push('brushed-anodized');
    preferredAlgos.push('liquid-chrome');
  }
  if (has('dichroic', 'crystal glass', 'optical lens', 'prism glass', 'refraction', 'refractive', 'caustic glass', 'iridescent glass')) {
    preferredShaders.push('iridescent-glass', 'frosted-refraction');
    preferredAlgos.push('flow-waves');
  }
  if (architecturalLight) {
    preferredShaders.push('architectural-editorial');
    if (has('monolith', 'brutalist', 'concrete')) {
      preferredShaders.push('turing-monolith');
    }
    preferredAlgos.push('3d-structures');
  }
  if (has('glass', 'glassmorphism', 'frosted', 'fluted', 'translucent', 'fintech')) {
    preferredShaders.push('frosted-refraction', 'iridescent-glass');
    preferredAlgos.push('flow-waves');
  }
  if (has('chrome', 'liquid metal', 'mercury', 'liquid-chrome', 'metallic') && !has('brushed', 'anodized', 'foil')) {
    preferredShaders.push('raymarch-chrome', 'brushed-anodized');
    preferredAlgos.push('liquid-chrome');
  }
  if (has('sphere', 'orb', '3d', 'torus', 'ring', 'ceramic')) {
    preferredShaders.push('raymarch-spheres', 'raymarch-torus');
    preferredAlgos.push('3d-spheres', '3d-torus');
  }
  if (has('silk', 'liquid silk', 'satin', 'velvet', 'drape', 'cloth', 'fabric', 'curtain')) {
    preferredShaders.push('curl-aurora');
    preferredAlgos.push('flow-waves');
  }
  if (has('grain gradient', 'grain mesh', 'gradient', 'mesh', 'wave', 'ribbon', 'aurora', 'fluid', 'flow')) {
    preferredShaders.push(has('grain gradient', 'grain mesh') ? 'mesh-atmospheric' : 'curl-aurora', 'mesh-atmospheric');
    preferredAlgos.push('flow-waves');
  }
  if (has('caustic', 'water', 'prism', 'crystal', 'voronoi', 'iridescent')) {
    preferredShaders.push('iridescent-glass', 'caustics-prism', 'voronoi-caustic');
    preferredAlgos.push('voronoi-patterns');
  }
  if (has('depth fog', 'fog', 'mist', 'haze', 'shaft', 'god ray', 'cathedral', 'stage light', 'dusk', 'atmospheric depth')) {
    preferredShaders.push('volumetric-depth-fog', 'volumetric-rays');
    preferredAlgos.push('light-rays');
  } else if (has('ray', 'beam', 'sunbeam', 'burst', 'volumetric')) {
    preferredShaders.push('volumetric-rays', 'volumetric-depth-fog');
    preferredAlgos.push('light-rays');
  }
  if (has('particle', 'star', 'dust', 'attractor', 'galaxy', 'nebula', 'cosmos', 'spike')) {
    preferredShaders.push('mesh-atmospheric', 'volumetric-depth-fog');
    preferredAlgos.push('particle-field');
  }
  if (has('network', 'neural', 'ai', 'node', 'data', 'constellation', 'tech')) {
    preferredShaders.push('mesh-atmospheric', 'curl-aurora');
    preferredAlgos.push('network-nodes');
  }
  if (has('cyber', 'grid', 'horizon', 'matrix', 'futuristic', 'hud', 'infographic', 'blueprint', 'circuit')) {
    if (!has('glass', 'fintech')) {
      preferredShaders.push('volumetric-rays', 'studio-minimal');
      preferredAlgos.push('digital-grid', 'circuit-board');
    }
  }
  if (has('topo', 'terrain', 'contour', 'elevation', 'mountain', 'alpine', 'dune', 'desert', 'canyon', 'ridge', 'strata', 'terrace')) {
    preferredShaders.push('terrain-ridge');
    preferredAlgos.push('topographic-elevation');
  }
  if (has('marble', 'smoke', 'ink', 'plasma', 'fractal')) {
    preferredShaders.push('noise-ridge');
    preferredAlgos.push('noise-patterns');
  }
  if (has('islamic', 'girih', 'zellige', 'moroccan', 'arabesque', 'ramadan', 'eid')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('sacred-islamic');
  }
  if (has('seigaiha', 'asanoha', 'japanese')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('sacred-islamic');
  }
  if (has('nebula', 'cosmos', 'space', 'eclipse', 'planet', 'astrolabe', 'starfield', 'constellation', 'astronomy')) {
    preferredShaders.push('volumetric-depth-fog', 'mesh-atmospheric');
    preferredAlgos.push('particle-field');
  }
  if (has('memphis', 'confetti', 'pop art', 'zigzag')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('geometric-patterns');
  }
  if (has('terrazzo', 'mineral speckle', 'stone fleck')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('terrazzo-stone');
  }
  if (has('bento', 'ui card', 'glass card', 'glass panel')) {
    preferredShaders.push('iridescent-glass', 'frosted-refraction');
    preferredAlgos.push('flow-waves');
  }
  if (has('origami', 'folded paper', 'embossed', 'archway cutout')) {
    preferredShaders.push('studio-minimal');
    preferredAlgos.push('origami-relief');
  }
  if (has('quantum', 'qubit', 'ferrofluid', 'magnetic', 'dipole')) {
    preferredShaders.push('mesh-atmospheric');
    preferredAlgos.push('network-nodes');
  }
  if (has('outrun', 'synthwave', 'vaporwave', 'cyberpunk', '80s')) {
    preferredShaders.push('volumetric-depth-fog', 'curl-aurora');
    preferredAlgos.push('digital-grid');
  }
  if (has('bauhaus', 'hatch', 'geometric', 'swiss', 'poly', 'isometric', 'corporate')) {
    preferredShaders.push('studio-minimal', 'architectural-editorial');
    preferredAlgos.push('geometric-patterns', '3d-structures');
  }

  let preferredComposition: Exclude<CompositionMode, 'auto'> | null = null;
  if (has('negative space', 'copy space', 'text space', 'clean corporate', 'corporate', 'minimal', 'presentation', 'slide')) {
    preferredComposition = 'minimal-negative-space';
  } else if (has('macro', 'closeup', 'close-up', 'detail', 'zoom', 'texture')) {
    preferredComposition = 'macro-closeup';
  } else if (has('low angle', 'low-angle', 'monumental', 'perspective', 'tunnel', 'horizon')) {
    preferredComposition = 'low-angle-perspective';
  } else if (has('corner', 'burst', 'flare', 'side glow')) {
    preferredComposition = 'corner-light-burst';
  } else if (has('diagonal', 'sweep', 'dynamic', 'wave')) {
    preferredComposition = 'diagonal-flow';
  } else if (has('editorial', 'thirds', 'asymmetric', 'architectural', 'shadow')) {
    preferredComposition = 'rule-of-thirds';
  }

  let glowBias = 0;
  if (has('soft', 'subtle', 'matte', 'calm', 'minimal', 'beige', 'travertine', 'plaster')) glowBias = -0.14;
  else if (has('glow', 'luminous', 'neon', 'radiant', 'burst', 'vibrant', 'iridescent')) glowBias = 0.16;

  let densityBias = 0;
  if (has('minimal', 'clean', 'simple', 'calm', 'airy', 'beige')) densityBias = -0.22;
  else if (has('complex', 'detailed', 'intricate', 'dense', 'cyber', 'ridge', 'terrain')) densityBias = 0.2;

  let warpBias = 0;
  if (has('straight', 'geometric', 'swiss', 'grid', 'architectural', 'monolith', 'brushed', 'louver')) warpBias = -0.2;
  else if (has('fluid', 'organic', 'liquid', 'swirl', 'curl', 'marble', 'silk', 'wave', 'dune')) warpBias = 0.22;

  let surfaceDetailBias = 0;
  if (has('brushed', 'anodized', 'travertine', 'plaster', 'stone', 'mineral', 'grain', 'tactile', 'linen', 'sand', 'rock')) {
    surfaceDetailBias = 0.22;
  } else if (has('smooth', 'glossy', 'glass', 'chrome', 'silk', 'polished', 'airbrush')) {
    surfaceDetailBias = -0.18;
  }

  return {
    hasPrompt: true,
    promptHash: hashSeed(text),
    polarity,
    hueDeg: matchedHues.length > 0 ? matchedHues[0] : null,
    secondaryHueDeg: matchedHues.length > 1 ? matchedHues[1] : null,
    goldLuxury,
    warmStone,
    architecturalLight,
    monochrome,
    chromaScale,
    preferredShaders,
    preferredAlgos,
    preferredComposition,
    glowBias,
    densityBias,
    warpBias,
    surfaceDetailBias,
  };
}

// ============================================================================
// Unlimited OKLCH Color & Lighting Engine + Palette Resolution
// ============================================================================

interface ResolvedPalette {
  base: [number, number, number];
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  highlight: [number, number, number];
  isLight: boolean;
}

function getContrastInk(palette: ResolvedPalette): [number, number, number] {
  if (!palette.isLight) return palette.highlight;
  return lerpRgb(palette.accent, [0.08, 0.1, 0.14], 0.42);
}

/**
 * Applies tasteful per-seed hue rotation, tonal shift, and saturation breathing
 * so fixed/named palettes remain faithful to their color family while never
 * producing identical flat clones across seeds.
 */
function rotateHueRgb01(rgb: [number, number, number], deg: number): [number, number, number] {
  if (Math.abs(deg) < 0.05) return rgb;
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const r = rgb[0], g = rgb[1], b = rgb[2];
  // Luminance-preserving Rodrigues rotation around (1,1,1) axis
  const k = 1 / 3;
  const sq = Math.sqrt(k);
  const nr = (c + (1 - c) * k) * r + ((1 - c) * k - sq * s) * g + ((1 - c) * k + sq * s) * b;
  const ng = ((1 - c) * k + sq * s) * r + (c + (1 - c) * k) * g + ((1 - c) * k - sq * s) * b;
  const nb = ((1 - c) * k - sq * s) * r + ((1 - c) * k + sq * s) * g + (c + (1 - c) * k) * b;
  return [clamp(nr, 0, 1), clamp(ng, 0, 1), clamp(nb, 0, 1)];
}

function driftPalette(
  pal: ResolvedPalette,
  rng: () => number,
  hueDegRange: number,
  lumJitter: number,
  chromaJitter = 0.12
): ResolvedPalette {
  const hShift = (rng() - 0.5) * 2 * hueDegRange;
  const hAccentShift = (rng() - 0.5) * 1.4 * hueDegRange;
  const lShift = (rng() - 0.5) * 2 * lumJitter;
  const satMult = 1 + (rng() - 0.5) * 2 * chromaJitter;
  const tweak = (rgb: [number, number, number], hDeg: number, lMul: number): [number, number, number] => {
    const rot = rotateHueRgb01(rgb, hDeg);
    const lum = rot[0] * 0.299 + rot[1] * 0.587 + rot[2] * 0.114;
    return [
      clamp(lum + (rot[0] - lum) * satMult + lShift * lMul, 0, 1),
      clamp(lum + (rot[1] - lum) * satMult + lShift * lMul, 0, 1),
      clamp(lum + (rot[2] - lum) * satMult + lShift * lMul, 0, 1),
    ];
  };
  return {
    base: tweak(pal.base, hShift * 0.6, pal.isLight ? 0.45 : 0.6),
    primary: tweak(pal.primary, hShift, 0.9),
    secondary: tweak(pal.secondary, hShift + hAccentShift * 0.5, 1.0),
    accent: tweak(pal.accent, hShift + hAccentShift, 1.0),
    highlight: tweak(pal.highlight, hShift * 0.35, 0.45),
    isLight: pal.isLight,
  };
}

function buildOklchHarmonyPalette(
  rng: () => number,
  intent: PromptIntent,
  styleId?: string
): ResolvedPalette {
  const isPodiumWarmStyle = styleId === '3d-studio-podiums';
  const styleDefaultHue =
    intent.hueDeg !== null
      ? null
      : isPodiumWarmStyle
        ? [34, 48, 66, 24][Math.floor(rng() * 4)]
        : styleId === 'ribbed-gradient-bars'
          ? rng() < 0.72
            ? 28
            : 210
          : null;

  const baseHue =
    intent.hueDeg !== null
      ? intent.hueDeg + (rng() - 0.5) * 14
      : styleDefaultHue !== null
        ? styleDefaultHue + (rng() - 0.5) * 12
        : rng() * 360;

  const forcesLightDefault =
    styleId === 'seamless-line-patterns' ||
    styleId === 'minimalist-bauhaus' ||
    styleId === 'pastel-soft-calm' ||
    styleId === 'paper-cut-waves' ||
    styleId === '3d-studio-podiums' ||
    styleId === 'swiss-grid-editorial' ||
    styleId === 'flat-mountain-lake';

  const forcesDarkDefault =
    styleId === 'light-leaks-string-lights' ||
    styleId === 'tech-product-pedestal' ||
    styleId === 'cyber-security-matrix' ||
    styleId === 'holographic-hud-rings' ||
    styleId === 'ribbed-gradient-bars' ||
    styleId === 'luxury-dark-gold-editorial';

  const isCyberGlobeSig = isSignatureGlobeStyle(styleId);
  const isTechPackSig = isSignatureTechStyle(styleId);
  const isLightPackSig = isSignatureLightStyle(styleId);
  const isPatternPackSig = isSignaturePatternStyle(styleId);
  const isMosaicPackSig = isSignatureMosaicStyle(styleId);
  const isBauhausPackSig = isSignatureBauhausStyle(styleId);
  const isCyberPackSig = isSignatureCyberStyle(styleId);
  const cyberMeta = isCyberPackSig ? SIGNATURE_CYBER_META_MAP.get(styleId) : undefined;
  const isGroovy70s =
    styleId === 'groovy-twisted-sunburst-rays' ||
    styleId === 'groovy-psychedelic-marble-waves';

  const isTechBalancedStyle =
    styleId === 'global-network-globe' ||
    styleId === 'circuit-board-microchip' ||
    styleId === 'digital-networks-nodes' ||
    styleId === 'ai-neural-topology';

  const isLight =
    intent.polarity === 'light' ||
    (isGroovy70s && intent.polarity !== 'dark') ||
    ((isPatternPackSig || isMosaicPackSig || isBauhausPackSig) && intent.polarity !== 'dark') ||
    (Boolean(cyberMeta?.lightDefault) && intent.polarity !== 'dark')
      ? true
      : intent.polarity === 'dark' ||
          isCyberGlobeSig ||
          isLightPackSig ||
          (isTechPackSig && !isGroovy70s) ||
          (isCyberPackSig && !cyberMeta?.lightDefault)
        ? false
        : forcesDarkDefault
          ? false
          : forcesLightDefault
            ? true
            : isTechBalancedStyle
              ? rng() < 0.38
              : rng() < 0.28;

  if ((isPatternPackSig || isMosaicPackSig || isBauhausPackSig) && isLight && intent.hueDeg === null && !intent.monochrome) {
    const patternMeta = isPatternPackSig ? SIGNATURE_PATTERN_META_MAP.get(styleId) : undefined;
    const mosaicMeta = isMosaicPackSig ? SIGNATURE_MOSAIC_META_MAP.get(styleId) : undefined;
    const bauhausMeta = isBauhausPackSig ? SIGNATURE_BAUHAUS_META_MAP.get(styleId) : undefined;
    if (patternMeta?.matteGrayDefault) {
      return {
        base: [0.588, 0.588, 0.596],
        primary: [0.22, 0.22, 0.24],
        secondary: [0.38, 0.38, 0.40],
        accent: [0.46, 0.46, 0.48],
        highlight: [0.96, 0.96, 0.96],
        isLight: true,
      };
    }
    if (
      patternMeta?.creamDefault ||
      mosaicMeta?.creamDefault ||
      styleId === 'bhs-opart-herringbone-woven-strips'
    ) {
      return {
        base: [0.969, 0.957, 0.922],
        primary: [0.095, 0.095, 0.095],
        secondary: [0.24, 0.24, 0.24],
        accent: [0.42, 0.42, 0.42],
        highlight: [0.992, 0.985, 0.96],
        isLight: true,
      };
    }
    if (bauhausMeta?.monochromeOpArt || isMosaicPackSig || isPatternPackSig) {
      return {
        base: [0.992, 0.992, 0.994],
        primary: [0.085, 0.09, 0.10],
        secondary: [0.24, 0.25, 0.27],
        accent: [0.42, 0.44, 0.47],
        highlight: [1.0, 1.0, 1.0],
        isLight: true,
      };
    }
  }

  if (isCyberPackSig && intent.hueDeg === null && !intent.monochrome) {
    if (cyberMeta?.lightDefault && isLight) {
      if (cyberMeta.creamDefault) {
        return {
          base: [0.972, 0.953, 0.914],
          primary: [0.16, 0.16, 0.175],
          secondary: [0.45, 0.43, 0.40],
          accent: [0.24, 0.24, 0.26],
          highlight: [1.0, 0.992, 0.97],
          isLight: true,
        };
      }
      if (styleId === 'cyb-white-blue-tri-mesh') {
        return {
          base: [0.978, 0.988, 0.996],
          primary: [0.18, 0.56, 0.88],
          secondary: [0.48, 0.72, 0.92],
          accent: [0.08, 0.68, 0.95],
          highlight: [1.0, 1.0, 1.0],
          isLight: true,
        };
      }
      if (styleId === 'cyb-white-plexus-cloud-network') {
        return {
          base: [0.988, 0.99, 0.995],
          primary: [0.16, 0.34, 0.74],
          secondary: [0.45, 0.56, 0.82],
          accent: [0.84, 0.15, 0.32],
          highlight: [1.0, 1.0, 1.0],
          isLight: true,
        };
      }
      return {
        base: [0.984, 0.987, 0.992],
        primary: [0.20, 0.23, 0.28],
        secondary: [0.52, 0.56, 0.62],
        accent: [0.12, 0.15, 0.20],
        highlight: [1.0, 1.0, 1.0],
        isLight: true,
      };
    }
    if (!cyberMeta?.lightDefault && !isLight) {
      if (cyberMeta?.darkVioletDefault) {
        return {
          base: [0.075, 0.045, 0.26],
          primary: [0.42, 0.20, 0.88],
          secondary: [0.80, 0.20, 0.84],
          accent: [0.12, 0.68, 0.96],
          highlight: [0.88, 0.95, 1.0],
          isLight: false,
        };
      }
      return {
        base: [0.024, 0.082, 0.185],
        primary: [0.09, 0.42, 0.88],
        secondary: [0.06, 0.26, 0.54],
        accent: [0.14, 0.76, 0.98],
        highlight: [0.85, 0.96, 1.0],
        isLight: false,
      };
    }
  }

  // Signature optical light leaks, flares, bokeh & volumetric rays palettes
  if (isLightPackSig && !isLight && intent.hueDeg === null && !intent.monochrome) {
    switch (styleId) {
      case 'cyan-cobalt-bokeh-leak':
        return {
          base: [0.0, 0.0, 0.0],
          primary: [0.0, 0.36, 0.82],
          secondary: [0.04, 0.62, 0.96],
          accent: [0.16, 0.90, 1.0],
          highlight: [0.76, 0.98, 1.0],
          isLight: false,
        };
      case 'triple-cyan-anamorphic-bars':
        return {
          base: [0.024, 0.008, 0.095],
          primary: [0.01, 0.28, 0.72],
          secondary: [0.04, 0.56, 0.96],
          accent: [0.18, 0.86, 1.0],
          highlight: [0.85, 0.98, 1.0],
          isLight: false,
        };
      case 'golden-corner-prism-leak':
        return {
          base: [0.025, 0.012, 0.004],
          primary: [0.42, 0.20, 0.02],
          secondary: [0.86, 0.52, 0.08],
          accent: [1.0, 0.82, 0.26],
          highlight: [1.0, 0.96, 0.68],
          isLight: false,
        };
      case 'vertical-amber-beam-flare':
        return {
          base: [0.0, 0.0, 0.0],
          primary: [0.42, 0.14, 0.0],
          secondary: [0.88, 0.44, 0.04],
          accent: [1.0, 0.76, 0.18],
          highlight: [1.0, 0.96, 0.82],
          isLight: false,
        };
      case 'crimson-amber-film-burn':
        return {
          base: [0.0, 0.0, 0.0],
          primary: [0.64, 0.09, 0.04],
          secondary: [0.94, 0.30, 0.04],
          accent: [1.0, 0.62, 0.08],
          highlight: [1.0, 0.84, 0.32],
          isLight: false,
        };
      case 'solar-top-left-film-leak':
        return {
          base: [0.0, 0.0, 0.0],
          primary: [0.46, 0.09, 0.02],
          secondary: [0.88, 0.34, 0.05],
          accent: [0.98, 0.72, 0.32],
          highlight: [1.0, 0.95, 0.80],
          isLight: false,
        };
      case 'golden-diagonal-silk-leak':
        return {
          base: [0.008, 0.004, 0.0],
          primary: [0.44, 0.09, 0.01],
          secondary: [0.88, 0.38, 0.02],
          accent: [0.98, 0.84, 0.05],
          highlight: [1.0, 0.96, 0.32],
          isLight: false,
        };
      case 'crimson-amber-bokeh-orbs':
        return {
          base: [0.11, 0.032, 0.038],
          primary: [0.64, 0.07, 0.07],
          secondary: [0.94, 0.14, 0.09],
          accent: [0.96, 0.38, 0.12],
          highlight: [1.0, 0.64, 0.30],
          isLight: false,
        };
      case 'mono-grain-arch-leak':
      case 'mono-grain-prism-bloom':
        return {
          base: styleId === 'mono-grain-arch-leak' ? [0.095, 0.095, 0.095] : [0.055, 0.055, 0.055],
          primary: [0.24, 0.24, 0.24],
          secondary: [0.54, 0.54, 0.54],
          accent: [0.82, 0.82, 0.82],
          highlight: [0.98, 0.98, 0.98],
          isLight: false,
        };
      case 'silver-diagonal-god-rays':
        return {
          base: [0.0, 0.0, 0.0],
          primary: [0.22, 0.22, 0.24],
          secondary: [0.58, 0.60, 0.62],
          accent: [0.88, 0.90, 0.92],
          highlight: [1.0, 1.0, 1.0],
          isLight: false,
        };
      case 'golden-volumetric-dust-cone':
        return {
          base: [0.0, 0.0, 0.0],
          primary: [0.38, 0.26, 0.06],
          secondary: [0.76, 0.56, 0.16],
          accent: [0.98, 0.86, 0.46],
          highlight: [1.0, 0.98, 0.88],
          isLight: false,
        };
      case 'tricolor-prism-grain-leak':
        return {
          base: [0.008, 0.008, 0.01],
          primary: [0.78, 0.38, 0.06],
          secondary: [0.90, 0.24, 0.22],
          accent: [0.18, 0.78, 0.98],
          highlight: [1.0, 0.94, 0.80],
          isLight: false,
        };
    }
  }

  // Signature palettes matching user reference sheets when using default Random / Procedural color mode
  if (isTechPackSig && intent.hueDeg === null && !intent.monochrome) {
    if (isGroovy70s) {
      const groovyVariant = rng();
      if (groovyVariant < 0.34) {
        // Warm Orange / Cream / Burnt Sienna / Marigold
        return {
          base: [0.96, 0.90, 0.84],
          primary: [0.89, 0.31, 0.08],
          secondary: [0.96, 0.62, 0.10],
          accent: [0.68, 0.18, 0.04],
          highlight: [0.99, 0.84, 0.42],
          isLight: true,
        };
      } else if (groovyVariant < 0.68) {
        // 70s Yellow / Mustard / Tangerine / Dusty Pink
        return {
          base: [0.98, 0.88, 0.24],
          primary: [0.96, 0.45, 0.14],
          secondary: [0.94, 0.48, 0.62],
          accent: [0.85, 0.18, 0.08],
          highlight: [0.98, 0.93, 0.85],
          isLight: true,
        };
      }
      // Sage Teal / Terracotta / Mustard / Cream
      return {
        base: [0.94, 0.88, 0.66],
        primary: [0.34, 0.66, 0.64],
        secondary: [0.84, 0.38, 0.22],
        accent: [0.62, 0.24, 0.16],
        highlight: [0.98, 0.94, 0.84],
        isLight: true,
      };
    }
    if (!isLight) {
      switch (styleId) {
        case 'dotted-magenta-wave-surface':
          return {
            base: [0.06, 0.015, 0.22],
            primary: [0.27, 0.03, 0.49],
            secondary: [0.65, 0.04, 0.62],
            accent: [0.92, 0.08, 0.82],
            highlight: [1.0, 0.48, 0.96],
            isLight: false,
          };
        case 'twisted-helix-dot-ribbon':
          return {
            base: [0.02, 0.045, 0.14],
            primary: [0.16, 0.05, 0.32],
            secondary: [0.52, 0.07, 0.62],
            accent: [0.76, 0.12, 0.84],
            highlight: [0.96, 0.46, 1.0],
            isLight: false,
          };
        case 'wavy-cyan-pixel-matrix':
          return {
            base: [0.01, 0.03, 0.18],
            primary: [0.02, 0.11, 0.49],
            secondary: [0.02, 0.48, 0.82],
            accent: [0.02, 0.85, 1.0],
            highlight: [0.72, 0.96, 1.0],
            isLight: false,
          };
        case 'cobalt-mosaic-square-grid':
          return {
            base: [0.12, 0.19, 0.56],
            primary: [0.20, 0.29, 0.70],
            secondary: [0.36, 0.46, 0.84],
            accent: [0.74, 0.80, 0.97],
            highlight: [1.0, 1.0, 1.0],
            isLight: false,
          };
        case 'curved-hex-dot-wave':
          return {
            base: [0.015, 0.05, 0.14],
            primary: [0.04, 0.15, 0.32],
            secondary: [0.06, 0.46, 0.68],
            accent: [0.18, 0.88, 0.96],
            highlight: [0.78, 0.99, 1.0],
            isLight: false,
          };
        case 'vertical-binary-code-rain':
        case 'binary-laser-pulse-matrix':
          return {
            base: [0.01, 0.035, 0.18],
            primary: [0.02, 0.24, 0.72],
            secondary: [0.04, 0.46, 0.98],
            accent: [0.08, 0.82, 1.0],
            highlight: [0.88, 0.98, 1.0],
            isLight: false,
          };
        case 'dotted-audio-equalizer-wave':
          return {
            base: [0.012, 0.075, 0.16],
            primary: [0.035, 0.28, 0.34],
            secondary: [0.05, 0.48, 0.78],
            accent: [0.12, 0.84, 0.95],
            highlight: [0.78, 0.98, 1.0],
            isLight: false,
          };
        case 'cobalt-micro-square-mesh':
        case 'precision-flare-tech-grid':
        case 'cobalt-radial-glow-grid':
          return {
            base: [0.012, 0.055, 0.25],
            primary: [0.04, 0.24, 0.66],
            secondary: [0.08, 0.42, 0.88],
            accent: [0.18, 0.68, 1.0],
            highlight: [0.85, 0.95, 1.0],
            isLight: false,
          };
        case 'crimson-binary-vignette-matrix':
        case 'crimson-side-halftone-waves':
          return {
            base: [0.0, 0.0, 0.0],
            primary: [0.42, 0.01, 0.02],
            secondary: [0.72, 0.03, 0.05],
            accent: [0.96, 0.05, 0.08],
            highlight: [1.0, 0.56, 0.56],
            isLight: false,
          };
        case 'neon-speed-warp-rays':
          return {
            base: [0.0, 0.0, 0.0],
            primary: [0.02, 0.32, 0.04],
            secondary: [0.10, 0.78, 0.12],
            accent: [0.22, 0.96, 0.18],
            highlight: [0.90, 1.0, 0.88],
            isLight: false,
          };
      }
    }
  }

  // Signature Cyber / Digital Globe palettes matching commercial stock lighting
  if (isCyberGlobeSig && !isLight && intent.hueDeg === null && !intent.monochrome) {
    if (styleId === 'right-cut-mesh-globe-plexus') {
      return {
        base: [0.012, 0.047, 0.141],
        primary: [0.067, 0.29, 0.635],
        secondary: [0.16, 0.51, 0.94],
        accent: [0.55, 0.84, 1],
        highlight: [0.95, 0.98, 1],
        isLight: false,
      };
    }
    return {
      base: [0.008, 0.045, 0.125],
      primary: [0.025, 0.175, 0.41],
      secondary: [0.045, 0.42, 0.78],
      accent: [0.0, 0.89, 1],
      highlight: [0.86, 0.985, 1],
      isLight: false,
    };
  }

  // Cohesive Warm Orange / Coral / Golden Yellow / Soft Neutral studio harmony for 3D Studio Podiums
  if (isPodiumWarmStyle && isLight && intent.hueDeg === null && !intent.monochrome) {
    const podiumHues = [32, 46, 62, 74, 24];
    const h0 = podiumHues[Math.floor(rng() * podiumHues.length)] + (rng() - 0.5) * 8;
    const hWarm2 = h0 + (rng() < 0.5 ? 16 : -14);
    const neutralMode = rng() < 0.22;
    return {
      base: oklchToRgb01(0.955, neutralMode ? 0.018 : 0.026, 72),
      primary: oklchToRgb01(neutralMode ? 0.84 : 0.77, neutralMode ? 0.038 : 0.105, h0),
      secondary: oklchToRgb01(neutralMode ? 0.75 : 0.69, neutralMode ? 0.055 : 0.128, hWarm2),
      accent: oklchToRgb01(0.62, neutralMode ? 0.075 : 0.145, hWarm2 + 8),
      highlight: oklchToRgb01(0.988, 0.014, 78),
      isLight: true,
    };
  }

  // Harmony strategy: 0 Analogous, 1 Split-Comp, 2 Triadic, 3 Iridescent Dual, 4 Tonal Luxury
  const harmonyType = Math.floor(rng() * 5);
  const secondaryHue =
    intent.secondaryHueDeg !== null
      ? intent.secondaryHueDeg + (rng() - 0.5) * 12
      : harmonyType === 0
        ? baseHue + 28
        : harmonyType === 1
          ? baseHue + 148
          : harmonyType === 2
            ? baseHue + 115
            : harmonyType === 3
              ? baseHue + 68
              : baseHue + 16;

  const accentHue =
    intent.secondaryHueDeg !== null
      ? intent.secondaryHueDeg
      : harmonyType === 0
        ? baseHue - 22
        : harmonyType === 1
          ? baseHue + 212
          : harmonyType === 2
            ? baseHue + 242
            : harmonyType === 3
              ? baseHue + 168
              : baseHue + 34;

  const cs = intent.chromaScale;

  if (intent.monochrome) {
    if (isLight) {
      return {
        base: oklchToRgb01(0.96, 0.008, baseHue),
        primary: oklchToRgb01(0.76, 0.012, baseHue),
        secondary: oklchToRgb01(0.56, 0.015, baseHue + 10),
        accent: oklchToRgb01(0.32, 0.018, baseHue),
        highlight: oklchToRgb01(0.985, 0.004, baseHue),
        isLight: true,
      };
    }
    return {
      base: oklchToRgb01(0.115, 0.012, baseHue),
      primary: oklchToRgb01(0.3, 0.018, baseHue),
      secondary: oklchToRgb01(0.5, 0.022, baseHue + 12),
      accent: oklchToRgb01(0.76, 0.018, baseHue),
      highlight: oklchToRgb01(0.96, 0.008, baseHue),
      isLight: false,
    };
  }

  if (intent.warmStone && isLight) {
    const stoneHue = intent.hueDeg ?? 76;
    return {
      base: oklchToRgb01(0.945, 0.024, stoneHue),
      primary: oklchToRgb01(0.74, 0.042, stoneHue - 4),
      secondary: oklchToRgb01(0.59, 0.048, stoneHue - 10),
      accent: oklchToRgb01(0.45, 0.055, secondaryHue),
      highlight: oklchToRgb01(0.985, 0.014, stoneHue + 6),
      isLight: true,
    };
  }

  if (intent.goldLuxury && !isLight) {
    const hasCustomBaseHue = intent.hueDeg !== null && intent.hueDeg !== 84;
    const goldHue = 84 + (rng() - 0.5) * 8;
    return {
      base: oklchToRgb01(0.115, hasCustomBaseHue ? 0.042 : 0.016, hasCustomBaseHue ? baseHue : 78),
      primary: oklchToRgb01(0.3, hasCustomBaseHue ? 0.115 : 0.068, hasCustomBaseHue ? baseHue + 8 : goldHue),
      secondary: oklchToRgb01(0.46, 0.105, hasCustomBaseHue ? baseHue + 18 : secondaryHue),
      accent: oklchToRgb01(0.76, 0.145 * Math.max(0.85, cs), goldHue),
      highlight: oklchToRgb01(0.945, 0.068, goldHue + 6),
      isLight: false,
    };
  }

  if (isLight) {
    return {
      base: oklchToRgb01(0.965, 0.018 * cs, baseHue),
      primary: oklchToRgb01(0.78, 0.092 * cs, baseHue + 8),
      secondary: oklchToRgb01(0.67, 0.115 * cs, secondaryHue),
      accent: oklchToRgb01(0.52, 0.145 * cs, accentHue),
      highlight: oklchToRgb01(0.982, 0.018 * cs, baseHue),
      isLight: true,
    };
  }

  return {
    base: oklchToRgb01(0.12 + rng() * 0.025, 0.045 * cs, baseHue - 10),
    primary: oklchToRgb01(0.32 + rng() * 0.06, 0.135 * cs, baseHue + 12),
    secondary: oklchToRgb01(0.49 + rng() * 0.07, 0.16 * cs, secondaryHue),
    accent: oklchToRgb01(0.7 + rng() * 0.06, 0.2 * cs, accentHue),
    highlight: oklchToRgb01(0.94, 0.072 * cs, accentHue + 8),
    isLight: false,
  };
}

function resolvePalette(
  params: TechBgParams,
  rng: () => number,
  intent: PromptIntent,
  styleId?: string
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
    const h = 212 + (rng() - 0.5) * 32;
    const h2 = 248 + (rng() - 0.5) * 28;
    const lJ = (rng() - 0.5) * 0.04;
    base = oklchToRgb01(0.13 + lJ, 0.048, h2);
    primary = oklchToRgb01(0.34 + lJ, 0.135, h + 22);
    secondary = oklchToRgb01(0.49 + lJ, 0.165, h2);
    accent = oklchToRgb01(0.73 + lJ * 0.6, 0.195, h - 12);
    highlight = oklchToRgb01(0.94, 0.06, h - 6);
  } else if (style === 'Midnight Navy & Electric Blue') {
    const h = 256 + (rng() - 0.5) * 26;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.11 + lJ, 0.046, h);
    primary = oklchToRgb01(0.24 + lJ, 0.115, h - 4);
    secondary = oklchToRgb01(0.42 + lJ, 0.175, h - 10 + (rng() - 0.5) * 14);
    accent = oklchToRgb01(0.68 + lJ * 0.5, 0.21, h - 20 + (rng() - 0.5) * 18);
    highlight = oklchToRgb01(0.92, 0.08, h - 32);
  } else if (style === 'Purple & Violet') {
    const h = 294 + (rng() - 0.5) * 34;
    const lJ = (rng() - 0.5) * 0.04;
    base = oklchToRgb01(0.135 + lJ, 0.05, h - 6);
    primary = oklchToRgb01(0.34 + lJ, 0.145, h);
    secondary = oklchToRgb01(0.5 + lJ, 0.185, h + 28 + (rng() - 0.5) * 18);
    accent = oklchToRgb01(0.68 + lJ * 0.5, 0.21, h - 26 + (rng() - 0.5) * 18);
    highlight = oklchToRgb01(0.93, 0.07, h + 18);
  } else if (style === 'Royal Indigo & Gold') {
    const h = 272 + (rng() - 0.5) * 24;
    const gH = 84 + (rng() - 0.5) * 18;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.13 + lJ, 0.055, h);
    primary = oklchToRgb01(0.29 + lJ, 0.135, h + 4);
    secondary = oklchToRgb01(0.44 + lJ, 0.145, h - 14);
    accent = oklchToRgb01(0.76 + lJ * 0.5, 0.16, gH);
    highlight = oklchToRgb01(0.95, 0.07, gH + 5);
  } else if (style === 'Black & Gold') {
    const gH = 82 + (rng() - 0.5) * 18;
    const lJ = (rng() - 0.5) * 0.03;
    base = oklchToRgb01(0.12 + lJ, 0.015, gH - 6);
    primary = oklchToRgb01(0.29 + lJ, 0.075, gH);
    secondary = oklchToRgb01(0.38 + lJ, 0.04, rng() < 0.5 ? 245 : gH - 18);
    accent = oklchToRgb01(0.74 + lJ * 0.5, 0.15, gH + 2);
    highlight = oklchToRgb01(0.93, 0.08, gH + 10);
  } else if (style === 'Obsidian & Champagne') {
    const h = 76 + (rng() - 0.5) * 18;
    const lJ = (rng() - 0.5) * 0.03;
    base = oklchToRgb01(0.115 + lJ, 0.014, h - 4);
    primary = oklchToRgb01(0.28 + lJ, 0.044, h);
    secondary = oklchToRgb01(0.48 + lJ, 0.058, h + 4);
    accent = oklchToRgb01(0.81, 0.074, h + 8);
    highlight = oklchToRgb01(0.95, 0.038, h + 12);
  } else if (style === 'Emerald & Forest Jade') {
    const h = 160 + (rng() - 0.5) * 28;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.125 + lJ, 0.04, h + 2);
    primary = oklchToRgb01(0.30 + lJ, 0.1, h + 4);
    secondary = oklchToRgb01(0.48 + lJ, 0.135, h - 4);
    accent = oklchToRgb01(0.72, 0.16, h - 10);
    highlight = oklchToRgb01(0.93, 0.058, h - 12);
  } else if (style === 'Ocean Teal & Deep Abyss') {
    const h = 202 + (rng() - 0.5) * 28;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.12 + lJ, 0.044, h + 12);
    primary = oklchToRgb01(0.31 + lJ, 0.11, h);
    secondary = oklchToRgb01(0.50 + lJ, 0.135, h - 10);
    accent = oklchToRgb01(0.74, 0.15, h - 20);
    highlight = oklchToRgb01(0.94, 0.05, h - 16);
  } else if (style === 'Rose Gold & Blush') {
    isLight = true;
    const h = 22 + (rng() - 0.5) * 22;
    const lJ = (rng() - 0.5) * 0.025;
    base = oklchToRgb01(0.958 + lJ, 0.022, h - 6);
    primary = oklchToRgb01(0.81 + lJ, 0.072, h - 2);
    secondary = oklchToRgb01(0.69 + lJ, 0.1, h + 8);
    accent = oklchToRgb01(0.55 + lJ, 0.11, h + 18);
    highlight = oklchToRgb01(0.985, 0.014, h + 4);
  } else if (style === 'Sunset Coral & Amber') {
    const h = 24 + (rng() - 0.5) * 24;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.14 + lJ, 0.048, h - 12);
    primary = oklchToRgb01(0.38 + lJ, 0.148, h - 4);
    secondary = oklchToRgb01(0.58 + lJ, 0.185, h + 10);
    accent = oklchToRgb01(0.76, 0.175, h + 32);
    highlight = oklchToRgb01(0.94, 0.078, h + 48);
  } else if (style === 'Crimson & Obsidian') {
    const h = 18 + (rng() - 0.5) * 22;
    const lJ = (rng() - 0.5) * 0.03;
    base = oklchToRgb01(0.11 + lJ, 0.03, h - 2);
    primary = oklchToRgb01(0.28 + lJ, 0.13, h + 2);
    secondary = oklchToRgb01(0.46 + lJ, 0.18, h + 5);
    accent = oklchToRgb01(0.64, 0.21, h);
    highlight = oklchToRgb01(0.93, 0.055, h + 6);
  } else if (style === 'Cyberpunk Magenta & Cyan') {
    const mH = 328 + (rng() - 0.5) * 24;
    const cH = 194 + (rng() - 0.5) * 24;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.115 + lJ, 0.048, 286 + (rng() - 0.5) * 22);
    primary = oklchToRgb01(0.34 + lJ, 0.16, mH - 6);
    secondary = oklchToRgb01(0.56 + lJ, 0.22, mH + 8);
    accent = oklchToRgb01(0.78, 0.185, cH);
    highlight = oklchToRgb01(0.94, 0.08, cH + 4);
  } else if (style === 'Neon') {
    const pairs = [
      [198, 326],
      [158, 296],
      [212, 344],
      [182, 278],
      [126, 318],
      [52, 292],
    ];
    const p = pairs[Math.floor(rng() * pairs.length)];
    const hShift = (rng() - 0.5) * 20;
    base = oklchToRgb01(0.125 + (rng() - 0.5) * 0.03, 0.048, 250 + (rng() - 0.5) * 40);
    primary = oklchToRgb01(0.36, 0.165, p[0] + hShift);
    secondary = oklchToRgb01(0.54, 0.22, p[1] + hShift);
    accent = oklchToRgb01(0.75, 0.23, p[0] + hShift);
    highlight = oklchToRgb01(0.92, 0.11, p[1] + hShift);
  } else if (style === 'Warm Travertine & Sand') {
    isLight = true;
    const h = 72 + (rng() - 0.5) * 20;
    const lJ = (rng() - 0.5) * 0.03;
    base = oklchToRgb01(0.945 + lJ, 0.024, h + 4);
    primary = oklchToRgb01(0.77 + lJ, 0.046, h);
    secondary = oklchToRgb01(0.62 + lJ, 0.052, h - 5);
    accent = oklchToRgb01(0.45 + lJ, 0.055, h - 10);
    highlight = oklchToRgb01(0.985, 0.014, h + 8);
  } else if (style === 'Sage & Botanical Olive') {
    isLight = true;
    const h = 132 + (rng() - 0.5) * 24;
    const lJ = (rng() - 0.5) * 0.03;
    base = oklchToRgb01(0.95 + lJ, 0.022, h);
    primary = oklchToRgb01(0.75 + lJ, 0.06, h + 2);
    secondary = oklchToRgb01(0.57 + lJ, 0.078, h + 6);
    accent = oklchToRgb01(0.41 + lJ, 0.08, h - 4);
    highlight = oklchToRgb01(0.98, 0.014, h - 8);
  } else if (style === 'Terracotta & Cream') {
    isLight = true;
    const h = 38 + (rng() - 0.5) * 20;
    const lJ = (rng() - 0.5) * 0.03;
    base = oklchToRgb01(0.96 + lJ, 0.024, 68 + (rng() - 0.5) * 14);
    primary = oklchToRgb01(0.74 + lJ, 0.1, h + 4);
    secondary = oklchToRgb01(0.58 + lJ, 0.135, h - 4);
    accent = oklchToRgb01(0.47 + lJ, 0.14, h - 10);
    highlight = oklchToRgb01(0.985, 0.014, 72);
  } else if (style === 'Pastel Lavender & Mint') {
    isLight = true;
    const h1 = 286 + (rng() - 0.5) * 28;
    const h2 = 174 + (rng() - 0.5) * 28;
    const lJ = (rng() - 0.5) * 0.025;
    base = oklchToRgb01(0.965 + lJ, 0.02, rng() < 0.5 ? h1 : h2);
    primary = oklchToRgb01(0.81 + lJ, 0.09, h1);
    secondary = oklchToRgb01(0.83 + lJ, 0.088, h2);
    accent = oklchToRgb01(0.63 + lJ, 0.13, rng() < 0.5 ? h1 + 6 : h2 - 8);
    highlight = oklchToRgb01(0.985, 0.014, 220 + (rng() - 0.5) * 30);
  } else if (style === 'Nordic Ice & Silver') {
    isLight = true;
    const h = 232 + (rng() - 0.5) * 24;
    const lJ = (rng() - 0.5) * 0.028;
    base = oklchToRgb01(0.955 + lJ, 0.016, h);
    primary = oklchToRgb01(0.79 + lJ, 0.032, h + 2);
    secondary = oklchToRgb01(0.63 + lJ, 0.04, h + 4);
    accent = oklchToRgb01(0.44 + lJ, 0.056, h + 6);
    highlight = oklchToRgb01(0.99, 0.008, h - 4);
  } else if (style === 'Copper, Bronze & Espresso') {
    const h = 46 + (rng() - 0.5) * 20;
    const lJ = (rng() - 0.5) * 0.035;
    base = oklchToRgb01(0.13 + lJ, 0.034, h - 6);
    primary = oklchToRgb01(0.30 + lJ, 0.082, h - 2);
    secondary = oklchToRgb01(0.48 + lJ, 0.115, h + 4);
    accent = oklchToRgb01(0.68, 0.14, h + 8);
    highlight = oklchToRgb01(0.92, 0.06, h + 14);
  } else if (style === 'Iridescent Holographic') {
    const hOff = rng() * 360;
    base = oklchToRgb01(0.14 + (rng() - 0.5) * 0.035, 0.046, hOff);
    primary = oklchToRgb01(0.44, 0.165, hOff + 24);
    secondary = oklchToRgb01(0.64, 0.185, hOff + 112);
    accent = oklchToRgb01(0.76, 0.165, hOff + 236);
    highlight = oklchToRgb01(0.95, 0.062, hOff + 310);
  } else if (style === 'Monochrome') {
    const lightChance = intent.polarity === 'light' ? true : intent.polarity === 'dark' ? false : rng() > 0.5;
    const tintH = 220 + (rng() - 0.5) * 80;
    isLight = lightChance;
    if (lightChance) {
      base = oklchToRgb01(0.955 + (rng() - 0.5) * 0.025, 0.01, tintH);
      primary = oklchToRgb01(0.75 + (rng() - 0.5) * 0.06, 0.014, tintH);
      secondary = oklchToRgb01(0.55 + (rng() - 0.5) * 0.06, 0.016, tintH);
      accent = oklchToRgb01(0.28 + (rng() - 0.5) * 0.06, 0.016, tintH);
      highlight = oklchToRgb01(0.985, 0.005, tintH);
    } else {
      base = oklchToRgb01(0.115 + (rng() - 0.5) * 0.03, 0.012, tintH);
      primary = oklchToRgb01(0.28 + (rng() - 0.5) * 0.06, 0.015, tintH);
      secondary = oklchToRgb01(0.48 + (rng() - 0.5) * 0.06, 0.018, tintH);
      accent = oklchToRgb01(0.78 + (rng() - 0.5) * 0.06, 0.014, tintH);
      highlight = oklchToRgb01(0.97, 0.006, tintH);
    }
  } else if (style === 'Dark') {
    const h = intent.hueDeg ?? [216, 248, 192, 286, 332, 160, 28, 355][Math.floor(rng() * 8)] + (rng() - 0.5) * 24;
    const spread = 24 + rng() * 90;
    base = oklchToRgb01(0.115 + (rng() - 0.5) * 0.03, 0.04, h);
    primary = oklchToRgb01(0.3 + (rng() - 0.5) * 0.05, 0.115, h + 10);
    secondary = oklchToRgb01(0.46 + (rng() - 0.5) * 0.05, 0.135, h + spread);
    accent = oklchToRgb01(0.7, 0.185, h - 14);
    highlight = oklchToRgb01(0.94, 0.06, h + 6);
  } else if (style === 'Light') {
    isLight = true;
    const h = intent.hueDeg ?? rng() * 360;
    const spread = 22 + rng() * 64;
    base = oklchToRgb01(0.962 + (rng() - 0.5) * 0.02, 0.018, h);
    primary = oklchToRgb01(0.78 + (rng() - 0.5) * 0.05, 0.095, h);
    secondary = oklchToRgb01(0.67 + (rng() - 0.5) * 0.05, 0.12, h + spread);
    accent = oklchToRgb01(0.52 + (rng() - 0.5) * 0.05, 0.145, h - 16);
    highlight = oklchToRgb01(0.985, 0.014, h + 6);
  } else {
    const rawPal = buildOklchHarmonyPalette(rng, intent, styleId);
    // Give signature/hardcoded style palettes tasteful seed-driven hue & luminance individuality
    const isSigHardcoded =
      Boolean(styleId) &&
      (isSignatureGlobeStyle(styleId!) ||
        isSignatureTechStyle(styleId!) ||
        isSignatureLightStyle(styleId!) ||
        isSignaturePatternStyle(styleId!) ||
        isSignatureMosaicStyle(styleId!) ||
        isSignatureBauhausStyle(styleId!) ||
        isSignatureCyberStyle(styleId!));
    const oklchPal =
      isSigHardcoded && intent.hueDeg === null && !intent.monochrome
        ? driftPalette(
            rawPal,
            rng,
            isSignaturePatternStyle(styleId!) || isSignatureMosaicStyle(styleId!) ? 14 : 26,
            isSignatureLightStyle(styleId!) ? 0.03 : 0.045,
            0.14
          )
        : rawPal;
    base = oklchPal.base;
    primary = oklchPal.primary;
    secondary = oklchPal.secondary;
    accent = oklchPal.accent;
    highlight = oklchPal.highlight;
    isLight = oklchPal.isLight;
  }

  if (params.useCustomBaseColor) {
    base = hexToRgb01(params.baseColor);
    const lum = base[0] * 0.299 + base[1] * 0.587 + base[2] * 0.114;
    isLight = lum > 0.58;
  }

  // Commercial luminance separation guard so copy space & focal accents never collapse into mud
  const lumaOf = (c: [number, number, number]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  const baseLum = lumaOf(base);
  const hiLum = lumaOf(highlight);
  if (!isLight && hiLum - baseLum < 0.36) {
    highlight = lerpRgb(highlight, [0.97, 0.98, 1.0], clamp((0.46 - (hiLum - baseLum)) * 1.4, 0, 0.65));
  } else if (isLight && baseLum - lumaOf(accent) < 0.22) {
    accent = lerpRgb(accent, [0.09, 0.12, 0.18], 0.32);
  }

  return { base, primary, secondary, accent, highlight, isLight };
}

function getEffectiveSeedInt(params: TechBgParams): {
  seedInt: number;
  intent: PromptIntent;
} {
  const intent = parseCustomConceptPrompt(params.customPrompt);
  // Mix category, style, and camera framing deterministically into the effective seed so
  // switching ANY of them always produces a fresh, uncorrelated composition while keeping
  // preview and full-resolution 8K export 100% identical for the same selection.
  const ctxKey = `${params.seed || 'BG-DEFAULT'}|${params.category || 'Auto'}|${params.styleSelection || 'procedural-auto'}|${params.compositionMode || 'auto'}|${params.algorithmOverride || 'auto'}`;
  const baseHash = hashSeed(ctxKey);
  const seedInt = intent.hasPrompt ? (baseHash ^ intent.promptHash) >>> 0 : baseHash;
  return { seedInt, intent };
}

export function resolvePaletteHexPreview(params: TechBgParams): {
  base: string;
  primary: string;
  secondary: string;
  accent: string;
  highlight: string;
  isLight: boolean;
} {
  const { seedInt, intent } = getEffectiveSeedInt(params);
  const rng = mulberry32(seedInt);
  const comp = resolveComposition(params, rng, intent);
  const p = resolvePalette(params, rng, intent, comp.styleId);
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
  secondaryAlgorithmId: BgAlgorithmId | null;
  secondaryOpacity: number;
  shaderStyle: BgShaderStyle;
  shaderOnly: boolean;
  compositionMode: Exclude<CompositionMode, 'auto'>;
  focalPoint: [number, number];
  negSpaceAxis: [number, number];
  negSpaceWeight: number;
  macroZoom: number;
  lightAngle: number;
  geometryScale: number;
  variantFloat: number;
  conceptTitle: string;
  supportsTransparency: boolean;
  badgeShapeId?: BadgeShapeId;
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
  'seamless-patterns': true,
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
  'paper-cut-waves': false,
  'flat-landscape': false,
  'sacred-islamic': true,
  'space-cosmos': false,
  'memphis-pop': true,
  'terrazzo-stone': false,
  'bento-glass': false,
  'origami-relief': false,
  'quantum-ferrofluid': true,
  'synthwave-outrun': false,
  'badge-shape-patterns': true,
};

const DEFAULT_SHADER_BY_ALGO: Record<BgAlgorithmId, BgShaderStyle> = {
  'circuit-board': 'studio-minimal',
  'network-nodes': 'mesh-atmospheric',
  'digital-grid': 'volumetric-depth-fog',
  'data-matrix': 'studio-minimal',
  'geometric-patterns': 'architectural-editorial',
  'low-poly': 'studio-minimal',
  'voronoi-patterns': 'voronoi-caustic',
  'concentric-patterns': 'studio-minimal',
  'seamless-patterns': 'studio-minimal',
  '3d-spheres': 'raymarch-spheres',
  '3d-torus': 'raymarch-torus',
  'liquid-chrome': 'brushed-anodized',
  '3d-structures': 'studio-podium',
  'fractal-art': 'noise-ridge',
  'parametric-curves': 'curl-aurora',
  'noise-patterns': 'surface-textures',
  'moire-patterns': 'studio-minimal',
  'particle-field': 'volumetric-depth-fog',
  'light-rays': 'optical-flares-lights',
  'flow-waves': 'curl-aurora',
  'light-trails': 'mesh-atmospheric',
  'topographic-elevation': 'terrain-ridge',
  'halftone-matrix': 'studio-minimal',
  'isometric-architecture': 'architectural-editorial',
  'paper-cut-waves': 'studio-minimal',
  'flat-landscape': 'studio-minimal',
  'sacred-islamic': 'studio-minimal',
  'space-cosmos': 'volumetric-depth-fog',
  'memphis-pop': 'architectural-editorial',
  'terrazzo-stone': 'studio-minimal',
  'bento-glass': 'iridescent-glass',
  'origami-relief': 'studio-minimal',
  'quantum-ferrofluid': 'mesh-atmospheric',
  'synthwave-outrun': 'volumetric-depth-fog',
  'badge-shape-patterns': 'studio-minimal',
};

const CATEGORY_FALLBACK_ALGOS: Record<string, BgAlgorithmId[]> = {
  'Technology, Digital & Cyber': ['circuit-board', 'network-nodes', 'digital-grid', 'data-matrix'],
  '3D Procedural & Shader Art': ['3d-spheres', '3d-torus', 'liquid-chrome', '3d-structures', 'isometric-architecture'],
  'Glassmorphism, UI & SaaS Mesh': ['flow-waves', 'light-rays', 'light-trails'],
  'Abstract & Geometric Art': ['low-poly', 'geometric-patterns', 'voronoi-patterns', 'moire-patterns'],
  'Mathematical & Algorithmic Generative Art': ['noise-patterns', 'moire-patterns', 'particle-field'],
  'Patterns, Textures & Surface Overlays': ['seamless-patterns', 'terrazzo-stone', 'topographic-elevation', 'halftone-matrix', 'noise-patterns', 'badge-shape-patterns'],
  'Commercial, Minimal & Editorial Backgrounds': ['flow-waves', 'flat-landscape', 'light-rays', '3d-spheres', 'topographic-elevation'],
  'Typography, Graphic & Editorial Systems': ['geometric-patterns', 'concentric-patterns', 'halftone-matrix'],
  'Atmospheric, Light & Optical Phenomena': ['light-rays', 'light-trails', 'voronoi-patterns', 'particle-field'],
  'Abstract Flow, Fluids & Physical Dynamics': ['paper-cut-waves', 'flow-waves', 'particle-field'],
  'Architectural, Structural & Spatial Layouts': ['isometric-architecture', '3d-structures', 'digital-grid', 'geometric-patterns'],
  'Islamic, Heritage & Sacred Patterns': ['sacred-islamic', 'seamless-patterns', 'concentric-patterns'],
  'E-Commerce, Product Stage & Packaging': ['3d-structures', '3d-spheres', 'flow-waves'],
  'Paper Craft, Origami & Tactile Relief': ['origami-relief', 'paper-cut-waves', 'topographic-elevation'],
};

interface StyleRenderSpec {
  algo: BgAlgorithmId;
  shader: BgShaderStyle;
  shaderOnly?: boolean;
}

const STYLE_TO_SPEC: Record<string, StyleRenderSpec> = {
  // Technology, Digital & Cyber
  'circuit-board-microchip': { algo: 'circuit-board', shader: 'studio-minimal' },
  'digital-networks-nodes': { algo: 'network-nodes', shader: 'mesh-atmospheric' },
  'futuristic-grids-horizons': { algo: 'digital-grid', shader: 'volumetric-depth-fog' },
  'data-flows-particle-streams': { algo: 'light-trails', shader: 'mesh-atmospheric' },
  'wireframes-holographic': { algo: 'digital-grid', shader: 'studio-minimal' },
  'cyber-security-matrix': { algo: 'data-matrix', shader: 'studio-minimal' },
  'ai-neural-topology': { algo: 'network-nodes', shader: 'mesh-atmospheric' },
  'tech-product-pedestal': { algo: 'digital-grid', shader: 'studio-minimal' },
  'global-network-globe': { algo: 'network-nodes', shader: 'studio-minimal' },
  'dotted-globe-wave-plexus': { algo: 'network-nodes', shader: 'studio-minimal' },
  'closeup-matrix-globe-cage': { algo: 'network-nodes', shader: 'studio-minimal' },
  'bottom-horizon-digital-globe': { algo: 'network-nodes', shader: 'studio-minimal' },
  'dof-macro-wireframe-horizon': { algo: 'network-nodes', shader: 'studio-minimal' },
  'right-cut-mesh-globe-plexus': { algo: 'network-nodes', shader: 'studio-minimal' },
  'source-code-depth-layer': { algo: 'digital-grid', shader: 'volumetric-depth-fog', shaderOnly: true },
  'holographic-hud-rings': { algo: 'digital-grid', shader: 'studio-minimal' },
  'quantum-computing-lattice': { algo: 'network-nodes', shader: 'mesh-atmospheric' },
  'dotted-magenta-wave-surface': { algo: 'network-nodes', shader: 'studio-minimal' },
  'twisted-helix-dot-ribbon': { algo: 'network-nodes', shader: 'studio-minimal' },
  'wavy-cyan-pixel-matrix': { algo: 'network-nodes', shader: 'studio-minimal' },
  'cobalt-mosaic-square-grid': { algo: 'network-nodes', shader: 'studio-minimal' },
  'curved-hex-dot-wave': { algo: 'network-nodes', shader: 'studio-minimal' },
  'vertical-binary-code-rain': { algo: 'network-nodes', shader: 'studio-minimal' },
  'binary-laser-pulse-matrix': { algo: 'network-nodes', shader: 'studio-minimal' },
  'dotted-audio-equalizer-wave': { algo: 'network-nodes', shader: 'studio-minimal' },
  'cobalt-micro-square-mesh': { algo: 'network-nodes', shader: 'studio-minimal' },
  'precision-flare-tech-grid': { algo: 'network-nodes', shader: 'studio-minimal' },
  'crimson-binary-vignette-matrix': { algo: 'network-nodes', shader: 'studio-minimal' },
  'cobalt-radial-glow-grid': { algo: 'network-nodes', shader: 'studio-minimal' },
  'neon-speed-warp-rays': { algo: 'network-nodes', shader: 'studio-minimal' },

  // 3D Procedural & Shader Art
  'liquid-chrome-metallic': { algo: 'liquid-chrome', shader: 'brushed-anodized', shaderOnly: true },
  '3d-spheres-torus-forms': { algo: '3d-spheres', shader: 'raymarch-spheres', shaderOnly: true },
  'frosted-glass-refraction': { algo: 'flow-waves', shader: 'frosted-refraction', shaderOnly: true },
  '3d-isometric-architectural': { algo: '3d-structures', shader: 'architectural-editorial', shaderOnly: true },
  'volumetric-lighting-rays': { algo: 'light-rays', shader: 'volumetric-depth-fog', shaderOnly: true },
  '3d-terrain-elevation-mesh': { algo: 'topographic-elevation', shader: 'terrain-ridge', shaderOnly: true },
  '3d-studio-podiums': { algo: '3d-structures', shader: 'studio-podium', shaderOnly: true },
  'sculpted-velvet-silk-3d': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'chrome-mercury-metaballs': { algo: 'liquid-chrome', shader: 'raymarch-chrome', shaderOnly: true },

  // Glassmorphism, UI & SaaS Mesh
  'mesh-gradients-aurora': { algo: 'flow-waves', shader: 'mesh-atmospheric', shaderOnly: true },
  'bento-glass-panels': { algo: 'flow-waves', shader: 'mesh-atmospheric', shaderOnly: true },
  'soft-grain-gradient-ui': { algo: 'flow-waves', shader: 'mesh-atmospheric', shaderOnly: true },
  'dichroic-glass-cards': { algo: 'flow-waves', shader: 'iridescent-glass', shaderOnly: true },
  'clean-saas-hero-wave': { algo: 'flow-waves', shader: 'studio-minimal', shaderOnly: true },

  // Abstract & Geometric Art
  'low-poly-polygon': { algo: 'low-poly', shader: 'studio-minimal' },
  'voronoi-cellular': { algo: 'voronoi-patterns', shader: 'voronoi-caustic', shaderOnly: true },
  'tessellations-repeating': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'moire-interference': { algo: 'moire-patterns', shader: 'studio-minimal' },
  'minimalist-bauhaus': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'abstract-ribbons-swirls': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'retro-groovy-swirls': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'groovy-twisted-sunburst-rays': { algo: 'network-nodes', shader: 'studio-minimal' },
  'groovy-psychedelic-marble-waves': { algo: 'network-nodes', shader: 'studio-minimal' },
  'memphis-pop-geometry': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'op-art-checkerboard-warp': { algo: 'moire-patterns', shader: 'studio-minimal' },

  // Mathematical & Algorithmic Generative Art
  'fractals-self-similar': { algo: 'noise-patterns', shader: 'noise-ridge', shaderOnly: true },
  'perlin-simplex-noise': { algo: 'noise-patterns', shader: 'terrain-ridge', shaderOnly: true },
  'domain-warping-marble': { algo: 'noise-patterns', shader: 'noise-ridge', shaderOnly: true },
  'parametric-harmonic-curves': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'strange-attractors': { algo: 'particle-field', shader: 'mesh-atmospheric' },
  'phyllotaxis-sacred-geometry': { algo: 'concentric-patterns', shader: 'studio-minimal' },
  'sine-soundwaves-equalizers': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'delaunay-constellation-mesh': { algo: 'low-poly', shader: 'studio-minimal' },

  // Patterns, Textures & Surface Overlays
  'topographic-contour-lines': { algo: 'topographic-elevation', shader: 'studio-minimal' },
  'halftone-dots-print': { algo: 'halftone-matrix', shader: 'studio-minimal' },
  'crimson-side-halftone-waves': { algo: 'network-nodes', shader: 'studio-minimal' },
  'film-grain-paper-texture': { algo: 'noise-patterns', shader: 'surface-textures', shaderOnly: true },
  'stripes-chevrons-rhythms': { algo: 'moire-patterns', shader: 'studio-minimal' },
  'organic-botanical-patterns': { algo: 'seamless-patterns', shader: 'studio-minimal' },
  'seamless-line-patterns': { algo: 'seamless-patterns', shader: 'studio-minimal' },
  'surface-textures-materials': { algo: 'noise-patterns', shader: 'surface-textures', shaderOnly: true },
  'ribbed-gradient-bars': { algo: 'moire-patterns', shader: 'frosted-refraction', shaderOnly: true },
  'brushed-anodized-metal': { algo: 'liquid-chrome', shader: 'brushed-anodized', shaderOnly: true },
  'terrazzo-mineral-speckle': { algo: 'terrazzo-stone', shader: 'studio-minimal' },
  'badge-burst-shape-patterns': { algo: 'badge-shape-patterns', shader: 'studio-minimal' },

  // Commercial, Minimal & Editorial Backgrounds
  'minimal-corporate-backdrops': { algo: 'topographic-elevation', shader: 'architectural-editorial', shaderOnly: true },
  'pastel-soft-calm': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'luxury-dark-gold-editorial': { algo: 'liquid-chrome', shader: 'brushed-anodized', shaderOnly: true },
  'retro-synthwave-vintage': { algo: 'digital-grid', shader: 'volumetric-depth-fog', shaderOnly: true },
  'nature-sky-water-abstracts': { algo: 'flat-landscape', shader: 'terrain-ridge', shaderOnly: true },
  'flat-mountain-lake': { algo: 'flat-landscape', shader: 'studio-minimal' },
  'warm-travertine-plaster': { algo: 'noise-patterns', shader: 'architectural-editorial', shaderOnly: true },

  // Typography, Graphic & Editorial Systems
  'swiss-grid-editorial': { algo: 'geometric-patterns', shader: 'studio-minimal' },
  'minimalist-line-art-posters': { algo: 'topographic-elevation', shader: 'studio-minimal' },
  'halftone-pop-graphic': { algo: 'halftone-matrix', shader: 'studio-minimal' },
  'editorial-crosshair-grid': { algo: 'circuit-board', shader: 'studio-minimal' },

  // Atmospheric, Light & Optical Phenomena
  'caustics-water-light': { algo: 'voronoi-patterns', shader: 'caustics-prism', shaderOnly: true },
  'bokeh-light-orbs': { algo: 'particle-field', shader: 'volumetric-rays', shaderOnly: true },
  'prism-dispersion-iridescent': { algo: 'light-rays', shader: 'iridescent-glass', shaderOnly: true },
  'light-leaks-string-lights': { algo: 'light-rays', shader: 'optical-flares-lights', shaderOnly: true },
  'aurora-polar-curtains': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'cyan-cobalt-bokeh-leak': { algo: 'network-nodes', shader: 'studio-minimal' },
  'triple-cyan-anamorphic-bars': { algo: 'network-nodes', shader: 'studio-minimal' },
  'golden-corner-prism-leak': { algo: 'network-nodes', shader: 'studio-minimal' },
  'vertical-amber-beam-flare': { algo: 'network-nodes', shader: 'studio-minimal' },
  'crimson-amber-film-burn': { algo: 'network-nodes', shader: 'studio-minimal' },
  'solar-top-left-film-leak': { algo: 'network-nodes', shader: 'studio-minimal' },
  'golden-diagonal-silk-leak': { algo: 'network-nodes', shader: 'studio-minimal' },
  'crimson-amber-bokeh-orbs': { algo: 'network-nodes', shader: 'studio-minimal' },
  'mono-grain-arch-leak': { algo: 'network-nodes', shader: 'studio-minimal' },
  'mono-grain-prism-bloom': { algo: 'network-nodes', shader: 'studio-minimal' },
  'silver-diagonal-god-rays': { algo: 'network-nodes', shader: 'studio-minimal' },
  'golden-volumetric-dust-cone': { algo: 'network-nodes', shader: 'studio-minimal' },
  'tricolor-prism-grain-leak': { algo: 'network-nodes', shader: 'studio-minimal' },

  // Abstract Flow, Fluids & Physical Dynamics
  'curl-noise-smoke-ink': { algo: 'light-trails', shader: 'mesh-atmospheric' },
  'reaction-diffusion-turing': { algo: 'noise-patterns', shader: 'turing-monolith', shaderOnly: true },
  'pendulum-spirograph-harmonograph': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'cloth-wave-mesh-deformation': { algo: 'flow-waves', shader: 'curl-aurora', shaderOnly: true },
  'paper-cut-waves': { algo: 'paper-cut-waves', shader: 'studio-minimal' },
  'magnetic-ferrofluid-spikes': { algo: 'flow-waves', shader: 'mesh-atmospheric', shaderOnly: true },

  // Architectural, Structural & Spatial Layouts
  'brutalist-concrete-monolithic': { algo: '3d-structures', shader: 'architectural-editorial', shaderOnly: true },
  'grid-systems-blueprints-cad': { algo: 'circuit-board', shader: 'studio-minimal' },
  'perspective-tunnels-portals': { algo: 'digital-grid', shader: 'volumetric-depth-fog', shaderOnly: true },
  'arched-alcoves-louver-shadows': { algo: '3d-structures', shader: 'architectural-editorial', shaderOnly: true },

  // Legacy redirects for removed Space, Cosmos & Astronomy styles
  'deep-nebula-starfield': { algo: 'particle-field', shader: 'volumetric-depth-fog', shaderOnly: true },
  'planetary-eclipse-rings': { algo: 'particle-field', shader: 'volumetric-depth-fog', shaderOnly: true },
  'constellation-astrolabe': { algo: 'particle-field', shader: 'volumetric-depth-fog', shaderOnly: true },

  // Islamic, Heritage & Sacred Patterns
  'islamic-girih-star-lattice': { algo: 'sacred-islamic', shader: 'studio-minimal' },
  'japanese-seigaiha-asanoha': { algo: 'sacred-islamic', shader: 'studio-minimal' },
  'sacred-mandala-symmetry': { algo: 'seamless-patterns', shader: 'studio-minimal' },

  // E-Commerce, Product Stage & Packaging
  'cosmetic-pastel-pedestal': { algo: '3d-structures', shader: 'studio-podium', shaderOnly: true },
  'luxury-velvet-spotlight': { algo: '3d-structures', shader: 'studio-podium', shaderOnly: true },
  'sunlit-plaster-corner': { algo: '3d-structures', shader: 'architectural-editorial', shaderOnly: true },

  // Paper Craft, Origami & Tactile Relief
  'origami-folded-relief': { algo: 'origami-relief', shader: 'studio-minimal' },
  'embossed-paper-contours': { algo: 'paper-cut-waves', shader: 'studio-minimal' },
  'minimal-layered-arches': { algo: 'origami-relief', shader: 'studio-minimal' },

  // Legacy redirects for removed Neon, Synthwave & Cyberpunk styles
  'outrun-sun-perspective-grid': { algo: 'digital-grid', shader: 'volumetric-depth-fog', shaderOnly: true },
  'cyberpunk-neon-rain': { algo: 'digital-grid', shader: 'volumetric-depth-fog', shaderOnly: true },
  'vaporwave-pastel-grid': { algo: 'digital-grid', shader: 'volumetric-depth-fog', shaderOnly: true },

  // Hand-Drawn, Line & Tile Patterns (104 individual styles)
  ...Object.fromEntries(
    SIGNATURE_PATTERN_METAS.map((m) => [m.id, { algo: 'network-nodes' as BgAlgorithmId, shader: 'studio-minimal' as BgShaderStyle }])
  ),

  // Geometric & Moroccan Mosaic Tile Patterns
  ...Object.fromEntries(
    SIGNATURE_MOSAIC_METAS.map((m) => [m.id, { algo: 'network-nodes' as BgAlgorithmId, shader: 'studio-minimal' as BgShaderStyle }])
  ),

  // Bauhaus, 3D Isometric & Op-Art Patterns
  ...Object.fromEntries(
    SIGNATURE_BAUHAUS_METAS.map((m) => [m.id, { algo: 'network-nodes' as BgAlgorithmId, shader: 'studio-minimal' as BgShaderStyle }])
  ),

  // Cyber Circuit, Glowing Hex Cluster, Halftone Triangle & Mesh Patterns
  ...Object.fromEntries(
    SIGNATURE_CYBER_METAS.map((m) => [m.id, { algo: 'network-nodes' as BgAlgorithmId, shader: 'studio-minimal' as BgShaderStyle }])
  ),
};

const VALID_ALGO_SET = new Set<string>(ALL_ALGORITHMS);

// High-Demand Commercial Stock Pool dynamically covering ALL 85+ styles across all 16 categories
const TOP_PRIORITY_COMMERCIAL_STYLES = new Set<string>([
  'global-network-globe',
  'dotted-globe-wave-plexus',
  'closeup-matrix-globe-cage',
  'bottom-horizon-digital-globe',
  'dof-macro-wireframe-horizon',
  'right-cut-mesh-globe-plexus',
  'circuit-board-microchip',
  'digital-networks-nodes',
  '3d-studio-podiums',
  'cosmetic-pastel-pedestal',
  'minimalist-bauhaus',
  'seamless-line-patterns',
]);

const HIGH_PRIORITY_STYLES = new Set<string>([
  'mesh-gradients-aurora',
  '3d-studio-podiums',
  'cosmetic-pastel-pedestal',
  'global-network-globe',
  'dotted-globe-wave-plexus',
  'closeup-matrix-globe-cage',
  'bottom-horizon-digital-globe',
  'dof-macro-wireframe-horizon',
  'right-cut-mesh-globe-plexus',
  'circuit-board-microchip',
  'digital-networks-nodes',
  'ai-neural-topology',
  'pastel-soft-calm',
  'minimal-corporate-backdrops',
  'paper-cut-waves',
  'seamless-line-patterns',
  'luxury-dark-gold-editorial',
  'frosted-glass-refraction',
  'ribbed-gradient-bars',
  'prism-dispersion-iridescent',
  'liquid-chrome-metallic',
  '3d-spheres-torus-forms',
  'minimalist-bauhaus',
  'volumetric-lighting-rays',
  'caustics-water-light',
  'domain-warping-marble',
  'islamic-girih-star-lattice',
  'origami-folded-relief',
  'terrazzo-mineral-speckle',
  'light-leaks-string-lights',
  'cloth-wave-mesh-deformation',
  'surface-textures-materials',
  'topographic-contour-lines',
]);

const COMMERCIAL_STOCK_POOL: Array<{ styleId: string; weight: number }> = BG_TAXONOMY.flatMap(
  (category) =>
    category.styles.map((style) => ({
      styleId: style.id,
      // Balanced pool so Auto mode explores ALL categories & styles cleanly instead of
      // repeating the same ~13 globe/podium styles over and over.
      weight: TOP_PRIORITY_COMMERCIAL_STYLES.has(style.id)
        ? 4
        : HIGH_PRIORITY_STYLES.has(style.id)
          ? 3
          : isSignaturePatternStyle(style.id) || isSignatureMosaicStyle(style.id)
            ? 2
            : isSignatureBauhausStyle(style.id)
              ? 2
              : 3,
    }))
);

function pickWeightedCommercialStyle(rng: () => number): string {
  const total = COMMERCIAL_STOCK_POOL.reduce((acc, item) => acc + item.weight, 0);
  let r = rng() * total;
  for (const item of COMMERCIAL_STOCK_POOL) {
    r -= item.weight;
    if (r <= 0) return item.styleId;
  }
  return COMMERCIAL_STOCK_POOL[0].styleId;
}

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

const ALL_COMPOSITION_MODES: Exclude<CompositionMode, 'auto'>[] = [
  'diagonal-flow',
  'rule-of-thirds',
  'corner-light-burst',
  'minimal-negative-space',
  'macro-closeup',
  'low-angle-perspective',
];

const COMPOSITION_LABELS: Record<Exclude<CompositionMode, 'auto'>, string> = {
  'diagonal-flow': 'Diagonal Flow',
  'rule-of-thirds': 'Rule of Thirds',
  'corner-light-burst': 'Corner Light Burst',
  'minimal-negative-space': 'Negative Space',
  'macro-closeup': 'Macro Close-up',
  'low-angle-perspective': 'Low-Angle Perspective',
};

const CATEGORY_PURPOSE_LABELS: Record<string, string> = {
  'Technology, Digital & Cyber': 'SaaS & Tech Hero',
  '3D Procedural & Shader Art': 'Product & Brand Hero',
  'Glassmorphism, UI & SaaS Mesh': 'App UI & Web Backdrop',
  'Abstract & Geometric Art': 'Editorial & Campaign',
  'Mathematical & Algorithmic Generative Art': 'Fine Art & Print',
  'Patterns, Textures & Surface Overlays': 'Packaging & Texture',
  'Hand-Drawn, Line & Tile Patterns': 'Stationery & Textile',
  'Geometric & Moroccan Mosaic Tiles': 'Print & Tile Repeat',
  'Bauhaus, 3D Isometric & Op-Art': 'Poster & Brand Art',
  'Commercial, Minimal & Editorial Backgrounds': 'Keynote & Banner',
  'Typography, Graphic & Editorial Systems': 'Magazine & Layout',
  'Atmospheric, Light & Optical Phenomena': 'Beauty & Stage Light',
  'Abstract Flow, Fluids & Physical Dynamics': 'Motion & Creative Reel',
  'Architectural, Structural & Spatial Layouts': 'Architecture & Studio',
  'Islamic, Heritage & Sacred Patterns': 'Luxury & Heritage Print',
  'E-Commerce, Product Stage & Packaging': 'Product Showcase',
  'Paper Craft, Origami & Tactile Relief': 'Editorial & Craft',
};

const CLEAN_NO_HAZE_ALGOS = new Set<BgAlgorithmId>([
  'circuit-board',
  'digital-grid',
  'data-matrix',
  'geometric-patterns',
  'low-poly',
  'concentric-patterns',
  'seamless-patterns',
  'moire-patterns',
  'halftone-matrix',
  'isometric-architecture',
  'paper-cut-waves',
  'flat-landscape',
  'sacred-islamic',
  'terrazzo-stone',
  'origami-relief',
  'badge-shape-patterns',
]);

const SELF_OPAQUE_PROCEDURAL_ALGOS = new Set<BgAlgorithmId>([
  'paper-cut-waves',
  'origami-relief',
  'terrazzo-stone',
  'flat-landscape',
  'seamless-patterns',
  'sacred-islamic',
]);

const SELF_CONTAINED_SHADERS = new Set<BgShaderStyle>([
  'brushed-anodized',
  'iridescent-glass',
  'architectural-editorial',
  'terrain-ridge',
  'frosted-refraction',
  'caustics-prism',
  'volumetric-depth-fog',
  'volumetric-rays',
  'curl-aurora',
  'raymarch-spheres',
  'raymarch-chrome',
  'raymarch-torus',
  'turing-monolith',
  'voronoi-caustic',
  'noise-ridge',
  'studio-podium',
  'surface-textures',
  'optical-flares-lights',
]);

const BANNED_STYLE_IDS = new Set<string>([
  'organic-botanical-patterns',
  'planetary-eclipse-rings',
  'deep-nebula-starfield',
  'constellation-astrolabe',
  'outrun-sun-perspective-grid',
  'vaporwave-pastel-grid',
  'retro-synthwave-vintage',
  'cyberpunk-neon-rain',
  'perspective-tunnels-portals',
  'sacred-mandala-symmetry',
  'bento-glass-panels',
  'fractals-self-similar',
  'source-code-depth-layer',
  'retro-groovy-swirls',
  'memphis-pop-geometry',
  'parametric-harmonic-curves',
  'sine-soundwaves-equalizers',
  'pendulum-spirograph-harmonograph',
  'magnetic-ferrofluid-spikes',
]);

const BANNED_ALGOS = new Set<BgAlgorithmId>([
  'space-cosmos',
  'bento-glass',
  'synthwave-outrun',
  'fractal-art',
  'memphis-pop',
  'parametric-curves',
  'quantum-ferrofluid',
]);

const BANNED_SHADERS = new Set<BgShaderStyle>([
  'fractal-julia',
]);

function resolveComposition(
  params: TechBgParams,
  rng: () => number,
  intent: PromptIntent
): ResolvedComposition {
  const isAutoCategory = !params.category || params.category.startsWith('Auto');
  const userForcedCategory = !isAutoCategory ? params.category : null;
  const isAutoStyle =
    !params.styleSelection ||
    params.styleSelection === 'procedural-auto' ||
    params.styleSelection === 'ai-invention';

  let selectedStyle =
    !isAutoStyle && !BANNED_STYLE_IDS.has(params.styleSelection)
      ? findStyleById(params.styleSelection)
      : null;

  let resolvedCategory: CoreBgCategory =
    userForcedCategory ||
    selectedStyle?.category.name ||
    CORE_BG_CATEGORIES[0];

  // Auto Style selection: prioritize high-demand commercial stock when category is Auto,
  // or cleanly pick from user's chosen category when category is locked.
  if (!selectedStyle && params.algorithmOverride === 'auto') {
    if (isAutoCategory && !intent.hasPrompt) {
      const commercialStyleId = pickWeightedCommercialStyle(rng);
      const found = findStyleById(commercialStyleId);
      if (found) {
        selectedStyle = found;
        resolvedCategory = found.category.name;
      }
    } else {
      const catName =
        userForcedCategory ||
        CORE_BG_CATEGORIES[Math.floor(rng() * CORE_BG_CATEGORIES.length)];
      const catObj = BG_TAXONOMY.find((c) => c.name === catName);
      if (catObj && catObj.styles.length > 0) {
        const picked = catObj.styles[Math.floor(rng() * catObj.styles.length)];
        selectedStyle = { category: catObj, style: picked };
        resolvedCategory = catObj.name;
      }
    }
  }

  const styleId = selectedStyle?.style.id || 'procedural-auto';
  const spec = STYLE_TO_SPEC[styleId];
  const variantFloat = rng();

  let algorithmId: BgAlgorithmId;
  let shaderStyle: BgShaderStyle;
  let shaderOnly = false;
  let promptStyleLabel: string | null = null;

  if (params.algorithmOverride !== 'auto' && VALID_ALGO_SET.has(params.algorithmOverride)) {
    algorithmId = params.algorithmOverride;
    shaderStyle = DEFAULT_SHADER_BY_ALGO[algorithmId];
    if (!userForcedCategory && !selectedStyle) {
      resolvedCategory = findCategoryForAlgo(algorithmId);
    }
  } else if (intent.hasPrompt && isAutoStyle && intent.preferredShaders.length > 0) {
    shaderStyle = intent.preferredShaders[Math.floor(rng() * intent.preferredShaders.length)];
    algorithmId =
      intent.preferredAlgos.length > 0
        ? intent.preferredAlgos[Math.floor(rng() * intent.preferredAlgos.length)]
        : 'flow-waves';
    resolvedCategory = findCategoryForAlgo(algorithmId);

    if (shaderStyle === 'brushed-anodized') {
      shaderOnly = true;
      promptStyleLabel = 'Brushed Anodized Foil';
    } else if (shaderStyle === 'studio-podium') {
      shaderOnly = true;
      promptStyleLabel = '3D Studio Product Podium';
    } else if (shaderStyle === 'surface-textures') {
      shaderOnly = true;
      promptStyleLabel = 'Tactile Surface Texture';
    } else if (shaderStyle === 'optical-flares-lights') {
      shaderOnly = true;
      promptStyleLabel = 'Optical Light Leak & Flares';
    } else if (shaderStyle === 'iridescent-glass') {
      shaderOnly = true;
      promptStyleLabel = 'Iridescent Dichroic Glass';
    } else if (shaderStyle === 'architectural-editorial' || (shaderStyle === 'turing-monolith' && intent.architecturalLight)) {
      shaderOnly = true;
      promptStyleLabel = 'Architectural Shadow Play';
    } else if (shaderStyle === 'terrain-ridge') {
      shaderOnly = true;
      promptStyleLabel = 'Procedural Ridge Terrain';
    } else if (shaderStyle === 'volumetric-depth-fog' || shaderStyle === 'volumetric-rays') {
      shaderOnly = true;
      promptStyleLabel = 'Volumetric Depth Fog';
    } else if (shaderStyle === 'frosted-refraction') {
      shaderOnly = true;
      promptStyleLabel = 'Frosted Glass Refraction';
    } else if (shaderStyle === 'raymarch-chrome' || shaderStyle === 'raymarch-spheres' || shaderStyle === 'raymarch-torus') {
      shaderOnly = true;
    } else if (shaderStyle === 'curl-aurora') {
      shaderOnly = true;
      promptStyleLabel = intent.warmStone ? 'Sculpted Cream Silk' : 'Sculpted Liquid Silk';
    } else if (algorithmId === 'paper-cut-waves' || algorithmId === 'seamless-patterns' || algorithmId === 'flat-landscape') {
      shaderOnly = false;
    }
  } else if (spec) {
    algorithmId = spec.algo;
    shaderStyle = spec.shader;
    shaderOnly = Boolean(spec.shaderOnly);

    // Strictly faithful multi-variant sub-engines within each pure style family (zero unrelated mismatches)
    if (styleId === '3d-spheres-torus-forms') {
      if (variantFloat > 0.55) {
        algorithmId = '3d-torus';
        shaderStyle = 'raymarch-torus';
      } else {
        algorithmId = '3d-spheres';
        shaderStyle = 'raymarch-spheres';
      }
      shaderOnly = true;
    } else if (styleId === '3d-studio-podiums' || styleId === 'cosmetic-pastel-pedestal' || styleId === 'luxury-velvet-spotlight') {
      shaderStyle = 'studio-podium';
      shaderOnly = true;
    } else if (styleId === 'chrome-mercury-metaballs') {
      shaderStyle = 'raymarch-chrome';
      shaderOnly = true;
    } else if (styleId === 'brushed-anodized-metal') {
      shaderStyle = 'brushed-anodized';
      shaderOnly = true;
    } else if (styleId === 'dichroic-glass-cards') {
      shaderStyle = 'iridescent-glass';
      shaderOnly = true;
    } else if (styleId === 'soft-grain-gradient-ui' || styleId === 'clean-saas-hero-wave') {
      shaderStyle = styleId === 'clean-saas-hero-wave' ? 'studio-minimal' : 'mesh-atmospheric';
      shaderOnly = true;
    } else if (styleId === 'warm-travertine-plaster' || styleId === 'arched-alcoves-louver-shadows' || styleId === 'sunlit-plaster-corner') {
      shaderStyle = 'architectural-editorial';
      shaderOnly = true;
    } else if (styleId === 'surface-textures-materials' || styleId === 'film-grain-paper-texture') {
      shaderStyle = 'surface-textures';
      shaderOnly = true;
    } else if (styleId === 'light-leaks-string-lights') {
      shaderStyle = 'optical-flares-lights';
      shaderOnly = true;
    } else if (
      styleId === 'paper-cut-waves' ||
      styleId === 'embossed-paper-contours' ||
      styleId === 'seamless-line-patterns' ||
      styleId === 'tech-product-pedestal' ||
      styleId === 'global-network-globe' ||
      isSignatureGlobeStyle(styleId) ||
      isSignatureTechStyle(styleId) ||
      isSignatureLightStyle(styleId) ||
      isSignaturePatternStyle(styleId) ||
      isSignatureMosaicStyle(styleId) ||
      isSignatureBauhausStyle(styleId) ||
      isSignatureCyberStyle(styleId) ||
      styleId === 'holographic-hud-rings' ||
      styleId === 'flat-mountain-lake' ||
      styleId === 'islamic-girih-star-lattice' ||
      styleId === 'japanese-seigaiha-asanoha' ||
      styleId === 'terrazzo-mineral-speckle' ||
      styleId === 'origami-folded-relief' ||
      styleId === 'minimal-layered-arches' ||
      styleId === 'quantum-computing-lattice' ||
      styleId === 'badge-burst-shape-patterns'
    ) {
      shaderOnly = false;
    } else if (styleId === 'ribbed-gradient-bars') {
      shaderStyle = 'frosted-refraction';
      shaderOnly = true;
    } else if (styleId === 'liquid-chrome-metallic') {
      shaderStyle = variantFloat < 0.5 ? 'raymarch-chrome' : 'brushed-anodized';
      shaderOnly = true;
    } else if (styleId === 'frosted-glass-refraction') {
      shaderStyle = variantFloat < 0.65 ? 'frosted-refraction' : 'iridescent-glass';
      shaderOnly = true;
    } else if (styleId === 'prism-dispersion-iridescent') {
      shaderStyle = variantFloat < 0.65 ? 'iridescent-glass' : 'caustics-prism';
      shaderOnly = true;
    } else if (styleId === 'caustics-water-light') {
      shaderStyle = 'caustics-prism';
      shaderOnly = true;
    } else if (styleId === 'volumetric-lighting-rays') {
      shaderStyle = variantFloat < 0.55 ? 'volumetric-depth-fog' : 'volumetric-rays';
      shaderOnly = true;
    } else if (styleId === 'minimal-corporate-backdrops') {
      shaderStyle = variantFloat < 0.55 ? 'architectural-editorial' : 'studio-minimal';
      shaderOnly = true;
    } else if (styleId === 'luxury-dark-gold-editorial') {
      if (variantFloat < 0.36) {
        shaderStyle = 'brushed-anodized';
      } else if (variantFloat < 0.68) {
        algorithmId = '3d-spheres';
        shaderStyle = 'raymarch-spheres';
      } else {
        shaderStyle = 'curl-aurora';
      }
      shaderOnly = true;
    } else if (styleId === 'brutalist-concrete-monolithic' || styleId === '3d-isometric-architectural') {
      shaderStyle = variantFloat < 0.65 ? 'architectural-editorial' : 'turing-monolith';
      shaderOnly = true;
    } else if (styleId === '3d-terrain-elevation-mesh') {
      if (variantFloat < 0.48) {
        shaderStyle = 'terrain-ridge';
        shaderOnly = true;
      } else {
        algorithmId = 'digital-grid';
        shaderStyle = 'studio-minimal';
        shaderOnly = false;
      }
    } else if (styleId === 'nature-sky-water-abstracts') {
      if (variantFloat < 0.45) {
        algorithmId = 'flat-landscape';
        shaderStyle = 'studio-minimal';
        shaderOnly = false;
      } else if (variantFloat < 0.72) {
        shaderStyle = 'volumetric-depth-fog';
        shaderOnly = true;
      } else {
        shaderStyle = 'terrain-ridge';
        shaderOnly = true;
      }
    } else if (styleId === 'mesh-gradients-aurora') {
      shaderStyle = variantFloat < 0.52 ? 'mesh-atmospheric' : 'curl-aurora';
      shaderOnly = true;
    } else if (styleId === 'pastel-soft-calm') {
      if (variantFloat < 0.42) {
        shaderStyle = 'mesh-atmospheric';
        shaderOnly = true;
      } else if (variantFloat < 0.74) {
        shaderStyle = 'studio-minimal';
        shaderOnly = true;
      } else {
        algorithmId = 'flow-waves';
        shaderStyle = 'studio-minimal';
        shaderOnly = false;
      }
    } else if (styleId === 'cloth-wave-mesh-deformation') {
      if (variantFloat < 0.56) {
        algorithmId = 'flow-waves';
        shaderStyle = 'studio-minimal';
        shaderOnly = false;
      } else {
        shaderStyle = 'curl-aurora';
        shaderOnly = true;
      }
    } else if (styleId === 'sculpted-velvet-silk-3d' || styleId === 'aurora-polar-curtains') {
      shaderStyle = 'curl-aurora';
      shaderOnly = true;
    } else if (styleId === 'abstract-ribbons-swirls') {
      if (variantFloat < 0.58) {
        shaderStyle = 'curl-aurora';
        shaderOnly = true;
      } else {
        algorithmId = 'flow-waves';
        shaderStyle = 'studio-minimal';
        shaderOnly = false;
      }
    }
  } else if (CATEGORY_FALLBACK_ALGOS[resolvedCategory]) {
    const allowedAlgos = CATEGORY_FALLBACK_ALGOS[resolvedCategory];
    algorithmId = allowedAlgos[Math.floor(rng() * allowedAlgos.length)];
    shaderStyle = DEFAULT_SHADER_BY_ALGO[algorithmId];
  } else {
    algorithmId = ALL_ALGORITHMS[Math.floor(rng() * ALL_ALGORITHMS.length)];
    shaderStyle = DEFAULT_SHADER_BY_ALGO[algorithmId];
  }

  // Defense-in-depth: never emit banned styles, algorithms, or shaders even for legacy seeds/overrides
  if (BANNED_ALGOS.has(algorithmId)) {
    if (algorithmId === 'bento-glass') {
      algorithmId = 'flow-waves';
      shaderStyle = 'iridescent-glass';
    } else if (algorithmId === 'fractal-art') {
      algorithmId = 'noise-patterns';
      shaderStyle = 'noise-ridge';
    } else if (algorithmId === 'memphis-pop') {
      algorithmId = 'geometric-patterns';
      shaderStyle = 'architectural-editorial';
    } else if (algorithmId === 'parametric-curves') {
      algorithmId = 'flow-waves';
      shaderStyle = 'curl-aurora';
    } else if (algorithmId === 'quantum-ferrofluid') {
      algorithmId = 'flow-waves';
      shaderStyle = 'mesh-atmospheric';
    } else {
      algorithmId = 'digital-grid';
      shaderStyle = 'volumetric-depth-fog';
    }
    shaderOnly = true;
  }
  if (BANNED_SHADERS.has(shaderStyle)) {
    shaderStyle = 'noise-ridge';
    shaderOnly = true;
  }

  // Strictly ZERO random secondary overlay stacking so every background stays clean, focused, and faithful
  const secondaryAlgorithmId: BgAlgorithmId | null = null;
  const secondaryOpacity = 0;

  const isCopySpaceTechStyle =
    styleId === 'global-network-globe' ||
    styleId === 'circuit-board-microchip' ||
    styleId === 'digital-networks-nodes' ||
    styleId === 'ai-neural-topology';

  // Dynamic Composition & Camera Director (breaks centered template look cleanly)
  const isUserExplicitComp = Boolean(params.compositionMode && params.compositionMode !== 'auto');
  const compositionMode: Exclude<CompositionMode, 'auto'> = isUserExplicitComp
    ? (params.compositionMode as Exclude<CompositionMode, 'auto'>)
    : intent.preferredComposition ||
      (isCopySpaceTechStyle && rng() < 0.36
        ? rng() < 0.6
          ? 'minimal-negative-space'
          : 'rule-of-thirds'
        : ALL_COMPOSITION_MODES[Math.floor(rng() * ALL_COMPOSITION_MODES.length)]);

  let baseFocalX = 0.65;
  let baseFocalY = 0.42;
  let negSpaceAxis: [number, number] = [1.0, 0.2];
  let negSpaceWeight = 0;
  let macroZoom = 1.0;
  let angleMin = 0;
  let angleSpan = 360;

  if (compositionMode === 'diagonal-flow') {
    const topLeftStart = rng() > 0.5;
    baseFocalX = topLeftStart ? 0.2 + rng() * 0.16 : 0.64 + rng() * 0.16;
    baseFocalY = topLeftStart ? 0.2 + rng() * 0.16 : 0.62 + rng() * 0.16;
    angleMin = topLeftStart ? 26 : 206;
    angleSpan = 42;
  } else if (compositionMode === 'rule-of-thirds') {
    const colThird = rng() > 0.5 ? 0.333 : 0.667;
    const rowThird = rng() > 0.5 ? 0.333 : 0.667;
    baseFocalX = colThird + (rng() - 0.5) * 0.08;
    baseFocalY = rowThird + (rng() - 0.5) * 0.08;
  } else if (compositionMode === 'corner-light-burst') {
    const rightSide = rng() > 0.5;
    const bottomSide = rng() > 0.5;
    baseFocalX = rightSide ? 0.8 + rng() * 0.1 : 0.1 + rng() * 0.1;
    baseFocalY = bottomSide ? 0.78 + rng() * 0.1 : 0.12 + rng() * 0.1;
  } else if (compositionMode === 'minimal-negative-space') {
    const heroOnRight = rng() > 0.45;
    baseFocalX = heroOnRight ? 0.76 + rng() * 0.09 : 0.15 + rng() * 0.09;
    baseFocalY = 0.28 + rng() * 0.42;
    negSpaceAxis = heroOnRight ? [-0.96, (rng() - 0.5) * 0.36] : [0.96, (rng() - 0.5) * 0.36];
    negSpaceWeight = 0.94;
  } else if (compositionMode === 'macro-closeup') {
    baseFocalX = rng() > 0.5 ? 0.34 + rng() * 0.12 : 0.54 + rng() * 0.12;
    baseFocalY = rng() > 0.5 ? 0.34 + rng() * 0.12 : 0.54 + rng() * 0.12;
    macroZoom = 0.54 + rng() * 0.16;
  } else if (compositionMode === 'low-angle-perspective') {
    baseFocalX = 0.3 + rng() * 0.4;
    baseFocalY = 0.68 + rng() * 0.12;
    angleMin = 235;
    angleSpan = 70;
  }

  // Only apply signature default globe focal anchors when Camera Framing is Auto;
  // when the user explicitly selects a framing mode, honor it fully.
  if (!isUserExplicitComp) {
    if (styleId === 'dotted-globe-wave-plexus') {
      baseFocalX = 0.34 + (rng() - 0.5) * 0.08;
      baseFocalY = 0.51 + (rng() - 0.5) * 0.08;
    } else if (styleId === 'closeup-matrix-globe-cage') {
      baseFocalX = 0.16 + (rng() - 0.5) * 0.08;
      baseFocalY = 0.74 + (rng() - 0.5) * 0.06;
    } else if (styleId === 'bottom-horizon-digital-globe') {
      baseFocalX = 0.5 + (rng() - 0.5) * 0.12;
      baseFocalY = 0.82 + (rng() - 0.5) * 0.04;
    } else if (styleId === 'dof-macro-wireframe-horizon') {
      baseFocalX = 0.5 + (rng() - 0.5) * 0.12;
      baseFocalY = 0.56 + (rng() - 0.5) * 0.08;
    } else if (styleId === 'right-cut-mesh-globe-plexus') {
      baseFocalX = 0.86 + (rng() - 0.5) * 0.05;
      baseFocalY = 0.51 + (rng() - 0.5) * 0.08;
    }
  }

  const focalX = clamp(baseFocalX + (params.offsetX || 0) / 220, 0.08, 0.92);
  const focalY = clamp(baseFocalY + (params.offsetY || 0) / 220, 0.08, 0.92);

  const baseAngleDeg = Math.round(angleMin + rng() * angleSpan);
  const lightAngle = (((baseAngleDeg + params.rotation) % 360) * Math.PI) / 180;

  const macroMult = compositionMode === 'macro-closeup' ? 1.38 : 1.0;
  const geometryScale = clamp((params.scale / 100) * macroMult, 0.35, 2.6);

  const styleName = promptStyleLabel || selectedStyle?.style.name || formatAlgoLabel(algorithmId);
  const supportsTransparency = selectedStyle
    ? selectedStyle.style.supportsTransparency
    : TRANSPARENT_CAPABLE[algorithmId];

  let normalizedVariant = variantFloat;
  if (styleId === 'reaction-diffusion-turing') {
    normalizedVariant = variantFloat * 0.44;
  } else if (styleId === 'ribbed-gradient-bars') {
    normalizedVariant = 0.62 + variantFloat * 0.36;
  } else if (styleId === 'frosted-glass-refraction') {
    normalizedVariant = variantFloat * 0.54;
  } else if (styleId === 'domain-warping-marble') {
    normalizedVariant = variantFloat * 0.48;
  } else if (
    styleId === 'brutalist-concrete-monolithic' ||
    styleId === '3d-isometric-architectural' ||
    (shaderStyle === 'turing-monolith' && (intent.architecturalLight || styleId !== 'reaction-diffusion-turing'))
  ) {
    normalizedVariant = 0.56 + variantFloat * 0.42;
  } else if (
    styleId === 'cloth-wave-mesh-deformation' ||
    styleId === 'abstract-ribbons-swirls' ||
    styleId === 'sculpted-velvet-silk-3d' ||
    (intent.hasPrompt && intent.preferredShaders.includes('curl-aurora'))
  ) {
    normalizedVariant = 0.5 + variantFloat * 0.48;
  } else if (styleId === 'aurora-polar-curtains') {
    normalizedVariant = variantFloat * 0.38;
  } else if (styleId === 'mesh-gradients-aurora' || styleId === 'pastel-soft-calm') {
    normalizedVariant = variantFloat;
  }

  const resolvedBadgeShape =
    algorithmId === 'badge-shape-patterns'
      ? resolveBadgeShapeByIdOrIndex(
          params.badgeShapeId && params.badgeShapeId !== 'auto'
            ? params.badgeShapeId
            : hashSeed(`${params.seed}|badge-shape`) % BADGE_SHAPES.length
        )
      : undefined;

  const purposeTag = CATEGORY_PURPOSE_LABELS[resolvedCategory];
  const conceptTitle = resolvedBadgeShape
    ? `${COMPOSITION_LABELS[compositionMode]} · ${resolvedBadgeShape.label}${purposeTag ? ` · ${purposeTag}` : ''}`
    : `${COMPOSITION_LABELS[compositionMode]} · ${styleName}${purposeTag ? ` · ${purposeTag}` : ''}`;

  return {
    resolvedCategory,
    styleId,
    styleName,
    algorithmId,
    secondaryAlgorithmId,
    secondaryOpacity,
    shaderStyle,
    shaderOnly,
    compositionMode,
    focalPoint: [focalX, focalY],
    negSpaceAxis,
    negSpaceWeight,
    macroZoom,
    lightAngle,
    geometryScale,
    variantFloat: normalizedVariant,
    conceptTitle,
    supportsTransparency,
    badgeShapeId: resolvedBadgeShape?.id,
  };
}

// ============================================================================
// Layer 2: Clean Directional Atmosphere (Only on basic vector backdrops)
// ============================================================================

function shouldSkipOverlayHaze(s: DrawState): boolean {
  const { comp, palette } = s;
  return (
    s.transparent ||
    comp.shaderOnly ||
    SELF_CONTAINED_SHADERS.has(comp.shaderStyle) ||
    palette.isLight ||
    CLEAN_NO_HAZE_ALGOS.has(comp.algorithmId) ||
    isSignaturePatternStyle(comp.styleId) ||
    isSignatureMosaicStyle(comp.styleId) ||
    isSignatureBauhausStyle(comp.styleId) ||
    isSignatureLightStyle(comp.styleId) ||
    isSignatureCyberStyle(comp.styleId)
  );
}

function renderVolumetricAtmosphere(s: DrawState) {
  const { ctx, w, h, palette, comp, glow, depth } = s;
  if (glow < 0.1 || shouldSkipOverlayHaze(s)) return;

  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const bloomR = Math.max(w, h) * (0.4 + depth * 0.22);
  const bloom = ctx.createRadialGradient(fx, fy, 0, fx, fy, bloomR);
  bloom.addColorStop(0, rgb01ToCss(palette.highlight, 0.065 + glow * 0.1));
  bloom.addColorStop(0.34, rgb01ToCss(palette.accent, 0.045 + glow * 0.08));
  bloom.addColorStop(0.72, rgb01ToCss(palette.primary, 0.02 + depth * 0.04));
  bloom.addColorStop(1, rgb01ToCss(palette.base, 0));
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function renderMaterialFinishLayer(s: DrawState) {
  const { ctx, w, h, palette, comp, depth, glow } = s;
  if (depth < 0.1 || shouldSkipOverlayHaze(s)) return;

  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];
  const span = Math.max(w, h) * 0.72;
  const dx = Math.cos(comp.lightAngle) * span;
  const dy = Math.sin(comp.lightAngle) * span;

  ctx.save();
  const specAlpha = 0.05 * (0.45 + glow * 0.55);
  const specGrad = ctx.createLinearGradient(fx - dx * 0.5, fy - dy * 0.5, fx + dx * 0.5, fy + dy * 0.5);
  specGrad.addColorStop(0, rgb01ToCss(palette.highlight, 0));
  specGrad.addColorStop(0.46, rgb01ToCss(palette.highlight, specAlpha));
  specGrad.addColorStop(0.6, rgb01ToCss(palette.accent, specAlpha * 0.4));
  specGrad.addColorStop(1, rgb01ToCss(palette.base, 0));
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = specGrad;
  ctx.fillRect(0, 0, w, h);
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
  customColorActive?: boolean;
}

const COMPLEXITY_MULT: Record<ComplexityLevel, number> = {
  Minimal: 0.55,
  Balanced: 0.9,
  Detailed: 1.25,
  'Ultra Detailed': 1.65,
};

// 1A. Multi-Layer Precision Circuit Board, Hexagon Tech, CAD Blueprint & Iso Hex Peaks
function renderCircuitBoard(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, compMult, lineScale, geoScale, comp } = s;
  const isCadBlueprint = comp.styleId === 'grid-systems-blueprints-cad';
  const inkCol = getContrastInk(palette);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dedicated Mode: Kinetic Crosshair & Editorial Magazine Grid
  if (comp.styleId === 'editorial-crosshair-grid') {
    const cols = clamp(Math.round((4 + density * 6) / geoScale), 3, 12);
    const rows = clamp(Math.round(cols * (h / w)), 2, 10);
    const marginX = w * 0.065;
    const marginY = h * 0.065;
    const gridW = w - marginX * 2;
    const gridH = h - marginY * 2;
    const cellW = gridW / cols;
    const cellH = gridH / rows;

    // Outer framing margin box
    ctx.strokeStyle = rgb01ToCss(inkCol, 0.24 + glow * 0.16);
    ctx.lineWidth = Math.max(0.85, s.scale * 1.15 * lineScale);
    ctx.strokeRect(marginX, marginY, gridW, gridH);

    // Subtle hairline grid
    ctx.strokeStyle = rgb01ToCss(palette.secondary, 0.16 + depth * 0.12);
    ctx.lineWidth = Math.max(0.55, s.scale * 0.75 * lineScale);
    for (let c = 1; c < cols; c++) {
      const gx = marginX + c * cellW;
      ctx.beginPath();
      ctx.moveTo(gx, marginY);
      ctx.lineTo(gx, marginY + gridH);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const gy = marginY + r * cellH;
      ctx.beginPath();
      ctx.moveTo(marginX, gy);
      ctx.lineTo(marginX + gridW, gy);
      ctx.stroke();
    }

    // Precision registration crosshairs at intersections
    const crossArm = Math.max(6, minDim * 0.014 * geoScale);
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const cx = marginX + c * cellW;
        const cy = marginY + r * cellH;
        const isFocal = rng() < 0.22;
        ctx.strokeStyle = rgb01ToCss(isFocal ? palette.accent : inkCol, isFocal ? 0.85 : 0.42);
        ctx.lineWidth = Math.max(0.9, s.scale * (isFocal ? 1.5 : 1.0) * lineScale);
        ctx.beginPath();
        ctx.moveTo(cx - crossArm, cy);
        ctx.lineTo(cx + crossArm, cy);
        ctx.moveTo(cx, cy - crossArm);
        ctx.lineTo(cx, cy + crossArm);
        ctx.stroke();

        if (isFocal) {
          ctx.beginPath();
          ctx.arc(cx, cy, crossArm * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Accent editorial modular frame
    const blockC = Math.floor(rng() * Math.max(1, cols - 1));
    const blockR = Math.floor(rng() * Math.max(1, rows - 1));
    const bx = marginX + blockC * cellW;
    const by = marginY + blockR * cellH;
    const bw = cellW * Math.min(2, cols - blockC);
    const bh = cellH * Math.min(2, rows - blockR);
    ctx.fillStyle = rgb01ToCss(palette.accent, 0.08 + glow * 0.08);
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = rgb01ToCss(palette.accent, 0.72);
    ctx.lineWidth = Math.max(1.2, s.scale * 1.6 * lineScale);
    ctx.strokeRect(bx, by, bw, bh);

    ctx.restore();
    return;
  }

  const copySpaceVisibility = (px: number, py: number): number => {
    const heroOnRight = comp.focalPoint[0] >= 0.45;
    const uSide = heroOnRight ? px / w : 1 - px / w;
    if (comp.compositionMode === 'minimal-negative-space' || comp.styleId === 'circuit-board-microchip') {
      return clamp((uSide - 0.34) / 0.3, 0, 1);
    }
    if (comp.compositionMode === 'rule-of-thirds') {
      const dist = Math.hypot(px / w - comp.focalPoint[0], py / h - comp.focalPoint[1]);
      return clamp(1.18 - dist * 1.15, 0.12, 1);
    }
    return 1;
  };

  // Special Mode A: Clean Isometric Hex-Cube Lattice Silhouette with Crisp Micro-Starburst Vertices & Open Copy Space
  if (!isCadBlueprint && comp.styleId === 'circuit-board-microchip' && comp.variantFloat < 0.34) {
    const stepR = minDim * (0.048 - density * 0.012) * geoScale;
    const dx = stepR * 1.73205;
    const dy = stepR * 1.5;
    const cols = Math.ceil(w / dx) + 2;
    const rows = Math.ceil(h / dy) + 2;
    const heroOnRight = comp.focalPoint[0] >= 0.45;

    const verts: Array<{ x: number; y: number; lum: number }> = [];
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    for (let r = 0; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
        const cy = r * dy;
        const u = cx / w;
        const sideU = heroOnRight ? u : 1 - u;
        const ridgeTop = 0.24 + 0.2 * Math.sin(u * 3.8 + s.seedFloat) + (1 - sideU) * 0.38;
        const vNorm = cy / h;
        const vis = clamp((vNorm - ridgeTop) / 0.24, 0, 1) * clamp((sideU - 0.14) / 0.28, 0, 1);
        if (vis <= 0.04) continue;

        const pts: Array<[number, number]> = [];
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k + Math.PI / 6;
          pts.push([cx + Math.cos(ang) * stepR, cy + Math.sin(ang) * stepR]);
        }

        ctx.strokeStyle = rgb01ToCss(
          palette.isLight ? palette.primary : palette.accent,
          vis * (palette.isLight ? 0.32 + depth * 0.22 : 0.22 + glow * 0.34)
        );
        ctx.lineWidth = Math.max(0.65, s.scale * 0.92 * lineScale);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < 6; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.closePath();
        for (let k = 0; k < 6; k += 2) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(pts[k][0], pts[k][1]);
        }
        ctx.stroke();

        if (rng() < 0.3) {
          verts.push({ x: cx, y: cy, lum: vis });
        }
        for (let k = 0; k < 6; k += 2) {
          if (rng() < 0.08) verts.push({ x: pts[k][0], y: pts[k][1], lum: vis });
        }
      }
    }

    for (let i = 0; i < verts.length; i++) {
      const vt = verts[i];
      const isStar = i % 7 === 0;
      const r = Math.max(1.3, s.scale * (isStar ? 2.5 : 1.65) * lineScale);
      if (isStar && glow > 0.18 && !palette.isLight) {
        const starR = r * 3.0;
        const sg = ctx.createRadialGradient(vt.x, vt.y, 0, vt.x, vt.y, starR);
        sg.addColorStop(0, rgb01ToCss(inkCol, vt.lum * 0.78));
        sg.addColorStop(0.35, rgb01ToCss(palette.accent, vt.lum * 0.32 * glow));
        sg.addColorStop(1, rgb01ToCss(palette.base, 0));
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(vt.x, vt.y, starR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = rgb01ToCss(inkCol, vt.lum * 0.72);
        ctx.lineWidth = Math.max(0.75, s.scale * 0.95);
        ctx.beginPath();
        ctx.moveTo(vt.x - starR * 0.75, vt.y);
        ctx.lineTo(vt.x + starR * 0.75, vt.y);
        ctx.moveTo(vt.x, vt.y - starR * 0.75);
        ctx.lineTo(vt.x, vt.y + starR * 0.75);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(vt.x, vt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(isStar ? inkCol : palette.accent, vt.lum * 0.86);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Special Mode B: Clean Dark & Light Fading Isometric Hex-Cube Network with Clear Copy Space
  if (!isCadBlueprint && comp.styleId === 'circuit-board-microchip' && comp.variantFloat >= 0.67) {
    const stepR = minDim * (0.048 - density * 0.013) * geoScale;
    const dx = stepR * 1.73205;
    const dy = stepR * 1.5;
    const cols = Math.ceil(w / dx) + 2;
    const rows = Math.ceil(h / dy) + 2;
    const focusOnRight = comp.focalPoint[0] >= 0.45;
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
        const cy = r * dy;
        const sideU = focusOnRight ? cx / w : 1 - cx / w;
        const fade = clamp((sideU - 0.34) / 0.34, 0, 1);
        if (fade < 0.05) continue;

        const pts: Array<[number, number]> = [];
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k + Math.PI / 6;
          pts.push([cx + Math.cos(ang) * stepR, cy + Math.sin(ang) * stepR]);
        }

        ctx.strokeStyle = rgb01ToCss(
          palette.isLight ? palette.primary : palette.accent,
          fade * (palette.isLight ? 0.3 + depth * 0.24 : 0.24 + glow * 0.32)
        );
        ctx.lineWidth = Math.max(0.7, s.scale * 0.98 * lineScale);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < 6; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.closePath();
        for (let k = 0; k < 6; k += 2) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(pts[k][0], pts[k][1]);
        }
        ctx.stroke();

        if (rng() < 0.36) {
          ctx.fillStyle = rgb01ToCss(palette.isLight ? palette.accent : inkCol, fade * 0.72);
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(1.4, s.scale * 2.0 * lineScale), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  // Special Mode C: Clean Hexagon Hubs & 45° Circuit Traces Confined to Hero Zone (Clean Copy Space Reserved)
  if (!isCadBlueprint && comp.styleId === 'circuit-board-microchip' && comp.variantFloat < 0.67 && comp.variantFloat >= 0.48) {
    const focusRight = comp.focalPoint[0] >= 0.42;
    const hexClusters = Math.round((6 + density * 6) * compMult);
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    for (let i = 0; i < hexClusters; i++) {
      const t = i / Math.max(1, hexClusters - 1);
      const hx = focusRight ? w * (0.52 + rng() * 0.4) : w * (0.08 + rng() * 0.4);
      const hy = h * (0.14 + Math.pow(rng(), 0.75) * 0.74);
      const hr = minDim * (0.036 + rng() * 0.055) * geoScale;
      const isDouble = rng() < 0.6;

      const drawHexPath = (rad: number) => {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const px = hx + Math.cos(ang) * rad;
          const py = hy + Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      drawHexPath(hr * 0.56);
      ctx.fillStyle = rgb01ToCss(palette.primary, (palette.isLight ? 0.18 : 0.34) + t * 0.16);
      ctx.fill();

      drawHexPath(hr);
      ctx.strokeStyle = rgb01ToCss(palette.accent, 0.38 + glow * 0.3);
      ctx.lineWidth = Math.max(0.8, s.scale * 1.15 * lineScale);
      ctx.stroke();

      if (isDouble) {
        drawHexPath(hr * 0.8);
        ctx.strokeStyle = rgb01ToCss(inkCol, 0.34 + glow * 0.28);
        ctx.lineWidth = Math.max(0.7, s.scale * 0.9 * lineScale);
        ctx.stroke();
      }

      // Bounded 45° + horizontal trace keeping copy-space clear
      const dir = focusRight ? -1 : 1;
      const bendLen = minDim * (0.04 + rng() * 0.07) * geoScale;
      const tailLen = minDim * (0.07 + rng() * 0.11) * geoScale;
      const bx = hx + dir * hr;
      const by = hy;
      const mx = bx + dir * bendLen * 0.707;
      const my = by + (rng() > 0.5 ? 1 : -1) * bendLen * 0.707;
      const ex = focusRight ? Math.max(w * 0.42, mx + dir * tailLen) : Math.min(w * 0.58, mx + dir * tailLen);
      const ey = my;

      ctx.strokeStyle = rgb01ToCss(palette.accent, 0.42 + glow * 0.34);
      ctx.lineWidth = Math.max(0.8, s.scale * 1.15 * lineScale);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const endR = Math.max(2.0, s.scale * 3.1 * lineScale);
      if (glow > 0.22 && !palette.isLight) {
        const rg = ctx.createRadialGradient(ex, ey, 0, ex, ey, endR * 2.4);
        rg.addColorStop(0, rgb01ToCss(inkCol, 0.52 * glow));
        rg.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(ex, ey, endR * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = rgb01ToCss(inkCol, 0.88);
      ctx.beginPath();
      ctx.arc(ex, ey, endR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgb01ToCss(palette.accent, 0.65);
      ctx.lineWidth = Math.max(0.75, s.scale * 1.0 * lineScale);
      ctx.beginPath();
      ctx.arc(ex, ey, endR * 1.75, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const step = (minDim / Math.round(20 + density * 18)) * geoScale;
  const count = Math.round((34 + density * 44) * compMult);
  const cols = Math.max(1, Math.floor(w / step));
  const rows = Math.max(1, Math.floor(h / step));

  // Depth Layer A: CAD Architectural Blueprint (Variant 1: Glowing Translucent Tiles, Variant 2: Dotted/Dashed Grid + Center Spotlight)
  if (isCadBlueprint) {
    if (comp.variantFloat >= 0.5) {
      const tileSize = step * 1.85;
      const gCols = Math.ceil(w / tileSize) + 1;
      const gRows = Math.ceil(h / tileSize) + 1;
      for (let r = 0; r < gRows; r++) {
        for (let c = 0; c < gCols; c++) {
          const x = c * tileSize;
          const y = r * tileSize;
          const dFocal = Math.hypot((x + tileSize * 0.5) / w - comp.focalPoint[0], (y + tileSize * 0.5) / h - comp.focalPoint[1]);
          const lit = clamp(1.1 - dFocal * 1.35, 0, 1);
          if (rng() < 0.24) {
            ctx.fillStyle = rgb01ToCss(palette.accent, lit * (0.06 + glow * 0.14));
            ctx.fillRect(x + 1.5, y + 1.5, tileSize - 3, tileSize - 3);
          }
          ctx.strokeStyle = rgb01ToCss(palette.secondary, (0.08 + lit * 0.22) * (0.5 + depth * 0.5));
          ctx.lineWidth = Math.max(0.65, s.scale * 0.85 * lineScale);
          ctx.strokeRect(x, y, tileSize, tileSize);
        }
      }
      ctx.restore();
      return;
    }

    const gridStep = step * 1.6;
    ctx.strokeStyle = rgb01ToCss(palette.secondary, 0.2 * (0.5 + depth * 0.5));
    ctx.lineWidth = Math.max(0.6, s.scale * 0.85 * lineScale);
    ctx.setLineDash([s.scale * 3.5, s.scale * 4.5]);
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
    ctx.setLineDash([]);

    for (let y = gridStep; y < h; y += gridStep) {
      for (let x = gridStep; x < w; x += gridStep) {
        const dFocal = Math.hypot(x / w - comp.focalPoint[0], y / h - comp.focalPoint[1]);
        const fall = clamp(1.15 - dFocal * 1.4, 0.12, 1.0);
        if (rng() < 0.72) {
          ctx.fillStyle = rgb01ToCss(dFocal < 0.25 ? inkCol : palette.accent, fall * (0.35 + glow * 0.45));
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1.2, s.scale * 1.9 * lineScale), 0, Math.PI * 2);
          ctx.fill();
        } else if (rng() < 0.18) {
          const sq = Math.max(3, s.scale * 5.2 * lineScale);
          ctx.strokeStyle = rgb01ToCss(inkCol, fall * (0.45 + glow * 0.4));
          ctx.strokeRect(x - sq * 0.5, y - sq * 0.5, sq, sq);
        }
      }
    }
  } else {
    // Clean Circuit Traces & Hex Micro-Pads Strictly Respecting Copy Space
    const hexR = minDim * (0.044 - density * 0.012) * geoScale;
    const dx = hexR * 1.732;
    const dy = hexR * 1.5;
    const hCols = Math.ceil(w / dx) + 2;
    const hRows = Math.ceil(h / dy) + 2;

    for (let hr = -1; hr < hRows; hr++) {
      for (let hc = -1; hc < hCols; hc++) {
        const hx = hc * dx + (hr % 2 === 0 ? 0 : dx * 0.5);
        const hy = hr * dy;
        const fade = copySpaceVisibility(hx, hy);
        if (fade < 0.08) continue;

        const highlightCell = rng() < 0.14;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k + Math.PI / 6;
          const px = hx + Math.cos(ang) * (hexR * 0.92);
          const py = hy + Math.sin(ang) * (hexR * 0.92);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        if (highlightCell) {
          ctx.fillStyle = rgb01ToCss(palette.primary, fade * (palette.isLight ? 0.18 : 0.34));
          ctx.fill();
        }
        ctx.strokeStyle = rgb01ToCss(
          highlightCell ? inkCol : palette.accent,
          fade * (highlightCell ? 0.45 + glow * 0.32 : 0.15 + glow * 0.15)
        );
        ctx.lineWidth = Math.max(0.7, s.scale * (highlightCell ? 1.3 : 0.8) * lineScale);
        ctx.stroke();
      }
    }

    // Crisp 45/90 PCB traces & clean via pads confined to hero zone
    const vias: Array<{ x: number; y: number; r: number; bright: boolean; vis: number }> = [];
    for (let i = 0; i < count; i++) {
      let cx = Math.floor(rng() * cols) * step;
      let cy = Math.floor(rng() * rows) * step;
      const visStart = copySpaceVisibility(cx, cy);
      if (visStart < 0.14) continue;

      const bright = rng() < 0.32;
      const segs = 3 + Math.floor(rng() * 4);
      let dir = Math.floor(rng() * 8);

      const pts: Array<[number, number]> = [[cx, cy]];
      vias.push({ x: cx, y: cy, r: step * 0.22, bright, vis: visStart });
      for (let k = 0; k < segs; k++) {
        const len = 1 + Math.floor(rng() * 3);
        const ang = (dir * Math.PI) / 4;
        const nx = cx + Math.round(Math.cos(ang)) * len * step;
        const ny = cy + Math.round(Math.sin(ang)) * len * step;
        if (copySpaceVisibility(nx, ny) < 0.1) break;
        cx = nx;
        cy = ny;
        pts.push([cx, cy]);
        if (rng() < 0.6) {
          dir = (dir + (rng() > 0.5 ? 1 : -1) + 8) % 8;
        }
      }
      if (pts.length < 2) continue;
      const visEnd = copySpaceVisibility(cx, cy);
      vias.push({ x: cx, y: cy, r: step * 0.24, bright, vis: visEnd });

      const drawPath = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
      };

      const avgVis = (visStart + visEnd) * 0.5;
      const grad = ctx.createLinearGradient(pts[0][0], pts[0][1], cx, cy);
      grad.addColorStop(0, rgb01ToCss(bright ? palette.accent : palette.secondary, avgVis * (bright ? 0.38 : 0.2)));
      grad.addColorStop(0.55, rgb01ToCss(bright ? inkCol : palette.accent, avgVis * (bright ? 0.78 : 0.42)));
      grad.addColorStop(1, rgb01ToCss(bright ? palette.accent : palette.secondary, avgVis * (bright ? 0.42 : 0.22)));

      drawPath();
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(0.8, s.scale * (bright ? 1.65 : 1.05) * lineScale);
      ctx.stroke();
    }

    for (const v of vias) {
      const r = Math.max(1.8, v.r * lineScale);
      if (v.bright && glow > 0.25 && !palette.isLight) {
        const vg = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, r * 2.4);
        vg.addColorStop(0, rgb01ToCss(inkCol, v.vis * 0.36 * glow));
        vg.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = vg;
        ctx.beginPath();
        ctx.arc(v.x, v.y, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(v.x, v.y, r, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(palette.base, (s.transparent ? 0.85 : 1.0) * v.vis);
      ctx.fill();
      ctx.strokeStyle = rgb01ToCss(v.bright ? inkCol : palette.accent, v.vis * (v.bright ? 0.88 : 0.54));
      ctx.lineWidth = Math.max(0.8, s.scale * 1.4 * lineScale);
      ctx.stroke();
    }
  }

  // One-sided Precision Concentric HUD Telemetry Rings (cleanly anchored on hero side)
  if (isCadBlueprint || glow > 0.35) {
    const hudX = comp.focalPoint[0] >= 0.45 ? w * 0.76 : w * 0.24;
    const hudY = h * 0.5;
    const baseHudR = minDim * 0.26 * geoScale;
    const ringCount = isCadBlueprint ? 5 : 3;
    for (let r = 0; r < ringCount; r++) {
      const rad = baseHudR * (0.55 + r * 0.22);
      const startA = r * 0.7 + comp.lightAngle;
      const span = Math.PI * (1.15 + (r % 2) * 0.4);
      ctx.strokeStyle = rgb01ToCss(r % 2 === 0 ? inkCol : palette.accent, (0.2 + glow * 0.28) * (1 - r * 0.1));
      ctx.lineWidth = Math.max(0.75, s.scale * (r === 1 ? 1.8 : 0.95) * lineScale);
      if (r % 2 === 0) ctx.setLineDash([s.scale * 8, s.scale * 6]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(hudX, hudY, rad, startA, startA + span);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// 1B. Geodesic Wireframe Network Globe, Reflective Constellation Floor, Edge-Framed Plexus & AI Neural Topology
function renderNetworkNodes(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  if (isSignatureGlobeStyle(comp.styleId)) {
    renderSignatureGlobeScene(s, comp.styleId);
    return;
  }
  if (isSignatureTechStyle(comp.styleId)) {
    renderSignatureTechScene(s, comp.styleId);
    return;
  }
  if (isSignatureLightStyle(comp.styleId)) {
    renderSignatureLightScene(s, comp.styleId);
    return;
  }
  if (isSignaturePatternStyle(comp.styleId)) {
    renderSignaturePatternScene(s, comp.styleId);
    return;
  }
  if (isSignatureMosaicStyle(comp.styleId)) {
    renderSignatureMosaicScene(s, comp.styleId);
    return;
  }
  if (isSignatureBauhausStyle(comp.styleId)) {
    renderSignatureBauhausScene({ ...s, customColorActive: s.customColorActive }, comp.styleId);
    return;
  }
  if (isSignatureCyberStyle(comp.styleId)) {
    renderSignatureCyberScene(s, comp.styleId);
    return;
  }
  const isGlobe = comp.styleId === 'global-network-globe';
  const inkCol = getContrastInk(palette);
  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  if (isGlobe) {
    // Precision Wireframe Network Globe Framed Cleanly on Hero Side with Clear Copy Space
    const onRight = comp.focalPoint[0] >= 0.45;
    const cx = onRight ? w * 0.72 : w * 0.28;
    const cy = h * 0.5;
    const R = minDim * 0.365 * clamp(geoScale, 0.72, 1.24);
    const rotY = comp.lightAngle * 0.7 + s.seedFloat * 0.22;
    const tiltX = 0.26 + (depth - 0.5) * 0.2;

    const phi = (1 + Math.sqrt(5)) / 2;
    const norm3 = (v: [number, number, number]): [number, number, number] => {
      const m = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / m, v[1] / m, v[2] / m];
    };
    const icoVerts: Array<[number, number, number]> = [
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
    const verts: Array<[number, number, number]> = [...icoVerts];
    for (let sub = 0; sub < 2; sub++) {
      const midCache = new Map<string, number>();
      const getMid = (i1: number, i2: number): number => {
        const key = i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`;
        const cached = midCache.get(key);
        if (cached !== undefined) return cached;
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
      for (const [u, v] of [[a, b], [b, c], [c, a]] as Array<[number, number]>) {
        const key = u < v ? `${u}_${v}` : `${v}_${u}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push([u, v]);
        }
      }
    }

    const rotVec = (v: [number, number, number]) => {
      const cY = Math.cos(rotY);
      const sY = Math.sin(rotY);
      const x1 = v[0] * cY + v[2] * sY;
      const z1 = -v[0] * sY + v[2] * cY;
      const cX = Math.cos(tiltX);
      const sX = Math.sin(tiltX);
      const y2 = v[1] * cX - z1 * sX;
      const z2 = v[1] * sX + z1 * cX;
      return { x: cx + x1 * R, y: cy - y2 * R, z: z2, raw: v };
    };
    const projVerts = verts.map(rotVec);

    ctx.save();
    if (!palette.isLight) {
      if (glow > 0.14) {
        const atm = ctx.createRadialGradient(cx - R * 0.22, cy - R * 0.22, R * 0.2, cx, cy, R * 1.32);
        atm.addColorStop(0, rgb01ToCss(palette.accent, 0.16 * glow));
        atm.addColorStop(0.55, rgb01ToCss(palette.primary, 0.14 * glow));
        atm.addColorStop(1, rgb01ToCss(palette.base, 0));
        ctx.fillStyle = atm;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 1.32, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.95, 0, Math.PI * 2);
      ctx.clip();
      const oceanG = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.08, cx, cy, R * 1.05);
      oceanG.addColorStop(0, rgb01ToCss(lerpRgb(palette.primary, palette.accent, 0.28), 0.64));
      oceanG.addColorStop(0.65, rgb01ToCss(palette.primary, 0.56));
      oceanG.addColorStop(1, rgb01ToCss(palette.base, 0.92));
      ctx.fillStyle = oceanG;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // Subtle stylized continental texture inside sphere
      ctx.fillStyle = rgb01ToCss(palette.base, 0.38);
      for (let i = 0; i < 48; i++) {
        const lat = (rng() - 0.5) * 2.2;
        const lon = (rng() - 0.5) * 3.6;
        const nLand = fbm2D(lon * 1.3 + 2.1, lat * 1.3 + 1.3, s.seedFloat, 3);
        if (nLand < 0.52) continue;
        const p3: [number, number, number] = [
          Math.cos(lat) * Math.cos(lon),
          Math.sin(lat),
          Math.cos(lat) * Math.sin(lon),
        ];
        const pv = rotVec(p3);
        if (pv.z < 0.08) continue;
        const blobR = R * (0.04 + (nLand - 0.5) * 0.2);
        ctx.beginPath();
        ctx.ellipse(pv.x, pv.y, blobR * Math.max(0.25, pv.z), blobR * 0.85, lon, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Crisp light-mode subtle sphere halo + clean rim ring
      ctx.strokeStyle = rgb01ToCss(palette.primary, 0.24);
      ctx.lineWidth = Math.max(1.0, s.scale * 1.35 * lineScale);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.02, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    // Crisp outer orbital telemetry ring
    ctx.strokeStyle = rgb01ToCss(palette.isLight ? palette.primary : palette.accent, palette.isLight ? 0.28 : 0.34 * (0.55 + glow * 0.45));
    ctx.lineWidth = Math.max(0.8, s.scale * 1.15 * lineScale);
    ctx.beginPath();
    ctx.ellipse(cx, cy, R * 1.16, R * 0.34, comp.lightAngle * 0.25 - 0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Geodesic wireframe triangles
    for (const [ia, ib] of edges) {
      const a = projVerts[ia];
      const b = projVerts[ib];
      const zAvg = (a.z + b.z) * 0.5;
      if (zAvg < -0.18) continue;
      const zVis = clamp((zAvg + 0.18) / 1.18, 0.08, 1.0);
      ctx.strokeStyle = rgb01ToCss(
        palette.isLight ? palette.primary : palette.accent,
        palette.isLight ? zVis * 0.36 : zVis * (0.26 + glow * 0.38)
      );
      ctx.lineWidth = Math.max(0.6, s.scale * (0.6 + zVis * 0.65) * lineScale);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Precision geodesic vertex nodes (controlled small halo so no blotchy glare)
    for (let i = 0; i < projVerts.length; i++) {
      const pt = projVerts[i];
      if (pt.z < -0.1) continue;
      const zVis = clamp((pt.z + 0.1) / 1.1, 0.16, 1.0);
      const isMajor = i % 9 === 0 || (rng() < 0.12);
      const r = Math.max(1.3, s.scale * (isMajor ? 3.2 : 1.7) * lineScale * (0.65 + zVis * 0.4));

      if (palette.isLight) {
        if (isMajor) {
          ctx.strokeStyle = rgb01ToCss(palette.accent, zVis * 0.62);
          ctx.lineWidth = Math.max(0.75, s.scale * 1.05 * lineScale);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r * 2.0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = rgb01ToCss(isMajor ? palette.accent : palette.primary, zVis * 0.88);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (isMajor && glow > 0.14) {
          const hg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 2.8);
          hg.addColorStop(0, rgb01ToCss(inkCol, zVis * 0.78));
          hg.addColorStop(0.4, rgb01ToCss(palette.accent, zVis * 0.32 * glow));
          hg.addColorStop(1, rgb01ToCss(palette.base, 0));
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgb01ToCss(isMajor ? inkCol : palette.accent, zVis * 0.88);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Reference Style: Sparse Floating Constellation over Reflective Perspective Microchip Horizon Floor
  if (!palette.isLight && comp.styleId === 'digital-networks-nodes' && comp.variantFloat < 0.34) {
    const horizonY = h * 0.68;
    const onRight = comp.focalPoint[0] >= 0.42;

    ctx.save();
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, rgb01ToCss(palette.base, 0));
    floorGrad.addColorStop(0.22, rgb01ToCss(palette.primary, 0.5));
    floorGrad.addColorStop(1, rgb01ToCss(palette.accent, 0.32 + glow * 0.22));
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    ctx.globalCompositeOperation = 'screen';
    const floorVx = w * 0.5;
    const floorRays = 16;
    for (let i = 0; i <= floorRays; i++) {
      const t = i / floorRays - 0.5;
      const ex = floorVx + t * w * 2.2;
      ctx.strokeStyle = rgb01ToCss(i % 3 === 0 ? palette.highlight : palette.accent, 0.2 + glow * 0.25);
      ctx.lineWidth = Math.max(0.8, s.scale * 1.1 * lineScale);
      ctx.beginPath();
      ctx.moveTo(floorVx + t * w * 0.15, horizonY);
      ctx.lineTo(ex, h);
      ctx.stroke();
    }
    for (let r = 1; r <= 7; r++) {
      const u = Math.pow(r / 7, 1.9);
      const y = horizonY + u * (h - horizonY);
      ctx.strokeStyle = rgb01ToCss(palette.accent, (0.12 + u * 0.42) * (0.5 + glow * 0.45));
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Floating 3D sparse constellation network strictly in hero side leaving opposite copy-space clear
    const cPts: Array<{ x: number; y: number; z: number; hub: boolean }> = [];
    const cCount = Math.round(14 + density * 12);
    for (let i = 0; i < cCount; i++) {
      const px = onRight ? w * (0.48 + rng() * 0.44) : w * (0.08 + rng() * 0.44);
      const py = h * (0.08 + rng() * 0.54);
      const z = rng();
      cPts.push({ x: px, y: py, z, hub: z > 0.52 });
    }
    for (let i = 0; i < cPts.length; i++) {
      let links = 0;
      for (let j = i + 1; j < cPts.length; j++) {
        const d = Math.hypot(cPts[j].x - cPts[i].x, cPts[j].y - cPts[i].y);
        if (d < minDim * 0.3 && links < 3) {
          links++;
          ctx.strokeStyle = rgb01ToCss(palette.accent, 0.22 + (cPts[i].z + cPts[j].z) * 0.24);
          ctx.lineWidth = Math.max(0.7, s.scale * 1.0 * lineScale);
          ctx.beginPath();
          ctx.moveTo(cPts[i].x, cPts[i].y);
          ctx.lineTo(cPts[j].x, cPts[j].y);
          ctx.stroke();
        }
      }
    }
    for (const pt of cPts) {
      const r = Math.max(1.4, s.scale * (pt.hub ? 3.2 : 1.8) * lineScale);
      if (pt.hub && glow > 0.15) {
        const ng = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 2.8);
        ng.addColorStop(0, rgb01ToCss(inkCol, 0.78));
        ng.addColorStop(0.35, rgb01ToCss(palette.accent, 0.36));
        ng.addColorStop(1, rgb01ToCss(palette.base, 0));
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = rgb01ToCss(pt.hub ? inkCol : palette.accent, 0.9);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Reference Style: Clean One-Sided or Edge-Framed Triangle Plexus with Open Copy Space
  if (comp.styleId === 'digital-networks-nodes' && comp.variantFloat < 0.72) {
    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
    const onRight = comp.focalPoint[0] >= 0.45;
    const isOneSided = comp.compositionMode === 'minimal-negative-space' || comp.compositionMode === 'rule-of-thirds' || comp.variantFloat >= 0.5;
    const eCount = Math.round((36 + density * 28) * compMult);
    const ePts: Array<{ x: number; y: number; z: number }> = [];
    for (let i = 0; i < eCount; i++) {
      if (isOneSided) {
        const u = Math.pow(rng(), 0.72);
        ePts.push({
          x: onRight ? w * (0.42 + u * 0.56) : w * (0.58 - u * 0.56),
          y: h * (0.06 + rng() * 0.88),
          z: 0.3 + rng() * 0.7,
        });
      } else {
        const ang = (i / eCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
        const dist = 0.36 + Math.pow(rng(), 0.7) * 0.32;
        ePts.push({
          x: w * 0.5 + Math.cos(ang) * w * dist,
          y: h * 0.5 + Math.sin(ang) * h * dist,
          z: 0.3 + rng() * 0.7,
        });
      }
    }
    const maxEdgeD = minDim * 0.25 * geoScale;
    for (let i = 0; i < ePts.length; i++) {
      let links = 0;
      for (let j = i + 1; j < ePts.length; j++) {
        const d = Math.hypot(ePts[j].x - ePts[i].x, ePts[j].y - ePts[i].y);
        if (d < maxEdgeD && links < 3) {
          links++;
          ctx.strokeStyle = rgb01ToCss(
            palette.isLight ? palette.primary : palette.accent,
            (1 - d / maxEdgeD) * (palette.isLight ? 0.38 : 0.26 + glow * 0.38)
          );
          ctx.lineWidth = Math.max(0.65, s.scale * 1.05 * lineScale);
          ctx.beginPath();
          ctx.moveTo(ePts[i].x, ePts[i].y);
          ctx.lineTo(ePts[j].x, ePts[j].y);
          ctx.stroke();
        }
      }
    }
    for (const pt of ePts) {
      const r = Math.max(1.3, s.scale * (1.6 + pt.z * 2.0) * lineScale);
      ctx.fillStyle = rgb01ToCss(pt.z > 0.72 ? inkCol : palette.accent, 0.82);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const variant = Math.floor(comp.variantFloat * 3);
  const count = Math.round((34 + density * 48) * compMult);
  const useCopySpaceBias =
    comp.compositionMode === 'minimal-negative-space' ||
    comp.compositionMode === 'rule-of-thirds' ||
    comp.styleId === 'ai-neural-topology';
  const heroOnRight = comp.focalPoint[0] >= 0.45;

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
    const layers = Math.max(4, Math.round(4 + density * 3));
    for (let l = 0; l < layers; l++) {
      const lt = l / Math.max(1, layers - 1);
      const nodesInLayer = Math.max(3, Math.round((count / layers) * (0.7 + 0.5 * Math.sin(lt * Math.PI))));
      for (let k = 0; k < nodesInLayer; k++) {
        const kt = (k + 0.5) / nodesInLayer;
        const z = rng();
        const xSpanMin = useCopySpaceBias ? (heroOnRight ? 0.38 : 0.06) : 0.1;
        const xSpanW = useCopySpaceBias ? 0.56 : 0.8;
        const x = w * (xSpanMin + lt * xSpanW) + (rng() - 0.5) * w * (0.04 + warp * 0.05);
        const y = h * (0.14 + kt * 0.72) + Math.sin(lt * 5 + s.seedFloat) * h * 0.07 * warp + (rng() - 0.5) * h * 0.06;
        nodes.push({
          x,
          y,
          z,
          layer: l,
          hub: z > 0.78,
          r: s.scale * (1.6 + z * 3.6) * lineScale,
        });
      }
    }
  } else if (variant === 2) {
    const rings = 4;
    for (let i = 0; i < count; i++) {
      const z = rng();
      const ringIdx = i % rings;
      const baseR = minDim * (0.09 + ringIdx * 0.11) * geoScale;
      const ang = (i / count) * Math.PI * 2 * (1 + ringIdx * 0.35) + rng() * 0.4 + comp.lightAngle;
      const rad = baseR + (rng() - 0.5) * minDim * 0.05;
      nodes.push({
        x: fx + Math.cos(ang) * rad * (w / minDim) * 0.72,
        y: fy + Math.sin(ang) * rad * 0.72,
        z,
        layer: ringIdx,
        hub: z > 0.74 || i < 4,
        r: s.scale * (1.6 + z * 3.8) * lineScale,
      });
    }
  } else {
    for (let i = 0; i < count; i++) {
      const z = rng();
      const ang = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.65) * minDim * 0.46 * geoScale;
      nodes.push({
        x: fx + Math.cos(ang) * rad * (w / minDim) * 0.76,
        y: fy + Math.sin(ang) * rad * 0.76,
        z,
        layer: 0,
        hub: z > 0.75,
        r: s.scale * (1.6 + z * 3.8) * lineScale,
      });
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  const maxD = minDim * (0.18 + (1 - density) * 0.07) * geoScale;

  for (let i = 0; i < nodes.length; i++) {
    let links = 0;
    for (let j = i + 1; j < nodes.length; j++) {
      const n1 = nodes[i];
      const n2 = nodes[j];
      const d = Math.hypot(n2.x - n1.x, n2.y - n1.y);
      const validNeuralLink = variant === 1 ? Math.abs(n2.layer - n1.layer) === 1 && d < maxD * 1.4 : d < maxD;
      if (validNeuralLink && links < 3) {
        links++;
        const zAvg = (n1.z + n2.z) * 0.5;
        const a = clamp((1 - d / (maxD * 1.4)) * (0.16 + zAvg * 0.44 * (0.4 + depth * 0.6)), 0.04, 0.82);
        const mx = (n1.x + n2.x) * 0.5;
        const my = (n1.y + n2.y) * 0.5 - (n2.x - n1.x) * 0.08 * warp;

        const lg = ctx.createLinearGradient(n1.x, n1.y, n2.x, n2.y);
        lg.addColorStop(0, rgb01ToCss(n1.hub ? inkCol : palette.accent, a * (0.55 + glow * 0.45)));
        lg.addColorStop(0.5, rgb01ToCss(palette.secondary, a * 0.72));
        lg.addColorStop(1, rgb01ToCss(n2.hub ? inkCol : palette.accent, a * (0.55 + glow * 0.45)));

        ctx.strokeStyle = lg;
        ctx.lineWidth = Math.max(0.65, s.scale * (0.6 + zAvg * 1.25) * lineScale);
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y);
        ctx.quadraticCurveTo(mx, my, n2.x, n2.y);
        ctx.stroke();
      }
    }
  }

  for (const n of nodes) {
    const a = 0.28 + n.z * 0.68;
    if (n.hub && glow > 0.14) {
      if (!palette.isLight) {
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 2.8);
        g.addColorStop(0, rgb01ToCss(inkCol, a * 0.58 * glow));
        g.addColorStop(0.4, rgb01ToCss(palette.accent, a * 0.28 * glow));
        g.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = rgb01ToCss(inkCol, a * 0.52);
      ctx.lineWidth = Math.max(0.65, s.scale * 0.9 * lineScale);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 2.0, 0, Math.PI * 1.55);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fillStyle = rgb01ToCss(n.hub ? inkCol : palette.accent, a);
    ctx.fill();
  }
  ctx.restore();
}

// 1C. Tech Product Pedestal, Vertical Elliptical HUD Rings, Cyber Corridors, Floating Tiles & 3D Quad Wave Mesh
function renderDigitalGrid(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, warp, lineScale, geoScale, comp } = s;
  const vx = w * comp.focalPoint[0];
  const vy = h * comp.focalPoint[1];
  const inkCol = getContrastInk(palette);

  // Reference Style 1: Glowing Circular Tech Pedestal Stage + Outer Fine Concentric Rings + Vertical Circuit Stems
  if (comp.styleId === 'tech-product-pedestal') {
    const cx = w * 0.5;
    const cy = h * 0.8;
    const rx = minDim * 0.28 * geoScale;
    const ry = rx * 0.24;

    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    // Soft feathered elliptical volumetric dome above stage (zero hard rectangular edge!)
    const colGrad = ctx.createRadialGradient(cx, cy - h * 0.14, rx * 0.1, cx, cy - h * 0.2, rx * 2.1);
    colGrad.addColorStop(0, rgb01ToCss(palette.accent, 0.22 * (0.4 + glow * 0.6)));
    colGrad.addColorStop(0.55, rgb01ToCss(palette.primary, 0.09 * (0.4 + glow * 0.6)));
    colGrad.addColorStop(1, rgb01ToCss(palette.base, 0));
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.2, rx * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Vertical segmented 45-degree circuit trace stems rising cleanly above pedestal
    const stemCount = Math.round(22 + density * 24);
    for (let i = 0; i < stemCount; i++) {
      const u = (i / Math.max(1, stemCount - 1)) * 2 - 1;
      const sx = cx + u * rx * 1.12;
      const sy = cy - ry * 0.35 - Math.abs(u) * minDim * 0.03;
      const segH = minDim * (0.14 + rng() * 0.36);
      const midY = sy - segH * (0.35 + rng() * 0.3);
      const jog = (rng() > 0.5 ? 1 : -1) * minDim * 0.018;

      const sg = ctx.createLinearGradient(sx, sy - segH, sx, sy);
      sg.addColorStop(0, rgb01ToCss(palette.accent, 0));
      sg.addColorStop(0.65, rgb01ToCss(palette.accent, 0.32 + glow * 0.28));
      sg.addColorStop(1, rgb01ToCss(inkCol, 0.16));

      ctx.strokeStyle = sg;
      ctx.lineWidth = Math.max(0.75, s.scale * 1.0 * lineScale);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, midY);
      ctx.lineTo(sx + jog, midY - Math.abs(jog));
      ctx.lineTo(sx + jog, sy - segH);
      ctx.stroke();

      if (i % 2 === 0) {
        const dotY = sy - segH * (0.45 + rng() * 0.4);
        ctx.fillStyle = rgb01ToCss(inkCol, 0.55 * (0.4 + glow * 0.6));
        ctx.beginPath();
        ctx.arc(sx + jog, dotY, Math.max(1.2, s.scale * 1.9), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Glowing elliptical stage core pool
    const pool = ctx.createRadialGradient(cx, cy, rx * 0.05, cx, cy, rx * 1.95);
    pool.addColorStop(0, rgb01ToCss(palette.highlight, 0.68 * (0.5 + glow * 0.5)));
    pool.addColorStop(0.32, rgb01ToCss(palette.accent, 0.42 * (0.5 + glow * 0.5)));
    pool.addColorStop(1, rgb01ToCss(palette.base, 0));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.26);
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 14 ultra-fine concentric outer floor ellipses tapering outward
    const outerRings = 14;
    for (let r = 1; r <= outerRings; r++) {
      const f = 0.72 + (r / outerRings) * 1.65;
      const alpha = (1 - r / (outerRings + 2)) * (0.28 + glow * 0.34);
      ctx.strokeStyle = rgb01ToCss(r <= 3 ? inkCol : palette.accent, alpha);
      ctx.lineWidth = Math.max(0.65, s.scale * (r <= 2 ? 1.85 : 0.85) * lineScale);
      ctx.beginPath();
      ctx.ellipse(cx, cy + s.scale * 2, rx * f, ry * f, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center glowing podium rim
    ctx.fillStyle = rgb01ToCss(palette.accent, 0.34);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgb01ToCss(inkCol, 0.72);
    ctx.lineWidth = Math.max(1.1, s.scale * 1.8 * lineScale);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Reference Style 2: Vertical Foreshortened Elliptical HUD Arc Rings + Horizontal Anamorphic Lens Flare
  if (comp.styleId === 'holographic-hud-rings' || (comp.styleId === 'wireframes-holographic' && comp.variantFloat >= 0.66)) {
    const cx = w * (comp.focalPoint[0] < 0.5 ? 0.38 : 0.62);
    const cy = h * 0.5;
    const baseR = minDim * 0.34 * geoScale;

    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    // Atmospheric magenta/amber corner flare + core radial glow
    if (!palette.isLight) {
      const warmCorner = ctx.createRadialGradient(w * 0.08, h * 0.86, 0, w * 0.08, h * 0.86, minDim * 0.72);
      warmCorner.addColorStop(0, rgb01ToCss(palette.secondary, 0.35 * (0.4 + glow * 0.6)));
      warmCorner.addColorStop(1, rgb01ToCss(palette.base, 0));
      ctx.fillStyle = warmCorner;
      ctx.fillRect(0, 0, w, h);
    }

    // Elliptically foreshortened HUD vertical concentric rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.42, 1.0);
    const ringCount = Math.round(9 + density * 6);
    for (let i = 1; i <= ringCount; i++) {
      const rad = baseR * (0.28 + (i / ringCount) * 0.92);
      const startA = (i * 0.85 + s.seedFloat) % (Math.PI * 2);
      const span = Math.PI * (0.75 + (i % 3) * 0.42);
      const isThick = i % 3 === 0;
      ctx.strokeStyle = rgb01ToCss(i % 2 === 0 ? inkCol : palette.accent, (0.26 + (i / ringCount) * 0.55) * (0.5 + glow * 0.5));
      ctx.lineWidth = Math.max(0.85, s.scale * (isThick ? 4.2 : 1.25) * lineScale);
      if (i % 4 === 1) ctx.setLineDash([s.scale * 5, s.scale * 7]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, rad, startA, startA + span);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Horizontal anamorphic optical cyan lens flare cutting across ring edge
    const flareY = cy;
    const flareG = ctx.createLinearGradient(0, flareY, w, flareY);
    flareG.addColorStop(0, rgb01ToCss(palette.accent, 0));
    flareG.addColorStop(0.28, rgb01ToCss(palette.accent, 0.38 * glow));
    flareG.addColorStop(0.5, rgb01ToCss(inkCol, 0.85 * glow));
    flareG.addColorStop(0.75, rgb01ToCss(palette.accent, 0.25 * glow));
    flareG.addColorStop(1, rgb01ToCss(palette.base, 0));
    ctx.fillStyle = flareG;
    ctx.fillRect(0, flareY - s.scale * 2.5, w, s.scale * 5.0);

    const coreSpot = ctx.createRadialGradient(cx + baseR * 0.42, flareY, 0, cx + baseR * 0.42, flareY, minDim * 0.16);
    coreSpot.addColorStop(0, rgb01ToCss(inkCol, 0.92));
    coreSpot.addColorStop(0.35, rgb01ToCss(palette.accent, 0.42 * glow));
    coreSpot.addColorStop(1, rgb01ToCss(palette.base, 0));
    ctx.fillStyle = coreSpot;
    ctx.beginPath();
    ctx.arc(cx + baseR * 0.42, flareY, minDim * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // Symmetrical Corner Rectangular Frames (Dark Slate) OR Violet-Cyan Isometric Lattice in wireframes-holographic
  if (comp.styleId === 'wireframes-holographic' && comp.variantFloat < 0.66) {
    ctx.save();
    if (comp.variantFloat < 0.33) {
      const frames = Math.round(5 + density * 5);
      for (let i = 1; i <= frames; i++) {
        const t = i / frames;
        const inset = minDim * (0.04 + t * 0.16);
        const rw = w - inset * 2;
        const rh = h - inset * 2;
        ctx.strokeStyle = rgb01ToCss(i === frames ? palette.accent : palette.highlight, (0.14 + t * 0.36) * (0.5 + glow * 0.5));
        ctx.lineWidth = Math.max(1.0, s.scale * (2.6 - t * 1.2) * lineScale);
        ctx.strokeRect(inset, inset, rw, rh);
      }
    } else {
      const step = minDim * (0.065 - density * 0.02) * geoScale;
      const dx = step * 1.732;
      const dy = step;
      ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
      ctx.strokeStyle = rgb01ToCss(palette.accent, 0.28 + glow * 0.35);
      ctx.lineWidth = Math.max(0.75, s.scale * 1.15 * lineScale);
      const count = Math.ceil((w + h) / dy) + 6;
      ctx.beginPath();
      for (let i = -count; i <= count; i++) {
        ctx.moveTo(i * dx, 0);
        ctx.lineTo(i * dx + h * 1.732, h);
        ctx.moveTo(i * dx, 0);
        ctx.lineTo(i * dx - h * 1.732, h);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Reference Style 3: Dual-Plane Floating Translucent Perspective Tiles (futuristic-grids-horizons >= 0.5)
  if (comp.styleId === 'futuristic-grids-horizons' && comp.variantFloat >= 0.5) {
    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
    const midY = h * 0.5;
    if (glow > 0.12) {
      const band = ctx.createLinearGradient(0, midY - h * 0.18, 0, midY + h * 0.18);
      band.addColorStop(0, rgb01ToCss(palette.base, 0));
      band.addColorStop(0.5, rgb01ToCss(palette.accent, 0.32 * glow));
      band.addColorStop(1, rgb01ToCss(palette.base, 0));
      ctx.fillStyle = band;
      ctx.fillRect(0, midY - h * 0.18, w, h * 0.36);
    }

    const tileCols = Math.round(9 + density * 6);
    const tileRows = 6;
    for (const isTop of [true, false]) {
      for (let r = 0; r < tileRows; r++) {
        const tz = (r + 1) / (tileRows + 0.5); // near horizon (0) -> camera (1)
        const persp = Math.pow(tz, 1.45);
        const yCenter = isTop ? midY - h * (0.06 + persp * 0.44) : midY + h * (0.06 + persp * 0.44);
        const rowH = minDim * (0.015 + persp * 0.065);
        for (let c = 0; c < tileCols; c++) {
          const u = (c / (tileCols - 1)) - 0.5;
          const tileW = (w / tileCols) * (0.35 + persp * 0.85);
          const xCenter = vx + u * w * (0.45 + persp * 1.15);
          const lit = rng() < 0.35 ? 0.32 : 0.12;
          ctx.fillStyle = rgb01ToCss(palette.accent, lit * (0.35 + persp * 0.65) * (0.5 + glow * 0.5));
          ctx.strokeStyle = rgb01ToCss(inkCol, (0.18 + persp * 0.45) * (0.45 + glow * 0.5));
          ctx.lineWidth = Math.max(0.75, s.scale * (0.8 + persp * 0.9) * lineScale);
          ctx.beginPath();
          ctx.roundRect(xCenter - tileW * 0.42, yCenter - rowH * 0.42, tileW * 0.84, rowH * 0.84, Math.max(3, rowH * 0.18));
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    return;
  }

  const isTerrainWire =
    comp.styleId === 'wireframes-holographic' ||
    comp.styleId === '3d-terrain-elevation-mesh' ||
    (comp.styleId !== 'futuristic-grids-horizons' && comp.variantFloat > 0.45);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  if (glow > 0.15) {
    const core = ctx.createRadialGradient(vx, vy, 0, vx, vy, minDim * 0.55);
    core.addColorStop(0, rgb01ToCss(palette.highlight, 0.45 * glow));
    core.addColorStop(0.25, rgb01ToCss(palette.accent, 0.25 * glow));
    core.addColorStop(1, rgb01ToCss(palette.accent, 0));
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);
  }

  if (isTerrainWire) {
    // 3D Continuous Quad Wireframe Wave Mesh (drawing BOTH U & V contour curves with DOF fade)
    const cols = clamp(Math.round(52 + density * 38), 44, 96);
    const rows = clamp(Math.round(28 + density * 24), 24, 58);
    const horizonY = h * clamp(comp.focalPoint[1], 0.28, 0.52);
    const mesh: Array<Array<[number, number, number]>> = [];

    for (let r = 0; r <= rows; r++) {
      const zt = Math.pow(r / rows, 1.48);
      const yBase = horizonY + zt * (h * 1.06 - horizonY);
      const amp = minDim * (0.06 + 0.14 * depth) * (0.35 + zt * 0.78) * (0.5 + warp * 0.7);
      const rowPts: Array<[number, number, number]> = [];
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const px = vx + (u - 0.5) * w * (0.65 + zt * 1.15) * geoScale;
        const n = fbm2D(u * 3.8, zt * 3.2, s.seedFloat, 3);
        const hVal = Math.sin(u * 7.2 + n * 4.5) * Math.cos(zt * 4.8 - n * 3.0);
        const py = yBase - hVal * amp;
        rowPts.push([px, py, zt]);
      }
      mesh.push(rowPts);
    }

    // Draw longitudinal & transverse wireframe curves
    for (let r = 0; r <= rows; r++) {
      const zt = mesh[r][0][2];
      const dofFade = Math.sin(clamp(zt, 0.05, 0.98) * Math.PI);
      const alpha = dofFade * (0.14 + zt * 0.52) * (0.45 + glow * 0.55);
      ctx.strokeStyle = rgb01ToCss(r % 4 === 0 ? inkCol : palette.accent, alpha);
      ctx.lineWidth = Math.max(0.6, s.scale * (0.65 + zt * 1.1) * lineScale);
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const [px, py] = mesh[r][c];
        if (c === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    for (let c = 0; c <= cols; c++) {
      ctx.strokeStyle = rgb01ToCss(c % 5 === 0 ? inkCol : palette.accent, (0.16 + glow * 0.34));
      ctx.lineWidth = Math.max(0.55, s.scale * 0.8 * lineScale);
      ctx.beginPath();
      for (let r = 0; r <= rows; r++) {
        const [px, py] = mesh[r][c];
        if (r === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else {
    // Cyber Horizon Corridor w/ 45° Side-Wall PCB Circuit Traces streaming toward vanishing point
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

    // Side-wall 45-degree glowing cyber PCB traces converging toward center
    if (comp.styleId === 'futuristic-grids-horizons') {
      const sideTraces = Math.round(10 + density * 10);
      for (const side of [-1, 1]) {
        const startX = side < 0 ? 0 : w;
        for (let i = 0; i < sideTraces; i++) {
          const sy = h * (0.08 + (i / Math.max(1, sideTraces - 1)) * 0.84);
          const bendX = startX - side * w * (0.08 + rng() * 0.14);
          const endX = startX - side * w * (0.22 + rng() * 0.14);
          const bendY = sy + (vy - sy) * 0.38;
          ctx.strokeStyle = rgb01ToCss(i % 2 === 0 ? inkCol : palette.accent, 0.42 + glow * 0.42);
          ctx.lineWidth = Math.max(0.85, s.scale * 1.3 * lineScale);
          ctx.beginPath();
          ctx.moveTo(startX, sy);
          ctx.lineTo(bendX, sy);
          ctx.lineTo(endX, bendY);
          ctx.stroke();

          ctx.fillStyle = rgb01ToCss(inkCol, 0.85);
          ctx.beginPath();
          ctx.arc(endX, bendY, Math.max(1.5, s.scale * 2.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

// 1D. Telemetry Data Matrix
function renderDataMatrix(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, lineScale, geoScale } = s;

  // Clean Telemetry Matrix Data Beams (tilted floating 3D source-code text layer removed)
  const fontSize = Math.max(10, (minDim / Math.round(32 + density * 22)) * geoScale * clamp(lineScale, 0.75, 1.35));
  const colW = fontSize * 1.85;
  const rowH = fontSize * 1.45;
  const cols = Math.ceil(w / colW);
  const rows = Math.ceil(h / rowH);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let c = 0; c < cols; c++) {
    const colRoll = rng();
    if (colRoll < 0.36) continue;

    const x = c * colW + colW * 0.5;
    const isHeroCol = colRoll > 0.78;
    const headRow = Math.floor(rng() * rows);
    const trailLen = Math.round(6 + rng() * rows * 0.52);
    const hy = headRow * rowH;

    const beamTop = Math.max(0, hy - trailLen * rowH);
    const beamH = Math.min(h - beamTop, trailLen * rowH + rowH);
    if (beamH > 0) {
      const colGrad = ctx.createLinearGradient(x, beamTop, x, beamTop + beamH);
      colGrad.addColorStop(0, rgb01ToCss(palette.accent, 0));
      colGrad.addColorStop(0.75, rgb01ToCss(palette.accent, (isHeroCol ? 0.24 : 0.11) * (0.55 + glow * 0.45)));
      colGrad.addColorStop(1, rgb01ToCss(palette.highlight, (isHeroCol ? 0.38 : 0.16) * (0.55 + glow * 0.45)));
      ctx.fillStyle = colGrad;
      ctx.fillRect(x - colW * 0.28, beamTop, colW * 0.56, beamH);
    }

    const colScale = isHeroCol ? 1.0 : 0.9;
    ctx.font = `600 ${Math.round(fontSize * colScale)}px "JetBrains Mono", ui-monospace, monospace`;

    for (let r = 0; r < rows; r++) {
      const dist = (headRow - r + rows) % rows;
      if (dist >= trailLen) continue;
      const falloff = 1 - dist / trailLen;
      const baseAlpha = isHeroCol ? 0.28 + falloff * 0.68 : 0.18 + falloff * 0.36;
      const isBrightHead = isHeroCol && dist <= 1;
      const ch = rng() > 0.5 ? '1' : '0';

      ctx.fillStyle = rgb01ToCss(
        isBrightHead ? palette.highlight : palette.accent,
        clamp(baseAlpha * (0.62 + glow * 0.45), 0.22, 0.94)
      );
      ctx.fillText(ch, x, r * rowH + rowH * 0.5);
    }
  }
  ctx.restore();
}

// 2A & 2B. Facet-Shaded Low Poly, 3D Neon Pyramids, Un-Jittered Iso Mosaic, Tessellations, Bauhaus & Swiss Systems
function renderTriangulatedMesh(s: DrawState, withWhiteWireframe: boolean) {
  const { ctx, w, h, minDim, rng, palette, density, depth, glow, warp, lineScale, geoScale, comp } = s;

  // Authentic Minimalist Bauhaus Hatching & Swiss Editorial Triangle/Grid Systems
  if (!withWhiteWireframe && (comp.styleId === 'minimalist-bauhaus' || comp.styleId === 'swiss-grid-editorial')) {
    const isSwiss = comp.styleId === 'swiss-grid-editorial';

    if (isSwiss && comp.variantFloat < 0.65) {
      // Variant 1: White / Light-Grey Canvas with crisp Flowing Triangle Gradient Band & Open Copy Space
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const useMonoGrey = comp.variantFloat >= 0.34;
      if (!s.transparent) {
        ctx.fillStyle = palette.isLight ? rgb01ToCss(palette.base, 1) : '#F4F5F7';
        ctx.fillRect(0, 0, w, h);
      }

      const triSize = minDim * (0.095 - density * 0.025) * geoScale;
      const hTri = triSize * 0.866;
      const tCols = Math.ceil(w / (triSize * 0.5)) + 3;
      const tRows = Math.ceil(h / hTri) + 2;

      for (let tr = 0; tr < tRows; tr++) {
        for (let tc = -1; tc < tCols; tc++) {
          const cx = tc * (triSize * 0.5);
          const cy = tr * hTri;
          const pointUp = (tr + tc) % 2 === 0;
          const u = cx / w;
          const v = cy / h;
          const band = useMonoGrey
            ? clamp(0.65 + (u * 0.35 - v * 0.25) + (rng() - 0.5) * 0.3, 0, 1)
            : clamp(1.2 - Math.abs(v - (0.78 - u * 0.52)) * 2.6, 0, 1);

          if (!useMonoGrey && band < 0.14) continue;

          ctx.beginPath();
          if (pointUp) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + triSize * 0.5, cy + hTri);
            ctx.lineTo(cx - triSize * 0.5, cy + hTri);
          } else {
            ctx.moveTo(cx - triSize * 0.5, cy);
            ctx.lineTo(cx + triSize * 0.5, cy);
            ctx.lineTo(cx, cy + hTri);
          }
          ctx.closePath();

          if (useMonoGrey) {
            const gVal = 0.72 + rng() * 0.22;
            ctx.fillStyle = `rgba(${Math.round(gVal * 240)},${Math.round(gVal * 242)},${Math.round(gVal * 246)},${(0.35 + rng() * 0.45).toFixed(2)})`;
            ctx.fill();
            ctx.strokeStyle = 'rgba(205,210,218,0.65)';
            ctx.lineWidth = Math.max(0.7, s.scale * 0.9 * lineScale);
            ctx.stroke();
          } else {
            const tCol = lerpRgb(palette.primary, palette.accent, clamp(u * 0.85 + rng() * 0.25, 0, 1));
            ctx.fillStyle = rgb01ToCss(tCol, clamp(band * (0.38 + rng() * 0.46), 0.08, 0.82));
            ctx.fill();
          }
        }
      }
      ctx.restore();
      return;
    }

    // Modern Bauhaus Variant A: Clean Editorial Off-White Canvas with Quarter-Circles, Circles, Squares & Fine Diagonal Hatch (Open Copy Space)
    if (!isSwiss && comp.variantFloat < 0.42) {
      ctx.save();
      const canvasBg = palette.isLight ? rgb01ToCss(palette.base, 1) : '#FAF6EE';
      if (!s.transparent) {
        ctx.fillStyle = canvasBg;
        ctx.fillRect(0, 0, w, h);
      }

      const drawHatchInClip = (bx: number, by: number, bw: number, bh: number, colStr: string) => {
        const sp = Math.max(4, minDim * 0.0115);
        ctx.strokeStyle = colStr;
        ctx.lineWidth = Math.max(1.0, s.scale * 1.5 * lineScale);
        ctx.beginPath();
        for (let d = -bh; d <= bw + bh; d += sp) {
          ctx.moveTo(bx + d, by);
          ctx.lineTo(bx + d - bh, by + bh);
        }
        ctx.stroke();
      };

      const heroOnRight = comp.focalPoint[0] >= 0.45;
      const curatedPairs = [
        ['#E66445', '#55A89A', '#EBB53B', '#F4C7AD'],
        ['#D96B43', '#4B7E96', '#E8B84B', '#EED3BA'],
        [rgb01ToHex(palette.primary), rgb01ToHex(palette.secondary), rgb01ToHex(palette.accent), '#EBB53B'],
      ];
      const pal = palette.isLight ? curatedPairs[Math.floor(comp.variantFloat * 3) % curatedPairs.length] : curatedPairs[0];
      const hatchInk = '#475569';

      const stepSize = minDim * 0.155 * geoScale;
      const numSteps = Math.round(4 + density * 2.5);
      for (let i = 0; i < numSteps; i++) {
        const t = i / Math.max(1, numSteps - 1);
        const cx = heroOnRight ? w * (0.42 + t * 0.46) : w * (0.12 + t * 0.46);
        const cy = h * (0.18 + t * 0.64);
        const rad = stepSize * (0.72 + rng() * 0.52);

        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        ctx.restore();

        ctx.save();
        const wedgeStart = Math.floor(rng() * 4) * (Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, rad, wedgeStart, wedgeStart + Math.PI * 0.5);
        ctx.closePath();
        if (i % 3 === 1) {
          ctx.clip();
          drawHatchInClip(cx - rad, cy - rad, rad * 2, rad * 2, hatchInk);
        } else {
          ctx.fillStyle = pal[i % pal.length];
          ctx.fill();
        }
        ctx.restore();

        if (i % 2 === 0) {
          ctx.strokeStyle = hatchInk;
          ctx.lineWidth = Math.max(1.1, s.scale * 1.55 * lineScale);
          ctx.beginPath();
          ctx.arc(cx, cy, rad * 0.62, wedgeStart + Math.PI, wedgeStart + Math.PI * 1.5);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    // Modern Bauhaus Variant B: Modular Color-Block Grid (Quarter-Circles, Circles, Squares & Diagonal Hatch Lines + Strict Clean Copy Space)
    ctx.save();
    const bauhausCream = palette.isLight ? rgb01ToCss(palette.base, 1) : '#FAF6EE';
    if (!s.transparent) {
      ctx.fillStyle = bauhausCream;
      ctx.fillRect(0, 0, w, h);
    }

    const bauhausPalette = palette.isLight
      ? [
          '#E76846', // Warm Coral-Orange
          '#EEB83B', // Ochre Yellow
          '#62AE9F', // Sage Teal
          '#F3C7AE', // Soft Peach
          rgb01ToHex(palette.primary),
          rgb01ToHex(palette.secondary),
          rgb01ToHex(palette.accent),
        ]
      : [
          '#E76846',
          '#EEB83B',
          '#EB7B68',
          '#F4CBB2',
          '#6BB5A4',
          '#5F7F99',
        ];

    const gridCols = Math.round(5 + density * 2);
    const cellSz = Math.min(w / gridCols, h / Math.max(3, Math.round(h / (w / gridCols))));
    const colsUsed = Math.ceil(w / cellSz);
    const rowsUsed = Math.ceil(h / cellSz);
    const offsetXGrid = (w - colsUsed * cellSz) * 0.5;
    const offsetYGrid = (h - rowsUsed * cellSz) * 0.5;
    const heroOnRight = comp.focalPoint[0] >= 0.45;
    const copyCols = Math.max(2, Math.floor(colsUsed * 0.36));

    const drawDiagonalHatch = (bx: number, by: number, bw: number, bh: number, colStr: string) => {
      const sp = Math.max(4, minDim * 0.0125);
      ctx.strokeStyle = colStr;
      ctx.lineWidth = Math.max(1.1, s.scale * 1.75 * lineScale);
      ctx.beginPath();
      for (let d = -bh; d <= bw + bh; d += sp) {
        ctx.moveTo(bx + d, by);
        ctx.lineTo(bx + d - bh, by + bh);
      }
      ctx.stroke();
    };

    for (let r = 0; r < rowsUsed; r++) {
      for (let c = 0; c < colsUsed; c++) {
        // Strict clean copy-space column reservation (no muddy/random bleeding into open space)
        if (heroOnRight ? c < copyCols : c >= colsUsed - copyCols) {
          continue;
        }
        if (rng() < 0.14) continue;

        const gx = offsetXGrid + c * cellSz;
        const gy = offsetYGrid + r * cellSz;
        const fillCol = bauhausPalette[Math.floor(rng() * bauhausPalette.length)];
        const hatchCol = '#3B4859';
        const kind = rng();

        ctx.save();
        if (kind < 0.38) {
          const corner = Math.floor(rng() * 4);
          const ax = corner === 1 || corner === 2 ? gx + cellSz : gx;
          const ay = corner >= 2 ? gy + cellSz : gy;
          const startA = corner * (Math.PI * 0.5);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.arc(ax, ay, cellSz, startA, startA + Math.PI * 0.5);
          ctx.closePath();
          ctx.clip();
          if (rng() < 0.24) {
            drawDiagonalHatch(gx, gy, cellSz, cellSz, hatchCol);
          } else {
            ctx.fillStyle = fillCol;
            ctx.fill();
          }
        } else if (kind < 0.65) {
          const rad = cellSz * 0.45;
          ctx.beginPath();
          ctx.arc(gx + cellSz * 0.5, gy + cellSz * 0.5, rad, 0, Math.PI * 2);
          ctx.clip();
          if (rng() < 0.22) {
            drawDiagonalHatch(gx, gy, cellSz, cellSz, fillCol);
          } else {
            ctx.fillStyle = fillCol;
            ctx.fill();
          }
        } else if (kind < 0.86) {
          ctx.beginPath();
          ctx.rect(gx + 1.5, gy + 1.5, cellSz - 3, cellSz - 3);
          ctx.clip();
          if (rng() < 0.34) {
            drawDiagonalHatch(gx, gy, cellSz, cellSz, hatchCol);
          } else if (rng() < 0.26) {
            ctx.fillStyle = '#F4CBB2';
            ctx.fillRect(gx + 1.5, gy + 1.5, cellSz - 3, cellSz - 3);
            ctx.fillStyle = hatchCol;
            for (let py = 0.22; py <= 0.82; py += 0.28) {
              for (let px = 0.22; px <= 0.82; px += 0.28) {
                ctx.beginPath();
                ctx.arc(gx + cellSz * px, gy + cellSz * py, Math.max(1.5, cellSz * 0.042), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else {
            ctx.fillStyle = fillCol;
            ctx.fillRect(gx + 1.5, gy + 1.5, cellSz - 3, cellSz - 3);
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(gx + 1, gy + 1);
          ctx.lineTo(gx + cellSz - 1, gy + 1);
          ctx.lineTo(rng() > 0.5 ? gx + cellSz - 1 : gx + 1, gy + cellSz - 1);
          ctx.closePath();
          ctx.fillStyle = fillCol;
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  const lx = Math.cos(comp.lightAngle);
  const ly = Math.sin(comp.lightAngle);

  // Reference Style: 3D Extruded Matte Dark Pyramids with Glowing Neon Spectral Ridges
  if (!withWhiteWireframe && comp.styleId === 'low-poly-polygon' && comp.variantFloat < 0.36) {
    const cols = Math.max(5, Math.round((6 + density * 7) / geoScale));
    const rows = Math.max(4, Math.round((cols * h) / w));
    const cw = w / cols;
    const ch = h / rows;

    const pts: Array<Array<[number, number]>> = [];
    for (let r = 0; r <= rows; r++) {
      const rowPts: Array<[number, number]> = [];
      for (let c = 0; c <= cols; c++) {
        const jx = c === 0 || c === cols ? 0 : (rng() - 0.5) * cw * 0.72;
        const jy = r === 0 || r === rows ? 0 : (rng() - 0.5) * ch * 0.72;
        rowPts.push([c * cw + jx, r * ch + jy]);
      }
      pts.push(rowPts);
    }

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p00 = pts[r][c];
        const p10 = pts[r][c + 1];
        const p01 = pts[r + 1][c];
        const p11 = pts[r + 1][c + 1];
        const bases =
          rng() > 0.5 ? [[p00, p10, p11], [p00, p11, p01]] : [[p00, p10, p01], [p10, p11, p01]];

        for (const baseTri of bases) {
          const cx = (baseTri[0][0] + baseTri[1][0] + baseTri[2][0]) / 3;
          const cy = (baseTri[0][1] + baseTri[1][1] + baseTri[2][1]) / 3;
          const apex: [number, number] = [
            cx + (rng() - 0.5) * cw * 0.26 - lx * minDim * 0.014,
            cy + (rng() - 0.5) * ch * 0.26 - ly * minDim * 0.014,
          ];

          // Spectral neon ridge hue across composition
          const u = cx / w;
          const ridgeCol: [number, number, number] =
            u < 0.35
              ? lerpRgb([0.96, 0.22, 0.48], [0.58, 0.22, 0.96], u / 0.35)
              : u < 0.7
                ? lerpRgb([0.58, 0.22, 0.96], [0.98, 0.62, 0.16], (u - 0.35) / 0.35)
                : lerpRgb([0.98, 0.62, 0.16], [0.22, 0.88, 0.95], (u - 0.7) / 0.3);
          const ridgeRgb = lerpRgb(ridgeCol, palette.accent, 0.25);

          // 3 Matte dark charcoal/obsidian faces around 3D pyramid apex
          for (let f = 0; f < 3; f++) {
            const vA = baseTri[f];
            const vB = baseTri[(f + 1) % 3];
            const fmx = (vA[0] + vB[0] + apex[0]) / 3 - cx;
            const fmy = (vA[1] + vB[1] + apex[1]) / 3 - cy;
            const fNorm = Math.hypot(fmx, fmy) || 1;
            const lit = clamp(0.42 + ((fmx / fNorm) * lx + (fmy / fNorm) * ly) * 0.45, 0.08, 0.92);
            const matteCol = lerpRgb([0.04, 0.05, 0.08], [0.18, 0.21, 0.28], lit);

            ctx.beginPath();
            ctx.moveTo(vA[0], vA[1]);
            ctx.lineTo(vB[0], vB[1]);
            ctx.lineTo(apex[0], apex[1]);
            ctx.closePath();
            ctx.fillStyle = rgb01ToCss(matteCol, 1.0);
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.45)';
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }

          // Glowing neon ridge lines meeting at pyramid apex
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let f = 0; f < 3; f++) {
            const v = baseTri[f];
            const rg = ctx.createLinearGradient(apex[0], apex[1], v[0], v[1]);
            rg.addColorStop(0, rgb01ToCss(ridgeRgb, 0.72 + glow * 0.26));
            rg.addColorStop(0.65, rgb01ToCss(ridgeRgb, 0.25 + glow * 0.25));
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.strokeStyle = rg;
            ctx.lineWidth = Math.max(0.95, s.scale * 1.45 * lineScale);
            ctx.beginPath();
            ctx.moveTo(apex[0], apex[1]);
            ctx.lineTo(v[0], v[1]);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    ctx.restore();
    return;
  }

  // Reference Style: Un-Jittered Crisp Isometric Triangle / Diamond Mosaic (Navy/Cyan/Ice-White)
  if (
    !withWhiteWireframe &&
    ((comp.styleId === 'tessellations-repeating' && comp.variantFloat < 0.68) ||
      (comp.styleId === 'low-poly-polygon' && comp.variantFloat >= 0.36 && comp.variantFloat < 0.68))
  ) {
    const triW = minDim * (0.115 - density * 0.032) * geoScale;
    const triH = triW * 0.8660254;
    const cols = Math.ceil(w / (triW * 0.5)) + 3;
    const rows = Math.ceil(h / triH) + 2;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let r = 0; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        const cx = c * (triW * 0.5);
        const cy = r * triH;
        const pointUp = (r + c) % 2 === 0;
        const u = cx / w;
        const v = cy / h;
        const lumSweep = clamp(0.45 + (u * lx + v * ly) * 0.72 + (rng() - 0.5) * 0.24, 0, 1);

        const cBase = lerpRgb(palette.base, palette.primary, lumSweep);
        const cTop = lerpRgb(palette.secondary, palette.highlight, clamp(lumSweep * 1.15 - 0.2, 0, 1));
        const tileCol = lumSweep < 0.5 ? lerpRgb(cBase, palette.primary, lumSweep * 2) : lerpRgb(palette.primary, cTop, (lumSweep - 0.5) * 2);

        ctx.beginPath();
        if (pointUp) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + triW * 0.5, cy + triH);
          ctx.lineTo(cx - triW * 0.5, cy + triH);
        } else {
          ctx.moveTo(cx - triW * 0.5, cy);
          ctx.lineTo(cx + triW * 0.5, cy);
          ctx.lineTo(cx, cy + triH);
        }
        ctx.closePath();
        ctx.fillStyle = rgb01ToCss(tileCol, 1);
        ctx.fill();
        ctx.strokeStyle = rgb01ToCss(lerpRgb(tileCol, palette.highlight, 0.24), 0.38);
        ctx.lineWidth = Math.max(0.6, s.scale * 0.85);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // Faceted Low-Poly & Ice-Crystal Facets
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

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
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
        if (withWhiteWireframe && !palette.isLight) {
          const gT = clamp(0.45 + dirVal * 0.75 + (rng() - 0.5) * 0.18, 0, 1);
          colA = lerpRgb(palette.base, palette.primary, gT * 0.72);
          colB = lerpRgb(colA, palette.secondary, 0.25 + glow * 0.18);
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
          ctx.strokeStyle = rgb01ToCss(palette.isLight ? palette.highlight : palette.accent, 0.42 + glow * 0.42);
          ctx.lineWidth = Math.max(0.75, s.scale * 1.15 * lineScale);
          ctx.stroke();
        } else {
          ctx.strokeStyle = rgb01ToCss(lerpRgb(colA, palette.highlight, 0.2), 0.45);
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();
}

// 2C. Seamless Light/Cream/Pastel Art Deco, Star/Floral & Crystal Patterns in Fine Gold, Copper & Warm Grey Lines
function renderSeamlessLinePattern(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, lineScale, geoScale, comp } = s;

  const lightGrounds = ['#FAF7F0', '#F8F4EC', '#F6F7FA', '#FBF3EE', '#F3F7F5'];
  const groundCss = palette.isLight
    ? rgb01ToCss(palette.base, 1)
    : lightGrounds[Math.floor(comp.variantFloat * lightGrounds.length) % lightGrounds.length];

  const metallicPreset = Math.floor((comp.variantFloat * 7) % 3); // 0: Fine Gold, 1: Warm Copper, 2: Soft Architectural Grey
  const strokeGrad = ctx.createLinearGradient(0, 0, w, h);
  if (palette.isLight && s.comp.styleName && metallicPreset === 2) {
    const softTone = lerpRgb(palette.secondary, [0.46, 0.49, 0.54], 0.55);
    strokeGrad.addColorStop(0, rgb01ToCss(softTone, 0.56));
    strokeGrad.addColorStop(0.5, rgb01ToCss(lerpRgb(softTone, [0.68, 0.71, 0.76], 0.35), 0.68));
    strokeGrad.addColorStop(1, rgb01ToCss(softTone, 0.54));
  } else if (metallicPreset === 0) {
    // Champagne / Warm Foil Gold
    strokeGrad.addColorStop(0, 'rgba(184, 140, 58, 0.66)');
    strokeGrad.addColorStop(0.5, 'rgba(216, 178, 96, 0.78)');
    strokeGrad.addColorStop(1, 'rgba(176, 132, 52, 0.64)');
  } else if (metallicPreset === 1) {
    // Refined Warm Copper / Rose-Bronze
    strokeGrad.addColorStop(0, 'rgba(186, 114, 78, 0.62)');
    strokeGrad.addColorStop(0.5, 'rgba(208, 138, 102, 0.74)');
    strokeGrad.addColorStop(1, 'rgba(172, 102, 68, 0.6)');
  } else {
    // Clean Warm Architectural Grey
    strokeGrad.addColorStop(0, 'rgba(124, 132, 144, 0.54)');
    strokeGrad.addColorStop(0.5, 'rgba(154, 162, 174, 0.66)');
    strokeGrad.addColorStop(1, 'rgba(116, 124, 136, 0.52)');
  }

  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = groundCss;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.strokeStyle = strokeGrad;
  ctx.fillStyle = strokeGrad;
  const baseLineW = Math.max(0.75, s.scale * (0.95 + glow * 0.22) * lineScale);
  ctx.lineWidth = baseLineW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const mode = Math.floor(comp.variantFloat * 5);
  const cellSize = minDim * (0.145 - density * 0.045) * geoScale;

  if (mode === 0) {
    // Seamless Art Deco Overlapping Concentric Scallop Fans (with clean ground occlusion so zero muddy line clutter)
    const halfW = cellSize * 0.5;
    const rows = Math.ceil(h / halfW) + 2;
    const cols = Math.ceil(w / cellSize) + 2;
    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = c * cellSize + (r % 2 === 0 ? 0 : halfW);
        const cy = r * halfW;
        if (!s.transparent) {
          ctx.beginPath();
          ctx.arc(cx, cy, halfW, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fillStyle = groundCss;
          ctx.fill();
        }
        ctx.strokeStyle = strokeGrad;
        for (let k = 1; k <= 4; k++) {
          const rad = (halfW * k) / 4;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        for (let a = 1; a <= 3; a++) {
          const ang = Math.PI + (a * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * halfW, cy + Math.sin(ang) * halfW);
          ctx.stroke();
        }
      }
    }
  } else if (mode === 1) {
    // Seamless 8-Point Art Deco Star & Floral Rosette Lattice
    const step = cellSize * 1.12;
    const cols = Math.ceil(w / step) + 2;
    const rows = Math.ceil(h / step) + 2;
    const rad = step * 0.45;
    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = c * step + (r % 2 === 0 ? 0 : step * 0.5);
        const cy = r * step;
        for (let p = 0; p < 8; p++) {
          const ang = (p * Math.PI) / 4;
          const tipX = cx + Math.cos(ang) * rad;
          const tipY = cy + Math.sin(ang) * rad;
          const sideX1 = cx + Math.cos(ang - 0.28) * (rad * 0.5);
          const sideY1 = cy + Math.sin(ang - 0.28) * (rad * 0.5);
          const sideX2 = cx + Math.cos(ang + 0.28) * (rad * 0.5);
          const sideY2 = cy + Math.sin(ang + 0.28) * (rad * 0.5);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(sideX1, sideY1, tipX, tipY);
          ctx.quadraticCurveTo(sideX2, sideY2, cx, cy);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.1, baseLineW * 1.15), 0, Math.PI * 2);
        ctx.fillStyle = strokeGrad;
        ctx.fill();
      }
    }
  } else if (mode === 2) {
    // Minimal Linear Crystal & Faceted Diamond Line Tiles
    const dx = cellSize * 1.16;
    const dy = cellSize * 0.86;
    const cols = Math.ceil(w / dx) + 2;
    const rows = Math.ceil(h / dy) + 2;
    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
        const cy = r * dy;
        ctx.lineWidth = baseLineW;
        ctx.beginPath();
        ctx.moveTo(cx, cy - dy * 0.58);
        ctx.lineTo(cx + dx * 0.5, cy);
        ctx.lineTo(cx, cy + dy * 0.58);
        ctx.lineTo(cx - dx * 0.5, cy);
        ctx.closePath();
        ctx.stroke();

        ctx.lineWidth = Math.max(0.55, baseLineW * 0.65);
        ctx.beginPath();
        ctx.moveTo(cx, cy - dy * 0.58);
        ctx.lineTo(cx, cy + dy * 0.58);
        ctx.moveTo(cx - dx * 0.5, cy);
        ctx.lineTo(cx + dx * 0.5, cy);
        if (rng() > 0.3) {
          ctx.moveTo(cx - dx * 0.25, cy - dy * 0.29);
          ctx.lineTo(cx + dx * 0.25, cy + dy * 0.29);
        }
        ctx.stroke();
      }
    }
  } else if (mode === 3) {
    // Seamless Triangulated Crystal Web with Clean Micro Junction Dots
    const step = cellSize * 0.94;
    const cols = Math.ceil(w / step) + 2;
    const rows = Math.ceil(h / step) + 2;
    const pts: Array<Array<[number, number]>> = [];
    for (let r = 0; r <= rows; r++) {
      const rp: Array<[number, number]> = [];
      for (let c = 0; c <= cols; c++) {
        rp.push([c * step + (rng() - 0.5) * step * 0.44, r * step + (rng() - 0.5) * step * 0.44]);
      }
      pts.push(rp);
    }
    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p00 = pts[r][c];
        const p10 = pts[r][c + 1];
        const p01 = pts[r + 1][c];
        const p11 = pts[r + 1][c + 1];
        ctx.moveTo(p00[0], p00[1]);
        ctx.lineTo(p10[0], p10[1]);
        ctx.lineTo(p11[0], p11[1]);
        ctx.lineTo(p01[0], p01[1]);
        ctx.closePath();
        ctx.moveTo(p00[0], p00[1]);
        ctx.lineTo(p11[0], p11[1]);
      }
    }
    ctx.stroke();

    const dotR = Math.max(1.2, baseLineW * 1.4);
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.arc(pts[r][c][0], pts[r][c][1], dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Overlapping Nested Chevron & Art Deco Herringbone Foil Line Rhythm
    const step = cellSize * 0.86;
    const cols = Math.ceil(w / step) + 2;
    const rows = Math.ceil(h / (step * 0.38)) + 3;
    ctx.beginPath();
    for (let r = -1; r <= rows; r++) {
      const y = r * step * 0.38;
      for (let c = -1; c <= cols; c++) {
        const x = c * step;
        ctx.moveTo(x, y + step * 0.4);
        ctx.lineTo(x + step * 0.5, y);
        ctx.lineTo(x + step, y + step * 0.4);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

// 2D. Concentric Wave Interference, Golden Phyllotaxis & Flat Botanical Nature Vector Border
function renderConcentricPatterns(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, warp, compMult, lineScale, geoScale, comp } = s;

  const inkCol = getContrastInk(palette);
  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  if (comp.styleId === 'phyllotaxis-sacred-geometry') {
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

      if (i % 7 === 0 && glow > 0.25 && !palette.isLight) {
        const dg = ctx.createRadialGradient(px, py, 0, px, py, dotR * 3.5);
        dg.addColorStop(0, rgb01ToCss(inkCol, 0.55 * glow));
        dg.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(px, py, dotR * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(lerpRgb(inkCol, palette.accent, t), (0.35 + (1 - t) * 0.6) * (0.55 + glow * 0.45));
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (comp.styleId === 'organic-botanical-patterns') {
    // Clean Flat Nature Vector Border: spacious ivory/cream ground framed by curved stems, veined leaves & hanging vines
    if (!s.transparent && palette.isLight) {
      ctx.fillStyle = rgb01ToCss(palette.base, 1);
      ctx.fillRect(0, 0, w, h);
    }
    const leafColors = [
      palette.isLight ? rgb01ToHex(palette.primary) : '#2F8F6B',
      palette.isLight ? rgb01ToHex(palette.secondary) : '#59B491',
      palette.isLight ? rgb01ToHex(palette.accent) : '#D98555',
    ];

    const drawLeaf = (x: number, y: number, ang: number, len: number, widthFactor: number, colHex: string, drawVein: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = colHex;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.42, -len * widthFactor, len, 0);
      ctx.quadraticCurveTo(len * 0.42, len * widthFactor, 0, 0);
      ctx.fill();

      if (drawVein) {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = Math.max(0.8, s.scale * 1.15);
        ctx.beginPath();
        ctx.moveTo(len * 0.08, 0);
        ctx.lineTo(len * 0.85, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const stemCount = Math.round((32 + density * 24) * compMult);
    for (let i = 0; i < stemCount; i++) {
      const zone = rng();
      const fromSide = zone < 0.28;
      const fromTop = zone >= 0.28 && zone < 0.46;
      const sx = fromSide ? (rng() < 0.5 ? 0 : w) : rng() * w;
      const sy = fromTop ? 0 : fromSide ? h * (0.28 + rng() * 0.68) : h;
      const col = leafColors[i % leafColors.length];
      const len = minDim * (0.14 + rng() * 0.2) * geoScale;
      const baseAng = fromTop
        ? Math.PI * 0.5 + (rng() - 0.5) * 0.72
        : fromSide
          ? (sx === 0 ? -0.35 - rng() * 0.5 : -Math.PI + 0.35 + rng() * 0.5)
          : -Math.PI * 0.5 + (rng() - 0.5) * 0.82;

      drawLeaf(sx, sy, baseAng, len, 0.16 + rng() * 0.14, col, true);

      if (i % 2 === 0) {
        const subLen = len * 0.48;
        for (let k = 1; k <= 3; k++) {
          const dist = len * (0.26 + k * 0.2);
          const lx = sx + Math.cos(baseAng) * dist;
          const ly = sy + Math.sin(baseAng) * dist;
          drawLeaf(lx, ly, baseAng + (k % 2 === 0 ? 0.68 : -0.68), subLen, 0.28, leafColors[(i + k) % leafColors.length], true);
        }
      }

      if (i % 5 === 0) {
        const tx = sx + Math.cos(baseAng) * len * 0.92;
        const ty = sy + Math.sin(baseAng) * len * 0.92;
        const pRad = minDim * 0.022 * geoScale;
        ctx.fillStyle = leafColors[(i + 2) % leafColors.length];
        for (let p = 0; p < 5; p++) {
          const pa = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(tx + Math.cos(pa) * pRad * 0.72, ty + Math.sin(pa) * pRad * 0.72, pRad * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F7D36C';
        ctx.beginPath();
        ctx.arc(tx, ty, pRad * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Luminous translucent multi-cluster concentric wave interference
  const clusterCount = Math.round((4 + density * 6) * compMult);
  for (let c = 0; c < clusterCount; c++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const maxR = minDim * (0.28 + rng() * 0.36) * geoScale;
    const step = (minDim / Math.round(24 + density * 32)) * geoScale;

    if (glow > 0.2 && !palette.isLight) {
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
      const alpha = (1 - rt * 0.68) * (palette.isLight ? 0.58 : 0.42 + glow * 0.52);
      ctx.strokeStyle = rgb01ToCss(lerpRgb(inkCol, palette.accent, rt), alpha);
      ctx.lineWidth = Math.max(0.85, s.scale * (1.75 - rt * 0.72) * lineScale);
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

  const inkCol = getContrastInk(palette);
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
      if (isGlowPass && (glow < 0.2 || palette.isLight)) continue;
      ctx.strokeStyle = rgb01ToCss(isGlowPass ? palette.accent : inkCol, isGlowPass ? 0.18 * glow : 0.48 + glow * 0.45);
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
      const col = lerpRgb(palette.secondary, inkCol, Math.sin(bt * Math.PI));

      ctx.strokeStyle = rgb01ToCss(col, (0.24 + Math.sin(bt * Math.PI) * 0.54) * (0.52 + glow * 0.48));
      ctx.lineWidth = Math.max(0.8, s.scale * (1.1 + (1 - Math.abs(bt - 0.5)) * 1.4) * lineScale);
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const env = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 1.4);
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
    const col = lerpRgb(palette.secondary, inkCol, Math.sin(t * Math.PI));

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

// 4D. Moiré Interference, Ribbed Light Stripes & Heated Fluted Architectural Glass Bars
function renderMoirePatterns(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  const cols = clamp(Math.round(w / 12), 140, 320);

  ctx.save();
  if (comp.styleId === 'op-art-checkerboard-warp') {
    const fx = w * comp.focalPoint[0];
    const fy = h * comp.focalPoint[1];
    const cellsX = clamp(Math.round((12 + density * 18) / geoScale), 8, 36);
    const cellsY = clamp(Math.round(cellsX * (h / w)), 6, 32);
    const stepX = w / cellsX;
    const stepY = h / cellsY;
    const warpStr = 0.25 + warp * 1.25;
    const inkCol = getContrastInk(palette);

    const distortPt = (px: number, py: number): [number, number] => {
      const dx = px - fx;
      const dy = py - fy;
      const dist = Math.hypot(dx, dy);
      const normDist = dist / Math.max(1, minDim * 0.55);
      const ripple = Math.sin(normDist * Math.PI * 2.4 + s.seedFloat) * Math.exp(-normDist * 0.9);
      const bulge = 1 + ripple * 0.35 * warpStr;
      const swirl = (1 - Math.min(1, normDist * 0.65)) * 0.28 * warpStr * Math.sin(comp.lightAngle + normDist);
      const rx = dx * Math.cos(swirl) - dy * Math.sin(swirl);
      const ry = dx * Math.sin(swirl) + dy * Math.cos(swirl);
      return [fx + rx * bulge, fy + ry * bulge];
    };

    for (let r = -2; r < cellsY + 2; r++) {
      for (let c = -2; c < cellsX + 2; c++) {
        const isDark = (r + c) % 2 === 0;
        const p0 = distortPt(c * stepX, r * stepY);
        const p1 = distortPt((c + 1) * stepX, r * stepY);
        const p2 = distortPt((c + 1) * stepX, (r + 1) * stepY);
        const p3 = distortPt(c * stepX, (r + 1) * stepY);

        const cx = (p0[0] + p2[0]) * 0.5;
        const cy = (p0[1] + p2[1]) * 0.5;
        const distGlow = Math.exp(-Math.hypot(cx - fx, cy - fy) / (minDim * 0.45));
        ctx.fillStyle = isDark
          ? rgb01ToCss(palette.primary, 0.85)
          : rgb01ToCss(distGlow > 0.45 ? palette.accent : inkCol, 0.78 + distGlow * 0.18 * glow);
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (comp.styleId === 'stripes-chevrons-rhythms' || comp.styleId === 'ribbed-gradient-bars') {
    // Architectural Vertical Fluted Glass Bars refracting a luminous heated orb sweep
    const vertical = comp.styleId === 'ribbed-gradient-bars' || comp.variantFloat < 0.72;
    const bands = Math.round((16 + density * 24) * compMult);
    const fx = w * comp.focalPoint[0];
    const fy = h * comp.focalPoint[1];

    if (!s.transparent) {
      ctx.fillStyle = palette.isLight ? rgb01ToCss(palette.base, 1) : '#05060A';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    if (vertical) {
      const step = w / bands;
      for (let i = 0; i < bands; i++) {
        const x = i * step;
        const bx = x + step * 0.5;
        const dx = (bx - fx) / (w * 0.65);
        const luma = clamp(1.05 - Math.abs(dx) * 0.85, 0.14, 1.0);
        const barG = ctx.createLinearGradient(x, 0, x + step, 0);
        barG.addColorStop(0, rgb01ToCss(palette.base, 0.02));
        barG.addColorStop(0.16, rgb01ToCss(palette.primary, 0.25 * luma));
        barG.addColorStop(0.42, rgb01ToCss(palette.secondary, (0.45 + glow * 0.42) * luma));
        barG.addColorStop(0.56, rgb01ToCss(palette.accent, (0.72 + glow * 0.28) * luma));
        barG.addColorStop(0.72, rgb01ToCss(palette.highlight, (0.85 + glow * 0.15) * luma * (1 - Math.abs(dx) * 0.45)));
        barG.addColorStop(0.88, rgb01ToCss(palette.primary, 0.12 * luma));
        barG.addColorStop(1, 'rgba(0,0,0,0)');

        // Vertical focal temperature envelope
        const vEnv = ctx.createLinearGradient(0, 0, 0, h);
        const fyNorm = clamp(fy / h, 0.2, 0.8);
        vEnv.addColorStop(0, 'rgba(0,0,0,0.35)');
        vEnv.addColorStop(fyNorm, 'rgba(255,255,255,1)');
        vEnv.addColorStop(1, 'rgba(0,0,0,0.4)');
        void vEnv;

        ctx.fillStyle = barG;
        ctx.fillRect(x, 0, step * 0.88, h);
      }
    } else {
      const step = h / bands;
      for (let i = 0; i < bands; i++) {
        const y = i * step;
        const luma = 0.28 + 0.72 * Math.pow(Math.max(0, Math.sin((i / Math.max(1, bands)) * Math.PI)), 0.75);
        const barG = ctx.createLinearGradient(0, y, 0, y + step);
        barG.addColorStop(0, rgb01ToCss(palette.base, 0.04));
        barG.addColorStop(0.22, rgb01ToCss(palette.primary, 0.22 * luma));
        barG.addColorStop(0.5, rgb01ToCss(palette.highlight, (0.48 + glow * 0.45) * luma));
        barG.addColorStop(0.84, rgb01ToCss(palette.secondary, 0.16 * luma));
        barG.addColorStop(1, rgb01ToCss(palette.base, 0.02));
        ctx.fillStyle = barG;
        ctx.fillRect(0, y, w, step * 0.88);
      }
    }
    ctx.restore();
    return;
  }

  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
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

// 4E. Silky Cyan Particle Crest, Twisted Figure-8 Dual-Tone Ribbon, Data Spikes & Strange Attractors
function renderParticleField(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, lineScale, geoScale, comp } = s;

  const inkCol = getContrastInk(palette);
  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  if (comp.styleId === 'strange-attractors') {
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
        spd > 0.65 ? inkCol : spd > 0.35 ? palette.accent : palette.secondary,
        (0.16 + spd * 0.38) * (0.55 + glow * 0.55)
      );
      ctx.beginPath();
      ctx.arc(sx, sy, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Reference Variant A (<0.34): Silky Smooth Cyan/Blue Single-Sheet Particle Wave Crest
  if (comp.variantFloat < 0.34) {
    const cols = clamp(Math.round(74 + density * 60), 65, 130);
    const rows = clamp(Math.round(36 + density * 28), 32, 68);
    for (let r = 0; r < rows; r++) {
      const vt = r / Math.max(1, rows - 1);
      const ribbonFade = Math.sin(vt * Math.PI);
      for (let c = 0; c < cols; c++) {
        const ut = c / Math.max(1, cols - 1);
        const px = ut * w;
        const primarySwell = Math.sin(ut * Math.PI * 2.1 + 0.4 + s.seedFloat * 0.15) * h * 0.16 * (0.6 + depth * 0.5);
        const foldOffset = (vt - 0.5) * minDim * (0.08 + 0.24 * Math.abs(Math.cos(ut * Math.PI * 1.4 + 0.8))) * geoScale;
        const py = h * 0.52 + primarySwell + foldOffset;

        const crest = Math.pow(clamp(1 - Math.abs(vt - 0.5) * 1.8, 0, 1), 1.6);
        const dotR = Math.max(0.75, s.scale * (0.9 + crest * 2.1) * lineScale);
        const alpha = ribbonFade * (0.28 + crest * 0.68) * (0.5 + glow * 0.5);
        ctx.fillStyle = rgb01ToCss(crest > 0.65 ? inkCol : palette.accent, alpha);
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Reference Variant B (0.34..0.68): Twisted Figure-8 Dual-Tone Coral/Red-to-Cyan Particle Ribbon
  if (comp.variantFloat < 0.68) {
    const cols = clamp(Math.round(80 + density * 64), 70, 140);
    const rows = clamp(Math.round(28 + density * 24), 24, 54);
    const warmStart: [number, number, number] = lerpRgb(palette.secondary, [0.98, 0.34, 0.28], 0.65);
    for (let c = 0; c < cols; c++) {
      const ut = c / Math.max(1, cols - 1);
      const x = -w * 0.04 + ut * w * 1.08;
      const twistPhase = ut * Math.PI * 2.6 + s.seedFloat * 0.2;
      const centerWave = Math.sin(ut * Math.PI * 1.7 - 0.3) * h * 0.14 * depth;
      const widthSin = Math.sin(twistPhase);
      for (let r = 0; r < rows; r++) {
        const vt = r / Math.max(1, rows - 1) - 0.5;
        const py = h * 0.5 + centerWave + vt * widthSin * minDim * 0.42 * geoScale;
        const edgeGlow = Math.pow(clamp(Math.abs(vt) * 2.0, 0, 1), 1.8);
        const colMix = lerpRgb(warmStart, palette.accent, clamp(ut * 1.15 - 0.1, 0, 1));
        const dotR = Math.max(0.8, s.scale * (0.85 + edgeGlow * 1.95) * lineScale);
        const alpha = (0.24 + edgeGlow * 0.7) * (0.52 + glow * 0.48);
        ctx.fillStyle = rgb01ToCss(edgeGlow > 0.85 ? inkCol : colMix, alpha);
        ctx.beginPath();
        ctx.arc(x, py, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Dual-tone 3D perspective particle wave surface (includes vertical Telemetry Data Spikes variant on crests)
  const hasDataSpikes = comp.variantFloat >= 0.68;
  const cols = clamp(Math.round(56 + density * 54), 50, 115);
  const rows = clamp(Math.round(44 + density * 42), 40, 95);
  const pitch = 0.55 + depth * 0.32;
  const yaw = comp.lightAngle * 0.32;
  const warmTone = lerpRgb(palette.secondary, [0.98, 0.42, 0.16], 0.45);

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
      const bright = Math.pow(ridge, 2.0);

      const rx = xNorm * Math.cos(yaw) - zNorm * Math.sin(yaw);
      const rz = xNorm * Math.sin(yaw) + zNorm * Math.cos(yaw);
      const persp = 1.45 / Math.max(0.45, 1.35 + rz * pitch);
      const px = w * 0.5 + rx * w * 0.72 * persp;
      const py = h * 0.54 + (rz * 0.42 * h - wave * minDim * 0.085 * depth) * persp;

      const dualCol = lerpRgb(warmTone, palette.accent, clamp(ut * 0.7 + (1 - ridge) * 0.35, 0, 1));
      const pCol = bright > 0.78 ? inkCol : dualCol;

      if (hasDataSpikes && wave > 0.52 && (r + c) % 4 === 0) {
        const spikeH = minDim * (0.04 + (wave - 0.5) * 0.18) * persp;
        const sg = ctx.createLinearGradient(px, py - spikeH, px, py);
        sg.addColorStop(0, rgb01ToCss(inkCol, 0.88));
        sg.addColorStop(1, rgb01ToCss(dualCol, 0.08));
        ctx.strokeStyle = sg;
        ctx.lineWidth = Math.max(0.8, s.scale * 1.15 * lineScale);
        ctx.beginPath();
        ctx.moveTo(px, py - spikeH);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px, py - spikeH, Math.max(1.2, s.scale * 2.1 * persp), 0, Math.PI * 2);
        ctx.fillStyle = rgb01ToCss(inkCol, 0.92);
        ctx.fill();
      }

      const dotR = Math.max(0.75, s.scale * (0.95 + bright * 2.8) * persp * 0.85 * lineScale);
      if (bright > 0.78 && glow > 0.28 && !palette.isLight) {
        const dg = ctx.createRadialGradient(px, py, 0, px, py, dotR * 3.2);
        dg.addColorStop(0, rgb01ToCss(inkCol, 0.55 * glow));
        dg.addColorStop(1, rgb01ToCss(palette.accent, 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(px, py, dotR * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = rgb01ToCss(
        pCol,
        clamp((0.24 + bright * 0.74) * (0.52 + glow * 0.55), 0.1, 1)
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

// 4G. Layered Paper-Cut Waves (Topographic Strata & Diagonal Sweeping Ribbons) with Drop Shadows
function renderPaperCutWaves(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, depth, warp, geoScale, comp } = s;
  const strata = Math.round(6 + density * 4);
  const cols = clamp(Math.round(w / 8), 160, 360);
  const isDiagonalSweep = comp.variantFloat >= 0.55;

  const topCol = palette.isLight ? palette.base : lerpRgb(palette.base, palette.primary, 0.25);
  const botCol = palette.isLight ? palette.accent : palette.highlight;

  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = rgb01ToCss(topCol, 1);
    ctx.fillRect(0, 0, w, h);
  }

  for (let l = 1; l <= strata; l++) {
    const lt = l / strata;
    const amp = minDim * (0.048 + 0.068 * depth) * geoScale;
    const layerCol =
      lt < 0.35
        ? lerpRgb(topCol, palette.primary, lt / 0.35)
        : lt < 0.72
          ? lerpRgb(palette.primary, palette.secondary, (lt - 0.35) / 0.37)
          : lerpRgb(palette.secondary, botCol, (lt - 0.72) / 0.28);

    ctx.save();
    ctx.shadowColor = palette.isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(0, 0, 0, 0.46)';
    ctx.shadowBlur = minDim * (0.018 + depth * 0.025);
    ctx.shadowOffsetY = -minDim * 0.008;
    ctx.shadowOffsetX = isDiagonalSweep ? -minDim * 0.006 : 0;

    ctx.beginPath();
    ctx.moveTo(0, h + 20);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const n = fbm2D(u * (2.1 + warp * 1.3), l * 0.72 + comp.variantFloat * 4, s.seedFloat, 2);
      const yAnchor = isDiagonalSweep
        ? h * (0.05 + lt * 0.92 + (u - 0.5) * 0.42)
        : h * (0.14 + lt * 0.78);
      const y = yAnchor + Math.sin(u * (3.8 + l * 0.35) + n * 3.2 + l * 1.1) * amp;
      ctx.lineTo(u * w, y);
    }
    ctx.lineTo(w, h + 20);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, rgb01ToCss(lerpRgb(layerCol, palette.highlight, 0.14), 1));
    grad.addColorStop(1, rgb01ToCss(layerCol, 1));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// 4H. Minimal Flat Layered Landscape (Sky, Flat Puffy Clouds, V-Birds, Sun/Moon, Mountains, Pines & Reflected Lake)
function renderFlatLandscape(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, depth, glow } = s;

  ctx.save();
  // Smooth Sky Gradient
  const skyG = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  skyG.addColorStop(0, rgb01ToCss(palette.isLight ? palette.primary : palette.base, 1));
  skyG.addColorStop(0.55, rgb01ToCss(palette.secondary, 1));
  skyG.addColorStop(1, rgb01ToCss(palette.isLight ? palette.base : palette.accent, 0.92));
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, w, h);

  // Clean Sun / Moon Disc behind mountain peaks
  const sunX = w * (0.28 + rng() * 0.44);
  const sunY = h * (0.2 + rng() * 0.15);
  const sunR = minDim * (0.068 + glow * 0.032);
  const sunG = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 2.5);
  sunG.addColorStop(0, rgb01ToCss(palette.highlight, 0.96));
  sunG.addColorStop(0.42, rgb01ToCss(palette.highlight, 0.85));
  sunG.addColorStop(0.44, rgb01ToCss(palette.accent, 0.24));
  sunG.addColorStop(1, rgb01ToCss(palette.accent, 0));
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp Flat Stylized Puffy Vector Clouds
  const cloudCount = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < cloudCount; i++) {
    const cx = w * (0.14 + (i / cloudCount) * 0.72 + (rng() - 0.5) * 0.1);
    const cy = h * (0.14 + rng() * 0.18);
    const cw = minDim * (0.12 + rng() * 0.08);
    const ch = cw * 0.34;
    ctx.fillStyle = rgb01ToCss(palette.highlight, palette.isLight ? 0.88 : 0.45);
    ctx.beginPath();
    ctx.roundRect(cx - cw * 0.5, cy, cw, ch * 0.72, ch * 0.36);
    ctx.arc(cx - cw * 0.18, cy, ch * 0.62, 0, Math.PI * 2);
    ctx.arc(cx + cw * 0.14, cy - ch * 0.08, ch * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny Minimalist V-Shaped Bird Silhouettes
  const birdCount = 4 + Math.floor(rng() * 5);
  ctx.strokeStyle = rgb01ToCss(palette.isLight ? palette.primary : palette.highlight, 0.62);
  ctx.lineWidth = Math.max(1.0, s.scale * 1.35);
  ctx.lineCap = 'round';
  for (let b = 0; b < birdCount; b++) {
    const bx = w * (0.18 + rng() * 0.64);
    const by = h * (0.12 + rng() * 0.24);
    const bs = minDim * (0.009 + rng() * 0.008);
    ctx.beginPath();
    ctx.moveTo(bx - bs, by + bs * 0.4);
    ctx.quadraticCurveTo(bx - bs * 0.45, by - bs * 0.35, bx, by + bs * 0.2);
    ctx.quadraticCurveTo(bx + bs * 0.45, by - bs * 0.35, bx + bs, by + bs * 0.4);
    ctx.stroke();
  }

  const horizonY = h * 0.64;
  const cols = clamp(Math.round(w / 10), 140, 320);

  // 4 Stepped Atmospheric Mountain Ridges (stored for mirror lake reflection)
  const ridgeLayers = 4;
  const mountainSilhouettes: Array<{ pts: Array<[number, number]>; col: [number, number, number] }> = [];
  for (let m = 0; m < ridgeLayers; m++) {
    const mt = m / (ridgeLayers - 1);
    const yBase = h * (0.36 + mt * 0.22);
    const amp = minDim * (0.14 - mt * 0.04) * (0.7 + depth * 0.4);
    const mCol = lerpRgb(palette.secondary, palette.isLight ? palette.primary : palette.base, 0.25 + mt * 0.7);
    const pts: Array<[number, number]> = [];

    ctx.beginPath();
    ctx.moveTo(0, horizonY + 2);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const n = fbm2D(u * (3.2 + m * 1.1), m * 2.1, s.seedFloat, 3);
      const ridge = 1 - Math.abs(n * 2 - 1);
      const y = yBase - ridge * amp;
      pts.push([u * w, y]);
      ctx.lineTo(u * w, y);
    }
    ctx.lineTo(w, horizonY + 2);
    ctx.closePath();
    ctx.fillStyle = rgb01ToCss(mCol, 1);
    ctx.fill();
    mountainSilhouettes.push({ pts, col: mCol });
  }

  // Silhouette Pine / Conifer Treeline along Shoreline
  const treeCount = Math.round(70 + density * 90);
  const treeInk = palette.isLight ? lerpRgb(palette.primary, [0.08, 0.12, 0.18], 0.45) : palette.base;
  ctx.fillStyle = rgb01ToCss(treeInk, 1);
  for (let i = 0; i < treeCount; i++) {
    const tx = (i / treeCount) * w + (rng() - 0.5) * (w / treeCount);
    const th = minDim * (0.025 + rng() * 0.055);
    const tw = th * 0.42;
    ctx.beginPath();
    ctx.moveTo(tx, horizonY - th);
    ctx.lineTo(tx + tw, horizonY + 2);
    ctx.lineTo(tx - tw, horizonY + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Calm Reflective Lake Bottom Section + Inverted Mountain Silhouette Reflection
  const lakeG = ctx.createLinearGradient(0, horizonY, 0, h);
  lakeG.addColorStop(0, rgb01ToCss(lerpRgb(palette.secondary, palette.highlight, 0.34), 0.98));
  lakeG.addColorStop(0.55, rgb01ToCss(palette.primary, 0.98));
  lakeG.addColorStop(1, rgb01ToCss(palette.isLight ? palette.primary : palette.base, 1));
  ctx.fillStyle = lakeG;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle inverted reflection of nearest mountain ridges clipped in lake
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, w, h - horizonY);
  ctx.clip();
  for (let m = ridgeLayers - 2; m < ridgeLayers; m++) {
    const sil = mountainSilhouettes[m];
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (const [px, py] of sil.pts) {
      ctx.lineTo(px, horizonY + (horizonY - py) * 0.58);
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fillStyle = rgb01ToCss(sil.col, 0.24);
    ctx.fill();
  }
  ctx.restore();

  // Horizontal Water Shimmer Ripples
  const rippleCount = 36;
  for (let r = 0; r < rippleCount; r++) {
    const rt = r / rippleCount;
    const ry = horizonY + rt * (h - horizonY);
    const rw = minDim * (0.08 + rt * 0.28) * (0.4 + rng() * 0.6);
    const rx = sunX + (rng() - 0.5) * w * (0.18 + rt * 0.55) - rw * 0.5;
    ctx.fillStyle = rgb01ToCss(palette.highlight, (0.28 - rt * 0.16) * (0.5 + glow * 0.5));
    ctx.fillRect(rx, ry, rw, Math.max(1, s.scale * (1.2 + rt * 1.8)));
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

// 5A. Parallel U-Bend Neon Ribbons & Silk Waves
function renderFlowWaves(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;

  // Special Mode B: Sleek Parallel Multi-Line U-Bend Neon Tube Ribbon sweeping asymmetrically
  if (comp.styleId === 'abstract-ribbons-swirls' && comp.variantFloat < 0.55) {
    const strands = Math.round(16 + density * 14);
    const inkCol = getContrastInk(palette);
    const onRight = comp.focalPoint[0] >= 0.45;
    const anchorX = onRight ? w * 0.68 : w * 0.32;
    const anchorY = h * 0.48;

    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
    const baseR = minDim * 0.18 * geoScale;

    for (let i = 0; i < strands; i++) {
      const t = i / Math.max(1, strands - 1);
      const off = (t - 0.5) * minDim * 0.24 * geoScale;
      const rad = Math.max(minDim * 0.05, baseR + off);
      const col = lerpRgb(palette.secondary, t > 0.75 ? inkCol : palette.accent, t);

      ctx.strokeStyle = rgb01ToCss(col, (0.35 + (1 - Math.abs(t - 0.5)) * 0.55) * (0.55 + glow * 0.45));
      ctx.lineWidth = Math.max(0.85, s.scale * (1.2 + (i % 4 === 0 ? 1.1 : 0)) * lineScale);
      ctx.beginPath();
      if (onRight) {
        ctx.moveTo(w * 1.05, anchorY - rad);
        ctx.lineTo(anchorX, anchorY - rad);
        ctx.arc(anchorX, anchorY, rad, -Math.PI * 0.5, Math.PI * 0.5, true);
        ctx.lineTo(w * 1.05, anchorY + rad);
      } else {
        ctx.moveTo(-w * 0.05, anchorY - rad);
        ctx.lineTo(anchorX, anchorY - rad);
        ctx.arc(anchorX, anchorY, rad, -Math.PI * 0.5, Math.PI * 0.5, false);
        ctx.lineTo(-w * 0.05, anchorY + rad);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const ribbons = Math.round((14 + density * 22) * compMult);
  const cols = clamp(Math.round(w / 10), 150, 360);
  const amp = minDim * (0.14 + depth * 0.2) * geoScale;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  for (let b = 0; b < ribbons; b++) {
    const bt = b / Math.max(1, ribbons - 1);
    const yBase = h * (0.08 + bt * 0.84);
    const ribbonThick = minDim * (0.035 + 0.08 * (1 - Math.abs(bt - 0.5))) * geoScale;
    const isAccent = b % 3 === 0;
    const isHighlight = b % 5 === 0;
    const bodyCol = palette.isLight
      ? isAccent
        ? palette.secondary
        : palette.primary
      : isHighlight
        ? palette.highlight
        : isAccent
          ? palette.accent
          : palette.secondary;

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

    const bodyGrad = ctx.createLinearGradient(0, yBase - amp, w, yBase + amp);
    bodyGrad.addColorStop(0, rgb01ToCss(palette.primary, palette.isLight ? 0.08 : 0.05));
    bodyGrad.addColorStop(
      0.5,
      rgb01ToCss(bodyCol, palette.isLight ? 0.16 : (isHighlight ? 0.22 : 0.15) * (0.5 + glow * 0.5))
    );
    bodyGrad.addColorStop(1, rgb01ToCss(palette.secondary, palette.isLight ? 0.08 : 0.05));

    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let c = 1; c <= cols; c++) ctx.lineTo(topPts[c][0], topPts[c][1]);
    for (let c = cols; c >= 0; c--) ctx.lineTo(botPts[c][0], botPts[c][1]);
    ctx.closePath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.strokeStyle = rgb01ToCss(
      palette.isLight
        ? lerpRgb(palette.highlight, palette.accent, isHighlight ? 0.15 : 0.45)
        : isHighlight
          ? palette.highlight
          : palette.accent,
      (isHighlight ? 0.55 : 0.32) * (0.5 + glow * 0.5)
    );
    ctx.lineWidth = Math.max(0.8, s.scale * (isHighlight ? 1.85 : 1.1) * lineScale);
    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let c = 1; c <= cols; c++) ctx.lineTo(topPts[c][0], topPts[c][1]);
    ctx.stroke();
  }
  ctx.restore();
}

// 5B. Curl-Noise Smoke/Ink Streams & Sleek Optical Fiber Light Trails with Glowing Bead Heads
function renderLightTrails(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, warp, compMult, lineScale, geoScale, comp } = s;
  const isCurlSmoke = comp.styleId === 'curl-noise-smoke-ink' || comp.variantFloat > 0.55;

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  ctx.lineCap = 'round';

  if (isCurlSmoke) {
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

  // Sleek tapered optical fiber light streams tipped with luminous circular bead heads
  const count = Math.round((34 + density * 46) * compMult);
  const inkCol = getContrastInk(palette);

  for (let i = 0; i < count; i++) {
    const startU = -0.05 + rng() * 0.22;
    const lenU = 0.28 + rng() * 0.56;
    const endU = startU + lenU;
    const bandOffset = (rng() - 0.5) * h * 0.28;

    const evalCurve = (u: number): [number, number] => [
      u * w,
      h * 0.68 - Math.pow(Math.max(0, u), 1.1) * h * 0.44 + Math.sin(u * Math.PI * 1.8) * h * 0.1 + bandOffset,
    ];

    const [sx, sy] = evalCurve(startU);
    const [ex, ey] = evalCurve(endU);
    const hot = i % 4 === 0;

    if (!Number.isFinite(sx) || !Number.isFinite(sy) || !Number.isFinite(ex) || !Number.isFinite(ey)) {
      continue;
    }

    const grad = ctx.createLinearGradient(sx, sy, ex, ey);
    grad.addColorStop(0, rgb01ToCss(palette.primary, 0));
    grad.addColorStop(0.65, rgb01ToCss(palette.accent, (hot ? 0.58 : 0.26) * (0.5 + glow * 0.5)));
    grad.addColorStop(1, rgb01ToCss(inkCol, (hot ? 0.94 : 0.65) * (0.55 + glow * 0.45)));

    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(0.75, s.scale * (hot ? 1.85 : 0.95) * lineScale);
    ctx.beginPath();
    const steps = 22;
    for (let k = 0; k <= steps; k++) {
      const [px, py] = evalCurve(startU + (k / steps) * lenU);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Crisp luminous bead head at stream tip
    const headR = Math.max(1.5, s.scale * (hot ? 3.2 : 2.0) * lineScale);
    if (hot && glow > 0.2) {
      const hg = ctx.createRadialGradient(ex, ey, 0, ex, ey, headR * 4.0);
      hg.addColorStop(0, rgb01ToCss(inkCol, 0.88));
      hg.addColorStop(0.35, rgb01ToCss(palette.accent, 0.42 * glow));
      hg.addColorStop(1, rgb01ToCss(palette.base, 0));
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(ex, ey, headR * 4.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = rgb01ToCss(hot ? inkCol : palette.accent, 0.94);
    ctx.beginPath();
    ctx.arc(ex, ey, headR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 5C. Topographic Elevation Contours & Shaded 3D Terrain Mesh
function renderTopographicElevation(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;

  if (comp.styleId === '3d-terrain-elevation-mesh') {
    // Clean horizon-faded glowing topographic ridge curves (no opaque polygon fills overlapping strokes)
    const slices = Math.round((24 + density * 22) * compMult);
    const cols = clamp(Math.round(w / 8), 160, 360);
    const inkCol = getContrastInk(palette);
    ctx.save();
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
    const horizonY = h * 0.22;

    for (let i = 0; i < slices; i++) {
      const zt = i / Math.max(1, slices - 1);
      const yBase = horizonY + Math.pow(zt, 1.32) * (h * 0.84);
      const amp = minDim * (0.08 + depth * 0.15) * (0.35 + zt * 0.85) * geoScale;

      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const n = fbm2D(u * (3.0 + warp * 2.0), zt * 2.5, s.seedFloat, 4);
        const ridge = Math.pow(Math.max(0, 1 - Math.abs(n * 2 - 1)), 1.65);
        const y = yBase - ridge * amp;
        if (c === 0) ctx.moveTo(u * w, y);
        else ctx.lineTo(u * w, y);
      }

      const st = clamp(zt / 0.28, 0, 1);
      const horizonFade = st * st * (3 - 2 * st);
      const alpha = horizonFade * (0.24 + zt * 0.64) * (0.58 + glow * 0.42);
      ctx.strokeStyle = rgb01ToCss(i % 4 === 0 ? inkCol : palette.accent, alpha);
      ctx.lineWidth = Math.max(0.85, s.scale * (0.9 + zt * 1.3) * lineScale);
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
  const inkCol = getContrastInk(palette);
  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  for (let l = 1; l < levels; l++) {
    const thresh = 0.2 + (l / levels) * 0.6;
    const major = l % 3 === 0;
    ctx.strokeStyle = rgb01ToCss(
      major ? inkCol : palette.accent,
      (major ? 0.58 : 0.36) * (0.65 + glow * 0.35)
    );
    ctx.lineWidth = Math.max(0.85, s.scale * (major ? 1.85 : 1.05) * lineScale);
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

// 5D. Optical Modulated Halftone Matrix & Swirled Op-Art Radial Dot Wave
function renderHalftoneMatrix(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, warp, lineScale, geoScale, comp } = s;
  const inkCol = getContrastInk(palette);

  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  // Swirled Op-Art Halftone Dot Wave Variant
  if (comp.variantFloat < 0.52) {
    const step = (minDim / Math.round(18 + density * 24)) * geoScale;
    const cx = w * comp.focalPoint[0];
    const cy = h * comp.focalPoint[1];

    for (let y = step * 0.5; y < h; y += step) {
      for (let x = step * 0.5; x < w; x += step) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy) / minDim;
        const ang = Math.atan2(dy, dx) + dist * (2.8 + warp * 3.5);
        const ripple = 0.5 + 0.5 * Math.sin(dist * 14.0 - Math.cos(ang * 2.0) * 2.4 + s.seedFloat * 0.3);
        const r = Math.max(0.4, step * 0.44 * Math.pow(Math.max(0, ripple), 1.35) * clamp(lineScale, 0.5, 1.4));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = rgb01ToCss(
          ripple > 0.72 ? inkCol : palette.accent,
          clamp((0.22 + ripple * 0.65) * (0.55 + glow * 0.45), 0.1, 0.95)
        );
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  const step = (minDim / Math.round(16 + density * 24)) * geoScale;
  const lx = Math.cos(comp.lightAngle);
  const ly = Math.sin(comp.lightAngle);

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
        d > 0.72 ? inkCol : palette.accent,
        (0.2 + d * 0.56) * (0.55 + glow * 0.45)
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

// 5E. Studio-Lit Isometric Architecture Pattern (Smooth Tonal Contrast, No Jagged Wire Outlines)
function renderIsometricArchitecture(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, geoScale } = s;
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
      const alpha = clamp(shade * (0.38 + glow * 0.52), 0.16, 0.94);

      const topG = ctx.createLinearGradient(x - size, y - size, x + size, y);
      topG.addColorStop(0, rgb01ToCss(lerpRgb(palette.accent, palette.highlight, 0.38), alpha * 0.88));
      topG.addColorStop(1, rgb01ToCss(palette.accent, alpha * 0.72));

      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size * cos30, y - size * sin30);
      ctx.lineTo(x, y);
      ctx.lineTo(x - size * cos30, y - size * sin30);
      ctx.closePath();
      ctx.fillStyle = topG;
      ctx.fill();

      const leftG = ctx.createLinearGradient(x - size * cos30, y - size * sin30, x, y + size);
      leftG.addColorStop(0, rgb01ToCss(palette.primary, alpha * 0.78));
      leftG.addColorStop(1, rgb01ToCss(lerpRgb(palette.primary, palette.base, 0.25), alpha * 0.65));
      ctx.beginPath();
      ctx.moveTo(x - size * cos30, y - size * sin30);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size * cos30, y + size * sin30);
      ctx.closePath();
      ctx.fillStyle = leftG;
      ctx.fill();

      const rightG = ctx.createLinearGradient(x, y, x + size * cos30, y + size * sin30);
      rightG.addColorStop(0, rgb01ToCss(lerpRgb(palette.secondary, palette.base, 0.3), alpha * 0.55));
      rightG.addColorStop(1, rgb01ToCss(palette.base, alpha * 0.5));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + size * cos30, y - size * sin30);
      ctx.lineTo(x + size * cos30, y + size * sin30);
      ctx.lineTo(x, y + size);
      ctx.closePath();
      ctx.fillStyle = rightG;
      ctx.fill();
    }
  }
  ctx.restore();
}

// 6A. Islamic Girih 8-Point Star Lattice, Japanese Seigaiha/Asanoha & Sacred Mandalas
function renderSacredIslamicPattern(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, lineScale, geoScale, comp } = s;
  const inkCol = getContrastInk(palette);
  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = rgb01ToCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (comp.styleId === 'sacred-mandala-symmetry') {
    const cx = w * comp.focalPoint[0];
    const cy = h * comp.focalPoint[1];
    const maxR = Math.max(w, h) * 0.52 * geoScale;
    const rings = Math.round(5 + density * 6);
    const petals = 12 + Math.floor(comp.variantFloat * 3) * 4;
    ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

    for (let rIdx = rings; rIdx >= 1; rIdx--) {
      const rt = rIdx / rings;
      const rad = maxR * rt;
      const col = lerpRgb(palette.primary, rIdx % 2 === 0 ? palette.accent : inkCol, rt * 0.85);
      ctx.strokeStyle = rgb01ToCss(col, (0.35 + (1 - rt * 0.4) * 0.5) * (0.55 + glow * 0.45));
      ctx.lineWidth = Math.max(0.8, s.scale * (1.2 + (rIdx % 3 === 0 ? 0.9 : 0)) * lineScale);

      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      for (let p = 0; p < petals; p++) {
        const ang = (p * Math.PI * 2) / petals + (rIdx % 2 === 0 ? Math.PI / petals : 0) + comp.lightAngle * 0.15;
        const innerR = rad * 0.72;
        const tipX = cx + Math.cos(ang) * rad;
        const tipY = cy + Math.sin(ang) * rad;
        const baseX = cx + Math.cos(ang) * innerR;
        const baseY = cy + Math.sin(ang) * innerR;
        const spread = (Math.PI / petals) * 0.85;
        const cp1X = cx + Math.cos(ang - spread) * (rad * 0.88);
        const cp1Y = cy + Math.sin(ang - spread) * (rad * 0.88);
        const cp2X = cx + Math.cos(ang + spread) * (rad * 0.88);
        const cp2Y = cy + Math.sin(ang + spread) * (rad * 0.88);

        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(cp1X, cp1Y, tipX, tipY);
        ctx.quadraticCurveTo(cp2X, cp2Y, baseX, baseY);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (comp.styleId === 'japanese-seigaiha-asanoha') {
    const step = minDim * (0.14 - density * 0.045) * geoScale;
    if (comp.variantFloat < 0.55) {
      // Seigaiha layered ocean wave scallops
      const rows = Math.ceil(h / (step * 0.45)) + 3;
      const cols = Math.ceil(w / step) + 2;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * step + (r % 2 === 0 ? 0 : step * 0.5);
          const cy = r * step * 0.45;
          for (let k = 4; k >= 1; k--) {
            const rad = (step * 0.52 * k) / 4;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
            if (!s.transparent && k === 4) {
              ctx.fillStyle = rgb01ToCss(lerpRgb(palette.base, palette.primary, ((r + c) % 3) * 0.25), 0.96);
              ctx.fill();
            }
            ctx.strokeStyle = rgb01ToCss(k === 4 ? inkCol : palette.accent, (0.35 + (4 - k) * 0.14) * (0.55 + glow * 0.45));
            ctx.lineWidth = Math.max(0.75, s.scale * 1.15 * lineScale);
            ctx.stroke();
          }
        }
      }
    } else {
      // Asanoha hemp-leaf hexagonal star tessellation
      const dx = step;
      const dy = step * 0.8660254;
      const cols = Math.ceil(w / dx) + 2;
      const rows = Math.ceil(h / dy) + 2;
      ctx.strokeStyle = rgb01ToCss(inkCol, 0.55 + glow * 0.35);
      ctx.lineWidth = Math.max(0.75, s.scale * 1.1 * lineScale);
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
          const cy = r * dy;
          const rad = step * 0.577;
          const pts: Array<[number, number]> = [];
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3 + Math.PI / 6;
            pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
          }
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const pA = pts[k];
            const pB = pts[(k + 1) % 6];
            ctx.moveTo(pA[0], pA[1]);
            ctx.lineTo(pB[0], pB[1]);
            ctx.moveTo(cx, cy);
            ctx.lineTo(pA[0], pA[1]);
            const mx = (pA[0] + pB[0]) * 0.5;
            const my = (pA[1] + pB[1]) * 0.5;
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + (mx - cx) * 0.65, cy + (my - cy) * 0.65);
          }
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    return;
  }

  // Islamic Girih 8-Point Star & Interlaced Octagonal Lattice
  const cell = minDim * (0.16 - density * 0.055) * geoScale;
  const cols = Math.ceil(w / cell) + 2;
  const rows = Math.ceil(h / cell) + 2;
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const cx = c * cell;
      const cy = r * cell;
      const starR = cell * 0.48;
      const innerR = cell * 0.21;

      // Two overlapping rotated squares forming an 8-point Khatam star
      for (let sq = 0; sq < 2; sq++) {
        const rot = sq * (Math.PI / 4);
        const sR = starR * 0.78;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = rot + (k * Math.PI) / 2;
          const px = cx + Math.cos(a) * sR;
          const py = cy + Math.sin(a) * sR;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = rgb01ToCss(sq === 0 ? palette.primary : palette.secondary, 0.22);
        ctx.fill();
        ctx.strokeStyle = rgb01ToCss(inkCol, 0.55 + glow * 0.35);
        ctx.lineWidth = Math.max(0.8, s.scale * 1.25 * lineScale);
        ctx.stroke();
      }

      // 8-point rosette inner star
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        const rad = k % 2 === 0 ? starR * 0.52 : innerR;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = rgb01ToCss(palette.accent, 0.7 + glow * 0.25);
      ctx.lineWidth = Math.max(0.75, s.scale * 1.05 * lineScale);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 6B. Space, Deep Nebula, Planetary Eclipse & Celestial Astrolabe
function renderSpaceCosmos(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, depth, warp, compMult, lineScale, geoScale, comp } = s;
  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = palette.isLight ? rgb01ToCss(palette.base, 1) : rgb01ToCss(lerpRgb(palette.base, [0.01, 0.015, 0.035], 0.65), 1);
    ctx.fillRect(0, 0, w, h);
  }

  // Deep Nebula gaseous clouds
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';
  const clouds = Math.round(7 + density * 7);
  for (let i = 0; i < clouds; i++) {
    const cx = (0.15 + rng() * 0.7) * w;
    const cy = (0.15 + rng() * 0.7) * h;
    const rx = minDim * (0.28 + rng() * 0.38) * geoScale;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    const col = i % 3 === 0 ? palette.accent : i % 3 === 1 ? palette.secondary : palette.primary;
    g.addColorStop(0, rgb01ToCss(col, (0.18 + depth * 0.16) * (0.55 + glow * 0.45)));
    g.addColorStop(0.5, rgb01ToCss(palette.primary, 0.08));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  // Multi-scale crisp starfield
  const starCount = Math.round((180 + density * 420) * compMult);
  for (let i = 0; i < starCount; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const isHero = i % 24 === 0;
    const sr = Math.max(0.6, s.scale * (isHero ? 2.6 : 0.7 + rng() * 1.4));
    const alpha = clamp((isHero ? 0.92 : 0.25 + rng() * 0.65) * (0.6 + glow * 0.4), 0.1, 0.98);
    ctx.fillStyle = rgb01ToCss(i % 5 === 0 ? palette.accent : palette.highlight, alpha);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    if (isHero && glow > 0.2) {
      ctx.strokeStyle = rgb01ToCss(palette.highlight, alpha * 0.65);
      ctx.lineWidth = Math.max(0.6, s.scale * 0.9);
      ctx.beginPath();
      ctx.moveTo(sx - sr * 4.5, sy);
      ctx.lineTo(sx + sr * 4.5, sy);
      ctx.moveTo(sx, sy - sr * 4.5);
      ctx.lineTo(sx, sy + sr * 4.5);
      ctx.stroke();
    }
  }

  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  if (comp.styleId === 'planetary-eclipse-rings') {
    const pR = minDim * 0.22 * geoScale;
    const corona = ctx.createRadialGradient(fx, fy, pR * 0.88, fx, fy, pR * (2.1 + glow * 0.8));
    corona.addColorStop(0, rgb01ToCss(palette.highlight, 0.85 * (0.5 + glow * 0.5)));
    corona.addColorStop(0.24, rgb01ToCss(palette.accent, 0.55 * (0.5 + glow * 0.5)));
    corona.addColorStop(0.6, rgb01ToCss(palette.secondary, 0.18));
    corona.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(fx, fy, pR * 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Dark occulting planet disc
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = rgb01ToCss(lerpRgb(palette.base, [0.01, 0.015, 0.025], 0.85), 1);
    ctx.beginPath();
    ctx.arc(fx, fy, pR, 0, Math.PI * 2);
    ctx.fill();

    // Tilted orbital ring
    ctx.globalCompositeOperation = 'screen';
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(comp.lightAngle * 0.4 + 0.35);
    ctx.strokeStyle = rgb01ToCss(palette.highlight, 0.62);
    ctx.lineWidth = Math.max(1.2, s.scale * 2.1 * lineScale);
    ctx.beginPath();
    ctx.ellipse(0, 0, pR * 1.95, pR * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (comp.styleId === 'constellation-astrolabe') {
    const rings = 5;
    for (let i = 1; i <= rings; i++) {
      const r = minDim * (0.1 + i * 0.085) * geoScale;
      ctx.strokeStyle = rgb01ToCss(i % 2 === 0 ? palette.accent : palette.highlight, (0.24 + (i / rings) * 0.38) * (0.6 + glow * 0.4));
      ctx.lineWidth = Math.max(0.75, s.scale * 1.15 * lineScale);
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.stroke();
      if (i % 2 === 1) {
        const ticks = 24 + i * 12;
        for (let t = 0; t < ticks; t++) {
          const a = (t * Math.PI * 2) / ticks + warp * 0.4;
          const len = t % 4 === 0 ? s.scale * 10 : s.scale * 4;
          ctx.beginPath();
          ctx.moveTo(fx + Math.cos(a) * r, fy + Math.sin(a) * r);
          ctx.lineTo(fx + Math.cos(a) * (r + len), fy + Math.sin(a) * (r + len));
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();
}

// 6C. Memphis Pop & Geometric Confetti
function renderMemphisPop(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, compMult, lineScale, geoScale } = s;
  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = rgb01ToCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  const cols = [palette.primary, palette.secondary, palette.accent, palette.highlight];
  const count = Math.round((28 + density * 38) * compMult);

  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const sz = minDim * (0.025 + rng() * 0.065) * geoScale;
    const rot = rng() * Math.PI * 2;
    const col = cols[i % cols.length];
    const kind = i % 5;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = rgb01ToCss(col, 0.88);
    ctx.strokeStyle = rgb01ToCss(palette.isLight ? [0.1, 0.12, 0.18] : palette.highlight, 0.82);
    ctx.lineWidth = Math.max(1.2, s.scale * 2.2 * lineScale);

    if (kind === 0) {
      // Pill capsule
      ctx.beginPath();
      ctx.roundRect(-sz, -sz * 0.34, sz * 2, sz * 0.68, sz * 0.34);
      ctx.fill();
      if (i % 2 === 0) ctx.stroke();
    } else if (kind === 1) {
      // Triangle
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.85);
      ctx.lineTo(sz * 0.8, sz * 0.65);
      ctx.lineTo(-sz * 0.8, sz * 0.65);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 2) {
      // Zigzag squiggle
      ctx.beginPath();
      for (let k = 0; k <= 5; k++) {
        const zx = -sz + (k / 5) * sz * 2;
        const zy = (k % 2 === 0 ? -1 : 1) * sz * 0.28;
        if (k === 0) ctx.moveTo(zx, zy);
        else ctx.lineTo(zx, zy);
      }
      ctx.strokeStyle = rgb01ToCss(col, 0.92);
      ctx.stroke();
    } else if (kind === 3) {
      // Half circle / arc
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.68, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    } else {
      // 3x3 mini dot cluster
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          ctx.beginPath();
          ctx.arc(dc * sz * 0.35, dr * sz * 0.35, Math.max(1.6, sz * 0.09), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

// 6D. Terrazzo Stone & Mineral Speckle
function renderTerrazzoStone(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, compMult, geoScale } = s;
  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = rgb01ToCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }
  const chipCols = [palette.primary, palette.secondary, palette.accent, lerpRgb(palette.base, palette.highlight, 0.5)];
  const chips = Math.round((90 + density * 220) * compMult);

  for (let i = 0; i < chips; i++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const r = minDim * (0.008 + Math.pow(rng(), 1.6) * 0.036) * geoScale;
    const sides = 4 + Math.floor(rng() * 4);
    const col = chipCols[i % chipCols.length];

    ctx.beginPath();
    for (let k = 0; k < sides; k++) {
      const a = (k * Math.PI * 2) / sides + rng() * 0.45;
      const rr = r * (0.55 + rng() * 0.65);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = rgb01ToCss(col, 0.72 + rng() * 0.25);
    ctx.fill();
  }
  ctx.restore();
}

// 6D-B. Individual 36-Shape Sticker, Burst & Seal Pattern Designer
function renderBadgeShapePatterns(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, compMult, lineScale, geoScale, comp } = s;
  const shapeDef = resolveBadgeShapeByIdOrIndex(
    comp.badgeShapeId || Math.floor(rng() * BADGE_SHAPES.length)
  );
  const shapeId = shapeDef.id;
  const layout = Math.floor(comp.variantFloat * 6) % 6;

  const cols = [palette.primary, palette.secondary, palette.accent, palette.highlight];
  const inkTone: [number, number, number] = palette.isLight
    ? lerpRgb(palette.primary, [0.1, 0.12, 0.18], 0.42)
    : lerpRgb(palette.highlight, [1, 1, 1], 0.25);
  const shadowTone: [number, number, number] = palette.isLight
    ? lerpRgb(palette.base, palette.primary, 0.22)
    : lerpRgb(palette.base, [0, 0, 0], 0.48);

  const baseStrokeW = Math.max(1.0, s.scale * 1.9 * lineScale);
  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  const drawShape = (
    cx: number,
    cy: number,
    radius: number,
    rot: number,
    fillCol: [number, number, number] | null,
    fillAlpha: number,
    strokeCol: [number, number, number] | null,
    strokeAlpha: number,
    strokeWidth: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    traceBadgeShapePath(ctx, shapeId, Math.max(2, radius));
    if (fillCol && fillAlpha > 0.01) {
      ctx.fillStyle = rgb01ToCss(fillCol, fillAlpha);
      ctx.fill('evenodd');
    }
    if (strokeCol && strokeAlpha > 0.01) {
      ctx.strokeStyle = rgb01ToCss(strokeCol, strokeAlpha);
      ctx.lineWidth = Math.max(0.75, strokeWidth);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  };

  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = rgb01ToCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  if (layout === 0) {
    // Swiss Precision Alternating Grid (filled + hairline outlined + inner center accent)
    const countX = Math.max(4, Math.round((5 + density * 6) / clamp(geoScale, 0.55, 1.8)));
    const cell = w / countX;
    const countY = Math.max(3, Math.ceil(h / cell) + 1);
    const startY = (h - (countY - 1) * cell) * 0.5;
    const rBase = cell * 0.36;

    for (let r = 0; r < countY; r++) {
      for (let c = 0; c < countX; c++) {
        const cx = (c + 0.5) * cell;
        const cy = startY + r * cell;
        const alt = (r + c) % 2 === 0;
        const rot = ((r * 3 + c * 5) % 4) * (Math.PI / 8) + comp.lightAngle * 0.15;
        const fillCol = cols[(r + c) % 3];

        if (alt) {
          drawShape(cx + rBase * 0.1, cy + rBase * 0.12, rBase, rot, shadowTone, 0.36, null, 0, 0);
          drawShape(cx, cy, rBase, rot, fillCol, 0.94, inkTone, 0.18, baseStrokeW * 0.7);
          drawShape(cx, cy, rBase * 0.32, -rot, palette.base, 0.85, null, 0, 0);
        } else {
          drawShape(cx, cy, rBase * 0.88, -rot * 0.6, null, 0, inkTone, 0.52, baseStrokeW);
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2, rBase * 0.11), 0, Math.PI * 2);
          ctx.fillStyle = rgb01ToCss(palette.accent, 0.82);
          ctx.fill();
        }
      }
    }
  } else if (layout === 1) {
    // Diagonal Pop-Sticker Staggered Repeat with Graphic Offset Drop Shadow
    const step = minDim * clamp((0.23 - density * 0.085) * geoScale, 0.09, 0.32);
    const rowH = step * 0.88;
    const rows = Math.ceil(h / rowH) + 3;
    const nCols = Math.ceil(w / step) + 3;

    for (let r = -1; r < rows; r++) {
      const offsetX = r % 2 === 0 ? 0 : step * 0.5;
      for (let c = -1; c < nCols; c++) {
        const cx = c * step + offsetX;
        const cy = r * rowH;
        const rnd = (Math.sin(r * 17.3 + c * 31.7) * 43758.5453) % 1;
        const u = Math.abs(rnd);
        const rad = step * (0.28 + u * 0.13);
        const rot = (u - 0.5) * 0.95 + comp.lightAngle * 0.35;
        const col = cols[(Math.abs(r * 2 + c) + Math.floor(u * 3)) % 3];

        if (u > 0.72) {
          drawShape(cx, cy, rad * 0.92, rot, null, 0, col, 0.78, baseStrokeW * 1.15);
          drawShape(cx, cy, rad * 0.5, rot + 0.2, col, 0.26, null, 0, 0);
        } else {
          const sx = rad * 0.13;
          const sy = rad * 0.15;
          drawShape(cx + sx, cy + sy, rad, rot, shadowTone, 0.42, null, 0, 0);
          drawShape(cx, cy, rad, rot, col, 0.92, palette.isLight ? palette.base : palette.highlight, 0.24, baseStrokeW * 0.65);
        }
      }
    }
  } else if (layout === 2) {
    // Hero Focal Badge with Clean Copy Space + Echo Rings & Micro-Stamps
    const heroOnRight = fx >= w * 0.5;
    const hx = heroOnRight ? clamp(fx, w * 0.62, w * 0.8) : clamp(fx, w * 0.2, w * 0.38);
    const hy = clamp(fy, h * 0.36, h * 0.66);
    const heroR = minDim * clamp(0.29 * geoScale, 0.2, 0.4);
    const rotBase = comp.lightAngle * 0.4;

    // Subtle concentric echo outlines around hero
    for (let k = 3; k >= 1; k--) {
      drawShape(
        hx,
        hy,
        heroR * (1 + k * 0.22),
        rotBase + k * 0.08,
        null,
        0,
        k === 1 ? palette.accent : inkTone,
        0.16 + (3 - k) * 0.1,
        baseStrokeW * (k === 1 ? 1.15 : 0.7)
      );
    }

    // Offset graphic backing + hero badge
    drawShape(hx + heroR * 0.06, hy + heroR * 0.07, heroR, rotBase + 0.04, shadowTone, 0.45, null, 0, 0);
    drawShape(hx, hy, heroR, rotBase, palette.primary, 0.96, palette.accent, 0.42, baseStrokeW * 1.1);
    drawShape(hx, hy, heroR * 0.68, rotBase - 0.05, palette.secondary, 0.9, null, 0, 0);
    drawShape(hx, hy, heroR * 0.36, rotBase + 0.12, palette.accent, 0.95, null, 0, 0);

    // Small orbit echoes strictly on the hero side to protect clean negative/copy space
    const microCount = Math.round((7 + density * 9) * clamp(compMult, 0.6, 1.3));
    for (let i = 0; i < microCount; i++) {
      const ang = (i / microCount) * Math.PI * 2 + rng() * 0.35;
      const dist = heroR * (1.28 + rng() * 0.85);
      const mx = hx + Math.cos(ang) * dist;
      const my = hy + Math.sin(ang) * dist;
      // Leave the opposite copy space clean
      if (heroOnRight && mx < w * 0.34) continue;
      if (!heroOnRight && mx > w * 0.66) continue;
      const mr = minDim * (0.025 + rng() * 0.048) * clamp(geoScale, 0.7, 1.4);
      const col = cols[i % 3];
      if (i % 3 === 0) {
        drawShape(mx, my, mr, rng() * Math.PI, null, 0, col, 0.72, baseStrokeW * 0.9);
      } else {
        drawShape(mx, my, mr, rng() * Math.PI, col, 0.82, null, 0, 0);
      }
    }
  } else if (layout === 3) {
    // Concentric Radial Ripple Stamp (nested sculptural echoes of the individual shape)
    const layers = Math.max(6, Math.round(7 + density * 11));
    const maxR = Math.hypot(w, h) * 0.66;
    const rotStep = (rng() - 0.5) * 0.16;
    const baseRot = comp.lightAngle * 0.5;

    for (let i = layers; i >= 1; i--) {
      const t = i / layers;
      const rad = maxR * Math.pow(t, 1.15);
      const rot = baseRot + i * rotStep;
      const fillCol = i % 2 === 0 ? cols[i % 3] : lerpRgb(palette.base, cols[(i + 1) % 3], 0.35);
      const alpha = palette.isLight ? 0.18 + (1 - t) * 0.56 : 0.14 + (1 - t) * 0.52;
      drawShape(fx, fy, rad, rot, fillCol, alpha, inkTone, 0.36, baseStrokeW * (0.7 + (1 - t) * 0.6));
    }
    // Crisp solid core stamp
    drawShape(fx, fy, minDim * 0.09 * geoScale, baseRot, palette.accent, 0.96, palette.highlight, 0.55, baseStrokeW);
  } else if (layout === 4) {
    // Editorial Halftone Scale Rhythm (ordered lattice modulated from macro to micro)
    const countX = Math.max(6, Math.round((8 + density * 10) / clamp(geoScale, 0.6, 1.8)));
    const cell = w / countX;
    const countY = Math.max(4, Math.ceil(h / cell) + 1);
    const startY = (h - (countY - 1) * cell) * 0.5;
    const lx = Math.cos(comp.lightAngle);
    const ly = Math.sin(comp.lightAngle);

    for (let r = 0; r < countY; r++) {
      for (let c = 0; c < countX; c++) {
        const cx = (c + 0.5) * cell;
        const cy = startY + r * cell;
        const nx = cx / w - 0.5;
        const ny = cy / h - 0.5;
        const wave = 0.5 + 0.5 * Math.sin((nx * lx + ny * ly) * Math.PI * 1.9);
        const rad = cell * (0.1 + Math.pow(wave, 1.25) * 0.36);
        if (rad < 2.2) continue;
        const col = lerpRgb(palette.secondary, palette.accent, wave);
        const rot = wave * 0.75 + comp.lightAngle * 0.25;
        if (wave < 0.34) {
          drawShape(cx, cy, rad, rot, null, 0, col, 0.85, baseStrokeW * 0.9);
        } else {
          drawShape(cx, cy, rad, rot, col, 0.68 + wave * 0.26, null, 0, 0);
        }
      }
    }
  } else {
    // Layered Translucent Poster Collage (balanced large/medium/small motifs)
    const total = Math.max(8, Math.round((9 + density * 14) * clamp(compMult, 0.7, 1.35)));
    for (let i = 0; i < total; i++) {
      const layerT = i / total;
      const cx = (0.08 + rng() * 0.84) * w;
      const cy = (0.08 + rng() * 0.84) * h;
      const isBig = layerT < 0.34;
      const rad = minDim * (isBig ? 0.16 + rng() * 0.16 : 0.045 + rng() * 0.095) * clamp(geoScale, 0.65, 1.4);
      const rot = rng() * Math.PI * 2;
      const col = cols[i % 3];

      if (i % 4 === 0) {
        drawShape(cx, cy, rad, rot, null, 0, inkTone, 0.44, baseStrokeW * 1.15);
      } else if (isBig) {
        drawShape(cx, cy, rad, rot, col, palette.isLight ? 0.26 : 0.28, col, 0.42, baseStrokeW * 0.85);
      } else {
        drawShape(cx + rad * 0.1, cy + rad * 0.11, rad, rot, shadowTone, 0.3, null, 0, 0);
        drawShape(cx, cy, rad, rot, col, 0.88, null, 0, 0);
      }
    }
  }

  ctx.restore();
}

// 6E. Frosted Bento Glass UI Panels
function renderBentoGlassUI(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, lineScale, geoScale } = s;
  ctx.save();
  const cols = Math.max(2, Math.round(2 + density * 3));
  const rows = Math.max(2, Math.round(2 + density * 2));
  const pad = minDim * 0.024 * geoScale;
  const gw = (w - pad * (cols + 1)) / cols;
  const gh = (h - pad * (rows + 1)) / rows;
  const rad = minDim * 0.022;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rng() < 0.1) continue;
      const x = pad + c * (gw + pad);
      const y = pad + r * (gh + pad);

      const panelGrad = ctx.createLinearGradient(x, y, x + gw, y + gh);
      panelGrad.addColorStop(0, rgb01ToCss(palette.highlight, palette.isLight ? 0.56 : 0.2 + glow * 0.14));
      panelGrad.addColorStop(1, rgb01ToCss(palette.primary, palette.isLight ? 0.24 : 0.1));

      ctx.beginPath();
      ctx.roundRect(x, y, gw, gh, rad);
      ctx.fillStyle = panelGrad;
      ctx.fill();

      ctx.strokeStyle = rgb01ToCss(palette.highlight, palette.isLight ? 0.76 : 0.36 + glow * 0.26);
      ctx.lineWidth = Math.max(1.0, s.scale * 1.55 * lineScale);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 6F. Origami Folded Relief & Minimalist Layered Archways
function renderOrigamiPaperRelief(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, geoScale, comp } = s;
  ctx.save();
  if (!s.transparent) {
    ctx.fillStyle = rgb01ToCss(palette.base, 1);
    ctx.fillRect(0, 0, w, h);
  }

  if (comp.styleId === 'minimal-layered-arches') {
    const layers = Math.round(5 + density * 5);
    const cx = w * comp.focalPoint[0];
    const baseY = h;
    for (let i = 0; i < layers; i++) {
      const t = i / Math.max(1, layers - 1);
      const archW = w * (0.98 - t * 0.58) * clamp(geoScale, 0.7, 1.3);
      const archH = h * (0.92 - t * 0.52);
      const col = i % 2 === 0 ? lerpRgb(palette.primary, palette.secondary, t) : lerpRgb(palette.secondary, palette.accent, t);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = minDim * 0.04;
      ctx.shadowOffsetY = -minDim * 0.008;
      ctx.fillStyle = rgb01ToCss(col, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(cx + archW * 0.5, baseY);
      ctx.lineTo(cx + archW * 0.5, h - archH + archW * 0.5);
      ctx.arc(cx, h - archH + archW * 0.5, archW * 0.5, 0, Math.PI, true);
      ctx.lineTo(cx - archW * 0.5, baseY);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Origami folded paper facets with crisp directional studio light
  const cols = Math.max(4, Math.round((4 + density * 5) / geoScale));
  const rows = Math.max(3, Math.round((cols * h) / w));
  const cw = w / cols;
  const ch = h / rows;
  const lx = Math.cos(comp.lightAngle);
  const ly = Math.sin(comp.lightAngle);

  const pts: Array<Array<[number, number]>> = [];
  for (let r = 0; r <= rows; r++) {
    const rp: Array<[number, number]> = [];
    for (let c = 0; c <= cols; c++) {
      const jx = c === 0 || c === cols ? 0 : (rng() - 0.5) * cw * 0.52;
      const jy = r === 0 || r === rows ? 0 : (rng() - 0.5) * ch * 0.52;
      rp.push([c * cw + jx, r * ch + jy]);
    }
    pts.push(rp);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p00 = pts[r][c];
      const p10 = pts[r][c + 1];
      const p01 = pts[r + 1][c];
      const p11 = pts[r + 1][c + 1];
      const tris = [[p00, p10, p11], [p00, p11, p01]];
      for (const tri of tris) {
        const nx = (tri[1][1] - tri[0][1]) - (tri[2][1] - tri[0][1]);
        const ny = (tri[2][0] - tri[0][0]) - (tri[1][0] - tri[0][0]);
        const nLen = Math.hypot(nx, ny) || 1;
        const lit = clamp(0.5 + ((nx / nLen) * lx + (ny / nLen) * ly) * 0.45 + (rng() - 0.5) * 0.16, 0.08, 0.96);
        const col = lit < 0.5
          ? lerpRgb(palette.primary, palette.secondary, lit * 2)
          : lerpRgb(palette.secondary, palette.highlight, (lit - 0.5) * 1.6 * (0.6 + glow * 0.4));

        ctx.beginPath();
        ctx.moveTo(tri[0][0], tri[0][1]);
        ctx.lineTo(tri[1][0], tri[1][1]);
        ctx.lineTo(tri[2][0], tri[2][1]);
        ctx.closePath();
        ctx.fillStyle = rgb01ToCss(col, 1);
        ctx.fill();
        ctx.strokeStyle = rgb01ToCss(lerpRgb(col, palette.highlight, 0.35), 0.32);
        ctx.lineWidth = Math.max(0.7, s.scale * 1.0);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// 6G. Quantum Computing Lattice & Magnetic Ferrofluid Field Lines
function renderQuantumFerrofluid(s: DrawState) {
  const { ctx, w, h, minDim, palette, density, glow, warp, lineScale, geoScale, comp } = s;
  const inkCol = getContrastInk(palette);
  ctx.save();
  ctx.globalCompositeOperation = palette.isLight ? 'source-over' : 'screen';

  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];

  if (comp.styleId === 'quantum-computing-lattice') {
    const orbits = Math.round(5 + density * 6);
    for (let i = 1; i <= orbits; i++) {
      const rx = minDim * (0.09 + i * 0.065) * geoScale;
      const ry = rx * (0.36 + (i % 3) * 0.22);
      const tilt = comp.lightAngle + (i * Math.PI) / orbits + warp * 0.45;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(tilt);
      ctx.strokeStyle = rgb01ToCss(i % 2 === 0 ? palette.accent : inkCol, (0.28 + (1 - i / orbits) * 0.45) * (0.55 + glow * 0.45));
      ctx.lineWidth = Math.max(0.8, s.scale * 1.35 * lineScale);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Qubit nodes along orbit
      for (let q = 0; q < 2; q++) {
        const qa = q * Math.PI + s.seedFloat * 0.3 + i;
        const qx = Math.cos(qa) * rx;
        const qy = Math.sin(qa) * ry;
        ctx.fillStyle = rgb01ToCss(inkCol, 0.92);
        ctx.beginPath();
        ctx.arc(qx, qy, Math.max(2, s.scale * 3.8 * lineScale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Dipole magnetic field flux lines removed
  ctx.restore();
}

// 6H. 80s Outrun Sun, Vaporwave & Cyberpunk Neon Rain
function renderSynthwaveOutrun(s: DrawState) {
  const { ctx, w, h, minDim, rng, palette, density, glow, lineScale, geoScale, comp } = s;
  ctx.save();
  const isVapor = comp.styleId === 'vaporwave-pastel-grid';
  const isRain = comp.styleId === 'cyberpunk-neon-rain';

  if (!s.transparent) {
    const skyG = ctx.createLinearGradient(0, 0, 0, h);
    skyG.addColorStop(0, rgb01ToCss(palette.base, 1));
    skyG.addColorStop(0.58, rgb01ToCss(palette.primary, 0.92));
    skyG.addColorStop(1, rgb01ToCss(palette.base, 1));
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, h);
  }

  const horizonY = h * (isRain ? 0.65 : 0.56);

  if (isRain) {
    ctx.globalCompositeOperation = 'screen';
    const streaks = Math.round(90 + density * 140);
    for (let i = 0; i < streaks; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = minDim * (0.08 + rng() * 0.24) * geoScale;
      const col = i % 3 === 0 ? palette.highlight : i % 2 === 0 ? palette.accent : palette.secondary;
      const sg = ctx.createLinearGradient(x, y, x, y + len);
      sg.addColorStop(0, rgb01ToCss(col, 0));
      sg.addColorStop(1, rgb01ToCss(col, (0.35 + rng() * 0.5) * (0.55 + glow * 0.45)));
      ctx.strokeStyle = sg;
      ctx.lineWidth = Math.max(0.8, s.scale * (1.0 + (i % 4 === 0 ? 1.2 : 0)) * lineScale);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + len);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Segmented Retro Sun Disc
  const sunX = w * comp.focalPoint[0];
  const sunR = minDim * 0.24 * geoScale;
  const sunY = horizonY - sunR * 0.22;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.clip();
  const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
  sunGrad.addColorStop(0, rgb01ToCss(isVapor ? palette.highlight : [1, 0.86, 0.28], 1));
  sunGrad.addColorStop(0.55, rgb01ToCss(palette.accent, 1));
  sunGrad.addColorStop(1, rgb01ToCss(palette.secondary, 1));
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

  // Horizontal outrun cutout stripes on lower half of sun
  ctx.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 6; k++) {
    const sy = sunY + sunR * (0.08 + k * 0.145);
    const sh = sunR * (0.02 + k * 0.015);
    ctx.fillRect(sunX - sunR, sy, sunR * 2, sh);
  }
  ctx.restore();

  // Perspective Horizon Neon Grid
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = rgb01ToCss(palette.accent, 0.65 + glow * 0.3);
  ctx.lineWidth = Math.max(0.9, s.scale * 1.3 * lineScale);
  const vLines = Math.round(16 + density * 16);
  for (let i = -vLines; i <= vLines; i++) {
    const bx = sunX + i * (w / vLines) * 1.4;
    ctx.beginPath();
    ctx.moveTo(sunX + i * minDim * 0.02, horizonY);
    ctx.lineTo(bx, h);
    ctx.stroke();
  }
  const hLines = 14;
  for (let r = 0; r <= hLines; r++) {
    const t = Math.pow(r / hLines, 2.1);
    const y = horizonY + t * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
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

function applyEraseMasksAndClearZone(
  fgCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clearZone?: ClearZoneConfig,
  eraseMasks?: EraseMaskRegion[]
) {
  const minDim = Math.min(w, h);
  fgCtx.save();
  fgCtx.globalCompositeOperation = 'destination-out';

  // 1. Smart Copy-Space Clear Zone
  if (clearZone && clearZone.preset !== 'none' && clearZone.strength > 0) {
    const str = clamp(clearZone.strength / 100, 0, 1);
    const feather = clamp((clearZone.feather ?? 45) / 100, 0.08, 0.9);
    let grad: CanvasGradient;
    if (clearZone.preset === 'left') {
      grad = fgCtx.createLinearGradient(0, 0, w * (0.35 + feather * 0.45), 0);
      grad.addColorStop(0, `rgba(0,0,0,${str})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (clearZone.preset === 'right') {
      grad = fgCtx.createLinearGradient(w, 0, w * (1 - (0.35 + feather * 0.45)), 0);
      grad.addColorStop(0, `rgba(0,0,0,${str})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (clearZone.preset === 'top') {
      grad = fgCtx.createLinearGradient(0, 0, 0, h * (0.35 + feather * 0.45));
      grad.addColorStop(0, `rgba(0,0,0,${str})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (clearZone.preset === 'bottom') {
      grad = fgCtx.createLinearGradient(0, h, 0, h * (1 - (0.35 + feather * 0.45)));
      grad.addColorStop(0, `rgba(0,0,0,${str})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      grad = fgCtx.createRadialGradient(w * 0.5, h * 0.5, minDim * 0.08, w * 0.5, h * 0.5, minDim * (0.28 + feather * 0.3));
      grad.addColorStop(0, `rgba(0,0,0,${str})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
    }
    fgCtx.fillStyle = grad;
    fgCtx.fillRect(0, 0, w, h);
  }

  // 2. Interactive Element Erase Masks (Brush & Box) - only 'erase' mode reveals base layer
  if (eraseMasks && eraseMasks.length > 0) {
    for (const mask of eraseMasks) {
      if (!mask.enabled || (mask.mode && mask.mode !== 'erase')) continue;
      const featherAmt = clamp(mask.feather / 100, 0.05, 0.95);
      if (mask.kind === 'brush' && mask.points && mask.points.length > 0) {
        const rad = Math.max(4, mask.radius * minDim);
        for (const pt of mask.points) {
          const px = pt.x * w;
          const py = pt.y * h;
          const inner = rad * (1 - featherAmt * 0.78);
          const g = fgCtx.createRadialGradient(px, py, inner, px, py, rad);
          g.addColorStop(0, 'rgba(0,0,0,1)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          fgCtx.fillStyle = g;
          fgCtx.beginPath();
          fgCtx.arc(px, py, rad, 0, Math.PI * 2);
          fgCtx.fill();
        }
      } else if (mask.kind === 'rect' && mask.w && mask.h) {
        const rx = (mask.x || 0) * w;
        const ry = (mask.y || 0) * h;
        const rw = mask.w * w;
        const rh = mask.h * h;
        const blurPx = Math.round(minDim * 0.045 * featherAmt);
        fgCtx.save();
        if (blurPx > 0 && w <= 4200) {
          fgCtx.filter = `blur(${blurPx}px)`;
        }
        fgCtx.fillStyle = 'rgba(0,0,0,1)';
        fgCtx.beginPath();
        fgCtx.roundRect(rx, ry, rw, rh, Math.min(rw, rh) * 0.14);
        fgCtx.fill();
        fgCtx.restore();
      }
    }
  }

  fgCtx.restore();
}

function drawMaskShapeAlpha(
  targetCtx: CanvasRenderingContext2D,
  mask: EraseMaskRegion,
  w: number,
  h: number
) {
  const minDim = Math.min(w, h);
  const featherAmt = clamp(mask.feather / 100, 0.05, 0.95);
  if (mask.kind === 'brush' && mask.points && mask.points.length > 0) {
    const rad = Math.max(4, mask.radius * minDim);
    for (const pt of mask.points) {
      const px = pt.x * w;
      const py = pt.y * h;
      const inner = rad * (1 - featherAmt * 0.78);
      const g = targetCtx.createRadialGradient(px, py, inner, px, py, rad);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.arc(px, py, rad, 0, Math.PI * 2);
      targetCtx.fill();
    }
  } else if (mask.kind === 'rect' && mask.w && mask.h) {
    const rx = (mask.x || 0) * w;
    const ry = (mask.y || 0) * h;
    const rw = mask.w * w;
    const rh = mask.h * h;
    const blurPx = Math.round(minDim * 0.045 * featherAmt);
    targetCtx.save();
    if (blurPx > 0 && w <= 4200) {
      targetCtx.filter = `blur(${blurPx}px)`;
    }
    targetCtx.fillStyle = 'rgba(255,255,255,1)';
    targetCtx.beginPath();
    targetCtx.roundRect(rx, ry, rw, rh, Math.min(rw, rh) * 0.14);
    targetCtx.fill();
    targetCtx.restore();
  }
}

function applyMaskPatches(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  eraseMasks?: EraseMaskRegion[]
) {
  if (!eraseMasks || eraseMasks.length === 0) return;
  const patchMasks = eraseMasks.filter(
    (m) => m.enabled && (m.mode === 'patch-color' || m.mode === 'patch-blur')
  );
  if (patchMasks.length === 0) return;

  const minDim = Math.min(w, h);
  let blurredBgCanvas: HTMLCanvasElement | null = null;

  const getBlurredSnapshot = () => {
    if (blurredBgCanvas) return blurredBgCanvas;
    const maxEdge = 1280;
    const factor = Math.min(1, maxEdge / Math.max(1, w, h));
    const bw = Math.max(64, Math.round(w * factor));
    const bh = Math.max(64, Math.round(h * factor));
    const bc = document.createElement('canvas');
    bc.width = bw;
    bc.height = bh;
    const bctx = bc.getContext('2d');
    if (bctx) {
      const blurR = Math.max(8, Math.round(Math.min(bw, bh) * 0.042));
      bctx.filter = `blur(${blurR}px)`;
      bctx.drawImage(ctx.canvas, 0, 0, bw, bh);
      bctx.filter = 'none';
    }
    blurredBgCanvas = bc;
    return bc;
  };

  for (const mask of patchMasks) {
    const patchAlpha = clamp((mask.patchOpacity ?? 92) / 100, 0.05, 1);
    const regionCanvas = document.createElement('canvas');
    regionCanvas.width = w;
    regionCanvas.height = h;
    const rctx = regionCanvas.getContext('2d');
    if (!rctx) continue;

    drawMaskShapeAlpha(rctx, mask, w, h);

    rctx.save();
    rctx.globalCompositeOperation = 'source-in';
    if (mask.mode === 'patch-blur') {
      const bc = getBlurredSnapshot();
      rctx.drawImage(bc, 0, 0, w, h);
    } else {
      const rgb = hexToRgb01(mask.patchColor || '#1e293b');
      rctx.fillStyle = rgb01ToCss(rgb, 1);
      rctx.fillRect(0, 0, w, h);
    }
    rctx.restore();

    ctx.save();
    ctx.globalAlpha = patchAlpha;
    ctx.drawImage(regionCanvas, 0, 0);
    ctx.restore();

    regionCanvas.width = 0;
    regionCanvas.height = 0;
  }

  if (blurredBgCanvas) {
    blurredBgCanvas.width = 0;
    blurredBgCanvas.height = 0;
  }
  void minDim;
}

function renderCustomOverlayElements(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elements?: CustomOverlayElement[]
) {
  if (!elements || elements.length === 0) return;
  const minDim = Math.min(w, h);
  for (const el of elements) {
    if (!el.enabled || el.opacity <= 0) continue;
    const cx = el.x * w;
    const cy = el.y * h;
    const sizePx = Math.max(12, el.size * minDim);
    const ew = sizePx * clamp(el.aspect || 1, 0.25, 3.5);
    const eh = sizePx;
    const alpha = clamp(el.opacity / 100, 0, 1);
    const rgb = hexToRgb01(el.color || '#38bdf8');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    if (el.blur > 0 && w <= 4200) {
      ctx.filter = `blur(${((el.blur / 100) * minDim * 0.06).toFixed(1)}px)`;
    }

    if (el.type === 'glow-orb') {
      const r = Math.max(ew, eh) * 0.65;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgb01ToCss(rgb, alpha));
      g.addColorStop(0.45, rgb01ToCss(rgb, alpha * 0.45));
      g.addColorStop(1, rgb01ToCss(rgb, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (el.type === 'glass-panel') {
      const r = Math.min(ew, eh) * 0.12;
      const g = ctx.createLinearGradient(-ew * 0.5, -eh * 0.5, ew * 0.5, eh * 0.5);
      g.addColorStop(0, rgb01ToCss(rgb, alpha * 0.34));
      g.addColorStop(1, rgb01ToCss(rgb, alpha * 0.1));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(-ew * 0.5, -eh * 0.5, ew, eh, r);
      ctx.fill();
      ctx.strokeStyle = rgb01ToCss([1, 1, 1], alpha * 0.55);
      ctx.lineWidth = Math.max(1, minDim * 0.0022);
      ctx.stroke();
    } else if (el.type === 'ring') {
      ctx.strokeStyle = rgb01ToCss(rgb, alpha);
      ctx.lineWidth = Math.max(1.5, minDim * 0.006);
      ctx.beginPath();
      ctx.ellipse(0, 0, ew * 0.5, eh * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (el.type === 'circle') {
      ctx.fillStyle = rgb01ToCss(rgb, alpha);
      ctx.beginPath();
      ctx.ellipse(0, 0, ew * 0.5, eh * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (el.type === 'pill') {
      ctx.fillStyle = rgb01ToCss(rgb, alpha);
      ctx.beginPath();
      ctx.roundRect(-ew * 0.5, -eh * 0.25, ew, eh * 0.5, eh * 0.25);
      ctx.fill();
    } else if (el.type === 'light-beam') {
      const g = ctx.createLinearGradient(0, -eh, 0, eh);
      g.addColorStop(0, rgb01ToCss(rgb, 0));
      g.addColorStop(0.5, rgb01ToCss(rgb, alpha * 0.65));
      g.addColorStop(1, rgb01ToCss(rgb, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-ew * 0.5, -eh, ew, eh * 2);
    } else if (el.type === 'starburst') {
      const r = Math.max(ew, eh) * 0.55;
      const coreG = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.68);
      coreG.addColorStop(0, rgb01ToCss([1, 1, 1], alpha * 0.92));
      coreG.addColorStop(0.32, rgb01ToCss(rgb, alpha * 0.68));
      coreG.addColorStop(1, rgb01ToCss(rgb, 0));
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();

      const spikes = 4;
      for (let i = 0; i < spikes; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / spikes);
        const sg = ctx.createLinearGradient(-ew * 0.6, 0, ew * 0.6, 0);
        sg.addColorStop(0, rgb01ToCss(rgb, 0));
        sg.addColorStop(0.5, rgb01ToCss([1, 1, 1], alpha * 0.88));
        sg.addColorStop(1, rgb01ToCss(rgb, 0));
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(0, 0, ew * 0.6, Math.max(1.5, eh * 0.032), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (el.type === 'grid-frame') {
      const strokeW = Math.max(1.2, minDim * 0.0028);
      const tick = Math.min(ew, eh) * 0.14;
      ctx.strokeStyle = rgb01ToCss(rgb, alpha * 0.72);
      ctx.lineWidth = strokeW;
      ctx.strokeRect(-ew * 0.5, -eh * 0.5, ew, eh);
      ctx.strokeStyle = rgb01ToCss(rgb, alpha * 0.25);
      ctx.lineWidth = Math.max(0.8, strokeW * 0.6);
      ctx.beginPath();
      ctx.moveTo(-ew * 0.5, 0);
      ctx.lineTo(ew * 0.5, 0);
      ctx.moveTo(0, -eh * 0.5);
      ctx.lineTo(0, eh * 0.5);
      ctx.stroke();

      ctx.strokeStyle = rgb01ToCss([1, 1, 1], alpha * 0.9);
      ctx.lineWidth = strokeW * 1.45;
      ctx.beginPath();
      ctx.moveTo(-ew * 0.5, -eh * 0.5 + tick);
      ctx.lineTo(-ew * 0.5, -eh * 0.5);
      ctx.lineTo(-ew * 0.5 + tick, -eh * 0.5);
      ctx.moveTo(ew * 0.5 - tick, -eh * 0.5);
      ctx.lineTo(ew * 0.5, -eh * 0.5);
      ctx.lineTo(ew * 0.5, -eh * 0.5 + tick);
      ctx.moveTo(-ew * 0.5, eh * 0.5 - tick);
      ctx.lineTo(-ew * 0.5, eh * 0.5);
      ctx.lineTo(-ew * 0.5 + tick, eh * 0.5);
      ctx.moveTo(ew * 0.5 - tick, eh * 0.5);
      ctx.lineTo(ew * 0.5, eh * 0.5);
      ctx.lineTo(ew * 0.5, eh * 0.5 - tick);
      ctx.stroke();
    } else if (el.type === 'badge-shape') {
      const baseR = Math.max(ew, eh) * 0.48;
      const maxDim = Math.max(1, Math.max(ew, eh));
      traceBadgeShapePath(ctx, el.shapeId || 'sunburst-28', baseR, ew / maxDim, eh / maxDim);
      ctx.fillStyle = rgb01ToCss(rgb, alpha);
      ctx.fill('evenodd');
    }

    ctx.restore();
  }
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
  const warmth = params.warmth ?? 0;
  const invert = Boolean(params.invertColors);
  const flipX = Boolean(params.flipX);
  const flipY = Boolean(params.flipY);
  const texMult = clamp((params.layerConfig?.texture ?? 100) / 100, 0, 1);
  const grain = clamp((params.grain ?? 0) * texMult, 0, 100);
  const vignette = isTransparent ? 0 : clamp((params.vignette ?? 0) * texMult, 0, 100);

  const needsSymmetry = sym !== 'none';
  const needsFlip = flipX || flipY;
  const needsFilter =
    Math.abs(bri - 100) >= 1 ||
    Math.abs(con - 100) >= 1 ||
    Math.abs(sat - 100) >= 1 ||
    Math.abs(hue) >= 1 ||
    invert;
  const needsWarmth = Math.abs(warmth) >= 2 && !isTransparent;
  const needsVignette = vignette >= 1;
  const needsGrain = grain >= 1;

  if (!needsSymmetry && !needsFlip && !needsFilter && !needsWarmth && !needsVignette && !needsGrain) {
    return sourceCanvas;
  }

  let working = sourceCanvas;
  if (needsFlip) {
    const flipCanvas = document.createElement('canvas');
    flipCanvas.width = w;
    flipCanvas.height = h;
    const fctx = flipCanvas.getContext('2d');
    if (fctx) {
      fctx.save();
      fctx.translate(flipX ? w : 0, flipY ? h : 0);
      fctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      fctx.drawImage(working, 0, 0);
      fctx.restore();
      working = flipCanvas;
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;
    }
  }

  if (needsSymmetry) {
    const symCanvas = document.createElement('canvas');
    symCanvas.width = w;
    symCanvas.height = h;
    const sctx = symCanvas.getContext('2d');
    if (sctx) {
      const hw = Math.ceil(w / 2);
      const hh = Math.ceil(h / 2);
      if (sym === 'mirror-x') {
        sctx.drawImage(working, 0, 0, hw, h, 0, 0, hw, h);
        sctx.save();
        sctx.translate(w, 0);
        sctx.scale(-1, 1);
        sctx.drawImage(working, 0, 0, hw, h, 0, 0, hw, h);
        sctx.restore();
      } else if (sym === 'mirror-y') {
        sctx.drawImage(working, 0, 0, w, hh, 0, 0, w, hh);
        sctx.save();
        sctx.translate(0, h);
        sctx.scale(1, -1);
        sctx.drawImage(working, 0, 0, w, hh, 0, 0, w, hh);
        sctx.restore();
      } else if (sym === 'kaleido-4') {
        sctx.drawImage(working, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.save();
        sctx.translate(w, 0);
        sctx.scale(-1, 1);
        sctx.drawImage(working, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.restore();
        sctx.save();
        sctx.translate(0, h);
        sctx.scale(1, -1);
        sctx.drawImage(working, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.restore();
        sctx.save();
        sctx.translate(w, h);
        sctx.scale(-1, -1);
        sctx.drawImage(working, 0, 0, hw, hh, 0, 0, hw, hh);
        sctx.restore();
      }
      const prev = working;
      working = symCanvas;
      prev.width = 0;
      prev.height = 0;
    }
  }

  let out = working;
  if (needsFilter) {
    const filtered = document.createElement('canvas');
    filtered.width = w;
    filtered.height = h;
    const fctx = filtered.getContext('2d');
    if (fctx) {
      const invStr = invert ? ' invert(100%)' : '';
      fctx.filter = `brightness(${bri}%) contrast(${con}%) saturate(${sat}%) hue-rotate(${hue}deg)${invStr}`;
      fctx.drawImage(working, 0, 0);
      fctx.filter = 'none';
      out = filtered;
      working.width = 0;
      working.height = 0;
    }
  }

  const ctx = out.getContext('2d');
  if (!ctx) return out;

  if (needsWarmth) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle =
      warmth > 0
        ? `rgba(255, 168, 76, ${clamp((warmth / 50) * 0.35, 0, 0.38)})`
        : `rgba(86, 172, 255, ${clamp((-warmth / 50) * 0.35, 0, 0.38)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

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

  if (needsGrain) {
    const tile = getGrainPatternCanvas(seedInt);
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = clamp((grain / 100) * 0.11, 0.006, 0.12);
      ctx.globalCompositeOperation = isTransparent ? 'source-atop' : 'overlay';
      const tileScale = Math.max(1, Math.min(1.15, Math.min(w, h) / 3840));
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

function dispatchProceduralAlgorithm(algo: BgAlgorithmId, state: DrawState) {
  switch (algo) {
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
    case 'seamless-patterns':
      renderSeamlessLinePattern(state);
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
      renderFlowWaves(state);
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
    case 'paper-cut-waves':
      renderPaperCutWaves(state);
      break;
    case 'flat-landscape':
      renderFlatLandscape(state);
      break;
    case 'sacred-islamic':
      renderSacredIslamicPattern(state);
      break;
    case 'space-cosmos':
    case 'synthwave-outrun':
      renderDigitalGrid(state);
      break;
    case 'memphis-pop':
      renderTriangulatedMesh(state, false);
      break;
    case 'terrazzo-stone':
      renderTerrazzoStone(state);
      break;
    case 'bento-glass':
      renderFlowWaves(state);
      break;
    case 'origami-relief':
      renderOrigamiPaperRelief(state);
      break;
    case 'quantum-ferrofluid':
      renderNetworkNodes(state);
      break;
    case 'badge-shape-patterns':
      renderBadgeShapePatterns(state);
      break;
  }
}

function applyNegativeSpaceMaskOnOverlay(
  overlayCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  comp: ResolvedComposition
) {
  const fx = w * comp.focalPoint[0];
  const fy = h * comp.focalPoint[1];
  const minDim = Math.min(w, h);
  const rad = Math.max(w, h) * 0.56;

  overlayCtx.save();
  overlayCtx.globalCompositeOperation = 'destination-in';

  if (comp.negSpaceWeight > 0.5) {
    const heroOnRight = comp.focalPoint[0] >= 0.45;
    const dirGrad = heroOnRight
      ? overlayCtx.createLinearGradient(0, 0, w * 0.62, 0)
      : overlayCtx.createLinearGradient(w, 0, w * 0.38, 0);
    dirGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    dirGrad.addColorStop(0.5, 'rgba(255,255,255,0.42)');
    dirGrad.addColorStop(1, 'rgba(255,255,255,1)');
    overlayCtx.fillStyle = dirGrad;
    overlayCtx.fillRect(0, 0, w, h);
  } else {
    const maskGrad = overlayCtx.createRadialGradient(
      fx,
      fy,
      minDim * 0.08,
      fx,
      fy,
      rad
    );
    maskGrad.addColorStop(0, 'rgba(255,255,255,1)');
    maskGrad.addColorStop(0.45, 'rgba(255,255,255,0.82)');
    maskGrad.addColorStop(0.75, 'rgba(255,255,255,0.54)');
    maskGrad.addColorStop(1, 'rgba(255,255,255,0.34)');
    overlayCtx.fillStyle = maskGrad;
    overlayCtx.fillRect(0, 0, w, h);
  }
  overlayCtx.restore();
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

  const { seedInt, intent } = getEffectiveSeedInt(params);
  const rng = mulberry32(seedInt);
  const seedFloat = ((seedInt >>> 0) % 100000) / 100;

  const comp = resolveComposition(params, rng, intent);
  const palette = resolvePalette(params, rng, intent, comp.styleId);

  const canvas = document.createElement('canvas');
  canvas.width = renderW;
  canvas.height = renderH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const density = clamp((params.density / 100) + intent.densityBias, 0.08, 1);
  const glow = clamp((params.glowIntensity / 100) + intent.glowBias, 0.05, 1);
  const depth = clamp(params.depth / 100, 0, 1);
  const warp = clamp(((params.warp ?? 45) / 100) + intent.warpBias, 0, 1);
  const surfaceDetail = clamp(0.32 + ((params.grain ?? 10) / 100) * 0.45 + depth * 0.2 + intent.surfaceDetailBias, 0.1, 1);
  const lineScale = clamp(params.lineWeight / 100, 0.4, 2.2);
  const compMult = COMPLEXITY_MULT[params.complexity];
  const useTransparent = params.transparentBackground && comp.supportsTransparency;
  const renderModeLabel: RenderResult['renderModeLabel'] = 'Procedural';

  const atmOpacity = clamp((params.layerConfig?.atmosphere ?? 100) / 100, 0, 1);
  const structOpacity = clamp((params.layerConfig?.structure ?? 100) / 100, 0, 1);
  const lightOpacity = clamp((params.layerConfig?.lighting ?? 100) / 100, 0, 1);
  const hasEraseMasks = Boolean(params.eraseMasks?.some((m) => m.enabled && (!m.mode || m.mode === 'erase')));
  const hasClearZone = Boolean(params.clearZone && params.clearZone.preset !== 'none' && params.clearZone.strength > 0);
  const needsForegroundLayerSplit = hasEraseMasks || hasClearZone || structOpacity < 0.99;

  // Helper to paint clean studio base atmosphere matching palette
  const paintCleanStudioBackdrop = (targetCtx: CanvasRenderingContext2D) => {
    if (useTransparent || atmOpacity <= 0.01) return;
    targetCtx.save();
    targetCtx.globalAlpha = atmOpacity;
    targetCtx.fillStyle = rgb01ToCss(palette.base, 1);
    targetCtx.fillRect(0, 0, renderW, renderH);
    const fx = renderW * comp.focalPoint[0];
    const fy = renderH * comp.focalPoint[1];
    const grad = targetCtx.createRadialGradient(fx, fy, 0, fx, fy, Math.max(renderW, renderH) * 0.72);
    grad.addColorStop(0, rgb01ToCss(palette.primary, palette.isLight ? 0.28 : 0.42));
    grad.addColorStop(1, rgb01ToCss(palette.base, 0));
    targetCtx.fillStyle = grad;
    targetCtx.fillRect(0, 0, renderW, renderH);
    targetCtx.restore();
  };

  // Engine 1: Deep Atmospheric Base & Tiled WebGL2 Shader Field with Camera Director
  ctx.clearRect(0, 0, renderW, renderH);
  if (comp.shaderOnly && needsForegroundLayerSplit) {
    paintCleanStudioBackdrop(ctx);
  } else if (!comp.shaderOnly && !useTransparent && atmOpacity > 0.01) {
    // Draw solid base first so lowering atmosphere opacity fades gracefully to clean base
    ctx.fillStyle = rgb01ToCss(palette.base, 1);
    ctx.fillRect(0, 0, renderW, renderH);
  }

  const shaderCanvas = comp.shaderOnly && needsForegroundLayerSplit ? document.createElement('canvas') : canvas;
  if (shaderCanvas !== canvas) {
    shaderCanvas.width = renderW;
    shaderCanvas.height = renderH;
  }
  const sCtx = shaderCanvas.getContext('2d') || ctx;

  const skipHiddenWebglBase =
    !comp.shaderOnly &&
    !useTransparent &&
    (SELF_OPAQUE_PROCEDURAL_ALGOS.has(comp.algorithmId) ||
      isSignaturePatternStyle(comp.styleId) ||
      isSignatureMosaicStyle(comp.styleId) ||
      isSignatureBauhausStyle(comp.styleId));

  if (!skipHiddenWebglBase && (atmOpacity > 0.01 || comp.shaderOnly)) {
    await renderWebGLFieldToCanvas(
      sCtx,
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
        glow: glow * lightOpacity,
        depth,
        lineWeight: lineScale,
        isLightTheme: palette.isLight,
        transparentBackground: useTransparent,
        geometryScale: comp.geometryScale,
        compositionMode: comp.compositionMode,
        macroZoom: comp.macroZoom,
        negSpaceWeight: comp.negSpaceWeight,
        negSpaceAxis: comp.negSpaceAxis,
        surfaceDetail,
      },
      options?.signal
    );
  }

  if (options?.signal?.aborted) {
    if (shaderCanvas !== canvas) {
      shaderCanvas.width = 0;
      shaderCanvas.height = 0;
    }
    throw new DOMException('Render aborted', 'AbortError');
  }

  if (shaderCanvas !== canvas) {
    applyEraseMasksAndClearZone(sCtx, renderW, renderH, params.clearZone, params.eraseMasks);
    if (structOpacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = structOpacity;
      ctx.drawImage(shaderCanvas, 0, 0);
      ctx.restore();
    }
    shaderCanvas.width = 0;
    shaderCanvas.height = 0;
  } else if (!comp.shaderOnly && !useTransparent && atmOpacity < 0.99) {
    // Dim WebGL base atmosphere slightly if user lowered atmosphere opacity
    ctx.save();
    ctx.fillStyle = rgb01ToCss(palette.base, 1 - atmOpacity);
    ctx.fillRect(0, 0, renderW, renderH);
    ctx.restore();
  }

  const minDim = Math.min(renderW, renderH);
  const baseState: DrawState = {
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
    glow: glow * lightOpacity,
    depth,
    warp,
    compMult,
    seedFloat,
    transparent: useTransparent,
    customColorActive: intent.hueDeg !== null || intent.monochrome,
  };

  // Layer 2: Volumetric Lighting, Soft Bloom & Material Z-Depth Lighting Finish
  if (lightOpacity > 0.05) {
    renderVolumetricAtmosphere(baseState);
    renderMaterialFinishLayer(baseState);
  }

  // Engine 2 & Engine 3: Multi-Engine Procedural Fusion (with non-destructive mask/clear-zone/opacity)
  const needsNegMask =
    comp.compositionMode === 'minimal-negative-space' &&
    !useTransparent &&
    !isSignatureGlobeStyle(comp.styleId) &&
    !isSignatureTechStyle(comp.styleId) &&
    !isSignatureLightStyle(comp.styleId) &&
    !isSignaturePatternStyle(comp.styleId) &&
    !isSignatureMosaicStyle(comp.styleId) &&
    !isSignatureBauhausStyle(comp.styleId) &&
    !isSignatureCyberStyle(comp.styleId);
  // Render procedural vector geometry directly at full native 1:1 target resolution
  // (never post-slice or raster-upscale finished bitmaps, which causes tearing and blur).
  if (!comp.shaderOnly && structOpacity > 0.01) {
    if (needsNegMask || needsForegroundLayerSplit) {
      const overlayCanvas = document.createElement('canvas');
      overlayCanvas.width = renderW;
      overlayCanvas.height = renderH;
      const octx = overlayCanvas.getContext('2d');
      if (octx) {
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.lineJoin = 'round';
        octx.lineCap = 'round';
        const overlayState: DrawState = { ...baseState, ctx: octx, transparent: true };
        dispatchProceduralAlgorithm(comp.algorithmId, overlayState);
        if (needsNegMask) {
          applyNegativeSpaceMaskOnOverlay(octx, renderW, renderH, comp);
        }
        if (hasEraseMasks || hasClearZone) {
          applyEraseMasksAndClearZone(octx, renderW, renderH, params.clearZone, params.eraseMasks);
        }
        ctx.save();
        ctx.globalAlpha = structOpacity;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(overlayCanvas, 0, 0);
        ctx.restore();
      }
      overlayCanvas.width = 0;
      overlayCanvas.height = 0;
    } else {
      dispatchProceduralAlgorithm(comp.algorithmId, baseState);
    }
  }

  // Non-destructive Color / Blur Region Replacements
  applyMaskPatches(ctx, renderW, renderH, params.eraseMasks);

  // Custom Studio Overlay Elements (user-placed orbs, glass cards, geometric shapes, beams)
  renderCustomOverlayElements(ctx, renderW, renderH, params.customElements);

  if (Math.max(renderW, renderH) > 2000) {
    await yieldFrame();
  }

  // Layer 4: Fine Micro-Grain, Flip, Tone Grade & Clean Light Falloff
  const effectiveIsLight =
    palette.isLight ||
    comp.styleId === 'seamless-line-patterns' ||
    comp.styleId === 'minimalist-bauhaus' ||
    comp.styleId === 'swiss-grid-editorial';
  const postParams =
    comp.styleId === 'seamless-line-patterns' ||
    comp.styleId === 'cobalt-mosaic-square-grid' ||
    comp.styleId === 'groovy-twisted-sunburst-rays' ||
    comp.styleId === 'groovy-psychedelic-marble-waves' ||
    isSignatureLightStyle(comp.styleId) ||
    isSignaturePatternStyle(comp.styleId) ||
    isSignatureMosaicStyle(comp.styleId) ||
    isSignatureBauhausStyle(comp.styleId) ||
    (isSignatureCyberStyle(comp.styleId) && Boolean(SIGNATURE_CYBER_META_MAP.get(comp.styleId)?.lightDefault))
      ? { ...params, vignette: 0 }
      : comp.styleId === 'minimalist-bauhaus'
        ? { ...params, vignette: Math.min(params.vignette ?? 0, 12) }
        : params;
  const finalCanvas = applyStudioPostProcessing(
    canvas,
    postParams,
    seedInt,
    effectiveIsLight,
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
const RECENT_STYLE_RING: string[] = [];
const RECENT_SHADER_RING: string[] = [];
const RECENT_COMP_RING: string[] = [];
const RECENT_CATEGORY_RING: string[] = [];
const MAX_RECENT_SIGNATURES = 140;
const MAX_RECENT_STYLES = 64;
const MAX_RECENT_SHADERS = 24;
const MAX_RECENT_COMPS = 5;
const MAX_RECENT_CATEGORIES = 12;

function pushRing(ring: string[], value: string, maxLen: number) {
  ring.push(value);
  if (ring.length > maxLen) ring.shift();
}

function getSeedDetails(params: TechBgParams) {
  const { seedInt, intent } = getEffectiveSeedInt(params);
  const rng = mulberry32(seedInt);
  const comp = resolveComposition(params, rng, intent);
  const variantBucket = Math.floor(comp.variantFloat * 6);
  const shaderKey = `${comp.shaderStyle}:${variantBucket}`;
  const sig = `${comp.compositionMode}|${comp.resolvedCategory}|${comp.styleId}|${shaderKey}|${comp.algorithmId}`;
  return {
    sig,
    category: comp.resolvedCategory,
    styleId: comp.styleId,
    shaderKey,
    compMode: comp.compositionMode,
  };
}

/**
 * Generates a fresh seed guaranteed not to repeat recent categories, styles, shader variants,
 * framing compositions, or exact signatures across consecutive Regenerate/Dice/Batch runs.
 */
export function generateUniqueNonRepeatingSeed(baseParams: TechBgParams): string {
  const isAutoStyle = !baseParams.styleSelection || baseParams.styleSelection === 'procedural-auto';
  const isAutoComp = !baseParams.compositionMode || baseParams.compositionMode === 'auto';
  const isAutoCategory =
    !baseParams.category ||
    baseParams.category.startsWith('Auto') ||
    baseParams.category === 'All Categories';

  let bestCandidate = generateRandomSeed();
  let bestDetails = getSeedDetails({ ...baseParams, seed: bestCandidate });

  for (let attempt = 0; attempt < 72; attempt++) {
    const candidate = attempt === 0 ? bestCandidate : generateRandomSeed();
    const d = attempt === 0 ? bestDetails : getSeedDetails({ ...baseParams, seed: candidate });

    const exactRepeat = RECENT_SIGNATURE_RING.includes(d.sig);
    const shaderRepeat = isAutoStyle && attempt < 44 && RECENT_SHADER_RING.slice(-6).includes(d.shaderKey);
    const styleRepeat = isAutoStyle && attempt < 56 && RECENT_STYLE_RING.includes(d.styleId);
    const categoryRepeat =
      isAutoCategory && isAutoStyle && attempt < 42 && RECENT_CATEGORY_RING.includes(d.category);
    const compRepeat = isAutoComp && attempt < 48 && RECENT_COMP_RING.includes(d.compMode);

    if (!exactRepeat && !shaderRepeat && !styleRepeat && !categoryRepeat && !compRepeat) {
      pushRing(RECENT_SIGNATURE_RING, d.sig, MAX_RECENT_SIGNATURES);
      pushRing(RECENT_STYLE_RING, d.styleId, MAX_RECENT_STYLES);
      pushRing(RECENT_SHADER_RING, d.shaderKey, MAX_RECENT_SHADERS);
      pushRing(RECENT_COMP_RING, d.compMode, MAX_RECENT_COMPS);
      pushRing(RECENT_CATEGORY_RING, d.category, MAX_RECENT_CATEGORIES);
      return candidate;
    }

    if (!exactRepeat && RECENT_SIGNATURE_RING.includes(bestDetails.sig)) {
      bestCandidate = candidate;
      bestDetails = d;
    }
  }

  pushRing(RECENT_SIGNATURE_RING, bestDetails.sig, MAX_RECENT_SIGNATURES);
  pushRing(RECENT_STYLE_RING, bestDetails.styleId, MAX_RECENT_STYLES);
  pushRing(RECENT_SHADER_RING, bestDetails.shaderKey, MAX_RECENT_SHADERS);
  pushRing(RECENT_COMP_RING, bestDetails.compMode, MAX_RECENT_COMPS);
  pushRing(RECENT_CATEGORY_RING, bestDetails.category, MAX_RECENT_CATEGORIES);
  return bestCandidate;
}

function deterministicShuffle<T>(items: T[], seedInt: number): T[] {
  const arr = items.slice();
  const r = mulberry32(seedInt);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Creates a genuinely distinct batch variation using shuffled non-repeating decks across
 * categories, styles, camera compositions, color harmonies, warp dynamics, and lighting angles.
 */
export function createBatchItemVariation(
  baseParams: TechBgParams,
  index: number
): TechBgParams {
  const colorChoices: ColorStyleOption[] = [
    'Random / Procedural',
    'Blue & Cyan',
    'Midnight Navy & Electric Blue',
    'Purple & Violet',
    'Royal Indigo & Gold',
    'Black & Gold',
    'Obsidian & Champagne',
    'Emerald & Forest Jade',
    'Ocean Teal & Deep Abyss',
    'Rose Gold & Blush',
    'Sunset Coral & Amber',
    'Crimson & Obsidian',
    'Cyberpunk Magenta & Cyan',
    'Neon',
    'Warm Travertine & Sand',
    'Sage & Botanical Olive',
    'Terracotta & Cream',
    'Pastel Lavender & Mint',
    'Nordic Ice & Silver',
    'Copper, Bronze & Espresso',
    'Iridescent Holographic',
    'Monochrome',
    'Dark',
    'Light',
  ];

  const baseSeedHash = hashSeed(`${baseParams.seed || 'BG-STUDIO'}|batch|${baseParams.category}|${baseParams.styleSelection}`);
  const isAutoCategory =
    !baseParams.category ||
    baseParams.category.startsWith('Auto') ||
    baseParams.category === 'All Categories';
  const isAutoStyle =
    !baseParams.styleSelection ||
    baseParams.styleSelection === 'procedural-auto' ||
    baseParams.styleSelection === 'ai-invention';

  let nextCategory = baseParams.category;
  let nextStyleSelection = baseParams.styleSelection;

  if (isAutoCategory && isAutoStyle && !baseParams.customPrompt.trim()) {
    // Shuffle categories once per cycle so consecutive batch items visit EVERY category once
    // before any category ever repeats, and shuffle each category's styles independently.
    const catCycle = Math.floor(index / BG_TAXONOMY.length);
    const shuffledCats = deterministicShuffle(BG_TAXONOMY, (baseSeedHash ^ (catCycle * 0x9e3779b1)) >>> 0);
    const chosenCat = shuffledCats[index % shuffledCats.length];
    const shuffledStyles = deterministicShuffle(
      chosenCat.styles,
      (hashSeed(chosenCat.name) ^ baseSeedHash) >>> 0
    );
    nextCategory = chosenCat.name;
    nextStyleSelection = shuffledStyles[catCycle % shuffledStyles.length].id;
  } else if (!isAutoCategory && isAutoStyle && !baseParams.customPrompt.trim()) {
    const chosenCat = BG_TAXONOMY.find((c) => c.name === baseParams.category);
    if (chosenCat && chosenCat.styles.length > 0) {
      const styleCycle = Math.floor(index / chosenCat.styles.length);
      const shuffledStyles = deterministicShuffle(
        chosenCat.styles,
        (baseSeedHash ^ (styleCycle * 0x85ebca6b)) >>> 0
      );
      nextStyleSelection = shuffledStyles[index % shuffledStyles.length].id;
    }
  }

  // Respect user's explicit color choice unless Random/Procedural is active
  const nextColor: ColorStyleOption =
    baseParams.colorStyle === 'Random / Procedural'
      ? deterministicShuffle(
          colorChoices,
          (baseSeedHash ^ (Math.floor(index / colorChoices.length) * 0xc2b2ae35)) >>> 0
        )[index % colorChoices.length]
      : baseParams.colorStyle;

  const compCycle = Math.floor(index / ALL_COMPOSITION_MODES.length);
  const nextCompMode: CompositionMode =
    baseParams.compositionMode && baseParams.compositionMode !== 'auto'
      ? baseParams.compositionMode
      : deterministicShuffle(
          ALL_COMPOSITION_MODES,
          (baseSeedHash ^ (compCycle * 0x27d4eb2f)) >>> 0
        )[index % ALL_COMPOSITION_MODES.length];

  const variationBase: TechBgParams = {
    ...baseParams,
    category: nextCategory,
    styleSelection: nextStyleSelection,
    colorStyle: nextColor,
    compositionMode: nextCompMode,
  };

  const seed = baseParams.seedLocked
    ? baseParams.seed
    : generateUniqueNonRepeatingSeed(variationBase);

  // Spread structural geometry, perspective offsets, warp, lighting, and subtle hue cleanly
  const itemRng = mulberry32(hashSeed(`${seed}|var|${index}`));
  const goldenOffset = ((index * 137.508) % 360) | 0;
  return {
    ...variationBase,
    seed,
    density: Math.round(clamp(22 + itemRng() * 72, 20, 94)),
    scale: Math.round(clamp(64 + itemRng() * 92, 62, 158)),
    rotation: (baseParams.rotation + goldenOffset + Math.round(itemRng() * 54)) % 360,
    offsetX: Math.round((itemRng() - 0.5) * 140),
    offsetY: Math.round((itemRng() - 0.5) * 110),
    warp: Math.round(clamp(16 + itemRng() * 78, 14, 92)),
    lineWeight: Math.round(clamp(66 + itemRng() * 76, 65, 145)),
    glowIntensity: Math.round(clamp(28 + itemRng() * 62, 26, 90)),
    depth: Math.round(clamp(40 + itemRng() * 56, 38, 96)),
    saturation: Math.round(96 + itemRng() * 14),
    hueShift:
      baseParams.colorStyle === 'Random / Procedural'
        ? Math.round((itemRng() - 0.5) * 24)
        : Math.round((itemRng() - 0.5) * 8),
    contrast: Math.round(98 + itemRng() * 10),
    brightness: Math.round(98 + itemRng() * 6),
    warmth: Math.round((itemRng() - 0.5) * 10),
    invertColors: false,
    grain: Math.round(4 + itemRng() * 8),
  };
}

export function createRandomParamVariation(current: TechBgParams): TechBgParams {
  const colorChoices: ColorStyleOption[] = [
    'Random / Procedural',
    'Random / Procedural',
    'Blue & Cyan',
    'Midnight Navy & Electric Blue',
    'Purple & Violet',
    'Royal Indigo & Gold',
    'Black & Gold',
    'Obsidian & Champagne',
    'Emerald & Forest Jade',
    'Ocean Teal & Deep Abyss',
    'Rose Gold & Blush',
    'Sunset Coral & Amber',
    'Crimson & Obsidian',
    'Cyberpunk Magenta & Cyan',
    'Neon',
    'Warm Travertine & Sand',
    'Sage & Botanical Olive',
    'Terracotta & Cream',
    'Pastel Lavender & Mint',
    'Nordic Ice & Silver',
    'Copper, Bronze & Espresso',
    'Iridescent Holographic',
    'Monochrome',
    'Dark',
    'Light',
  ];
  const complexities: ComplexityLevel[] = ['Minimal', 'Balanced', 'Detailed', 'Ultra Detailed'];
  const nextColor = colorChoices[Math.floor(Math.random() * colorChoices.length)];
  const nextCompMode: CompositionMode = 'auto';
  const nextSeed = current.seedLocked
    ? current.seed
    : generateUniqueNonRepeatingSeed({ ...current, colorStyle: nextColor, compositionMode: nextCompMode });

  return {
    ...current,
    colorStyle: nextColor,
    compositionMode: nextCompMode,
    complexity: complexities[Math.floor(Math.random() * complexities.length)],
    seed: nextSeed,
    density: Math.round(35 + Math.random() * 55),
    scale: Math.round(72 + Math.random() * 62),
    rotation: Math.round(Math.random() * 360),
    offsetX: Math.round((Math.random() - 0.5) * 80),
    offsetY: Math.round((Math.random() - 0.5) * 70),
    warp: Math.round(20 + Math.random() * 68),
    lineWeight: Math.round(76 + Math.random() * 54),
    symmetry: 'none',
    glowIntensity: Math.round(35 + Math.random() * 52),
    depth: Math.round(45 + Math.random() * 48),
    saturation: 100,
    hueShift: 0,
    contrast: 100,
    brightness: 100,
    warmth: 0,
    flipX: false,
    flipY: false,
    invertColors: false,
    grain: Math.round(5 + Math.random() * 6),
    vignette: Math.round(10 + Math.random() * 14),
    useCustomBaseColor: false,
    layerConfig: { atmosphere: 100, structure: 100, lighting: 100, texture: 100 },
    clearZone: { preset: 'none', strength: 88, feather: 45 },
    eraseMasks: [],
    customElements: [],
  };
}
