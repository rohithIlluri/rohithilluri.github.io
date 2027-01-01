import { Field } from './field.js';
import { Sound } from './sound.js';
import { mountNet } from './net.js';
import { mountCrave, mountMarket, mountTerminal, mountMusic, onSend } from './demos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

/* ---- worlds: ink ramp (tone 0, .5, 1), how additive the ink is, and the form's pose ---- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const ink = (add, alpha, ...hex) => ({ add, alpha, ramp: hex.flatMap(rgb) });
const pose = (wide, tall, rx, ry, more) => ({ wide, tall, rx, ry, ...more });
const WORLDS = {
  hero: { form: 'hole', traced: true, glow: 0.75, ink: ink(1, 0.2, '#8f1d06', '#ff8a2a', '#ffe9c4'), pose: pose([0.06, 0.31, 0.88], [0, 0.32, 0.56], 0.15, 0, { rz: -0.2, sway: 0 }) },
  crave: { glow: 0.12, form: 'bowl', ink: ink(0, 0.8, '#3a0600', '#fff3dc', '#ffc53a'), pose: pose([0.42, -0.2, 1.0], [0, 0.27, 0.6], 0.42, 0.2, { floor: -0.95 }) },
  crypto: { glow: 0.7, form: 'candles', ink: ink(0.6, 0.5, '#ff4f42', '#1c7a60', '#4dffa6'), pose: pose([0.42, 0, 0.98], [0, 0.42, 0.5], 0.2, -0.5) },
  registry: { glow: 0.3, form: 'cube', ink: ink(0, 0.75, '#0a1266', '#ffffff', '#ffe14d'), pose: pose([0.46, 0, 0.8], [0, 0.44, 0.42], 0.5, 0.6, { spin: 0.22, floor: -1.75 }) },
  nnets: { glow: 0, form: 'net', ink: ink(0, 0.7, '#aab4c1', '#0c0e12', '#ff1f57'), pose: pose([0.43, 0, 0.88], [0, 0.54, 0.44], 0.12, -0.35, { sway: 0.5 }) },
  more: { glow: 0, form: 'blocks', ink: ink(0, 0.75, '#2b0d00', '#fff1df', '#7a1500'), pose: pose([0.52, -0.08, 0.82], [0, 0.36, 0.52], 0.5, 0.6, { spin: 0.12, floor: -1.05 }) },
  craft: { glow: 0, form: 'barbell', ink: ink(0, 0.75, '#2a0614', '#8a1238', '#ee2f12'), pose: pose([0.42, 0.02, 0.88], [0, 0.45, 0.48], 0.1, -0.42, { floor: -1.15 }) },
  muses: { glow: 0, form: 'katana', ink: ink(0, 0.72, '#0a0a0a', '#b3001b', '#ffffff'), pose: null },
  contact: { glow: 0.55, form: 'text', ink: ink(0.6, 0.5, '#ff7a1f', '#ffd9a0', '#ffffff'), pose: pose([0, 0.36, 1.0], [0, 0.32, 0.45], 0, 0, { sway: 0.12 }) },
};
const MUSES = {
  katana: pose([0.42, 0.05, 0.95], [0, 0.5, 0.48], 0.25, 0.2, { rz: 0.75 }),
  briefcase: pose([0.5, -0.05, 0.78], [0, 0.45, 0.46], 0.3, -0.45, { floor: -1.15 }),
  hole: pose([0.52, 0.05, 0.56], [0, 0.5, 0.4], 0.15, 0, { rz: -0.2, sway: 0 }),
  ripple: pose([0.52, 0, 0.72], [0, 0.5, 0.42], 0.75, 0),
  bat: pose([0.5, 0.02, 0.8], [0, 0.5, 0.44], 0.1, 0.1, { sway: 0.45 }),
  mic: pose([0.5, 0, 0.95], [0, 0.5, 0.46], 0.1, 0.3, { rz: -0.5 }),
  bolt: pose([0.5, 0, 1.05], [0, 0.5, 0.5], 0, 0.3, { sway: 0.5, rz: -0.08 }),
  crossing: pose([0.48, 0.02, 0.76], [0, 0.48, 0.46], 0.28, -0.35, { floor: -1.05 }),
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
const sections = $$('.world').map((el) => ({ el, h2: $('h2:not(.sr)', el), stage: $('.stage', el), panel: $('.panel', el), world: WORLDS[el.dataset.world], key: el.dataset.world }));
let vh = innerHeight, field = null;
function measure() {
  vh = field?.canvas.clientHeight || innerHeight; /* the canvas keeps its height when a phone's toolbar slides away */
  for (const s of sections) { s.top = s.el.offsetTop; s.height = s.el.offsetHeight; s.hold = (s.stage || s.el).offsetHeight - s.panel.offsetHeight; const c = getComputedStyle(s.el); s.inkCss = c.getPropertyValue('--ink'); s.groundCss = c.getPropertyValue('--ground'); }
  /* the words decide what room is left, and the form is fitted into that room */
  const w = innerWidth, tall = w <= vh * 1.05, short = !tall && innerHeight < 560;
  for (const s of sections) {
    const words = $(':scope > :not(.sr)', s.panel).offsetTop, bar = 62;
    s.box = tall ? [w * 0.03, bar, w * 0.97, Math.max(bar + 110, words - 8)]
      : short && s.key === 'contact' ? [w * 0.46, bar - 8, w * 0.97, $('.line', s.panel).getBoundingClientRect().top - s.panel.getBoundingClientRect().top - 8]
      : s.key !== 'hero' && s.key !== 'contact' ? [Math.min(w * 0.6, Math.max(w * (short ? 0.53 : 0.45), s.h2 ? s.h2.offsetLeft + s.h2.offsetWidth + 20 : 0)), bar, w * 0.97, innerHeight - 20] : null;
  }
  boxes = glyphs.map((g) => { const r = g.getBoundingClientRect(); return r.left + r.width / 2; });
  boxes.y = glyphs[0].getBoundingClientRect().top + scrollY + glyphs[0].offsetHeight / 2;
}
measure();
document.fonts?.ready.then(() => { measure(); });

