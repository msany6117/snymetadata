import { MAX_MESH_POINTS, MAX_STOPS, MOTIONS, EFFECTS, type Effect, type Motion } from "./config";

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

const GLYPH_ROWS = [
  [".....", ".....", ".....", ".....", "..#.."],
  [".....", "..#..", ".....", "..#..", "....."],
  [".....", ".....", ".###.", ".....", "....."],
  [".....", "..#..", ".###.", "..#..", "....."],
  [".....", ".###.", ".....", ".###.", "....."],
  ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  [".###.", "#...#", "#...#", "#...#", ".###."],
  [".###.", "#...#", ".###.", "#...#", ".###."],
  [".###.", "#.#.#", "#.###", "#....", ".####"],
  [".#.#.", "#####", ".#.#.", "#####", ".#.#."],
];

function glyphBits(rows: string[]): number {
  let bits = 0;
  rows.forEach((row, y) => {
    for (let x = 0; x < 5; x++) if (row[x] === "#") bits |= 1 << (x + 5 * y);
  });
  return bits;
}

function litPixels(bits: number): number {
  return bits.toString(2).replace(/0/g, "").length;
}

function head(): string {
  return `#version 300 es
precision highp float;
precision highp int;

`;
}

function uniforms(): string {
  return `uniform vec2 u_resolution;
uniform vec2 u_tileOrigin;
uniform float u_time;
uniform float u_loop;
uniform vec2 u_seed;
uniform uint u_grainSeed;
uniform int u_shape;
uniform int u_motion;
uniform vec2 u_center;
uniform vec2 u_size;
uniform float u_roundness;
uniform float u_softness;
uniform float u_rotation;
uniform float u_rampDirection;
uniform float u_angle;
uniform float u_warp;
uniform float u_warpScale;
uniform float u_grain;
uniform vec3 u_palette[${MAX_STOPS}];
uniform int u_paletteCount;
uniform vec3 u_background;
uniform vec2 u_meshPoints[${MAX_MESH_POINTS}];
uniform vec3 u_meshColors[${MAX_MESH_POINTS}];
uniform int u_meshCount;
uniform int u_effect;
uniform float u_effectSize;
uniform float u_effectAmount;
uniform int u_effectColorMode;
uniform vec2 u_pointer;
uniform float u_pointerForce;

`;
}

function constants(glyphs: number[], includeGlyphs: boolean): string {
  const glyphBlock = includeGlyphs
    ? `const int GLYPH_COUNT = ${glyphs.length};
const int GLYPHS[GLYPH_COUNT] = int[GLYPH_COUNT](${glyphs.join(", ")});
`
    : "";
  return `const int SHAPE_BAND = 1;
const int SHAPE_BLOB = 2;
const int SHAPE_RING = 3;
const int SHAPE_MESH = 4;
const int SHAPE_DIAMOND = 5;
const int SHAPE_STAR = 6;
const int SHAPE_HEART = 7;
const int SHAPE_HEX = 8;
const int SHAPE_CROSS = 9;
const int SHAPE_ARCH = 10;
const int SHAPE_WAVE = 11;
const int SHAPE_RAYS = 12;
const int SHAPE_CRESCENT = 13;
const int SHAPE_CLOVER = 14;
const float RING_RADIUS = 0.68;
const float RING_HALF_WIDTH = 0.32;
const float POINTER_REACH = 0.1;
const float POINTER_PULL = 1.6;
const float POINTER_PUSH = 0.8;
const float POINTER_PUSH_REACH = 0.25;
const int MOTION_DRIFT = 1;
const int MOTION_BREATHE = 2;
const int MOTION_FLOW = 3;
const int MOTION_SWIRL = 4;
const int MOTION_WAVE = 5;
const int MOTION_ORBIT = 6;
const int MOTION_PULSE = 7;
const int MOTION_RIPPLE = 8;
const int MOTION_TURBULENCE = 9;
const int MOTION_GLIDE = 10;
const int MOTION_KALEIDO = 11;
const int MOTION_HELIX = 12;
const int MOTION_PENDULUM = 13;
const int MOTION_AURORA = 14;
const int MOTION_VORTEX = 15;
const int MOTION_FLOAT = 16;
const int MOTION_BLOOM = 17;
const int MOTION_SHEAR = 18;
const int MOTION_LIQUID = 19;
const int MOTION_SPIN = 20;
const int MOTION_PRISM = 21;
const int MOTION_SEISMIC = 22;
const int MOTION_SPIRAL = 23;
const int MOTION_SILK_RIBBON = 24;
const int MOTION_LAVA_LAMP = 25;
const int MOTION_MAGNETIC_WARP = 26;
const int MOTION_NEBULA_EXPANSION = 27;
const int MOTION_TIDAL_SURGE = 28;
const int MOTION_MIRAGE_SHIMMER = 29;
const int MOTION_HARMONIC_TWIST = 30;
const int MOTION_ORIGAMI_FOLD = 31;
const int MOTION_QUANTUM_FLUTTER = 32;
const int MOTION_VELVET_CASCADE = 33;
const int MOTION_METABALLS_MERGING = 34;
const int MOTION_MORPHING = 35;
const int MOTION_DATA_STREAM = 36;
const int MOTION_HYPERSPACE_WARP = 37;
const int MOTION_SCAN_SWEEP = 38;
const int MOTION_PARTICLE_MORPH = 39;
const int EFFECT_DITHER = 1;
const int EFFECT_ASCII = 2;
const int EFFECT_HALFTONE = 3;
const int EFFECT_PIXELATE = 4;
const int EFFECT_GLASS = 5;
const int EFFECT_REEDED = 6;
const int EFFECT_PRISM = 7;
const int EFFECT_RIPPLE = 8;
const int EFFECT_FROSTED = 9;
const int EFFECT_HEX = 10;
const int EFFECT_STIPPLE = 11;
const int EFFECT_ENGRAVING = 12;
const int EFFECT_CROSSHATCH = 13;
const int EFFECT_RISOGRAPH = 14;
const int EFFECT_CONTOUR = 15;
const int EFFECT_SCANLINES = 16;
const int EFFECT_DUOTONE = 17;
const int EFFECT_SOLARIZE = 18;
const int EFFECT_BLOOM = 19;
const int EFFECT_VIGNETTE = 20;
const int EFFECT_VORONOI = 21;
const int EFFECT_STRIPES = 22;
const int EFFECT_MATRIX = 23;
const int EFFECT_DIAMONDS = 24;
const int EFFECT_KALEIDO = 25;
const int EFFECT_GLITCH = 26;
const int EFFECT_POSTERIZE = 27;
const int EFFECT_WAVE = 28;
const int EFFECT_EMBOSS = 29;
const int EFFECT_CHROME = 30;
const int EFFECT_IRIDESCENT = 31;
const int EFFECT_CAUSTICS = 32;
const int EFFECT_ANAMORPHIC = 33;
const int EFFECT_FILM_GRAIN = 34;
const int EFFECT_THERMAL = 35;
const int EFFECT_CRT = 36;
const int EFFECT_WATERCOLOR = 37;
const int EFFECT_GLASS_BLOCK = 38;
const int EFFECT_SATIN = 39;
const int EFFECT_FROSTED_PRISM = 40;
const int EFFECT_LIQUID_GLASS = 41;
const int EFFECT_BEVEL_MOSAIC = 42;
const int EFFECT_CATHEDRAL_GLASS = 43;
const int EFFECT_DICHROIC_PANE = 44;
const int EFFECT_LENS_ARRAY = 45;
const int EFFECT_SMOKED_GLASS = 46;
const int EFFECT_RIBBED_CYLINDER = 47;
const int EFFECT_RAIN_GLASS = 48;
const int EFFECT_CRYSTAL_FACET = 49;
const int EFFECT_NEON_EDGE = 50;
const int EFFECT_AURORA_HALO = 51;
const int EFFECT_SOFT_AURA = 52;
const int EFFECT_RIM_LIGHT = 53;
const int EFFECT_CORE_EMBER = 54;
const int EFFECT_CYBER_CYAN = 55;
const int EFFECT_PRISM_GLOW = 56;
const int EFFECT_SILK_GLOW = 57;
const int EFFECT_LASER_GLOW = 58;
const int EFFECT_VELVET_GLOW = 59;
const int EFFECT_PRO_BLOOM = 60;
const int EFFECT_HALATION_BLOOM = 61;
const int EFFECT_STARBURST_BLOOM = 62;
const int EFFECT_DREAM_HAZE = 63;
const int EFFECT_DUAL_TONE_BLOOM = 64;
const int EFFECT_PRISM_BLOOM = 65;
const int EFFECT_CORONA_BLOOM = 66;
const int EFFECT_SOFT_FOCUS_BLOOM = 67;
const int EFFECT_GOLDEN_BLOOM = 68;
const int EFFECT_NEON_BLOOM = 69;
const int EFFECT_SILK_MELT = 70;
const int EFFECT_MERCURY_WAVE = 71;
const int EFFECT_SWIRL_FLUID = 72;
const int EFFECT_HONEY_DRIP = 73;
const int EFFECT_PLASMA_WARP = 74;
const int EFFECT_WATER_SURFACE = 75;
const int EFFECT_HEAT_MIRAGE = 76;
const int EFFECT_BUBBLE_WARP = 77;
const int EFFECT_INK_SWIRL = 78;
const int EFFECT_SHOCK_WAVE = 79;
const int EFFECT_MIRROR_POOL = 80;
const int EFFECT_CRYSTAL_REFRACT = 81;
const int EFFECT_FRESNEL_GLOSS = 82;
const int EFFECT_PRISM_SPLIT = 83;
const int EFFECT_WATER_PRISM = 84;
const int EFFECT_KALEIDO_MIRROR = 85;
const int EFFECT_CHROME_MIRROR = 86;
const int EFFECT_GLASS_SPHERE = 87;
const int EFFECT_DIAMOND_LENS = 88;
const int EFFECT_OIL_REFLECTION = 89;
const int EFFECT_HAZE_GLOW = 90;
const int EFFECT_CHROMATIC_ABERRATION = 91;
const int EFFECT_VINTAGE_GRAIN = 92;
const int EFFECT_RETRO_DITHER = 93;
const int EFFECT_IRIDESCENT_HOLOGRAM = 94;
const int EFFECT_THRESHOLD = 95;
const int EFFECT_GOD_RAYS = 96;
const int EFFECT_PERLIN_NOISE = 97;
const int EFFECT_SIMPLEX_NOISE = 98;
const int EFFECT_MARBLE_TEXTURE = 99;
const int EFFECT_WOOD_GRAIN = 100;
const int EFFECT_SEPIA_TONE = 101;
const int EFFECT_MATRIX_RAIN = 102;
const int EFFECT_CIRCUIT_TRACE = 103;
const int EFFECT_HOLOGRAM_PROJECTION = 104;
const int EFFECT_LIQUID_SILK = 105;
const int EFFECT_CELLULAR_WEB = 106;
const int EFFECT_ORGANIC_ISLANDS = 107;
const int EFFECT_SLIT_RIBBONS = 108;
const int EFFECT_TILE_REFRACT = 109;
const int EFFECT_PLEAT_FINS = 110;
const int EFFECT_EDITORIAL_HALFTONE = 111;
const int EFFECT_AURORA_PILLARS = 112;
const int EFFECT_WAVE_PARTICLES = 113;
const int EFFECT_FLUTED_EMBER = 114;
${glyphBlock}const float TAU = 6.28318530718;
const vec3 LUMA = vec3(0.299, 0.587, 0.114);
const mat2 HALFTONE_ROTATION = mat2(0.70710678, -0.70710678, 0.70710678, 0.70710678);

`;
}

function hashes(): string {
  return `uint hash(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  x ^= x >> 16;
  return x;
}

`;
}

function noise(motion?: Motion): string {
  const needsEvolving = !motion || motion === "drift" || motion === "turbulence";
  const evolvingFn = needsEvolving
    ? `float evolvingNoise(vec3 p, float rate) {
  if (u_motion != MOTION_DRIFT && u_motion != MOTION_TURBULENCE) return gradientNoise(p);
  float effRate = u_motion == MOTION_TURBULENCE ? rate * 2.4 : rate;
  if (u_loop <= 0.0) return gradientNoise(p + vec3(0.0, 0.0, u_time * effRate));
  float phase = fract(u_time / u_loop);
  float blend = phase * phase * (3.0 - 2.0 * phase);
  float travel = u_loop * effRate;
  float correlation = exp(-5.0 * travel * travel);
  float level = inversesqrt(1.0 - 2.0 * blend * (1.0 - blend) * (1.0 - correlation));
  float ahead = gradientNoise(p + vec3(0.0, 0.0, phase * travel));
  float behind = gradientNoise(p + vec3(0.0, 0.0, (phase - 1.0) * travel));
  return mix(ahead, behind, blend) * level;
}`
    : `float evolvingNoise(vec3 p, float rate) {
  return gradientNoise(p);
}`;

  return `uint hash3(ivec3 p) {
  return hash(uint(p.x) + hash(uint(p.y) + hash(uint(p.z))));
}

vec3 gradientAt(ivec3 p) {
  uint h = hash3(p);
  vec3 g = vec3(float(h & 1023u), float((h >> 10) & 1023u), float((h >> 20) & 1023u)) / 511.5 - 1.0;
  return normalize(g + 1e-4);
}

float gradientNoise(vec3 p) {
  vec3 cell = floor(p);
  ivec3 i = ivec3(cell);
  vec3 f = p - cell;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = dot(gradientAt(i), f);
  float n100 = dot(gradientAt(i + ivec3(1, 0, 0)), f - vec3(1.0, 0.0, 0.0));
  float n010 = dot(gradientAt(i + ivec3(0, 1, 0)), f - vec3(0.0, 1.0, 0.0));
  float n110 = dot(gradientAt(i + ivec3(1, 1, 0)), f - vec3(1.0, 1.0, 0.0));
  float n001 = dot(gradientAt(i + ivec3(0, 0, 1)), f - vec3(0.0, 0.0, 1.0));
  float n101 = dot(gradientAt(i + ivec3(1, 0, 1)), f - vec3(1.0, 0.0, 1.0));
  float n011 = dot(gradientAt(i + ivec3(0, 1, 1)), f - vec3(0.0, 1.0, 1.0));
  float n111 = dot(gradientAt(i + ivec3(1, 1, 1)), f - vec3(1.0, 1.0, 1.0));
  float front = mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y);
  float back = mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y);
  return mix(front, back, u.z) * 1.6;
}

vec2 warpField(vec2 p, float z) {
  vec3 q = vec3(p, z);
  return vec2(gradientNoise(q), gradientNoise(q + vec3(19.1, 7.3, 3.7)));
}

float cycle(float rate) {
  if (u_loop <= 0.0) return u_time * rate;
  return TAU * max(1.0, floor(u_loop * rate / TAU + 0.5)) * u_time / u_loop;
}

${evolvingFn}

vec2 evolvingField(vec2 p, float depth, float rate) {
  vec3 q = vec3(p, depth);
  return vec2(evolvingNoise(q, rate), evolvingNoise(q + vec3(19.1, 7.3, 3.7), rate));
}

vec3 stopAt(int index) {
  return u_palette[clamp(index, 0, u_paletteCount - 1)];
}

vec3 ramp(float t) {
  float x = clamp(t, 0.0, 1.0) * float(u_paletteCount - 1);
  int i = int(floor(x));
  float f = x - float(i);
  vec3 p0 = stopAt(i - 1);
  vec3 p1 = stopAt(i);
  vec3 p2 = stopAt(i + 1);
  vec3 p3 = stopAt(i + 2);
  return 0.5 * (2.0 * p1
    + (p2 - p0) * f
    + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f * f
    + (3.0 * p1 - p0 - 3.0 * p2 + p3) * f * f * f);
}

vec3 oklabToLinear(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}

vec3 linearToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

`;
}

function grain(): string {
  return `float grainHash(ivec2 p, uint salt) {
  return float(hash(uint(p.x) + hash(uint(p.y) + hash(u_grainSeed + salt)))) / 4294967295.0;
}

float grainNoise(vec2 p, uint salt) {
  vec2 cell = floor(p);
  ivec2 i = ivec2(cell);
  vec2 f = p - cell;
  float top = mix(grainHash(i, salt), grainHash(i + ivec2(1, 0), salt), f.x);
  float bottom = mix(grainHash(i + ivec2(0, 1), salt), grainHash(i + ivec2(1, 1), salt), f.x);
  return mix(top, bottom, f.y);
}

float bayer(ivec2 p) {
  int x = p.x & 7;
  int y = p.y & 7;
  int value = 0;
  for (int bit = 0; bit < 3; bit++) {
    int xBit = (x >> bit) & 1;
    int yBit = (y >> bit) & 1;
    value = (value << 2) | ((xBit ^ yBit) << 1) | yBit;
  }
  return (float(value) + 0.5) / 64.0;
}

float glyphBit(int glyph, ivec2 texel) {
  if (texel.x < 0 || texel.x > 4 || texel.y < 0 || texel.y > 4) return 0.0;
  return float((glyph >> (texel.x + 5 * texel.y)) & 1);
}

`;
}

