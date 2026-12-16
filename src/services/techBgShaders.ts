import { BgShaderStyle, CompositionMode } from './techBgTypes';

// Tiled WebGL2 GLSL Commercial Shader Engine (Pure 2D/Optical Studio Modes)
// Modular per-mode compilation ensures < 5ms shader compile with zero browser freeze.
// 0:  mesh-atmospheric        - Multi-pole curl-warped grain mesh gradient atmospheric color field
// 4:  voronoi-caustic         - Beveled Crystal / Stained-Glass Voronoi with internal facet specular
// 5:  fractal-julia           - Multi-family Julia fractal zooms with smooth orbit-trap luminescence
// 6:  noise-ridge             - Iterative domain-warped liquid marble & luminous plasma ridge filaments
// 7:  studio-minimal          - Curved atmospheric studio cyclorama with directional key/rim lighting
// 8:  frosted-refraction      - Fluted & frosted architectural glass refracting luminous bokeh orbs
// 9:  caustics-prism          - Optical water caustics & thin-film iridescent prism dispersion waves
// 10: volumetric-rays         - Analytic volumetric god-rays, atmospheric mist & bokeh discs
// 11: turing-monolith         - Organic reaction-diffusion morphogenesis
// 12: curl-aurora             - Curl-warped northern aurora curtains & normal-lit sculpted silk
// 13: brushed-anodized        - Anisotropic brushed titanium/champagne metal & anodized foil waves
// 14: iridescent-glass        - Beveled dichroic crystal lenses, prism dispersion & refractive caustics
// 16: terrain-ridge           - Analytical normal-shaded alpine ridges, silk dunes & mineral terraces
// 17: volumetric-depth-fog    - Multi-plane atmospheric depth fog & directional light shafts
// 19: surface-textures        - Cotton Paper, Linen Weave, Concrete, Film Dust & Scratches
// 20: optical-flares-lights   - Vintage Film Burn, Light Leaks, Anamorphic Flares & String Lights Bokeh

export function shaderStyleToMode(style: BgShaderStyle): number {
  switch (style) {
    case 'mesh-atmospheric':
      return 0;
    case 'voronoi-caustic':
      return 4;
    case 'fractal-julia':
      return 5;
    case 'noise-ridge':
      return 6;
    case 'studio-minimal':
      return 7;
    case 'frosted-refraction':
      return 8;
    case 'caustics-prism':
      return 9;
    case 'volumetric-rays':
      return 10;
    case 'turing-monolith':
      return 11;
    case 'curl-aurora':
      return 12;
    case 'brushed-anodized':
      return 13;
    case 'iridescent-glass':
      return 14;
    case 'terrain-ridge':
      return 16;
    case 'volumetric-depth-fog':
      return 17;
    case 'surface-textures':
      return 19;
    case 'optical-flares-lights':
      return 20;
    default:
      return 7;
  }
}

export function compositionModeToInt(mode?: Exclude<CompositionMode, 'auto'>): number {
  switch (mode) {
    case 'diagonal-flow':
      return 0;
    case 'rule-of-thirds':
      return 1;
    case 'corner-light-burst':
      return 2;
    case 'minimal-negative-space':
      return 3;
    case 'macro-closeup':
      return 4;
    case 'low-angle-perspective':
      return 5;
    default:
      return 1;
  }
}