/* ---- field ---- */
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

const side = (s, form = s.world.form) => ({ form, pose: s.key === 'muses' ? MUSES[form] : s.world.pose, ink: s.world.ink, glow: s.world.glow, traced: s.world.traced, box: s.box });
const look = (s, form) => (s.key === 'muses' ? side(s, form) : side(s));
/* screens the form has ridden up with its panel; exact, so form and page move as one */
const ride = (s, y) => Math.max(0, y - s.top - s.hold) / vh;
const mouse = { x: innerWidth / 2, y: innerHeight };
const sound = new Sound();
let last = performance.now(), barGround = '', barInk = '', level = 0, flow = { pair: '', mix: 1 };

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
  /* the seam tracks the page exactly; the morph glides after it */
  const pair = alone ? here.key : up + '/' + down, goal = alone ? (here.key === 'muses' ? muse.t : 1) : Math.min(1, mix * 1.2);
  /* each form travels with its own section: one dissolves on its way out as the next assembles on its way in */
  const shift = alone ? [ride(here, y)] : [ride(sections[up], y), -edge / vh];
  if (pair !== flow.pair) flow = { pair, mix: goal };
  flow.mix += (goal - flow.mix) * (alone || calm ? 1 : 1 - Math.exp(-dt * 11));
  field?.frame(dt, look(sections[up], alone ? muse.from : muse.to), look(sections[down], muse.to), flow.mix, alone ? 1e5 : edge, level, ...shift);

  const under = sections.find((s) => y + 30 < s.top + s.height) || here;
  if (under.inkCss !== barInk) root.style.setProperty('--bar', (barInk = under.inkCss));
  /* over a demo the bar gets the section's colour behind it, so text never runs through text */
  const solid = ride(under, y) > 0.2 ? under.groundCss : 'transparent';
  if (solid !== barGround) root.style.setProperty('--bar-ground', (barGround = solid));

  if (!calm) for (const s of sections) {
    if (!s.h2 || s.top > y + vh || s.top + s.height < y) continue;
    /* headings arrive condensed and open up; a transform, so lines never re-wrap mid-scroll */
    const p = Math.max(0, Math.min(1, 1 - (s.top - y) / vh)), goal = 0.7 + 0.3 * p * p * (3 - 2 * p), was = s.wide ?? 0.7, wide = was + (goal - was) * (1 - Math.exp(-dt * 9));
    if (Math.abs(wide - was) > 0.0004) { s.wide = wide; s.h2.style.transform = `scaleX(${wide.toFixed(4)})`; }
  }
  stretchName(dt, mouse.x, mouse.y + y);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* the worker builds the remaining forms, so the first scroll never hitches */
