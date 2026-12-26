import { Field } from './field.js';
import { Sound } from './sound.js';
import { mountNet } from './net.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

/* ---- worlds: ink ramp (tone 0, .5, 1), how additive the ink is, and the form's pose ---- */
const ink = (add, alpha, ...hex) => ({ add, alpha, ramp: hex.flatMap((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)) });
const pose = (wide, tall, rx, ry, more) => ({ wide, tall, rx, ry, ...more });
const WORLDS = {
  hero: { form: 'hole', ink: ink(1, 0.42, '#8f1d06', '#ff8a2a', '#ffe9c4'), pose: pose([0.06, 0.25, 1.0], [0, 0.3, 0.62], 0.15, 0, { rz: -0.2, sway: 0 }) },
  crave: { form: 'bowl', ink: ink(0, 0.8, '#3a0600', '#fff3dc', '#ffc53a'), pose: pose([0.42, -0.2, 1.0], [0, 0.32, 0.66], 0.42, 0.2) },
  crypto: { form: 'candles', ink: ink(0.6, 0.5, '#ff4f42', '#1c7a60', '#4dffa6'), pose: pose([0.42, 0, 0.98], [0, 0.42, 0.5], 0.2, -0.5) },
  registry: { form: 'cube', ink: ink(0, 0.75, '#0a1266', '#ffffff', '#ffe14d'), pose: pose([0.46, 0, 0.8], [0, 0.44, 0.42], 0.5, 0.6, { spin: 0.22 }) },
  nnets: { form: 'net', ink: ink(0, 0.7, '#aab4c1', '#0c0e12', '#ff1f57'), pose: pose([0.43, 0, 0.88], [0, 0.54, 0.44], 0.12, -0.35, { sway: 0.5 }) },
  craft: { form: 'barbell', ink: ink(0, 0.75, '#2a0614', '#8a1238', '#ee2f12'), pose: pose([0.42, 0.02, 0.88], [0, 0.45, 0.48], 0.1, -0.42) },
  muses: { form: 'katana', ink: ink(0, 0.72, '#0a0a0a', '#b3001b', '#ffffff'), pose: null },
  contact: { form: 'text', ink: ink(0.6, 0.7, '#ff7a1f', '#ffd9a0', '#ffffff'), pose: pose([0, 0.36, 1.0], [0, 0.32, 0.45], 0, 0, { sway: 0.12 }) },
};
const MUSES = {
  katana: pose([0.42, 0.05, 0.95], [0, 0.5, 0.48], 0.25, 0.2, { rz: 0.75 }),
  briefcase: pose([0.5, -0.05, 0.78], [0, 0.45, 0.46], 0.3, -0.45),
  hole: pose([0.52, 0.05, 0.56], [0, 0.5, 0.4], 0.15, 0, { rz: -0.2, sway: 0 }),
  ripple: pose([0.52, 0, 0.72], [0, 0.5, 0.42], 0.75, 0),
  bolt: pose([0.5, 0, 1.05], [0, 0.5, 0.5], 0, 0.3, { sway: 0.5, rz: -0.08 }),
  crossing: pose([0.48, 0.02, 0.76], [0, 0.48, 0.46], 0.28, -0.35),
};

/* ---- type ---- */
const name = $('.name'), letters = [...name.textContent].map((ch) => {
  const el = document.createElement('i'); el.textContent = ch === ' ' ? '' : ch; if (ch === ' ') el.className = 'gap'; return el;
});
name.replaceChildren(...letters);
const glyphs = letters.filter((l) => !l.className), widths = glyphs.map(() => (calm ? 85 : 50));
let boxes = [];