const MOTION_BODY: Partial<Record<Motion, string>> = {
  breathe: `breathe = sin(cycle(1.0));`,
  flow: `flow = sin(cycle(0.6));
    meshOrbit = cycle(0.6);`,
  swirl: `float sw = cycle(0.75);
    float twist = sin(sw) * 1.55 * exp(-anchorDist * anchorDist * 1.45);
    float ct = cos(twist);
    float st = sin(twist);
    motionOffset += vec2(ct * fromAnchor.x - st * fromAnchor.y, st * fromAnchor.x + ct * fromAnchor.y) - fromAnchor;
    extraRot = 0.35 * sin(sw * 0.5);
    swirlAmt = sin(sw) * 0.85;`,
  wave: `float wt = cycle(1.05);
    motionOffset += vec2(
      0.085 * sin(centered.y * 5.2 - wt),
      0.07 * cos(centered.x * 4.4 + wt * 1.0)
    );
    meshOrbit = wt * 0.5;`,
  orbit: `float ot = cycle(0.7);
    centerShift = vec2(cos(ot), sin(ot)) * 0.14;
    extraRot = ot * 0.25;
    meshOrbit = ot;
    swirlAmt = ot * 0.45;`,
  pulse: `float pt = cycle(1.1);
    float beat = 0.68 * sin(pt) + 0.32 * sin(2.0 * pt - 0.55);
    breathe = beat * 1.45;
    flow = beat * 0.65;`,
  ripple: `float rt = cycle(1.65);
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    float ring = sin(anchorDist * 10.5 - rt) * exp(-anchorDist * 0.95);
    motionOffset += dir * ring * 0.085;
    meshOrbit = rt * 0.4;`,
  turbulence: `vec2 turbPos = centered * 1.35 + u_seed * 1.17;
    vec2 t1 = evolvingField(turbPos, 11.0, 0.26);
    vec2 t2 = evolvingField(turbPos * 2.1 + t1 * 0.9 + 3.4, 27.0, 0.34);
    motionOffset += (t1 * 0.11 + t2 * 0.045);
    meshOrbit = cycle(0.5);`,
  glide: `float gt = cycle(0.65);
    centerShift = vec2(sin(gt) * 0.22, sin(2.0 * gt) * 0.09);
    flow = sin(gt) * 0.9;
    meshOrbit = gt;`,
  kaleido: `float kt = cycle(0.6);
    float ang = anchorDist > 1e-4 ? atan(fromAnchor.y, fromAnchor.x) : 0.0;
    float fold = sin(ang * 4.0 + kt) * 0.075 * smoothstep(0.0, 0.35, anchorDist);
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    motionOffset += dir * fold;
    float rotA = sin(kt) * 0.55;
    extraRot = rotA;
    swirlAmt = sin(kt) * 1.25;
    flow = sin(kt) * 0.7;`,
  helix: `float ht = cycle(0.95);
    float strand = sin(centered.y * 6.5 - ht) * 0.11;
    motionOffset += vec2(strand, cos(centered.x * 4.2 + ht) * 0.045);
    swirlAmt = sin(ht + centered.y * 2.0) * 0.7;
    meshOrbit = ht;
    flow = sin(ht) * 0.45;`,
  pendulum: `float pt = cycle(0.75);
    float swing = sin(pt);
    float ease = swing * (1.0 - 0.18 * swing * swing);
    centerShift = vec2(ease * 0.22, -abs(ease) * 0.055);
    extraRot = ease * 0.42;
    swirlAmt = ease * 0.38;
    meshOrbit = ease * 0.9;`,
  aurora: `float at = cycle(0.68);
    float curtain = sin(centered.x * 4.8 + at) * 0.095 + sin(centered.x * 9.0 - at * 2.0) * 0.032;
    motionOffset += vec2(sin(centered.y * 3.0 + at) * 0.055, curtain);
    breathe = 0.4 * sin(at);
    flow = sin(at * 1.0) * 0.95;
    meshOrbit = at * 0.65;`,
  vortex: `float vt = cycle(0.85);
    float pullAmt = 2.35 * exp(-anchorDist * anchorDist * 1.9) * (0.65 + 0.35 * sin(vt));
    float cv = cos(pullAmt);
    float sv = sin(pullAmt);
    motionOffset += vec2(cv * fromAnchor.x - sv * fromAnchor.y, sv * fromAnchor.x + cv * fromAnchor.y) - fromAnchor;
    breathe = -0.35 * sin(vt);
    swirlAmt = sin(vt) * 1.65;
    meshOrbit = vt;`,
  float: `float ft = cycle(0.55);
    centerShift = vec2(sin(ft) * 0.09, sin(ft * 2.0) * 0.11);
    extraRot = sin(ft + 0.6) * 0.16;
    breathe = 0.32 * cos(ft);
    meshOrbit = ft * 0.7;`,
  bloom: `float bt = cycle(0.85);
    float waveB = 0.5 + 0.5 * sin(bt);
    float flare = waveB * waveB * (3.0 - 2.0 * waveB) * 2.0 - 1.0;
    breathe = flare * 1.85;
    flow = flare * 1.05;
    meshOrbit = bt * 0.5;`,
  shear: `float st = cycle(0.8);
    float k = sin(st);
    motionOffset += vec2(centered.y * k * 0.42, centered.x * k * 0.18);
    swirlAmt = k * 0.55;
    meshOrbit = st * 0.75;`,
  liquid: `float lt = cycle(1.0);
    vec2 lq = vec2(
      sin(centered.y * 6.0 + lt) + 0.5 * cos(centered.x * 5.0 - lt),
      cos(centered.x * 6.0 - lt) + 0.5 * sin(centered.y * 5.0 + lt)
    );
    motionOffset += lq * 0.068;
    flow = 0.45 * sin(lt);
    meshOrbit = lt * 0.8;`,
  spin: `float sp = cycle(0.9);
    extraRot = sp;
    swirlAmt = sp;
    meshOrbit = sp;
    flow = sin(sp) * 0.35;`,
  prism: `float pr = cycle(1.1);
    float pWave = sin(pr);
    motionOffset += vec2(sin(centered.y * 8.0 + pr) * 0.04, cos(centered.x * 7.0 - pr) * 0.032);
    extraRot = pWave * 0.28;
    flow = sin(pr * 2.0) * 1.15;
    swirlAmt = pWave * 0.65;
    meshOrbit = pr;`,
  seismic: `float sm = cycle(1.55);
    float s01 = 0.5 + 0.5 * sin(sm);
    float env = s01 * s01 * s01;
    float tremor = sin(anchorDist * 14.0 - sm * 2.0) * 0.06 * (0.35 + 0.65 * env);
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    motionOffset += dir * tremor;
    breathe = (env * 2.0 - 1.0) * 0.85;
    meshOrbit = sm * 0.45;`,
  spiral: `float sr = cycle(0.75);
    float ang = sr;
    float radS = 0.1 + 0.08 * sin(sr * 2.0);
    centerShift = vec2(cos(ang), sin(ang)) * radS;
    extraRot = sr * 0.5;
    swirlAmt = 0.95 * sin(sr) + sr * 0.35;
    meshOrbit = sr;
    flow = sin(sr * 2.0) * 0.6;`,
  silk_ribbon: `float sk = cycle(0.65);
    float diag = centered.x * 0.72 + centered.y * 0.69;
    float ribbon1 = sin(diag * 5.2 - sk) * 0.095;
    float ribbon2 = sin(centered.y * 8.4 + sk * 1.0 + ribbon1 * 7.5) * 0.036;
    motionOffset += vec2(ribbon1 + ribbon2, cos(centered.x * 3.8 + sk) * 0.062 - ribbon2 * 0.65);
    flow = sin(sk + diag * 1.6) * 0.72;
    swirlAmt = sin(sk) * 0.42;
    meshOrbit = sk * 0.85;`,
  lava_lamp: `float lv = cycle(0.45);
    vec2 lp1 = centered - vec2(-0.22 * sin(lv), -0.26 * cos(lv));
    vec2 lp2 = centered - vec2(0.24 * cos(lv * 1.0 + 1.1), 0.28 * sin(lv));
    float b1 = exp(-dot(lp1, lp1) * 3.6);
    float b2 = exp(-dot(lp2, lp2) * 3.1);
    vec2 lift = vec2(sin(lv + centered.y * 3.6) * 0.055, (b1 - b2) * 0.145 + sin(lv * 2.0 + centered.x * 2.4) * 0.035);
    motionOffset += lift;
    breathe = 0.58 * sin(lv) + 0.28 * cos(lv * 2.0);
    flow = sin(lv) * 0.5;
    meshOrbit = lv;`,
  magnetic_warp: `float mg = cycle(0.68);
    vec2 poleA = vec2(cos(mg), sin(mg)) * 0.26;
    vec2 poleB = -poleA;
    vec2 dA = centered - poleA;
    vec2 dB = centered - poleB;
    float rA = dot(dA, dA) + 0.085;
    float rB = dot(dB, dB) + 0.085;
    vec2 pullA = dA / rA * 0.022;
    vec2 pullB = -dB / rB * 0.022;
    motionOffset += (pullA + pullB) * sin(mg);
    swirlAmt = sin(mg) * 0.9;
    extraRot = cos(mg) * 0.18;
    meshOrbit = mg * 0.9;`,
  nebula_expansion: `float nb = cycle(0.58);
    float shell = 0.5 + 0.5 * sin(nb);
    float ang = anchorDist > 1e-4 ? atan(fromAnchor.y, fromAnchor.x) : 0.0;
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    float lobe = 1.0 + 0.35 * sin(ang * 3.0 + nb) + 0.2 * cos(ang * 5.0 - nb * 2.0);
    float radialPush = sin(anchorDist * 4.5 - nb * 1.0) * 0.082 * lobe * (0.45 + 0.55 * shell);
    motionOffset += dir * radialPush + vec2(-dir.y, dir.x) * sin(nb + anchorDist * 3.0) * 0.038;
    breathe = (shell * 2.0 - 1.0) * 1.05;
    flow = sin(nb) * 0.85;
    meshOrbit = nb * 0.7;`,
  tidal_surge: `float td = cycle(0.78);
    float axisW = centered.x * 0.62 - centered.y * 0.78;
    float sWave = sin(axisW * 4.8 - td);
    float crest = sWave + 0.36 * sin(axisW * 9.6 - td * 2.0 - 0.5);
    motionOffset += vec2(0.62, -0.78) * crest * 0.085 + vec2(0.78, 0.62) * cos(axisW * 3.2 + td) * 0.04;
    flow = sin(td) * 0.78;
    breathe = 0.28 * sWave;
    meshOrbit = td * 0.8;`,
  mirage_shimmer: `float mr = cycle(1.35);
    float band = sin(centered.y * 16.0 - mr * 2.0) * 0.022 + sin(centered.y * 7.5 + mr) * 0.036;
    float haze = cos(centered.x * 11.0 + mr) * 0.018 * (0.55 + 0.45 * sin(centered.y * 4.0));
    motionOffset += vec2(band, haze);
    flow = sin(mr) * 0.48;
    meshOrbit = mr * 0.6;`,
  harmonic_twist: `float ht = cycle(0.62);
    float tw = (sin(ht) * 1.35 + sin(ht * 2.0) * 0.38) * sin(anchorDist * 4.2);
    float ct = cos(tw);
    float st = sin(tw);
    motionOffset += vec2(ct * fromAnchor.x - st * fromAnchor.y, st * fromAnchor.x + ct * fromAnchor.y) - fromAnchor;
    extraRot = sin(ht) * 0.24;
    swirlAmt = sin(ht) * 1.1;
    flow = cos(ht) * 0.55;
    meshOrbit = ht * 0.85;`,
  origami_fold: `float og = cycle(0.72);
    float k = sin(og);
    float fX = abs(fract(centered.x * 2.1 + 0.5) - 0.5) * 4.0 - 1.0;
    float fY = abs(fract(centered.y * 2.1 + 0.5) - 0.5) * 4.0 - 1.0;
    motionOffset += vec2(fY * k * 0.072, fX * cos(og) * 0.068);
    extraRot = k * 0.22;
    swirlAmt = k * 0.52;
    breathe = 0.22 * cos(og * 2.0);
    meshOrbit = og * 0.55;`,
  quantum_flutter: `float qf = cycle(1.45);
    float env = 0.55 + 0.45 * cos(qf);
    float wA = sin(centered.x * 9.5 + centered.y * 6.0 - qf * 2.0);
    float wB = cos(centered.x * 6.5 - centered.y * 9.0 + qf);
    motionOffset += vec2(wA + wB, wB - wA) * 0.036 * env;
    flow = sin(qf * 2.0) * 0.82;
    breathe = 0.25 * sin(qf * 2.0);
    meshOrbit = qf * 0.9;`,
  velvet_cascade: `float vc = cycle(0.56);
    float fold = sin(centered.x * 5.4 + sin(centered.y * 3.0 - vc) * 0.85);
    float drape = cos(centered.y * 4.2 - vc) * 0.088;
    motionOffset += vec2(fold * 0.065, drape + sin(vc + centered.x * 2.6) * 0.045);
    breathe = 0.34 * sin(vc);
    flow = sin(vc) * 0.88;
    meshOrbit = vc * 0.72;`,
  metaballs_merging: `float mb = cycle(0.75);
    breathe = 0.25 * sin(mb * 2.0);
    flow = sin(mb) * 0.5;
    meshOrbit = mb;`,
  morphing: `float mp = cycle(0.72);
    float ang = anchorDist > 1e-4 ? atan(fromAnchor.y, fromAnchor.x) : 0.0;
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    float t1 = 0.5 + 0.5 * sin(mp);
    float t2 = 0.5 + 0.5 * cos(mp * 2.0);
    float lobes = mix(cos(ang * 2.0 + mp), cos(ang * 3.0 - mp), t1) + 0.55 * t2 * sin(ang * 5.0 + mp);
    motionOffset += dir * lobes * 0.22 * smoothstep(0.0, 0.28, anchorDist);
    breathe = 0.78 * sin(mp);
    swirlAmt = sin(mp) * 1.35;
    extraRot = cos(mp) * 0.38;
    meshOrbit = mp * 0.9;`,
  data_stream: `float ds = cycle(1.55);
    float laneIdx = floor(centered.y * 11.0 + 0.5);
    float dirSign = mod(laneIdx, 2.0) < 0.5 ? 1.0 : -1.0;
    float laneSpeed = 1.0 + 0.5 * sin(laneIdx * 2.7);
    float packet = pow(max(0.5 + 0.5 * sin(centered.x * 5.2 - ds * dirSign * laneSpeed + laneIdx * 1.9), 1e-5), 4.0);
    motionOffset += vec2(dirSign * packet * 0.22, sin(laneIdx * 1.3 + ds) * 0.015);
    flow = (packet - 0.35) * 1.45;
    meshOrbit = ds * 0.7;`,
  hyperspace_warp: `float hw = cycle(1.45);
    float ang = anchorDist > 1e-4 ? atan(fromAnchor.y, fromAnchor.x) : 0.0;
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    float ray = 0.4 + 0.6 * pow(max(0.5 + 0.5 * sin(ang * 14.0 + sin(ang * 7.0)), 1e-5), 2.0);
    float surge = fract(anchorDist * 1.4 - hw * 0.32);
    float radialPull = (surge * ray - 0.25) * 0.28 * smoothstep(0.02, 0.42, anchorDist);
    motionOffset += dir * radialPull;
    breathe = 0.72 * sin(hw);
    swirlAmt = sin(hw) * 0.55;
    meshOrbit = hw * 0.85;`,
  scan_sweep: `float ss = cycle(0.95);
    float scanY = sin(ss) * 0.52;
    float distScan = centered.y - scanY;
    float band = exp(-distScan * distScan * 48.0);
    motionOffset += vec2(sin(centered.x * 7.0 + ss * 2.0) * 0.04 + band * 0.16, -distScan * band * 0.42);
    flow = band * 1.65;
    meshOrbit = ss * 0.65;`,
  particle_morph: `float pm = cycle(0.92);
    float w1 = sin(centered.x * 8.5 + pm) * cos(centered.y * 7.2 - pm);
    float w2 = cos(centered.x * 7.8 - pm * 2.0) * sin(centered.y * 8.8 + pm);
    vec2 dir = anchorDist > 1e-4 ? fromAnchor / anchorDist : vec2(0.0);
    float ringFold = sin(anchorDist * 9.5 - pm * 2.0) * 0.11;
    motionOffset += vec2(w1, w2) * 0.14 + dir * ringFold;
    breathe = 0.62 * cos(pm);
    swirlAmt = sin(pm) * 1.05;
    extraRot = sin(pm) * 0.22;
    meshOrbit = pm * 1.2;`,
};

function motionConst(motion: Motion): string {
  return `MOTION_${motion.toUpperCase()}`;
}

function effectConst(effect: Effect): string {
  return `EFFECT_${effect.toUpperCase()}`;
}

function motionGLSL(motion?: Motion): string {
  if (motion) {
    const body = MOTION_BODY[motion];
    if (!body) return "";
    return `  {\n    ${body}\n  }\n`;
  }
  const cases = MOTIONS.filter((m) => MOTION_BODY[m])
    .map((m) => `    case ${motionConst(m)}: {\n      ${MOTION_BODY[m]}\n    } break;`)
    .join("\n");
  return `  switch (u_motion) {\n${cases}\n    default: break;\n  }\n`;
}

function gradient(motion?: Motion): string {
  const driftBlock =
    !motion || motion === "drift"
      ? motion === "drift"
        ? `  vec2 wobblePosition = centered * 0.9 + u_seed.yx;
  wobble = 0.1 * (evolvingField(wobblePosition, 20.0, 0.22) - warpField(wobblePosition, 20.0));
  sway = 0.04 * vec2(sin(cycle(0.5)), sin(cycle(0.37) + 1.3) - sin(1.3));`
        : `  if (u_motion == MOTION_DRIFT) {
    vec2 wobblePosition = centered * 0.9 + u_seed.yx;
    wobble = 0.1 * (evolvingField(wobblePosition, 20.0, 0.22) - warpField(wobblePosition, 20.0));
    sway = 0.04 * vec2(sin(cycle(0.5)), sin(cycle(0.37) + 1.3) - sin(1.3));
  }`
      : "";

  return `vec3 meshColor(vec2 position, vec2 aspect, float breathe, float orbit, float swirlAmt) {
  if (u_meshCount == 0) return u_background;
  float sharpness = mix(3.0, 1.0, u_softness);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int index = 0; index < ${MAX_MESH_POINTS}; index++) {
    if (index >= u_meshCount) break;
    float phase = float(index) * 2.399;
    vec2 rel = u_meshPoints[index] - 0.5;
    if (abs(swirlAmt) > 1e-4) {
      float ang = swirlAmt * (0.65 + 0.35 * sin(phase));
      float ca = cos(ang);
      float sa = sin(ang);
      rel = vec2(ca * rel.x - sa * rel.y, sa * rel.x + ca * rel.y);
    }
    vec2 point = 0.5 + rel * (1.0 + 0.14 * breathe);
    point += 0.075 * (vec2(sin(orbit + phase), cos(orbit + phase * 1.3)) - vec2(sin(phase), cos(phase * 1.3)));
    vec2 delta = position - point * aspect;
    float weight = pow(dot(delta, delta) + 0.002, -sharpness);
    sum += weight * u_meshColors[index];
    total += weight;
  }
  return sum / total;
}

vec3 gradientAt(vec2 pixel) {
  float shortSide = min(u_resolution.x, u_resolution.y);
  vec2 aspect = u_resolution / shortSide;
  vec2 position = pixel / u_resolution * aspect;

  float breathe = 0.0;
  float flow = 0.0;
  float extraRot = 0.0;
  float swirlAmt = 0.0;
  float meshOrbit = 0.0;
  vec2 centerShift = vec2(0.0);
  vec2 motionOffset = vec2(0.0);

  vec2 centered = position - 0.5 * aspect;
  vec2 anchor = u_shape == SHAPE_MESH ? 0.5 * aspect : u_center * aspect;
  vec2 fromAnchor = position - anchor;
  float anchorDist = length(fromAnchor);

${motionGLSL(motion)}
  vec2 warpPosition = centered * u_warpScale + u_seed;
  vec2 coarse = evolvingField(warpPosition, 0.0, 0.07);
  vec2 fine = evolvingField(warpPosition * 1.9 + coarse * 1.2 + 5.2, 4.0, 0.091);
  vec2 wobble = vec2(0.0);
  vec2 sway = vec2(0.0);
${driftBlock}
  vec2 fromPointer = position - u_pointer * aspect;
  bool pulling = u_pointerForce > 0.0;
  float pointerGain = pulling ? POINTER_PULL : POINTER_PUSH;
  float pointerReach = pulling ? POINTER_REACH : POINTER_PUSH_REACH;
  vec2 pull = fromPointer * exp(-dot(fromPointer, fromPointer) / pointerReach) * u_pointerForce * pointerGain;
  vec2 displaced = position + (coarse + 0.3 * fine) * u_warp * 0.9 + wobble + sway + motionOffset - centerShift + pull;
  ${
    !motion || motion === "metaballs_merging"
      ? `if (u_motion == MOTION_METABALLS_MERGING) {
    float mt = cycle(0.78);
    vec2 mp0 = vec2(sin(mt) * 0.36, cos(mt * 2.0) * 0.18);
    vec2 mp1 = vec2(cos(mt + 1.4) * 0.42, sin(mt + 0.8) * 0.22);
    vec2 mp2 = vec2(sin(mt * 2.0 + 3.1) * 0.24, cos(mt + 2.4) * 0.28);
    vec2 mp3 = vec2(-cos(mt + 0.4) * 0.28, -sin(mt * 2.0) * 0.20);
    vec2 mp4 = vec2(sin(mt - 1.2) * 0.18, sin(mt + 2.2) * 0.25);
    vec2 md = centered + pull * 0.35;
    float f0 = 0.052 / (dot(md - mp0, md - mp0) + 0.016);
    float f1 = 0.046 / (dot(md - mp1, md - mp1) + 0.015);
    float f2 = 0.042 / (dot(md - mp2, md - mp2) + 0.014);
    float f3 = 0.036 / (dot(md - mp3, md - mp3) + 0.013);
    float f4 = 0.030 / (dot(md - mp4, md - mp4) + 0.012);
    float mSum = f0 + f1 + f2 + f3 + f4;
    float edgeSoft = mix(0.06, 0.32, u_softness);
    float blobMask = smoothstep(2.05 - edgeSoft, 2.05 + edgeSoft, mSum);
    vec2 gradF = -2.0 * (
      (md - mp0) * f0 * f0 / 0.052 +
      (md - mp1) * f1 * f1 / 0.046 +
      (md - mp2) * f2 * f2 / 0.042 +
      (md - mp3) * f3 * f3 / 0.036 +
      (md - mp4) * f4 * f4 / 0.030
    );
    vec3 N = normalize(vec3(gradF * 0.18, 1.0));
    float spec = pow(max(dot(N, normalize(vec3(-0.42, 0.56, 0.72))), 1e-5), 24.0);
    float rim = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 2.2);
    float shade = 0.62 + 0.38 * clamp(dot(N, normalize(vec3(-0.45, 0.55, 0.75))), 0.0, 1.0);
    float hueT = clamp((f0 * 0.05 + f1 * 0.32 + f2 * 0.58 + f3 * 0.8 + f4 * 0.96) / max(mSum, 1e-4), 0.0, 1.0);
    vec3 baseCol = u_shape == SHAPE_MESH && u_meshCount > 0 ? meshColor(displaced, aspect, breathe, meshOrbit, swirlAmt) : ramp(hueT);
    vec3 blobRgb = clamp(linearToSrgb(oklabToLinear(baseCol)) * shade + spec * 0.55 + rim * 0.22 * linearToSrgb(oklabToLinear(baseCol)), 0.0, 1.0);
    vec3 bgRgb = linearToSrgb(oklabToLinear(u_background));
    return mix(bgRgb, blobRgb, blobMask);
  }`
      : ""
  }
  ${
    !motion || motion === "scan_sweep"
      ? `if (u_motion == MOTION_SCAN_SWEEP) {
    float sy = sin(cycle(0.95)) * 0.52;
    float dScan = centered.y - sy;
    vec3 base = u_shape == SHAPE_MESH ? linearToSrgb(oklabToLinear(meshColor(displaced, aspect, breathe, meshOrbit, swirlAmt))) : vec3(-1.0);
    if (base.r >= 0.0) {
      float lineGlow = exp(-dScan * dScan * 620.0);
      float trail = exp(-abs(dScan) * 14.0) * smoothstep(0.0, 0.02, -dScan * sign(cos(cycle(0.95))));
      vec3 beam = mix(vec3(0.28, 0.92, 1.0), vec3(1.0), lineGlow);
      return clamp(base * (0.86 + 0.35 * trail) + beam * (lineGlow * 0.95 + trail * 0.38), 0.0, 1.0);
    }
  }`
      : ""
  }
  ${
    !motion || motion === "hyperspace_warp"
      ? `if (u_motion == MOTION_HYPERSPACE_WARP) {
    float hwt = cycle(1.45);
    float ha = anchorDist > 1e-4 ? atan(fromAnchor.y, fromAnchor.x) : 0.0;
    float streakField = pow(max(0.5 + 0.5 * sin(ha * 24.0 + sin(ha * 9.0) * 1.6), 1e-5), 6.0);
    float rush = fract(anchorDist * 2.2 - hwt * 0.55);
    float streak = streakField * smoothstep(0.0, 0.35, rush) * (1.0 - smoothstep(0.65, 1.0, rush)) * smoothstep(0.05, 0.48, anchorDist);
    vec3 base = u_shape == SHAPE_MESH ? linearToSrgb(oklabToLinear(meshColor(displaced, aspect, breathe, meshOrbit, swirlAmt))) : vec3(-1.0);
    if (base.r >= 0.0) {
      return clamp(base * (0.82 + 0.55 * streak) + vec3(0.75, 0.92, 1.0) * streak * 0.72, 0.0, 1.0);
    }
  }`
      : ""
  }
  ${
    !motion || motion === "data_stream"
      ? `if (u_motion == MOTION_DATA_STREAM) {
    float dst = cycle(1.55);
    float lane = floor(centered.y * 12.0 + 0.5);
    float fy = abs(fract(centered.y * 12.0 + 0.5) - 0.5);
    float dirS = mod(lane, 2.0) < 0.5 ? 1.0 : -1.0;
    float spd = 1.0 + 0.55 * abs(sin(lane * 3.1));
    float head = fract((centered.x * 0.55 - dst * 0.22 * dirS * spd) + sin(lane * 1.7));
    float beam = pow(max(1.0 - head, 1e-5), 6.0) * (1.0 - smoothstep(0.04, 0.14, fy));
    vec3 base = u_shape == SHAPE_MESH ? linearToSrgb(oklabToLinear(meshColor(displaced, aspect, breathe, meshOrbit, swirlAmt))) : vec3(-1.0);
    if (base.r >= 0.0) {
      return clamp(base + mix(base, vec3(0.45, 0.96, 1.0), 0.65) * beam * 0.95, 0.0, 1.0);
    }
  }`
      : ""
  }
  if (u_shape == SHAPE_MESH) {
    return linearToSrgb(oklabToLinear(meshColor(displaced, aspect, breathe, meshOrbit, swirlAmt)));
  }
  vec2 offset = displaced - u_center * aspect;
  float totalRot = u_rotation + extraRot;
  float turnX = cos(totalRot);
  float turnY = sin(totalRot);
  vec2 p = vec2(turnX * offset.x + turnY * offset.y, turnX * offset.y - turnY * offset.x);

  vec2 halfExtent = max(u_size * aspect * 0.5, vec2(1e-3)) * (1.0 + 0.1 * breathe);
  float falloff = max(0.002, (0.006 + 0.5 * u_softness * u_softness) * (1.0 + 0.3 * breathe));
  vec2 axis = vec2(cos(u_angle), sin(u_angle));
  float along = dot(p, axis);

  float radial;
  float slope;
  float depth = min(halfExtent.x, halfExtent.y);
  float axisExtent = max(abs(axis.x) * halfExtent.x + abs(axis.y) * halfExtent.y, 1e-4);

  switch (u_shape) {
    case SHAPE_BAND: {
      depth = halfExtent.y;
      radial = abs(along) / depth;
      slope = 1.0 / depth;
      axisExtent = depth;
    } break;
    case SHAPE_DIAMOND: {
      vec2 q = abs(p) / halfExtent;
      float pwr = mix(1.0, 2.0, u_roundness);
      radial = pow(max(pow(max(q.x, 1e-6), pwr) + pow(max(q.y, 1e-6), pwr), 1e-6), 1.0 / pwr);
      slope = max(1.0 / depth, 1e-4);
    } break;
    case SHAPE_STAR: {
      vec2 q = p / halfExtent;
      float r = length(q);
      float a = r > 1e-4 ? atan(q.y, q.x) - 1.5707963 : 0.0;
      float lobe = 0.5 + 0.5 * cos(a * 5.0);
      float inner = mix(0.42, 0.8, u_roundness);
      float targetR = mix(inner, 1.0, pow(clamp(lobe, 1e-5, 1.0), mix(1.8, 0.7, u_roundness)));
      radial = r / max(targetR, 0.15);
      slope = max(1.0 / depth, 1e-4);
    } break;
    case SHAPE_HEART: {
      vec2 hq = vec2(abs(p.x) / halfExtent.x, -p.y / halfExtent.y * 0.95 + 0.25);
      hq.x *= 1.12;
      float ha = dot(hq, hq) - 0.62;
      float hd = ha * ha * ha - hq.x * hq.x * hq.y * hq.y * hq.y;
      float hBias = mix(0.0, 0.18, u_roundness);
      radial = clamp(1.0 + sign(hd) * pow(max(abs(hd), 1e-6), 0.35) * 1.45 - hBias, 0.0, 4.0);
      slope = max(1.4 / depth, 1e-4);
    } break;
    case SHAPE_HEX: {
      vec2 q = abs(p) / halfExtent;
      float hexR = max(dot(q, vec2(0.8660254, 0.5)), q.y);
      radial = mix(hexR, length(q), u_roundness * 0.45);
      slope = max(1.0 / depth, 1e-4);
    } break;
    case SHAPE_CROSS: {
      vec2 q = abs(p) / halfExtent;
      float arm = mix(0.28, 0.52, u_roundness);
      float d = min(max(q.x - 1.0, q.y - arm), max(q.x - arm, q.y - 1.0));
      radial = 1.0 + d * 1.55;
      slope = max(1.4 / depth, 1e-4);
    } break;
    case SHAPE_ARCH: {
      vec2 q = vec2(abs(p.x) / halfExtent.x, p.y / halfExtent.y);
      float dome = length(vec2(q.x, min(q.y, 0.0))) - 0.78;
      float base = max(q.x - 0.78, abs(q.y - 0.48) - 0.52);
      radial = 1.0 + min(dome, base) * mix(1.5, 1.15, u_roundness);
      slope = max(1.3 / depth, 1e-4);
    } break;
    case SHAPE_WAVE: {
      float freq = mix(2.2, 5.2, u_roundness);
      float wy = p.y - sin(p.x / max(halfExtent.x, 1e-3) * freq) * halfExtent.y * 0.36;
      depth = max(halfExtent.y * 0.65, 1e-3);
      radial = abs(wy) / depth;
      slope = 1.0 / depth;
      axisExtent = depth;
    } break;
    case SHAPE_RAYS: {
      vec2 q = p / halfExtent;
      float r = length(q);
      float a = r > 1e-4 ? atan(q.y, q.x) : 0.0;
      float rayCount = floor(mix(6.0, 16.0, u_roundness) + 0.5);
      float beam = 0.5 + 0.5 * cos(a * rayCount);
      radial = r / max(0.32 + 0.72 * pow(clamp(beam, 1e-5, 1.0), 1.6), 0.15);
      slope = max(1.0 / depth, 1e-4);
    } break;
    case SHAPE_CRESCENT: {
      vec2 q = p / halfExtent;
      float outer = length(q) - 0.92;
      vec2 cutShift = vec2(mix(0.28, 0.62, u_roundness), -0.14);
      float inner = mix(0.76, 0.68, u_roundness) - length(q - cutShift);
      radial = 1.0 + max(outer, inner) * 1.6;
      slope = max(1.4 / depth, 1e-4);
    } break;
    case SHAPE_CLOVER: {
      vec2 q = p / halfExtent;
      float r = length(q);
      float a = r > 1e-4 ? atan(q.y, q.x) : 0.0;
      float petal = abs(cos(a * 2.0));
      float targetR = mix(0.38, 0.62, u_roundness) + mix(0.62, 0.4, u_roundness) * pow(clamp(petal, 1e-5, 1.0), 0.72);
      radial = r / max(targetR, 0.15);
      slope = max(1.0 / depth, 1e-4);
    } break;
    default: {
      float power = u_shape == SHAPE_BLOB ? 2.0 : mix(8.0, 2.0, u_roundness);
      vec2 scaled = abs(p) / halfExtent;
      radial = pow(max(pow(max(scaled.x, 1e-6), power) + pow(max(scaled.y, 1e-6), power), 1e-6), 1.0 / power);
      vec2 direction = scaled / max(radial, 1e-4);
      slope = max(length(pow(max(direction, vec2(1e-6)), vec2(power - 1.0)) / halfExtent), 1e-4);
      if (u_shape == SHAPE_BLOB) {
        radial += mix(0.45, 0.08, u_roundness) * evolvingNoise(vec3(p / depth * 0.9 + u_seed.yx, 9.0), 0.07);
      }
      if (u_shape == SHAPE_RING) {
        radial = abs(radial - RING_RADIUS) / RING_HALF_WIDTH;
        slope /= RING_HALF_WIDTH;
      }
    } break;
  }

  float edgeDistance = (radial - 1.0) / slope;
  float mask = 0.5 - 0.5 * tanh(1.6 * edgeDistance / falloff);

  float radialT = clamp(radial, 0.0, 1.0);
  radialT = radialT * radialT * (3.0 - 2.0 * radialT);
  float axisT = clamp(0.5 + 0.5 * along / axisExtent, 0.0, 1.0);
  float t = mix(radialT, axisT, u_rampDirection) + 0.15 * flow;

  vec3 lab = mix(u_background, ramp(t), mask);
  return linearToSrgb(oklabToLinear(lab));
}

`;
}

