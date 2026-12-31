// Browser check of She Devil's resolution easing (bb-pace.js): the page before and after, on a frame clock this script
// controls, with real keyboard and touch input. Localhost only.
// Run: npm run build:casino && BASELINE_JS=<she-devil.js from main> node deploy/test-she-devil-pace-visual.mjs [outdir]
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {localServer, openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = process.argv[2] || 'she-devil-pace-evidence'; mkdirSync(out, {recursive: true});
const js = {before: readFileSync(process.env.BASELINE_JS, 'utf8'), after: readFileSync('dist-casino/casino-floor/she-devil.js', 'utf8')};
const server = localServer(new MachineCore(openStore()), {assetsDir: 'dist-casino'}); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']});
function clock() {
  let seed = 731992; window.__draws = 0; Math.random = () => { window.__draws++; return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; };
  let now = 1000, queue = [], timers = [], id = 0; const real = setTimeout; performance.now = () => now; const D = Date, base = D.UTC(2026, 11, 25, 18); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(base + now); } static now() { return base + now; } }; window.__real = () => D.now();
  window.requestAnimationFrame = (fn) => { queue.push(fn); return ++id; };
  window.setTimeout = (fn, ms = 0, ...a) => { if (!window.__held || typeof fn !== 'function') return real(fn, ms, ...a); timers.push({id: -(++id), at: now + ms, fn: () => fn(...a)}); return -id; };
  const clear = clearTimeout; window.clearTimeout = (i) => { if (i < 0) timers = timers.filter((t) => t.id !== i); else clear(i); };
  window.__step = (ms) => { now += ms; const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); due.forEach((t) => t.fn()); const q = queue; queue = []; q.forEach((fn) => fn(now)); };
}
const VIEW = {desktop: {viewport: {width: 1280, height: 720}, deviceScaleFactor: 1}, phone: {viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true}};
/** device: ms for a frame given the share of full resolution, or the list of frame times another run used. */
async function play(version, view, query, device, {steps = 420, stored = null, fight = false, name = '', time = false} = {}) {
  const ctx = await browser.newContext({...VIEW[view], serviceWorkers: 'block', bypassCSP: true}), p = await ctx.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (/WebGLProgram|shader error|resolution stays/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await p.addInitScript(clock); if (stored) await p.addInitScript((v) => { try { localStorage.setItem('bb-quality', v); } catch { /* the blank page before ours */ } }, stored);
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if ((u.origin !== origin && /^http/.test(u.protocol)) || u.pathname.startsWith('/api/')) return r.abort();
    if (u.pathname.endsWith('/she-devil.js')) { const s = js[version].replace('window.SheDevil = {', 'window.SheDevil = { renderer, scene, camera, '); assert.notEqual(s, js[version]); return r.fulfill({contentType: 'text/javascript', body: s}); } return r.continue(); });
  await p.goto(`${origin}/casino-floor/she-devil.html?mission=${fight ? 0 : 1}&${query}`, {waitUntil: 'load', timeout: 60000}); await p.waitForFunction(() => window.SheDevil, null, {timeout: 60000, polling: 200}); await p.waitForTimeout(1500);
  await p.addStyleTag({content: '*, *::before, *::after { transition: none !important; animation: none !important; }'}); // these run on real time
  const press = (id) => (view === 'phone' ? p.locator(id).tap({timeout: 60000}) : p.locator(id).click({timeout: 60000}));
  await press('#sd-go'); await p.waitForFunction(() => SheDevil.run.phase === 'card', null, {timeout: 60000, polling: 200}); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__held = true; const s = SheDevil, draw = s.renderer.render.bind(s.renderer); s.renderer.render = (...a) => { if (!window.__skip) draw(...a); }; window.__full = s.renderer.getPixelRatio(); window.__log = []; window.__ms = []; });
  await p.evaluate(() => { for (let i = 0; i < 60; i++) { window.__skip = i < 59; __step(90); } }); const card = await p.evaluate(() => SheDevil.renderer.getPixelRatio() === window.__full); // a slow card screen is not slowness
  await press('#sd-card-go'); if (fight) { await p.evaluate(() => SheDevil.startFight(0)); await p.waitForLoadState('networkidle', {timeout: 60000}).catch(() => {}); await p.waitForTimeout(5000); } // the men's models draw random numbers whenever they finish loading
  const cdp = view === 'phone' && await ctx.newCDPSession(p), hold = async (on, key, id) => { if (!cdp) return on ? p.keyboard.down(key) : p.keyboard.up(key); if (!on) return cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); const b = await p.locator(id).boundingBox(); assert.ok(b, id); await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: b.x + b.width / 2, y: b.y + b.height / 2}]}); };
  const run = (n) => p.evaluate(({n, fixed, list}) => { const s = SheDevil; for (let i = 0; i < n; i++) { const f = window.__ms.length, share = s.renderer.getPixelRatio() / window.__full, ms = list ? list[f] : fixed[0] + fixed[1] * share * share; window.__ms.push(ms); window.__skip = i < n - 1; __step(ms); if (i === n - 1) window.__pixels = s.renderer.domElement.toDataURL(); const now = s.renderer.getPixelRatio(); if (now / window.__full !== share) window.__log.push([f, +(now / window.__full).toFixed(4)]); if (f % 5 === 0) (window.__state ||= []).push([s.run.phase, s.run.hex, s.run.gems, s.you.s, s.you.d, s.you.v, s.F.hp, s.F.bhp, window.__draws]); } }, {n, fixed: device[0]?.length ? null : device, list: Array.isArray(device[0]) ? device[0] : null});
  if (fight) for (let i = 0; i < 12; i++) { await press2(i); await run(Math.ceil(steps / 12)); } else { await hold(true, 'KeyW', '#sd-t-gas'); await run(steps); await hold(false, 'KeyW'); await run(4); await hold(true, 'KeyD', '#sd-t-right'); await run(4); await hold(false, 'KeyD'); await run(1); }
  async function press2(i) { const [k, id] = i % 2 ? ['KeyK', '#sd-f-hook'] : ['KeyD', '#sd-f-in']; await hold(true, k, id); await run(3); await hold(false, k); }
  const r = await p.evaluate(() => { const s = SheDevil, c = s.renderer.domElement, b = (e) => { const q = e.getBoundingClientRect(); return [q.x, q.y, q.width, q.height].map((n) => +n.toFixed(2)); }; return {pixels: window.__pixels, ms: window.__ms, changes: window.__log, state: window.__state, full: window.__full, ratio: s.renderer.getPixelRatio(), stopped: s.pace?.stopped ?? null, paced: !!s.pace, canvas: [c.width, c.height], shown: b(c), hud: Object.fromEntries([...document.querySelectorAll('[id^=sd-]')].filter((e) => e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.id, b(e)]))}; });
  await p.screenshot({path: `${out}/${name || 'x'}-${version}.png`, timeout: 60000});
  if (time) r.cost = await p.evaluate(async () => { const s = SheDevil, gl = s.renderer.getContext(), px = new Uint8Array(4), now = window.__real, t = {full: [], low: []}; window.__skip = false; for (let i = 0; i < 26; i++) { const k = i % 2 ? 'low' : 'full'; s.renderer.setPixelRatio(window.__full * (k === 'low' ? 0.75 : 1)); const a = now(); for (let j = 0; j < 2; j++) { s.renderer.render(s.scene, s.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } if (i > 1) t[k].push((now() - a) / 2); } const q = (l) => l.sort((x, y) => x - y)[l.length >> 2]; return {full: q(t.full), low: q(t.low)}; });
  await ctx.close(); return {...r, card, errors};
}
const SLOW = [8, 60], FAST = [16.7, 0], results = []; let failed = 0; const only = process.env.ONLY?.split(',');
for (const view of ['desktop', 'phone']) for (const [name, query, device, opt, want] of [
  ['slow-day', 'sky=day&wx=cloudy', SLOW, {time: true}, 'lowest'], ['slow-night-rain', 'sky=night&wx=rain', SLOW, {time: true}, 'lowest'], ['slow-night-snow', 'sky=night&wx=snow', SLOW, {}, 'lowest'], ['slow-fight', 'sky=night&wx=clear', SLOW, {fight: true, steps: 360}, 'lowest'],
  ['fast-day', 'sky=day&wx=cloudy', FAST, {}, 'same'], ['stuck-day', 'sky=day&wx=cloudy', [55, 0], {}, 'same'], ['slow-quality-high', 'sky=day&wx=cloudy&quality=high', SLOW, {steps: 200}, 'same'], ['slow-stored-high', 'sky=day&wx=cloudy', SLOW, {steps: 200, stored: 'high'}, 'same'],
]) {
  if (only && !only.includes(name)) continue; const label = `${view}-${name}`;
  const a = await play('after', view, query, device, {...opt, name: label}), b = await play('before', view, query, [a.ms], {...opt, time: false, name: label}), bad = []; const ok = (v, m) => { if (!v) bad.push(m); };
  ok(JSON.stringify(a.state) === JSON.stringify(b.state), 'game state at ' + a.state.findIndex((v, i) => JSON.stringify(v) !== JSON.stringify(b.state[i])) + JSON.stringify([0, 1].map((k) => [a, b][k].state[a.state.findIndex((v, i) => JSON.stringify(v) !== JSON.stringify(b.state[i]))]))); for (const id of new Set([...Object.keys(a.hud), ...Object.keys(b.hud)])) ok(JSON.stringify(a.hud[id]) === JSON.stringify(b.hud[id]), `HUD ${id} ${a.hud[id]} / ${b.hud[id]}`); ok(JSON.stringify(a.shown) === JSON.stringify(b.shown), 'canvas size on the page'); ok(a.card, 'changed on the card'); ok(!a.errors.length, a.errors.join()); ok(b.ratio === b.full, 'before moved');
  if (!opt.fight) ok(a.state.at(-1)[3] > a.state[0][3] + 5, 'did not drive'); else ok(a.state.some((v, i) => i && v[7] < a.state[i - 1][7]), 'no punch landed');
  if (want === 'lowest') ok(Math.abs(a.ratio / a.full - 0.75) < 1e-3, 'ratio ' + a.ratio / a.full); else { ok(a.ratio === a.full, 'ratio ' + a.ratio); ok(a.pixels.length > 1e5 && a.pixels === b.pixels, 'game picture differs'); }
  const {ms, state, hud, pixels, ...rest} = a; results.push({case: label, frames: ms.length, states: state.length, hudBoxes: Object.keys(hud).length, ...rest, canvasBefore: b.canvas, bad}); failed += bad.length; console.log(label, bad.length ? 'FAIL ' + bad : 'ok', JSON.stringify(a.changes), a.canvas.join('x'), 'stopped', a.stopped, JSON.stringify(a.cost || ''));
}
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
