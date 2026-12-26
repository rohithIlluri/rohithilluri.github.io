/** The working project demos: Crave, Cryptoapp, agent-registry, and the music player. */
import { DISHES, REGISTRY } from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
const press = (nodes, on) => nodes.forEach((n) => n.setAttribute('aria-pressed', String(n === on)));

/** Button or Enter sends. Not a <form>: embedded viewers may block form submission outright. */
export function onSend(input, button, send) {
  button.addEventListener('click', () => send(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(input.value); } });
}

/* ---- Crave ---- */
export function mountCrave(root) {
  const grid = $('.dishes', root), find = $('input', root), sheet = $('#dish'), note = $('.count', root), saved = new Set();
  let category = 'all';
  const names = ['all', ...new Set(DISHES.map((d) => d.category))];
  const tabs = names.map((c) => { const b = el('button', { type: 'button', textContent: c[0].toUpperCase() + c.slice(1) }); b.onclick = () => { category = c; press(tabs, b); draw(); }; return b; });
  $('.tabs', root).append(...tabs); press(tabs, tabs[0]);

  function open(d) {
    const save = el('button', { type: 'button', className: 'go' });
    const label = () => { save.textContent = saved.has(d) ? 'Saved' : 'Save this plate'; save.setAttribute('aria-pressed', String(saved.has(d))); };
    save.onclick = () => { saved.has(d) ? saved.delete(d) : saved.add(d); label(); draw(); }; label();
    const close = el('button', { type: 'button', textContent: 'Close' }); close.onclick = () => sheet.close();
    sheet.replaceChildren(
      el('img', { src: `img/${d.img}.webp`, alt: '', width: 640, height: 480 }),
      el('h3', { textContent: d.title }), el('p', { textContent: `$${d.price} from ${d.cook}, ${d.place}` }),
      el('p', { textContent: d.about }), el('p', { textContent: `${d.pickup} ${d.left} left.` }), el('div', { className: 'row' }, save, close));
    sheet.setAttribute('aria-label', d.title); sheet.showModal();
  }
  sheet.addEventListener('click', (e) => e.target === sheet && sheet.close());

  function draw() {
    const q = find.value.trim().toLowerCase();
    const hits = DISHES.filter((d) => (category === 'all' || d.category === category) && `${d.title} ${d.cook} ${d.place} ${d.about}`.toLowerCase().includes(q));
    grid.replaceChildren(...hits.map((d) => {
      const b = el('button', { type: 'button', className: 'dish' },
        el('img', { src: `img/${d.img}.webp`, alt: '', loading: 'lazy', width: 640, height: 480 }),
        el('strong', { textContent: d.title }), el('span', { textContent: `$${d.price}, ${d.place}` }), saved.has(d) ? el('em', { textContent: 'Saved' }) : null);
      b.onclick = () => open(d); return b;
    }));
    note.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'plate' : 'plates'} nearby` : 'Nothing cooking under that name. Try “curry” or “bread”.';
  }
  find.addEventListener('input', draw); draw();
}

/* ---- Cryptoapp ---- */
const money = (v) => v >= 1e9 ? `$${(v / 1e9).toLocaleString('en', { maximumFractionDigits: 1 })}B` : '$' + v.toLocaleString('en', { maximumFractionDigits: v >= 100 ? 0 : v >= 1 ? 2 : 6 });
const pct = (v) => (v == null ? 'n/a' : `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}%`);
const API = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=12&sparkline=true&price_change_percentage=24h';

/** Collapse hourly closes into n open-close-high-low candles. */
export function toCandles(series, n = 24) {
  const step = series.length / n;
  return Array.from({ length: n }, (_, i) => {
    const s = series.slice(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step) + 1));
    return [s[0], s[s.length - 1], Math.max(...s), Math.min(...s)];
  });
}

export function mountMarket(root, onCandles) {
  const list = $('.coins', root), svg = $('svg', root), head = $('.quote', root), status = $('.status', root), retry = $('.retry', root), fallback = $('.fallback', root), live = $('.live', root);
  let coins = [], picked = null, days = 7, stamp = 0, visible = false, busy = false;
  const NS = 'http://www.w3.org/2000/svg', path = (d, c) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', c); return p; };
  const series = () => { const s = picked.sparkline_in_7d.price; return days === 7 ? s : s.slice(-25); };
  const line = (s, w, h, pad = 0) => { const lo = Math.min(...s), hi = Math.max(...s), k = hi - lo || 1; return s.map((v, i) => `${i ? 'L' : 'M'}${((i / (s.length - 1)) * w).toFixed(1)} ${(h - pad - ((v - lo) / k) * (h - pad * 2)).toFixed(1)}`).join(''); };

  function chart(at = null) {
    const s = series(), w = svg.clientWidth || 600, h = svg.clientHeight || 260, d = line(s, w, h, 16);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const kids = [path(`${d}L${w} ${h}L0 ${h}Z`, 'area'), path(d, 'line')];
    const change = (s[s.length - 1] / s[0] - 1) * 100;
    let price = picked.current_price, when = days === 7 ? `${pct(change)} over 7 days` : `${pct(change)} over 24 hours`;
    if (at !== null) {
      const i = Math.round(at * (s.length - 1)), x = (i / (s.length - 1)) * w;
      kids.push(path(`M${x} 0V${h}`, 'mark')); price = s[i];
      const ago = s.length - 1 - i; when = ago === 0 ? 'latest hour' : ago < 48 ? `${ago} ${ago === 1 ? 'hour' : 'hours'} ago` : `${Math.round(ago / 24)} days ago`;
    }
    svg.replaceChildren(...kids);
    head.replaceChildren(el('strong', { textContent: picked.name }), el('span', { className: 'price', textContent: money(price) }), el('span', { textContent: when }));
  }
  function choose(c, row) { picked = c; press($$('button', list), row); chart(); onCandles?.(toCandles(c.sparkline_in_7d.price)); }
  function draw() {
    const keep = picked?.id;
    list.replaceChildren(...coins.map((c) => {
      const mini = document.createElementNS(NS, 'svg'); mini.setAttribute('viewBox', '0 0 90 28'); mini.setAttribute('aria-hidden', 'true');
      mini.append(path(line(c.sparkline_in_7d.price.filter((_, i) => i % 5 === 0), 90, 28, 2), 'line'));
      const up = (c.price_change_percentage_24h ?? 0) >= 0;
      const b = el('button', { type: 'button', className: up ? 'up' : 'down' }, el('strong', { textContent: c.symbol.toUpperCase() }), mini, el('span', { textContent: money(c.current_price) }), el('span', { className: 'move', textContent: pct(c.price_change_percentage_24h) }));
      b.onclick = () => choose(c, b); return b;
    }));
    const i = Math.max(0, coins.findIndex((c) => c.id === keep)); choose(coins[i], $$('button', list)[i]);
  }
  async function load() {
    if (busy) return; busy = true; retry.hidden = true; if (!coins.length) status.textContent = 'Fetching prices…';
    try {
      const res = await fetch(API, { signal: AbortSignal.timeout?.(12000) });
      if (!res.ok) throw new Error(res.status === 429 ? 'busy' : 'down');
      const rows = (await res.json()).filter((c) => c.sparkline_in_7d?.price?.length > 30 && c.current_price != null);
      if (!rows.length) throw new Error('down');
      coins = rows; stamp = Date.now(); live.hidden = false; fallback.hidden = true; draw();
      status.textContent = `Live from CoinGecko, updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`;
    } catch (e) {
      stamp = Date.now(); retry.hidden = false;
      if (coins.length) status.textContent = 'Could not refresh. These are the last prices received.';
      else { live.hidden = true; fallback.hidden = false; status.textContent = e.message === 'busy' ? 'CoinGecko is limiting requests right now. Here is a screenshot of the app instead.' : 'Live prices are not reachable from here. Here is a screenshot of the app instead.'; }
    }
    busy = false;
  }
  retry.onclick = load;
  const spans = $$('[data-days]', root);
  spans.forEach((b) => { b.onclick = () => { days = Number(b.dataset.days); press(spans, b); if (picked) chart(); }; });
  svg.addEventListener('pointermove', (e) => { if (!picked) return; const r = svg.getBoundingClientRect(); chart(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); });
  svg.addEventListener('pointerleave', () => picked && chart());
  new ResizeObserver(() => picked && chart()).observe(svg.parentElement);
  setTimeout(load, 300); /* early, so the list never grows above someone already reading further down */
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !busy && Date.now() - stamp > 60000) load(); }, { rootMargin: '100% 0px' }).observe(root);
  setInterval(() => { if (visible && !document.hidden && coins.length && Date.now() - stamp > 60000) load(); }, 5000);
}

/* ---- agent-registry ---- */
const short = (n) => n.split('/')[1];
const flag = (args, name) => { const i = args.indexOf('--' + name); if (i < 0) return null; const [, v] = args.splice(i, 2); return v ?? ''; };
/** Same matching rules as `agr search`: free text plus type, agent and category filters. */
export function search(words) {
  const args = [...words], type = flag(args, 'type'), agent = flag(args, 'agent'), cat = flag(args, 'category'), q = args.join(' ').toLowerCase();
  return REGISTRY.filter((e) => (!type || e.type === type) && (!agent || e.agentCompat.includes(agent)) && (!cat || e.category === cat) &&
    (!q || [e.name, e.displayName, e.description, ...e.keywords].some((s) => s.toLowerCase().includes(q))));
}

export function mountTerminal(root) {
  const out = $('.screen', root), input = $('input', root), hint = input.placeholder, installed = new Map(), history = []; let h = 0, pending = null;
  const say = (text, cls = '') => out.append(el('div', { textContent: text, className: cls }));
  const lookup = (n = '') => REGISTRY.find((e) => e.name === n || short(e.name) === n);
  const commands = {
    help() { say('agr search [words] [--type skill] [--agent codex] [--category databases]'); say('agr info <name>'); say('agr install <name>'); say('agr list'); say('clear'); },
    search(a) {
      const hits = search(a); if (!hits.length) return say('No artifacts found.');
      hits.forEach((e) => { const b = el('button', { type: 'button' }, el('b', { textContent: short(e.name) }), ` ${e.type}, `, el('i', { textContent: e.trust, className: e.trust }), el('span', { textContent: e.description })); b.onclick = () => run('agr info ' + short(e.name)); out.append(b); });
      say(`${hits.length} artifact(s) found.`);
    },
    info([n]) {
      const e = lookup(n); if (!e) return say(`No artifact called "${n ?? ''}". Try: agr search`);
      say(e.name, 'bold'); say(e.description);
      say(`Version ${e.version}, ${e.license || 'no license listed'}, trust: ${e.trust}`); say(`Works with ${e.agentCompat.join(' and ')}`); say(`Permissions: ${e.permissions.join(', ') || 'none'}`);
      const b = el('button', { type: 'button', textContent: `agr install ${short(e.name)}` }); b.onclick = () => run(b.textContent); out.append(b);
    },
    install(a) {
      const e = lookup(a.find((x) => !x.startsWith('--'))); if (!e) return say('Name something to install. Try: agr install code-review');
      say('── Install Disclosure ──', 'bold'); say(`Artifact : ${e.name} (${e.type})`); say(`Version  : ${e.version}`); say(`Trust    : ${e.trust}`); say(`Perms    : ${e.permissions.join(', ') || 'none'}`);
      if (e.mcp) say('⚠ Contains an MCP server (runs as an external process)', 'warn');
      if (e.scripts) say('⚠ Contains executable scripts', 'warn');
      if (e.trust === 'community') say('⚠ Community artifact, not human-reviewed by maintainers', 'warn');
      say(`Install "${e.name}"? [y/N]`); pending = e; input.placeholder = 'y or n';
      out.append(el('div', { className: 'answer' }, ...[['Yes', 'y'], ['No', 'n']].map(([t, v]) => { const b = el('button', { type: 'button', textContent: t }); b.onclick = () => pending === e && run(v); return b; })));
    },
    list() { installed.size ? installed.forEach((e) => say(`${e.name}  ${e.version}`)) : say('No artifacts installed.'); },
  };
  function run(line) {
    line = line.trim() || (pending ? 'n' : hint); /* an empty box runs the suggestion it shows; an unanswered prompt means no, as in the CLI */
    history.push(line); h = history.length; say('$ ' + line, 'typed'); const typed = out.lastChild;
    if (pending) {
      const e = pending; pending = null; input.placeholder = hint; $$('.answer', out).forEach((a) => a.remove());
      if (/^y(es)?$/i.test(line)) { installed.set(e.name, e); say(`✓ ${short(e.name)} added to this demo. Nothing was installed on your device.`, 'good'); }
      else if (/^no?$/i.test(line)) say('Cancelled.'); else { say('Cancelled.'); exec(line); }
    } else exec(line);
    /* show the answer from its first line */
    if (typed.isConnected) out.scrollTop += typed.getBoundingClientRect().top - out.getBoundingClientRect().top;
  }
  function exec(line) {
    const words = line.split(/\s+/); if (words[0] === 'agr') words.shift();
    if (words[0] === 'clear') return out.replaceChildren();
    const name = words.shift() || 'help';
    Object.hasOwn(commands, name) ? commands[name](words) : say(`Unknown command "${name}". Type help.`);
  }
  onSend(input, $('.prompt button', root), (line) => { input.value = ''; run(line); });
  input.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' && h > 0) { input.value = history[--h]; e.preventDefault(); } if (e.key === 'ArrowDown') { h = Math.min(history.length, h + 1); input.value = history[h] ?? ''; } });
  $$('[data-run]', root).forEach((b) => { b.onclick = () => run(b.dataset.run); });
  run('agr search --type skill'); out.scrollTop = 0;
}

/* ---- Music ---- */
export function mountMusic(root) {
  const stage = $('.player', root), tabs = $$('[data-src]', root); let current = null;
  function play(b) {
    if (current === b) return; current = b; press(tabs, b);
    const f = el('iframe', { src: b.dataset.src, title: `${b.textContent.trim()} player`, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', referrerPolicy: 'strict-origin-when-cross-origin' });
    stage.replaceChildren(f); const a = $('.outside', root); a.href = b.dataset.link; a.textContent = `Open in ${b.dataset.src.includes('spotify') ? 'Spotify' : 'YouTube'}`;
  }
  tabs.forEach((b) => { b.onclick = () => play(b); });
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(tabs[0]); } }, { rootMargin: '60% 0px' }); io.observe(root);
}