function effectMain(): string {
  return `void main() {
  vec2 fragCoord = gl_FragCoord.xy + u_tileOrigin;
  vec3 color = applyEffect(vec2(fragCoord.x, u_resolution.y - fragCoord.y));

  vec2 grainPosition = fragCoord - 0.5;
  float fineGrain = grainNoise(grainPosition, 0u) + grainNoise(grainPosition, 7u) - 1.0;
  float coarseGrain = grainNoise(grainPosition * 0.5 + 100.0, 13u) - 0.5;
  float luma = dot(color, LUMA);
  float strength = u_grain * 0.14 * mix(0.3, 1.0, smoothstep(0.0, 0.2, luma));
  color += (0.8 * fineGrain + 0.4 * coarseGrain) * strength;

  // TPDF anti-banding dither (±0.5/255) preserves pure black/white while eliminating 8-bit gradient banding
  float cSum = color.r + color.g + color.b;
  float isInterior = step(1e-5, cSum) * step(cSum, 2.99999);
  ivec2 px = ivec2(floor(fragCoord));
  float d1 = float(hash(uint(px.x) + hash(uint(px.y) + 0x9e3779b9u))) / 4294967295.0;
  float d2 = float(hash(uint(px.x) + hash(uint(px.y) + 0x85ebca6bu))) / 4294967295.0;
  color += (d1 - d2) * (1.0 / 255.0) * isInterior;

  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;
}

function glyphCodes(): number[] {
  return GLYPH_ROWS.map(glyphBits).sort((a, b) => litPixels(a) - litPixels(b));
}

const EFFECT_HELPERS = `vec2 hash2(ivec2 p, uint salt) {
  uint h1 = hash(uint(p.x) + hash(uint(p.y) + salt));
  uint h2 = hash(h1 ^ 0x9e3779b9u);
  return vec2(float(h1 & 65535u), float(h2 & 65535u)) / 65535.0;
}

float hash1(ivec2 p, uint salt) {
  return float(hash(uint(p.x) + hash(uint(p.y) + salt)) & 65535u) / 65535.0;
}

vec4 hexCoords(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  const vec2 hexN = vec2(0.5, 0.8660254);
  vec2 hC = floor(p / s) + 0.5;
  vec2 hC2 = floor((p - hexN) / s) + 0.5;
  vec2 gv1 = p - hC * s;
  vec2 gv2 = p - (hC2 + 0.5) * s;
  vec2 gv = dot(gv1, gv1) < dot(gv2, gv2) ? gv1 : gv2;
  vec2 center = p - gv;
  vec2 a = abs(gv);
  float hexDist = max(dot(a, hexN), a.x);
  return vec4(center, hexDist, 0.5 - hexDist);
}

vec4 voronoiCell(vec2 p) {
  ivec2 base = ivec2(floor(p));
  vec2 f = fract(p);
  float minDist = 10.0;
  float secondDist = 10.0;
  vec2 bestSite = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec2 jitter = 0.14 + 0.72 * hash2(base + o, 131u);
      vec2 site = vec2(o) + jitter;
      float d = length(site - f);
      if (d < minDist) {
        secondDist = minDist;
        minDist = d;
        bestSite = vec2(base) + site;
      } else if (d < secondDist) {
        secondDist = d;
      }
    }
  }
  return vec4(bestSite, minDist, secondDist - minDist);
}

vec3 palettePrimary(vec3 fallback) {
  float bestScore = -1.0;
  vec3 best = fallback;
  if (u_shape == SHAPE_MESH && u_meshCount > 0) {
    for (int i = 0; i < ${MAX_MESH_POINTS}; i++) {
      if (i >= u_meshCount) break;
      vec3 col = linearToSrgb(oklabToLinear(u_meshColors[i]));
      float mx = max(col.r, max(col.g, col.b));
      float mn = min(col.r, min(col.g, col.b));
      float sat = mx > 1e-4 ? (mx - mn) / mx : 0.0;
      float luma = dot(col, LUMA);
      float score = sat * 1.45 + smoothstep(0.08, 0.45, luma) * (1.0 - smoothstep(0.88, 1.0, luma)) * 0.55;
      if (score > bestScore) {
        bestScore = score;
        best = col;
      }
    }
  } else if (u_paletteCount > 0) {
    for (int i = 0; i < ${MAX_STOPS}; i++) {
      if (i >= u_paletteCount) break;
      vec3 col = linearToSrgb(oklabToLinear(u_palette[i]));
      float mx = max(col.r, max(col.g, col.b));
      float mn = min(col.r, min(col.g, col.b));
      float sat = mx > 1e-4 ? (mx - mn) / mx : 0.0;
      float luma = dot(col, LUMA);
      float score = sat * 1.45 + smoothstep(0.08, 0.45, luma) * (1.0 - smoothstep(0.88, 1.0, luma)) * 0.55;
      if (score > bestScore) {
        bestScore = score;
        best = col;
      }
    }
  }
  float pk = max(best.r, max(best.g, best.b));
  return pk > 0.08 ? clamp(best / pk, 0.0, 1.0) : fallback;
}

vec3 paletteSecondary(vec3 primary, vec3 fallback) {
  float bestScore = -1.0;
  vec3 best = fallback;
  if (u_shape == SHAPE_MESH && u_meshCount > 0) {
    for (int i = 0; i < ${MAX_MESH_POINTS}; i++) {
      if (i >= u_meshCount) break;
      vec3 col = linearToSrgb(oklabToLinear(u_meshColors[i]));
      float pk = max(col.r, max(col.g, col.b));
      vec3 normC = pk > 0.08 ? col / pk : col;
      float dist = length(normC - primary);
      float luma = dot(col, LUMA);
      float score = dist * 1.4 + smoothstep(0.12, 0.5, luma) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        best = normC;
      }
    }
  } else if (u_paletteCount > 0) {
    for (int i = 0; i < ${MAX_STOPS}; i++) {
      if (i >= u_paletteCount) break;
      vec3 col = linearToSrgb(oklabToLinear(u_palette[i]));
      float pk = max(col.r, max(col.g, col.b));
      vec3 normC = pk > 0.08 ? col / pk : col;
      float dist = length(normC - primary);
      float luma = dot(col, LUMA);
      float score = dist * 1.4 + smoothstep(0.12, 0.5, luma) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        best = normC;
      }
    }
  }
  return clamp(best, 0.0, 1.0);
}

vec3 dominantAccent(vec3 fallback) {
  return palettePrimary(fallback);
}

vec3 finishEffect(vec3 c0, vec3 fx, float amt) {
  if (u_effectColorMode < 2) return clamp(fx, 0.0, 1.0);
  return clamp(mix(c0, fx, 0.35 + 0.65 * amt), 0.0, 1.0);
}