export interface ShaderRenderOptions {
  style: BgShaderStyle;
  seedFloat: number;
  variantFloat?: number;
  warp?: number;
  baseRgb: [number, number, number];
  primaryRgb: [number, number, number];
  secondaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  highlightRgb: [number, number, number];
  focalPoint: [number, number];
  lightAngle: number;
  density: number;
  glow: number;
  depth: number;
  lineWeight: number;
  isLightTheme: boolean;
  transparentBackground: boolean;
  geometryScale: number;
  compositionMode?: Exclude<CompositionMode, 'auto'>;
  macroZoom?: number;
  negSpaceWeight?: number;
  negSpaceAxis?: [number, number];
  surfaceDetail?: number;
}

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_localUv;
void main() {
  v_localUv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const COMMON_GLSL_HEADER = `#version 300 es
precision highp float;

in vec2 v_localUv;
out vec4 outColor;

uniform vec2 u_fullRes;
uniform vec2 u_tileOffset;
uniform vec2 u_tileScale;
uniform float u_seed;
uniform float u_variant;
uniform float u_warp;
uniform vec3 u_base;
uniform vec3 u_primary;
uniform vec3 u_secondary;
uniform vec3 u_accent;
uniform vec3 u_highlight;
uniform vec2 u_focal;
uniform float u_angle;
uniform float u_density;
uniform float u_glow;
uniform float u_depth;
uniform float u_lineWeight;
uniform float u_isLight;
uniform float u_transparent;
uniform float u_geoScale;
uniform int u_compMode;
uniform float u_macroZoom;
uniform float u_negSpace;
uniform vec2 u_negAxis;
uniform float u_surfaceDetail;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.0137);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash11(float p) {
  p = fract(p * 0.1031 + u_seed * 0.013);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + u_seed * 0.017);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p, int octaves) {
  float val = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 6; i++) {
    if (i >= octaves) break;
    val += amp * valueNoise(p);
    p = rot * p * 2.03 + vec2(11.3, 5.7);
    amp *= 0.5;
  }
  return val;
}

vec2 curlField(vec2 p) {
  float e = 0.025;
  float n1 = fbm(p + vec2(0.0, e), 3);
  float n2 = fbm(p - vec2(0.0, e), 3);
  float n3 = fbm(p + vec2(e, 0.0), 3);
  float n4 = fbm(p - vec2(e, 0.0), 3);
  return vec2((n1 - n2) / (2.0 * e), -(n3 - n4) / (2.0 * e));
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

vec3 spectralHue(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}
`;

const VORONOI_SNIPPET = `
vec3 voronoiExact(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  vec2 mg = vec2(0.0);
  vec2 mr = vec2(0.0);
  float md = 8.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + (0.14 + 0.72 * o) - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  }

  float edgeDist = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + (0.14 + 0.72 * o) - f;
      if (dot(mr - r, mr - r) > 0.00001) {
        edgeDist = min(edgeDist, dot(0.5 * (mr + r), normalize(r - mr)));
      }
    }
  }

  float cellId = hash21(n + mg);
  return vec3(sqrt(md), edgeDist, cellId);
}
`;

const ORB_BACKDROP_SNIPPET = `
vec3 softOrbBackdrop(vec2 uv) {
  if (u_isLight > 0.5) {
    vec3 bg = mix(u_base, mix(u_base, u_primary, 0.38), clamp(0.45 + uv.y * 0.42, 0.0, 1.0));
    for (int i = 0; i < 6; i++) {
      float fi = float(i) + 1.0;
      vec2 center = vec2(
        (hash11(fi * 13.7 + u_variant * 17.0) - 0.5) * 1.45,
        (hash11(fi * 29.3 + u_variant * 23.0) - 0.5) * 0.95
      );
      float rad = 0.22 + 0.26 * hash11(fi * 41.9);
      float d = length(uv - center) / rad;
      float blob = exp(-d * d * 2.0);
      vec3 orbCol = i % 3 == 0 ? u_accent : (i % 3 == 1 ? u_secondary : u_primary);
      bg = mix(bg, orbCol, blob * (0.34 + 0.28 * u_glow));
    }
    return clamp(bg, 0.0, 1.0);
  }

  vec3 bg = mix(u_base * 0.88, u_primary * 0.78, clamp(0.45 + uv.y * 0.4, 0.0, 1.0));
  for (int i = 0; i < 6; i++) {
    float fi = float(i) + 1.0;
    vec2 center = vec2(
      (hash11(fi * 13.7 + u_variant * 17.0) - 0.5) * 1.55,
      (hash11(fi * 29.3 + u_variant * 23.0) - 0.5) * 1.05
    );
    float rad = 0.22 + 0.28 * hash11(fi * 41.9);
    float d = length(uv - center) / rad;
    float blob = exp(-d * d * 2.15);
    vec3 orbCol = i % 3 == 0 ? u_accent : (i % 3 == 1 ? u_secondary : u_highlight);
    bg += orbCol * blob * (0.32 + 0.42 * u_glow);
  }
  return clamp(bg, 0.0, 1.0);
}
`;

function buildRaymarchHelpers(mode: number): string {
  const sminFn = `
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(0.0001, k), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
`;
  const envFn = `
vec3 studioEnv(vec3 rd, bool monoChrome) {
  float sky = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 lKey = normalize(vec3(cos(u_angle), 0.72, sin(u_angle)));
  vec3 lRim = normalize(vec3(-cos(u_angle), -0.25, 0.65));
  float sb1 = smoothstep(0.62, 0.95, dot(rd, lKey));
  float sb2 = smoothstep(0.7, 0.96, dot(rd, lRim));
  float horizon = exp(-abs(rd.y) * 5.2);

  if (monoChrome) {
    vec3 lowTone = u_isLight > 0.5 ? vec3(0.28, 0.29, 0.32) : vec3(0.05, 0.055, 0.07);
    vec3 skyTone = u_isLight > 0.5 ? vec3(0.88, 0.90, 0.93) : vec3(0.36, 0.38, 0.42);
    vec3 c = mix(lowTone, skyTone, sky);
    c += vec3(u_isLight > 0.5 ? 0.12 : 0.22) * horizon;
    c = mix(c, vec3(0.995), sb1 * 0.94);
    c = mix(c, vec3(0.84), sb2 * 0.64);
    return clamp(c, 0.0, 1.0);
  }
  vec3 c = u_isLight > 0.5
    ? mix(u_secondary * 0.8, u_base, sky * 0.84)
    : mix(u_primary * 0.64, u_secondary * 0.95, sky);
  c += u_accent * horizon * (u_isLight > 0.5 ? 0.18 : 0.24);
  c = mix(c, u_highlight, sb1 * (0.64 + 0.3 * u_glow));
  c += u_accent * sb2 * (u_isLight > 0.5 ? 0.22 : 0.32 + 0.36 * u_glow);
  return clamp(c, 0.0, 1.0);
}
`;

  let sdfFn = '';
  if (mode === 1) {
    sdfFn = `
float mapScene(vec3 pos, vec2 focalP, out float matId) {
  vec3 p = pos;
  p.xy -= focalP * 0.7;
  p.xz *= rot2(u_angle * 0.65 + u_variant * 1.4);
  p.yz *= rot2(0.24 + u_depth * 0.32);

  float minD = 100.0;
  matId = 0.2;
  float s = max(0.45, u_geoScale);

  if (u_variant < 0.34) {
    minD = length(p) - 0.29 * s;
    matId = 0.22;
    int count = clamp(int(7.0 + u_density * 5.0), 7, 12);
    for (int i = 0; i < 12; i++) {
      if (i >= count) break;
      float fi = float(i) + 1.0;
      float theta = fi * 2.39996 + u_seed * 0.13;
      float phi = acos(1.0 - 2.0 * (fi / float(count + 1)));
      float rad = (0.28 + 0.28 * hash11(fi * 7.3)) * s;
      vec3 center = vec3(
        sin(phi) * cos(theta),
        cos(phi) * 0.85,
        sin(phi) * sin(theta)
      ) * rad * 1.38;
      float sr = (0.07 + 0.14 * pow(hash11(fi * 19.7), 1.35)) * s;
      float d = length(p - center) - sr;
      if (d < minD) {
        minD = d;
        matId = hash11(fi * 31.1);
      }
    }
  } else if (u_variant < 0.68) {
    int count = clamp(int(7.0 + u_density * 5.0), 7, 12);
    for (int i = 0; i < 12; i++) {
      if (i >= count) break;
      float t = (float(i) / float(count - 1)) * 2.0 - 1.0;
      float fi = float(i) + 1.0;
      vec3 center = vec3(
        t * 0.68 * s + sin(t * 3.1 + u_seed * 0.1) * 0.18 * (0.4 + u_warp),
        sin(t * 2.4 + u_angle) * 0.34 * s,
        cos(t * 2.8) * 0.25 * s - abs(t) * 0.15
      );
      float sr = mix(0.24, 0.08, abs(t) * 0.72) * s * (0.78 + 0.44 * hash11(fi * 11.3));
      float d = length(p - center) - sr;
      if (d < minD) {
        minD = d;
        matId = hash11(fi * 23.7);
      }
    }
  } else {
    vec3 c1 = vec3(-0.24 * s, 0.10 * s, 0.04);
    vec3 c2 = vec3(0.26 * s, -0.14 * s, -0.08);
    vec3 c3 = vec3(0.02 * s, 0.28 * s, -0.22);
    float d1 = length(p - c1) - 0.27 * s;
    float d2 = length(p - c2) - 0.22 * s;
    float d3 = length(p - c3) - 0.17 * s;
    minD = d1;
    matId = 0.85;
    if (d2 < minD) { minD = d2; matId = 0.52; }
    if (d3 < minD) { minD = d3; matId = 0.18; }
    for (int i = 0; i < 8; i++) {
      float fi = float(i) + 1.0;
      float ang = fi * 0.7854 + u_seed * 0.2;
      float rad = (0.38 + 0.18 * hash11(fi * 9.1)) * s;
      vec3 sc = vec3(cos(ang) * rad, sin(ang * 1.4) * 0.3 * s, sin(ang) * rad * 0.7);
      float sr = (0.055 + 0.06 * hash11(fi * 17.3)) * s;
      float d = length(p - sc) - sr;
      if (d < minD) {
        minD = d;
        matId = hash11(fi * 41.3);
      }
    }
  }
  return minD;
}
`;
  } else if (mode === 2) {
    sdfFn = `
float mapScene(vec3 pos, vec2 focalP, out float matId) {
  matId = 0.5;
  vec3 p = pos;
  p.xy -= focalP * 0.5;
  float s = max(0.5, u_geoScale);
  vec3 q = p * (2.1 / s);

  float warpAmt = 0.55 + u_warp * 0.75;
  float d1 = length(p - vec3(sin(u_seed) * 0.34, 0.22 * s, 0.0)) - 0.31 * s;
  float d2 = length(p - vec3(-0.32 * s, -0.22 * s, 0.1)) - 0.27 * s;
  float d3 = length(p - vec3(0.25 * s, -0.18 * s, -0.14)) - 0.24 * s;

  float wave =
    sin(q.x * (1.8 + u_density * 1.1) + u_seed * 0.2) * cos(q.y * 1.65 - u_angle) * 0.15 +
    sin(q.x * 3.1 - q.y * 2.2 + u_variant * 6.28) * 0.065 * warpAmt;

  float waveSheet = p.z + 0.34 - wave * (0.72 + u_depth * 0.55);
  float blobs = smin(smin(d1, d2, 0.28 * s), d3, 0.25 * s);
  return smin(waveSheet, blobs, 0.3 * s);
}
`;
  } else if (mode === 18) {
    sdfFn = `
float sdCylinderY(vec3 p, float h, float r) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - 0.014;
}

float sdRoundBox3(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float mapScene(vec3 pos, vec2 focalP, out float matId) {
  float s = clamp(u_geoScale, 0.72, 1.12);
  vec3 p = pos;
  p.x -= clamp(focalP.x, -0.35, 0.35) * 0.26;

  float floorY = -0.34;
  float dFloor = p.y - floorY;
  matId = 0.22;
  float minD = dFloor;

  if (u_variant < 0.28) {
    // Stepped cylindrical studio product pedestal + floating accent sphere
    float dMainCyl = sdCylinderY(p - vec3(0.0, floorY + 0.145 * s, 0.02), 0.145 * s, 0.34 * s);
    float dBaseStep = sdCylinderY(p - vec3(0.0, floorY + 0.045 * s, 0.02), 0.045 * s, 0.46 * s);
    float dPodium = smin(dMainCyl, dBaseStep, 0.024 * s);
    float dOrb = length(p - vec3(0.34 * s, floorY + 0.25 * s, -0.34)) - 0.135 * s;
    if (dPodium < minD) { minD = dPodium; matId = 0.86; }
    if (dOrb < minD) { minD = dOrb; matId = 0.56; }
  } else if (u_variant < 0.56) {
    // Clean beveled showcase cubes & stepped display blocks
    vec3 bp1 = p - vec3(-0.06 * s, floorY + 0.175 * s, 0.05);
    bp1.xz *= rot2(0.26 + u_angle * 0.1);
    float dBox1 = sdRoundBox3(bp1, vec3(0.24, 0.175, 0.24) * s, 0.03 * s);

    vec3 bp2 = p - vec3(0.32 * s, floorY + 0.105 * s, -0.14);
    bp2.xz *= rot2(-0.32 + u_angle * 0.08);
    float dBox2 = sdRoundBox3(bp2, vec3(0.17, 0.105, 0.17) * s, 0.026 * s);

    vec3 bp3 = p - vec3(-0.35 * s, floorY + 0.075 * s, -0.2);
    bp3.xz *= rot2(0.46);
    float dBox3 = sdRoundBox3(bp3, vec3(0.13, 0.075, 0.13) * s, 0.022 * s);

    if (dBox1 < minD) { minD = dBox1; matId = 0.88; }
    if (dBox2 < minD) { minD = dBox2; matId = 0.58; }
    if (dBox3 < minD) { minD = dBox3; matId = 0.52; }
  } else if (u_variant < 0.80) {
    // Twin studio cylindrical pedestals with smooth curved backdrop arch ring
    float dCyl1 = sdCylinderY(p - vec3(-0.08 * s, floorY + 0.16 * s, 0.04), 0.16 * s, 0.28 * s);
    float dCyl2 = sdCylinderY(p - vec3(0.3 * s, floorY + 0.095 * s, -0.14), 0.095 * s, 0.195 * s);
    vec3 archP = p - vec3(0.05 * s, floorY + 0.35 * s, -0.44);
    float dArch = max(abs(length(archP.xy) - 0.38 * s) - 0.055 * s, abs(archP.z) - 0.06 * s) - 0.012;
    if (dCyl1 < minD) { minD = dCyl1; matId = 0.86; }
    if (dCyl2 < minD) { minD = dCyl2; matId = 0.58; }
    if (dArch < minD) { minD = dArch; matId = 0.52; }
  } else {
    // Wide cylindrical showcase stage + low minimal accent block & smooth sphere
    float dStep1 = sdCylinderY(p - vec3(-0.04 * s, floorY + 0.065 * s, 0.06), 0.065 * s, 0.42 * s);
    float dStep2 = sdCylinderY(p - vec3(-0.04 * s, floorY + 0.145 * s, 0.06), 0.085 * s, 0.29 * s);
    float dPod = smin(dStep1, dStep2, 0.022 * s);
    vec3 bpSide = p - vec3(0.36 * s, floorY + 0.11 * s, -0.18);
    bpSide.xz *= rot2(-0.22);
    float dSideCube = sdRoundBox3(bpSide, vec3(0.14, 0.11, 0.14) * s, 0.024 * s);
    float dHaloOrb = length(p - vec3(-0.28 * s, floorY + 0.32 * s, -0.34)) - 0.11 * s;
    if (dPod < minD) { minD = dPod; matId = 0.88; }
    if (dSideCube < minD) { minD = dSideCube; matId = 0.56; }
    if (dHaloOrb < minD) { minD = dHaloOrb; matId = 0.52; }
  }
  return minD;
}
`;
  } else {
    sdfFn = `
float mapScene(vec3 pos, vec2 focalP, out float matId) {
  matId = 0.5;
  vec3 p = pos;
  p.xy -= focalP * 0.6;
  p.xz *= rot2(u_angle * 0.7 + 0.45);
  p.yz *= rot2(0.7 + u_depth * 0.3);
  float s = max(0.45, u_geoScale);

  if (u_variant < 0.35) {
    float majorR = 0.42 * s;
    float minorR = (0.145 + u_depth * 0.02) * s;
    vec2 q = vec2(length(p.xz) - majorR, p.y);
    float tOuter = length(q) - minorR;
    float pearl = length(p - vec3(0.0, 0.02 * s, 0.0)) - (0.145 * s);
    return smin(tOuter, pearl, 0.04 * s);
  } else if (u_variant < 0.7) {
    vec3 p1 = p;
    p1.xy *= rot2(0.55);
    vec2 q1 = vec2(length(p1.xz) - 0.42 * s, p1.y);
    float t1 = length(q1) - 0.088 * s;

    vec3 p2 = p;
    p2.yz *= rot2(1.05);
    vec2 q2 = vec2(length(p2.xz) - 0.32 * s, p2.y);
    float t2 = length(q2) - 0.075 * s;

    float core = length(p) - 0.135 * s;
    return min(smin(t1, t2, 0.025 * s), core);
  } else {
    float a = atan(p.z, p.x);
    vec2 q = vec2(
      length(p.xz) - (0.39 * s + cos(a * 2.0) * 0.055 * s * (0.25 + u_warp * 0.6)),
      p.y + sin(a * 2.0) * 0.085 * s
    );
    q *= rot2(a);
    vec2 dBox = abs(q) - vec2(0.075 * s, 0.042 * s);
    return length(max(dBox, 0.0)) + min(max(dBox.x, dBox.y), 0.0) - 0.045 * s;
  }
}
`;
  }

  const lightingFn = `
vec3 calcNormal(vec3 pos, vec2 focalP) {
  vec2 e = vec2(0.002, -0.002);
  float dummy;
  return normalize(
    e.xyy * mapScene(pos + e.xyy, focalP, dummy) +
    e.yyx * mapScene(pos + e.yyx, focalP, dummy) +
    e.yxy * mapScene(pos + e.yxy, focalP, dummy) +
    e.xxx * mapScene(pos + e.xxx, focalP, dummy)
  );
}

float calcAO(vec3 pos, vec3 nor, vec2 focalP) {
  float occ = 0.0;
  float sca = 1.0;
  float dummy;
  for (int i = 0; i < 4; i++) {
    float h = 0.024 + 0.075 * float(i);
    float d = mapScene(pos + h * nor, focalP, dummy);
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.2 * occ, 0.16, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, vec2 focalP) {
  float res = 1.0;
  float t = 0.025;
  float dummy;
  int steps = ${mode === 18 ? '24' : '14'};
  float floorShadow = ${mode === 18 ? '0.34' : '0.22'};
  float kSoft = ${mode === 18 ? '4.8' : '6.0'};
  float minStep = ${mode === 18 ? '0.008' : '0.03'};
  float maxStep = ${mode === 18 ? '0.11' : '0.2'};
  for (int i = 0; i < 24; i++) {
    if (i >= steps) break;
    float h = mapScene(ro + rd * t, focalP, dummy);
    if (h < 0.001) return floorShadow;
    res = min(res, kSoft * h / t);
    t += clamp(h, minStep, maxStep);
    if (t > 2.2) break;
  }
  return clamp(res, floorShadow, 1.0);
}
`;

  return (mode !== 1 ? sminFn : '') + envFn + sdfFn + lightingFn;
}

const SILK_SNIPPET = `
float silkFoldHeight(vec2 q) {
  vec2 c1 = curlField(q * (1.05 + u_warp * 0.95) + vec2(u_seed * 0.09, 1.7));
  float f = fbm(q * 1.35 + c1 * 0.65, 3);
  float w1 = sin((q.y * 2.3 + q.x * 0.45 + c1.x * 1.45) * (1.35 + u_density * 0.95));
  float w2 = cos((q.x * 1.9 - q.y * 1.4 + f * 2.4) * (1.1 + u_warp * 1.15));
  return w1 * 0.62 + w2 * 0.38 + (f - 0.5) * 0.45;
}
`;

const TERRAIN_SNIPPET = `
float terrainRidgeHeight(vec2 tp, float variant) {
  vec2 p = tp * (1.75 + u_density * 1.35) / max(0.5, u_geoScale);
  float warpAmt = 0.35 + u_warp * 0.95;
  vec2 w = vec2(
    fbm(p * 0.8 + vec2(u_seed * 0.11, 2.4), 3),
    fbm(p * 0.8 + vec2(6.3, u_seed * 0.19), 3)
  );
  vec2 q = p + (w - 0.5) * warpAmt;

  if (variant < 0.35) {
    float h = 0.0;
    float amp = 0.58;
    float freq = 1.0;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      float n = valueNoise(q * freq + vec2(float(i) * 4.1));
      float r = pow(clamp(1.0 - abs(n * 2.0 - 1.0), 0.0, 1.0), 1.85);
      h += r * amp;
      q = rot * q * 2.08;
      amp *= 0.48;
    }
    return clamp(h, 0.0, 1.15);
  } else if (variant < 0.70) {
    float n1 = fbm(q * 0.95, 3);
    float dWave = 1.0 - abs(sin(q.y * 2.6 + q.x * 0.9 + n1 * 3.8));
    float crest = pow(clamp(dWave, 0.0, 1.0), 1.55);
    return clamp(crest * 0.75 + n1 * 0.32, 0.0, 1.1);
  } else {
    float raw = fbm(q * 1.15, 4);
    float steps = 5.0 + floor(u_density * 6.0);
    float fSteps = raw * steps;
    float terr = floor(fSteps) + smoothstep(0.58, 0.98, fract(fSteps));
    return clamp(terr / steps, 0.0, 1.1);
  }
}
`;

function getModeBodyGlsl(mode: number): string {
  if (mode === 1 || mode === 2 || mode === 3 || mode === 18) {
    const bgExpr =
      mode === 2
        ? `
  vec3 bgCol = u_isLight > 0.5
    ? mix(u_base, mix(u_base, u_primary, 0.32), radialGlow * 0.65)
    : mix(u_base * 0.55, u_primary * 0.48, radialGlow * 0.65);`
        : mode === 3
          ? `
  vec3 bgCol = u_isLight > 0.5
    ? mix(u_base, mix(u_base, u_primary, 0.34), clamp(0.3 + (0.5 - p.y) * 0.5, 0.0, 1.0))
    : mix(u_base * 0.88, u_primary * 0.78, clamp(0.35 + (0.5 - p.y) * 0.55, 0.0, 1.0));
  bgCol = mix(bgCol, u_isLight > 0.5 ? mix(u_base, u_secondary, 0.26) : u_secondary * 0.85, radialGlow * 0.6);`
          : mode === 18
            ? `
  vec3 wallCol = u_isLight > 0.5
    ? mix(u_base, mix(u_primary, u_secondary, 0.24), clamp(0.32 + (0.5 - p.y) * 0.52, 0.0, 1.0))
    : mix(u_base * 0.9, u_primary * 0.72, clamp(0.35 + (0.5 - p.y) * 0.5, 0.0, 1.0));
  vec3 bgCol = mix(wallCol, u_isLight > 0.5 ? u_highlight : u_secondary * 0.65, exp(-distFocal * 1.95) * 0.44);
  if (u_variant >= 0.56 && u_variant < 0.80) {
    // Soft luminous studio halo ring behind podium
    vec2 ringC = vec2(clamp(focalP.x, -0.35, 0.35) * 0.22, 0.02);
    float ringD = abs(length(p - ringC) - 0.31);
    float ringGlow = exp(-ringD * 26.0) * (0.36 + 0.38 * u_glow);
    bgCol = mix(bgCol, u_highlight, clamp(ringGlow, 0.0, 0.72));
  } else if (u_variant < 0.28) {
    // Soft studio radial dome wash behind pedestal
    vec2 domeC = vec2(clamp(focalP.x, -0.35, 0.35) * 0.2, -0.04);
    float domeGlow = exp(-length(p - domeC) * 2.4) * (0.28 + 0.26 * u_glow);
    bgCol = mix(bgCol, u_isLight > 0.5 ? u_highlight : mix(u_primary, u_highlight, 0.45), clamp(domeGlow, 0.0, 0.6));
  }`
            : `
  vec3 bgCol = u_isLight > 0.5
    ? mix(u_base, mix(u_base, u_primary, 0.34), clamp(0.3 + (0.5 - p.y) * 0.5, 0.0, 1.0))
    : mix(u_base * 0.88, mix(u_base, u_primary, 0.58), radialGlow * 0.82);
  if (u_isLight > 0.5) {
    bgCol = mix(bgCol, mix(u_base, u_secondary, 0.26), radialGlow * 0.62);
  } else {
    bgCol += u_accent * exp(-distFocal * 3.1) * (0.16 + 0.26 * u_glow);
  }`;

    const surfaceExpr =
      mode === 2
        ? `
    vec3 refl = studioEnv(reflect(rd, n), true);
    vec3 irid = spectralHue(dot(n, rd) * 1.15 + u_variant) * fresnel * (0.1 + 0.22 * u_glow);
    vec3 surfCol = refl * (0.4 + 0.6 * ao) + vec3(1.0) * spec * (0.55 + 0.52 * u_glow) + irid;
    surfCol += mix(u_accent, vec3(0.95), 0.55) * fresnel * 0.24;`
        : mode === 1
          ? `
    vec3 surfCol = bgCol;
    vec3 refl = studioEnv(reflect(rd, n), false);
    if (matId > 0.72) {
      float tone = 0.5 + 0.5 * dot(n, normalize(vec3(0.6, 0.75, 0.2)));
      vec3 surf = mix(u_primary * (u_isLight > 0.5 ? 0.74 : 0.48), u_accent, tone * 0.72);
      surfCol = surf * (0.34 + 0.66 * diff) * ao + refl * (0.34 + 0.34 * fresnel) + u_highlight * spec * (0.5 + 0.55 * u_glow);
    } else if (matId > 0.45) {
      surfCol = mix(u_secondary * 0.74, refl, 0.76) * (0.4 + 0.6 * ao) + u_highlight * spec * (0.48 + 0.58 * u_glow);
    } else if (matId > 0.25) {
      vec3 refrBg = softOrbBackdrop(p + n.xy * 0.14);
      surfCol = mix(refrBg * 0.94, refl, 0.36 + 0.42 * fresnel) + u_highlight * spec * 0.84 + u_accent * fresnel * 0.38;
    } else {
      vec3 ceramicBase = u_isLight > 0.5 ? mix(u_base, u_secondary, 0.42) : mix(u_base, u_secondary, 0.52);
      surfCol = ceramicBase * (0.34 + 0.66 * diff) * ao + u_highlight * (fresnel * 0.3 + spec * 0.26);
    }`
          : mode === 18
            ? `
    vec3 surfCol = bgCol;
    float fillLight = 0.52 + 0.48 * clamp(n.y * 0.55 + n.x * 0.28 + 0.35, 0.0, 1.0);
    if (matId > 0.75) {
      vec3 podTone = u_isLight > 0.5
        ? mix(u_primary, u_secondary, 0.28 + n.y * 0.34)
        : mix(u_secondary * 0.9, u_accent * 0.82, 0.38 + n.y * 0.35);
      surfCol = podTone * (0.44 + 0.56 * diff) * (0.28 + 0.72 * ao) + podTone * 0.24 * fillLight + u_highlight * (spec * 0.26 + fresnel * 0.18);
    } else if (matId > 0.42) {
      vec3 accTone = u_isLight > 0.5
        ? mix(u_secondary, u_accent, 0.34 + n.y * 0.22)
        : mix(u_primary, u_secondary, 0.55);
      surfCol = accTone * (0.42 + 0.58 * diff) * (0.28 + 0.72 * ao) + accTone * 0.22 * fillLight + u_highlight * (spec * 0.22 + fresnel * 0.14);
    } else {
      float cycBlend = smoothstep(-1.15, 0.38, pos.z);
      float floorRad = exp(-length(pos.xz) * 0.62);
      vec3 floorMat = u_isLight > 0.5
        ? mix(bgCol, mix(u_base, u_primary, 0.22), 0.76)
        : mix(bgCol, mix(u_base, u_primary, 0.44), 0.82);
      vec3 litFloor = floorMat * (0.56 + 0.44 * sh) * (0.25 + 0.75 * ao) + u_highlight * spec * 0.07;
      surfCol = mix(bgCol, litFloor, clamp((floorRad * 0.85 + 0.18) * cycBlend, 0.0, 1.0));
    }`
            : `
    vec3 refl = studioEnv(reflect(rd, n), false);
    vec3 baseMat = mix(u_primary, u_secondary, 0.45 + 0.45 * n.y);
    vec3 surfCol = baseMat * (0.32 + 0.72 * diff) * ao;
    surfCol = mix(surfCol, refl, 0.28 + 0.44 * fresnel);
    surfCol += u_highlight * spec * (0.46 + 0.58 * u_glow);
    surfCol += u_accent * fresnel * (0.2 + 0.42 * u_glow);`;

    return `
  ${bgExpr}
  vec3 ro = vec3(0.0, ${mode === 18 ? '0.24' : '0.0'}, ${mode === 18 ? '1.82' : '1.6'});
  vec3 rd = normalize(vec3(p, ${mode === 18 ? '-1.55' : '-1.42'}));
  if (u_compMode == 5 && ${mode === 18 ? 'false' : 'true'}) {
    ro = vec3(0.0, -0.32, 1.48);
    rd = normalize(vec3(pRaw.x, pRaw.y + 0.22, -1.36));
  }

  float t = 0.0;
  bool hit = false;
  float matId = 0.5;
  float minD = 10.0;
  float minDt = 1.2;
  float minGeomD = 10.0;
  float minGeomT = 1.2;
  int maxSteps = ${mode === 18 ? '76' : '60'};
  float marchFactor = ${mode === 18 ? '0.82' : '0.88'};
  float hitEps = ${mode === 18 ? '0.001' : '0.0014'};

  for (int i = 0; i < 76; i++) {
    if (i >= maxSteps) break;
    vec3 pos = ro + rd * t;
    float d = mapScene(pos, focalP, matId);
    if (d < minD) {
      minD = d;
      minDt = max(t, 0.45);
    }
    if (matId > 0.35 && d < minGeomD) {
      minGeomD = d;
      minGeomT = max(t, 0.45);
    }
    if (d < hitEps) {
      hit = true;
      break;
    }
    if (t > 4.0) break;
    t += d * marchFactor;
  }

  col = bgCol;
  alphaEnergy = 0.0;

  if (hit) {
    vec3 pos = ro + rd * t;
    vec3 n = calcNormal(pos, focalP);
    float ao = calcAO(pos, n, focalP);
    vec3 lightDir = normalize(vec3(cos(u_angle) * 0.72 + 0.25, 0.85, 0.68));
    float sh = calcSoftShadow(pos + n * 0.005, lightDir, focalP);
    float diff = max(dot(n, lightDir), 0.0) * (0.42 + 0.58 * sh);
    vec3 halfDir = normalize(lightDir - rd);
    float spec = pow(max(dot(n, halfDir), 0.0), ${mode === 2 ? '42.0' : mode === 18 ? '26.0' : '32.0'}) * sh;
    float ndotv = max(dot(n, -rd), 0.0);
    float fresnel = pow(1.0 - ndotv, 3.0);

    ${surfaceExpr}

    float pxFootprint = 1.0 / max(1.0, u_fullRes.y);
    float edgeWidth = clamp(pxFootprint * 2.8 * minDt, 0.022, 0.12);
    float rawEdgeCov = smoothstep(0.0, edgeWidth, ndotv);
    float edgeCov = ${mode === 18 ? '1.0' : 'rawEdgeCov'};
    col = mix(bgCol, clamp(surfCol, 0.0, 1.0), u_transparent > 0.5 ? 1.0 : edgeCov);
    alphaEnergy = ${mode === 18 ? 'matId < 0.35 ? 0.0 : 1.0' : 'edgeCov'};
    ${mode === 18 ? `
    if (matId < 0.35) {
      float pxAA = clamp(1.9 * minGeomT / max(1.0, u_fullRes.y), 0.0012, 0.011);
      if (minGeomD < pxAA) {
        vec3 edgePos = ro + rd * minGeomT;
        float edgeMatId = 0.86;
        mapScene(edgePos, focalP, edgeMatId);
        vec3 en = calcNormal(edgePos, focalP);
        float eao = calcAO(edgePos, en, focalP);
        float esh = calcSoftShadow(edgePos + en * 0.005, lightDir, focalP);
        float ediff = max(dot(en, lightDir), 0.0) * (0.42 + 0.58 * esh);
        float espec = pow(max(dot(en, halfDir), 0.0), 26.0) * esh;
        float endv = max(dot(en, -rd), 0.0);
        float efres = pow(1.0 - endv, 3.0);
        float eFill = 0.52 + 0.48 * clamp(en.y * 0.55 + en.x * 0.28 + 0.35, 0.0, 1.0);
        vec3 edgeTone = edgeMatId > 0.75
          ? (u_isLight > 0.5 ? mix(u_primary, u_secondary, 0.28 + en.y * 0.34) : mix(u_secondary * 0.9, u_accent * 0.82, 0.38 + en.y * 0.35))
          : (u_isLight > 0.5 ? mix(u_secondary, u_accent, 0.34 + en.y * 0.22) : mix(u_primary, u_secondary, 0.55));
        vec3 edgeCol = edgeTone * (0.44 + 0.56 * ediff) * (0.28 + 0.72 * eao) + edgeTone * 0.23 * eFill + u_highlight * (espec * 0.24 + efres * 0.16);
        float aaCov = smoothstep(pxAA, 0.0, minGeomD);
        col = mix(col, clamp(edgeCol, 0.0, 1.0), aaCov);
        alphaEnergy = max(alphaEnergy, aaCov);
      }
    }` : ''}
  } else if (${mode === 18 ? 'true' : 'false'}) {
    float pxAA = clamp(1.9 * minGeomT / max(1.0, u_fullRes.y), 0.0012, 0.011);
    if (minGeomD < pxAA) {
      vec3 pos = ro + rd * minGeomT;
      mapScene(pos, focalP, matId);
      vec3 n = calcNormal(pos, focalP);
      float ao = calcAO(pos, n, focalP);
      vec3 lightDir = normalize(vec3(cos(u_angle) * 0.72 + 0.25, 0.85, 0.68));
      float sh = calcSoftShadow(pos + n * 0.005, lightDir, focalP);
      float diff = max(dot(n, lightDir), 0.0) * (0.42 + 0.58 * sh);
      vec3 halfDir = normalize(lightDir - rd);
      float spec = pow(max(dot(n, halfDir), 0.0), 26.0) * sh;
      float ndotv = max(dot(n, -rd), 0.0);
      float fresnel = pow(1.0 - ndotv, 3.0);
      ${surfaceExpr}
      float aaCov = smoothstep(pxAA, 0.0, minGeomD);
      col = mix(bgCol, clamp(surfCol, 0.0, 1.0), aaCov);
      alphaEnergy = aaCov;
    }
  }
`;
  }

  switch (mode) {
    case 4:
      return `
  float scale = (2.6 + u_density * 4.8) / max(0.55, u_geoScale);
  vec2 warpedP = pRot + curlField(pRot * 1.4) * (u_warp * 0.22);
  vec3 v = voronoiExact(warpedP * scale);
  float borderThick = (0.032 + 0.036 * u_lineWeight) * (1.0 / max(0.6, u_geoScale));
  float fwV = max(borderThick * 0.25, fwidth(v.y) * 1.5);
  float border = 1.0 - smoothstep(borderThick - fwV * 0.5, borderThick + fwV, v.y);

  float tone = v.z;
  vec3 cellColor = mix(u_primary, u_secondary, tone);
  cellColor = mix(cellColor, u_accent, smoothstep(0.52, 0.95, fract(tone * 3.7)) * 0.68);
  cellColor = mix(cellColor, u_highlight, smoothstep(0.68, 1.0, tone) * (u_isLight > 0.5 ? 0.38 : 0.32));
  float bevel = smoothstep(0.02, 0.3, v.y);
  cellColor *= (0.76 + 0.34 * bevel) * (0.9 + 0.16 * (1.0 - v.x));

  vec3 mortarCol = u_isLight > 0.5 ? mix(u_base, u_highlight, 0.7) : mix(u_highlight, u_accent, 0.35);
  if (u_transparent > 0.5) {
    col = cellColor;
    alphaEnergy = 1.0 - border;
  } else {
    col = mix(cellColor, mortarCol * (0.75 + 0.35 * u_glow), border);
    alphaEnergy = 1.0;
  }
`;
    case 5:
      return `
  vec2 z = (p - focalP * 0.35) * (1.42 / max(0.5, u_geoScale));
  z = vec2(dot(z, dir), dot(z, ortho));
  float sa = u_seed * 0.031 + u_variant * 6.283;
  vec2 c = u_variant < 0.5
    ? vec2(-0.74543 + cos(sa) * 0.022, 0.11301 + sin(sa) * 0.022)
    : vec2(-0.39 + cos(sa) * 0.035, 0.585 + sin(sa) * 0.035);

  float iter = 0.0;
  float orbitMin = 1e4;
  const float maxIter = 72.0;
  for (int i = 0; i < 72; i++) {
    if (dot(z, z) > 64.0) break;
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    orbitMin = min(orbitMin, abs(z.x * z.y));
    iter += 1.0;
  }

  if (iter >= maxIter) {
    float innerGlow = exp(-orbitMin * 6.0);
    col = mix(u_base, u_primary * 0.75, innerGlow * 0.65);
  } else {
    float sn = iter - log2(log2(max(dot(z, z), 1.0001))) + 4.0;
    float t = fract(sn * (0.042 + u_density * 0.04));
    vec3 fCol = mix(u_primary, u_secondary, smoothstep(0.0, 0.45, t));
    fCol = mix(fCol, u_accent, smoothstep(0.35, 0.78, t));
    fCol = mix(fCol, u_highlight, smoothstep(0.72, 1.0, t) * (u_isLight > 0.5 ? 0.55 : 0.9));
    float trapGlow = exp(-orbitMin * 5.0) * (0.2 + 0.4 * u_glow);
    if (u_isLight > 0.5) {
      col = mix(fCol, u_highlight, trapGlow * 0.45);
    } else {
      col = fCol * (0.78 + 0.42 * u_glow) + u_highlight * trapGlow;
    }
  }
  alphaEnergy = 1.0;
`;
    case 6:
      return `
  vec2 q = pRot * (2.2 / max(0.5, u_geoScale));
  float warpScale = 1.2 + u_warp * 1.45;
  vec2 warp1 = vec2(
    fbm(q + vec2(u_seed * 0.13, 1.4), 4),
    fbm(q + vec2(5.1, u_seed * 0.27), 4)
  );
  vec2 warp2 = vec2(
    fbm(q * 1.6 + warp1 * warpScale + vec2(2.3, 8.1), 4),
    fbm(q * 1.6 + warp1 * warpScale + vec2(7.7, 3.4), 4)
  );
  float n1 = fbm(q * (1.1 + u_density * 1.05) + warp2 * (1.35 + u_depth * 0.8), 5);
  float n2 = fbm(q * (1.7 + u_density * 1.15) - warp1 * 1.25 + vec2(3.7, 2.1), 4);

  if (u_variant >= 0.52) {
    // Crisp flat-shaded Groovy Multi-Color Liquid Swirl & Bold Graphic Contour Bands
    float bandCount = u_variant > 0.78 ? (7.0 + floor(u_density * 7.0)) : (4.5 + floor(u_density * 3.5));
    float fieldVal = (n1 * 0.68 + n2 * 0.32) * bandCount;
    float fBand = fract(fieldVal);
    float iBand = mod(floor(fieldVal), 5.0);
    float fwB = max(0.018, fwidth(fieldVal) * 1.35);
    float edgeDist = min(fBand, 1.0 - fBand);
    float edgeAa = smoothstep(0.0, fwB, edgeDist);

    vec3 curCol = iBand < 0.5 ? u_primary : (iBand < 1.5 ? u_secondary : (iBand < 2.5 ? u_accent : (iBand < 3.5 ? u_highlight : u_base)));
    float nextIdx = mod(iBand + 1.0, 5.0);
    vec3 nextCol = nextIdx < 0.5 ? u_primary : (nextIdx < 1.5 ? u_secondary : (nextIdx < 2.5 ? u_accent : (nextIdx < 3.5 ? u_highlight : u_base)));
    float seamSign = fBand < 0.5 ? 0.5 - smoothstep(0.0, fwB, fBand) * 0.5 : 0.5 + smoothstep(0.0, fwB, 1.0 - fBand) * 0.5;
    col = mix(curCol, nextCol, seamSign * 0.45);
    if (u_variant > 0.78) {
      vec3 inkCol = u_isLight > 0.5 ? mix(u_primary, vec3(0.08, 0.09, 0.14), 0.72) : u_base * 0.4;
      float outlineMask = 1.0 - smoothstep(0.035, 0.035 + fwB * 1.4, edgeDist);
      col = mix(col, inkCol, outlineMask * 0.72);
    } else {
      col = mix(mix(curCol, nextCol, 0.5), curCol, edgeAa);
    }
    alphaEnergy = 1.0;
  } else {
    float ridge1 = pow(clamp(1.0 - abs(n1 * 2.0 - 1.0), 0.0, 1.0), 4.6 + (2.0 - u_lineWeight) * 1.4);
    float ridge2 = pow(clamp(1.0 - abs(n2 * 2.0 - 1.0), 0.0, 1.0), 5.2);
    float silkMarble = smoothstep(0.18, 0.85, n1);

    if (u_isLight > 0.5) {
      col = mix(u_base, mix(u_base, u_primary, 0.46), silkMarble * (0.55 + 0.35 * u_depth));
      col = mix(col, mix(u_secondary, u_primary, 0.4), ridge2 * 0.52);
      col = mix(col, mix(u_accent, u_secondary, 0.35), ridge1 * (0.62 + 0.25 * u_glow));
      col = mix(col, u_highlight, pow(ridge1, 3.2) * (0.35 + 0.35 * u_glow));
    } else {
      col = mix(u_base * 0.65, u_primary * 0.78, silkMarble * (0.55 + 0.35 * u_depth));
      col += u_secondary * ridge2 * (0.58 + 0.45 * u_glow);
      col += mix(u_secondary, u_accent, ridge1) * ridge1 * (0.88 + 0.72 * u_glow);
      col += u_highlight * pow(ridge1, 2.3) * (0.55 + 0.62 * u_glow);
    }
    alphaEnergy = clamp(ridge1 + ridge2 * 0.72 + silkMarble * 0.25, 0.0, 1.0);
  }
`;
    case 8:
      return `
  bool horizRibs = u_variant >= 0.82;
  vec2 gUv = horizRibs ? vec2(pRot.y, -pRot.x) : pRot;
  vec2 ribAxis = horizRibs ? ortho : dir;
  float fluteFreq = (u_variant >= 0.58 ? (14.0 + u_density * 24.0) : (8.0 + u_density * 15.0)) / max(0.68, u_geoScale);
  float waveBend = u_variant >= 0.58
    ? sin(gUv.y * 1.2 + u_seed * 0.08) * (0.12 + u_warp * 0.35)
    : (u_variant > 0.3 ? sin(gUv.y * 2.4 + u_seed * 0.1) * (0.85 + u_warp * 1.6) : sin(gUv.y * 1.4) * (u_warp * 0.65));
  float flutePhase = gUv.x * fluteFreq + waveBend;
  float fwFlute = fwidth(flutePhase);
  float fluteAa = 1.0 - smoothstep(0.12, 0.48, fwFlute);
  float cellF = fract(flutePhase);
  float reed = sin(flutePhase * 6.28318);
  float reedTri = abs(cellF * 2.0 - 1.0) - 0.5;
  float refrOffset = (reed * (0.042 + u_depth * 0.055) + reedTri * 0.024) * (0.35 + 0.65 * fluteAa);

  if (u_variant >= 0.58) {
    // Fluted Ribbed Heated Light Bars (sharp vertical or horizontal ribbed bevels refracting glowing focal orb + dark groove contrast)
    vec2 heatUv = p + ribAxis * refrOffset * 1.35;
    float heatDist = length(heatUv - focalP * 0.75);
    float heatOrb = exp(-heatDist * (2.35 - u_depth * 0.7));
    float arcSweep = exp(-abs(heatUv.y - sin(heatUv.x * 2.1 + u_seed) * 0.25) * 3.8);
    vec3 heatBg = mix(u_base * 0.32, u_primary * 0.85, clamp(heatOrb * 0.85 + arcSweep * 0.35, 0.0, 1.0));
    heatBg = mix(heatBg, u_secondary, clamp(pow(heatOrb, 1.4) * 0.9, 0.0, 1.0));
    heatBg = mix(heatBg, u_accent, clamp(pow(heatOrb, 2.2) * (0.75 + 0.25 * u_glow), 0.0, 1.0));
    heatBg = mix(heatBg, u_highlight, clamp(pow(heatOrb, 3.6) * (0.65 + 0.35 * u_glow), 0.0, 1.0));

    float grooveDark = pow(clamp(cellF, 0.0, 1.0), 3.4) * fluteAa;
    float ribPeak = exp(-pow((cellF - 0.34) * 4.2, 2.0)) * fluteAa;
    col = mix(heatBg, heatBg * 0.14, grooveDark * 0.86);
    col += heatBg * ribPeak * (0.48 + 0.42 * u_glow);
    col = mix(col, u_highlight, clamp(ribPeak * pow(heatOrb, 1.8) * (0.45 + 0.35 * u_glow), 0.0, 0.78));
    alphaEnergy = 1.0;
  } else {
    float disp = 0.014 * (0.5 + u_glow);
    vec3 colR = softOrbBackdrop(p + dir * (refrOffset + disp));
    vec3 colG = softOrbBackdrop(p + dir * refrOffset);
    vec3 colB = softOrbBackdrop(p + dir * (refrOffset - disp));
    vec3 refracted = vec3(colR.r, colG.g, colB.b);

    float frost = fbm(p * 20.0, 2) * 0.045;
    float edgeHighlight = pow(max(0.0, abs(reed)), 10.0) * (0.22 + 0.26 * u_glow) * fluteAa;
    float darkBevel = pow(max(0.0, 1.0 - abs(reedTri * 2.0)), 4.0) * fluteAa;
    col = mix(refracted, mix(refracted, u_highlight, u_isLight > 0.5 ? 0.12 : 0.2), frost);
    col = mix(col, col * 0.9, darkBevel * 0.14);
    col = mix(col, u_highlight, clamp(edgeHighlight, 0.0, 0.62));
    alphaEnergy = 1.0;
  }
`;
    case 9:
      return `
  vec2 q = pRot * (2.6 / max(0.5, u_geoScale));
  vec2 w1 = q + curlField(q * 0.8 + u_seed * 0.05) * (0.45 + u_warp * 0.75);
  vec3 vA = voronoiExact(w1 * (1.4 + u_density * 1.6));
  vec3 vB = voronoiExact(w1 * (2.0 + u_density * 1.9) + vec2(3.7, -2.1));

  float caust1 = pow(clamp(1.0 - vA.y * 1.5, 0.0, 1.0), 4.6);
  float caust2 = pow(clamp(1.0 - vB.y * 1.6, 0.0, 1.0), 5.2);
  float caust = clamp(caust1 * 0.8 + caust2 * 0.65, 0.0, 1.35);

  float thinFilm = fbm(q * 1.1 + w1 * 0.35, 3);
  vec3 prism = spectralHue(thinFilm * 1.6 + distFocal * 0.45 + u_variant);

  if (u_isLight > 0.5) {
    col = mix(u_base, mix(u_primary, u_secondary, 0.45), thinFilm * 0.52 + radialGlow * 0.32);
    col = mix(col, mix(u_accent, prism, 0.35 * u_depth), clamp(caust * 0.58, 0.0, 0.75));
    col = mix(col, u_highlight, clamp(pow(caust, 2.0) * (0.65 + 0.3 * u_glow), 0.0, 0.92));
  } else {
    col = mix(u_base * 0.88, u_primary * 0.85, radialGlow * 0.65 + 0.18);
    col = mix(col, u_secondary * 0.9, thinFilm * 0.42);
    col += mix(u_accent, prism, 0.38 * u_depth) * caust * (0.55 + 0.68 * u_glow);
    col += u_highlight * pow(caust, 2.2) * (0.5 + 0.58 * u_glow);
  }
  alphaEnergy = clamp(caust * 0.85 + radialGlow * 0.25, 0.0, 1.0);
`;
    case 10:
      return `
  vec2 rayDelta = p - focalP;
  float rayAng = atan(rayDelta.y, rayDelta.x);
  float shaft1 = pow(max(0.0, sin(rayAng * (7.0 + floor(u_density * 9.0)) + u_angle * 2.0 + fbm(p * 2.5, 3) * (1.2 + u_warp * 1.6))), 3.2);
  float shaft2 = pow(max(0.0, cos(rayAng * 4.0 - u_angle + fbm(p * 1.8 + 4.2, 2) * 1.4)), 2.5);
  float beamFalloff = exp(-distFocal * (1.25 - 0.35 * u_depth));

  if (u_isLight > 0.5) {
    col = mix(u_primary * 0.92, u_base, beamFalloff * 0.72);
    col = mix(col, u_secondary, shaft2 * beamFalloff * 0.28);
    col = mix(col, u_highlight, clamp(shaft1 * beamFalloff * (0.45 + 0.35 * u_glow), 0.0, 0.85));
  } else {
    col = mix(u_base * 0.88, u_primary * 0.58, beamFalloff * 0.74);
    col += u_secondary * shaft2 * beamFalloff * (0.35 + 0.4 * u_glow);
    col += u_accent * shaft1 * beamFalloff * (0.5 + 0.68 * u_glow);
    col += u_highlight * exp(-distFocal * 2.9) * (0.42 + 0.52 * u_glow);
  }

  float bokehMask = 0.0;
  for (int i = 0; i < 14; i++) {
    float fi = float(i) + 1.0;
    vec2 bc = vec2(
      (hash11(fi * 17.3 + u_variant * 9.0) - 0.5) * 1.55 * aspect * 0.58,
      (hash11(fi * 31.7 + u_variant * 13.0) - 0.5) * 0.92
    );
    float br = (0.04 + 0.11 * hash11(fi * 53.1)) * max(0.6, u_geoScale);
    float d = length(p - bc);
    float blur = mix(0.015, 0.052, hash11(fi * 71.3));
    float disc = 1.0 - smoothstep(br - blur, br + blur, d);
    float rim = smoothstep(br * 0.55, br * 0.92, d) * disc;
    vec3 bCol = i % 3 == 0 ? u_highlight : (i % 3 == 1 ? u_accent : u_secondary);
    float strength = (0.09 + 0.15 * u_glow) * (0.6 + 0.68 * rim);
    if (u_isLight > 0.5) {
      col = mix(col, bCol, disc * strength * 0.72);
    } else {
      col += bCol * disc * strength;
    }
    bokehMask = max(bokehMask, disc * 0.85);
  }
  alphaEnergy = clamp(beamFalloff * (0.55 + shaft1 * 0.45) + bokehMask, 0.0, 1.0);
`;
    case 11:
      return `
  vec2 q = pRot * ((3.4 + u_variant * 1.4) / max(0.55, u_geoScale));
  vec2 cw = q + curlField(q * 0.55) * (0.65 + u_warp * 1.05);
  float f1 = fbm(cw * (1.15 + u_density * 0.85), 4);
  float f2 = fbm(cw * 2.3 + vec2(4.2, -3.1), 3);
  float phase = (f1 * 11.0 + f2 * 4.5) * 3.14159;
  float pattern = sin(phase);
  float fwPat = max(0.28, fwidth(pattern) * 1.2);
  float band = smoothstep(-fwPat, fwPat, pattern);
  float ridge = pow(clamp(1.0 - abs(pattern), 0.0, 1.0), 4.0);
  if (u_isLight > 0.5) {
    col = mix(u_base, u_primary, band * 0.62);
    col = mix(col, u_secondary, smoothstep(0.3, 0.9, f1) * 0.48);
    col = mix(col, u_accent, ridge * 0.45);
  } else {
    col = mix(u_base, u_primary, band * 0.68);
    col = mix(col, u_secondary, smoothstep(0.3, 0.9, f1) * 0.52);
    col += mix(u_accent, u_highlight, ridge) * ridge * (0.45 + 0.58 * u_glow);
  }
  alphaEnergy = clamp(band * 0.5 + ridge * 0.5, 0.0, 1.0);
`;
    case 12:
      return `
  vec2 q = pRot;
  if (u_variant > 0.42) {
    float eps = 0.012;
    float hC = silkFoldHeight(q);
    float hx = silkFoldHeight(q + vec2(eps, 0.0));
    float hy = silkFoldHeight(q + vec2(0.0, eps));
    vec3 nSilk = normalize(vec3((hC - hx) / eps * 0.24, (hC - hy) / eps * 0.24, 1.0));
    vec3 lDir = normalize(vec3(cos(u_angle) * 0.8, sin(u_angle) * 0.65 + 0.3, 0.72));
    vec3 vDir = vec3(0.0, 0.0, 1.0);
    vec3 hDir = normalize(lDir + vDir);
    float diff = max(dot(nSilk, lDir), 0.0);
    float satinSpec = pow(max(dot(nSilk, hDir), 0.0), 22.0);
    float crispRim = pow(1.0 - max(dot(nSilk, vDir), 0.0), 2.4);
    float foldPhase = clamp(hC * 0.55 + 0.5, 0.0, 1.0);

    if (u_isLight > 0.5) {
      vec3 troughCol = mix(u_primary, u_secondary, 0.35);
      vec3 crestCol = mix(u_base, u_highlight, 0.65);
      col = mix(troughCol, crestCol, clamp(foldPhase * 0.55 + diff * 0.5, 0.0, 1.0));
      col = mix(col, u_accent, crispRim * 0.28);
      col = mix(col, u_highlight, clamp(satinSpec * (0.48 + 0.38 * u_glow), 0.0, 0.9));
    } else {
      vec3 deepVelvet = mix(u_base * 0.72, u_primary * 0.7, foldPhase * 0.5);
      vec3 litSilk = mix(u_primary, u_secondary, smoothstep(0.25, 0.9, diff));
      col = mix(deepVelvet, litSilk, 0.28 + 0.72 * diff);
      col += u_accent * crispRim * (0.34 + 0.42 * u_glow);
      col += u_highlight * satinSpec * (0.45 + 0.65 * u_glow);
    }
    alphaEnergy = clamp(0.32 + diff * 0.45 + satinSpec * 0.45, 0.0, 1.0);
  } else {
    vec2 c1 = curlField(q * (1.15 + u_warp * 1.1) + vec2(u_seed * 0.09, 1.7));
    vec2 c2 = curlField(q * 2.0 + c1 * 0.85);
    float curtain = sin((q.y * 2.1 + c1.x * 1.55 + c2.y * 0.75) * (1.4 + u_density));
    float veil = exp(-abs(curtain) * (1.75 - u_depth * 0.48));
    float sheen = smoothstep(0.1, 0.94, fbm(q * 1.75 + c1, 4));

    if (u_isLight > 0.5) {
      col = mix(u_base, mix(u_base, u_primary, 0.62), radialGlow * 0.55 + sheen * 0.45);
      col = mix(col, u_secondary, smoothstep(0.24, 0.86, sheen) * 0.44);
      col = mix(col, mix(u_accent, u_highlight, 0.45), veil * (0.34 + 0.28 * u_glow));
      col = mix(col, u_highlight, pow(veil, 3.0) * (0.28 + 0.28 * u_glow));
    } else {
      float foldShade = 0.65 + 0.35 * sin(q.y * 3.4 + c1.x * 2.2);
      col = mix(u_base * 0.82, u_primary * foldShade, radialGlow * 0.58 + sheen * 0.42);
      col = mix(col, u_secondary * 0.92, smoothstep(0.22, 0.85, sheen) * 0.52);
      col += mix(u_accent, u_highlight, pow(veil, 2.0)) * veil * (0.48 + 0.62 * u_glow);
      col += u_highlight * pow(veil, 3.8) * (0.26 + 0.48 * u_glow);
    }
    alphaEnergy = clamp(veil * 0.8 + sheen * 0.25, 0.0, 1.0);
  }
`;
    case 13:
      return `
  vec2 mUv = pRot / max(0.55, u_geoScale);
  float microAmp = 0.3 + u_surfaceDetail * 0.55;
  float hairU = mUv.x;
  float hairV = mUv.y;
  float surfaceH = 0.0;
  float anisoStreak = 0.0;
  float edgeBevel = 0.0;

  if (u_variant < 0.34) {
    float panelCols = 2.0 + floor(u_density * 3.0);
    float rowIdx = floor(mUv.y * (1.8 + floor(u_density * 2.0)));
    vec2 gridP = vec2(mUv.x * panelCols + mod(rowIdx, 2.0) * 0.42, mUv.y * (1.8 + floor(u_density * 2.0)));
    vec2 cellF = fract(gridP) - 0.5;
    float seam = min(0.5 - abs(cellF.x), 0.5 - abs(cellF.y));
    float fwSeam = max(0.012, fwidth(seam) * 1.5);
    edgeBevel = 1.0 - smoothstep(0.008, 0.028 + fwSeam, seam);
    float panelTone = hash21(floor(gridP));
    hairU = mUv.x + panelTone * 3.1;
    hairV = mUv.y + panelTone * 1.7;
    float brushFreq = 165.0 * microAmp;
    float nyquistFade = 1.0 - smoothstep(0.35, 0.85, fwidth(hairV * brushFreq));
    float brushGrain = mix(0.5, valueNoise(vec2(hairU * 8.0, hairV * brushFreq)) * 0.65 + valueNoise(vec2(hairU * 18.0, hairV * brushFreq * 1.8)) * 0.35, nyquistFade);
    float stripLight = exp(-pow(dot(mUv - focalP * 0.45, vec2(0.55, 0.83)) * 1.9, 2.0));
    anisoStreak = clamp(stripLight * (0.72 + 0.56 * brushGrain) + (panelTone - 0.5) * 0.18, 0.0, 1.3);
    surfaceH = brushGrain * 0.12 + panelTone * 0.45;
  } else if (u_variant < 0.68) {
    vec2 dVec = p - focalP * 0.55;
    float rad = length(dVec);
    float ang = atan(dVec.y, dVec.x);
    float grooveFreq = (95.0 + u_density * 85.0) * microAmp;
    float ringAa = 1.0 - smoothstep(0.35, 0.9, fwidth(rad * grooveFreq));
    float radialGrooves = mix(0.5, valueNoise(vec2(rad * grooveFreq, sin(ang * 2.0) * 3.0)), ringAa);
    float microRing = mix(0.5, sin(rad * 64.0) * 0.5 + 0.5, ringAa);
    float bowTie = pow(abs(cos(ang - u_angle)), 3.2);
    float secondarySheen = pow(abs(sin(ang - u_angle + 0.55)), 5.0) * 0.45;
    anisoStreak = clamp((bowTie + secondarySheen) * (0.74 + 0.42 * radialGrooves) * exp(-rad * 0.55), 0.0, 1.35);
    edgeBevel = pow(clamp(microRing, 0.0, 1.0), 6.0) * 0.16 * ringAa;
    surfaceH = radialGrooves * 0.25 + microRing * 0.2;
  } else {
    float bend = sin(mUv.x * (2.6 + u_density * 1.8) + fbm(mUv * 1.3, 3) * (1.2 + u_warp * 1.5));
    float brushFreq = 180.0 * microAmp;
    float brushAa = 1.0 - smoothstep(0.35, 0.85, fwidth(hairV * brushFreq));
    float brushGrain = mix(0.5, valueNoise(vec2(hairU * 10.0, hairV * brushFreq)), brushAa);
    float eps = 0.015;
    float bend2 = sin((mUv.x + eps) * (2.6 + u_density * 1.8) + fbm((mUv + vec2(eps, 0.0)) * 1.3, 3) * (1.2 + u_warp * 1.5));
    float slope = (bend2 - bend) / eps;
    vec3 foilN = normalize(vec3(-slope * 0.28, (brushGrain - 0.5) * 0.12, 1.0));
    vec3 lDir = normalize(vec3(cos(u_angle) * 0.82, sin(u_angle) * 0.45 + 0.35, 0.65));
    float specPeak = pow(max(dot(foilN, normalize(lDir + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
    anisoStreak = clamp(specPeak * (0.75 + 0.42 * brushGrain) + max(dot(foilN, lDir), 0.0) * 0.38, 0.0, 1.35);
    edgeBevel = pow(clamp(1.0 - abs(bend), 0.0, 1.0), 6.0) * 0.32;
    surfaceH = bend * 0.5 + 0.5;
  }

  vec3 metalBase = u_isLight > 0.5
    ? mix(u_base * 0.94, u_primary * 0.85, 0.32 + surfaceH * 0.3)
    : mix(u_base * 0.58, u_primary * 0.72, 0.25 + surfaceH * 0.38);
  vec3 metalMid = mix(u_secondary, u_accent, 0.35);
  vec3 oxideTint = spectralHue(surfaceH * 0.95 + anisoStreak * 0.35 + u_variant) * (0.14 + 0.2 * u_depth);
  col = mix(metalBase, metalMid, clamp(anisoStreak * 0.68, 0.0, 0.9));
  col += oxideTint * (u_isLight > 0.5 ? 0.38 : 0.65);
  col = mix(col, u_highlight, clamp(pow(anisoStreak, 1.75) * (0.45 + 0.48 * u_glow), 0.0, 0.92));
  col = mix(col, u_isLight > 0.5 ? u_primary * 0.65 : u_base * 0.35, edgeBevel * 0.55);
  col = mix(col, u_highlight, edgeBevel * 0.28 * (0.4 + u_glow));
  alphaEnergy = 1.0;
`;
    case 14:
      return `
  vec2 gUv = pRot / max(0.55, u_geoScale);
  vec2 gradN = vec2(0.0);
  float facetRim = 0.0;
  float causticFocus = 0.0;

  if (u_variant < 0.5) {
    float panes = 3.0 + floor(u_density * 4.0);
    float warpCurve = sin(gUv.y * 2.1 + u_seed * 0.13) * (0.18 + u_warp * 0.35);
    float xSlab = (gUv.x + warpCurve) * panes;
    float slabF = fract(xSlab) - 0.5;
    float slabId = hash11(floor(xSlab) * 19.3);
    float fwSlab = max(0.02, fwidth(slabF) * 1.5);
    float bevelMask = 1.0 - smoothstep(0.012, 0.065 + fwSlab, 0.5 - abs(slabF));
    gradN = vec2(cos(slabF * 3.14159) * (0.6 + slabId * 0.6), sin(gUv.y * 2.8) * 0.25);
    facetRim = bevelMask * (0.55 + 0.45 * slabId);
    causticFocus = pow(max(0.0, 1.0 - abs(slabF) * 2.1), 3.6);
  } else {
    vec2 q = gUv * (1.8 + u_density * 1.5);
    float eps = 0.018;
    vec2 cf = curlField(q * 0.6) * (0.3 + u_warp * 0.55);
    float wC = fbm(q + cf, 3);
    float wX = fbm(q + vec2(eps, 0.0) + cf, 3);
    float wY = fbm(q + vec2(0.0, eps) + cf, 3);
    gradN = vec2((wX - wC) / eps, (wY - wC) / eps) * 0.35;
    float ridge = pow(clamp(1.0 - abs(wC * 2.0 - 1.0), 0.0, 1.0), 4.0);
    facetRim = ridge;
    causticFocus = pow(ridge, 1.6);
  }

  float refrAmt = 0.09 + u_depth * 0.09;
  float disp = 0.022 * (0.6 + u_glow * 0.7);
  vec2 refrBase = p + dir * (gradN.x * refrAmt) + ortho * (gradN.y * refrAmt);
  float cR = softOrbBackdrop(refrBase + dir * disp).r;
  float cG = softOrbBackdrop(refrBase).g;
  float cB = softOrbBackdrop(refrBase - dir * disp).b;
  vec3 refracted = vec3(cR, cG, cB);

  float viewAngle = clamp(length(gradN) * 0.8 + distFocal * 0.35, 0.0, 1.0);
  vec3 dichroic = spectralHue(viewAngle * 1.45 + u_variant * 1.7 + u_seed * 0.02);
  float fresnelRim = clamp(facetRim * (0.55 + 0.45 * viewAngle), 0.0, 1.0);

  col = mix(refracted, mix(refracted, dichroic, 0.42 + 0.25 * u_depth), fresnelRim * 0.68 + 0.14);
  col = mix(col, u_accent, causticFocus * (u_isLight > 0.5 ? 0.34 : 0.48) * (0.4 + 0.6 * u_glow));
  col = mix(col, u_highlight, clamp((fresnelRim * 0.52 + pow(causticFocus, 1.8) * 0.72) * (0.55 + 0.45 * u_glow), 0.0, 0.94));
  alphaEnergy = clamp(0.4 + fresnelRim * 0.5 + causticFocus * 0.35, 0.0, 1.0);
`;
    case 15:
      return `
  vec2 ap = (pRot - focalP * 0.18) / clamp(u_geoScale, 0.75, 1.18);
  float shadowSoft = 0.004 + (1.0 - u_depth) * 0.014;
  float sunFactor = 0.0;
  float planeTone = 0.5;

  if (u_variant < 0.28) {
    vec2 archC = vec2(-0.18, -0.02);
    vec2 dArch = ap - archC;
    float archR = 0.28;
    float archSdf = dArch.y > 0.0
      ? length(dArch) - archR
      : max(abs(dArch.x) - archR, -dArch.y - 0.55);
    float aAa = max(shadowSoft, fwidth(archSdf) * 1.6);
    float inArch = 1.0 - smoothstep(-aAa, aAa, archSdf);
    float innerWall = smoothstep(-0.02, 0.04, ap.x + 0.24);
    vec2 sunProj = ap - vec2(cos(u_angle) * 0.22, sin(u_angle) * 0.14);
    float sunSdf = sunProj.y > 0.0
      ? length(sunProj) - 0.24
      : max(abs(sunProj.x) - 0.24, -sunProj.y - 0.6);
    float sAa = max(shadowSoft * 1.4, fwidth(sunSdf) * 1.6);
    float sunArch = 1.0 - smoothstep(-sAa, sAa, sunSdf);
    planeTone = mix(0.28, 0.78, innerWall) * (1.0 - inArch * 0.28);
    sunFactor = clamp(sunArch * 0.92 + exp(-length(ap - vec2(0.1, 0.15)) * 1.4) * 0.24, 0.0, 1.0);
  } else if (u_variant < 0.56) {
    float slant = ap.x * 0.72 - ap.y * 0.69 + sin(ap.y * 2.2 + u_seed * 0.1) * 0.05 * u_warp;
    float slats = 4.6 + floor(u_density * 5.0);
    float sVal = sin(slant * slats * 3.14159);
    float lAa = max(shadowSoft * 2.8, fwidth(sVal) * 1.6);
    float louver = smoothstep(-0.18 - lAa, 0.18 + lAa, sVal);
    float windowFrame = smoothstep(-0.56, -0.44, ap.x) * (1.0 - smoothstep(0.46, 0.58, ap.x));
    float wallSweep = smoothstep(-0.75, 0.75, ap.x * 0.55 + ap.y * 0.35);
    planeTone = mix(0.35, 0.78, wallSweep);
    sunFactor = clamp(louver * windowFrame, 0.0, 1.0);
  } else if (u_variant < 0.80) {
    float s1 = ap.y + 0.22 - ap.x * 0.12;
    float s2 = ap.y + 0.04 + ap.x * 0.16;
    float blk = ap.x - 0.08 + ap.y * 0.12;
    float dSun = ap.x * 0.65 - ap.y * 0.76 + 0.18;
    float aa1 = max(shadowSoft, fwidth(s1) * 1.6);
    float aa2 = max(shadowSoft, fwidth(s2) * 1.6);
    float aaB = max(shadowSoft, fwidth(blk) * 1.6);
    float aaS = max(shadowSoft * 2.0, fwidth(dSun) * 1.6);
    float step1 = 1.0 - smoothstep(-aa1, aa1, s1);
    float step2 = 1.0 - smoothstep(-aa2, aa2, s2);
    float block = 1.0 - smoothstep(-aaB, aaB, blk);
    float diagSun = smoothstep(-aaS, aaS, dSun);
    planeTone = mix(0.32, 0.84, block * 0.55 + (1.0 - step1) * 0.25 + (1.0 - step2) * 0.2);
    sunFactor = diagSun * (0.65 + 0.35 * (1.0 - step1));
  } else {
    float curveVal = ap.x + sin(ap.y * 2.2) * 0.16;
    float cAa = max(shadowSoft, fwidth(curveVal) * 1.5);
    float curveMask = smoothstep(-0.18 - cAa, 0.18 + cAa, curveVal);
    float skylight = exp(-pow((ap.x * 0.78 - ap.y * 0.62 - 0.05) * 2.6, 2.0));
    planeTone = mix(0.28, 0.82, curveMask);
    sunFactor = clamp(skylight * 0.95, 0.0, 1.0);
  }

  float grainAmt = 0.012 + u_surfaceDetail * 0.028;
  float mineralTooth = (valueNoise(p * 110.0) - 0.5) * grainAmt + (fbm(p * 24.0, 3) - 0.5) * grainAmt * 1.1;

  if (u_isLight > 0.5) {
    vec3 deepArch = mix(u_primary, u_secondary, 0.42);
    vec3 ambientPlaster = mix(u_base, u_primary, 0.36);
    vec3 sunlitPlaster = mix(u_base, u_highlight, 0.78);
    vec3 baseArch = mix(deepArch, ambientPlaster, planeTone);
    col = mix(baseArch, sunlitPlaster, sunFactor * (0.72 + 0.24 * u_glow));
    col += vec3(mineralTooth);
  } else {
    vec3 deepArch = mix(u_base, u_primary, 0.26);
    vec3 ambientPlaster = mix(u_base, u_primary, 0.68);
    vec3 sunlitPlaster = mix(u_secondary, u_highlight, 0.60);
    vec3 baseArch = mix(deepArch, ambientPlaster, planeTone);
    col = mix(baseArch, sunlitPlaster, sunFactor * (0.62 + 0.34 * u_glow));
    col += vec3(mineralTooth * 0.85);
  }
  alphaEnergy = 1.0;
`;
    case 16:
      return `
  vec2 tp = pRot;
  float eps = 0.0085;
  float hC = terrainRidgeHeight(tp, u_variant);
  float hR = terrainRidgeHeight(tp + vec2(eps, 0.0), u_variant);
  float hU = terrainRidgeHeight(tp + vec2(0.0, eps), u_variant);
  vec3 tNorm = normalize(vec3((hC - hR) / eps * 0.095, (hC - hU) / eps * 0.095, 1.0));

  vec3 sunDir = normalize(vec3(cos(u_angle) * 0.88, sin(u_angle) * 0.62 + 0.25, 0.52));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  float lambert = max(dot(tNorm, sunDir), 0.0);
  float spec = pow(max(dot(tNorm, normalize(sunDir + viewDir)), 0.0), 18.0);
  float ridgeRim = pow(1.0 - max(dot(tNorm, viewDir), 0.0), 2.1);

  float cPhase = hC * (36.0 + u_density * 28.0);
  float cAa = 1.0 - smoothstep(0.35, 0.9, fwidth(cPhase));
  float contourMicro = mix(0.5, sin(cPhase) * 0.5 + 0.5, cAa);
  float rockGrain = (valueNoise(tp * 82.0) - 0.5) * (0.016 + u_surfaceDetail * 0.036);
  float valleyMist = clamp(1.0 - hC * 1.15, 0.0, 1.0) * (0.25 + 0.45 * u_depth);

  if (u_isLight > 0.5) {
    vec3 shadowSlope = mix(u_primary, u_secondary, 0.45);
    vec3 litSlope = mix(u_base, u_highlight, 0.52);
    col = mix(shadowSlope, litSlope, clamp(lambert * 0.85 + 0.15, 0.0, 1.0));
    col = mix(col, u_accent, ridgeRim * 0.36);
    col = mix(col, u_highlight, clamp(spec * 0.45 + contourMicro * 0.08 * u_surfaceDetail, 0.0, 0.85));
    col = mix(col, u_base, valleyMist * 0.62);
    col += vec3(rockGrain);
  } else {
    vec3 shadowValley = mix(u_base * 0.72, u_primary * 0.62, 0.35);
    vec3 litRidge = mix(u_primary, u_secondary, lambert);
    col = mix(shadowValley, litRidge, 0.25 + 0.75 * lambert);
    col += u_accent * ridgeRim * (0.38 + 0.45 * u_glow);
    col += u_highlight * pow(max(0.0, hC), 2.2) * spec * (0.35 + 0.55 * u_glow);
    col = mix(col, mix(u_primary, u_accent, 0.28), valleyMist * 0.45);
    col += vec3(rockGrain * 0.75 + (contourMicro - 0.5) * 0.025 * u_surfaceDetail);
  }
  alphaEnergy = clamp(0.35 + hC * 0.5 + ridgeRim * 0.4, 0.0, 1.0);
`;
    case 17:
      return `
  vec2 rayOrig = focalP + vec2(cos(u_angle), sin(u_angle)) * 0.32;
  vec2 delta = p - rayOrig;
  float rayAngle = atan(delta.y, delta.x);
  float beamAxis = u_variant < 0.5
    ? dot(p - focalP, vec2(cos(u_angle + 1.5708), sin(u_angle + 1.5708)))
    : rayAngle * 0.65;

  float turb = fbm(pRot * 1.45 + vec2(u_seed * 0.07, 3.1), 3);
  float sFreq = 5.0 + floor(u_density * 9.0);
  float shaftA = pow(max(0.0, sin(beamAxis * sFreq + turb * (1.1 + u_warp * 1.4))), 2.8);
  float shaftB = pow(max(0.0, cos(beamAxis * (sFreq * 0.55) - turb * 1.2 + u_variant * 4.0)), 2.2);

  float radialAtten = exp(-length(p - focalP) * (1.15 - 0.38 * u_depth));
  float forwardScatter = pow(clamp(1.0 - distFocal * 0.75, 0.0, 1.0), 2.4);
  float horizonFog = smoothstep(-0.55, 0.6, -p.y + (fbm(p * 1.8, 3) - 0.5) * 0.32);

  float dustGrid = valueNoise(p * 82.0 + vec2(u_seed * 0.2));
  float glints = pow(clamp((dustGrid - 0.84) / 0.16, 0.0, 1.0), 4.0) * radialAtten * (0.4 + 0.6 * u_glow);

  if (u_isLight > 0.5) {
    vec3 fogFar = mix(u_primary * 0.94, u_secondary * 0.88, horizonFog * 0.45);
    col = mix(fogFar, u_base, clamp(radialAtten * 0.78 + forwardScatter * 0.25, 0.0, 1.0));
    col = mix(col, u_secondary, shaftB * radialAtten * 0.22);
    col = mix(col, u_highlight, clamp((shaftA * 0.58 + forwardScatter * 0.35) * radialAtten * (0.5 + 0.4 * u_glow), 0.0, 0.92));
    col += u_highlight * glints * 0.25;
  } else {
    vec3 fogBase = mix(u_base * 0.84, u_primary * 0.55, horizonFog * 0.58);
    col = mix(fogBase, u_primary * 0.82, radialAtten * 0.68);
    col += u_secondary * shaftB * radialAtten * (0.32 + 0.42 * u_glow);
    col += mix(u_accent, u_highlight, 0.42) * shaftA * radialAtten * (0.48 + 0.62 * u_glow);
    col += u_highlight * forwardScatter * (0.28 + 0.45 * u_glow);
    col += u_highlight * glints * 0.52;
  }
  alphaEnergy = clamp(radialAtten * (0.42 + shaftA * 0.48) + forwardScatter * 0.3, 0.0, 1.0);
`;
    case 19:
      return `
  vec2 tp = pRot / max(0.55, u_geoScale);
  float det = 0.55 + 0.45 * u_surfaceDetail;
  float studioLight = clamp(0.55 + dot(p - focalP, vec2(cos(u_angle), sin(u_angle))) * 0.65, 0.0, 1.0);

  if (u_variant < 0.25) {
    // Tactile cotton paper & fine perpendicular linen textile weave with sculpted directional wash
    float weaveFreq = 85.0 + u_density * 85.0;
    float warpThread = sin(tp.x * weaveFreq + (valueNoise(tp * 14.0) - 0.5) * 1.4);
    float weftThread = sin(tp.y * weaveFreq + (valueNoise(tp * 14.0 + 4.7) - 0.5) * 1.4);
    float weave = (warpThread * 0.5 + weftThread * 0.5) * 0.042 * det;
    float pulp = (fbm(tp * 16.0 + vec2(u_seed * 0.13), 3) - 0.5) * 0.085 * det;
    float fibers = (valueNoise(tp * 48.0) - 0.5) * 0.038 * det;
    vec3 shadowTone = u_isLight > 0.5 ? mix(u_base, u_primary, 0.38) : mix(u_base * 0.85, u_primary, 0.48);
    vec3 litTone = u_isLight > 0.5 ? mix(u_base, u_highlight, 0.65) : mix(u_primary, u_secondary, 0.42);
    vec3 gCol = mix(shadowTone, litTone, clamp(studioLight * 0.72 + radialGlow * 0.35, 0.0, 1.0));
    col = clamp(gCol + vec3(weave + pulp + fibers), 0.0, 1.0);
  } else if (u_variant < 0.50) {
    // Cast architectural concrete & Venetian plaster trowel variation
    float plaster = fbm(tp * 2.4 + vec2(u_seed * 0.21, 1.3), 4);
    float trowel = fbm(tp * 6.5 - vec2(plaster * 0.8), 3);
    float pores = pow(max(0.0, valueNoise(tp * 76.0) - 0.70) / 0.30, 2.0) * 0.085 * det;
    vec3 deepMat = u_isLight > 0.5 ? mix(u_base, u_primary, 0.44) : mix(u_base * 0.78, u_primary, 0.55);
    vec3 midMat = u_isLight > 0.5 ? mix(u_base, u_secondary, 0.26) : mix(u_primary, u_secondary, 0.42);
    col = mix(deepMat, midMat, smoothstep(0.18, 0.82, plaster * 0.65 + trowel * 0.35));
    col = mix(col, u_isLight > 0.5 ? u_highlight : u_accent * 0.55, studioLight * (0.24 + 0.16 * u_glow));
    col -= vec3(pores * (u_isLight > 0.5 ? 0.95 : 0.75));
  } else if (u_variant < 0.76) {
    // True randomized cell-hashed diagonal hairline micro-scratches & film dust flecks
    vec3 ground = mix(u_base, u_primary, (u_isLight > 0.5 ? 0.26 : 0.42) * clamp(radialGlow + studioLight * 0.45, 0.0, 1.0));
    float scratchSum = 0.0;
    for (int octave = 0; octave < 2; octave++) {
      float fOct = float(octave);
      float gridS = 11.0 + fOct * 15.0;
      vec2 sp = tp * gridS;
      vec2 cellId = floor(sp);
      vec2 cellUv = fract(sp) - 0.5;
      float rCheck = hash21(cellId + fOct * 31.7);
      if (rCheck > 0.50) {
        float ang = hash21(cellId + 9.2 + fOct * 13.1) * 6.28318;
        vec2 dirV = vec2(cos(ang), sin(ang));
        vec2 offC = (hash22(cellId + fOct * 7.3) - 0.5) * 0.35;
        vec2 dVec = cellUv - offC;
        float proj = clamp(dot(dVec, dirV), -0.34, 0.34);
        float dSeg = length(dVec - dirV * proj);
        float wLine = 0.015 + 0.01 * fOct;
        scratchSum += (1.0 - smoothstep(wLine, wLine + 0.016, dSeg)) * (0.5 + 0.5 * hash21(cellId + 3.4));
      }
    }
    float dust = pow(clamp((valueNoise(tp * 105.0 + u_seed) - 0.84) / 0.16, 0.0, 1.0), 2.5);
    float fineGrain = (valueNoise(tp * 115.0) - 0.5) * 0.04 * det;
    vec3 markCol = u_isLight > 0.5 ? mix(u_primary, vec3(0.24), 0.65) : u_highlight;
    col = mix(ground + vec3(fineGrain), markCol, clamp(scratchSum * 0.34 * det + dust * 0.42 * det, 0.0, 0.65));
  } else {
    // Speckled archival flecked paper & mineral grit
    float spCell = 52.0 + u_density * 42.0;
    vec2 sGrid = floor(tp * spCell);
    vec2 sUv = fract(tp * spCell) - 0.5;
    float hasSpeck = step(0.80 - det * 0.16, hash21(sGrid + 11.4));
    vec2 speckPos = (hash22(sGrid + 29.1) - 0.5) * 0.65;
    float speckR = 0.08 + 0.18 * hash21(sGrid + 41.9);
    float speck = hasSpeck * (1.0 - smoothstep(speckR, speckR + 0.05, length(sUv - speckPos)));
    float cloud = fbm(tp * 3.2 + vec2(u_seed * 0.17, 5.2), 4);
    float grit = valueNoise(tp * 88.0) - 0.5;
    vec3 toneA = u_base;
    vec3 toneB = u_isLight > 0.5 ? mix(u_base, u_primary, 0.34) : mix(u_base, u_primary, 0.48);
    vec3 speckCol = u_isLight > 0.5 ? mix(u_accent, vec3(0.14, 0.15, 0.18), 0.58) : u_highlight;
    col = mix(toneA, toneB, smoothstep(0.22, 0.78, cloud)) + vec3(grit * 0.06 * det);
    col = mix(col, speckCol, speck * (0.48 + 0.38 * det));
  }
  alphaEnergy = 0.42;
`;
    case 20:
      return `
  // Optical Light Leaks, Film Burns, Hexagonal Aperture Flares, String Lights & Black Prism Arcs
  vec3 darkGround = u_variant >= 0.74
    ? vec3(0.015, 0.016, 0.022)
    : mix(min(u_base, vec3(0.055, 0.06, 0.085)), u_primary * 0.15, 0.32);
  col = darkGround;

  if (u_variant < 0.24) {
    // Warm vintage film burn & organic corner/edge light leaks
    vec2 edgeA = vec2(u_variant < 0.12 ? -0.68 : 0.68, -0.15 + sin(u_seed) * 0.28);
    vec2 edgeB = vec2(-edgeA.x * 0.72, 0.35);
    float warpN = fbm(pRot * 2.1 + vec2(u_seed * 0.11), 3) * 0.28;
    float leak1 = exp(-length((p - edgeA) * vec2(0.85, 1.35) + vec2(warpN, -warpN * 0.6)) * (2.2 - u_depth * 0.6));
    float leak2 = exp(-length((p - edgeB) * vec2(1.1, 0.75) - vec2(warpN * 0.7, warpN)) * 2.5);
    float streak = exp(-abs((pRot.y - focalP.y * 0.4) * (5.5 - u_glow * 2.0))) * exp(-abs(pRot.x) * 1.1);
    float dust = pow(clamp((valueNoise(p * 86.0 + u_seed) - 0.86) / 0.14, 0.0, 1.0), 3.0) * clamp(leak1 + leak2, 0.0, 1.0);
    col += mix(u_primary, u_secondary, 0.45) * leak1 * (0.85 + 0.45 * u_glow);
    col += u_accent * pow(leak1, 1.8) * (0.75 + 0.55 * u_glow);
    col += u_secondary * leak2 * (0.48 + 0.38 * u_glow);
    col += mix(u_accent, u_highlight, 0.65) * streak * (0.42 + 0.45 * u_glow);
    col += u_highlight * dust * 0.55;
    alphaEnergy = clamp(leak1 + leak2 + streak, 0.0, 1.0);
  } else if (u_variant < 0.48) {
    // Sunburst Flare + True Polygonal Hexagonal Aperture Ghosts
    vec2 d = p - focalP;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float core = exp(-r * 11.0) * 1.2 + exp(-r * 3.6) * 0.55;
    float anamorphic = exp(-abs(d.y) * (16.0 - 5.0 * u_glow)) * exp(-abs(d.x) * 1.25);
    float rays = pow(max(0.0, cos(ang * 8.0 + u_angle)), 12.0) * exp(-r * 2.3) * 0.48;
    float rays2 = pow(max(0.0, cos(ang * 14.0 - u_angle * 0.5)), 16.0) * exp(-r * 3.1) * 0.32;

    col += u_highlight * core * (0.75 + 0.45 * u_glow);
    col += mix(u_accent, u_highlight, 0.55) * anamorphic * (0.7 + 0.55 * u_glow);
    col += u_secondary * (rays + rays2) * (0.65 + 0.5 * u_glow);

    // True Hexagonal Aperture Ghost Polygons along axis
    for (int i = 1; i <= 5; i++) {
      float fi = float(i);
      vec2 gPos = mix(focalP, -focalP * 0.9, fi * 0.28);
      float gRad = (0.042 + 0.028 * fi) * max(0.7, u_geoScale);
      vec2 hp = abs(p - gPos);
      hp = vec2(max(hp.x * 0.866025 + hp.y * 0.5, hp.y), 0.0);
      float hexD = hp.x - gRad;
      float hexFill = (1.0 - smoothstep(-0.008, 0.012, hexD)) * (0.45 + 0.55 * smoothstep(-gRad * 0.4, 0.0, hexD));
      vec3 gCol = (i % 2 == 0) ? u_accent : u_secondary;
      col += gCol * hexFill * (0.16 + 0.18 * u_glow);
    }
    alphaEnergy = clamp(core + anamorphic + rays, 0.0, 1.0);
  } else if (u_variant < 0.74) {
    // Crisscrossing Catenary String / Fairy Lights & Lush Warm Bokeh Discs
    for (int strand = 0; strand < 3; strand++) {
      float fs = float(strand);
      float yOff = strand == 0 ? 0.34 : (strand == 1 ? 0.14 : -0.08);
      float tilt = (strand == 1 ? -0.14 : 0.12);
      float sag = 0.22 + fs * 0.08;
      float wireY = yOff + p.x * tilt - sag * (1.0 - p.x * p.x * 1.15);
      float wire = smoothstep(0.0038, 0.001, abs(p.y - wireY));
      col += mix(u_primary, vec3(0.24), 0.5) * wire * 0.42;

      for (int b = 0; b < 9; b++) {
        float bx = -0.78 + float(b) * 0.195 + fs * 0.055;
        float by = yOff + bx * tilt - sag * (1.0 - bx * bx * 1.15) - 0.022;
        float distB = length(p - vec2(bx, by));
        float bulbCore = exp(-distB * distB * 2400.0);
        float bulbHalo = exp(-distB * (11.0 - 3.5 * u_glow));
        vec3 bulbCol = (b % 2 == 0) ? u_highlight : u_accent;
        col += bulbCol * bulbHalo * (0.5 + 0.46 * u_glow) + u_highlight * bulbCore * 0.98;
      }
    }
    for (int k = 0; k < 14; k++) {
      float fk = float(k) + 1.0;
      vec2 bkP = vec2((hash11(fk * 17.3 + u_seed) - 0.5) * 1.5, (hash11(fk * 31.7 + u_seed) - 0.5) * 0.88);
      float br = 0.038 + 0.062 * hash11(fk * 11.9);
      float d = length(p - bkP);
      float disc = smoothstep(br, br - 0.016, d) * (0.48 + 0.52 * smoothstep(0.0, br, d));
      col += mix(u_accent, u_highlight, hash11(fk * 5.3)) * disc * (0.14 + 0.18 * u_glow);
    }
    alphaEnergy = 0.76;
  } else {
    // Sleek Glowing Prism Glass Ribbon & Dichroic Edge Crescent on Deep Pitch Black
    vec2 q = pRot * (1.75 / max(0.55, u_geoScale));
    float cWave = sin(q.x * 1.85 + fbm(q * 1.2 + u_seed * 0.1, 3) * (2.2 + u_warp * 1.6));
    float distEdge = abs(q.y - cWave * 0.42);
    float ribbonCore = exp(-distEdge * (14.0 - u_glow * 4.0));
    float ribbonVeil = exp(-distEdge * 3.8) * step(q.y, cWave * 0.42 + 0.18);
    vec3 prismSpec = spectralHue(q.x * 0.28 + cWave * 0.22 + u_variant);
    col += mix(u_secondary, prismSpec, 0.72) * ribbonVeil * (0.38 + 0.38 * u_glow);
    col += mix(prismSpec, u_highlight, 0.6) * ribbonCore * (0.82 + 0.45 * u_glow);
    alphaEnergy = clamp(ribbonCore + ribbonVeil * 0.7, 0.0, 1.0);
  }
`;
    case 0:
      return `
  if (u_variant >= 0.65) {
    // Clean Smooth Curved Gradient Fold Mesh (editorial purple/magenta/amber swooping fold)
    vec2 q = pRot;
    float foldCurve = q.y - (sin(q.x * 1.85 + u_seed * 0.12) * 0.28 + q.x * q.x * 0.25 - 0.12);
    float foldMask = smoothstep(-0.08, 0.22, foldCurve);
    float ridgeGlow = exp(-abs(foldCurve) * (4.5 - u_depth * 1.4));
    vec3 upperSweep = mix(u_base * 0.85, u_primary, smoothstep(-0.6, 0.75, q.x * 0.5 + q.y * 0.6));
    vec3 lowerGlow = mix(u_secondary, u_accent, clamp(0.4 + q.y * -0.5 + radialGlow * 0.45, 0.0, 1.0));
    lowerGlow = mix(lowerGlow, u_highlight, exp(-length(p - vec2(focalP.x * 0.5, -0.35)) * 2.2) * (0.35 + 0.35 * u_glow));
    col = mix(lowerGlow, upperSweep, foldMask);
    col = mix(col, mix(u_accent, u_highlight, 0.45), ridgeGlow * (0.18 + 0.24 * u_glow));
    alphaEnergy = clamp(0.45 + ridgeGlow * 0.5, 0.0, 1.0);
  } else {
    vec2 c = curlField(pRot * (1.1 + u_warp * 0.9) + vec2(u_seed * 0.17, 2.3));
    float f1 = fbm(pRot * 1.45 + c * (0.65 + u_warp * 0.85), 4);
    float f2 = fbm(pRot * 2.15 - c * 0.55 + vec2(4.1, 1.9), 3);
    vec2 pole3 = -focalP * 0.85 + vec2(sin(u_angle) * 0.22, cos(u_angle) * 0.18);
    float glow3 = exp(-length(p - pole3 + c * 0.12) * 1.65);

    if (u_isLight > 0.5) {
      col = mix(u_base, mix(u_base, u_primary, 0.58), smoothstep(0.16, 0.86, f1) * (0.48 + 0.38 * u_depth));
      col = mix(col, mix(u_base, u_secondary, 0.52), smoothstep(0.3, 0.92, f2) * 0.46);
      col = mix(col, mix(u_base, u_accent, 0.42), glow3 * 0.36);
      col = mix(col, u_highlight, radialGlow * (0.24 + 0.28 * u_glow));
    } else {
      col = mix(u_base * 0.85, u_primary * 0.94, smoothstep(0.16, 0.86, f1) * (0.48 + 0.42 * u_depth));
      col = mix(col, u_secondary * 0.92, smoothstep(0.28, 0.92, f2) * 0.48);
      col = mix(col, u_accent * 0.82, glow3 * (0.28 + 0.22 * u_glow));
      col += u_accent * radialGlow * (0.2 + 0.42 * u_glow);
      col += u_highlight * exp(-distFocal * 4.0) * (0.1 + 0.2 * u_glow);
    }
    alphaEnergy = clamp(f1 * 0.32 + radialGlow * 0.45, 0.0, 0.85);
  }
`;
    case 7:
    default:
      return `
  float mist = fbm(pRot * 1.45 + vec2(u_seed * 0.11, u_variant * 5.0), 3);
  float b1 = exp(-length(p - focalP) * (1.35 - 0.35 * u_depth));
  float rimGrad = smoothstep(-0.85, 0.9, pRot.x * 0.65 + pRot.y * 0.35);
  float sweep = exp(-abs(pRot.y - sin(pRot.x * 1.8 + u_seed * 0.12) * 0.24) * 2.8);
  if (u_isLight > 0.5) {
    col = mix(u_base, mix(u_base, u_primary, 0.52), b1 * 0.72 + mist * 0.28);
    col = mix(col, mix(u_base, u_secondary, 0.38), rimGrad * 0.45);
    col = mix(col, u_accent, sweep * (0.14 + 0.16 * u_glow));
    col = mix(col, u_highlight, exp(-distFocal * 2.9) * (0.22 + 0.24 * u_glow));
  } else {
    col = mix(u_base * 0.85, u_primary * 0.82, b1 * (0.58 + 0.32 * u_depth) + mist * 0.24);
    col = mix(col, u_secondary * 0.52, rimGrad * 0.38 * (0.4 + 0.6 * u_depth));
    col += u_accent * (radialGlow * 0.22 + sweep * 0.14) * (0.4 + 0.6 * u_glow);
    col += u_highlight * exp(-distFocal * 3.4) * (0.14 + 0.22 * u_glow);
  }
  alphaEnergy = clamp(b1 * 0.45 + mist * 0.18 + sweep * 0.16, 0.0, 0.82);
`;
  }
}

function buildModeFragmentShader(mode: number): string {
  const isRaymarch = mode === 1 || mode === 2 || mode === 3 || mode === 18;
  const allowMacroZoom =
    mode !== 1 && mode !== 2 && mode !== 3 && mode !== 15 && mode !== 18 && mode !== 19;
  const needsVoronoi = mode === 4 || mode === 9;
  const needsOrb = mode === 1 || mode === 8 || mode === 14;
  const needsSilk = mode === 12;
  const needsTerrain = mode === 16;

  return `${COMMON_GLSL_HEADER}
${needsVoronoi ? VORONOI_SNIPPET : ''}
${needsOrb ? ORB_BACKDROP_SNIPPET : ''}
${isRaymarch ? buildRaymarchHelpers(mode) : ''}
${needsSilk ? SILK_SNIPPET : ''}
${needsTerrain ? TERRAIN_SNIPPET : ''}

void main() {
  vec2 uvTopDown = vec2(
    u_tileOffset.x + v_localUv.x * u_tileScale.x,
    u_tileOffset.y + (1.0 - v_localUv.y) * u_tileScale.y
  );

  float aspect = u_fullRes.x / max(1.0, u_fullRes.y);
  // +Y = UP so 3D raymarchers, podiums, arches, and hanging lights stay upright
  vec2 p = vec2((uvTopDown.x - 0.5) * aspect, 0.5 - uvTopDown.y);
  vec2 focalP = vec2((u_focal.x - 0.5) * aspect, 0.5 - u_focal.y);
  vec2 pRaw = p;

  if (u_compMode == 4 && ${allowMacroZoom ? 'true' : 'false'}) {
    p = focalP + (p - focalP) * clamp(u_macroZoom, 0.74, 1.0);
  } else if (u_compMode == 5 && ${isRaymarch ? 'false' : 'true'}) {
    float perspY = clamp(0.72 + (0.5 - uvTopDown.y) * 0.58, 0.45, 1.42);
    p = vec2(p.x / perspY, (p.y + 0.14) / perspY - 0.14);
  }

  vec2 dir = vec2(cos(u_angle), sin(u_angle));
  vec2 ortho = vec2(-dir.y, dir.x);
  vec2 pRot = vec2(dot(p, dir), dot(p, ortho));

  float distFocal = length(p - focalP);
  float radialGlow = exp(-distFocal * (2.2 - u_depth * 0.95));

  vec3 col = u_base;
  float alphaEnergy = 0.0;

  ${getModeBodyGlsl(mode)}

  if (u_negSpace > 0.01) {
    vec2 axisNorm = normalize(length(u_negAxis) > 0.001 ? u_negAxis : vec2(1.0, 0.2));
    float proj = dot(pRaw - focalP, axisNorm);
    float negMask = smoothstep(-0.18, 0.48, proj) * clamp(u_negSpace, 0.0, 1.0);
    vec3 cleanZone = u_isLight > 0.5
      ? mix(u_base, u_primary, 0.18)
      : mix(u_base, u_primary, 0.22);
    col = mix(col, cleanZone, negMask * 0.42);
    alphaEnergy *= (1.0 - negMask * 0.42);
  }

  if (u_transparent < 0.5) {
    vec3 sCurve = col * col * (3.0 - 2.0 * col);
    col = mix(col, sCurve, 0.14);
  }

  vec2 pix = mod(u_tileOffset * u_fullRes + gl_FragCoord.xy, 2048.0);
  float d1 = hash21(pix);
  float d2 = hash21(pix + vec2(17.37, 43.19));
  float triDither = (d1 + d2 - 1.0) / 255.0;
  col = clamp(col + triDither, 0.0, 1.0);

  if (u_transparent > 0.5) {
    outColor = vec4(col, clamp(alphaEnergy, 0.0, 1.0));
  } else {
    outColor = vec4(col, 1.0);
  }
}`;
}

interface CachedProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

interface WebGLContextState {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  vs: WebGLShader;
  programs: Map<number, CachedProgram>;
}

const UNIFORM_NAMES = [
  'u_fullRes',
  'u_tileOffset',
  'u_tileScale',
  'u_seed',
  'u_variant',
  'u_warp',
  'u_base',
  'u_primary',
  'u_secondary',
  'u_accent',
  'u_highlight',
  'u_focal',
  'u_angle',
  'u_density',
  'u_glow',
  'u_depth',
  'u_lineWeight',
  'u_isLight',
  'u_transparent',
  'u_geoScale',
  'u_compMode',
  'u_macroZoom',
  'u_negSpace',
  'u_negAxis',
  'u_surfaceDetail',
];

let cachedCtxState: WebGLContextState | null = null;

function getWebGLContextState(): WebGLContextState | null {
  if (typeof document === 'undefined') return null;
  if (cachedCtxState && !cachedCtxState.gl.isContextLost()) {
    return cachedCtxState;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 768;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return null;

    const vs = gl.createShader(gl.VERTEX_SHADER);
    if (!vs) return null;
    gl.shaderSource(vs, VERTEX_SHADER_SRC);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      gl.deleteShader(vs);
      return null;
    }

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    cachedCtxState = { canvas, gl, vs, programs: new Map() };
    return cachedCtxState;
  } catch {
    return null;
  }
}

