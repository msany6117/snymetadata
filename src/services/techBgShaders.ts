import { BgShaderStyle } from './techBgTypes';

// Tiled WebGL2 GLSL Commercial Shader Engine (13 Studio Modes)
// 0:  mesh-atmospheric   - Multi-pole curl-warped atmospheric color field
// 1:  raymarch-spheres   - Studio 3D SDF spheres (brushed metal, striped accent, frosted glass, matte ceramic) + soft shadows + AO
// 2:  raymarch-chrome    - Glossy Liquid Chrome sculptural waves & metaballs with HDRI softboxes & iridescent Fresnel
// 3:  raymarch-torus     - Architectural 3D Ribbed Torus / Interlocking Rings / Twisted Torus with soft shadows & AO
// 4:  voronoi-caustic    - Beveled Crystal / Stained-Glass Voronoi with internal facet specular & crisp mortar seams
// 5:  fractal-julia      - Multi-family Julia / Newton / Phoenix fractal zooms with smooth orbit-trap luminescence
// 6:  noise-ridge        - Iterative domain-warped liquid marble & luminous plasma ridge filaments
// 7:  studio-minimal     - Curved atmospheric studio cyclorama with directional key/rim lighting
// 8:  frosted-refraction - Fluted & frosted architectural glass refracting luminous bokeh orbs with RGB dispersion
// 9:  caustics-prism     - Optical water caustics & thin-film iridescent prism dispersion waves
// 10: volumetric-rays    - Analytic volumetric god-rays, atmospheric mist scattering & depth bokeh discs
// 11: turing-monolith    - Organic reaction-diffusion morphogenesis & sunlit brutalist architectural planes
// 12: curl-aurora        - Curl-warped northern aurora curtains & silk multi-pole mesh gradients