`;

const EFFECT_PHASE_A: Partial<Record<Effect, string>> = {
  dither: `cell = max(1.0, round(u_effectSize * scale));
    id = floor(pixel / cell);
    sp0 = (id + 0.5) * cell;`,
  ascii: `cell = max(7.0, u_effectSize * scale);
    id = floor(pixel / cell);
    sp0 = (id + 0.5) * cell;`,
  halftone: `cell = max(3.0, u_effectSize * scale);
    grid = HALFTONE_ROTATION * pixel / cell;
    id = floor(grid) + 0.5;
    sp0 = transpose(HALFTONE_ROTATION) * id * cell;`,
  pixelate: `cell = max(1.0, round(u_effectSize * scale));
    sp0 = (floor(pixel / cell) + 0.5) * cell;`,
  glass: `rib = max(2.0, u_effectSize * scale);
    across = fract(pixel.x / rib) - 0.5;
    sp0 = pixel + vec2(across * rib * u_effectAmount * 8.0, 0.0);`,
  reeded: `float widthPx = max(4.0, u_effectSize * scale * 1.4);
    float phase = fract(pixel.x / widthPx);
    float disp = sin(phase * TAU) * widthPx * u_effectAmount * 0.85;
    float spread = u_effectAmount * widthPx * 0.14;
    fxA = cos(phase * TAU);
    fxB = phase;
    sp0 = pixel + vec2(disp + spread, 0.0);
    sp1 = pixel + vec2(disp, 0.0);
    sp2 = pixel + vec2(disp - spread, 0.0);
    tapCount = 3;`,
  prism: `vec2 rel = pixel - mid;
    float distNorm = length(rel) / max(length(mid), 1.0);
    vec2 dir = length(rel) > 1e-4 ? normalize(rel) : vec2(1.0, 0.0);
    float shift = (u_effectSize * scale * 0.75) * (0.25 + distNorm * 1.15) * u_effectAmount;
    vec2 tang = vec2(-dir.y, dir.x) * shift * 0.2;
    fxA = distNorm;
    sp0 = pixel + dir * shift + tang;
    sp1 = pixel;
    sp2 = pixel - dir * shift - tang;
    tapCount = 3;`,
  ripple: `vec2 rel = pixel - mid;
    float dist = length(rel);
    vec2 dir = dist > 1e-4 ? rel / dist : vec2(0.0);
    float wavelength = max(10.0, u_effectSize * scale * 2.2);
    float phase = dist / wavelength * TAU - (u_motion == 0 ? 0.0 : cycle(1.1));
    float amp = wavelength * 0.38 * u_effectAmount;
    fxA = cos(phase);
    sp0 = pixel + dir * sin(phase) * amp;`,
  frosted: `float rad = max(1.0, u_effectSize * scale * 1.1) * (0.35 + u_effectAmount * 0.95);
    ivec2 pxId = ivec2(floor(pixel));
    float baseA = hash1(pxId, 91u) * 0.6;
    vec2 jitter = (hash2(pxId, 57u) - 0.5) * rad * 0.65;
    sp0 = pixel + jitter;
    float a1 = 2.3999632 + baseA;
    float a2 = 4.7999264 + baseA;
    float a3 = 7.1998896 + baseA;
    float a4 = 9.5998528 + baseA;
    sp1 = pixel + vec2(cos(a1), sin(a1)) * (rad * 0.67);
    sp2 = pixel + vec2(cos(a2), sin(a2)) * (rad * 0.89);
    sp3 = pixel + vec2(cos(a3), sin(a3)) * (rad * 1.11);
    sp4 = pixel + vec2(cos(a4), sin(a4)) * (rad * 1.33);
    tapCount = 5;`,
  hex: `float hexSize = max(6.0, u_effectSize * scale * 1.8);
    fxV = hexCoords(pixel / hexSize);
    fxA = hexSize;
    sp0 = fxV.xy * hexSize;`,
  stipple: `float spacing = max(3.0, u_effectSize * scale * 0.9);
    ivec2 cellId = ivec2(floor(pixel / spacing));
    vec2 jit = 0.22 + 0.56 * hash2(cellId, 211u);
    fxP = fract(pixel / spacing) - jit;
    fxA = spacing;
    sp0 = (vec2(cellId) + jit) * spacing;`,
  risograph: `float offsetPx = u_effectSize * scale * 0.55 * (0.25 + u_effectAmount * 0.95);
    sp0 = pixel + vec2(offsetPx, -offsetPx * 0.55);
    sp1 = pixel;
    sp2 = pixel + vec2(-offsetPx * 0.85, offsetPx * 0.65);
    tapCount = 3;`,
  contour: `float eps = max(1.0, scale * 1.5);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  bloom: `float rad = max(4.0, u_effectSize * scale * 2.2);
    sp0 = pixel;
    sp1 = pixel + vec2(rad, 0.0);
    sp2 = pixel - vec2(rad, 0.0);
    sp3 = pixel + vec2(0.0, rad);
    sp4 = pixel - vec2(0.0, rad);
    tapCount = 5;`,
  voronoi: `float vSize = max(10.0, u_effectSize * scale * 2.1);
    fxV = voronoiCell(pixel / vSize);
    fxA = vSize;
    sp0 = fxV.xy * vSize;`,
  stripes: `float slatW = max(5.0, u_effectSize * scale * 1.4);
    float diag = pixel.x * 0.8660254 + pixel.y * 0.5;
    float phase = fract(diag / slatW) - 0.5;
    float shift = phase * slatW * u_effectAmount * 1.65;
    fxA = phase;
    sp0 = pixel + vec2(shift * 0.8660254, shift * 0.5);`,
  matrix: `float pitch = max(4.0, u_effectSize * scale * 0.95);
    fxA = pitch;
    fxP = fract(pixel / pitch) - 0.5;
    sp0 = (floor(pixel / pitch) + 0.5) * pitch;`,
  diamonds: `float dSize = max(8.0, u_effectSize * scale * 1.65);
    vec2 rp = HALFTONE_ROTATION * pixel / dSize;
    vec2 cid = floor(rp) + 0.5;
    fxA = dSize;
    fxP = fract(rp) - 0.5;
    sp0 = transpose(HALFTONE_ROTATION) * cid * dSize;`,
  kaleido: `vec2 rel = pixel - mid;
    float r = length(rel);
    float sectors = max(3.0, round(mix(3.0, 16.0, (u_effectSize - 2.0) / 62.0)));
    float sectorAngle = TAU / sectors;
    float a = r > 1e-4 ? atan(rel.y, rel.x) : 0.0;
    float folded = mod(a, sectorAngle);
    if (folded > sectorAngle * 0.5) folded = sectorAngle - folded;
    sp0 = mid + vec2(cos(folded), sin(folded)) * r;
    sp1 = pixel;
    tapCount = 2;`,
  glitch: `float sliceH = max(3.0, u_effectSize * scale * 1.1);
    int rowId = int(floor(pixel.y / sliceH));
    float rnd = hash1(ivec2(rowId, 7), 307u);
    float activeSlice = step(1.0 - (0.18 + 0.65 * u_effectAmount), rnd);
    float shift = (rnd * 2.0 - 1.0) * sliceH * 3.2 * u_effectAmount * activeSlice;
    float rgbSplit = sliceH * 0.35 * u_effectAmount * (0.35 + activeSlice);
    sp0 = pixel + vec2(shift + rgbSplit, 0.0);
    sp1 = pixel + vec2(shift, 0.0);
    sp2 = pixel + vec2(shift - rgbSplit, 0.0);
    tapCount = 3;`,
  wave: `float freq = max(8.0, u_effectSize * scale * 2.4);
    float phase = (pixel.x + pixel.y * 0.32) / freq * TAU;
    float disp = sin(phase) * freq * 0.45 * u_effectAmount;
    fxA = cos(phase);
    sp0 = pixel + vec2(disp, disp * 0.45);`,
  emboss: `float eps = max(1.0, u_effectSize * scale * 0.18);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  chrome: `float eps = max(1.5, u_effectSize * scale * 0.28);
    fxA = eps;
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  iridescent: `float eps = max(1.5, u_effectSize * scale * 0.22);
    float phaseT = u_motion == 0 ? 0.0 : cycle(0.65);
    fxA = phaseT;
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  caustics: `float tilePx = max(24.0, u_effectSize * scale * 3.4);
    float tC = u_motion == 0 ? 0.0 : cycle(0.9);
    vec2 uvC = pixel / tilePx;
    vec2 p1 = uvC * 1.1 + vec2(sin(uvC.y * 2.1 + tC) * 0.42, cos(uvC.x * 1.9 - tC) * 0.42);
    vec2 p2 = uvC * 1.65 + vec2(cos(p1.y * 1.8 - tC) * 0.38, sin(p1.x * 1.7 + tC) * 0.38);
    float web1 = 1.0 - abs(sin(p1.x * 2.8 + sin(p1.y * 2.2 - tC)));
    float web2 = 1.0 - abs(cos(p2.y * 2.9 + sin(p2.x * 2.4 + tC)));
    fxA = pow(clamp(web1 * web2, 1e-5, 1.0), 2.4);
    fxB = pow(clamp(web1 * 0.55 + web2 * 0.45, 1e-5, 1.0), 4.0);
    sp0 = pixel + vec2(sin(p1.y * 3.0 + tC), cos(p2.x * 3.0 - tC)) * tilePx * 0.14 * u_effectAmount;`,
  anamorphic: `float spread = max(12.0, u_effectSize * scale * 3.8);
    float tilt = spread * 0.025;
    sp0 = pixel;
    sp1 = pixel + vec2(spread, tilt);
    sp2 = pixel - vec2(spread, tilt);
    sp3 = pixel + vec2(spread * 2.2, tilt * 2.0);
    sp4 = pixel - vec2(spread * 2.2, tilt * 2.0);
    tapCount = 5;`,
  film_grain: `float eps = max(2.0, u_effectSize * scale * 0.25);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel - vec2(eps, 0.0);
    tapCount = 3;`,
  thermal: `float eps = max(1.5, scale * 1.6);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  crt: `vec2 safeMid = max(mid, vec2(1.0));
    vec2 uv = (pixel - safeMid) / safeMid;
    float r2 = dot(uv, uv);
    float k = 0.08 + 0.34 * u_effectAmount;
    vec2 curved = uv * (1.0 + k * r2);
    fxP = curved;
    fxA = max(abs(curved.x), abs(curved.y));
    vec2 basePx = mid + curved * safeMid;
    float shift = (1.0 + r2 * 2.0) * max(0.75, scale * 1.4) * (0.35 + 0.65 * u_effectAmount);
    sp0 = basePx + vec2(shift, 0.0);
    sp1 = basePx;
    sp2 = basePx - vec2(shift, 0.0);
    tapCount = 3;`,
  watercolor: `float rad = max(3.0, u_effectSize * scale * 0.9) * (0.4 + 0.85 * u_effectAmount);
    vec2 wUv = pixel / max(10.0, u_effectSize * scale * 1.4);
    float jx = (grainNoise(wUv, 71u) - 0.5) * rad * 1.5;
    float jy = (grainNoise(wUv + 17.3, 83u) - 0.5) * rad * 1.5;
    vec2 centerP = pixel + vec2(jx, jy);
    fxA = grainNoise(pixel / max(1.2, scale * 2.1), 107u);
    fxB = grainNoise(pixel / max(6.0, scale * 9.5) + 41.7, 139u);
    sp0 = centerP;
    sp1 = centerP + vec2(rad, 0.25 * rad);
    sp2 = centerP - vec2(rad, 0.25 * rad);
    sp3 = centerP + vec2(-0.25 * rad, rad);
    sp4 = centerP + vec2(0.25 * rad, -rad);
    tapCount = 5;`,
  glass_block: `float blockSize = max(16.0, u_effectSize * scale * 2.6);
    vec2 blockId = floor(pixel / blockSize);
    vec2 local = fract(pixel / blockSize) - 0.5;
    float edgeDist = 0.5 - max(abs(local.x), abs(local.y));
    float ringR = length(local);
    float ringWave = sin(ringR * 28.0);
    float bevelPull = smoothstep(0.18, 0.0, edgeDist) * 0.35;
    vec2 refractDir = ringR > 1e-4 ? local / ringR : vec2(0.0);
    vec2 refr = (refractDir * ringWave * 0.08 + local * bevelPull) * blockSize * u_effectAmount * 1.25;
    vec2 centerBlock = (blockId + 0.5) * blockSize + local * blockSize * mix(1.0, 0.88, u_effectAmount * 0.65);
    float disp = blockSize * 0.035 * u_effectAmount;
    fxP = local;
    fxA = edgeDist;
    fxB = cos(ringR * 28.0);
    fxC = blockSize;
    sp0 = centerBlock + refr + refractDir * disp;
    sp1 = centerBlock + refr;
    sp2 = centerBlock + refr - refractDir * disp;
    tapCount = 3;`,
  satin: `float eps = max(1.5, u_effectSize * scale * 0.24);
    fxA = u_motion == 0 ? 0.0 : cycle(0.5);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  // ==================== Glass Collection (10) ====================
  frosted_prism: `float sz = max(14.0, u_effectSize * scale * 2.2);
    vec2 cellP = fract(pixel / sz) - 0.5;
    float edge = 0.5 - max(abs(cellP.x), abs(cellP.y));
    float bevel = smoothstep(0.18, 0.0, edge);
    vec2 refr = cellP * bevel * sz * 0.55 * u_effectAmount;
    vec2 jit = (hash2(ivec2(floor(pixel)), 511u) - 0.5) * sz * 0.14 * u_effectAmount;
    float disp = sz * 0.06 * u_effectAmount * (0.3 + bevel);
    fxA = edge;
    fxB = bevel;
    fxP = cellP;
    sp0 = pixel + refr + jit + vec2(disp, 0.0);
    sp1 = pixel + refr + jit;
    sp2 = pixel + refr + jit - vec2(disp, 0.0);
    tapCount = 3;`,
  liquid_glass: `float wave = max(24.0, u_effectSize * scale * 3.8);
    float tL = u_motion == 0 ? 0.0 : cycle(0.75);
    vec2 uv = pixel / wave;
    vec2 n = vec2(cos(uv.x * 2.3 + sin(uv.y * 1.9 + tL)), sin(uv.y * 2.2 + cos(uv.x * 1.7 - tL)));
    vec2 refr = n * wave * 0.14 * u_effectAmount;
    float disp = wave * 0.032 * u_effectAmount;
    fxP = n;
    fxA = length(n);
    sp0 = pixel + refr + n * disp;
    sp1 = pixel + refr;
    sp2 = pixel + refr - n * disp;
    tapCount = 3;`,
  bevel_mosaic: `float tile = max(18.0, u_effectSize * scale * 2.6);
    vec2 tid = floor(pixel / tile);
    vec2 local = fract(pixel / tile) - 0.5;
    float edge = 0.5 - max(abs(local.x), abs(local.y));
    float bevel = smoothstep(0.22, 0.0, edge);
    vec2 dir = vec2(sign(local.x), sign(local.y)) * step(abs(local.y), abs(local.x));
    vec2 dirY = vec2(0.0, sign(local.y)) * (1.0 - step(abs(local.y), abs(local.x)));
    vec2 bDir = vec2(dir.x, dirY.y);
    vec2 base = (tid + 0.5) * tile + local * tile * mix(1.0, 0.82, u_effectAmount * 0.6) + bDir * bevel * tile * 0.24 * u_effectAmount;
    float disp = tile * 0.045 * u_effectAmount * (0.25 + bevel);
    fxA = edge;
    fxB = bevel;
    fxC = tile;
    fxP = bDir;
    sp0 = base + bDir * disp;
    sp1 = base;
    sp2 = base - bDir * disp;
    tapCount = 3;`,
  cathedral_glass: `float sz = max(20.0, u_effectSize * scale * 2.8);
    vec2 uv = pixel / sz;
    float rip = sin(uv.x * 5.2 + grainNoise(uv * 1.4, 73u) * 3.8) * 0.5 + cos(uv.y * 4.8 + grainNoise(uv * 1.6 + 9.2, 89u) * 3.4) * 0.5;
    vec2 w = vec2(grainNoise(uv * 1.2, 101u) - 0.5, grainNoise(uv * 1.2 + 5.7, 109u) - 0.5);
    fxA = rip;
    fxB = abs(fract(uv.x + w.x * 0.35) - 0.5);
    fxC = abs(fract(uv.y + w.y * 0.35) - 0.5);
    sp0 = pixel + (w * 0.6 + vec2(rip * 0.16, -rip * 0.14)) * sz * 0.45 * u_effectAmount;`,
  dichroic_pane: `float sz = max(22.0, u_effectSize * scale * 3.0);
    float tD = u_motion == 0 ? 0.0 : cycle(0.55);
    vec2 pane = floor(pixel / sz);
    vec2 local = fract(pixel / sz) - 0.5;
    float tilt = (hash1(ivec2(pane), 149u) - 0.5) * 1.4;
    float edge = 0.5 - max(abs(local.x), abs(local.y));
    float disp = sz * 0.045 * u_effectAmount;
    vec2 shift = (local * 0.18 + vec2(tilt * 0.08, -tilt * 0.06)) * sz * u_effectAmount;
    fxA = edge;
    fxB = tilt + tD * 0.35;
    fxC = sz;
    fxP = local;
    sp0 = pixel + shift + vec2(disp, disp * 0.4);
    sp1 = pixel + shift;
    sp2 = pixel + shift - vec2(disp, disp * 0.4);
    tapCount = 3;`,
  lens_array: `float d = max(12.0, u_effectSize * scale * 1.9);
    vec2 id = floor(pixel / d);
    vec2 f = fract(pixel / d) - 0.5;
    float r = length(f);
    float inside = clamp(1.0 - r * 2.0, 0.0, 1.0);
    vec2 lensWarp = f * (1.0 - inside * inside * (0.65 + 0.85 * u_effectAmount));
    vec2 center = (id + 0.5) * d + lensWarp * d;
    vec2 dir = r > 1e-4 ? f / r : vec2(0.0);
    float disp = d * 0.055 * u_effectAmount * (1.0 - inside);
    fxP = f;
    fxA = r;
    fxB = d;
    sp0 = center + dir * disp;
    sp1 = center;
    sp2 = center - dir * disp;
    tapCount = 3;`,
  smoked_glass: `float eps = max(2.0, u_effectSize * scale * 0.32);
    vec2 pane = floor(pixel / max(48.0, u_effectSize * scale * 5.2));
    vec2 lp = fract(pixel / max(48.0, u_effectSize * scale * 5.2)) - 0.5;
    fxA = 0.5 - max(abs(lp.x), abs(lp.y));
    fxB = hash1(ivec2(pane), 197u);
    fxP = lp;
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  ribbed_cylinder: `float pitch = max(10.0, u_effectSize * scale * 1.5);
    float diag = pixel.x * 0.894427 + pixel.y * 0.447214;
    float u = fract(diag / pitch) - 0.5;
    float curve = u * 2.0;
    float cylZ = sqrt(max(1.0 - curve * curve, 0.02));
    float dispPx = (u / max(cylZ, 0.2)) * pitch * 0.38 * u_effectAmount;
    vec2 dir = vec2(0.894427, 0.447214);
    float spread = pitch * 0.075 * u_effectAmount;
    fxA = curve;
    fxB = cylZ;
    sp0 = pixel + dir * (dispPx + spread);
    sp1 = pixel + dir * dispPx;
    sp2 = pixel + dir * (dispPx - spread);
    tapCount = 3;`,
  rain_glass: `float gridSz = max(26.0, u_effectSize * scale * 3.4);
    float tR = u_motion == 0 ? 0.0 : cycle(0.8);
    vec2 uv = pixel / gridSz;
    uv.y += tR * 0.55;
    ivec2 cellId = ivec2(floor(uv));
    vec2 local = fract(uv) - 0.5;
    vec2 rnd = hash2(cellId, 263u);
    vec2 dropC = (rnd - 0.5) * 0.58;
    dropC.y += sin(tR + rnd.x * TAU) * 0.14;
    vec2 d = local - dropC;
    d.y *= 0.72;
    float r = length(d);
    float rad = 0.12 + 0.18 * rnd.y;
    float drop = smoothstep(rad, 0.0, r);
    vec2 offset = -d * drop * gridSz * 0.95 * u_effectAmount;
    float disp = gridSz * 0.03 * drop * u_effectAmount;
    vec2 trail = vec2(0.0, (local.y - dropC.y) * smoothstep(0.08, 0.0, abs(local.x - dropC.x)) * step(dropC.y, local.y) * 0.2);
    fxA = drop;
    fxB = length(trail);
    fxP = d / max(rad, 0.01);
    sp0 = pixel + offset + vec2(disp, 0.0);
    sp1 = pixel + offset;
    sp2 = pixel + offset - vec2(disp, 0.0);
    tapCount = 3;`,
  crystal_facet: `float sz = max(20.0, u_effectSize * scale * 2.8);
    vec2 scaled = pixel / sz;
    vec4 v = voronoiCell(scaled);
    vec2 toSite = scaled - v.xy;
    vec2 facetShift = toSite * sz * 0.28 * u_effectAmount;
    float disp = sz * 0.065 * u_effectAmount;
    fxV = v;
    fxA = sz;
    fxP = toSite;
    sp0 = pixel + facetShift + vec2(disp, -disp * 0.5);
    sp1 = pixel + facetShift;
    sp2 = pixel + facetShift - vec2(disp, -disp * 0.5);
    tapCount = 3;`,
  // ==================== Glow Collection (10) ====================
  neon_edge: `float eps = max(1.5, u_effectSize * scale * 0.22);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  aurora_halo: `float band = max(24.0, u_effectSize * scale * 3.6);
    float tA = u_motion == 0 ? 0.0 : cycle(0.65);
    fxA = tA;
    fxB = band;
    sp0 = pixel;
    sp1 = pixel + vec2(0.0, band * 0.65);
    sp2 = pixel - vec2(0.0, band * 0.65);
    tapCount = 3;`,
  soft_aura: `float r = max(10.0, u_effectSize * scale * 2.6);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r);
    sp4 = pixel - vec2(0.0, r);
    tapCount = 5;`,
  rim_light: `float eps = max(2.0, u_effectSize * scale * 0.3);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, -eps * 0.6);
    sp2 = pixel + vec2(-eps * 0.6, eps);
    tapCount = 3;`,
  core_ember: `float r = max(6.0, u_effectSize * scale * 1.4);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel + vec2(0.0, r);
    tapCount = 3;`,
  cyber_cyan: `float r = max(8.0, u_effectSize * scale * 2.1);
    fxA = u_motion == 0 ? 0.0 : cycle(1.25);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r);
    sp4 = pixel - vec2(0.0, r);
    tapCount = 5;`,
  prism_glow: `float r = max(10.0, u_effectSize * scale * 2.4);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r * 0.9);
    sp4 = pixel - vec2(0.0, r * 0.9);
    tapCount = 5;`,
  silk_glow: `float eps = max(2.0, u_effectSize * scale * 0.28);
    fxA = u_motion == 0 ? 0.0 : cycle(0.55);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  laser_glow: `float r = max(12.0, u_effectSize * scale * 3.4);
    vec2 d = vec2(0.8660254, 0.5) * r;
    sp0 = pixel;
    sp1 = pixel + d;
    sp2 = pixel - d;
    sp3 = pixel + d * 2.1;
    sp4 = pixel - d * 2.1;
    tapCount = 5;`,
  velvet_glow: `float eps = max(3.0, u_effectSize * scale * 0.45);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  // ==================== Bloom & Glow (10) ====================
  pro_bloom: `float r = max(10.0, u_effectSize * scale * 2.8);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r);
    sp4 = pixel - vec2(0.0, r);
    tapCount = 5;`,
  halation_bloom: `float r = max(8.0, u_effectSize * scale * 2.2);
    sp0 = pixel;
    sp1 = pixel + vec2(r, r * 0.3);
    sp2 = pixel - vec2(r, r * 0.3);
    sp3 = pixel + vec2(-r * 0.3, r);
    sp4 = pixel - vec2(-r * 0.3, r);
    tapCount = 5;`,
  starburst_bloom: `float r = max(12.0, u_effectSize * scale * 3.2);
    sp0 = pixel;
    sp1 = pixel + vec2(r, r);
    sp2 = pixel - vec2(r, r);
    sp3 = pixel + vec2(r, -r);
    sp4 = pixel - vec2(r, -r);
    tapCount = 5;`,
  dream_haze: `float r = max(12.0, u_effectSize * scale * 3.4);
    sp0 = pixel;
    sp1 = pixel + vec2(r * 0.8, 0.0);
    sp2 = pixel - vec2(r * 0.8, 0.0);
    sp3 = pixel + vec2(0.0, r * 1.1);
    sp4 = pixel - vec2(0.0, r * 1.1);
    tapCount = 5;`,
  dual_tone_bloom: `float r = max(10.0, u_effectSize * scale * 2.7);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r * 1.2);
    sp4 = pixel - vec2(0.0, r * 1.2);
    tapCount = 5;`,
  prism_bloom: `float r = max(10.0, u_effectSize * scale * 2.6);
    sp0 = pixel;
    sp1 = pixel + vec2(r * 1.15, 0.0);
    sp2 = pixel - vec2(r * 1.15, 0.0);
    sp3 = pixel + vec2(0.0, r * 0.95);
    sp4 = pixel - vec2(0.0, r * 0.95);
    tapCount = 5;`,
  corona_bloom: `float r = max(12.0, u_effectSize * scale * 3.0);
    sp0 = pixel;
    sp1 = pixel + vec2(r * 0.707, r * 0.707);
    sp2 = pixel + vec2(-r * 0.707, r * 0.707);
    sp3 = pixel + vec2(r * 0.707, -r * 0.707);
    sp4 = pixel + vec2(-r * 0.707, -r * 0.707);
    tapCount = 5;`,
  soft_focus_bloom: `float r = max(8.0, u_effectSize * scale * 2.3);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r);
    sp4 = pixel - vec2(0.0, r);
    tapCount = 5;`,
  golden_bloom: `float r = max(10.0, u_effectSize * scale * 2.9);
    sp0 = pixel;
    sp1 = pixel + vec2(r * 0.9, -r * 0.5);
    sp2 = pixel - vec2(r * 0.9, -r * 0.5);
    sp3 = pixel + vec2(0.0, -r * 1.1);
    sp4 = pixel + vec2(0.0, r * 0.8);
    tapCount = 5;`,
  neon_bloom: `float r = max(9.0, u_effectSize * scale * 2.5);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r);
    sp4 = pixel - vec2(0.0, r);
    tapCount = 5;`,
  // ==================== Liquid Distortion (10) ====================
  silk_melt: `float w = max(18.0, u_effectSize * scale * 2.8);
    float tM = u_motion == 0 ? 0.0 : cycle(0.7);
    float col = sin(pixel.x / w * TAU + sin(pixel.y / (w * 1.8) - tM));
    float drip = pow(clamp(col * 0.5 + 0.5, 1e-5, 1.0), 2.4);
    fxA = drip;
    sp0 = pixel + vec2(col * w * 0.14 * u_effectAmount, drip * w * 1.15 * u_effectAmount);`,
  mercury_wave: `float w = max(20.0, u_effectSize * scale * 3.0);
    float tM = u_motion == 0 ? 0.0 : cycle(0.95);
    vec2 uv = pixel / w;
    float wave = sin(uv.x * 2.8 + tM) * cos(uv.y * 2.4 - tM) + 0.45 * sin((uv.x + uv.y) * 4.2 + tM * 2.0);
    vec2 disp = vec2(cos(uv.y * 3.1 + tM), sin(uv.x * 3.1 - tM)) * w * 0.28 * u_effectAmount;
    float eps = max(2.0, w * 0.1);
    fxA = wave;
    sp0 = pixel + disp;
    sp1 = pixel + disp + vec2(eps, 0.0);
    sp2 = pixel + disp + vec2(0.0, eps);
    tapCount = 3;`,
  swirl_fluid: `float sz = max(28.0, u_effectSize * scale * 4.2);
    float tS = u_motion == 0 ? 0.0 : cycle(0.7);
    vec2 rel = (pixel - mid) / sz;
    float r = length(rel);
    float swirl = sin(r * 2.4 - tS) * exp(-r * 0.18) * 1.8 * u_effectAmount;
    float cs = cos(swirl);
    float sn = sin(swirl);
    vec2 rot = vec2(cs * rel.x - sn * rel.y, sn * rel.x + cs * rel.y) * sz;
    fxA = abs(sin(r * 2.4 - tS));
    sp0 = mid + rot;`,
  honey_drip: `float w = max(22.0, u_effectSize * scale * 3.2);
    float tH = u_motion == 0 ? 0.0 : cycle(0.55);
    vec2 uv = pixel / w;
    float lobe = sin(uv.x * 2.2 + sin(uv.y * 1.6 + tH) * 1.1);
    float sag = smoothstep(-0.3, 1.0, lobe) * 0.95;
    vec2 disp = vec2(lobe * 0.22, sag) * w * 0.52 * u_effectAmount;
    float eps = max(2.0, w * 0.09);
    fxA = sag;
    sp0 = pixel + disp;
    sp1 = pixel + disp + vec2(eps, 0.0);
    sp2 = pixel + disp + vec2(0.0, eps);
    tapCount = 3;`,
  plasma_warp: `float w = max(22.0, u_effectSize * scale * 3.4);
    float tP = u_motion == 0 ? 0.0 : cycle(0.85);
    vec2 q = pixel / w;
    q += 0.65 * vec2(sin(q.y * 2.1 + tP), cos(q.x * 2.1 - tP));
    q += 0.35 * vec2(cos(q.y * 3.8 - tP * 2.0), sin(q.x * 3.8 + tP));
    fxA = sin(q.x * 2.0 + q.y * 2.0) * 0.5 + 0.5;
    sp0 = pixel + (q - pixel / w) * w * 0.55 * u_effectAmount;`,
  water_surface: `float w = max(22.0, u_effectSize * scale * 3.0);
    float tW = u_motion == 0 ? 0.0 : cycle(1.0);
    vec2 uv = pixel / w;
    float h1 = sin(uv.x * 3.2 + uv.y * 1.4 - tW);
    float h2 = cos(uv.x * 1.8 - uv.y * 3.4 + tW);
    vec2 grad = vec2(h1 * 0.65 + h2 * 0.35, h2 * 0.65 - h1 * 0.35);
    vec2 disp = grad * w * 0.24 * u_effectAmount;
    float eps = max(2.0, w * 0.08);
    fxA = (h1 + h2) * 0.5;
    sp0 = pixel + disp;
    sp1 = pixel + disp + vec2(eps, 0.0);
    sp2 = pixel + disp + vec2(0.0, eps);
    tapCount = 3;`,
  heat_mirage: `float w = max(14.0, u_effectSize * scale * 2.2);
    float tH = u_motion == 0 ? 0.0 : cycle(1.6);
    float yNorm = pixel.y / max(u_resolution.y, 1.0);
    float strength = smoothstep(0.0, 0.85, yNorm) * u_effectAmount;
    float waveX = sin(pixel.y / w * TAU + tH * 2.0 + sin(pixel.x / (w * 2.4))) * w * 0.34 * strength;
    float waveY = cos(pixel.x / (w * 1.7) - tH) * w * 0.14 * strength;
    fxA = strength;
    sp0 = pixel + vec2(waveX, waveY);`,
  bubble_warp: `float cellSz = max(28.0, u_effectSize * scale * 3.8);
    float tB = u_motion == 0 ? 0.0 : cycle(0.6);
    vec2 uv = pixel / cellSz;
    uv.y -= tB * 0.35;
    vec4 v = voronoiCell(uv);
    vec2 d = uv - v.xy;
    float r = length(d);
    float bub = smoothstep(0.46, 0.05, r);
    vec2 shift = -d * bub * cellSz * 0.55 * u_effectAmount;
    float disp = cellSz * 0.045 * bub * u_effectAmount;
    fxA = r;
    fxB = bub;
    fxP = d;
    sp0 = pixel + shift + vec2(disp, 0.0);
    sp1 = pixel + shift;
    sp2 = pixel + shift - vec2(disp, 0.0);
    tapCount = 3;`,
  ink_swirl: `float w = max(26.0, u_effectSize * scale * 4.0);
    float tI = u_motion == 0 ? 0.0 : cycle(0.5);
    vec2 p = pixel / w;
    float a = sin(p.y * 1.9 + tI) * 1.3;
    float b = cos(p.x * 1.7 - tI + a) * 1.1;
    vec2 fold = vec2(sin(b * 2.0), cos(a * 2.0));
    fxA = abs(sin(a - b));
    sp0 = pixel + fold * w * 0.42 * u_effectAmount;`,
  shock_wave: `vec2 rel = pixel - mid;
    float dist = length(rel);
    vec2 dir = dist > 1e-4 ? rel / dist : vec2(1.0, 0.0);
    float w = max(24.0, u_effectSize * scale * 3.2);
    float tS = u_motion == 0 ? 0.0 : cycle(1.4);
    float ring = sin(dist / w * TAU - tS * 2.0);
    float env = exp(-dist / max(min(mid.x, mid.y) * 1.8, 1.0));
    float disp = ring * w * 0.42 * u_effectAmount * (0.35 + 0.65 * env);
    float spread = w * 0.055 * u_effectAmount * abs(ring);
    fxA = ring;
    fxB = env;
    sp0 = pixel + dir * (disp + spread);
    sp1 = pixel + dir * disp;
    sp2 = pixel + dir * (disp - spread);
    tapCount = 3;`,
  // ==================== Reflection & Refraction (10) ====================
  mirror_pool: `float horizon = u_resolution.y * 0.52;
    float w = max(14.0, u_effectSize * scale * 1.8);
    float tP = u_motion == 0 ? 0.0 : cycle(0.95);
    float isWater = step(horizon, pixel.y);
    float depth = max(0.0, (pixel.y - horizon) / max(u_resolution.y - horizon, 1.0));
    float wave = sin(pixel.y / (w * 0.45) * TAU + tP * 2.0) * (0.4 + depth * 1.8);
    float wave2 = cos(pixel.x / (w * 1.8) - tP) * depth;
    vec2 refl = vec2(pixel.x + (wave + wave2) * w * 0.28 * u_effectAmount, horizon - (pixel.y - horizon) + wave * 3.0 * u_effectAmount);
    float spread = (1.5 + depth * 8.0) * scale * u_effectAmount;
    fxA = isWater;
    fxB = depth;
    fxC = wave;
    sp0 = mix(pixel, refl + vec2(spread, 0.0), isWater);
    sp1 = mix(pixel, refl, isWater);
    sp2 = mix(pixel, refl - vec2(spread, 0.0), isWater);
    tapCount = 3;`,
  crystal_refract: `float eps = max(2.0, u_effectSize * scale * 0.3);
    fxA = eps;
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  fresnel_gloss: `float eps = max(1.8, u_effectSize * scale * 0.26);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  prism_split: `vec2 rel = pixel - mid;
    float dNorm = length(rel) / max(length(mid), 1.0);
    vec2 dir = length(rel) > 1e-4 ? normalize(rel) : vec2(1.0, 0.0);
    float spread = max(3.0, u_effectSize * scale * 1.15) * (0.25 + dNorm * 1.1) * u_effectAmount;
    fxA = dNorm;
    sp0 = pixel + dir * spread * 1.4;
    sp1 = pixel + dir * spread * 0.65;
    sp2 = pixel;
    sp3 = pixel - dir * spread * 0.65;
    sp4 = pixel - dir * spread * 1.4;
    tapCount = 5;`,
  water_prism: `float w = max(22.0, u_effectSize * scale * 3.0);
    float tW = u_motion == 0 ? 0.0 : cycle(0.85);
    vec2 uv = pixel / w;
    vec2 bend = vec2(sin(uv.y * 2.6 + tW), cos(uv.x * 2.4 - tW)) * w * 0.22 * u_effectAmount;
    float disp = w * 0.06 * u_effectAmount;
    fxA = sin(uv.x * 3.1 + uv.y * 2.7 - tW);
    sp0 = pixel + bend + vec2(disp, 0.0);
    sp1 = pixel + bend;
    sp2 = pixel + bend - vec2(disp, 0.0);
    tapCount = 3;`,
  kaleido_mirror: `vec2 rel = pixel - mid;
    float r = length(rel);
    float segs = max(4.0, round(mix(4.0, 14.0, (u_effectSize - 2.0) / 62.0)));
    float ang = r > 1e-4 ? atan(rel.y, rel.x) : 0.0;
    float sector = TAU / segs;
    float m = mod(ang + sector * 0.5, sector);
    float distEdge = min(m, sector - m);
    float folded = abs(m - sector * 0.5);
    fxA = distEdge * r;
    fxB = folded / max(sector * 0.5, 1e-4);
    sp0 = mid + vec2(cos(folded), sin(folded)) * r;
    sp1 = pixel;
    tapCount = 2;`,
  chrome_mirror: `float eps = max(2.0, u_effectSize * scale * 0.34);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  glass_sphere: `vec2 rel = pixel - mid;
    float minS = max(min(mid.x, mid.y), 1.0);
    float rad = minS * mix(0.28, 0.92, (u_effectSize - 2.0) / 62.0);
    float r = length(rel);
    float rn = r / max(rad, 1.0);
    float inside = step(rn, 1.0);
    float z = sqrt(max(1.0 - min(rn * rn, 1.0), 0.0));
    vec2 refr = rel * mix(1.0, 0.35 + 0.65 * (1.0 - z * u_effectAmount), inside);
    float disp = max(2.0, rad * 0.035 * u_effectAmount) * (1.0 - z) * inside;
    vec2 dir = r > 1e-4 ? rel / r : vec2(0.0);
    fxA = rn;
    fxB = z;
    fxP = rel / max(rad, 1.0);
    sp0 = mid + refr + dir * disp;
    sp1 = mid + refr;
    sp2 = mid + refr - dir * disp;
    tapCount = 3;`,
  diamond_lens: `float sz = max(18.0, u_effectSize * scale * 2.5);
    vec2 rp = HALFTONE_ROTATION * (pixel / sz);
    vec2 cid = floor(rp) + 0.5;
    vec2 f = fract(rp) - 0.5;
    float edge = 0.5 - max(abs(f.x), abs(f.y));
    vec2 base = transpose(HALFTONE_ROTATION) * (cid * sz) + (pixel - transpose(HALFTONE_ROTATION) * (cid * sz)) * mix(1.0, 0.62, u_effectAmount * 0.6);
    vec2 shiftDir = transpose(HALFTONE_ROTATION) * sign(f + vec2(1e-4));
    float disp = sz * 0.075 * u_effectAmount;
    fxA = edge;
    fxB = sz;
    fxP = f;
    sp0 = base + shiftDir * disp;
    sp1 = base;
    sp2 = base - shiftDir * disp;
    tapCount = 3;`,
  oil_reflection: `float eps = max(1.8, u_effectSize * scale * 0.25);
    fxA = u_motion == 0 ? 0.0 : cycle(0.6);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  // ==================== Additional Lightweight Effects (15) ====================
  haze_glow: `float r = max(24.0, u_effectSize * scale * 5.2);
    sp0 = pixel;
    sp1 = pixel + vec2(r, 0.0);
    sp2 = pixel - vec2(r, 0.0);
    sp3 = pixel + vec2(0.0, r * 1.15);
    sp4 = pixel - vec2(0.0, r * 1.15);
    tapCount = 5;`,
  chromatic_aberration: `vec2 rel = pixel - mid;
    float normR = length(rel) / max(length(mid), 1.0);
    vec2 dir = length(rel) > 1e-4 ? normalize(rel) : vec2(1.0, 0.0);
    float split = max(4.0, u_effectSize * scale * 1.45) * (0.35 + normR * 1.4) * (0.25 + 0.75 * u_effectAmount);
    fxA = normR;
    sp0 = pixel + dir * split + vec2(split * 0.45, 0.0);
    sp1 = pixel;
    sp2 = pixel - dir * split - vec2(split * 0.45, 0.0);
    tapCount = 3;`,
  iridescent_hologram: `float eps = max(6.0, u_effectSize * scale * 0.9);
    fxA = u_motion == 0 ? 0.0 : cycle(0.75);
    sp0 = pixel;
    sp1 = pixel + vec2(eps, 0.0);
    sp2 = pixel + vec2(0.0, eps);
    tapCount = 3;`,
  hologram_projection: `float tH = u_motion == 0 ? 0.0 : cycle(1.3);
    float sliceId = floor(pixel.y / max(6.0, u_effectSize * scale * 1.4));
    float rnd = hash1(ivec2(int(sliceId), 9), 433u);
    float glitch = step(0.84, rnd) * (rnd * 2.0 - 1.0) * 34.0 * scale * u_effectAmount;
    float jitter = glitch + sin(pixel.y * 0.05 + tH * 4.0) * 3.5 * scale * u_effectAmount;
    float split = max(3.5, u_effectSize * scale * 0.72) * (0.3 + 0.7 * u_effectAmount);
    fxA = tH;
    sp0 = pixel + vec2(jitter + split, 0.0);
    sp1 = pixel + vec2(jitter, 0.0);
    sp2 = pixel + vec2(jitter - split, 0.0);
    tapCount = 3;`,
  // Signature Visual Pack — 1-tap shaders using default sp0
};

const EFFECT_PHASE_C: Partial<Record<Effect, string>> = {
  dither: `float steps = floor(mix(1.0, 7.0, u_effectAmount) + 0.5);
    return floor(c0 * steps + bayer(ivec2(id))) / steps;`,
  ascii: `float peak = max(c0.r, max(c0.g, c0.b));
    float brightness = pow(clamp(mix(dot(c0, LUMA), peak, 0.5), 1e-5, 0.999), 0.75);
    int index = int(floor(brightness * float(GLYPH_COUNT + 1)));
    if (index == 0) return vec3(0.0);
    int glyph = GLYPHS[index - 1];
    float footprint = 7.0 / cell;
    vec2 low = fract(pixel / cell) * 7.0 - 1.0 - 0.5 * footprint;
    ivec2 texel = ivec2(floor(low));
    vec2 spill = clamp((low + footprint - vec2(texel) - 1.0) / footprint, 0.0, 1.0);
    float lit = mix(
      mix(glyphBit(glyph, texel), glyphBit(glyph, texel + ivec2(1, 0)), spill.x),
      mix(glyphBit(glyph, texel + ivec2(0, 1)), glyphBit(glyph, texel + ivec2(1, 1)), spill.x),
      spill.y);
    return mix(c0, c0 / max(peak, 1e-3), u_effectAmount) * lit;`,
  halftone: `float peak = max(c0.r, max(c0.g, c0.b));
    float radius = sqrt(clamp(peak, 0.0, 1.0)) * mix(0.4, 0.75, u_effectAmount);
    float edge = 0.75 / cell;
    float coverage = 1.0 - smoothstep(radius - edge, radius + edge, length(grid - id));
    return c0 / max(peak, 1e-3) * coverage;`,
  glass: `c0 *= 1.0 + 0.3 * u_effectAmount * across;
    return c0 * (1.0 - 0.3 * u_effectAmount * smoothstep(0.38, 0.5, abs(across)));`,
  reeded: `vec3 reeded = vec3(c0.r, c1.g, c2.b);
    float sheen = pow(clamp(abs(fxA), 1e-5, 1.0), 3.0) * 0.24 * u_effectAmount;
    float groove = smoothstep(0.45, 0.5, abs(fxB - 0.5)) * 0.22 * u_effectAmount;
    return clamp(reeded * (1.0 - groove + 0.12 * u_effectAmount * fxA) + sheen, 0.0, 1.0);`,
  prism: `vec3 spectral = vec3(c0.r, c1.g, c2.b);
    float boost = 1.0 + 0.08 * u_effectAmount * fxA;
    return clamp(spectral * boost, 0.0, 1.0);`,
  ripple: `float caustic = pow(clamp(fxA * 0.5 + 0.5, 1e-5, 1.0), 6.0) * 0.22 * u_effectAmount;
    float shadow = (1.0 - smoothstep(-1.0, 0.2, fxA)) * 0.12 * u_effectAmount;
    return clamp(c0 * (1.0 - shadow) + caustic, 0.0, 1.0);`,
  frosted: `vec3 blurred = (c0 + c1 + c2 + c3 + c4) * 0.2;
    float sheen = 0.05 * u_effectAmount;
    return clamp(mix(blurred, vec3(dot(blurred, LUMA)) * 0.3 + blurred * 0.7 + sheen, u_effectAmount * 0.35), 0.0, 1.0);`,
  hex: `float edgeGap = mix(0.015, 0.09, u_effectAmount);
    float aa = max(1.0 / fxA, 0.004);
    float tile = smoothstep(edgeGap - aa, edgeGap + aa, fxV.w);
    float bevel = smoothstep(0.0, 0.14, fxV.w) * 0.16 * u_effectAmount;
    vec3 grout = c0 * (1.0 - 0.78 * u_effectAmount);
    vec3 lit = c0 * (1.0 + bevel - 0.08 * fxV.z);
    return clamp(mix(grout, lit, tile), 0.0, 1.0);`,
  stipple: `float luma = dot(c0, LUMA);
    float peak = max(c0.r, max(c0.g, c0.b));
    float radius = sqrt(clamp(luma, 0.02, 1.0)) * mix(0.28, 0.54, u_effectAmount);
    float aa = max(0.8 / fxA, 0.02);
    float dotMask = 1.0 - smoothstep(radius - aa, radius + aa, length(fxP));
    vec3 ink = mix(c0, c0 / max(peak, 0.15), u_effectAmount * 0.45);
    return clamp(mix(c0 * (1.0 - u_effectAmount * 0.88), ink, dotMask), 0.0, 1.0);`,
  engraving: `float pitch = max(3.0, u_effectSize * scale * 0.85);
    float waveAmp = pitch * (0.2 + 0.55 * u_effectAmount);
    float yWarped = pixel.y + sin(pixel.x / max(18.0, pitch * 6.0)) * waveAmp;
    float band = abs(fract(yWarped / pitch) - 0.5);
    float luma = dot(c0, LUMA);
    float width = clamp(luma * 0.48 + 0.04, 0.03, 0.49);
    float aa = max(0.7 / pitch, 0.015);
    float stroke = 1.0 - smoothstep(width - aa, width + aa, band);
    vec3 paper = mix(c0 * 0.12, vec3(0.05, 0.05, 0.06), 0.35);
    return clamp(mix(c0, mix(paper, c0 * 1.15, stroke), 0.25 + 0.75 * u_effectAmount), 0.0, 1.0);`,
  crosshatch: `float pitch = max(4.0, u_effectSize * scale * 1.05);
    float luma = dot(c0, LUMA);
    float aa = max(0.8 / pitch, 0.02);
    float u1 = abs(fract((pixel.x + pixel.y) * 0.70710678 / pitch) - 0.5);
    float u2 = abs(fract((pixel.x - pixel.y) * 0.70710678 / pitch) - 0.5);
    float u3 = abs(fract(pixel.y / pitch) - 0.5);
    float lineW = mix(0.11, 0.24, u_effectAmount);
    float hatch = 1.0;
    if (luma < 0.78) hatch = min(hatch, smoothstep(lineW - aa, lineW + aa, u1));
    if (luma < 0.50) hatch = min(hatch, smoothstep(lineW - aa, lineW + aa, u2));
    if (luma < 0.24) hatch = min(hatch, smoothstep(lineW - aa, lineW + aa, u3));
    vec3 inked = c0 * mix(0.18, 1.08, hatch);
    return clamp(mix(c0, inked, u_effectAmount), 0.0, 1.0);`,
  risograph: `vec3 plate = vec3(c0.r, c1.g, c2.b);
    float bite = (grainNoise(pixel / max(1.0, scale * 1.4), 41u) - 0.5) * 0.16 * u_effectAmount;
    float bands = mix(10.0, 4.0, u_effectAmount);
    vec3 poster = floor(plate * bands + 0.5) / bands;
    return clamp(mix(plate, poster, u_effectAmount * 0.5) + bite, 0.0, 1.0);`,
  contour: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    float levels = max(3.0, round(mix(4.0, 26.0, (u_effectSize - 2.0) / 62.0)));
    float v = l0 * levels;
    float grad = max(length(vec2(lx - l0, ly - l0)) * levels, 1e-4);
    float d = abs(fract(v - 0.5) - 0.5) / grad;
    float line = 1.0 - smoothstep(0.6, 1.6 + u_effectAmount * 1.2, d);
    vec3 lineCol = mix(c0 * 0.15, vec3(max(c0.r, max(c0.g, c0.b))) + 0.25, step(0.42, l0));
    return clamp(mix(c0, lineCol, line * (0.25 + 0.75 * u_effectAmount)), 0.0, 1.0);`,
  scanlines: `float pitch = max(2.0, u_effectSize * scale * 0.55);
    float scan = sin(pixel.y / pitch * TAU) * 0.5 + 0.5;
    float grille = sin(pixel.x / max(2.0, pitch * 0.75) * TAU);
    float mask = mix(1.0, 0.5 + 0.55 * scan, u_effectAmount);
    vec3 phosphor = vec3(
      1.0 + 0.09 * u_effectAmount * smoothstep(0.2, 1.0, grille),
      1.0 + 0.06 * u_effectAmount * (1.0 - abs(grille)),
      1.0 + 0.09 * u_effectAmount * smoothstep(0.2, 1.0, -grille)
    );
    return clamp(c0 * mask * phosphor * (1.0 + 0.14 * u_effectAmount), 0.0, 1.0);`,
  duotone: `float luma = dot(c0, LUMA);
    float contrast = mix(0.85, 2.1, (u_effectSize - 2.0) / 62.0);
    float t = clamp((luma - 0.5) * contrast + 0.5, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 shadowInk = mix(vec3(0.04, 0.05, 0.14), linearToSrgb(oklabToLinear(stopAt(0))) * 0.45, 0.55);
    vec3 highInk = mix(vec3(0.98, 0.91, 0.80), linearToSrgb(oklabToLinear(stopAt(u_paletteCount - 1))) * 1.15, 0.5);
    return clamp(mix(c0, mix(shadowInk, highInk, t), u_effectAmount), 0.0, 1.0);`,
  solarize: `float pivot = mix(0.2, 0.85, (u_effectSize - 2.0) / 62.0);
    vec3 sol = mix(c0, 1.0 - c0, smoothstep(pivot - 0.18, pivot + 0.18, c0));
    sol = clamp(sol * 1.15 - 0.04, 0.0, 1.0);
    return clamp(mix(c0, sol, u_effectAmount), 0.0, 1.0);`,
  bloom: `vec3 halo = max(c1 - 0.25, 0.0) + max(c2 - 0.25, 0.0) + max(c3 - 0.25, 0.0) + max(c4 - 0.25, 0.0);
    vec3 glow = halo * 0.25 * vec3(1.06, 1.01, 0.98);
    return clamp(c0 + glow * (0.25 + u_effectAmount * 1.45), 0.0, 1.0);`,
  vignette: `vec2 uv = (pixel - mid) / max(mid, vec2(1.0));
    float d = length(uv * vec2(0.95, 1.08));
    float radius = mix(1.35, 0.55, (u_effectSize - 2.0) / 62.0);
    float vig = 1.0 - smoothstep(radius * 0.45, radius + 0.55, d) * (0.25 + 0.72 * u_effectAmount);
    float rim = smoothstep(radius * 0.7, radius + 0.4, d) * 0.08 * u_effectAmount;
    return clamp(c0 * vig - vec3(rim * 0.15, rim * 0.2, 0.0), 0.0, 1.0);`,
  voronoi: `float borderW = mix(0.02, 0.12, u_effectAmount);
    float aa = max(1.0 / fxA, 0.008);
    float edgeMask = smoothstep(borderW - aa, borderW + aa, fxV.w);
    float facetLight = (1.0 - fxV.z * 0.25) + 0.12 * u_effectAmount;
    vec3 seam = c0 * (1.0 - 0.75 * u_effectAmount);
    return clamp(mix(seam, c0 * facetLight, edgeMask), 0.0, 1.0);`,
  stripes: `float bevel = 1.0 + fxA * 0.34 * u_effectAmount;
    float seam = 1.0 - smoothstep(0.42, 0.5, abs(fxA)) * 0.35 * u_effectAmount;
    return clamp(c0 * bevel * seam, 0.0, 1.0);`,
  matrix: `float d = length(fxP);
    float ledR = 0.36;
    float aa = max(0.8 / fxA, 0.025);
    float diode = 1.0 - smoothstep(ledR - aa, ledR + aa, d);
    float hotCenter = exp(-d * d * 18.0) * 0.35 * u_effectAmount;
    vec3 bg = c0 * (1.0 - u_effectAmount * 0.94);
    return clamp(mix(bg, c0 * (1.08 + hotCenter), diode), 0.0, 1.0);`,
  diamonds: `float md = max(abs(fxP.x), abs(fxP.y));
    float aa = max(1.0 / fxA, 0.01);
    float tile = 1.0 - smoothstep(0.48 - 0.08 * u_effectAmount - aa, 0.48 - 0.08 * u_effectAmount + aa, md);
    float facet = 1.0 + (fxP.x - fxP.y) * 0.28 * u_effectAmount;
    return clamp(mix(c0 * (1.0 - 0.72 * u_effectAmount), c0 * facet, tile), 0.0, 1.0);`,
  kaleido: `return clamp(mix(c1, c0, u_effectAmount), 0.0, 1.0);`,
  glitch: `return clamp(vec3(c0.r, c1.g, c2.b), 0.0, 1.0);`,
  posterize: `float bands = max(2.0, round(mix(2.0, 14.0, (u_effectSize - 2.0) / 62.0)));
    vec3 stepped = floor(c0 * bands + 0.5) / bands;
    return clamp(mix(c0, stepped, u_effectAmount), 0.0, 1.0);`,
  wave: `return clamp(c0 * (1.0 + fxA * 0.16 * u_effectAmount), 0.0, 1.0);`,
  emboss: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    float relief = ((l0 - lx) + (l0 - ly)) * (4.0 + 14.0 * u_effectAmount);
    float hi = clamp(relief, -0.5, 0.65);
    return clamp(mix(c0, c0 * (1.0 + hi * 0.85) + vec3(hi * 0.25), u_effectAmount), 0.0, 1.0);`,
  chrome: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    float slopeGain = 10.0 + 28.0 * u_effectAmount;
    vec3 N = normalize(vec3((l0 - lx) * slopeGain, (l0 - ly) * slopeGain, 1.0));
    vec3 R = reflect(vec3(0.0, 0.0, -1.0), N);
    float horizon = R.y * 0.5 + 0.5;
    float curve = sin(horizon * 14.0 + l0 * 6.0) * 0.5 + 0.5;
    vec3 envDark = vec3(0.07, 0.085, 0.11);
    vec3 envMid = vec3(0.62, 0.67, 0.74);
    vec3 envBright = vec3(0.98, 0.99, 1.0);
    vec3 chromeEnv = mix(envDark, envMid, smoothstep(0.08, 0.55, curve));
    chromeEnv = mix(chromeEnv, envBright, smoothstep(0.68, 0.96, horizon * 0.55 + curve * 0.45));
    float spec1 = pow(max(dot(N, normalize(vec3(-0.45, 0.55, 0.7))), 1e-5), 18.0);
    float spec2 = pow(max(dot(N, normalize(vec3(0.55, -0.35, 0.75))), 1e-5), 28.0);
    float fresnel = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 2.2);
    vec3 metallic = chromeEnv * (0.65 + 0.55 * c0) + spec1 * vec3(1.0, 0.99, 0.97) * 0.62 + spec2 * vec3(0.76, 0.88, 1.0) * 0.44 + fresnel * 0.28;
    return clamp(mix(c0, metallic, 0.2 + 0.8 * u_effectAmount), 0.0, 1.0);`,
  iridescent: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    float k = 9.0 + 22.0 * u_effectAmount;
    vec3 N = normalize(vec3((l0 - lx) * k, (l0 - ly) * k, 1.0));
    float view = clamp(N.z, 0.0, 1.0);
    float freq = mix(1.4, 4.2, (u_effectSize - 2.0) / 62.0);
    float filmPhase = l0 * freq + (1.0 - view) * 2.4 + fxA * 0.35;
    vec3 oil = 0.52 + 0.48 * cos(TAU * (filmPhase + vec3(0.0, 0.33, 0.67)));
    float spec = pow(max(dot(N, normalize(vec3(-0.35, 0.55, 0.75))), 1e-5), 20.0);
    float sheenMask = smoothstep(0.04, 0.45, l0 + (1.0 - view) * 0.8);
    vec3 slick = mix(c0 * 0.45, mix(c0, oil, 0.68), sheenMask) + spec * (0.45 + 0.35 * oil);
    return clamp(mix(c0, slick, u_effectAmount), 0.0, 1.0);`,
  caustics: `float l0 = dot(c0, LUMA);
    vec3 tint = mix(vec3(0.68, 0.94, 1.0), vec3(1.0, 0.98, 0.92), smoothstep(0.2, 0.85, fxA));
    vec3 lightNet = (fxA * 1.15 + fxB * 0.45) * tint * (0.42 + 0.58 * clamp(l0 + 0.2, 0.0, 1.0));
    vec3 shaded = c0 * (0.88 + 0.12 * fxB) + lightNet * (0.18 + 0.88 * u_effectAmount);
    return clamp(mix(c0, shaded, 0.15 + 0.85 * u_effectAmount), 0.0, 1.0);`,
  anamorphic: `vec3 h1 = max(c1 - 0.34, 0.0) + max(c2 - 0.34, 0.0);
    vec3 h2 = max(c3 - 0.40, 0.0) + max(c4 - 0.40, 0.0);
    vec3 streakTint = vec3(0.48, 0.78, 1.0);
    vec3 warmCore = vec3(1.0, 0.88, 0.76);
    float yRel = abs(pixel.y - mid.y) / max(mid.y, 1.0);
    float horizGlow = exp(-yRel * yRel * 14.0) * max(dot(h2, LUMA), 0.0) * 0.18;
    vec3 flare = (h1 * 0.42 + h2 * 0.34) * streakTint + max(c0 - 0.62, 0.0) * warmCore * 0.38 + horizGlow * streakTint;
    return clamp(c0 + flare * (0.3 + 1.45 * u_effectAmount), 0.0, 1.0);`,
  film_grain: `float frameT = u_motion == 0 ? 0.0 : max(0.0, floor(u_time * 18.0));
    int frameMod = clamp(int(mod(frameT, 1024.0)), 0, 1023);
    uint tSalt = uint(frameMod) * 97u;
    float pxScale = max(0.9, u_effectSize * scale * 0.12);
    float gFine = grainNoise(pixel / pxScale, 19u + tSalt) - 0.5;
    float gCoarse = grainNoise(pixel / (pxScale * 2.1) + 73.0, 53u + tSalt) - 0.5;
    float grainVal = (gFine * 0.68 + gCoarse * 0.42) * (0.06 + 0.18 * u_effectAmount);
    vec3 halation = max((c1 + c2) * 0.5 - 0.42, 0.0) * vec3(1.0, 0.36, 0.16) * (0.35 + 0.55 * u_effectAmount);
    vec3 graded = c0 * c0 * (3.0 - 2.0 * c0);
    graded = mix(c0, graded * vec3(1.03, 1.0, 0.96) + vec3(0.032, 0.026, 0.024), 0.5 * u_effectAmount);
    float dustCell = grainHash(ivec2(floor(pixel / max(2.0, scale * 2.4))), 401u + tSalt);
    float dust = smoothstep(0.9986, 0.9997, dustCell) * u_effectAmount * 0.55;
    int scratchSeed = clamp(int(mod(frameT, 32.0)), 0, 31);
    float scratchX = hash1(ivec2(int(floor(pixel.x / max(1.0, scale * 1.8))), scratchSeed), 613u);
    float scratch = smoothstep(0.9975, 0.9995, scratchX) * 0.16 * u_effectAmount;
    return clamp(graded + halation + grainVal + dust - scratch, 0.0, 1.0);`,
  thermal: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    float contrast = mix(0.85, 1.9, (u_effectSize - 2.0) / 62.0);
    float temp = clamp((l0 - 0.5) * contrast + 0.5, 0.0, 1.0);
    vec3 t0 = vec3(0.03, 0.02, 0.14);
    vec3 t1 = vec3(0.28, 0.04, 0.48);
    vec3 t2 = vec3(0.76, 0.12, 0.36);
    vec3 t3 = vec3(0.98, 0.48, 0.08);
    vec3 t4 = vec3(0.99, 0.93, 0.32);
    vec3 t5 = vec3(1.0, 0.99, 0.94);
    vec3 heat = mix(t0, t1, smoothstep(0.0, 0.22, temp));
    heat = mix(heat, t2, smoothstep(0.20, 0.46, temp));
    heat = mix(heat, t3, smoothstep(0.44, 0.68, temp));
    heat = mix(heat, t4, smoothstep(0.66, 0.88, temp));
    heat = mix(heat, t5, smoothstep(0.86, 1.0, temp));
    float grad = length(vec2(lx - l0, ly - l0)) * 18.0;
    float isotherm = (1.0 - smoothstep(0.04, 0.14, abs(fract(temp * 8.0) - 0.5))) * smoothstep(0.02, 0.15, grad) * 0.2;
    return clamp(mix(c0, heat + isotherm, u_effectAmount), 0.0, 1.0);`,
  crt: `float maxC = fxA;
    if (maxC > 1.01) return vec3(0.012, 0.012, 0.018);
    vec3 tube = vec3(c0.r, c1.g, c2.b);
    float pitch = max(2.2, u_effectSize * scale * 0.35);
    float scan = 0.62 + 0.38 * sin(fxP.y * u_resolution.y * 0.5 / pitch * TAU);
    float subX = fract((fxP.x * 0.5 + 0.5) * u_resolution.x / max(2.4, pitch * 1.1));
    vec3 triad = vec3(
      smoothstep(0.0, 0.22, subX) * (1.0 - smoothstep(0.32, 0.42, subX)),
      smoothstep(0.28, 0.44, subX) * (1.0 - smoothstep(0.64, 0.74, subX)),
      smoothstep(0.60, 0.76, subX) * (1.0 - smoothstep(0.95, 1.0, subX))
    );
    vec3 phosphor = mix(vec3(1.0), 0.58 + 0.72 * triad, u_effectAmount * 0.75);
    float edgeDist = 1.0 - smoothstep(0.86, 1.01, maxC);
    vec2 gPos = fxP - vec2(-0.35, -0.35);
    float glassSheen = exp(-dot(gPos, gPos) * 2.8) * 0.075 * u_effectAmount;
    vec3 outCrt = tube * mix(1.0, scan, 0.55 * u_effectAmount) * phosphor * (1.0 + 0.14 * u_effectAmount) + glassSheen;
    return clamp(outCrt * edgeDist, 0.0, 1.0);`,
  watercolor: `vec3 wet = (c0 * 0.34 + (c1 + c2 + c3 + c4) * 0.165);
    float edgeBleed = length(wet - c0) * (2.6 + 3.2 * u_effectAmount);
    float rimPool = clamp(edgeBleed, 0.0, 0.42);
    vec3 pooled = wet * (1.0 - rimPool * 0.48);
    float paperTooth = (fxA - 0.5) * 0.08 + (fxB - 0.5) * 0.055;
    float granulate = (fxB - 0.5) * 0.12 * u_effectAmount * (1.0 - dot(wet, LUMA));
    vec3 cottonPaper = vec3(0.985, 0.968, 0.935);
    vec3 washed = mix(pooled, pooled * cottonPaper, 0.38 * u_effectAmount) + paperTooth * u_effectAmount - granulate;
    return clamp(mix(c0, washed, 0.25 + 0.75 * u_effectAmount), 0.0, 1.0);`,
  glass_block: `vec3 dispCol = vec3(c0.r, c1.g, c2.b);
    float aa = max(1.2 / fxC, 0.01);
    float mortarW = mix(0.025, 0.075, u_effectAmount);
    float inside = smoothstep(mortarW - aa, mortarW + aa, fxA);
    float innerRim = (1.0 - smoothstep(mortarW, mortarW + 0.14, fxA)) * inside;
    float ringSpec = pow(clamp(fxB * 0.5 + 0.5, 1e-5, 1.0), 5.0) * 0.26 * u_effectAmount;
    float tiltLight = (fxP.x * -0.3 + fxP.y * -0.3) * 0.22 * u_effectAmount;
    vec3 glass = dispCol * (1.0 + tiltLight + innerRim * 0.26 * u_effectAmount) + ringSpec * vec3(0.92, 0.97, 1.0);
    vec3 mortar = dispCol * (1.0 - 0.62 * u_effectAmount) + vec3(0.05, 0.06, 0.08) * u_effectAmount;
    return clamp(mix(mortar, glass, inside), 0.0, 1.0);`,
  satin: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    float k = 6.0 + 18.0 * u_effectAmount;
    vec3 N = normalize(vec3((l0 - lx) * k, (l0 - ly) * k, 1.0));
    vec2 dir = normalize(vec2(cos(0.65 + fxA * 0.5), sin(0.65 + fxA * 0.5)));
    float aniso = dot(N.xy, dir);
    float sheen = pow(clamp(1.0 - abs(aniso * 1.65), 1e-5, 1.0), 6.0);
    float velvetRim = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 1.75) * (0.25 + 0.55 * (1.0 - l0));
    float weave = sin((pixel.x * 0.7 + pixel.y * 0.7) * 1.35) * 0.022 * u_effectAmount;
    vec3 satinTone = c0 * (1.0 - 0.14 * u_effectAmount + velvetRim * 0.58 * u_effectAmount) + sheen * mix(c0, vec3(1.0), 0.42) * 0.36 * u_effectAmount + weave;
    return clamp(mix(c0, satinTone, u_effectAmount), 0.0, 1.0);`,
  // ==================== Glass Collection (10) ====================
  frosted_prism: `vec3 glass = vec3(c0.r, c1.g, c2.b);
    float frost = 0.08 * u_effectAmount;
    vec3 body = mix(glass, vec3(dot(glass, LUMA)) * 0.25 + glass * 0.75 + frost, 0.35 * u_effectAmount);
    float rim = smoothstep(0.14, 0.0, fxA) * 0.32 * u_effectAmount;
    float edgeLine = smoothstep(0.03, 0.0, fxA) * 0.28 * u_effectAmount;
    return clamp(body * (1.0 - edgeLine * 0.45) + rim * vec3(0.92, 0.96, 1.0), 0.0, 1.0);`,
  liquid_glass: `vec3 disp = vec3(c0.r, c1.g, c2.b);
    vec3 N = normalize(vec3(fxP * (0.7 + 1.1 * u_effectAmount), 1.0));
    float spec = pow(max(dot(N, normalize(vec3(-0.4, 0.55, 0.75))), 1e-5), 22.0);
    float fresnel = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 2.4);
    vec3 tint = vec3(0.94, 0.98, 1.0);
    vec3 outCol = mix(disp, disp * tint + 0.04 * u_effectAmount, 0.45) + spec * 0.42 * u_effectAmount + fresnel * 0.26 * u_effectAmount;
    return clamp(outCol, 0.0, 1.0);`,
  bevel_mosaic: `vec3 disp = vec3(c0.r, c1.g, c2.b);
    float aa = max(1.0 / max(fxC, 1.0), 0.01);
    float inside = smoothstep(0.02 - aa, 0.02 + aa, fxA);
    float sheen = fxB * (fxP.x * -0.35 + fxP.y * -0.45 + 0.2) * 0.75 * u_effectAmount;
    vec3 tileCol = disp * (1.0 + sheen) + max(sheen, 0.0) * 0.22;
    vec3 seam = disp * (1.0 - 0.7 * u_effectAmount);
    return clamp(mix(seam, tileCol, inside), 0.0, 1.0);`,
  cathedral_glass: `float lead = min(smoothstep(0.0, 0.04, fxB), smoothstep(0.0, 0.04, fxC));
    float light = 1.0 + fxA * 0.22 * u_effectAmount;
    vec3 stained = c0 * light * mix(1.0, 1.12, u_effectAmount * 0.45);
    vec3 leadCol = c0 * 0.14 + vec3(0.03, 0.03, 0.04);
    return clamp(mix(leadCol, stained, mix(1.0, lead, 0.55 * u_effectAmount)), 0.0, 1.0);`,
  dichroic_pane: `vec3 disp = vec3(c0.r, c1.g, c2.b);
    vec3 shiftHue = 0.52 + 0.48 * cos(TAU * (fxB + dot(disp, LUMA) * 0.8 + vec3(0.0, 0.33, 0.67)));
    float aa = max(1.0 / max(fxC, 1.0), 0.01);
    float tile = smoothstep(0.018 - aa, 0.018 + aa, fxA);
    float rim = (1.0 - smoothstep(0.02, 0.12, fxA)) * 0.32 * u_effectAmount;
    vec3 glass = mix(disp, disp * (0.65 + 0.75 * shiftHue), 0.55 * u_effectAmount) + rim * shiftHue;
    return clamp(mix(disp * (1.0 - 0.55 * u_effectAmount), glass, tile), 0.0, 1.0);`,
  lens_array: `vec3 disp = vec3(c0.r, c1.g, c2.b);
    float aa = max(1.0 / max(fxB, 1.0), 0.01);
    float lens = 1.0 - smoothstep(0.47 - aa, 0.47 + aa, fxA);
    vec2 sp = fxP - vec2(-0.14, -0.14);
    float bead = exp(-dot(sp, sp) * 28.0) * 0.45 * u_effectAmount * lens;
    float rim = smoothstep(0.32, 0.47, fxA) * 0.25 * u_effectAmount;
    vec3 outLens = disp * (1.0 - rim * 0.55) + bead * vec3(1.0, 0.99, 0.97);
    return clamp(mix(disp * (1.0 - 0.38 * u_effectAmount), outLens, lens), 0.0, 1.0);`,
  smoked_glass: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * 14.0 * u_effectAmount, (l0 - ly) * 14.0 * u_effectAmount, 1.0));
    vec3 smoke = mix(c0, c0 * vec3(0.42, 0.46, 0.52) + vec3(0.015, 0.018, 0.024), 0.58 * u_effectAmount);
    float spec = pow(max(dot(N, normalize(vec3(-0.4, 0.5, 0.78))), 1e-5), 24.0) * 0.48 * u_effectAmount;
    float rim = smoothstep(0.06, 0.0, fxA) * 0.24 * u_effectAmount;
    float sheen = smoothstep(0.0, 0.5, fxP.x * -0.5 + fxP.y * -0.5 + 0.15) * (0.04 + 0.08 * fxB) * u_effectAmount;
    return clamp(smoke + spec + rim * vec3(0.82, 0.9, 1.0) + sheen, 0.0, 1.0);`,
  ribbed_cylinder: `vec3 cyl = vec3(c0.r, c1.g, c2.b);
    float spec = pow(clamp(fxB, 1e-5, 1.0), 6.0) * 0.28 * u_effectAmount;
    float edgeDark = smoothstep(0.36, 0.5, abs(fxA * 0.5)) * 0.28 * u_effectAmount;
    float highlight = smoothstep(0.15, 0.0, abs(fxA + 0.35)) * 0.22 * u_effectAmount;
    return clamp(cyl * (1.0 - edgeDark) + (spec + highlight) * vec3(0.95, 0.98, 1.0), 0.0, 1.0);`,
  rain_glass: `vec3 rain = vec3(c0.r, c1.g, c2.b);
    vec2 sp = fxP - vec2(-0.3, -0.35);
    float glint = exp(-dot(sp, sp) * 14.0) * fxA * 0.58 * u_effectAmount;
    float rim = smoothstep(0.6, 1.0, length(fxP)) * fxA * 0.28 * u_effectAmount;
    vec3 mist = mix(rain, rain * 0.9 + vec3(0.03), (1.0 - fxA) * 0.25 * u_effectAmount);
    return clamp(mist + glint * vec3(0.95, 0.98, 1.0) - rim * 0.25 + fxB * 0.14 * u_effectAmount, 0.0, 1.0);`,
  crystal_facet: `vec3 disp = vec3(c0.r, c1.g, c2.b);
    float edge = smoothstep(0.0, 0.09, fxV.w);
    float facetLight = 1.0 + (fxP.x * -0.45 + fxP.y * -0.45) * 0.65 * u_effectAmount;
    float glint = pow(clamp(1.0 - fxV.z, 1e-5, 1.0), 3.0) * 0.18 * u_effectAmount;
    vec3 gem = disp * facetLight + glint * vec3(0.95, 0.98, 1.0);
    vec3 edgeLine = disp * 0.55 + vec3(0.32, 0.36, 0.42) * u_effectAmount;
    return clamp(mix(edgeLine, gem, mix(1.0, edge, 0.72 * u_effectAmount)), 0.0, 1.0);`,
  // ==================== Glow Collection (10) ====================
  neon_edge: `float l0 = dot(c0, LUMA);
    float gx = dot(c1, LUMA) - l0;
    float gy = dot(c2, LUMA) - l0;
    float edge = clamp(length(vec2(gx, gy)) * 14.0, 0.0, 1.0);
    vec3 neon = c0 / max(max(c0.r, max(c0.g, c0.b)), 0.18);
    vec3 glow = neon * edge * (0.45 + 1.35 * u_effectAmount);
    return clamp(mix(c0, c0 * 0.78 + glow, 0.25 + 0.75 * u_effectAmount), 0.0, 1.0);`,
  aurora_halo: `vec3 avg = (c0 + c1 + c2) * 0.3333;
    float nx = pixel.x / max(u_resolution.x, 1.0);
    float ny = pixel.y / max(u_resolution.y, 1.0);
    float wave = sin(nx * 6.5 + fxA) * 0.5 + 0.5;
    vec3 aurora = mix(vec3(0.18, 0.95, 0.76), vec3(0.54, 0.36, 0.98), wave);
    float veil = exp(-pow(max(abs(ny - 0.5 + sin(nx * 4.2 + fxA * 0.8) * 0.18), 1e-5), 1.6) * 4.8);
    float glow = veil * (0.3 + 0.7 * dot(avg, LUMA)) * u_effectAmount * 0.58;
    return clamp(c0 + aurora * glow, 0.0, 1.0);`,
  soft_aura: `vec3 blur = (c0 * 0.24 + (c1 + c2 + c3 + c4) * 0.19);
    float luma = dot(blur, LUMA);
    vec3 aura = blur * smoothstep(0.12, 0.92, luma) * 1.12;
    return clamp(mix(c0, c0 + aura * 0.65, u_effectAmount), 0.0, 1.0);`,
  rim_light: `float l0 = dot(c0, LUMA);
    float g1 = dot(c1, LUMA) - l0;
    float g2 = dot(c2, LUMA) - l0;
    float rim = clamp(max(-g1 - g2, 0.0) * 16.0, 0.0, 1.0);
    vec3 rimCol = mix(c0, vec3(1.0, 0.98, 0.94), 0.62);
    return clamp(c0 + rimCol * rim * (0.35 + 1.15 * u_effectAmount), 0.0, 1.0);`,
  core_ember: `vec3 avg = (c0 + c1 + c2) * 0.3333;
    float hot = smoothstep(0.32, 0.95, dot(avg, LUMA));
    vec3 ember = mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.86, 0.52), hot);
    return clamp(c0 + ember * hot * (0.25 + 0.95 * u_effectAmount), 0.0, 1.0);`,
  cyber_cyan: `vec3 blur = (c1 + c2 + c3 + c4) * 0.25;
    float pulse = 0.82 + 0.18 * sin(fxA * 2.0);
    float mask = smoothstep(0.22, 0.9, dot(blur, LUMA));
    vec3 cyan = vec3(0.18, 0.92, 1.0);
    return clamp(c0 + mix(blur, cyan, 0.65) * mask * pulse * u_effectAmount * 0.82, 0.0, 1.0);`,
  prism_glow: `vec3 bR = max(c1 - 0.22, 0.0) * vec3(1.0, 0.25, 0.32);
    vec3 bG = max(c3 - 0.22, 0.0) * vec3(0.28, 1.0, 0.58);
    vec3 bB = max(c2 + c4 - 0.44, 0.0) * 0.5 * vec3(0.25, 0.55, 1.0);
    return clamp(c0 + (bR + bG + bB) * (0.35 + 1.15 * u_effectAmount), 0.0, 1.0);`,
  silk_glow: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * 10.0, (l0 - ly) * 10.0, 1.0));
    float band = pow(clamp(1.0 - abs(dot(N.xy, normalize(vec2(cos(fxA), sin(fxA)))) * 1.4), 1e-5, 1.0), 4.0);
    vec3 pearl = vec3(1.0, 0.96, 0.91);
    return clamp(c0 + mix(c0, pearl, 0.58) * band * (0.28 + 0.78 * u_effectAmount), 0.0, 1.0);`,
  laser_glow: `vec3 s1 = max(c1 - 0.38, 0.0) + max(c2 - 0.38, 0.0);
    vec3 s2 = max(c3 - 0.46, 0.0) + max(c4 - 0.46, 0.0);
    vec3 tint = mix(vec3(0.45, 0.88, 1.0), vec3(1.0, 0.38, 0.88), clamp(dot(c0, LUMA), 0.0, 1.0));
    return clamp(c0 + (s1 * 0.48 + s2 * 0.36) * tint * (0.35 + 1.45 * u_effectAmount), 0.0, 1.0);`,
  velvet_glow: `vec3 avg = (c0 + c1 + c2) * 0.3333;
    float midMask = sin(clamp(dot(avg, LUMA), 0.0, 1.0) * 3.14159);
    vec3 velvet = mix(vec3(0.32, 0.14, 0.58), vec3(0.68, 0.28, 0.76), midMask);
    return clamp(c0 + velvet * midMask * 0.45 * u_effectAmount, 0.0, 1.0);`,
  // ==================== Bloom & Glow (10) ====================
  pro_bloom: `vec3 blur = (c1 + c2 + c3 + c4) * 0.25;
    vec3 bright = max(blur - 0.18, 0.0);
    vec3 film = c0 + bright * (0.32 + 1.15 * u_effectAmount);
    return clamp(film / (1.0 + 0.28 * bright * u_effectAmount), 0.0, 1.0);`,
  halation_bloom: `vec3 blur = (c1 + c2 + c3 + c4) * 0.25;
    vec3 hi = max(blur - 0.32, 0.0);
    vec3 redGlow = hi * vec3(1.0, 0.28, 0.12);
    return clamp(c0 + redGlow * (0.4 + 1.55 * u_effectAmount), 0.0, 1.0);`,
  starburst_bloom: `vec3 rays = max(c1 - 0.36, 0.0) + max(c2 - 0.36, 0.0) + max(c3 - 0.36, 0.0) + max(c4 - 0.36, 0.0);
    vec3 core = max(c0 - 0.55, 0.0) * vec3(1.0, 0.96, 0.9);
    return clamp(c0 + (rays * 0.28 + core * 0.4) * (0.35 + 1.4 * u_effectAmount), 0.0, 1.0);`,
  dream_haze: `vec3 blur = (c0 * 0.2 + (c1 + c2 + c3 + c4) * 0.2);
    vec3 lifted = mix(c0, blur + vec3(0.055, 0.05, 0.065), 0.55 * u_effectAmount);
    vec3 screenCol = 1.0 - (1.0 - lifted) * (1.0 - max(blur - 0.15, 0.0) * 0.65 * u_effectAmount);
    return clamp(screenCol, 0.0, 1.0);`,
  dual_tone_bloom: `vec3 horiz = (max(c1 - 0.24, 0.0) + max(c2 - 0.24, 0.0)) * 0.5 * vec3(1.0, 0.68, 0.34);
    vec3 vert = (max(c3 - 0.24, 0.0) + max(c4 - 0.24, 0.0)) * 0.5 * vec3(0.32, 0.66, 1.0);
    return clamp(c0 + (horiz + vert) * (0.35 + 1.35 * u_effectAmount), 0.0, 1.0);`,
  prism_bloom: `vec3 blurR = max(c1 - 0.2, 0.0);
    vec3 blurG = max((c3 + c4) * 0.5 - 0.2, 0.0);
    vec3 blurB = max(c2 - 0.2, 0.0);
    vec3 halo = vec3(blurR.r, blurG.g, blurB.b);
    return clamp(c0 + halo * (0.35 + 1.35 * u_effectAmount), 0.0, 1.0);`,
  corona_bloom: `vec3 ring = (c1 + c2 + c3 + c4) * 0.25;
    float edge = clamp(abs(dot(ring, LUMA) - dot(c0, LUMA)) * 4.5 + max(dot(ring, LUMA) - 0.4, 0.0), 0.0, 1.0);
    vec3 corona = mix(vec3(1.0, 0.55, 0.18), vec3(1.0, 0.96, 0.85), edge);
    return clamp(c0 + corona * edge * (0.28 + 1.05 * u_effectAmount), 0.0, 1.0);`,
  soft_focus_bloom: `vec3 blur = (c0 * 0.2 + (c1 + c2 + c3 + c4) * 0.2);
    vec3 orton = 1.0 - (1.0 - c0) * (1.0 - blur * 0.88);
    return clamp(mix(c0, orton, 0.2 + 0.8 * u_effectAmount), 0.0, 1.0);`,
  golden_bloom: `vec3 blur = (c1 + c2 + c3 + c4) * 0.25;
    vec3 hi = max(blur - 0.16, 0.0);
    vec3 sun = vec3(1.0, 0.84, 0.52);
    return clamp(c0 + hi * sun * (0.3 + 1.2 * u_effectAmount), 0.0, 1.0);`,
  neon_bloom: `vec3 blur = (c1 + c2 + c3 + c4) * 0.25;
    float peak = max(blur.r, max(blur.g, blur.b));
    vec3 vivid = blur / max(peak, 0.2) * pow(clamp(peak, 1e-5, 1.0), 1.35);
    return clamp(c0 + vivid * (0.25 + 0.95 * u_effectAmount), 0.0, 1.0);`,
  // ==================== Liquid Distortion (10) ====================
  silk_melt: `float sheen = fxA * 0.12 * u_effectAmount;
    return clamp(c0 * (1.0 + sheen), 0.0, 1.0);`,
  mercury_wave: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * 14.0, (l0 - ly) * 14.0, 1.0));
    float spec = pow(max(dot(N, normalize(vec3(-0.4, 0.55, 0.72))), 1e-5), 22.0);
    float crest = smoothstep(0.2, 1.1, fxA) * 0.2 * u_effectAmount;
    return clamp(mix(c0, c0 * 0.82 + vec3(0.62, 0.68, 0.76) * 0.24 + spec * 0.55 + crest, 0.25 + 0.75 * u_effectAmount), 0.0, 1.0);`,
  swirl_fluid: `return clamp(c0 * (1.0 + 0.1 * fxA * u_effectAmount), 0.0, 1.0);`,
  honey_drip: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * 12.0, (l0 - ly) * 12.0, 1.0));
    float gloss = pow(max(dot(N, normalize(vec3(-0.35, 0.5, 0.8))), 1e-5), 18.0) * 0.36 * u_effectAmount;
    vec3 golden = c0 * mix(vec3(1.0), vec3(1.08, 0.96, 0.82), 0.35 * u_effectAmount);
    return clamp(golden + gloss + fxA * 0.08 * u_effectAmount, 0.0, 1.0);`,
  plasma_warp: `vec3 punch = mix(c0, c0 * c0 * (3.0 - 2.0 * c0) * 1.12, 0.45 * u_effectAmount);
    return clamp(punch + fxA * 0.08 * u_effectAmount, 0.0, 1.0);`,
  water_surface: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * 11.0, (l0 - ly) * 11.0, 1.0));
    float glint = pow(max(dot(N, normalize(vec3(-0.4, 0.6, 0.68))), 1e-5), 24.0) * 0.38 * u_effectAmount;
    return clamp(c0 * (1.0 + fxA * 0.12 * u_effectAmount) + glint * vec3(0.82, 0.95, 1.0), 0.0, 1.0);`,
  heat_mirage: `vec3 warm = mix(c0, c0 * vec3(1.05, 1.0, 0.94) + vec3(0.03, 0.015, 0.0), fxA * 0.4);
    return clamp(warm, 0.0, 1.0);`,
  bubble_warp: `vec3 bub = vec3(c0.r, c1.g, c2.b);
    float rim = smoothstep(0.28, 0.46, fxA) * fxB;
    vec3 irid = 0.52 + 0.48 * cos(TAU * (fxA * 2.2 + vec3(0.0, 0.33, 0.67)));
    vec2 sp = fxP - vec2(-0.14, -0.16);
    float glint = exp(-dot(sp, sp) * 28.0) * fxB * 0.48 * u_effectAmount;
    return clamp(bub + rim * irid * 0.38 * u_effectAmount + glint, 0.0, 1.0);`,
  ink_swirl: `float ridge = smoothstep(0.15, 0.85, fxA);
    return clamp(c0 * mix(0.86, 1.12, ridge * u_effectAmount), 0.0, 1.0);`,
  shock_wave: `vec3 waveCol = vec3(c0.r, c1.g, c2.b);
    float crest = pow(clamp(fxA * 0.5 + 0.5, 1e-5, 1.0), 8.0) * (0.25 + 0.75 * fxB) * 0.32 * u_effectAmount;
    return clamp(waveCol + crest * vec3(0.9, 0.96, 1.0), 0.0, 1.0);`,
  // ==================== Reflection & Refraction (10) ====================
  mirror_pool: `vec3 refl = vec3(c0.r, c1.g, c2.b);
    if (fxA < 0.5) return clamp(c0, 0.0, 1.0);
    float fresnel = mix(0.55, 0.95, fxB);
    float shimmer = pow(clamp(fxC * 0.5 + 0.5, 1e-5, 1.0), 6.0) * 0.14 * u_effectAmount;
    vec3 water = refl * mix(vec3(1.0), vec3(0.76, 0.88, 0.98), 0.42 * u_effectAmount) * (1.0 - fxB * 0.25) + shimmer;
    return clamp(mix(refl, water, fresnel), 0.0, 1.0);`,
  crystal_refract: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec2 slope = vec2(l0 - lx, l0 - ly) * (16.0 + 36.0 * u_effectAmount);
    float disp = length(slope);
    vec3 split = vec3(
      clamp(c0.r + slope.x * 0.35, 0.0, 1.0),
      c0.g,
      clamp(c0.b - slope.y * 0.35, 0.0, 1.0)
    );
    float glint = pow(clamp(disp, 1e-5, 1.0), 1.8) * 0.22 * u_effectAmount;
    return clamp(mix(c0, split + glint * vec3(0.92, 0.97, 1.0), 0.2 + 0.8 * u_effectAmount), 0.0, 1.0);`,
  fresnel_gloss: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * (12.0 + 24.0 * u_effectAmount), (l0 - ly) * (12.0 + 24.0 * u_effectAmount), 1.0));
    float fresnel = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 2.0);
    float spec = pow(max(dot(N, normalize(vec3(-0.38, 0.52, 0.76))), 1e-5), 26.0);
    vec3 coat = c0 + fresnel * mix(c0, vec3(1.0), 0.65) * 0.48 * u_effectAmount + spec * 0.62 * u_effectAmount;
    return clamp(coat, 0.0, 1.0);`,
  prism_split: `vec3 spec = vec3(0.0);
    spec += c0 * vec3(0.65, 0.12, 0.06);
    spec += c1 * vec3(0.35, 0.48, 0.04);
    spec += c2 * vec3(0.0, 0.40, 0.18);
    spec += c3 * vec3(0.0, 0.12, 0.52);
    spec += c4 * vec3(0.28, 0.0, 0.42);
    return clamp(mix(c2, spec * (1.05 + 0.15 * fxA), 0.25 + 0.75 * u_effectAmount), 0.0, 1.0);`,
  water_prism: `vec3 refr = vec3(c0.r, c1.g, c2.b);
    float caustic = pow(clamp(fxA * 0.5 + 0.5, 1e-5, 1.0), 7.0) * 0.26 * u_effectAmount;
    vec3 aqua = mix(refr, refr * vec3(0.78, 0.96, 1.08), 0.35 * u_effectAmount);
    return clamp(aqua + caustic * vec3(0.78, 0.98, 1.0), 0.0, 1.0);`,
  kaleido_mirror: `float seam = smoothstep(0.0, 3.0 * scale, fxA);
    vec3 mir = mix(c1, c0, u_effectAmount);
    float edgeGlint = (1.0 - seam) * 0.3 * u_effectAmount;
    return clamp(mir + edgeGlint * vec3(0.95, 0.97, 1.0), 0.0, 1.0);`,
  chrome_mirror: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * (14.0 + 30.0 * u_effectAmount), (l0 - ly) * (14.0 + 30.0 * u_effectAmount), 1.0));
    vec3 R = reflect(vec3(0.0, 0.0, -1.0), N);
    float env = smoothstep(-0.25, 0.35, R.y);
    vec3 sky = mix(vec3(0.08, 0.1, 0.14), vec3(0.92, 0.95, 1.0), env);
    float rim1 = pow(max(dot(N, normalize(vec3(-0.6, 0.5, 0.62))), 1e-5), 24.0);
    float rim2 = pow(max(dot(N, normalize(vec3(0.6, -0.45, 0.66))), 1e-5), 28.0);
    vec3 mirrorCol = sky * (0.45 + 0.72 * c0) + (rim1 + rim2 * 0.75) * 0.52;
    return clamp(mix(c0, mirrorCol, 0.25 + 0.75 * u_effectAmount), 0.0, 1.0);`,
  glass_sphere: `vec3 orb = vec3(c0.r, c1.g, c2.b);
    if (fxA > 1.0) return clamp(c1, 0.0, 1.0);
    vec2 sp = fxP - vec2(-0.34, -0.34);
    float spec = exp(-dot(sp, sp) * 14.0) * 0.62 * u_effectAmount;
    float fresnel = pow(clamp(1.0 - fxB, 1e-5, 1.0), 2.5) * 0.42 * u_effectAmount;
    float edge = smoothstep(0.92, 1.0, fxA) * 0.32 * u_effectAmount;
    vec3 outOrb = orb * (1.0 - edge * 0.4) + spec * vec3(1.0, 0.99, 0.97) + fresnel * vec3(0.8, 0.92, 1.0);
    return clamp(outOrb, 0.0, 1.0);`,
  diamond_lens: `vec3 disp = vec3(c0.r, c1.g, c2.b);
    float aa = max(1.0 / max(fxB, 1.0), 0.01);
    float inside = smoothstep(0.02 - aa, 0.02 + aa, fxA);
    float sparkle = pow(clamp(abs(fxP.x + fxP.y), 1e-5, 1.0), 2.2) * 0.38 * u_effectAmount;
    vec3 facet = disp * (0.94 + 0.22 * (fxP.x - fxP.y) * u_effectAmount) + sparkle * vec3(0.96, 0.99, 1.0);
    vec3 edgeCol = disp * 0.52 + vec3(0.24, 0.28, 0.34) * u_effectAmount;
    return clamp(mix(edgeCol, facet, inside), 0.0, 1.0);`,
  oil_reflection: `float l0 = dot(c0, LUMA);
    float lx = dot(c1, LUMA);
    float ly = dot(c2, LUMA);
    vec3 N = normalize(vec3((l0 - lx) * (10.0 + 24.0 * u_effectAmount), (l0 - ly) * (10.0 + 24.0 * u_effectAmount), 1.0));
    float fresnel = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 1.8);
    float phase = l0 * 2.2 + fresnel * 2.8 + fxA * 0.4;
    vec3 opal = 0.52 + 0.48 * cos(TAU * (phase + vec3(0.0, 0.33, 0.67)));
    float spec = pow(max(dot(N, normalize(vec3(-0.35, 0.55, 0.75))), 1e-5), 22.0) * 0.45 * u_effectAmount;
    vec3 outCol = mix(c0, mix(c0, opal, 0.55) + spec, (0.25 + 0.75 * fresnel) * u_effectAmount);
    return clamp(outCol, 0.0, 1.0);`,
  // ==================== Additional Lightweight Effects (15) — Pure / Palette / Blend ====================
  haze_glow: `vec3 soft = c0 * 0.16 + (c1 + c2 + c3 + c4) * 0.21;
    float luma = dot(soft, LUMA);
    vec3 tint = u_effectColorMode == 0 ? vec3(0.92, 0.90, 1.0) : (u_effectColorMode == 1 ? mix(palettePrimary(vec3(0.9, 0.9, 1.0)), vec3(1.0), 0.42) : mix(soft, vec3(0.92, 0.90, 1.0), 0.34));
    vec3 mistTint = mix(soft, tint, u_effectColorMode == 2 ? 0.34 : 0.55);
    vec3 haze = mistTint * (0.75 + 0.85 * luma) + vec3(0.11, 0.10, 0.14) * u_effectAmount;
    vec3 screenGlow = 1.0 - (1.0 - c0) * (1.0 - clamp(haze, 0.0, 1.0) * (0.42 + 0.56 * u_effectAmount));
    return clamp(mix(c0, screenGlow, 0.35 + 0.65 * u_effectAmount), 0.0, 1.0);`,
  chromatic_aberration: `vec3 split = vec3(c0.r, c1.g, c2.b);
    float edgeBoost = 1.0 + 0.18 * fxA * u_effectAmount;
    vec3 punch = clamp((split - 0.5) * (1.0 + 0.22 * u_effectAmount) + 0.5, 0.0, 1.0) * edgeBoost;
    return clamp(mix(c1, punch, 0.4 + 0.6 * u_effectAmount), 0.0, 1.0);`,
  vintage_grain: `float frameT = u_motion == 0 ? 0.0 : floor(u_time * 16.0);
    uint tSalt = uint(clamp(int(mod(frameT, 512.0)), 0, 511)) * 67u;
    float gScale = max(1.1, u_effectSize * scale * 0.22);
    float g1 = grainNoise(pixel / gScale, 29u + tSalt) - 0.5;
    float g2 = grainNoise(pixel / (gScale * 2.2) + 37.0, 61u + tSalt) - 0.5;
    float luma = dot(c0, LUMA);
    float midW = 0.55 + 0.45 * sin(clamp(luma, 0.0, 1.0) * 3.14159);
    float grainVal = (g1 * 0.68 + g2 * 0.32) * midW * (0.18 + 0.42 * u_effectAmount);
    vec3 palWash = c0 * vec3(1.04, 0.99, 0.91) + vec3(0.055, 0.042, 0.03);
    vec3 baseCol = u_effectColorMode == 0 ? vec3(luma * 1.02 + 0.06, luma * 0.96 + 0.04, luma * 0.86 + 0.025) : palWash;
    vec2 uv = (pixel - mid) / max(mid, vec2(1.0));
    float vig = 1.0 - smoothstep(0.55, 1.45, length(uv)) * 0.36 * u_effectAmount;
    return clamp(mix(c0, baseCol * vig + grainVal, u_effectColorMode == 0 ? (0.65 + 0.35 * u_effectAmount) : (0.45 + 0.55 * u_effectAmount)), 0.0, 1.0);`,
  retro_dither: `float cellSz = max(2.0, round(u_effectSize * scale * 0.44));
    ivec2 cellId = ivec2(floor(pixel / cellSz));
    float b = bayer(cellId);
    float tR = u_motion == 0 ? 0.0 : cycle(0.45);
    vec2 wp = (pixel / max(min(u_resolution.x, u_resolution.y), 1.0)) * 2.6;
    wp += 0.65 * vec2(sin(wp.y * 2.1 + tR), cos(wp.x * 1.9 - tR));
    float flowField = gradientNoise(vec3(wp * 1.35 + u_seed * 0.1, tR * 0.12)) * 0.5 + 0.5;
    float srcL = u_effectColorMode == 0 ? flowField * (0.85 + 0.3 * u_effectAmount) : clamp(dot(c0, LUMA) * 0.64 + flowField * 0.54 - 0.10, 0.0, 1.0);
    float mask = step(b, clamp(srcL, 0.0, 1.0));
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.28, 0.82, 0.48)) : vec3(0.28, 0.82, 0.48);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.10, 0.07, 0.14)) : vec3(0.10, 0.07, 0.12);
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 inkDark = u_effectColorMode == 2 ? mix(vec3(0.11, 0.07, 0.12), c0 * 0.16, 0.45) : (u_effectColorMode == 1 ? p2 * 0.16 : vec3(0.10, 0.07, 0.12));
    vec3 inkBright = u_effectColorMode == 2 ? (peak > 0.18 ? clamp(c0 / peak * 0.9 + vec3(0.04, 0.12, 0.06), 0.0, 1.0) : p1) : mix(p1, mix(p2, vec3(0.95, 0.98, 0.94), 0.4), 0.22 * u_effectAmount);
    vec3 dithered = mix(inkDark, inkBright, mask);
    return finishEffect(c0, dithered, u_effectAmount);`,
  iridescent_hologram: `float tI = fxA;
    float scaleF = max(80.0, u_effectSize * scale * 11.0);
    vec2 p = (pixel - mid) / scaleF + u_seed * 0.02;
    vec2 q = p + 0.85 * vec2(sin(p.y * 1.9 + tI), cos(p.x * 1.7 - tI));
    float w0 = sin(q.x * 2.8 + q.y * 2.1 + tI) + 0.5 * cos(q.x * 4.6 - q.y * 3.8 - tI);
    float wx = cos(q.x * 2.8 + q.y * 2.1 + tI) * 2.8 - 2.3 * sin(q.x * 4.6 - q.y * 3.8 - tI);
    float wy = cos(q.x * 2.8 + q.y * 2.1 + tI) * 2.1 + 1.9 * sin(q.x * 4.6 - q.y * 3.8 - tI);
    float l0 = dot(c0, LUMA);
    float nMix = u_effectColorMode == 2 ? 18.0 : 5.0;
    vec3 N = normalize(vec3(wx * (0.34 + 0.25 * u_effectAmount) + (l0 - dot(c1, LUMA)) * nMix, wy * (0.34 + 0.25 * u_effectAmount) + (l0 - dot(c2, LUMA)) * nMix, 1.0));
    float fresnel = pow(clamp(1.0 - max(N.z, 0.0), 1e-5, 1.0), 1.35);
    float phase = w0 * 0.5 + fresnel * 1.9 + (u_effectColorMode == 0 ? 0.0 : l0 * 1.1) + tI * 0.35;
    vec3 rainbow = 0.52 + 0.48 * cos(TAU * (phase + vec3(0.0, 0.33, 0.67)));
    if (u_effectColorMode == 1) {
      vec3 p1 = palettePrimary(vec3(0.55, 0.72, 1.0));
      vec3 p2 = paletteSecondary(p1, vec3(0.95, 0.45, 0.85));
      rainbow = mix(mix(p1, p2, clamp(0.5 + 0.5 * w0, 0.0, 1.0)), rainbow, 0.42);
    }
    float spec = pow(max(dot(N, normalize(vec3(-0.35, 0.55, 0.76))), 1e-5), 22.0);
    float body = u_effectColorMode == 0 ? (0.58 + 0.52 * (0.5 + 0.5 * w0)) : (0.48 + 0.70 * l0);
    vec3 metallic = mix(vec3(0.05, 0.06, 0.10), rainbow * body, 0.86) + spec * mix(rainbow, vec3(1.0), 0.58) * (0.65 + 0.5 * u_effectAmount);
    return finishEffect(c0, metallic, u_effectAmount);`,
  threshold: `float luma = dot(c0, LUMA);
    float pivot = mix(0.16, 0.84, (u_effectSize - 2.0) / 62.0);
    float edge = mix(0.09, 0.008, u_effectAmount);
    float bw = smoothstep(pivot - edge, pivot + edge, luma);
    vec3 outBw = vec3(bw);
    if (u_effectColorMode == 1) {
      vec3 p1 = palettePrimary(vec3(0.2, 0.2, 0.25));
      vec3 p2 = paletteSecondary(p1, vec3(0.98, 0.96, 0.94));
      outBw = mix(p1 * 0.12, mix(p2, vec3(1.0), 0.58), bw);
    }
    return finishEffect(c0, outBw, u_effectAmount);`,
  god_rays: `float tR = u_motion == 0 ? 0.0 : cycle(0.5);
    vec2 src = vec2(u_resolution.x * 0.5, -u_resolution.y * 0.08);
    vec2 rel = pixel - src;
    float dist = length(rel) / max(length(u_resolution), 1.0);
    float ang = length(rel) > 1e-4 ? atan(rel.y, rel.x) : 0.0;
    float density = mix(6.0, 22.0, (u_effectSize - 2.0) / 62.0);
    float r1 = 0.5 + 0.5 * sin(ang * density + tR);
    float r2 = 0.5 + 0.5 * sin(ang * (density * 1.9 + 1.0) - tR * 2.0);
    float shaft = pow(clamp(r1 * 0.6 + r2 * 0.4, 1e-5, 1.0), 3.2);
    float atten = exp(-dist * 1.45);
    vec3 p1 = palettePrimary(vec3(1.0, 0.90, 0.72));
    vec3 p2 = paletteSecondary(p1, vec3(0.22, 0.28, 0.45));
    vec3 baseFog = u_effectColorMode == 0 ? vec3(0.04, 0.05, 0.08) : (u_effectColorMode == 1 ? p2 * 0.10 : c0 * (1.0 - 0.55 * u_effectAmount));
    vec3 beamCol = u_effectColorMode == 0 ? vec3(1.0, 0.94, 0.78) : (u_effectColorMode == 1 ? mix(p1, vec3(1.0, 0.96, 0.90), 0.36) : mix(c0 * 1.35, vec3(1.0, 0.94, 0.78), 0.68));
    vec3 outRays = baseFog + beamCol * shaft * atten * (0.55 + 1.5 * u_effectAmount);
    return clamp(outRays, 0.0, 1.0);`,
  perlin_noise: `float pScale = max(24.0, u_effectSize * scale * 5.0);
    float tN = u_motion == 0 ? 0.0 : cycle(0.35) * 0.25;
    vec2 np = pixel / pScale + u_seed * 0.04;
    float n1 = gradientNoise(vec3(np, tN));
    float n2 = gradientNoise(vec3(np * 2.05 + 5.2, -tN));
    float n3 = gradientNoise(vec3(np * 4.1 + 9.4, tN));
    float fbm = clamp((n1 * 0.56 + n2 * 0.30 + n3 * 0.14) * (0.65 + 0.35 * u_effectAmount) + 0.5, 0.0, 1.0);
    float cloud = smoothstep(0.16, 0.84, fbm);
    vec3 p1 = palettePrimary(vec3(0.55, 0.72, 1.0));
    vec3 p2 = paletteSecondary(p1, vec3(0.16, 0.22, 0.36));
    vec3 deep = u_effectColorMode == 0 ? vec3(0.06, 0.07, 0.09) : (u_effectColorMode == 1 ? p2 * 0.14 : c0 * 0.22);
    vec3 bright = u_effectColorMode == 0 ? vec3(0.95, 0.96, 0.98) : (u_effectColorMode == 1 ? mix(p1, vec3(0.98, 0.99, 1.0), 0.28) : mix(c0 * 1.45, vec3(0.98, 0.99, 1.0), 0.42));
    return finishEffect(c0, mix(deep, bright, cloud), u_effectAmount);`,
  simplex_noise: `float sScale = max(26.0, u_effectSize * scale * 5.2);
    float tS = u_motion == 0 ? 0.0 : cycle(0.42);
    vec2 p = pixel / sScale + u_seed * 0.05 + vec2(tS * 0.18, -tS * 0.12);
    float K1 = 0.366025404;
    float K2 = 0.211324865;
    vec2 i = floor(p + (p.x + p.y) * K1);
    vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x);
    vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0 * K2;
    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec2 ga = vec2(hash1(ivec2(i), 31u), hash1(ivec2(i), 47u)) * 2.0 - 1.0;
    vec2 gb = vec2(hash1(ivec2(i + o), 31u), hash1(ivec2(i + o), 47u)) * 2.0 - 1.0;
    vec2 gc = vec2(hash1(ivec2(i + 1.0), 31u), hash1(ivec2(i + 1.0), 47u)) * 2.0 - 1.0;
    vec3 n = h * h * h * h * vec3(dot(a, ga), dot(b, gb), dot(c, gc));
    float val = smoothstep(0.14, 0.86, clamp(dot(n, vec3(52.0 + 38.0 * u_effectAmount)) * 0.5 + 0.5, 0.0, 1.0));
    vec3 p1 = palettePrimary(vec3(0.5, 0.7, 1.0));
    vec3 p2 = paletteSecondary(p1, vec3(0.15, 0.22, 0.34));
    vec3 deep = u_effectColorMode == 0 ? vec3(0.05, 0.06, 0.08) : (u_effectColorMode == 1 ? p2 * 0.12 : c0 * 0.18);
    vec3 bright = u_effectColorMode == 0 ? vec3(0.94, 0.96, 0.99) : (u_effectColorMode == 1 ? mix(p1, vec3(1.0), 0.26) : mix(c0 * 1.4, vec3(1.0), 0.32));
    return finishEffect(c0, mix(deep, bright, val), u_effectAmount);`,
  marble_texture: `float mScale = max(28.0, u_effectSize * scale * 5.8);
    float tM = u_motion == 0 ? 0.0 : cycle(0.28) * 0.18;
    vec2 mp = pixel / mScale + u_seed * 0.04;
    float n1 = gradientNoise(vec3(mp * 1.1, tM));
    float n2 = gradientNoise(vec3(mp * 2.4 + 6.3, -tM));
    float n3 = gradientNoise(vec3(mp * 4.8 + 2.1, tM));
    float turb = n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
    float s = abs(sin((mp.x * 1.65 + mp.y * 1.2 + turb * (2.6 + 1.1 * u_effectAmount)) * 3.14159));
    float vein = pow(max(1.0 - s, 1e-5), 3.4 + 2.2 * u_effectAmount);
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.28, 0.34, 0.42)) : vec3(0.18, 0.2, 0.24);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.95, 0.94, 0.91)) : vec3(0.95, 0.94, 0.91);
    vec3 baseStone = u_effectColorMode == 2 ? mix(c0 * 0.92 + vec3(0.18), vec3(0.95, 0.94, 0.92), 0.42) : (u_effectColorMode == 1 ? mix(vec3(0.96, 0.95, 0.93), p2, 0.24) : vec3(0.95, 0.94, 0.91));
    vec3 darkVein = u_effectColorMode == 2 ? mix(c0 * 0.12, vec3(0.06, 0.07, 0.09), 0.5) : (u_effectColorMode == 1 ? p1 * 0.42 : vec3(0.10, 0.11, 0.13));
    vec3 marble = mix(baseStone, darkVein, smoothstep(0.16, 0.84, vein));
    return finishEffect(c0, marble, u_effectAmount);`,
  wood_grain: `float wScale = max(26.0, u_effectSize * scale * 4.5);
    vec2 wp = (pixel - mid) / wScale + u_seed * 0.03;
    float warp = gradientNoise(vec3(wp * 0.45, 3.7)) * 1.45 + gradientNoise(vec3(wp * 1.1, 8.1)) * 0.45;
    float distRing = length(wp * vec2(1.0, 0.28)) * 5.8 + warp;
    float ring = sin(distRing * TAU) * 0.5 + 0.5;
    float fiber = pow(max(ring, 1e-5), 0.55 + 0.35 * (1.0 - u_effectAmount));
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.68, 0.45, 0.25)) : vec3(0.68, 0.45, 0.25);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.26, 0.14, 0.07)) : vec3(0.22, 0.12, 0.05);
    vec3 darkBark = u_effectColorMode == 2 ? mix(c0 * 0.24, vec3(0.24, 0.13, 0.06), 0.65) : (u_effectColorMode == 1 ? p2 * 0.28 : vec3(0.22, 0.12, 0.05));
    vec3 lightWood = u_effectColorMode == 2 ? mix(c0 * 0.85, vec3(0.76, 0.54, 0.34), 0.68) : (u_effectColorMode == 1 ? mix(p1 * 0.88, vec3(0.90, 0.84, 0.76), 0.22) : vec3(0.78, 0.55, 0.33));
    vec3 timber = mix(darkBark, lightWood, fiber);
    return finishEffect(c0, timber, u_effectAmount);`,
  sepia_tone: `float luma = dot(c0, LUMA);
    vec3 sepia = u_effectColorMode == 0 ? vec3(luma) * vec3(1.12, 0.94, 0.70) : vec3(
      dot(c0, vec3(0.393, 0.769, 0.189)),
      dot(c0, vec3(0.349, 0.686, 0.168)),
      dot(c0, vec3(0.272, 0.534, 0.131))
    );
    float contrast = mix(0.95, 1.65, (u_effectSize - 2.0) / 62.0);
    sepia = clamp((sepia - 0.5) * contrast + 0.52, 0.04, 0.98) * vec3(1.06, 0.95, 0.78);
    if (u_effectColorMode == 1) {
      vec3 p1 = palettePrimary(vec3(0.9, 0.75, 0.55));
      sepia = mix(sepia, sepia * (0.45 + 0.85 * p1), 0.58);
    }
    vec2 uv = (pixel - mid) / max(mid, vec2(1.0));
    float vig = 1.0 - smoothstep(0.45, 1.38, length(uv)) * (0.28 + 0.34 * u_effectAmount);
    return finishEffect(c0, sepia * vig, u_effectAmount);`,
  matrix_rain: `float cellPx = max(10.0, u_effectSize * scale * 1.1);
    vec2 gUv = pixel / cellPx;
    float col = floor(gUv.x);
    float colRnd = hash1(ivec2(int(col), 17), 701u);
    float spd = 1.0 + floor(colRnd * 3.0);
    float tR = u_motion == 0 ? 0.0 : cycle(0.95) * spd;
    float row = floor(gUv.y - tR * 2.2);
    vec2 f = fract(gUv);
    float trailPos = fract((gUv.y * 0.065) - tR * 0.16 + colRnd);
    float trail = pow(max(1.0 - trailPos, 1e-5), 2.8);
    float head = smoothstep(0.065, 0.0, trailPos);
    float gRnd = hash1(ivec2(int(col), int(row)), 811u);
    float barH = step(0.18, f.y) * step(f.y, 0.82);
    float barW = step(0.16, f.x) * step(f.x, 0.84);
    float glyphPat = step(0.32, fract(gRnd * 3.7 + f.x * 2.1)) * step(0.25, fract(gRnd * 5.3 + f.y * 2.6));
    float active = barW * barH * max(glyphPat, head) * step(0.18, gRnd);
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.04, 0.96, 0.44)) : vec3(0.04, 0.96, 0.44);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.88, 1.0, 0.92)) : vec3(0.88, 1.0, 0.92);
    vec3 neonCol = u_effectColorMode == 2 ? mix(p1, c0 + vec3(0.05, 0.85, 0.38), 0.32) : p1;
    vec3 headWhite = mix(p2, vec3(1.0), 0.55);
    vec3 colRgb = mix(neonCol * (0.18 + (0.85 + 0.55 * u_effectAmount) * trail), headWhite * 1.25, head);
    vec3 bg = u_effectColorMode == 2 ? c0 * 0.08 + vec3(0.0, 0.02, 0.01) : vec3(0.01, 0.022, 0.014);
    return finishEffect(c0, mix(bg, colRgb, active * clamp(trail * 1.2 + head, 0.0, 1.0)), u_effectAmount);`,
  circuit_trace: `float tilePx = max(22.0, u_effectSize * scale * 2.4);
    vec2 uv = pixel / tilePx;
    ivec2 cid = ivec2(floor(uv));
    vec2 f = fract(uv) - 0.5;
    float r = hash1(cid, 907u);
    float lineW = 0.075;
    float trace = 0.0;
    if (r < 0.33) trace = 1.0 - smoothstep(lineW, lineW + 0.035, abs(f.x));
    else if (r < 0.66) trace = 1.0 - smoothstep(lineW, lineW + 0.035, abs(f.y));
    else trace = 1.0 - smoothstep(lineW, lineW + 0.035, min(abs(f.x - f.y), abs(f.x + f.y)));
    float padOuter = 1.0 - smoothstep(0.16, 0.2, length(f));
    float padHole = smoothstep(0.07, 0.1, length(f));
    float via = padOuter * padHole * step(0.42, fract(r * 7.3));
    float tP = u_motion == 0 ? 0.0 : cycle(1.1);
    float pulse = pow(max(0.5 + 0.5 * sin((float(cid.x) + float(cid.y)) * 0.75 - tP * 2.0), 1e-5), 3.0);
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.12, 0.92, 1.0)) : vec3(0.12, 0.92, 1.0);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.02, 0.08, 0.14)) : vec3(0.12, 0.92, 1.0);
    vec3 board = u_effectColorMode == 2 ? c0 * 0.09 + vec3(0.01, 0.03, 0.045) : (u_effectColorMode == 1 ? p2 * 0.09 : vec3(0.016, 0.032, 0.048));
    vec3 traceCol = (u_effectColorMode == 2 ? mix(c0 * 1.4, p1, 0.65) : mix(p1, p2, via * 0.65)) * (0.55 + (0.65 + 0.6 * u_effectAmount) * pulse);
    vec3 lit = mix(board, traceCol, clamp(trace * 0.88 + via * 1.15, 0.0, 1.0));
    return finishEffect(c0, lit, u_effectAmount);`,
  hologram_projection: `vec3 split = vec3(c0.r, c1.g, c2.b);
    float pitch = max(3.0, u_effectSize * scale * 0.42);
    float scan = 0.42 + 0.58 * sin(pixel.y / pitch * TAU + fxA * 4.0);
    float flicker = 0.88 + 0.12 * sin(fxA * 9.0);
    float luma = dot(split, LUMA);
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.28, 0.94, 1.0)) : vec3(0.28, 0.94, 1.0);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.88, 1.0, 1.0)) : vec3(0.88, 1.0, 1.0);
    vec3 holoTone = mix(p1 * 0.12, mix(p1, p2, 0.4), clamp(luma * 1.35 + 0.15, 0.0, 1.0));
    float sweepY = fract((pixel.y / max(u_resolution.y, 1.0)) - fxA * 0.1591549);
    float sweep = exp(-pow(max(abs(sweepY - 0.5), 1e-5), 2.0) * 90.0);
    vec3 holo = holoTone * scan * flicker * (0.85 + 0.45 * u_effectAmount) + sweep * mix(p2, vec3(1.0), 0.55) * 0.62;
    return u_effectColorMode == 2 ? clamp(mix(c1, holo, 0.4 + 0.6 * u_effectAmount), 0.0, 1.0) : clamp(holo, 0.0, 1.0);`,
  // ==================== Signature Visual Pack (10 — Pure / Dynamic 2-Tone Palette / Blend) ====================
  liquid_silk: `float sScale = max(48.0, u_effectSize * scale * 10.5);
    float tS = u_motion == 0 ? 0.0 : cycle(0.45);
    vec2 p = (pixel - mid) / sScale + u_seed * 0.03;
    vec2 q = vec2(
      gradientNoise(vec3(p * 1.05, tS * 0.25)),
      gradientNoise(vec3(p * 1.05 + vec2(4.2, 2.7), -tS * 0.25))
    );
    vec2 r = vec2(
      gradientNoise(vec3(p * 1.6 + q * 1.85 + vec2(1.7, 9.2), tS * 0.2)),
      gradientNoise(vec3(p * 1.6 + q * 1.85 + vec2(8.3, 2.8), -tS * 0.2))
    );
    float ridge = sin(length(r) * 3.8 + q.x * 2.4 + q.y * 1.8);
    float crest = pow(max(ridge * 0.5 + 0.5, 1e-5), 2.4 + 0.9 * u_effectAmount);
    float sheen = pow(max(0.5 + 0.5 * cos(r.x * 4.2 - r.y * 3.2), 1e-5), 4.6);
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 pureBlue = vec3(0.22, 0.24, 1.0);
    vec3 p1 = palettePrimary(pureBlue);
    vec3 p2 = paletteSecondary(p1, p1);
    vec3 palSilk = mix(p1, p2, smoothstep(0.15, 0.85, dot(c0, LUMA)));
    vec3 tint = u_effectColorMode == 0 ? pureBlue : (u_effectColorMode == 1 ? palSilk : (peak > 0.08 ? c0 / peak : pureBlue));
    vec3 darkVelvet = tint * 0.04;
    vec3 midFold = tint * (0.50 + 0.34 * u_effectAmount);
    vec3 specRidge = mix(tint, vec3(0.96, 0.97, 1.0), 0.36);
    vec3 silk = mix(darkVelvet, midFold, crest) + specRidge * sheen * (0.35 + 0.72 * u_effectAmount) * (0.4 + 0.6 * crest);
    return finishEffect(c0, silk, u_effectAmount);`,
  cellular_web: `float cScale = max(42.0, u_effectSize * scale * 8.5);
    float tC = u_motion == 0 ? 0.0 : cycle(0.32);
    vec2 p = pixel / cScale + u_seed * 0.03;
    vec2 warp = vec2(
      gradientNoise(vec3(p * 1.4, tC * 0.2)),
      gradientNoise(vec3(p * 1.4 + 5.7, -tC * 0.2))
    ) * 0.36;
    vec4 v = voronoiCell(p + warp);
    float crease = smoothstep(0.0, 0.24, v.w);
    float dome = pow(max(crease, 1e-5), 0.52);
    float veinSharp = pow(max(1.0 - crease, 1e-5), 2.1 + 1.0 * (1.0 - u_effectAmount));
    float micro = 0.93 + 0.07 * gradientNoise(vec3(p * 5.0 + warp * 2.0, 0.0));
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 pureRed = vec3(1.0, 0.08, 0.08);
    vec3 p1 = palettePrimary(pureRed);
    vec3 p2 = paletteSecondary(p1, vec3(1.0));
    vec3 hue = u_effectColorMode == 0 ? pureRed : (u_effectColorMode == 1 ? p1 : (peak > 0.08 ? c0 / peak : pureRed));
    vec3 cushionTint = u_effectColorMode == 1 ? mix(vec3(1.0), p2, 0.16) : mix(vec3(1.0), hue, 0.10);
    vec3 cushionCol = cushionTint * (0.87 + 0.13 * dome) * micro;
    vec3 cellRgb = mix(cushionCol, hue, clamp(veinSharp * (0.85 + 0.65 * u_effectAmount), 0.0, 1.0));
    return finishEffect(c0, cellRgb, u_effectAmount);`,
  organic_islands: `float oScale = max(46.0, u_effectSize * scale * 9.5);
    float tO = u_motion == 0 ? 0.0 : cycle(0.28);
    vec2 p = pixel / oScale + u_seed * 0.04;
    vec2 w = vec2(
      gradientNoise(vec3(p * 1.2, tO * 0.2)),
      gradientNoise(vec3(p * 1.2 + 8.4, -tO * 0.2))
    ) * 0.65;
    float field = gradientNoise(vec3(p * 1.7 + w, tO * 0.18)) * 0.5 + 0.5;
    float bias = u_effectColorMode == 2 ? (dot(c0, LUMA) - 0.5) * 0.28 : (u_effectAmount - 0.5) * 0.18;
    float cut = smoothstep(0.495, 0.508, field + bias);
    vec3 pureCobalt = vec3(0.11, 0.39, 0.86);
    vec3 p1 = palettePrimary(pureCobalt);
    vec3 p2 = paletteSecondary(p1, vec3(0.90, 0.96, 1.0));
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 baseCol = u_effectColorMode == 0 ? pureCobalt : (u_effectColorMode == 1 ? p1 * 0.92 : (peak > 0.1 ? clamp(c0 * 1.08, 0.0, 1.0) : pureCobalt));
    vec3 islandCol = u_effectColorMode == 1 ? mix(p2, vec3(0.96, 0.98, 1.0), 0.62) : mix(baseCol, vec3(0.90, 0.96, 1.0), 0.86);
    return finishEffect(c0, mix(baseCol, islandCol, cut), u_effectAmount);`,
  slit_ribbons: `float bandH = max(24.0, u_effectSize * scale * 4.8);
    float rowId = floor(pixel.y / bandH);
    float fy = fract(pixel.y / bandH);
    float rowRnd = hash1(ivec2(int(rowId), 11), 223u + u_grainSeed);
    float shift = (rowRnd - 0.5) * (0.9 + 1.2 * u_effectAmount);
    float tR = u_motion == 0 ? 0.0 : cycle(0.45);
    float nx = pixel.x / max(u_resolution.x, 1.0);
    float silkFold = sin((nx * 6.5 + shift * 2.4 + tR) * 1.4 + sin(fy * 3.14159 + shift) * 0.8);
    float glow = pow(max(silkFold * 0.5 + 0.5, 1e-5), 2.1);
    float bevel = smoothstep(0.0, 0.08, fy) * smoothstep(1.0, 0.9, fy);
    float seam = smoothstep(0.015, 0.055, min(fy, 1.0 - fy));
    vec3 pureAmber = vec3(0.94, 0.36, 0.10);
    vec3 p1 = palettePrimary(pureAmber);
    vec3 p2 = paletteSecondary(p1, vec3(0.68, 0.14, 0.24));
    vec3 sampleBand = u_effectColorMode == 2 ? gradientAt(vec2(pixel.x + shift * u_resolution.x * 0.22, (rowId + 0.5) * bandH)) : (u_effectColorMode == 1 ? mix(p1, p2, clamp(dot(c0, LUMA) * 0.65 + rowRnd * 0.45, 0.0, 1.0)) : mix(pureAmber, vec3(0.68, 0.14, 0.24), clamp(hash1(ivec2(int(rowId), 3), 107u) * 0.8, 0.0, 1.0)));
    vec3 shadowCol = sampleBand * 0.12;
    vec3 highCol = mix(sampleBand * 1.38, vec3(1.0, 0.92, 0.84), 0.40);
    vec3 ribbon = mix(shadowCol, highCol, glow) * (0.85 + 0.15 * bevel) * mix(0.18, 1.0, seam);
    return finishEffect(c0, ribbon, u_effectAmount);`,
  tile_refract: `float tileW = max(36.0, u_effectSize * scale * 5.8);
    float tileH = tileW * 0.86;
    vec2 g = vec2(pixel.x / tileW, pixel.y / tileH);
    ivec2 tid = ivec2(floor(g));
    vec2 f = fract(g);
    vec2 jitter = (hash2(tid, 541u + u_grainSeed) - 0.5) * tileW * 0.85 * u_effectAmount;
    vec2 refrPx = pixel + jitter + (f - 0.5) * tileW * 0.18 * u_effectAmount;
    vec3 tiled = gradientAt(refrPx);
    float tl = dot(tiled, LUMA);
    if (u_effectColorMode == 0) {
      tiled = mix(vec3(0.08, 0.10, 0.14), vec3(0.90, 0.93, 0.97), clamp(tl * 1.25, 0.0, 1.0));
    } else if (u_effectColorMode == 1) {
      vec3 p1 = palettePrimary(vec3(0.32, 0.62, 1.0));
      vec3 p2 = paletteSecondary(p1, vec3(0.96, 0.98, 1.0));
      tiled = mix(p1 * 0.10, mix(p1, p2, clamp(tl * 1.15, 0.0, 1.0)), clamp(tl * 1.25 + 0.12, 0.0, 1.0));
    }
    float edgeDist = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    float seam = smoothstep(0.0, 0.032, edgeDist);
    float innerSheen = (1.0 - f.x) * 0.10 + (1.0 - f.y) * 0.10;
    vec3 outTile = tiled * (0.94 + innerSheen * u_effectAmount) * mix(0.58, 1.0, seam);
    return finishEffect(c0, outTile, u_effectAmount);`,
  pleat_fins: `float pScale = max(14.0, u_effectSize * scale * 2.2);
    float tP = u_motion == 0 ? 0.0 : cycle(0.55);
    vec2 rot = vec2(pixel.x * 0.88 - pixel.y * 0.47, pixel.x * 0.47 + pixel.y * 0.88);
    float wobble = sin(rot.y / max(pScale * 4.2, 1.0) + tP + u_seed.x * 0.05) * 0.9;
    float wave = sin(rot.x / pScale * TAU + wobble * 3.2);
    float fin = pow(max(wave * 0.5 + 0.5, 1e-5), 2.1 + 0.9 * u_effectAmount);
    float rim = pow(max(abs(cos(rot.x / pScale * TAU + wobble * 3.2)), 1e-5), 5.0);
    vec3 pureBlue = vec3(0.20, 0.46, 1.0);
    vec3 p1 = palettePrimary(pureBlue);
    vec3 p2 = paletteSecondary(p1, p1);
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 tint = u_effectColorMode == 0 ? pureBlue : (u_effectColorMode == 1 ? mix(p1, p2, clamp(dot(c0, LUMA) * 0.95, 0.0, 1.0)) : (peak > 0.08 ? c0 / peak : pureBlue));
    vec3 pleat = tint * (0.02 + 0.96 * fin) + mix(tint, vec3(0.92, 0.96, 1.0), 0.50) * rim * (0.28 + 0.25 * u_effectAmount);
    return finishEffect(c0, pleat, u_effectAmount);`,
  editorial_halftone: `float spacing = max(6.0, u_effectSize * scale * 0.9);
    vec2 g = HALFTONE_ROTATION * pixel / spacing;
    vec2 cid = floor(g) + 0.5;
    vec2 f = g - cid;
    vec2 sampleP = transpose(HALFTONE_ROTATION) * cid * spacing;
    float tH = u_motion == 0 ? 0.0 : cycle(0.32);
    float organic = gradientNoise(vec3(sampleP / max(min(u_resolution.x, u_resolution.y) * 0.28, 1.0) + u_seed * 0.03, tH * 0.2)) * 0.5 + 0.5;
    float density = u_effectColorMode == 0 ? clamp(organic * 1.15 - 0.08, 0.0, 1.0) : clamp(1.0 - (dot(gradientAt(sampleP), LUMA) * 0.55 + organic * 0.62 - 0.14), 0.0, 1.0);
    float rad = sqrt(density) * mix(0.36, 0.72, u_effectAmount);
    float aa = max(0.85 / spacing, 0.03);
    float dotMask = 1.0 - smoothstep(rad - aa, rad + aa, length(f));
    vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.10, 0.10, 0.12)) : vec3(0.075, 0.075, 0.085);
    vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(0.955, 0.935, 0.895)) : vec3(0.955, 0.935, 0.895);
    vec3 paper = u_effectColorMode == 1 ? mix(vec3(0.96, 0.94, 0.91), p2, 0.18) : vec3(0.955, 0.935, 0.895);
    vec3 ink = u_effectColorMode == 1 ? p1 * 0.58 : vec3(0.075, 0.075, 0.085);
    return finishEffect(c0, mix(paper, ink, dotMask), u_effectAmount);`,
  aurora_pillars: `float bars = max(5.0, round(mix(5.0, 15.0, (u_effectSize - 2.0) / 62.0)));
    vec2 uv = pixel / max(u_resolution, vec2(1.0));
    float barIdx = floor(uv.x * bars);
    float barFx = fract(uv.x * bars);
    float normX = abs((barIdx + 0.5) / bars - 0.5) * 2.0;
    float tA = u_motion == 0 ? 0.0 : cycle(0.65);
    float archHeight = 1.0 - normX * normX * 0.82 + 0.08 * sin(barIdx * 1.4 + tA + u_seed.x * 0.06);
    float vRise = clamp((uv.y - (1.0 - archHeight)) / max(archHeight, 0.2), 0.0, 1.0);
    float vFade = smoothstep(0.0, 0.88, vRise);
    float seam = smoothstep(0.0, 0.035, min(barFx, 1.0 - barFx));
    vec3 p1 = palettePrimary(vec3(0.96, 0.48, 0.72));
    vec3 p2 = paletteSecondary(p1, vec3(0.06, 0.22, 0.92));
    vec3 topCol = u_effectColorMode == 0 ? vec3(0.06, 0.22, 0.92) : (u_effectColorMode == 1 ? p2 * 0.48 : mix(vec3(0.08, 0.24, 0.92), c0, 0.3));
    vec3 midCol = u_effectColorMode == 0 ? vec3(0.96, 0.50, 0.72) : (u_effectColorMode == 1 ? p1 : mix(vec3(0.96, 0.52, 0.72), c0, 0.45));
    vec3 botCol = u_effectColorMode == 0 ? vec3(1.0, 0.95, 0.92) : (u_effectColorMode == 1 ? mix(p1, vec3(1.0, 0.97, 0.94), 0.80) : mix(vec3(1.0, 0.95, 0.92), c0 + vec3(0.45, 0.3, 0.35), 0.35));
    vec3 barCol = mix(topCol, midCol, smoothstep(0.28, 0.68, vRise));
    barCol = mix(barCol, botCol, smoothstep(0.68, 1.0, vRise));
    float g = (grainNoise(pixel * 0.9, 137u) - 0.5) * 0.095 * u_effectAmount;
    vec3 finalBar = barCol * vFade * mix(0.56, 1.0, seam) + g;
    return finishEffect(c0, finalBar, u_effectAmount);`,
  wave_particles: `float pitch = max(8.0, u_effectSize * scale * 0.95);
    float tW = u_motion == 0 ? 0.0 : cycle(0.55);
    vec2 uvN = (pixel - mid) / max(min(u_resolution.x, u_resolution.y), 1.0);
    float warpA = sin(uvN.y * 5.2 + tW + u_seed.x * 0.05) * 0.085 + sin(uvN.x * 4.4 - tW) * 0.045;
    float warpB = cos(uvN.x * 4.8 + tW + u_seed.y * 0.05) * 0.085 - cos(uvN.y * 4.2 + tW) * 0.045;
    vec2 wPx = pixel + vec2(warpA, warpB) * min(u_resolution.x, u_resolution.y);
    vec2 g = wPx / pitch;
    vec2 f = fract(g) - 0.5;
    float waveBright = smoothstep(0.05, 0.95, 0.5 + 0.5 * sin(uvN.x * 5.5 + uvN.y * 3.8 + tW) * cos(uvN.y * 4.2 - tW));
    float dotR = mix(0.16, 0.34, waveBright * (0.65 + 0.35 * u_effectAmount));
    float dotMask = 1.0 - smoothstep(dotR - 0.08, dotR + 0.08, length(f));
    vec3 pureCyan = vec3(0.06, 0.72, 1.0);
    vec3 p1 = palettePrimary(pureCyan);
    vec3 p2 = paletteSecondary(p1, vec3(0.72, 0.97, 1.0));
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 tint = u_effectColorMode == 0 ? pureCyan : (u_effectColorMode == 1 ? mix(p1, p2, smoothstep(0.15, 0.85, dot(c0, LUMA))) : (peak > 0.08 ? c0 / peak : pureCyan));
    vec3 bg = tint * 0.04 + vec3(0.005, 0.015, 0.032);
    vec3 ptCol = mix(tint * 0.80, mix(p2, vec3(0.95, 0.99, 1.0), 0.55), waveBright * 0.65);
    vec3 outPts = bg + ptCol * dotMask * (0.45 + 0.95 * waveBright * (0.55 + 0.45 * u_effectAmount));
    return finishEffect(c0, outPts, u_effectAmount);`,
  fluted_ember: `float fluteW = max(18.0, u_effectSize * scale * 2.8);
    float fx = fract(pixel.x / fluteW);
    float fluteId = floor(pixel.x / fluteW);
    float u = fx * 2.0 - 1.0;
    float lensX = u * abs(u) * 0.42 * fluteW * u_effectAmount;
    vec3 sc = vec3(0.0);
    if (u_effectColorMode == 2) {
      sc = gradientAt(vec2((fluteId + 0.5) * fluteW + lensX, pixel.y));
    } else {
      float vy = clamp((pixel.y / max(u_resolution.y, 1.0)) + u * 0.06 + 0.08 * sin(fluteId * 0.9 + u_seed.x * 0.05), 0.0, 1.0);
      vec3 p1 = u_effectColorMode == 1 ? palettePrimary(vec3(0.95, 0.42, 0.14)) : vec3(0.95, 0.42, 0.14);
      vec3 p2 = u_effectColorMode == 1 ? paletteSecondary(p1, vec3(1.0, 0.90, 0.72)) : vec3(1.0, 0.90, 0.72);
      vec3 darkBase = u_effectColorMode == 1 ? p1 * 0.10 : vec3(0.10, 0.04, 0.03);
      vec3 warmHigh = mix(p2, vec3(1.0, 0.94, 0.86), 0.42);
      sc = mix(darkBase, p1, smoothstep(0.08, 0.58, vy));
      sc = mix(sc, warmHigh, smoothstep(0.55, 0.95, vy));
    }
    float bevel = pow(max(1.0 - abs(u + 0.25), 1e-5), 2.2) * 0.36;
    float groove = smoothstep(0.0, 0.065, min(fx, 1.0 - fx));
    float edgeDark = 1.0 - smoothstep(0.65, 0.98, abs(u)) * 0.56;
    float g = (grainNoise(pixel * 0.85, 293u) - 0.5) * 0.08 * u_effectAmount;
    vec3 fluted = sc * (0.86 + 0.42 * bevel) * edgeDark * mix(0.22, 1.0, groove) + bevel * vec3(1.0, 0.92, 0.80) * 0.28 + g;
    return finishEffect(c0, fluted, u_effectAmount);`,
};

const EFFECT_TAPS: Partial<Record<Effect, number>> = {
  reeded: 3,
  prism: 3,
  frosted: 5,
  risograph: 3,
  contour: 3,
  bloom: 5,
  kaleido: 2,
  glitch: 3,
  emboss: 3,
  chrome: 3,
  iridescent: 3,
  anamorphic: 5,
  film_grain: 3,
  thermal: 3,
  crt: 3,
  watercolor: 5,
  glass_block: 3,
  satin: 3,
  // Glass Collection
  frosted_prism: 3,
  liquid_glass: 3,
  bevel_mosaic: 3,
  dichroic_pane: 3,
  lens_array: 3,
  smoked_glass: 3,
  ribbed_cylinder: 3,
  rain_glass: 3,
  crystal_facet: 3,
  // Glow Collection
  neon_edge: 3,
  aurora_halo: 3,
  soft_aura: 5,
  rim_light: 3,
  core_ember: 3,
  cyber_cyan: 5,
  prism_glow: 5,
  silk_glow: 3,
  laser_glow: 5,
  velvet_glow: 3,
  // Bloom & Glow
  pro_bloom: 5,
  halation_bloom: 5,
  starburst_bloom: 5,
  dream_haze: 5,
  dual_tone_bloom: 5,
  prism_bloom: 5,
  corona_bloom: 5,
  soft_focus_bloom: 5,
  golden_bloom: 5,
  neon_bloom: 5,
  // Liquid Distortion
  mercury_wave: 3,
  honey_drip: 3,
  water_surface: 3,
  bubble_warp: 3,
  shock_wave: 3,
  // Reflection & Refraction
  mirror_pool: 3,
  crystal_refract: 3,
  fresnel_gloss: 3,
  prism_split: 5,
  water_prism: 3,
  kaleido_mirror: 2,
  chrome_mirror: 3,
  glass_sphere: 3,
  diamond_lens: 3,
  oil_reflection: 3,
  haze_glow: 5,
  chromatic_aberration: 3,
  iridescent_hologram: 3,
  hologram_projection: 3,
};

function applyEffectSpecialized(effect: Effect): string {
  if (effect === "none") {
    return `vec3 applyEffect(vec2 pixel) {\n  return gradientAt(pixel);\n}\n\n`;
  }
  const phaseA = EFFECT_PHASE_A[effect] ?? "";
  const phaseC = EFFECT_PHASE_C[effect] ?? "return c0;";
  const taps = EFFECT_TAPS[effect] ?? 1;
  const tapLines = Array.from({ length: taps }, (_, i) => `  vec3 c${i} = gradientAt(sp${i});`).join("\n");
  return `vec3 applyEffect(vec2 pixel) {
  float scale = max(0.01, min(u_resolution.x, u_resolution.y) / 1080.0);
  vec2 mid = u_resolution * 0.5;
  float cell = 1.0;
  vec2 id = vec2(0.0);
  vec2 grid = vec2(0.0);
  float rib = 1.0;
  float across = 0.0;
  vec2 sp0 = pixel;
  vec2 sp1 = pixel;
  vec2 sp2 = pixel;
  vec2 sp3 = pixel;
  vec2 sp4 = pixel;
  int tapCount = ${taps};
  float fxA = 0.0;
  float fxB = 0.0;
  float fxC = 0.0;
  vec2 fxP = vec2(0.0);
  vec4 fxV = vec4(0.0);

  {
    ${phaseA}
  }

${tapLines}

  {
    ${phaseC}
  }
  return c0;
}

