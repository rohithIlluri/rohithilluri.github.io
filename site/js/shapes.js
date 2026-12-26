/**
 * Point-cloud generators. Each returns Float32Array(N * 4): x, y, z, tone.
 * tone 0..1 picks a colour from the section's three-stop ramp.
 * Points are emitted in random order so any prefix is still the whole form,
 * which is what lets the renderer drop particles on slow machines.
 */
const R = Math.random, PI = Math.PI, TAU = PI * 2;
const { sin, cos, sqrt, abs, floor, max } = Math;

function build(n, parts) {
  const out = new Float32Array(n * 4);
  const total = parts.reduce((s, p) => s + p[0], 0);
  for (let i = 0; i < n; i++) {
    let r = R() * total, k = 0;
    while (k < parts.length - 1 && (r -= parts[k][0]) > 0) k++;
    out.set(parts[k][1](), i * 4);
  }
  return out;
}
const pick = (a) => a[floor(R() * a.length)];

/** Random point on a box surface, biased toward its edges so it reads as solid. */
function box(cx, cy, cz, w, h, d, tone, edge = 0.45) {
  const q = [R() - 0.5, R() - 0.5, R() - 0.5];
  const a = floor(R() * 3);
  q[a] = R() < 0.5 ? -0.5 : 0.5;
  if (R() < edge) q[(a + 1) % 3] = R() < 0.5 ? -0.5 : 0.5;
  return [cx + q[0] * w, cy + q[1] * h, cz + q[2] * d, tone];
}
function ball(cx, cy, cz, r, tone) {
  const u = R() * 2 - 1, t = R() * TAU, s = sqrt(1 - u * u);
  return [cx + r * s * cos(t), cy + r * u, cz + r * s * sin(t), tone];
}
/** Tube around segment a-b. */
function tube(a, b, r0, r1, tone) {
  const t = R(), th = R() * TAU, r = r0 + (r1 - r0) * t;
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d) || 1;
  d[0] /= L; d[1] /= L; d[2] /= L;
  const up = abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const c = cos(th) * r, s = sin(th) * r;
  return [0, 1, 2].map((i) => a[i] + d[i] * L * t + u[i] * c + v[i] * s).concat(tone);
}

/* x = radius, y = angle, z = height; the shader orbits and lenses them. Negative radius = photon ring. */
const hole = (n) => build(n, [
  [10, () => { const r = 1.02 + 1.95 * R() ** 1.7; return [r, R() * TAU, (R() - 0.5) * 0.05 * r, 1 - (r - 1.02) / 1.95]; }],
  [1.3, () => [-1, R() * TAU, (R() - 0.5) * 0.02, 1]],
  [5, () => { const o = 0.03 + 0.72 * R() ** 2; return [-1, R() * TAU, o, 1 - o * 1.15]; }],
]);

const bowl = (n) => {
  const rim = 1.25;
  const wall = (y) => rim * sqrt(max(0, 1 - ((0.35 - y) / 1.18) ** 2));
  const strands = Array.from({ length: 26 }, () => [R() * 0.7, R() * TAU, 0.25 + R() * 0.38, R() * TAU, 0.05 + R() * 0.13]);
  return build(n, [
    [9, () => { const y = 0.35 - 1.05 * R() ** 0.8, t = R() * TAU, r = wall(y); const band = y > 0.1 && y < 0.2; return [r * cos(t), y, r * sin(t), band ? 0.02 : 0.5]; }],
    [2.2, () => { const t = R() * TAU; return [rim * cos(t), 0.35 + (R() - 0.5) * 0.04, rim * sin(t), 0.55]; }],
    [1, () => { const t = R() * TAU; return [0.5 * cos(t), -0.7 - R() * 0.16, 0.5 * sin(t), 0.5]; }],
    [6, () => { const s = pick(strands), t = R() * TAU; const x = s[0] * cos(s[1]) + s[2] * cos(t), z = s[0] * sin(s[1]) + s[2] * sin(t); const q = Math.hypot(x, z), k = q > 1.12 ? 1.12 / q : 1; return [x * k, 0.36 + s[4] + 0.06 * sin(t * 3 + s[3]), z * k, 1]; }],
    [1, () => tube([0.2, 0.42, 0.1], [1.65, 1.5, -0.75], 0.035, 0.05, 0.02)],
    [1, () => tube([0.38, 0.42, 0.25], [1.95, 1.3, -0.6], 0.035, 0.05, 0.02)],
    [1.5, () => { const a = pick([-0.45, 0, 0.42]); return [a, 0.55, a * 0.4, 2 + R()]; }],
  ]);
};

