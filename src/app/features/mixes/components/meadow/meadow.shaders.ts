const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uF, uHor, uSway, uPhase, uTime, uWind, uFog, uNight;
uniform vec2 uSun;
uniform vec3 uZenith, uHorizon, uSunC, uRidge, uSea, uLow, uHigh;
uniform vec4 uTree;

const vec2 WIND = vec2(0.96, 0.28);
const float EYE = 1.15;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Keep in step with groundHeight() in meadow.renderer.ts.
float ground(vec2 p) { return 0.22 * sin(p.x * 0.21 + 0.6) * cos(p.y * 0.17) + 0.10 * sin(p.x * 0.53 + p.y * 0.41) - 0.0016 * p.y * p.y; }
// Gusts are bands of noise that travel downwind across the field.
float gust(vec2 p) {
  float along = dot(p, WIND) * 0.16 - uPhase * 0.75, across = dot(p, vec2(-WIND.y, WIND.x)) * 0.07;
  return smoothstep(0.35, 0.8, noise(vec2(along, across)) * 0.75 + noise(vec2(along, across) * 2.7) * 0.25);
}
float bend(vec2 p, float seed) { return uWind * (0.12 + 0.75 * gust(p) + 0.09 * sin(uPhase * 5.0 + seed * 40.0)); }
float cloudShade(vec2 p) { return mix(0.74, 1.14, smoothstep(0.3, 0.68, noise(p * 0.13 - vec2(uTime * 0.05, 0.0)))); }
`;

const VERTEX = `${COMMON}
// The horizon is moved with a lens shift, not a tilt, so it stays level and matches the sky pass.
vec4 project(vec3 p) {
  float w = -p.z;
  vec2 c = vec2((p.x - uSway) * uF * uRes.y / uRes.x, (p.y - EYE) * uF + uHor * w);
  // Whole-pixel vertices give the PlayStation wobble.
  c = (floor((c / w * 0.5 + 0.5) * uRes) + 0.5) / uRes * 2.0 - 1.0;
  return vec4(c * w, 1.01 * w - 1.0, w);
}
float pixel(float dist) { return 2.0 * dist / (uF * uRes.y); }
vec3 fogged(vec3 c, float dist) { return mix(uHorizon, c, exp(-uFog * dist)); }
// 0 where the page sets its text (top left, or the top half on a phone), so nothing drifts across it.
float clearAir(vec2 at) {
  return uRes.x > uRes.y ? max(smoothstep(-0.25, 0.05, at.x), 1.0 - smoothstep(-0.2, -0.1, at.y)) : 1.0 - smoothstep(-0.15, 0.0, at.y);
}
float sunlit(vec4 clip) { return exp(-abs(clip.x / clip.w - uSun.x) * 2.2); }
`;

const FRAGMENT = `${COMMON}
out vec4 frag;
float bayer() {
  ivec2 p = ivec2(gl_FragCoord.xy) & 3;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[p.y * 4 + p.x]) + 0.5) / 16.0;
}
// 15-bit colour with an ordered dither, as the PlayStation did.
void emit(vec3 c) { frag = vec4(floor(clamp(c, 0.0, 1.0) * 31.0 + bayer()) / 31.0, 1.0); }
`;

export const SKY_VERTEX = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;

export const SKY_FRAGMENT = `${FRAGMENT}
uniform sampler2D uWave;
uniform float uProgress, uOpen;
float wave(float u) { return texture(uWave, vec2(u, 0.5)).r; }
void main() {
  vec2 p = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  float aspect = uRes.x / uRes.y, u = p.x * 0.5 + 0.5;
  float up = p.y - uHor;
  // The mix spans the open water; the tree stands to the right of it.
  float along = u / uOpen;
  float d = length(vec2((p.x - uSun.x) * aspect, up - uSun.y));
  vec3 c;
  if (up > 0.0) {
    float t = up / (1.0 - uHor);
    c = mix(uHorizon, uZenith, pow(t, 0.62));
    float n = noise(vec2(p.x * aspect * 1.3 + uTime * 0.012, t * 7.0)) * 0.6 + noise(vec2(p.x * aspect * 3.1 + uTime * 0.02, t * 17.0)) * 0.4;
    c = mix(c, mix(uHorizon, uSunC, 0.35), smoothstep(0.52, 0.78, n) * 0.42 * (1.0 - t * 0.7));
    float star = hash(floor(gl_FragCoord.xy / 2.0));
    c += uNight * uNight * step(0.9955, star) * (0.45 + 0.4 * sin(uTime * 1.7 + star * 900.0)) * smoothstep(0.1, 0.5, t);
    c = mix(c, uSunC, 0.55 * exp(-d * 4.2));
    if (d < 0.085) c = uSunC;
    // Two island ranges: the near one is the mix's own waveform.
    float behind = 0.05 + 0.10 * wave(fract(along * 0.45 + 0.23));
    if (up < behind) c = mix(uRidge, uHorizon, 0.62);
    float h = 0.012 + 0.21 * wave(along > 1.0 ? 2.0 - along : along);
    if (up < h) {
      float played = (1.0 - smoothstep(uProgress - 0.025, uProgress + 0.025, along)) * step(0.001, uProgress);
      c = mix(uRidge, uHorizon, 0.12 + 0.38 * (1.0 - up / h));
      c *= 0.9 + 0.2 * noise(vec2(u * 90.0, up * 60.0));
      c = mix(c, uSunC, 0.3 * played);
      if (up > h - 4.0 / uRes.y) c = mix(c, uSunC, mix(0.3, 0.95, played));
    }
    c = mix(c, uHorizon, clamp(uFog * 9.0, 0.0, 0.72) * (1.0 - smoothstep(0.0, 0.3, up)));
  } else {
    c = mix(uSea, uHorizon, exp(up * 11.0) * 0.8);
    float row = floor(gl_FragCoord.y);
    float glint = hash(vec2(floor(gl_FragCoord.x / 4.0 + sin(row * 1.7 + uTime * 0.6) * 2.0), row + floor(uTime * 2.5)));
    float lane = exp(-abs(p.x - uSun.x) * aspect * (5.0 + up * 8.0));
    c = mix(c, uSunC, step(1.0 - lane * 0.55, glint) * 0.8);
    c += step(0.975, glint) * 0.06;
  }
  emit(c);
}`;

export const GROUND_VERTEX = `${VERTEX}
in vec2 aPos;
out vec3 vC;
out vec2 vP;
void main() {
  gl_Position = project(vec3(aPos.x, ground(aPos), aPos.y));
  vP = aPos;
  vC = fogged(mix(uLow, uHigh, 0.22) * cloudShade(aPos), -aPos.y);
}`;

export const GROUND_FRAGMENT = `${FRAGMENT}
in vec3 vC;
in vec2 vP;
void main() { emit(vC * (0.8 + 0.4 * noise(vP * 7.0))); }`;

// Instance: x, z, seed, kind (0 blade, 1 toetoe stem; the plume is a sprite).
export const GRASS_VERTEX = `${VERTEX}
in vec4 aBlade;
out vec3 vC;
void main() {
  vec2 p = aBlade.xy;
  float seed = aBlade.z, toetoe = aBlade.w, dist = -p.y;
  float t = float(gl_VertexID / 2) * 0.5;
  float side = gl_VertexID == 4 ? 0.0 : (gl_VertexID % 2 == 0 ? -1.0 : 1.0);
  float tall = mix((0.2 + 0.34 * seed) * (0.65 + 0.7 * noise(p * 0.5)), 1.0 + 0.7 * seed, toetoe);
  float wide = mix(0.011 + 0.008 * seed, 0.008, toetoe);
  wide = max(wide, pixel(dist) * 0.62) * (1.0 - 0.45 * t * (1.0 - toetoe));
  float b = bend(p, seed) * mix(1.0, 0.4, toetoe) + (fract(seed * 17.0) - 0.5) * 0.5;
  vec3 w = vec3(p.x, ground(p), p.y);
  w.y += tall * t * (1.0 - 0.3 * min(b * b, 1.4) * t);
  w.xz += WIND * b * tall * t * t;
  w.x += side * wide;
  gl_Position = project(w);
  vec3 c = mix(uLow * 0.75, uHigh, t * (0.55 + 0.45 * fract(seed * 91.0)));
  c = mix(c, uHigh * 1.18 + uSunC * 0.1, gust(p) * t * 0.55);
  if (toetoe > 0.5) c = mix(uLow, mix(uHigh, uSunC, 0.4), t);
  c *= cloudShade(p);
  c += uSunC * t * sunlit(gl_Position) * 0.2 * (1.0 - 0.6 * uNight);
  vC = fogged(c, dist);
}`;

export const FLAT_FRAGMENT = `${FRAGMENT}
in vec3 vC;
void main() { emit(vC); }`;

export const TRUNK_VERTEX = `${VERTEX}
in vec3 aPos;
in vec3 aNormal;
out vec3 vC;
void main() {
  vec3 w = aPos * uTree.w + uTree.xyz;
  w.x += bend(uTree.xz, 0.0) * 0.05 * aPos.y;
  gl_Position = project(w);
  float light = 0.35 + 0.65 * max(0.0, dot(normalize(aNormal), normalize(vec3(uSun.x - 0.5, 0.5, 0.45))));
  vec3 bark = mix(uLow * 0.6, mix(vec3(0.42, 0.33, 0.28), uSunC, 0.28), light);
  vC = fogged(bark * (1.0 - 0.45 * uNight), -w.z);
}`;

// Instance: position and size, then seed, kind, and a light direction for the canopy.
// Kinds: 0 daisy, 1 buttercup, 2 lavender, 3 fallen stamen, 4 leaves, 5 pohutukawa flower, 6 stamen in the air, 7 mote, 8 toetoe plume.
export const SPRITE_VERTEX = `${VERTEX}
in vec4 aSprite;
in vec4 aMeta;
out vec2 vUv;
out vec3 vC;
flat out float vSeed;
flat out int vKind;
void main() {
  vec2 q = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
  int kind = int(aMeta.y);
  float seed = aMeta.x, size = aSprite.w;
  vec3 w = aSprite.xyz;
  vec3 tint = vec3(1.0);
  float shade = 1.0;
  vec2 shape = vec2(1.0);
  if (kind <= 3) {
    float tall = w.y, b = bend(w.xz, seed);
    shade = cloudShade(w.xz);
    w.y = ground(w.xz) + tall * (1.0 - 0.12 * b * b);
    w.xz += WIND * b * tall * 0.8;
    tint = kind == 0 ? vec3(0.98, 0.97, 0.92) : kind == 1 ? vec3(1.0, 0.78, 0.12) : kind == 2 ? vec3(0.62, 0.48, 0.86) : vec3(0.82, 0.1, 0.14);
    if (kind == 2) shape = vec2(0.55, 2.3);
    size = max(size, pixel(-w.z) * 1.05);
  } else if (kind <= 5) {
    float b = bend(uTree.xz + w.xz, seed);
    shade = 0.42 + 0.68 * max(0.0, dot(aMeta.zw, normalize(vec2((uSun.x - 0.45) * 1.2, 0.8))));
    w = w * uTree.w + uTree.xyz;
    w.x += b * 0.16 * (0.4 + seed);
    w.y += 0.05 * sin(uPhase * 3.0 + seed * 30.0) * uWind;
    size *= uTree.w;
    tint = kind == 4 ? mix(vec3(0.13, 0.2, 0.12), vec3(0.36, 0.42, 0.29), seed) : mix(vec3(0.72, 0.05, 0.1), vec3(0.95, 0.18, 0.16), seed);
  } else if (kind == 6) {
    float life = fract(uPhase * 0.05 + seed);
    w = w * uTree.w + uTree.xyz + vec3(life * 9.0, -life * 3.6 + 0.35 * sin(life * 26.0 + seed * 50.0), life * 3.0);
    w.y = max(w.y, ground(w.xz) + 0.1);
    tint = vec3(0.92, 0.14, 0.16);
    size = max(size, pixel(-w.z) * 0.8);
    shape = vec2(1.5, 0.5);
  } else if (kind == 8) {
    // Same bend as its stem in the grass pass.
    float tall = 1.0 + 0.7 * seed, b = bend(w.xz, seed) * 0.4 + (fract(seed * 17.0) - 0.5) * 0.5;
    shade = cloudShade(w.xz);
    w.y = ground(w.xz) + tall * (1.0 - 0.3 * min(b * b, 1.4)) + 0.05;
    w.xz += WIND * b * tall;
    w.x += b * 0.16 * q.y;
    tint = mix(vec3(0.93, 0.86, 0.7), uSunC, 0.3);
    shape = vec2(0.3, 1.0);
  } else {
    // Thistledown by day, fireflies by night.
    float span = 22.0, x = mod(w.x + uPhase * (0.7 + seed) * (1.0 - 0.8 * uNight) + span * 0.5, span) - span * 0.5;
    w = vec3(x, w.y + 0.3 * sin(uTime * 0.7 + seed * 60.0), w.z);
    tint = mix(uSunC, vec3(0.86, 1.0, 0.45), uNight);
    size = pixel(-w.z) * mix(0.55, step(0.35, sin(uTime * (0.8 + seed) + seed * 80.0)), uNight);
  }
  if (kind == 7) {
    vec4 at = project(w);
    size *= step(0.5, clearAir(at.xy / at.w));
  }
  w.xy += q * shape * size;
  gl_Position = project(w);
  vec3 ambient = mix(vec3(1.0), mix(uHorizon, uSunC, 0.6), 0.5) * (1.0 - 0.52 * uNight);
  vC = kind == 7 ? tint : fogged(tint * ambient * shade, -w.z);
  vUv = q; vSeed = seed; vKind = kind;
}`;

export const SPRITE_FRAGMENT = `${FRAGMENT}
in vec2 vUv;
in vec3 vC;
flat in float vSeed;
flat in int vKind;
void main() {
  float r = length(vUv), a = atan(vUv.y, vUv.x) + vSeed * 6.0;
  vec3 c = vC;
  if (vKind == 0) {
    if (r > 0.62 + 0.38 * abs(cos(a * 4.0))) discard;
    if (r < 0.34) c = c * vec3(1.0, 0.74, 0.14);
  } else if (vKind == 1) {
    if (r > 0.72 + 0.28 * abs(cos(a * 2.5))) discard;
    c *= 0.82 + 0.3 * r;
  } else if (vKind == 2) {
    if (abs(vUv.x) > (1.0 - vUv.y) * 0.5 + 0.12 || hash(floor(vUv * vec2(2.0, 5.0)) + vSeed) < 0.24) discard;
    c *= 0.75 + 0.35 * vUv.y;
  } else if (vKind == 3) {
    if (r > 0.9) discard;
  } else if (vKind == 4) {
    // A clump of narrow leaves.
    vec2 q = vUv * mat2(0.8, -0.6, 0.6, 0.8) * (3.4 + vSeed);
    float leaf = hash(floor(q * vec2(1.0, 2.0)) + floor(vSeed * 64.0));
    if (r > 0.62 + 0.42 * leaf) discard;
    c *= 0.62 + 0.62 * leaf + 0.2 * vUv.y;
  } else if (vKind == 5) {
    // A domed brush: fine stamens fanning up and out, sparse at the ends, a few tipped with pollen.
    float fan = atan(vUv.x, vUv.y + 0.7);
    float ray = hash(vec2(floor(fan * 11.0), floor(vSeed * 97.0)));
    float reach = length(vec2(vUv.x, vUv.y + 0.7)) / 1.55;
    if (abs(fan) > 1.25 || reach > 0.6 + 0.4 * ray || (reach > 0.5 && ray < 0.4)) discard;
    c *= 0.5 + 0.55 * reach + 0.35 * ray;
    if (reach > 0.82 && ray > 0.86) c = mix(c, vec3(1.0, 0.82, 0.42) * max(c.r, 0.3), 0.7);
  }
  if (vKind == 8) {
    float body = sqrt(max(0.0, 1.0 - vUv.y * vUv.y)) * (0.75 - 0.35 * vUv.y);
    if (abs(vUv.x) > body * (0.55 + 0.6 * hash(vec2(floor(vUv.y * 9.0), vSeed + step(0.0, vUv.x))))) discard;
    c *= 0.72 + 0.3 * vUv.y + 0.2 * vUv.x;
  }
  emit(c);
}`;

// Ribbons of moving air. Each one loops once on its way across.
export const WISP_VERTEX = `${VERTEX}
in vec4 aWisp;
out float vA;
vec3 path(float u) {
  float th = smoothstep(-0.4, 0.4, u - (aWisp.y - 0.5) * 9.0) * 6.2832, r = 0.11 + 0.08 * aWisp.x;
  // Half run low over the near grass, half pass behind the tree.
  bool low = aWisp.z < 0.5;
  return vec3(u + r * sin(th), (low ? 0.4 + 0.35 * aWisp.x : 0.9 + 1.6 * aWisp.x) + 0.1 * sin(u * 0.9 + aWisp.y * 9.0) + r * (1.0 - cos(th)), low ? -4.0 - 6.0 * aWisp.z : -11.8 - 6.0 * (aWisp.z - 0.5));
}
void main() {
  float s = float(gl_VertexID / 2) / 47.0, side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float life = fract(uPhase * (0.035 + 0.02 * aWisp.y) + aWisp.w);
  float u = life * 26.0 - 11.0 - (1.0 - s) * (1.5 + 1.3 * aWisp.x);
  vec3 p = path(u), q = path(u + 0.05);
  vec2 n = normalize(vec2(p.y - q.y, q.x - p.x));
  p.xy += n * side * pixel(-p.z) * 0.5;
  gl_Position = project(p);
  vA = clearAir(gl_Position.xy / gl_Position.w) * sin(3.1416 * s) * sin(3.1416 * life) * clamp(0.3 + uWind * 0.4, 0.0, 0.62);
}`;

export const WISP_FRAGMENT = `${FRAGMENT}
in float vA;
void main() { emit(mix(uHorizon, uSunC, 0.75) + 0.08); frag.a = vA; }`;