`;
}

function applyEffectUber(): string {
  const phaseACases = EFFECTS.filter((e) => EFFECT_PHASE_A[e])
    .map((e) => `    case ${effectConst(e)}: {\n      ${EFFECT_PHASE_A[e]}\n    } break;`)
    .join("\n");
  const phaseCCases = EFFECTS.filter((e) => EFFECT_PHASE_C[e])
    .map((e) => `    case ${effectConst(e)}: {\n      ${EFFECT_PHASE_C[e]}\n    }`)
    .join("\n");

  return `vec3 applyEffect(vec2 pixel) {
  float scale = max(0.01, min(u_resolution.x, u_resolution.y) / 1080.0);
  vec2 mid = u_resolution * 0.5;
  float cell = 1.0;
  vec2 id = vec2(0.0);
  vec2 grid = vec2(0.0);
  float rib = 1.0;
  float across = 0.0;
  vec2 sp0 = pixel;
  vec2 sp1 = pixel;
  vec2 sp2 = pixel;
  vec2 sp3 = pixel;
  vec2 sp4 = pixel;
  int tapCount = 1;
  float fxA = 0.0;
  float fxB = 0.0;
  float fxC = 0.0;
  vec2 fxP = vec2(0.0);
  vec4 fxV = vec4(0.0);

  switch (u_effect) {
${phaseACases}
    default: break;
  }

  vec3 c0 = vec3(0.0);
  vec3 c1 = vec3(0.0);
  vec3 c2 = vec3(0.0);
  vec3 c3 = vec3(0.0);
  vec3 c4 = vec3(0.0);
  for (int tap = 0; tap < 5; tap++) {
    if (tap >= tapCount) break;
    vec2 tp = sp0;
    if (tap == 1) tp = sp1;
    else if (tap == 2) tp = sp2;
    else if (tap == 3) tp = sp3;
    else if (tap == 4) tp = sp4;
    vec3 tc = gradientAt(tp);
    if (tap == 0) c0 = tc;
    else if (tap == 1) c1 = tc;
    else if (tap == 2) c2 = tc;
    else if (tap == 3) c3 = tc;
    else c4 = tc;
  }

  switch (u_effect) {
${phaseCCases}
    default: return c0;
  }
}