/* rows: optional [open, close, high, low]; without them, a random walk. */
const candles = (n, rows) => {
  let v = -0.55; const cs = [];
  if (rows) {
    const lo = Math.min(...rows.map((r) => r[3])), k = 2.3 / (Math.max(...rows.map((r) => r[2])) - lo || 1);
    rows.forEach((r, i) => cs.push([(i - (rows.length - 1) / 2) * 0.165, ...r.map((p) => (p - lo) * k - 1.1)]));
  } else for (let i = 0; i < 24; i++) {
    const o = v, c = Math.min(1.35, Math.max(-1, v + 0.075 + (R() - 0.5) * 0.62));
    cs.push([(i - 11.5) * 0.165, o, c, Math.max(o, c) + R() * 0.22, Math.min(o, c) - R() * 0.22]);
    v = c;
  }
  return build(n, [
    [10, () => { const [x, o, c] = pick(cs); return box(x, (o + c) / 2, 0, 0.105, max(0.03, abs(o - c)), 0.105, c >= o ? 1 : 0); }],
    [2, () => { const [x, o, c, hi, lo] = pick(cs); return [x, lo + R() * (hi - lo), 0, c >= o ? 1 : 0]; }],
    [2.4, () => { const g = R() < 0.5; const a = (floor(R() * 17) / 16 - 0.5) * 4.4, b = (R() - 0.5) * 4.4; return [g ? a : b, -1.3, (g ? b : a) * 0.6, 0.5]; }],
  ]);
};

/* 3x3x3 modules; the shader pulls them apart and docks them again. */
const cube = (n) => build(n, [[1, () => {
  const g = [0, 0, 0].map(() => floor(R() * 3) - 1);
  if (!g[0] && !g[1] && !g[2]) g[floor(R() * 3)] = R() < 0.5 ? 1 : -1;
  const hot = (g[0] * 5 + g[1] * 3 + g[2] * 7 + 30) % 6 === 0;
  return box(g[0] * 0.66, g[1] * 0.66, g[2] * 0.66, 0.6, 0.6, 0.6, hot ? 1 : 0.5, 0.72);
}]]);

const net = (n) => {
  const layers = [2, 8, 8, 1], nodes = [], edges = [];
  layers.forEach((c, l) => {
    nodes.push(Array.from({ length: c }, (_, i) => {
      const x = (l - 1.5) * 1.15;
      if (c === 8) { const a = (i / 8) * TAU + l; return [x, cos(a) * 1.05, sin(a) * 1.05]; }
      return [x, (i - (c - 1) / 2) * 1.1, 0];
    }));
  });
  for (let l = 0; l < 3; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) edges.push([a, b]);
  const flat = nodes.flat();
  return build(n, [
    [5, () => { const p = pick(flat); return ball(...p, 0.13, 0.5); }],
    [8, () => { const [a, b] = pick(edges), t = R(), j = () => (R() - 0.5) * 0.012; return [a[0] + (b[0] - a[0]) * t + j(), a[1] + (b[1] - a[1]) * t + j(), a[2] + (b[2] - a[2]) * t + j(), 0]; }],
  ]);
};

const barbell = (n) => {
  const plates = [[0.98, 0.78, 0.15, 1], [1.17, 0.78, 0.15, 1], [1.34, 0.58, 0.12, 0], [1.47, 0.4, 0.1, 1]];
  return build(n, [
    [3, () => tube([-2.05, 0, 0], [2.05, 0, 0], 0.045, 0.045, 0)],
    [14, () => {
      const [x, r, w, tone] = pick(plates), s = R() < 0.5 ? -1 : 1, t = R() * TAU, q = R();
      const rr = q < 0.45 ? r : q < 0.6 ? r * 0.72 : r * sqrt(R() * 0.96 + 0.04);
      return [s * (x + (q < 0.45 ? R() - 0.5 : R() < 0.5 ? -0.5 : 0.5) * w), rr * cos(t), rr * sin(t), q >= 0.45 && q < 0.6 ? 0 : tone];
    }],
    [1, () => { const s = R() < 0.5 ? -1 : 1; return tube([s * 1.55, 0, 0], [s * 1.68, 0, 0], 0.1, 0.1, 0); }],
  ]);
};

