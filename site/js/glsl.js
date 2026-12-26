/** Screen-space passes. The particle simulation and sprites live in field.js. */
export const FULL_V = `#version 300 es
out vec2 uv; void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

/** Height of the liquid seam above (+) or below (-) the section boundary, in device pixels. */
export const SEAM = `
uniform highp float uEdge, uSway, uClock, uUnit;
highp float seam(highp float x) {
  highp float k = x / uUnit;
  return uEdge + uSway * uUnit * (sin(k * 5.1 + uClock * 2.6) * .55 + sin(k * 9.7 - uClock * 3.4) * .3 + sin(k * 17. + uClock * 5.) * .15);
}`;

/**
 * Black hole. Each pixel's light ray is integrated through Schwarzschild
 * geometry, so the arc over the shadow is the back of the disk, bent into view.
 * rs = .34 puts the shadow at .88 and the innermost stable orbit at 1.02,
 * which is where the particle disk starts: the two layers line up by physics.
 */
export const HOLE_F = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform mat3 uRot; uniform vec4 uOff; uniform vec2 uHalf; uniform float uT, uGain;
const float RS = .34, FAR = 4.6;
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 stars(vec3 d) {
  vec3 q = d * 95., c = floor(q); float h = hash(c); if (h < .9955) return vec3(0.);
  vec3 j = c + .3 + .4 * vec3(hash(c + 7.), hash(c + 13.), hash(c + 29.));
  float b = smoothstep(.34, 0., length(q - j)) * (.25 + .75 * hash(c + 3.)) * (.7 + .3 * sin(uT * 1.5 + h * 9e3));
  return b * mix(vec3(1., .78, .55), vec3(.7, .84, 1.), hash(c + 51.));
}
float gas(float r, float a, float t) {
  a -= t * 1.15 / pow(r, 1.5); vec2 d = vec2(cos(a), sin(a));
  return noise(vec3(d * 2.2, r * 11.)) * .6 + noise(vec3(d * 5.5, r * 26.)) * .4;
}
vec4 disk(vec3 q, vec3 v) {
  float r = length(q.xz); if (r < 1. || r > 3.05) return vec4(0.);
  float a = atan(q.z, q.x), x = (r - 1.) / 2.05;
  /* two overlapping clocks keep the shear from winding up forever */
  float p1 = fract(uT / 14.), p2 = fract(p1 + .5), w = abs(p1 * 2. - 1.);
  float n = mix(gas(r, a, p1 * 14.), gas(r, a + 2., p2 * 14.), w);
  float shape = smoothstep(0., .05, x) * pow(1. - x, 1.7);
  float d = shape * smoothstep(.22, .85, n + .28 * (1. - x));
  vec3 spin = vec3(-q.z, 0., q.x) / r;
  float beam = pow(max(1. - .62 * dot(spin, v) / sqrt(r), 0.), 3.);
  float heat = clamp((1. - x) * .85 + (beam - 1.) * .16, 0., 1.);
  vec3 c = mix(mix(vec3(.55, .07, .015), vec3(1.1, .36, .07), smoothstep(0., .5, heat)), vec3(1.25, .98, .74), smoothstep(.45, 1., heat));
  return vec4(c * d * mix(1., beam, .72) * 1.02, d * .75);
}
void main() {
  vec3 ro = ((vec3(0., 0., 6.) - uOff.xyz) / uOff.w) * uRot, v = normalize(vec3((uv * 2. - 1.) * uHalf, -6.)) * uRot;
  float b = dot(ro, v), e = b * b - dot(ro, ro) + FAR * FAR;
  vec3 c = vec3(0.); float tr = 1.;
  if (e > 0.) {
    vec3 p = ro + v * max(0., -b - sqrt(e)), L = cross(p, v); float h2 = dot(L, L);
    p += v * hash(vec3(gl_FragCoord.xy, 1.)) * .04;
    for (int i = 0; i < 72; i++) {
      float r = length(p);
      if (r < RS) { tr = 0.; break; }
      if (r > FAR + .1 && dot(p, v) > 0.) break;
      float dt = .115 * max(r - .16, .14);
      v -= 1.5 * RS * h2 * p / (r * r * r * r * r) * dt;
      vec3 q = p + v * dt;
      if (p.y * q.y < 0.) { vec4 k = disk(mix(p, q, p.y / (p.y - q.y)), normalize(v)); c += tr * k.rgb; tr *= 1. - k.a; }
      float m = length(q.xz); /* thin glowing atmosphere */
      c += tr * vec3(.95, .34, .09) * exp(-abs(q.y) * 13.) * smoothstep(1., 1.25, m) * exp(-m * 1.15) * dt * 1.5;
      p = q; if (tr < .02) break;
    }
  }
  if (tr > .02) c += stars(normalize(v)) * tr * .9;
  o = vec4(c * uGain, 0.);
}`;

