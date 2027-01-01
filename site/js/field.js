/**
 * The particle field: spring physics on the GPU via WebGL2 transform feedback.
 * Every particle chases a target that blends between two forms. Colour is
 * chosen per pixel by which section that pixel sits over, so the field changes
 * ink exactly where two sections meet.
 */
import { SHAPES, text } from './shapes.js';
import { FULL_V, SEAM, HOLE_F, COPY_F, DOWN_F, UP_F, FINAL_F } from './glsl.js';

const KIND = { hole: 1, bowl: 2, candles: 3, cube: 4, net: 5, barbell: 6, ripple: 7, text: 8, blocks: 9, bat: 10, mic: 11, bolt: 12, katana: 13, briefcase: 14, crossing: 15 };

const SIM = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aVel;
layout(location=2) in vec4 aA; layout(location=3) in vec4 aB; layout(location=4) in vec4 aSeed;
uniform float uT, uDt, uMix, uBass, uCalm;
uniform int uKA, uKB; uniform mat3 uRA, uRB; uniform vec4 uOA, uOB;
uniform vec4 uPtr; uniform vec3 uShock;
out vec4 vPos; out vec4 vVel;

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec4 place(int k, vec4 a, mat3 rot, vec4 off) {
  vec3 p = a.xyz; float c = a.w, t = uT; vec4 s = aSeed;
  if (k == 1) {
    if (p.x < 0.) { /* the far side of the disk, bent over and under the shadow */
      vec2 d = vec2(cos(p.y + t * .35), sin(p.y + t * .35));
      vec2 up = vec2(rot[1].x, rot[1].y); float over = smoothstep(-.35, .75, dot(d, normalize(up + 1e-4)));
      float o = p.z < .025 ? p.z : .31 + p.z * mix(.62, .82, over); /* photon ring, else the lensed arc */
      return vec4(vec3(d * (.86 + o + uBass * .2 * s.x), -.3) * off.w + off.xyz, clamp(c * mix(.62, 1., over) - .16 * d.x, 0., 1.));
    }
    float r = p.x + uBass * .25 * s.x, th = p.y + t * 1.15 / pow(p.x, 1.5);
    r += .09 * sin(th * 2. + r * 5. - t * .8); /* spiral density waves */
    vec3 q = rot * vec3(r * cos(th), p.z + .05 * sin(th * 3. - t * 1.7 + r * 3.) * (r - 1.), r * sin(th));
    /* point-lens equation: light from behind the hole bends around it */
    float E = 1.1 * max(-q.z, 0.), b = length(q.xy) + 1e-4, root = sqrt(b * b + 4. * E);
    vec2 dir = q.xy / b;
    if (q.z < 0.) q.xy = dir * max(.5 * (root + b), 1.17);
    c = clamp(c * 1.05 - .28 * q.x / 2.6 * step(.8, b), 0., 1.);  /* approaching side burns brighter */
    return vec4(q * off.w + off.xyz, c);
  }
  if (k == 2) { /* chopsticks lift a knot of noodles out of the broth, then let go */
    float lift = smoothstep(.1, .9, sin(t * .9)) * .62;
    if (c > 1.5) {
      float f = fract(c + t * .11), a = f * 9. + t * .7 + p.x * 4.;
      p += vec3(cos(a) * .26 * f + (s.x - .5) * .4 * f, f * mix(.8, 1.4, s.z), sin(a) * .26 * f + (s.y - .5) * .3 * f); c = .5;
    } else if (c > .9) {
      p.xz = turn(t * .22 * (1.3 - length(p.xz))) * p.xz;
      vec2 d = p.xz - vec2(.3, .18); float g = exp(-dot(d, d) * 9.);
      p.y += lift * g + sin(length(p.xz) * 9. - t * 3.) * .025; p.xz -= d * g * lift * .9;
    } else if (c < .1 && p.y > .3) p += vec3(.02, 1., -.02) * lift * .8;
    else if (c < .1) p.y += sin(atan(p.z, p.x) * 8. + t * 1.6) * .05;
  }
  if (k == 3) { /* the chart rolls into a drum and back while a scan line lifts each candle */
    float x = p.x, d = x - (fract(t * .16) * 7. - 3.5);
    if (p.y > -1.29) { float h = exp(-d * d * 14.); p.y += sin(x * 2.2 - t * 1.1) * .07 + uBass * .3 * sin(x * 9.); p.z += h * .5; p.y += h * .16; }
    else p.y += sin(x * 1.7 + p.z * 2. - t * 1.5) * .05;
    float b = .04 + .5 * smoothstep(-.5, 1., sin(t * .42)), a = p.x * b;
    p.x = sin(a) * (1. / b - p.z); p.z += (1. - cos(a)) * (1. / b - p.z);
  }
  if (k == 4) { /* quarter turns, layer by layer; four moves, then the same four undone */
    float T = mod(t * .85, 9.);
    for (int i = 0; i < 8; i++) {
      float q = clamp((T - float(i)) * 1.25, 0., 1.); if (q <= 0.) break;
      int m = i < 4 ? i : 7 - i; float side = m == 1 ? 0. : m == 2 ? -1. : 1.;
      int ax = m == 0 ? 1 : m == 1 ? 0 : m == 2 ? 2 : 1;
      if (abs(p[ax] - side * .66) < .34) {
        mat2 r = turn((i < 4 ? 1.5708 : -1.5708) * q * q * (3. - 2. * q));
        if (ax == 0) p.yz = r * p.yz; else if (ax == 1) p.xz = r * p.xz; else p.xy = r * p.xy;
      }
    }
    p *= 1. + .07 * sin(t * 1.3) + uBass * .25;
  }
  if (k == 5) { /* the layers wring like a cable; signal runs forward, the gradient runs back */
    p.yz = turn(sin(t * .5) * p.x * .55 + t * .12) * p.yz;
    float fwd = pow(.5 + .5 * sin(p.x * 2.6 - t * 3.2), 16.), back = pow(.5 + .5 * sin(p.x * 3.4 + t * 2.1 + 1.), 26.);
    c = c < .25 ? max(fwd, back * .5) : mix(.5, 1., fwd); p.yz *= 1. + fwd * .1;
  }
  if (k == 6) { /* a rep: dip, drive, and the bar whips as the plates spin */
    float l = smoothstep(-.6, .8, sin(t * 1.3)), v = cos(t * 1.3);
    if (abs(p.x) > .88) p.yz = turn(t * .9 * sign(p.x)) * p.yz;
    p.y += l * .5 - .25 - p.x * p.x * (.04 * (1. + v) + .02 * sin(t * 9.) * exp(-4. * l));
  }
  if (k == 7) { /* three drifting sources interfere */
    float h = 0.; for (int i = 0; i < 3; i++) { float a = t * .3 + float(i) * 2.094; vec2 o = vec2(cos(a), sin(a)) * .9; h += sin(length(p.xz - o) * 7. - t * 3.4); }
    p.y += h * .15 * (1. + uBass * 3.) * exp(-length(p.xz) * .25); c = h > 1.7 ? 1. : c;
  }
  if (k == 8) { /* a full twist travels along the words like a turn in a ribbon */
    float x0 = fract(t * .11) * 12. - 4.; p.yz = turn(6.28318 * smoothstep(.9, -.9, p.x - x0)) * p.yz; p.z += sin(p.x * 2. + t * 1.4) * .1;
  }
  if (k == 9) { /* towers rise and fall, and a lift of light climbs the floors */
    vec2 g = floor(p.xz / .62 + 2.); float h = .42 + .58 * (.5 + .5 * sin(t * 1.1 + g.x * 1.4 - g.y * .9)) + uBass * .4;
    float f = (p.y + 1.) * .45; c = abs(f - fract(t * .3 + dot(g, vec2(.37, .61)))) < .05 ? 1. - step(.75, c) : c; p.y = -1. + (p.y + 1.) * h;
  }
  if (k == 10) {
    bool flock = s.w > .72 && s.w < .99; float n = floor(s.x * 9.), beat = flock ? t * 6.5 + n * 2. : t * 2.8;
    float w = abs(p.x), a = (sin(beat - w * .7) * .5 + .12) * smoothstep(.1, .7, w);
    p = vec3(sign(p.x) * cos(a) * w, p.y + sin(a) * w * .7 - sin(beat) * .1, p.z + sin(a) * w * .5);
    if (flock) { float o = t * (.5 + n * .04) + n * .7; p = p * (.11 + .012 * n) + vec3(cos(o) * 1.9, sin(o * 1.7 + n) * 1., sin(o) * 1.5); }
  }
  if (k == 11 && s.w > .7 && s.w < .99) { /* sound leaves the head in rings */
    float f = fract(floor(s.x * 4.) / 4. + t * .3), a = s.y * 6.28318, r = .6 + f * .9 + sin(a * 9. + t * 7.) * .05 * (1. - f);
    p = vec3(cos(a) * r, .95 + sin(a) * r * .8, (s.z - .5) * .1); c = f < .5 ? .5 : 0.;
  }
  if (k == 12) { /* each strike jumps to a new path and throws branches */
    float n = floor(t * 1.3), e = exp(-fract(t * 1.3) * 3.5) * step(.01, t), y = floor(p.y * 5.);
    p.x += (fract(sin(y * 12.9 + floor(t * 16.) * 7.7) * 437.5) - .5) * .5 * e;
    if (s.w > .7 && s.w < .99) {
      float b = floor(s.x * 6.), l = s.y * (.25 + e), d = mod(b + n, 2.) * 2. - 1.;
      p = vec3(.25 - b * .1 + d * l * 1., 1.4 - b * .5 - l * .5, (s.z - .5) * .08); p.y += (fract(sin(floor(l * 9.) * 3.7 + n + b) * 91.7) - .5) * .28; c = .5;
    }
  }
  if (k == 13) { /* the cut: fast down, slow return; lagging points leave the arc hanging */
    if (s.w > .88 && s.w < .99) { float f = fract(s.x + t * .07); p = vec3((s.y - .5) * 3.6 * sqrt(1. - (f * 2. - 1.) * (f * 2. - 1.)) + sin(t + s.z * 9.) * .2, (f - .5) * 3., (s.z - .5) * 1.6) + vec3(sin(t * 3. + s.x * 40.) * .05); c = .5; }
    else { float u = mod(t, 3.6) - s.x * s.x * .3, a = .28 - .95 * smoothstep(.0, .22, u) + .95 * smoothstep(1.5, 2.9, u); p.x += 1.2; p.xy = turn(a) * p.xy; p.x -= 1.2; }
  }
  if (k == 14 && c > .9) { /* whatever is in the case comes out as a helix */
    float f = fract(s.x + t * .16), a = f * 9. + floor(s.y * 3.) * 2.094 - t * .8, r = .15 + f * .8;
    p = vec3(cos(a) * r * 1.25, -.5 + f * 2.1, sin(a) * r * .7) + (vec3(s.z, s.w, s.y) - .5) * .14;
  }
  if (k == 15 && p.y > -.96) { /* stride: every limb swings through its figure's centre line */
    float i = clamp(floor(p.x + 2.), 0., 3.), m = i - 1.5, h = t * 3.4 + i * .5;
    p.x = m + (p.x - m) * mix(1., cos(h), smoothstep(.02, .2, abs(p.x - m))); p.y += abs(sin(h)) * .07; p.z += sin(h) * (p.x - m) * .5;
  }
  return vec4(rot * p * off.w + off.xyz, c);
}
vec3 swirl(vec3 p) {
  return vec3(sin(p.y * 1.7 + uT * .5) + cos(p.z * 2.3), sin(p.z * 1.9 + uT * .4) + cos(p.x * 1.6), sin(p.x * 2.1) + cos(p.y * 1.8 + uT * .3));
}
void main() {
  vec4 A = place(uKA, aA, uRA, uOA), B = place(uKB, aB, uRB, uOB);
  float e = clamp(uMix * 1.5 - aSeed.x * .5, 0., 1.); e = e * e * (3. - 2. * e);
  vec4 T = mix(A, B, e);
  /* mid-change the cloud is a cyclone: it winds up, opens out, and unwinds into the next form */
  float mid = e * (1. - e) * 4. * uCalm; vec2 eye = mix(uOA.xy, uOB.xy, e);
  T.xy -= eye; T.xz = turn(mid * (2.2 + 2. * aSeed.y)) * T.xz; T.xy = turn(mid * .7 * sin(T.y * 1.6)) * T.xy; T.xyz *= 1. + mid * .28 * aSeed.z; T.xy += eye;
  T.xyz += swirl(T.xyz * .9 + aSeed.y) * mid * .42;
  vec3 p = aPos.xyz, v = aVel.xyz;
  v += (T.xyz - p) * mix(34., 80., aSeed.y) * uDt;
  float persp = 6. / (6. - p.z);
  vec2 d = p.xy * persp - uPtr.xy; float f = exp(-dot(d, d) * 9.) * uCalm;
  v.xy += (normalize(d + 1e-4) * 26. + uPtr.zw * 9.) * f * uDt; v.z += (aSeed.z - .3) * 22. * f * uDt;
  vec2 q = p.xy * persp - uShock.xy; float R = length(q), w = R - uShock.z * 4.2;
  float g = exp(-w * w * 9.) * exp(-uShock.z * 1.9) * uCalm;
  v += vec3(q / (R + .05), (aSeed.w - .4) * 1.6) * g * 95. * uDt;
  v *= exp(-mix(8.5, 11., aSeed.z) * uDt);
  p += v * uDt;
  vPos = vec4(p, mix(aPos.w, T.w, .12)); vVel = vec4(v, 0.);
}`;
const NOOP = `#version 300 es
precision lowp float; out vec4 o; void main() { o = vec4(0.); }`;
/** Sprites stretch along their screen velocity, and soften away from the focal plane. */
const DRAW_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aVel; layout(location=4) in vec4 aSeed;
uniform vec2 uView; uniform vec4 uShift; uniform float uTime, uPx, uUnit, uSmear, uFloor, uDark, uThin;
out float vTone; out float vFade; out vec3 vRun; out float vSize; out float vSoft;
void main() {
  vec3 p = aPos.xyz;
  if (uDark > 0.) { float up = max(p.y - uFloor, 0.); p = vec3(p.x + up * .18, uFloor, p.z - up * .12); }
  float z = 6. - p.z, s, len = 0.;
  /* same curve as the simulation: a particle belongs to whichever form it is nearer, and is unseen as it changes over */
  float e = clamp(uShift.z * 1.5 - aSeed.x * .5, 0., 1.); e = e * e * (3. - 2. * e);
  float own = uShift.w > 0. ? smoothstep(0., .6, abs(e * 2. - 1.)) : 1.;
  gl_Position = vec4(p.xy * uView + vec2(0., (e < .5 ? uShift.x : uShift.y) * z), 0., z);
  if (z < .4) gl_Position = vec4(2., 2., 2., 1.);
  vRun = vec3(1., 0., 0.); vTone = aPos.w;
  if (uDark > 0.) {
    float up = max(aPos.y - uFloor, 0.);
    s = uPx * (17. + up * 14.) * 6. / z; vSoft = 1.; vFade = own * uDark / (1. + up * 1.6);
  } else {
    float big = step(.994, aSeed.w), blur = abs(p.z - .35);
    s = uPx * (.55 + aSeed.z * .9 + big * 2.2) * 6. / z;
    float open = 1. + max(blur - .7, 0.) * .55; s *= open;
    float beam = p.x * .8 + p.y * .6 - (fract(uTime * .14) * 9. - 4.5); s *= 1. + .9 * exp(-beam * beam * 7.); /* light passing over */
    vec2 run = (aVel.xy + p.xy * aVel.z / z) * 6. / z * uUnit * uSmear; len = min(length(run), s * 9.);
    if (len > .4) vRun = vec3(normalize(run), len * .5);
    vSoft = clamp((open - 1.) * .8 + big * .5, 0., 1.);
    vFade = min(s, 1.) * (big > 0. ? .5 : 1.) * smoothstep(.4, 2.5, z) * clamp(1.05 + p.z * .22, .25, 1.) / (open * open) / pow(1. + len / max(s, 1.), .85) * uThin * own;
  }
  vSize = max(s, 1.); gl_PointSize = vSize + len;
}`;
const DRAW_F = `#version 300 es
precision highp float;
in float vTone; in float vFade; in vec3 vRun; in float vSize; in float vSoft; out vec4 o;
uniform vec3 uCA[3]; uniform vec3 uCB[3]; uniform vec4 uIA; uniform float uDark; ${SEAM}
void main() {
  vec2 q = (gl_PointCoord - .5) * (vSize + vRun.z * 2.); q.y = -q.y;
  q -= vRun.xy * clamp(dot(q, vRun.xy), -vRun.z, vRun.z);
  float m = 1. - smoothstep(mix(.45, 0., vSoft), 1., length(q) * 2. / vSize); if (m <= 0.) discard;
  if (uDark > 0.) { o = vec4(0., 0., 0., m * m * vFade); return; }
  bool up = gl_FragCoord.y >= seam(gl_FragCoord.x); float t = clamp(vTone, 0., 1.) * 2.;
  vec3 a = up ? uCA[0] : uCB[0], b = up ? uCA[1] : uCB[1], c = up ? uCA[2] : uCB[2];
  vec3 k = t < 1. ? mix(a, b, t) : mix(b, c, t - 1.);
  vec2 i = up ? uIA.xy : uIA.zw; float al = m * vFade * i.y;
  o = vec4(k * al, al * (1. - i.x));
}`;