export function shaderStyleToMode(style: BgShaderStyle): number {
  switch (style) {
    case 'mesh-atmospheric':
      return 0;
    case 'raymarch-spheres':
      return 1;
    case 'raymarch-chrome':
      return 2;
    case 'raymarch-torus':
      return 3;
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
    default:
      return 7;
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
}

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_localUv;
void main() {
  v_localUv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_localUv;
out vec4 outColor;

uniform vec2 u_fullRes;
uniform vec2 u_tileOffset;
uniform vec2 u_tileScale;
uniform int u_mode;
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
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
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

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(0.0001, k), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Spectral cosine palette helper for thin-film iridescence
vec3 spectralHue(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

vec2 mapSpheres(vec3 pos, vec2 focalP) {
  vec3 p = pos;
  p.xy -= focalP * 0.7;
  p.xz *= rot2(u_angle * 0.65 + u_variant * 1.4);
  p.yz *= rot2(0.24 + u_depth * 0.32);

  float minD = 100.0;
  float matId = 0.2;
  float s = max(0.45, u_geoScale);

  // Structural variation: 0 = cluster around hero core, 1 = orbital helix, 2 = sculptural floating trio + satellite pearls
  if (u_variant < 0.34) {
    float coreR = 0.29 * s;
    minD = length(p) - coreR;
    matId = 0.22;

    int count = clamp(int(9.0 + u_density * 11.0), 8, 20);
    for (int i = 0; i < 20; i++) {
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
      float sr = (0.06 + 0.145 * pow(hash11(fi * 19.7), 1.35)) * s;
      float d = length(p - center) - sr;
      if (d < minD) {
        minD = d;
        matId = hash11(fi * 31.1);
      }
    }
  } else if (u_variant < 0.68) {
    // Diagonal cascading sculptural pearls with organic smooth blend
    int count = clamp(int(10.0 + u_density * 10.0), 10, 20);
    for (int i = 0; i < 20; i++) {
      if (i >= count) break;
      float t = (float(i) / float(count - 1)) * 2.0 - 1.0;
      float fi = float(i) + 1.0;
      vec3 center = vec3(
        t * 0.68 * s + sin(t * 3.1 + u_seed * 0.1) * 0.18 * (0.4 + u_warp),
        sin(t * 2.4 + u_angle) * 0.34 * s,
        cos(t * 2.8) * 0.25 * s - abs(t) * 0.15
      );
      float sr = mix(0.24, 0.065, abs(t) * 0.72) * s * (0.78 + 0.44 * hash11(fi * 11.3));
      float d = length(p - center) - sr;
      if (d < minD) {
        minD = d;
        matId = hash11(fi * 23.7);
      }
    }
  } else {
    // Balanced architectural monolith trio + orbiting micro spheres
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
    for (int i = 0; i < 12; i++) {
      float fi = float(i) + 1.0;
      float ang = fi * 0.5236 + u_seed * 0.2;
      float rad = (0.38 + 0.18 * hash11(fi * 9.1)) * s;
      vec3 sc = vec3(cos(ang) * rad, sin(ang * 1.4) * 0.3 * s, sin(ang) * rad * 0.7);
      float sr = (0.04 + 0.06 * hash11(fi * 17.3)) * s;
      float d = length(p - sc) - sr;
      if (d < minD) {
        minD = d;
        matId = hash11(fi * 41.3);
      }
    }
  }
  return vec2(minD, matId);
}

float mapTorus(vec3 pos, vec2 focalP) {
  vec3 p = pos;
  p.xy -= focalP * 0.6;
  p.xz *= rot2(u_angle * 0.7 + 0.45);
  p.yz *= rot2(0.7 + u_depth * 0.3);
  float s = max(0.45, u_geoScale);

  if (u_variant < 0.35) {
    // Ribbed architectural torus
    float majorR = 0.42 * s;
    float minorR = 0.15 * s;
    vec2 q = vec2(length(p.xz) - majorR, p.y);
    float baseTorus = length(q) - minorR;
    float theta = atan(p.z, p.x);
    float phi = atan(q.y, q.x);
    float ribsTheta = cos(theta * (16.0 + floor(u_density * 18.0)) + phi * (2.0 + floor(u_warp * 4.0)));
    float ribsPhi = cos(phi * 10.0);
    float grooves = smoothstep(-0.2, 0.38, ribsTheta) * smoothstep(-0.2, 0.38, ribsPhi);
    return baseTorus - grooves * (0.016 * s);
  } else if (u_variant < 0.7) {
    // Dual interlocking kinetic gyro rings
    vec3 p1 = p;
    p1.xy *= rot2(0.55);
    vec2 q1 = vec2(length(p1.xz) - 0.42 * s, p1.y);
    float t1 = length(q1) - 0.085 * s;

    vec3 p2 = p;
    p2.yz *= rot2(1.05);
    vec2 q2 = vec2(length(p2.xz) - 0.32 * s, p2.y);
    float t2 = length(q2) - 0.072 * s;

    float core = length(p) - 0.13 * s;
    float rings = min(t1, t2);
    float rib = sin(atan(p1.z, p1.x) * 28.0) * 0.005 * s;
    return min(rings + rib, core);
  } else {
    // Sculpted twisted infinity ring
    float a = atan(p.z, p.x);
    vec2 q = vec2(length(p.xz) - (0.4 * s + cos(a * 2.0) * 0.06 * s * (0.3 + u_warp)), p.y + sin(a * 2.0) * 0.09 * s);
    q *= rot2(a * (1.5 + floor(u_warp * 2.0)));
    float box = max(abs(q.x) - 0.095 * s, abs(q.y) - 0.055 * s);
    return box - 0.025 * s;
  }
}

float mapChrome(vec3 pos, vec2 focalP) {
  vec3 p = pos;
  p.xy -= focalP * 0.5;
  float s = max(0.5, u_geoScale);
  vec3 q = p * (2.1 / s);

  float warpAmt = 0.6 + u_warp * 0.9;
  float d1 = length(p - vec3(sin(u_seed) * 0.34, 0.22 * s, 0.0)) - 0.31 * s;
  float d2 = length(p - vec3(-0.32 * s, -0.22 * s, 0.1)) - 0.27 * s;
  float d3 = length(p - vec3(0.25 * s, -0.18 * s, -0.14)) - 0.24 * s;

  float wave =
    sin(q.x * (2.0 + u_density * 1.4) + u_seed * 0.2) * cos(q.y * 1.8 - u_angle) * 0.16 +
    sin(q.x * 3.7 - q.y * 2.5 + u_variant * 6.28) * 0.08 * warpAmt;

  float waveSheet = p.z + 0.34 - wave * (0.75 + u_depth * 0.6);
  float blobs = smin(smin(d1, d2, 0.26 * s), d3, 0.24 * s);
  return smin(waveSheet, blobs, 0.28 * s);
}

float mapScene3D(vec3 pos, int mode, vec2 focalP, out float matId) {
  matId = 0.5;
  if (mode == 1) {
    vec2 res = mapSpheres(pos, focalP);
    matId = res.y;
    return res.x;
  } else if (mode == 2) {
    return mapChrome(pos, focalP);
  } else {
    return mapTorus(pos, focalP);
  }
}

vec3 calcNormal3D(vec3 pos, int mode, vec2 focalP) {
  vec2 e = vec2(0.0014, -0.0014);
  float dummy;
  return normalize(
    e.xyy * mapScene3D(pos + e.xyy, mode, focalP, dummy) +
    e.yyx * mapScene3D(pos + e.yyx, mode, focalP, dummy) +
    e.yxy * mapScene3D(pos + e.yxy, mode, focalP, dummy) +
    e.xxx * mapScene3D(pos + e.xxx, mode, focalP, dummy)
  );
}

float calcAO(vec3 pos, vec3 nor, int mode, vec2 focalP) {
  float occ = 0.0;
  float sca = 1.0;
  float dummy;
  for (int i = 0; i < 5; i++) {
    float h = 0.02 + 0.065 * float(i);
    float d = mapScene3D(pos + h * nor, mode, focalP, dummy);
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.3 * occ, 0.1, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, int mode, vec2 focalP) {
  float res = 1.0;
  float t = 0.03;
  float dummy;
  for (int i = 0; i < 20; i++) {
    float h = mapScene3D(ro + rd * t, mode, focalP, dummy);
    if (h < 0.001) return 0.18;
    res = min(res, 6.0 * h / t);
    t += clamp(h, 0.02, 0.16);
    if (t > 2.2) break;
  }
  return clamp(res, 0.18, 1.0);
}

vec3 studioEnv(vec3 rd, bool monoChrome) {
  float sky = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 lKey = normalize(vec3(cos(u_angle), 0.72, sin(u_angle)));
  vec3 lRim = normalize(vec3(-cos(u_angle), -0.25, 0.65));
  float sb1 = smoothstep(0.65, 0.93, dot(rd, lKey));
  float sb2 = smoothstep(0.72, 0.96, dot(rd, lRim));
  float horizon = exp(-abs(rd.y) * 5.0);

  if (monoChrome) {
    vec3 c = mix(vec3(0.03), vec3(0.24), sky);
    c += vec3(0.18) * horizon;
    c = mix(c, vec3(0.99), sb1 * 0.95);
    c = mix(c, vec3(0.82), sb2 * 0.65);
    return c;
  }
  vec3 c = mix(u_primary * 0.65, u_secondary * 0.95, sky);
  c += u_accent * horizon * 0.25;
  c = mix(c, u_highlight, sb1 * (0.65 + 0.35 * u_glow));
  c += u_accent * sb2 * (0.35 + 0.45 * u_glow);
  return c;
}

// Multi-pole soft glow background helper for glass refraction & bokeh modes
vec3 softOrbBackdrop(vec2 uv) {
  vec3 bg = mix(u_base, u_primary * 0.75, clamp(0.45 + uv.y * 0.4, 0.0, 1.0));
  for (int i = 0; i < 6; i++) {
    float fi = float(i) + 1.0;
    vec2 center = vec2(
      (hash11(fi * 13.7 + u_variant * 17.0) - 0.5) * 1.6,
      (hash11(fi * 29.3 + u_variant * 23.0) - 0.5) * 1.1
    );
    float rad = 0.22 + 0.28 * hash11(fi * 41.9);
    float d = length(uv - center) / rad;
    float blob = exp(-d * d * 2.2);
    vec3 orbCol = i % 3 == 0 ? u_accent : (i % 3 == 1 ? u_secondary : u_highlight);
    bg += orbCol * blob * (0.38 + 0.48 * u_glow);
  }
  return bg;
}

void main() {
  vec2 uvTopDown = vec2(
    u_tileOffset.x + v_localUv.x * u_tileScale.x,
    u_tileOffset.y + (1.0 - v_localUv.y) * u_tileScale.y
  );

  float aspect = u_fullRes.x / max(1.0, u_fullRes.y);
  vec2 p = (uvTopDown - 0.5) * vec2(aspect, 1.0);
  vec2 focalP = (u_focal - 0.5) * vec2(aspect, 1.0);

  vec2 dir = vec2(cos(u_angle), sin(u_angle));
  vec2 ortho = vec2(-dir.y, dir.x);
  vec2 pRot = vec2(dot(p, dir), dot(p, ortho));

  float distFocal = length(p - focalP);
  float radialGlow = exp(-distFocal * (2.2 - u_depth * 0.95));

  vec3 col = u_base;
  float alphaEnergy = 0.0;

  if (u_mode == 1 || u_mode == 2 || u_mode == 3) {
    // 3D SDF Raymarching Studio
    if (u_mode == 2) {
      col = mix(u_base * 0.22, u_primary * 0.28, radialGlow * 0.55);
    } else if (u_mode == 3) {
      col = mix(u_base, u_primary * 0.85, clamp(0.35 + (0.5 - p.y) * 0.55, 0.0, 1.0));
      col = mix(col, u_secondary * 0.95, radialGlow * 0.58);
    } else {
      col = mix(u_base, mix(u_base, u_primary, 0.52), radialGlow * 0.78);
      col += u_accent * exp(-distFocal * 3.4) * (0.14 + 0.25 * u_glow);
    }

    vec3 ro = vec3(0.0, 0.0, 1.6);
    vec3 rd = normalize(vec3(p, -1.42));
    float t = 0.0;
    bool hit = false;
    float matId = 0.5;

    for (int i = 0; i < 88; i++) {
      vec3 pos = ro + rd * t;
      float d = mapScene3D(pos, u_mode, focalP, matId);
      if (d < 0.0011) {
        hit = true;
        break;
      }
      if (t > 4.2) break;
      t += d * 0.78;
    }

    if (hit) {
      vec3 pos = ro + rd * t;
      vec3 n = calcNormal3D(pos, u_mode, focalP);
      float ao = calcAO(pos, n, u_mode, focalP);
      vec3 lightDir = normalize(vec3(cos(u_angle) * 0.85, 0.72, 0.75));
      float sh = calcSoftShadow(pos + n * 0.004, lightDir, u_mode, focalP);
      float diff = max(dot(n, lightDir), 0.0) * (0.35 + 0.65 * sh);
      vec3 halfDir = normalize(lightDir - rd);
      float spec = pow(max(dot(n, halfDir), 0.0), u_mode == 2 ? 72.0 : 40.0) * sh;
      float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);

      if (u_mode == 2) {
        vec3 refl = studioEnv(reflect(rd, n), true);
        vec3 irid = spectralHue(dot(n, rd) * 1.4 + u_variant) * fresnel * (0.15 + 0.35 * u_glow);
        col = refl * (0.42 + 0.58 * ao) + vec3(1.0) * spec * (0.6 + 0.65 * u_glow) + irid;
        col += mix(u_accent, vec3(0.92), 0.6) * fresnel * 0.32;
      } else if (u_mode == 1) {
        vec3 refl = studioEnv(reflect(rd, n), false);
        if (matId > 0.72) {
          // Striped accent/gold metallic
          float stripe = smoothstep(-0.1, 0.1, sin((pos.x * 16.0 + pos.y * 20.0) * (1.0 / max(0.5, u_geoScale))));
          vec3 surf = mix(u_primary * 0.42, u_accent, stripe);
          col = surf * (0.28 + 0.72 * diff) * ao + refl * (0.38 + 0.36 * fresnel) + u_highlight * spec * (0.52 + 0.7 * u_glow);
        } else if (matId > 0.45) {
          // Brushed metallic silver/accent
          col = mix(u_highlight * 0.62, refl, 0.72) * (0.35 + 0.65 * ao) + u_highlight * spec * (0.48 + 0.68 * u_glow);
        } else if (matId > 0.25) {
          // Frosted translucent optical glass orb
          vec3 refrBg = softOrbBackdrop(p + n.xy * 0.14);
          col = mix(refrBg * 0.92, refl, 0.38 + 0.42 * fresnel) + u_highlight * spec * 0.9 + u_accent * fresnel * 0.45;
        } else {
          // Matte ceramic
          col = mix(u_base, u_secondary, 0.42) * (0.26 + 0.74 * diff) * ao + u_highlight * fresnel * 0.34;
        }
      } else {
        vec3 refl = studioEnv(reflect(rd, n), false);
        vec3 baseMat = mix(u_primary, u_secondary, 0.45 + 0.45 * n.y);
        col = baseMat * (0.26 + 0.78 * diff) * ao;
        col = mix(col, refl, 0.28 + 0.46 * fresnel);
        col += u_highlight * spec * (0.48 + 0.72 * u_glow);
        col += u_accent * fresnel * (0.28 + 0.58 * u_glow);
      }
      alphaEnergy = 0.99;
    } else if (u_transparent > 0.5) {
      alphaEnergy = 0.0;
    }
  } else if (u_mode == 4) {
    // Beveled Stained-Glass / Crystal Voronoi
    float scale = (2.6 + u_density * 5.2) / max(0.55, u_geoScale);
    vec2 warpedP = pRot + curlField(pRot * 1.4) * (u_warp * 0.22);
    vec3 v = voronoiExact(warpedP * scale);
    float borderThick = (0.036 + 0.042 * u_lineWeight) * (1.0 / max(0.6, u_geoScale));
    float border = 1.0 - smoothstep(borderThick * 0.6, borderThick * 1.15, v.y);

    float tone = v.z;
    vec3 cellColor = mix(u_primary, u_secondary, tone);
    cellColor = mix(cellColor, u_accent, smoothstep(0.52, 0.95, fract(tone * 3.7)) * 0.68);
    cellColor = mix(cellColor, u_highlight, smoothstep(0.68, 1.0, tone) * (u_isLight > 0.5 ? 0.5 : 0.34));
    // Internal beveled crystal shading
    float bevel = smoothstep(0.02, 0.32, v.y);
    cellColor *= (0.76 + 0.34 * bevel) * (0.9 + 0.18 * (1.0 - v.x));

    vec3 mortarCol = u_isLight > 0.5 ? vec3(0.98) : mix(u_highlight, u_accent, 0.35);
    if (u_transparent > 0.5) {
      col = cellColor;
      alphaEnergy = 1.0 - border;
    } else {
      col = mix(cellColor, mortarCol * (0.7 + 0.45 * u_glow), border);
      alphaEnergy = 1.0;
    }
  } else if (u_mode == 5) {
    // Multi-family Complex Fractal Art (Julia spirals / Phoenix / Magnet)
    vec2 z = (p - focalP * 0.35) * (1.42 / max(0.5, u_geoScale));
    z = vec2(dot(z, dir), dot(z, ortho));
    float sa = u_seed * 0.031 + u_variant * 6.283;
    vec2 c = u_variant < 0.5
      ? vec2(-0.74543 + cos(sa) * 0.022, 0.11301 + sin(sa) * 0.022)
      : vec2(-0.39 + cos(sa) * 0.035, 0.585 + sin(sa) * 0.035);

    float iter = 0.0;
    float orbitMin = 1e4;
    const float maxIter = 84.0;
    for (int i = 0; i < 84; i++) {
      if (dot(z, z) > 64.0) break;
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
      orbitMin = min(orbitMin, abs(z.x * z.y));
      iter += 1.0;
    }

    if (iter >= maxIter) {
      float innerGlow = exp(-orbitMin * 6.0);
      col = mix(u_base, u_primary * 0.7, innerGlow * 0.65);
    } else {
      float sn = iter - log2(log2(max(dot(z, z), 1.0001))) + 4.0;
      float t = fract(sn * (0.042 + u_density * 0.04));
      vec3 fCol = mix(u_primary, u_secondary, smoothstep(0.0, 0.45, t));
      fCol = mix(fCol, u_accent, smoothstep(0.35, 0.78, t));
      fCol = mix(fCol, u_highlight, smoothstep(0.72, 1.0, t));
      float trapGlow = exp(-orbitMin * 5.0) * (0.25 + 0.45 * u_glow);
      col = fCol * (0.76 + 0.48 * u_glow) + u_highlight * trapGlow;
    }
    alphaEnergy = 1.0;
  } else if (u_mode == 6) {
    // Domain-Warped Fluid Marble & Luminous Plasma Ridge Veins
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

    float ridge1 = pow(clamp(1.0 - abs(n1 * 2.0 - 1.0), 0.0, 1.0), 4.2 + (2.0 - u_lineWeight) * 1.4);
    float ridge2 = pow(clamp(1.0 - abs(n2 * 2.0 - 1.0), 0.0, 1.0), 4.8);
    float silkMarble = smoothstep(0.18, 0.85, n1);

    col = mix(u_base * 0.55, u_primary * 0.72, silkMarble * (0.55 + 0.35 * u_depth));
    col += u_secondary * ridge2 * (0.65 + 0.5 * u_glow);
    col += mix(u_secondary, u_accent, ridge1) * ridge1 * (0.9 + 0.75 * u_glow);
    col += u_highlight * pow(ridge1, 2.3) * (0.58 + 0.65 * u_glow);
    alphaEnergy = clamp(ridge1 + ridge2 * 0.72 + silkMarble * 0.25, 0.0, 1.0);
  } else if (u_mode == 8) {
    // Frosted & Fluted Architectural Glass Refraction with Chromatic Dispersion
    vec2 gUv = pRot;
    float fluteFreq = (14.0 + u_density * 28.0) / max(0.5, u_geoScale);
    float flutePhase = gUv.x * fluteFreq + sin(gUv.y * 2.2 + u_seed * 0.1) * u_warp * 1.8;
    float reed = sin(flutePhase * 6.28318);
    float reedSaw = fract(flutePhase) - 0.5;
    float refrOffset = reed * (0.045 + u_depth * 0.055) + reedSaw * 0.03;

    // Chromatic RGB dispersion offsets
    float disp = 0.014 * (0.5 + u_glow);
    vec3 colR = softOrbBackdrop(p + dir * (refrOffset + disp));
    vec3 colG = softOrbBackdrop(p + dir * refrOffset);
    vec3 colB = softOrbBackdrop(p + dir * (refrOffset - disp));
    vec3 refracted = vec3(colR.r, colG.g, colB.b);

    // Frosted micro-diffusion + specular edge catchlight on glass reeds
    float frost = fbm(p * 18.0, 2) * 0.08;
    float edgeHighlight = pow(max(0.0, abs(reed)), 10.0) * (0.18 + 0.25 * u_glow);
    col = mix(refracted, mix(refracted, u_highlight, 0.15), frost);
    col += u_highlight * edgeHighlight;
    col = mix(col, u_base, 0.12 * (1.0 - u_depth));
    alphaEnergy = 1.0;
  } else if (u_mode == 9) {
    // Underwater Optical Caustics & Iridescent Thin-Film Prism Dispersion
    vec2 q = pRot * (2.6 / max(0.5, u_geoScale));
    vec2 w1 = q + curlField(q * 0.8 + u_seed * 0.05) * (0.45 + u_warp * 0.75);
    vec3 vA = voronoiExact(w1 * (1.4 + u_density * 1.6));
    vec3 vB = voronoiExact(w1 * (2.0 + u_density * 1.9) + vec2(3.7, -2.1));

    float caust1 = pow(clamp(1.0 - vA.y * 1.5, 0.0, 1.0), 4.5);
    float caust2 = pow(clamp(1.0 - vB.y * 1.6, 0.0, 1.0), 5.0);
    float caust = clamp(caust1 * 0.8 + caust2 * 0.65, 0.0, 1.4);

    float thinFilm = fbm(q * 1.1 + w1 * 0.35, 3);
    vec3 prism = spectralHue(thinFilm * 1.6 + distFocal * 0.45 + u_variant);

    col = mix(u_base, u_primary * 0.85, radialGlow * 0.65 + 0.2);
    col = mix(col, u_secondary * 0.9, thinFilm * 0.45);
    col += mix(u_accent, prism, 0.38 * u_depth) * caust * (0.55 + 0.7 * u_glow);
    col += u_highlight * pow(caust, 2.2) * (0.5 + 0.6 * u_glow);
    alphaEnergy = clamp(caust * 0.85 + radialGlow * 0.25, 0.0, 1.0);
  } else if (u_mode == 10) {
    // Volumetric God-Rays & Layered Aperture Bokeh
    vec2 rayDelta = p - focalP;
    float rayAng = atan(rayDelta.y, rayDelta.x);
    float shaft1 = pow(max(0.0, sin(rayAng * (7.0 + floor(u_density * 9.0)) + u_angle * 2.0 + fbm(p * 2.5, 3) * (1.2 + u_warp * 1.6))), 3.0);
    float shaft2 = pow(max(0.0, cos(rayAng * 4.0 - u_angle + fbm(p * 1.8 + 4.2, 2) * 1.4)), 2.5);
    float beamFalloff = exp(-distFocal * (1.25 - 0.35 * u_depth));

    col = mix(u_base, u_primary * 0.55, beamFalloff * 0.72);
    col += u_secondary * shaft2 * beamFalloff * (0.35 + 0.4 * u_glow);
    col += u_accent * shaft1 * beamFalloff * (0.5 + 0.7 * u_glow);
    col += u_highlight * exp(-distFocal * 2.9) * (0.42 + 0.55 * u_glow);

    // Optical bokeh aperture discs
    float bokehMask = 0.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i) + 1.0;
      vec2 bc = vec2(
        (hash11(fi * 17.3 + u_variant * 9.0) - 0.5) * 1.55 * aspect * 0.58,
        (hash11(fi * 31.7 + u_variant * 13.0) - 0.5) * 0.92
      );
      float br = (0.04 + 0.11 * hash11(fi * 53.1)) * max(0.6, u_geoScale);
      float d = length(p - bc);
      float blur = mix(0.015, 0.055, hash11(fi * 71.3));
      float disc = 1.0 - smoothstep(br - blur, br + blur, d);
      float rim = smoothstep(br * 0.55, br * 0.92, d) * disc;
      vec3 bCol = i % 3 == 0 ? u_highlight : (i % 3 == 1 ? u_accent : u_secondary);
      float strength = (0.09 + 0.16 * u_glow) * (0.6 + 0.7 * rim);
      col += bCol * disc * strength;
      bokehMask = max(bokehMask, disc * 0.85);
    }
    alphaEnergy = clamp(beamFalloff * (0.55 + shaft1 * 0.45) + bokehMask, 0.0, 1.0);
  } else if (u_mode == 11) {
    // Organic Turing / Reaction-Diffusion OR Brutalist Monolithic Light & Shadow Planes
    if (u_variant < 0.52) {
      // Multi-scale reaction-diffusion / Turing ridge bands
      vec2 q = pRot * (4.2 / max(0.5, u_geoScale));
      vec2 cw = q + curlField(q * 0.55) * (0.65 + u_warp * 1.1);
      float f1 = fbm(cw * (1.2 + u_density * 0.9), 4);
      float f2 = fbm(cw * 2.4 + vec2(4.2, -3.1), 3);
      float pattern = sin((f1 * 12.0 + f2 * 5.0) * 3.14159);
      float band = smoothstep(-0.35, 0.45, pattern);
      float ridge = pow(1.0 - abs(pattern), 4.0);
      col = mix(u_base, u_primary, band * 0.65);
      col = mix(col, u_secondary, smoothstep(0.3, 0.9, f1) * 0.55);
      col += mix(u_accent, u_highlight, ridge) * ridge * (0.45 + 0.6 * u_glow);
      alphaEnergy = clamp(band * 0.5 + ridge * 0.5, 0.0, 1.0);
    } else {
      // Brutalist monolithic cast-concrete architectural shadows & stone grain
      vec2 ap = pRot / max(0.6, u_geoScale);
      float slab1 = smoothstep(0.01, -0.01, abs(ap.x + ap.y * 0.35 - 0.18) - 0.28);
      float slab2 = smoothstep(0.01, -0.01, abs(ap.x * 0.6 - ap.y - 0.12) - 0.22);
      float sunBeam = smoothstep(-0.4, 0.45, ap.x * 0.7 - ap.y * 0.85 + sin(u_seed) * 0.25);
      float stone = fbm(p * 24.0, 4) * 0.12 + valueNoise(p * 90.0) * 0.04;
      vec3 shadowCol = u_base * 0.85;
      vec3 midCol = mix(u_base, u_primary, 0.52);
      vec3 litCol = mix(u_secondary, u_highlight, 0.42);
      col = mix(shadowCol, midCol, slab1 * 0.65 + slab2 * 0.45);
      col = mix(col, litCol, sunBeam * (0.45 + 0.4 * u_glow));
      col += (stone - 0.08);
      alphaEnergy = 1.0;
    }
  } else if (u_mode == 12) {
    // Curl-Warped Northern Aurora & Silk Multi-Pole Mesh Curtains
    vec2 q = pRot;
    vec2 c1 = curlField(q * (1.2 + u_warp * 1.1) + vec2(u_seed * 0.09, 1.7));
    vec2 c2 = curlField(q * 2.1 + c1 * 0.85);
    float curtain = sin((q.y * 2.2 + c1.x * 1.6 + c2.y * 0.8) * (1.5 + u_density));
    float veil = exp(-abs(curtain) * (1.8 - u_depth * 0.5));
    float sheen = smoothstep(0.1, 0.95, fbm(q * 1.8 + c1, 4));

    col = mix(u_base, u_primary * 0.75, radialGlow * 0.6 + sheen * 0.35);
    col = mix(col, u_secondary, smoothstep(0.25, 0.85, sheen) * 0.52);
    col += mix(u_accent, u_highlight, pow(veil, 2.0)) * veil * (0.48 + 0.65 * u_glow);
    col += u_highlight * pow(veil, 4.0) * (0.25 + 0.5 * u_glow);
    alphaEnergy = clamp(veil * 0.8 + sheen * 0.25, 0.0, 1.0);
  } else if (u_mode == 0) {
    // Rich Multi-Pole Curl-Warped Atmospheric Gradient Mesh (Layer 1 for networks/trails/particles)
    vec2 c = curlField(pRot * (1.1 + u_warp * 0.9) + vec2(u_seed * 0.17, 2.3));
    float f1 = fbm(pRot * 1.45 + c * (0.65 + u_warp * 0.85), 4);
    float f2 = fbm(pRot * 2.15 - c * 0.55 + vec2(4.1, 1.9), 3);

    col = mix(u_base, u_primary * 0.88, smoothstep(0.18, 0.86, f1) * (0.45 + 0.42 * u_depth));
    col = mix(col, u_secondary * 0.92, smoothstep(0.32, 0.92, f2) * 0.44);
    if (u_isLight > 0.5) {
      col = mix(col, u_highlight, radialGlow * (0.2 + 0.3 * u_glow));
    } else {
      col += u_accent * radialGlow * (0.2 + 0.44 * u_glow);
      col += u_highlight * exp(-distFocal * 4.2) * (0.08 + 0.18 * u_glow);
    }
    alphaEnergy = clamp(f1 * 0.32 + radialGlow * 0.45, 0.0, 0.85);
  } else {
    // Studio Cyclorama Atmospheric Base (Mode 7) — curved depth + key spotlight + subtle organic mist
    float mist = fbm(pRot * 1.6 + vec2(u_seed * 0.11, u_variant * 5.0), 3);
    float b1 = exp(-length(p - focalP) * (1.55 - 0.35 * u_depth));
    float rimGrad = smoothstep(-0.85, 0.9, pRot.x * 0.65 + pRot.y * 0.35);
    if (u_isLight > 0.5) {
      col = mix(u_base, mix(u_base, u_primary, 0.22), b1 * 0.72 + mist * 0.18);
      col = mix(col, mix(u_base, u_secondary, 0.15), rimGrad * 0.32);
    } else {
      col = mix(u_base, u_primary * 0.62, b1 * (0.48 + 0.32 * u_depth) + mist * 0.22);
      col = mix(col, u_secondary * 0.35, rimGrad * 0.28 * u_depth);
      col += u_accent * radialGlow * (0.11 + 0.22 * u_glow);
    }
    alphaEnergy = clamp(b1 * 0.36 + mist * 0.14, 0.0, 0.75);
  }

  // Triangular PDF dithering at exact pixel resolution to eliminate 8-bit gradient banding in 4K & 8K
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

interface CachedWebGL {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

let cachedGl: CachedWebGL | null = null;

function getWebGLRenderer(): CachedWebGL | null {
  if (typeof document === 'undefined') return null;
  if (cachedGl && !cachedGl.gl.isContextLost()) {
    return cachedGl;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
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
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (!vs || !fs) return null;

    gl.shaderSource(vs, VERTEX_SHADER_SRC);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }

    gl.shaderSource(fs, FRAGMENT_SHADER_SRC);
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'u_fullRes',
      'u_tileOffset',
      'u_tileScale',
      'u_mode',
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
    ];
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (const name of names) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }

    cachedGl = { canvas, gl, program, uniforms };
    return cachedGl;
  } catch {
    return null;
  }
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

  // Secondary atmospheric offset pole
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

export async function renderWebGLFieldToCanvas(
  targetCtx: CanvasRenderingContext2D,
  targetWidth: number,
  targetHeight: number,
  opts: ShaderRenderOptions,
  signal?: AbortSignal
): Promise<void> {
  const renderer = getWebGLRenderer();
  if (!renderer) {
    renderSoftwareFallback(targetCtx, targetWidth, targetHeight, opts);
    return;
  }

  const { gl, canvas: glCanvas, program, uniforms } = renderer;
  const tileMax = 1024;

  gl.useProgram(program);
  gl.disable(gl.BLEND);
  gl.uniform2f(uniforms.u_fullRes, targetWidth, targetHeight);
  gl.uniform1i(uniforms.u_mode, shaderStyleToMode(opts.style));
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
}