export const COPY_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uTex; ${SEAM}
void main() { if (gl_FragCoord.y < seam(gl_FragCoord.x)) discard; o = texture(uTex, uv); }`;

/** Bloom: dual-filter down and up the mip chain. The first step applies each section's glow. */
export const DOWN_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPix, uGlow; uniform float uSplit;
void main() {
  vec3 c = texture(uTex, uv).rgb * 4.;
  c += texture(uTex, uv + uPix).rgb + texture(uTex, uv - uPix).rgb + texture(uTex, uv + vec2(uPix.x, -uPix.y)).rgb + texture(uTex, uv + vec2(-uPix.x, uPix.y)).rgb;
  o = vec4(min(c / 8., vec3(1.6)) * (uv.y >= uSplit ? uGlow.x : uGlow.y), 0.);
}`;
export const UP_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPix; uniform float uAmt;
void main() {
  vec2 p = uPix; vec3 c = texture(uTex, uv + vec2(-p.x * 2., 0.)).rgb + texture(uTex, uv + vec2(p.x * 2., 0.)).rgb + texture(uTex, uv + vec2(0., p.y * 2.)).rgb + texture(uTex, uv - vec2(0., p.y * 2.)).rgb;
  c += 2. * (texture(uTex, uv + p).rgb + texture(uTex, uv - p).rgb + texture(uTex, uv + vec2(p.x, -p.y)).rgb + texture(uTex, uv + vec2(-p.x, p.y)).rgb);
  o = vec4(c / 12. * uAmt, 0.);
}`;

/** Final image: shock refraction, liquid seam, glow, filmic shoulder on dark sections, dither. */
export const FINAL_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uTex, uBloom; uniform vec2 uSize, uAdd; uniform vec3 uGA, uGB, uShock; uniform float uBase; ${SEAM}
void main() {
  vec2 px = gl_FragCoord.xy, d = px - uShock.xy; float R = length(d) + 1e-3, w = (R - uShock.z * uUnit * .96) / (uUnit * .07);
  float ring = exp(-w * w) * exp(-uShock.z * 2.6); vec2 bend = d / R * ring * w * .035 * uUnit / uSize;
  vec4 s = texture(uTex, uv - bend);
  if (ring > .01) { s.r = texture(uTex, uv - bend * 1.5).r; s.b = texture(uTex, uv - bend * .5).b; }
  float line = seam(px.x), up = step(line, px.y), flat_ = step(uEdge, px.y);
  vec3 c = s.rgb + texture(uBloom, uv).rgb * .42; float add = mix(uAdd.y, uAdd.x, up);
  c = mix(c, 1. - exp(-c * 1.25), add);
  c += (fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715)))) - .5) / 255. * step(.002, c.r + c.g);
  /* the page paints flat colour behind us; cover it only where the seam has moved */
  float cover = abs(up - flat_); vec3 g = up > .5 ? uGA : uGB;
  o = vec4(c + g * cover * (1. - s.a), max(s.a, cover));
}`;