const katana = (n) => {
  const L = (t) => [-1.0 + 3.0 * t, 0.2 * sin(t * PI * 0.55)];
  return build(n, [
    [9, () => { const t = R(), [x, y] = L(t), w = 0.11 * (t > 0.93 ? (1 - t) / 0.07 : 1), q = R(); return [x, y + (q - 0.5) * 2 * w, (R() - 0.5) * 0.05 * (1 - q), q > 0.68 ? 1 : 0]; }],
    [2, () => { const t = R() * TAU, r = 0.27 * sqrt(R()); return [-1.03 + (R() - 0.5) * 0.06, r * cos(t), r * sin(t), 0.5]; }],
    [4, () => { const p = tube([-1.95, -0.1, 0], [-1.06, 0, 0], 0.095, 0.095, 0); p[3] = floor(p[0] * 11 + p[1] * 5) % 2 ? 0.5 : 0; return p; }],
  ]);
};

const briefcase = (n) => build(n, [
  [8, () => { const p = box(0, -0.55, 0, 2.6, 0.55, 1.5, 0); if (p[1] > -0.29) p[1] = -0.8; return p; }],
  [6, () => { const p = box(0, 0, 0, 2.6, 0.3, 1.5, 0); const y = p[1], z = p[2] + 0.75, a = -1.15; return [p[0], -0.27 + y * cos(a) - z * sin(a), -0.75 + y * sin(a) * -1 + z * cos(a), 0]; }],
  [1.2, () => { const t = R() * PI; return [cos(t) * 0.34, -0.5 + (R() - 0.5) * 0.06, 0.75 + sin(t) * 0.24, 0.5]; }],
  [6, () => { const t = R() ** 1.6, x = (R() - 0.5) * 2.3; return [x * (1 + t * 0.5), -0.45 + t * 2.1, (R() - 0.5) * 1.2, 1]; }],
]);

const ripple = (n) => build(n, [[1, () => { const r = (0.5 + floor(R() * 34)) / 34 * 2.2, t = R() * TAU; return [r * cos(t), 0, r * sin(t), r < 0.25 ? 0.5 : R() < 0.12 ? 1 : 0]; }]]);

const bolt = (n) => {
  const P = [[0.35, 1.7], [-0.75, -0.15], [-0.08, -0.15], [-0.4, -1.7], [0.8, 0.35], [0.12, 0.35], [0.72, 1.7]];
  const inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  return build(n, [
    [3, () => { let x, y; do { x = R() * 1.6 - 0.8; y = R() * 3.4 - 1.7; } while (!inside(x, y)); return [x, y, R() < 0.5 ? -0.2 : 0.2, 0]; }],
    [2, () => { const i = floor(R() * P.length), a = P[i], b = P[(i + 1) % P.length], t = R(); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (R() - 0.5) * 0.4, 0.5]; }],
  ]);
};

/* One tower per repository. */
const blocks = (n) => {
  const t = Array.from({ length: 16 }, (_, i) => [(i % 4 - 1.5) * 0.62, (floor(i / 4) - 1.5) * 0.62, 0.35 + ((i * 7) % 16) / 16 * 1.75, i % 5 === 0 ? 1 : i % 3 === 0 ? 0 : 0.5]);
  return build(n, t.map(([x, z, h, tone]) => [0.6 + h, () => {
    const p = box(x, -1 + h / 2, z, 0.46, h, 0.46, tone, 0.6);
    if (R() < 0.3) p[1] = -1 + Math.round((p[1] + 1) / 0.16) * 0.16; /* floors */
    return p;
  }]));
};

const bat = (n) => {
  const half = [[0, 0.42], [0.1, 0.42], [0.16, 0.62], [0.24, 0.3], [0.6, 0.34], [0.72, 0.72], [1.7, 0.52], [2.05, -0.1], [1.62, 0.02], [1.3, -0.32], [0.95, -0.12], [0.6, -0.5], [0.3, -0.34], [0, -0.85]];
  const P = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  return build(n, [
    [5, () => { let x, y; do { x = R() * 4.2 - 2.1; y = R() * 1.7 - 0.9; } while (!inside(x, y)); return [x, y, (R() < 0.5 ? -0.09 : 0.09) + x * x * 0.12, 0]; }],
    [1.4, () => { const i = floor(R() * P.length), a = P[i], b = P[(i + 1) % P.length], t = R(), x = a[0] + (b[0] - a[0]) * t; return [x, a[1] + (b[1] - a[1]) * t, (R() - 0.5) * 0.2 + x * x * 0.12, 0]; }],
  ]);
};