`;
}

export function fragmentShader(motion?: Motion, effect?: Effect): string {
  const includeGlyphs = !effect || effect === "ascii";
  const helpers = effect === "none" ? "" : EFFECT_HELPERS;
  const body = effect ? applyEffectSpecialized(effect) : applyEffectUber();
  return (
    head() +
    uniforms() +
    `out vec4 outColor;\n\n` +
    constants(glyphCodes(), includeGlyphs) +
    hashes() +
    noise(motion) +
    grain() +
    gradient(motion) +
    helpers +
    body +
    effectMain()
  );
}

export function cellShader(motion?: Motion): string {
  return (
    head() +
    uniforms() +
    `out uvec4 outCell;\n\n` +
    constants(glyphCodes(), false) +
    hashes() +
    noise(motion) +
    gradient(motion) +
    `void main() {
  float scale = min(u_resolution.x, u_resolution.y) / 1080.0;
  float cell = u_effect == EFFECT_ASCII ? max(7.0, u_effectSize * scale) : max(1.0, round(u_effectSize * scale));
  vec2 id = floor(gl_FragCoord.xy);
  outCell = uvec4(floatBitsToUint(gradientAt((id + 0.5) * cell)), 0u);
}
`
  );
}

export function compositeShader(): string {
  return (
    head() +
    uniforms() +
    `uniform highp usampler2D u_cells;\n\nout vec4 outColor;\n\n` +
    constants(glyphCodes(), true) +
    hashes() +
    grain() +
    `vec3 cellAt(vec2 id) {
  return uintBitsToFloat(texelFetch(u_cells, ivec2(id), 0).rgb);
}

