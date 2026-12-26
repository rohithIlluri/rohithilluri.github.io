/** Static and unit checks for the portfolio. Run: npm test */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { SHAPES } from '../site/js/shapes.js';
import { Net, dataset } from '../site/js/net.js';

const site = new URL('../site/', import.meta.url);
const read = (p) => readFileSync(new URL(p, site), 'utf8');
const html = read('index.html'), css = read('style.css'), main = read('js/main.js');
const doc = new JSDOM(html).window.document; /* scripts not executed: what a no-JS visitor gets */
const all = (s) => [...doc.querySelectorAll(s)];

describe('document', () => {
  test('title, description, language, viewport, one h1', () => {
    assert.equal(doc.title, 'Rohith Illuri — Portfolio');
    assert.ok(doc.querySelector('meta[name="description"]').content);
    assert.equal(doc.documentElement.lang, 'en');
    assert.ok(doc.querySelector('meta[name="viewport"]'));
    assert.equal(all('h1').length, 1);
  });
  test('every local file the page references exists', () => {
    const refs = all('[src], link[href]').map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => !/^https:/.test(u));
    assert.ok(refs.length >= 4);
    for (const r of refs) assert.ok(existsSync(new URL(r, site)), `missing ${r}`);
    for (const [, u] of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(new URL(u, site)), `missing ${u}`);
    assert.ok(existsSync(new URL('og.jpg', site)));
    assert.ok(existsSync(new URL('sitemap.xml', site)), 'robots.txt points at it');
  });
  test('in-page links and menu jumps land on real ids', () => {
    const ids = [...all('a[href^="#"]').map((a) => a.getAttribute('href').slice(1)), ...[...main.matchAll(/jump\('([^']+)'\)/g)].map((m) => m[1])];
    assert.ok(ids.length > 8);
    for (const id of ids) assert.ok(doc.getElementById(id), `#${id} missing`);
  });
  test('project links go to repositories, not the profile', () => {
    const links = all('a.go').map((a) => a.href);
    assert.equal(links.length, 4);
    for (const l of links) assert.match(l, /^https:\/\/github\.com\/rohithIlluri\/[\w-]+$/);
  });
  test('email address is right everywhere', () => {
    for (const a of all('a[href^="mailto:"]')) assert.equal(a.getAttribute('href'), 'mailto:rohith.illuri@gmail.com');
    assert.ok(main.includes('mailto:rohith.illuri@gmail.com?subject='));
  });
});

describe('resilience', () => {
  test('content is never hidden waiting for JS', () => {
    assert.equal(all('h2').length, 7);
    assert.match(css, /html:not\(\.js\) \.js-only \{ display: none; \}/);
    for (const [rule] of css.matchAll(/[^{}]+\{[^}]*opacity:\s*0[;\s][^}]*\}/g)) assert.match(rule, /\.muses small/, rule);
    assert.match(css, /html:not\(\.js\) \.muses small \{ opacity: 1/);
  });
  test('reduced motion is honoured in CSS and JS', () => {
    assert.ok(css.includes('prefers-reduced-motion: reduce'));
    assert.ok(main.includes('prefers-reduced-motion: reduce'));
  });
  test('every world has colours in CSS and a scene in JS', () => {
    for (const el of all('.world')) {
      assert.ok(css.includes(`[data-world="${el.dataset.world}"] { --ground`), el.dataset.world);
      assert.match(main, new RegExp(`\\n  ${el.dataset.world}: \\{ [^\\n]*form:`));
    }
    for (const b of all('[data-form]')) assert.ok(SHAPES[b.dataset.form], b.dataset.form);
  });
});

describe('security', () => {
  const csp = doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  test('CSP is self-only with no inline allowance', () => {
    assert.match(csp, /default-src 'none'/);
    assert.ok(!csp.includes('unsafe') && !csp.includes('http'));
    assert.equal(all('script:not([src]), style, [style], [onclick]').length, 0);
  });
  test('new-tab links carry noopener', () => {
    for (const a of all('a[target="_blank"]')) assert.match(a.rel, /noopener/);
  });
});

test('text meets 4.5:1 contrast in every world', () => {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const worlds = [...css.matchAll(/data-world="(\w+)"\] \{ --ground: (#\w{6}); --ink: (#\w{6})/g)];
  assert.equal(worlds.length, 8);
  for (const [, name, a, b] of worlds) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); assert.ok((x + 0.05) / (y + 0.05) >= 4.5, name); }
});

test('page weight stays under 300 KB before the share image', () => {
  const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((s, f) => s + (f.isDirectory() ? size(new URL(f.name + '/', d)) : f.name === 'og.jpg' ? 0 : statSync(new URL(f.name, d)).size), 0);
  assert.ok(size(site) < 300 * 1024, `${size(site)} bytes`);
});

describe('particle forms', () => {
  for (const [name, make] of Object.entries(SHAPES)) {
    if (name === 'text') continue; /* needs a real canvas */
    test(`${name} yields finite, bounded points`, () => {
      const a = make(4000);
      assert.equal(a.length, 16000);
      for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]) && Math.abs(a[i]) < 7, `${name}[${i}] = ${a[i]}`);
    });
  }
});

test('module graph is complete', () => {
  for (const f of readdirSync(new URL('js/', site))) for (const [, m] of read('js/' + f).matchAll(/(?:from |new URL\()'(\.\/[^']+)'/g)) assert.ok(existsSync(new URL('js/' + m, site)), `${f} -> ${m}`);
});

describe('live network', () => {
  test('backprop matches numerical gradients', () => {
    const net = new Net([2, 4, 1]), data = dataset('moons', 6), L = net.layers[0];
    const loss = () => data.reduce((s, [x, y, t]) => s + (net.forward([x, y]) - t) ** 2, 0);
    const w = L.w[1], h = 1e-5;
    L.w[1] = w + h; const hi = loss(); L.w[1] = w - h; const lo = loss(); L.w[1] = w;
    net.train(data, 0);
    assert.ok(Math.abs(L.g[1] - (hi - lo) / (2 * h)) < 1e-4);
  });
  for (const kind of ['moons', 'rings', 'spiral']) test(`learns ${kind}`, () => {
    const net = new Net(), data = dataset(kind); let e;
    for (let i = 0; i < 1500; i++) e = net.train(data);
    assert.ok(e < 0.35, `error ${e}`);
  });
});
