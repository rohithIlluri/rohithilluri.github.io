/** A 2-8-8-1 tanh network with hand-written backprop and Adam. Trains in the page. */
export class Net {
  constructor(sizes = [2, 8, 8, 1]) {
    this.layers = sizes.slice(1).map((n, l) => {
      const m = sizes[l], w = Float64Array.from({ length: n * (m + 1) }, () => (Math.random() * 2 - 1) * Math.sqrt(3 / m));
      return { n, m, w, g: new Float64Array(w.length), v: new Float64Array(w.length), s: new Float64Array(w.length), out: new Float64Array(n), err: new Float64Array(n) };
    });
    this.steps = 0;
  }
  forward(x) {
    for (const L of this.layers) {
      for (let i = 0; i < L.n; i++) {
        const o = i * (L.m + 1); let z = L.w[o + L.m];
        for (let j = 0; j < L.m; j++) z += L.w[o + j] * x[j];
        L.out[i] = Math.tanh(z);
      }
      L.in = x; x = L.out;
    }
    return x[0];
  }
  /** One full-batch step. data: [[x, y, label(-1|1)], ...]. Returns mean squared error. */
  train(data, rate = 0.02) {
    const Ls = this.layers; let loss = 0;
    for (const L of Ls) L.g.fill(0);
    for (const [a, b, t] of data) {
      const e = this.forward([a, b]) - t; loss += e * e;
      for (let l = Ls.length - 1; l >= 0; l--) {
        const L = Ls[l], up = Ls[l + 1];
        for (let i = 0; i < L.n; i++) {
          let d = up ? 0 : 2 * e;
          if (up) for (let k = 0; k < up.n; k++) d += up.err[k] * up.w[k * (up.m + 1) + i];
          d = L.err[i] = d * (1 - L.out[i] ** 2);
          const o = i * (L.m + 1);
          for (let j = 0; j < L.m; j++) L.g[o + j] += d * L.in[j];
          L.g[o + L.m] += d;
        }
      }
    }
    const t = ++this.steps;
    for (const L of Ls) for (let i = 0; i < L.w.length; i++) {
      const g = L.g[i] / data.length;
      L.v[i] = 0.9 * L.v[i] + 0.1 * g; L.s[i] = 0.999 * L.s[i] + 0.001 * g * g;
      L.w[i] -= (rate * L.v[i] / (1 - 0.9 ** t)) / (Math.sqrt(L.s[i] / (1 - 0.999 ** t)) + 1e-8);
    }
    return loss / data.length;
  }
}

export function dataset(kind, n = 90) {
  const j = () => (Math.random() - 0.5) * 0.12;
  return Array.from({ length: n }, (_, i) => {
    const c = i % 2 ? 1 : -1, t = Math.random();
    if (kind === 'rings') { const a = t * 6.283, r = c > 0 ? 0.28 : 0.78; return [r * Math.cos(a) + j(), r * Math.sin(a) + j(), c]; }
    if (kind === 'spiral') { const a = t * 4.6 + (c > 0 ? 0 : Math.PI), r = 0.12 + t * 0.78; return [r * Math.cos(a) + j() / 2, r * Math.sin(a) + j() / 2, c]; }
    const a = t * Math.PI; return c > 0 ? [Math.cos(a) * 0.6 - 0.28 + j(), Math.sin(a) * 0.65 - 0.18 + j(), c] : [0.28 - Math.cos(a) * 0.6 + j(), 0.18 - Math.sin(a) * 0.65 + j(), c];
  });
}

export function mountNet(root) {
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d');
  if (!g) return;
  const stat = root.querySelector('output'), G = 44, S = canvas.width;
  const small = document.createElement('canvas'); small.width = small.height = G;
  const sg = small.getContext('2d'), img = sg.createImageData(G, G);
  let net, data, kind = 'spiral', cls = 1, seen = false, last = 0;
  const reset = () => { net = new Net(); };
  const load = (k) => { kind = k; data = dataset(k); reset(); };
  load(kind);
  const press = (group, el) => root.querySelectorAll(group).forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
  root.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { load(b.dataset.set); press('[data-set]', b); }));
  root.querySelectorAll('[data-class]').forEach((b) => b.addEventListener('click', () => { cls = Number(b.dataset.class); press('[data-class]', b); }));
  root.querySelector('[data-reset]').addEventListener('click', reset);
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    data.push([((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1, cls]);
    if (data.length > 220) data.shift();
  });
  function tick(now) {
    if (!seen) return;
    let loss; for (let i = 0; i < 5; i++) loss = net.train(data);
    if (now - last > 60) {
      last = now;
      for (let y = 0, p = 0; y < G; y++) for (let x = 0; x < G; x++) {
        const v = net.forward([((x + 0.5) / G) * 2 - 1, ((y + 0.5) / G) * 2 - 1]) * 0.5 + 0.5;
        img.data[p++] = 200 + 55 * v; img.data[p++] = 208 - 68 * v; img.data[p++] = 219 - 48 * v; img.data[p++] = 255;
      }
      sg.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, S, S);
      for (const [x, y, c] of data) {
        g.beginPath(); g.arc((x * 0.5 + 0.5) * S, (y * 0.5 + 0.5) * S, S / 75, 0, 7);
        g.fillStyle = c > 0 ? '#d4003c' : '#0c0e12'; g.fill();
      }
      stat.textContent = `Step ${net.steps.toLocaleString('en')}, error ${loss.toFixed(3)}`;
    }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(tick); }).observe(canvas);
}