const mic = (n) => build(n, [
  [7, () => { const p = ball(0, 1.05, 0, 0.5, 0); const a = Math.atan2(p[2], p[0]), g = 26; if (R() < 0.75) { const k = Math.round((a / TAU) * g) / g * TAU, r = Math.hypot(p[0], p[2]); if (R() < 0.5) { p[0] = r * cos(k); p[2] = r * sin(k); } else p[1] = Math.round(p[1] * 16) / 16; } return p; }],
  [1.6, () => { const t = R() * TAU; return [0.47 * cos(t), 0.86 + (R() - 0.5) * 0.12, 0.47 * sin(t), 1]; }],
  [7, () => tube([0, 0.72, 0], [0, -1.6, 0], 0.36, 0.2, 0)],
  [0.7, () => { const p = tube([0, 0.2, 0], [0, -0.1, 0], 0.34, 0.33, 0.5); p[2] = abs(p[2]); return p; }],
]);

/* Four figures mid-stride on a zebra crossing. */
const crossing = (n) => {
  const limbs = [];
  [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => {
    const g = -0.95, k = i === 1 ? 0.34 : 0.3, tone = i === 3 ? 1 : 0;
    const hip = [x, g + 0.78, 0], neck = [x + 0.02, g + 1.38, 0];
    limbs.push([5, hip, neck, 0.13, 0.16, tone], [3, hip, [x + k * 0.6, g + 0.4, 0.05], 0.085, 0.07, tone], [2.4, [x + k * 0.6, g + 0.4, 0.05], [x + k, g + 0.02, 0.05], 0.07, 0.05, tone],
      [3, hip, [x - k * 0.45, g + 0.4, -0.05], 0.085, 0.07, tone], [2.4, [x - k * 0.45, g + 0.4, -0.05], [x - k * 1.15, g + 0.06, -0.05], 0.07, 0.05, tone],
      [2, neck, [x - 0.2, g + 0.82, 0.16], 0.06, 0.045, tone], [2, neck, [x + 0.24, g + 0.84, -0.16], 0.06, 0.045, tone]);
  });
  return build(n, [
    ...limbs.map(([w, a, b, r0, r1, t]) => [w, () => tube(a, b, r0, r1, t)]),
    ...[-1.5, -0.5, 0.5, 1.5].map((x) => [3, () => { const p = ball(x + 0.04, -0.95 + 1.58, 0, 0.14, 0); return p; }]),
    [26, () => { const i = floor(R() * 9) - 4; return [i * 0.5 + (R() - 0.5) * 0.28, -0.97, (R() - 0.5) * 2.2, 1]; }],
  ]);
};

/** Rasterise text and sample its filled pixels. */
export function text(n, str) {
  const words = str.trim().split(/\s+/), lines = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + w).length <= 14) lines[lines.length - 1] = last + ' ' + w; else lines.push(w);
  }
  const c = document.createElement('canvas'); c.width = 1000; c.height = 640;
  const g = c.getContext('2d', { willReadFrequently: true });
  let size = 560 / max(1, lines.length);
  const face = (s) => `900 ${s}px Anybody, Impact, sans-serif`;
  g.font = face(size);
  const widest = max(...lines.map((l) => g.measureText(l).width), 1);
  size *= Math.min(1, 960 / widest);
  g.font = face(size); g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, 500, 320 + (i - (lines.length - 1) / 2) * size * 0.9));
  const d = g.getImageData(0, 0, 1000, 640).data, px = [];
  for (let y = 0; y < 640; y += 2) for (let x = 0; x < 1000; x += 2) if (d[(y * 1000 + x) * 4 + 3] > 128) px.push(x, y);
  if (!px.length) return null;
  return build(n, [[1, () => { const i = floor(R() * px.length / 2) * 2; return [(px[i] + R() * 2 - 500) / 250, -(px[i + 1] + R() * 2 - 320) / 250, (R() - 0.5) * 0.22, R() < 0.12 ? 0 : 0.5 + R() * 0.5]; }]]);
}

export const SHAPES = { hole, bowl, candles, cube, net, barbell, katana, briefcase, ripple, bolt, crossing, blocks, bat, mic, text: (n) => text(n, 'say hi') };