function program(gl, vs, fs, feedback) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  if (feedback) gl.transformFeedbackVaryings(p, feedback, gl.SEPARATE_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

/** Column-major rotation: tilt about x after yaw about y, then roll about z. */
function rotation(rx, ry, rz) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  const m = [[c, 0, d], [b * d, a, -b * c], [-a * d, b, a * c]];
  const r = [m[0].map((x, i) => e * x - f * m[1][i]), m[0].map((x, i) => f * x + e * m[1][i]), m[2]];
  return [r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1], r[0][2], r[1][2], r[2][2]];
}

export const HALF_H = 6 * Math.tan((20 * Math.PI) / 180);

/** Half width, half height and vertical centre of each form as posed, including its motion. */
const SIZE = {
  hole: [1.5, 1.75, 0], bowl: [1.8, 1.65, 0.6], candles: [2.15, 1.6, 0.05], cube: [1.75, 1.75, 0], net: [2.15, 1.5, 0], blocks: [1.9, 1.75, 0], barbell: [2.1, 1.2, 0],
  katana: [1.95, 2.05, 0], briefcase: [1.95, 1.65, 0.35], ripple: [2.45, 1.75, 0], bat: [2.3, 1.35, 0], mic: [1.7, 1.95, 0.05], bolt: [1.4, 1.9, 0], crossing: [2.25, 1.35, -0.1], text: [2.15, 0.95, 0],
};