function getModeProgram(state: WebGLContextState, mode: number): CachedProgram | null {
  const existing = state.programs.get(mode);
  if (existing) return existing;

  const { gl, vs } = state;
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!fs) return null;

  gl.shaderSource(fs, buildModeFragmentShader(mode));
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(fs);
    return null;
  }
  gl.bindAttribLocation(program, 0, 'a_pos');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of UNIFORM_NAMES) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  const cached: CachedProgram = { program, uniforms };
  state.programs.set(mode, cached);
  return cached;
}

function rgbStr(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(Math.max(0, Math.min(1, rgb[0])) * 255);
  const g = Math.round(Math.max(0, Math.min(1, rgb[1])) * 255);
  const b = Math.round(Math.max(0, Math.min(1, rgb[2])) * 255);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

function renderSoftwareFallback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: ShaderRenderOptions
) {
  if (!opts.transparentBackground) {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, rgbStr(opts.baseRgb, 1));
    bgGrad.addColorStop(0.55, rgbStr(opts.primaryRgb, 0.35));
    bgGrad.addColorStop(1, rgbStr(opts.baseRgb, 1));
    ctx.fillStyle = opts.baseRgb ? rgbStr(opts.baseRgb, 1) : '#050814';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  const fx = opts.focalPoint[0] * width;
  const fy = opts.focalPoint[1] * height;
  const rad = Math.max(width, height) * (0.55 + opts.depth * 0.38);

  const g1 = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad);
  g1.addColorStop(0, rgbStr(opts.highlightRgb, opts.transparentBackground ? 0.32 : 0.28 + opts.glow * 0.25));
  g1.addColorStop(0.35, rgbStr(opts.accentRgb, 0.26 + opts.glow * 0.2));
  g1.addColorStop(0.75, rgbStr(opts.primaryRgb, 0.2 + opts.depth * 0.18));
  g1.addColorStop(1, rgbStr(opts.baseRgb, 0));
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const sx = width * (1 - opts.focalPoint[0] * 0.65);
  const sy = height * (1 - opts.focalPoint[1] * 0.65);
  const g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 0.85);
  g2.addColorStop(0, rgbStr(opts.secondaryRgb, 0.24 + opts.depth * 0.18));
  g2.addColorStop(1, rgbStr(opts.baseRgb, 0));
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);
}