for (const f of [...sections.map((s) => s.world.form), ...Object.keys(MUSES)]) field?.prepare(f);
document.fonts?.load('900 100px Anybody').finally(() => setTimeout(() => field?.write(words.value.trim() || 'say hi'), 400));

/* move to push, press to shock, drag to turn */
let grab = null;
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (grab && e.pointerId === grab.id) { field?.turn(e.clientX - grab.x, e.clientY - grab.y); grab.x = e.clientX; grab.y = e.clientY; }
  field?.pointer(e.clientX, e.clientY);
}, { passive: true });
const letGo = (e) => { grab = null; field?.drop(); root.classList.remove('grabbing'); if (e.pointerType !== 'mouse') field?.release(); };
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
root.addEventListener('pointerleave', () => field?.release());
addEventListener('pointerdown', (e) => {
  if (!field || e.button || e.target.closest('a, button, input, dialog, .lab, .show')) return;
  field.burst(e.clientX, e.clientY);
  if (e.target.matches('.world')) { grab = { id: e.pointerId, x: e.clientX, y: e.clientY }; root.classList.add('grabbing'); }
});
$('main').addEventListener('mousedown', (e) => e.target.matches('.world') && e.preventDefault());

/* ---- live network ---- */
mountNet($('.lab'));

/* ---- the other projects ---- */
mountCrave($('#crave-demo'));
mountMarket($('#cryptoapp-demo'), (c) => field?.recast('candles', c));
mountTerminal($('#registry-demo'));
mountMusic($('#listen'));

/* ---- sound ---- */
const soundButton = $('#sound');
soundButton.hidden = !Sound.supported;
const toggleSound = () => { const on = sound.toggle(); soundButton.setAttribute('aria-pressed', String(on)); soundButton.textContent = on ? 'Sound on' : 'Sound off'; };
soundButton.addEventListener('click', toggleSound);

/* ---- say something ---- */
const words = $('#words'); let typing;
words.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => field?.write(words.value.trim() || 'say hi'), 90); });
onSend(words, $('#say button'), () => {
  const w = words.value.trim();
  location.href = 'mailto:rohith.illuri@gmail.com?subject=' + encodeURIComponent(w || 'Hi Rohith');
});

/* ---- menu ---- */
const menu = $('#menu'), find = $('#find'), list = $('ul', menu), opener = $('#open-menu');
const jump = (id) => () => $('#' + id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
const open = (url) => () => window.open(url, '_blank', 'noopener');
const ACTIONS = [
  ['Start', jump('top')], ['Crave', jump('crave')], ['Crave, browse the food', jump('crave-demo')], ['Cryptoapp', jump('cryptoapp')], ['Cryptoapp, live prices', jump('cryptoapp-demo')],
  ['Agent registry', jump('agent-registry')], ['Agent registry, terminal', jump('registry-demo')], ['Nnets, the live network', jump('nnets')], ['More projects', jump('more-list')],
  ['Tools', jump('craft')], ['Lifting numbers', jump('numbers')], ['Films and bands', jump('muses')], ['Play my music', jump('listen')], ['Contact', jump('contact')],
  ['Toggle sound', toggleSound], ['Open GitHub', open('https://github.com/rohithIlluri')], ['Open LinkedIn', open('https://linkedin.com/in/sree-naga-illuri')],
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