export class Field {
  constructor(canvas, { calm = false } = {}) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl; this.canvas = canvas; this.calm = calm;
    const small = Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency || 4) < 4;
    const forced = Number(new URLSearchParams(location.search).get('particles'));
    this.max = forced ? Math.min(400000, Math.max(2000, forced | 0)) : small ? 55000 : 130000;
    this.count = this.max; this.ratio = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    this.sim = program(gl, SIM, NOOP, ['vPos', 'vVel']);
    this.draw = program(gl, DRAW_V, DRAW_F);
    this.pass = { hole: program(gl, FULL_V, HOLE_F), copy: program(gl, FULL_V, COPY_F), down: program(gl, FULL_V, DOWN_F), up: program(gl, FULL_V, UP_F), final: program(gl, FULL_V, FINAL_F) };
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.targets = {}; this.holeScale = small ? 0.42 : 0.55; this.best = { ratio: this.ratio, hole: this.holeScale, count: this.count };
    this.spin = { x: 0, y: 0, vx: 0, vy: 0, held: false }; this.step = 1 / 60;
    this.shapes = new Map(); this.time = 0; this.slow = 1 / 60; this.frames = 0; this.sheds = [];
    this.ptr = { x: 9, y: 9, vx: 0, vy: 0, nx: 0, ny: 0, sx: 0, sy: 0 };
    this.shock = { x: 0, y: 0, age: 9 };

    const n = this.max, pos = new Float32Array(n * 4), seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = calm ? 0 : 4 + Math.random() * 5;
      pos.set([Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * 7, 0.5], i * 4);
      seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_COPY); return b; };
    this.seed = buf(seed);
    this.state = [0, 1].map(() => ({ pos: buf(pos), vel: buf(new Float32Array(n * 4)), tf: gl.createTransformFeedback() }));
    this.resize();
    this.building = new Set();
    try {
      this.forge = new Worker(new URL('./forge.js', import.meta.url), { type: 'module' });
      this.forge.onmessage = ({ data }) => { this.building.delete(data.name); if (!this.shapes.has(data.name) && !gl.isContextLost()) this.upload(data.name, data.d); };
      this.forge.onerror = () => { this.forge = null; };
    } catch { this.forge = null; }
  }

  /** Ask the worker for a form ahead of time. */
  prepare(name) {
    if (name === 'text' || this.shapes.has(name) || this.building.has(name)) return;
    if (this.forge) { this.building.add(name); this.forge.postMessage({ name, n: this.max }); }
  }

  /** GPU buffer for a named form, generated on first use. */
  shape(name) {
    let b = this.shapes.get(name);
    if (!b) this.upload(name, SHAPES[name](this.max)), (b = this.shapes.get(name));
    return b;
  }
  upload(name, data) {
    const gl = this.gl, b = this.shapes.get(name) || gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    this.shapes.set(name, b);
  }
  write(str) { const d = text(this.max, str); if (d) this.upload('text', d); }

  /** Turn the form by hand; it coasts, then drifts home. */
  turn(dx, dy) {
    const s = this.spin; s.held = true;
    s.vy = s.vy * 0.6 + dx * 0.0065 * 24; s.vx = s.vx * 0.6 + dy * 0.004 * 24;
    s.y += dx * 0.0065; s.x = Math.max(-0.7, Math.min(0.7, s.x + dy * 0.004));
  }
  drop() { this.spin.held = false; }

  /** Render target cached by name, rebuilt when its size changes. */
  target(name, w, h) {
    const gl = this.gl; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    let t = this.targets[name];
    if (t && t.w === w && t.h === h) return t;
    t ||= { tex: gl.createTexture(), fbo: gl.createFramebuffer() }; t.w = w; t.h = h;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    return (this.targets[name] = t);
  }
  /** Full-screen pass into a target, or the canvas when dst is null. */
  blit({ p, u }, dst, tex, set) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
    gl.viewport(0, 0, dst ? dst.w : this.canvas.width, dst ? dst.h : this.canvas.height);
    gl.useProgram(p);
    if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.uniform1i(u.uTex, 0); }
    set?.(u); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  resize() {
    const w = innerWidth, h = this.canvas.clientHeight || innerHeight;
    if (w === this.w && h === this.h && this.ratio === this.drawn) return;
    this.w = w; this.h = h; this.drawn = this.ratio;
    this.canvas.width = Math.round(w * this.ratio); this.canvas.height = Math.round(h * this.ratio);
  }
  toWorld(x, y) { return [((x / this.w) * 2 - 1) * HALF_H * (this.w / this.h), (1 - (y / this.h) * 2) * HALF_H]; }
  pointer(x, y) {
    const p = this.ptr, [wx, wy] = this.toWorld(x, y);
    if (p.x < 8) { p.vx += (wx - p.x) * 14; p.vy += (wy - p.y) * 14; }
    p.x = wx; p.y = wy; p.nx = (x / this.w) * 2 - 1; p.ny = (y / this.h) * 2 - 1;
  }
  release() { this.ptr.x = this.ptr.y = 9; }
  burst(x, y) { const [wx, wy] = this.toWorld(x, y); this.shock = { x: wx, y: wy, age: 0 }; }

  /** With a box (css px: left, top, right, bottom) the form is fitted into it; otherwise the composed pose is used. */
  pose(o, { form, box } = {}) {
    const wide = this.w > this.h * 1.05, asp = this.w / this.h, p = this.ptr;
    let [x, y, s] = wide ? o.wide : o.tall;
    let scale = s * (wide ? Math.min(1.1, asp / 1.6) : Math.min(1.25, asp / 0.5));
    if (box && SIZE[form]) {
      const [hw, hh, cy] = SIZE[form], unit = (2 * HALF_H) / this.h, [l, t, r, b] = box;
      scale = Math.max(0.2, Math.min(((r - l) / 2) * unit / hw, ((b - t) / 2) * unit / hh, 1.15));
      x = (l + r) / this.w - 1; y = 1 - (t + b) / this.h - (cy * scale) / HALF_H;
    }
    const sway = o.spin ? this.time * o.spin : Math.sin(this.time * 0.35) * (o.sway ?? 0.22);
    return { rot: rotation(o.rx + p.sy * 0.16 + this.spin.x, o.ry + sway + p.sx * 0.35 + this.spin.y, o.rz || 0), off: [x * HALF_H * asp, y * HALF_H, 0, scale], floor: o.floor === undefined ? null : y * HALF_H + o.floor * scale };
  }

  /** Rebuild a form from data. */
  recast(name, data) { this.upload(name, SHAPES[name](this.max, data)); }

  /** a, b: {form, pose, ink, glow}; mix 0..1; edge: css px from the top where b's section starts;
   *  shift, shiftB: screens each form is moved up the page. */
  frame(dt, a, b, mix, edge, bass, shift = 0, shiftB = shift) {
    const { gl, sim, draw, ptr, spin } = this;
    if (gl.isContextLost()) return;
    const still = a.form === b.form && a.pose === b.pose;
    /* the form has scrolled away and a demo fills the screen: rest the GPU */
    const away = still && shift > 1.05;
    this.rest = away ? (this.rest || 0) + Math.min(dt, 0.05) : 0;
    if (this.rest > 1.5) return; /* long enough for the form to have settled out of sight */
    if (!away) this.adapt(dt);
    /* follow the display's pace rather than each frame's jitter */
    this.step += (Math.min(dt, 1 / 30) - this.step) * 0.2; dt = this.step;
    if (!this.calm) this.time += dt;
    const k = 1 - Math.exp(-dt * 5);
    ptr.sx += (ptr.nx - ptr.sx) * k; ptr.sy += (ptr.ny - ptr.sy) * k;
    ptr.vx *= Math.exp(-dt * 10); ptr.vy *= Math.exp(-dt * 10);
    if (!spin.held) {
      spin.y += spin.vy * dt; spin.x += spin.vx * dt;
      spin.vy *= Math.exp(-dt * 1.8); spin.vx *= Math.exp(-dt * 3);
      const home = Math.exp(-dt * 0.55); spin.x *= home; spin.y *= home;
    } else { spin.vx *= Math.exp(-dt * 9); spin.vy *= Math.exp(-dt * 9); }
    const cap = (v) => Math.max(-14, Math.min(14, v));
    this.shock.age += dt;

    const [src, dst] = this.state, A = this.pose(a.pose, a), B = this.pose(b.pose, b), split = shift !== shiftB, rise = (mix < 0.5 ? shift : shiftB) * 2 * HALF_H;
    const attr = (loc, buffer) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0); };
    const sa = this.shape(a.form), sb = this.shape(b.form);
    attr(0, src.pos); attr(1, src.vel); attr(2, sa); attr(3, sb); attr(4, this.seed);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    gl.useProgram(sim.p); let u = sim.u;
    gl.uniform1f(u.uT, this.time); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uBass, bass); gl.uniform1f(u.uCalm, this.calm ? 0 : 1);
    gl.uniform1i(u.uKA, KIND[a.form] || 0); gl.uniform1i(u.uKB, KIND[b.form] || 0);
    gl.uniformMatrix3fv(u.uRA, false, A.rot); gl.uniformMatrix3fv(u.uRB, false, B.rot);
    gl.uniform4fv(u.uOA, A.off); gl.uniform4fv(u.uOB, B.off);
    gl.uniform4f(u.uPtr, ptr.x, ptr.y - rise, cap(ptr.vx), cap(ptr.vy));
    gl.uniform3f(u.uShock, this.shock.x, this.shock.y - rise, this.shock.age);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, dst.tf);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, dst.pos); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, dst.vel);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, this.count); gl.endTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD);
    this.state.reverse();
    if (away) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return; }

    const W = this.canvas.width, H = this.canvas.height, f = 6 / HALF_H, asp = this.w / this.h;
    const seamAt = H - edge * this.ratio, seam = (u) => { gl.uniform1f(u.uEdge, seamAt); gl.uniform1f(u.uUnit, H); };
    const scene = this.target('scene', W, H);
    for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i);
    gl.disable(gl.BLEND);

    const lit = !a.traced ? 0 : still || split ? 1 : Math.max(0, 1 - mix * 1.5) ** 1.5;
    const gas = lit > 0.01 && this.hdr, trace = Math.min(this.holeScale, 720 / H);
    if (gas) this.blit(this.pass.hole, this.target('hole', W * trace, H * trace), null, (u) => {
      gl.uniformMatrix3fv(u.uRot, false, A.rot); gl.uniform4fv(u.uOff, A.off); gl.uniform2f(u.uHalf, HALF_H * asp, HALF_H);
      gl.uniform1f(u.uT, this.time); gl.uniform1f(u.uGain, lit * Math.min(1, this.time * 0.7 + (this.calm ? 1 : 0)) * (1 + bass * 0.7));
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (gas) this.blit(this.pass.copy, scene, this.targets.hole, (u) => { seam(u); gl.uniform1f(u.uRise, shift); });

    attr(0, dst.pos); attr(1, dst.vel); attr(4, this.seed);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(draw.p); u = draw.u; seam(u);
    const density = Math.sqrt(130000 / this.count), px = (H / 900) * 2.05 * Math.min(1.6, density) * (this.w < this.h ? 0.8 : 1);
    gl.uniform2f(u.uView, f / asp, f); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uTime, this.time); gl.uniform4f(u.uShift, shift * 2, shiftB * 2, mix, split ? 1 : 0);
    gl.uniform1f(u.uSmear, this.calm ? 0 : 0.018);
    gl.uniform1f(u.uThin, still || split ? 1 : 1 - 2.2 * mix * (1 - mix)); /* keep words readable while a form flies past */
    gl.uniform3fv(u.uCA, a.ink.ramp); gl.uniform3fv(u.uCB, b.ink.ramp);
    gl.uniform4f(u.uIA, a.ink.add, a.ink.alpha, b.ink.add, b.ink.alpha);
    const low = mix < 0.5 ? A.floor : B.floor, settled = still ? 1 : Math.abs(mix * 2 - 1) ** 2;
    if (low !== null && settled > 0.02) {
      const n = Math.floor(this.count / 9);
      gl.uniform1f(u.uFloor, low); gl.uniform1f(u.uDark, settled * 0.006 * Math.min(2, 14000 / n)); gl.drawArrays(gl.POINTS, 0, n);
    }
    gl.uniform1f(u.uDark, 0); gl.drawArrays(gl.POINTS, 0, this.count);

    /* glow */
    for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i);
    gl.disable(gl.BLEND);
    const chain = [scene], levels = 5;
    for (let i = 1; i <= levels; i++) {
      const from = chain[i - 1], to = this.target('b' + i, W / 2 ** i, H / 2 ** i);
      this.blit(this.pass.down, to, from, (u) => { gl.uniform2f(u.uPix, 1 / from.w, 1 / from.h); gl.uniform1f(u.uSplit, seamAt / H); i === 1 ? gl.uniform2f(u.uGlow, a.glow, b.glow) : gl.uniform2f(u.uGlow, 1, 1); });
      chain.push(to);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = levels; i > 1; i--) this.blit(this.pass.up, chain[i - 1], chain[i], (u) => { gl.uniform2f(u.uPix, 0.5 / chain[i].w, 0.5 / chain[i].h); gl.uniform1f(u.uAmt, 0.7); });
    gl.disable(gl.BLEND);

    this.blit(this.pass.final, null, scene, (u) => {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[1].tex); gl.uniform1i(u.uBloom, 1);
      seam(u); gl.uniform2f(u.uSize, W, H); gl.uniform2f(u.uAdd, a.ink.add, b.ink.add);
      gl.uniform3f(u.uShock, (this.shock.x / (HALF_H * asp) * 0.5 + 0.5) * W, (this.shock.y / HALF_H * 0.5 + 0.5) * H, this.calm ? 9 : this.shock.age);
    });
  }

  /**
   * Hold the frame rate: trim resolution, then the ray tracer, then particles.
   * If trimming changes nothing, the display itself is capped (battery saver),
   * so put the quality back and leave it alone.
   */
  adapt(dt) {
    if (dt > 0.25 || this.locked) return;
    this.slow = this.slow * 0.96 + dt * 0.04;
    if (++this.frames < 80 || this.slow < 0.0205) return;
    const s = this.sheds;
    if (s.length >= 3 && this.slow > s[s.length - 3] * 0.93 && this.slow < 0.036) {
      this.ratio = this.best.ratio; this.holeScale = this.best.hole; this.count = this.best.count; this.locked = true; this.resize(); return;
    }
    s.push(this.slow); this.frames = 0;
    if (this.ratio > 1.3) { this.ratio = Math.max(1.25, this.ratio * 0.75); this.resize(); }
    else if (this.holeScale > 0.32) this.holeScale = 0.3;
    else if (this.count > 40000) this.count = Math.floor(this.count * 0.7);
    else if (this.ratio > 1) { this.ratio = 1; this.resize(); }
    else this.count = Math.min(this.count, Math.max(14000, Math.floor(this.count * 0.7)));
  }
}