const yieldFrame = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

// Serializes all GPU access to the shared offscreen WebGL2 context so concurrent
// stage previews, batch items, quality checks, and exports never clobber uniforms or tiles.
let webglRenderMutex: Promise<void> = Promise.resolve();

function runWithWebGLMutex<T>(task: () => Promise<T>): Promise<T> {
  const prev = webglRenderMutex;
  let release!: () => void;
  webglRenderMutex = new Promise<void>((res) => {
    release = res;
  });
  return prev.then(
    () => task().finally(release),
    () => task().finally(release)
  );
}

export async function renderWebGLFieldToCanvas(
  targetCtx: CanvasRenderingContext2D,
  targetWidth: number,
  targetHeight: number,
  opts: ShaderRenderOptions,
  signal?: AbortSignal
): Promise<void> {
  if (signal?.aborted) {
    throw new DOMException('Render aborted', 'AbortError');
  }

  return runWithWebGLMutex(async () => {
    if (signal?.aborted) {
      throw new DOMException('Render aborted', 'AbortError');
    }

    const mode = shaderStyleToMode(opts.style);
    const ctxState = getWebGLContextState();
    const modeProg = ctxState ? getModeProgram(ctxState, mode) : null;

    if (!ctxState || !modeProg) {
      renderSoftwareFallback(targetCtx, targetWidth, targetHeight, opts);
      return;
    }

    const { gl, canvas: glCanvas } = ctxState;
    const { program, uniforms } = modeProg;
    const tileMax = mode === 1 || mode === 2 || mode === 3 || mode === 5 || mode === 18 ? 512 : 768;

    gl.useProgram(program);
    gl.disable(gl.BLEND);
    gl.uniform2f(uniforms.u_fullRes, targetWidth, targetHeight);
    gl.uniform1f(uniforms.u_seed, opts.seedFloat);
    gl.uniform1f(uniforms.u_variant, opts.variantFloat ?? 0.25);
    gl.uniform1f(uniforms.u_warp, opts.warp ?? 0.45);
    gl.uniform3fv(uniforms.u_base, opts.baseRgb);
    gl.uniform3fv(uniforms.u_primary, opts.primaryRgb);
    gl.uniform3fv(uniforms.u_secondary, opts.secondaryRgb);
    gl.uniform3fv(uniforms.u_accent, opts.accentRgb);
    gl.uniform3fv(uniforms.u_highlight, opts.highlightRgb);
    gl.uniform2fv(uniforms.u_focal, opts.focalPoint);
    gl.uniform1f(uniforms.u_angle, opts.lightAngle);
    gl.uniform1f(uniforms.u_density, opts.density);
    gl.uniform1f(uniforms.u_glow, opts.glow);
    gl.uniform1f(uniforms.u_depth, opts.depth);
    gl.uniform1f(uniforms.u_lineWeight, opts.lineWeight);
    gl.uniform1f(uniforms.u_isLight, opts.isLightTheme ? 1.0 : 0.0);
    gl.uniform1f(uniforms.u_transparent, opts.transparentBackground ? 1.0 : 0.0);
    gl.uniform1f(uniforms.u_geoScale, opts.geometryScale);
    gl.uniform1i(uniforms.u_compMode, compositionModeToInt(opts.compositionMode));
    gl.uniform1f(uniforms.u_macroZoom, opts.macroZoom ?? 1.0);
    gl.uniform1f(uniforms.u_negSpace, opts.negSpaceWeight ?? 0.0);
    gl.uniform2fv(uniforms.u_negAxis, opts.negSpaceAxis ?? [1.0, 0.25]);
    gl.uniform1f(uniforms.u_surfaceDetail, opts.surfaceDetail ?? 0.45);

    const cols = Math.ceil(targetWidth / tileMax);
    const rows = Math.ceil(targetHeight / tileMax);
    const totalTiles = cols * rows;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (signal?.aborted) {
          throw new DOMException('Render aborted', 'AbortError');
        }

        const x0 = col * tileMax;
        const y0 = row * tileMax;
        const tw = Math.min(tileMax, targetWidth - x0);
        const th = Math.min(tileMax, targetHeight - y0);

        if (glCanvas.width !== tw || glCanvas.height !== th) {
          glCanvas.width = tw;
          glCanvas.height = th;
        }

        gl.viewport(0, 0, tw, th);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform2f(uniforms.u_tileOffset, x0 / targetWidth, y0 / targetHeight);
        gl.uniform2f(uniforms.u_tileScale, tw / targetWidth, th / targetHeight);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        targetCtx.drawImage(glCanvas, 0, 0, tw, th, x0, y0, tw, th);

        if (totalTiles > 1) {
          await yieldFrame();
        }
      }
    }
  });
}