/** Letters near the pointer stretch and the rest give way, so the line keeps its length. */
function stretchName(dt, px, py) {
  if (scrollY > innerHeight * 1.4 || calm) return;
  const near = Math.exp(-(((py - boxes.y) / (innerHeight * 0.3)) ** 2));
  const g = boxes.map((x) => Math.exp(-(((px - x) / (innerWidth * 0.085)) ** 2)) * near), mean = g.reduce((a, b) => a + b, 0) / g.length;
  const base = innerWidth > innerHeight * 1.05 ? 84 : 72, k = 1 - Math.exp(-dt * 6);
  glyphs.forEach((el, i) => {
    const goal = Math.max(50, Math.min(150, base + (g[i] - mean) * 74)), next = widths[i] + (goal - widths[i]) * k;
    if (Math.abs(next - widths[i]) > 0.05) { widths[i] = next; el.style.fontStretch = next.toFixed(1) + '%'; }
  });
}

/* ---- layout ---- */
const sections = $$('.world').map((el) => ({ el, h2: $('h2:not(.sr)', el), world: WORLDS[el.dataset.world], key: el.dataset.world }));
let vh = innerHeight;
function measure() {
  vh = innerHeight;
  for (const s of sections) { s.top = s.el.offsetTop; s.height = s.el.offsetHeight; s.inkCss = getComputedStyle(s.el).getPropertyValue('--ink'); }
  boxes = glyphs.map((g) => { const r = g.getBoundingClientRect(); return r.left + r.width / 2; });
  boxes.y = glyphs[0].getBoundingClientRect().top + scrollY + glyphs[0].offsetHeight / 2;
}
measure();
document.fonts?.ready.then(() => { measure(); });

/* ---- field ---- */
let field = null;
try { field = new Field($('#field'), { calm }); root.classList.add('gl'); measure(); }
catch (e) { console.info('Running without the particle field:', e.message); $('#field').remove(); }
field?.canvas.addEventListener('webglcontextlost', () => { field = null; root.classList.remove('gl'); $('#field').remove(); measure(); });
addEventListener('resize', () => { field?.resize(); measure(); });
new ResizeObserver(measure).observe($('main'));

const muse = { from: 'katana', to: 'katana', t: 1, auto: true, clock: 0 };
const museButtons = $$('.muses button');
function setMuse(form) {
  if (form === muse.to) return;
  muse.from = muse.to; muse.to = form; muse.t = 0; muse.clock = 0;
  museButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === form)));
}
museButtons.forEach((b) => {
  const choose = () => { muse.auto = false; setMuse(b.dataset.form); };
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && choose());
  b.addEventListener('focus', () => b.matches(':focus-visible') && choose());
  b.addEventListener('click', choose);
});

const side = (s, form) => s.key === 'muses' ? { form, pose: MUSES[form], ink: s.world.ink } : { form: s.world.form, pose: s.world.pose, ink: s.world.ink };
const mouse = { x: innerWidth / 2, y: innerHeight };
const sound = new Sound();
let last = performance.now(), barInk = '', level = 0;

function loop(now) {
  const dt = Math.max(0.001, (now - last) / 1000); last = now;
  const y = scrollY, mid = y + vh / 2;
  let i = sections.findIndex((s) => mid < s.top + s.height); if (i < 0) i = sections.length - 1;
  const here = sections[i];

  /* at most one seam is on screen, because every section is at least a screen tall */
  let up = i, down = i, edge = 1e6, mix = 1;
  if (i > 0 && here.top - y > 0) { up = i - 1; edge = here.top - y; mix = 1 - edge / vh; }
  else if (i < sections.length - 1 && here.top + here.height - y < vh) { down = i + 1; edge = here.top + here.height - y; mix = 1 - edge / vh; }

  if (here.key === 'muses') {
    muse.t = Math.min(1, muse.t + dt * 1.1);
    if (muse.auto && !calm && (muse.clock += dt) > 3.6) { const k = museButtons.findIndex((b) => b.dataset.form === muse.to); setMuse(museButtons[(k + 1) % museButtons.length].dataset.form); }
  }
  const alone = up === down;
  level += (sound.level() - level) * Math.min(1, dt * 9);
  field?.frame(dt, side(sections[up], alone ? muse.from : muse.to), side(sections[down], muse.to), alone ? (here.key === 'muses' ? muse.t : 1) : mix, alone ? 1e6 : edge, level);

  const under = sections.find((s) => y + 30 < s.top + s.height) || here;
  if (under.inkCss !== barInk) root.style.setProperty('--bar', (barInk = under.inkCss));

  if (!calm) for (const s of sections) {
    if (!s.h2 || s.top > y + vh || s.top + s.height < y) continue;
    /* headings arrive condensed and open up as their section takes the screen */
    const p = Math.max(0, Math.min(1, 1 - (s.top - y) / vh)), wide = Math.round(50 + 24 * p * p * (3 - 2 * p));
    if (wide !== s.wide) { s.wide = wide; s.h2.style.fontStretch = wide + '%'; }
  }
  stretchName(dt, mouse.x, mouse.y + y);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* build the remaining forms while the browser is idle, so the first scroll never hitches */
const queue = [...sections.map((s) => s.world.form), ...Object.keys(MUSES)];
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 120));
document.fonts?.load('900 100px Anybody').finally(() => (function next() { const f = queue.shift(); if (f && field) { field.shape(f); idle(next); } })());

addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; field?.pointer(e.clientX, e.clientY); }, { passive: true });
addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && field?.release());
addEventListener('pointercancel', () => field?.release());
root.addEventListener('pointerleave', () => field?.release());
addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button, input, dialog, .lab')) field?.burst(e.clientX, e.clientY); });

/* ---- live network ---- */
mountNet($('.lab'));

/* ---- sound ---- */
const soundButton = $('#sound');
soundButton.hidden = !Sound.supported;
const toggleSound = () => { const on = sound.toggle(); soundButton.setAttribute('aria-pressed', String(on)); soundButton.textContent = on ? 'Sound on' : 'Sound off'; };
soundButton.addEventListener('click', toggleSound);

/* ---- say something ---- */
const words = $('#words'); let typing;
words.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => field?.write(words.value.trim() || 'say hi'), 90); });
$('#say').addEventListener('submit', (e) => {
  e.preventDefault();
  const w = words.value.trim();
  location.href = 'mailto:rohith.illuri@gmail.com?subject=' + encodeURIComponent(w || 'Hi Rohith');
});

/* ---- menu ---- */
const menu = $('#menu'), find = $('#find'), list = $('ul', menu), opener = $('#open-menu');
const jump = (id) => () => $('#' + id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
const open = (url) => () => window.open(url, '_blank', 'noopener');
const ACTIONS = [
  ['Start', jump('top')], ['Crave', jump('crave')], ['Cryptoapp', jump('cryptoapp')], ['Agent registry', jump('agent-registry')],
  ['Nnets, the live network', jump('nnets')], ['Tools', jump('craft')], ['Films and music', jump('muses')], ['Contact', jump('contact')],
  ['Toggle sound', toggleSound], ['Open GitHub', open('https://github.com/rohithIlluri')], ['Open LinkedIn', open('https://linkedin.com/in/rohithilluri')],
];
let at = 0;
const items = () => $$('button', list);
const mark = (n) => { const b = items(); if (!b.length) return; at = (n + b.length) % b.length; b.forEach((x, i) => x.classList.toggle('at', i === at)); b[at].scrollIntoView({ block: 'nearest' }); };
function fill() {
  const q = find.value.toLowerCase().trim();
  list.replaceChildren(...ACTIONS.filter(([l]) => l.toLowerCase().includes(q)).map(([label, run]) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { menu.close(); run(); }); li.append(b); return li;
  }));
  mark(0);
}
const showMenu = () => { find.value = ''; fill(); menu.showModal(); };
opener.hidden = false;
$('kbd', opener).textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
opener.addEventListener('click', showMenu);
find.addEventListener('input', fill);
menu.addEventListener('click', (e) => e.target === menu && menu.close());
menu.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); mark(at + 1); }
  if (e.key === 'ArrowUp') { e.preventDefault(); mark(at - 1); }
  if (e.key === 'Enter' && e.target === find) { e.preventDefault(); items()[at]?.click(); }
});
addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); menu.open ? menu.close() : showMenu(); } });