vec3 applyEffect(vec2 pixel) {
  float scale = min(u_resolution.x, u_resolution.y) / 1080.0;

  if (u_effect == EFFECT_DITHER) {
    float cell = max(1.0, round(u_effectSize * scale));
    vec2 id = floor(pixel / cell);
    vec3 color = cellAt(id);
    float steps = floor(mix(1.0, 7.0, u_effectAmount) + 0.5);
    return floor(color * steps + bayer(ivec2(id))) / steps;
  }

  if (u_effect == EFFECT_ASCII) {
    float cell = max(7.0, u_effectSize * scale);
    vec2 id = floor(pixel / cell);
    vec3 color = cellAt(id);
    float peak = max(color.r, max(color.g, color.b));
    float brightness = pow(clamp(mix(dot(color, LUMA), peak, 0.5), 1e-5, 0.999), 0.75);
    int index = int(floor(brightness * float(GLYPH_COUNT + 1)));
    if (index == 0) return vec3(0.0);
    int glyph = GLYPHS[index - 1];
    float footprint = 7.0 / cell;
    vec2 low = fract(pixel / cell) * 7.0 - 1.0 - 0.5 * footprint;
    ivec2 texel = ivec2(floor(low));
    vec2 spill = clamp((low + footprint - vec2(texel) - 1.0) / footprint, 0.0, 1.0);
    float lit = mix(
      mix(glyphBit(glyph, texel), glyphBit(glyph, texel + ivec2(1, 0)), spill.x),
      mix(glyphBit(glyph, texel + ivec2(0, 1)), glyphBit(glyph, texel + ivec2(1, 1)), spill.x),
      spill.y);
    return mix(color, color / max(peak, 1e-3), u_effectAmount) * lit;
  }

  if (u_effect == EFFECT_PIXELATE) {
    float cell = max(1.0, round(u_effectSize * scale));
    return cellAt(floor(pixel / cell));
  }

  return vec3(0.0);
}

` +
    effectMain()
  );
}
