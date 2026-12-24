// Paired checks for the skinned humans (kc3d/humans.js): real games, real keyboard/touch, before/after stills.
// Localhost only, API calls blocked, software renderer (its frame counts say nothing about a real GPU).
// BASELINE_DIST=<dist-casino built from the old commit> EVIDENCE_DIR=<dir> node deploy/test-humans-visual.mjs
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = resolve(process.env.EVIDENCE_DIR || 'humans-evidence'); await mkdir(out, { recursive: true });
const open = async (dir) => { const s = localServer(new MachineCore(openStore()), { assetsDir: resolve(dir) }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return { s, origin: 'http://127.0.0.1:' + s.address().port }; };
const builds = { ...(process.env.BASELINE_DIST ? { before: await open(process.env.BASELINE_DIST) } : {}), after: await open('dist-casino') };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const only = (process.env.ONLY || '').split(',').filter(Boolean), results = [];

const start = async (p, tap) => { await p.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, { timeout: 90000 }); await tap('#btn-start'); await p.waitForFunction(() => TruthAve.state.phase !== 'intro', null, { timeout: 90000 }); await p.waitForTimeout(2500); };
// The start screen's own line-up, with the menu hidden: the nearest view of all four runners in the game itself.
const lineup = async (p, shot) => { await p.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, { timeout: 90000 }); await p.waitForTimeout(5000); const ui = (v) => p.evaluate((x) => document.querySelectorAll('body *').forEach((e) => { if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.visibility = x; }), v); await ui('hidden'); await p.waitForTimeout(1200); await shot('lineup'); await ui(''); };
const GAMES = {
  truthave: { url: '/casino-floor/truth-ave.html?osm=0', async go(p, tap, shot) { await lineup(p, shot); await start(p, tap); }, key: 'KeyW', pos: () => [TruthAve.camera.position.x, TruthAve.camera.position.z], },
  shedevil: { url: '/casino-floor/she-devil.html?mission=0&sky=day&wx=cloudy', async go(p, tap) { await p.waitForFunction(() => window.SheDevil, null, { timeout: 60000 }); await tap('#sd-go'); await p.waitForFunction(() => SheDevil.run.phase === 'card', null, { timeout: 60000 }); await tap('#sd-card-go'); await p.waitForFunction(() => SheDevil.run.phase === 'play'); }, key: 'KeyW', hold: 6000, touch: '#sd-t-gas', pos: () => [SheDevil.you.s, SheDevil.you.d] },
  estates: { url: '/casino-floor/estates.html?at=kc', async go(p) { await p.waitForFunction(() => window.Estates, null, { timeout: 90000 }); await p.waitForTimeout(1500); await p.locator('button', { hasText: 'Claim the deed' }).first().click(); await p.waitForTimeout(3000); }, key: 'KeyW', pos: () => [Estates.me.x, Estates.me.z] },
  paseo: { url: '/casino-floor/paseo.html', async go(p) { await p.waitForFunction(() => window.Paseo, null, { timeout: 60000 }); await p.evaluate(() => { document.querySelectorAll('.modal,[id$=intro]').forEach((e) => { e.hidden = true; }); Paseo.start(); }); await p.waitForTimeout(800); await p.evaluate(() => Paseo.startFight()); await p.waitForTimeout(2500); }, key: null, pos: () => [0, 0] },
};
for (const [game, g] of Object.entries(GAMES)) for (const [prof, w, h, mobile, extra] of [['desktop', 1280, 720, false, ''], ['phone', 390, 844, true, '']]) for (const [version, { origin }] of Object.entries(builds)) {
  if (only.length && !only.includes(game) && !only.includes(game + '-' + prof)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { let seed = 731992; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); });
  const p = await ctx.newPage(), errors = [], shader = [], missing = [], human = []; p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (/WebGLProgram|shader error|VALIDATE_STATUS|Skinned humans/i.test(m.text())) shader.push(m.text().slice(0, 300)); });
  p.on('response', (r) => { const u = new URL(r.url()); if (/\/kc3d\/human/.test(u.pathname)) human.push(u.pathname.split('/').pop()); if (r.status() >= 400 && /\.(js|css|html|webp|glb|gz)$/.test(u.pathname)) missing.push(u.pathname); });
  await p.route('**/api/**', (r) => r.abort());
  const tag = `${game}-${prof}-${version}`, tap = (s) => (mobile ? p.tap(s) : p.click(s));
  try {
    await p.goto(origin + g.url + extra, { waitUntil: 'domcontentloaded' }); await g.go(p, tap, (n) => p.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 88, timeout: 90000 }));
    let moved = null;
    if (g.key) {
      const a = await p.evaluate(g.pos);
      if (mobile && g.touch) { const b = await p.locator(g.touch).boundingBox(), cdp = await ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] }); await p.waitForTimeout(g.hold || 2500); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      else if (mobile) { const cdp = await ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: h - 160 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: h - 230 }] }); await p.waitForTimeout(g.hold || 2500); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      else { await p.keyboard.down(g.key); await p.waitForTimeout(g.hold || 2500); await p.keyboard.up(g.key); }
      const b = await p.evaluate(g.pos); moved = +Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(2);
    }
    await p.waitForTimeout(g.settle || 2500); await p.screenshot({ path: `${out}/${tag}.jpg`, type: 'jpeg', quality: 86, timeout: 90000 });
    results.push({ tag, moved, errors, shader, missing, human: [...new Set(human)].sort() });
  } catch (e) { results.push({ tag, failed: String(e.message).slice(0, 300), errors, shader }); }
  console.log(JSON.stringify(results.at(-1))); await ctx.close();
}
await writeFile(out + '/results.json', JSON.stringify(results, null, 1)); await browser.close(); for (const b of Object.values(builds)) b.s.close();
const after = results.filter((r) => r.tag.endsWith('after')); for (const r of after) { assert.ok(!r.failed, r.tag + ' ' + r.failed); assert.deepEqual([r.errors, r.shader, r.missing], [[], [], []], r.tag); assert.equal(r.human.length > 0, !r.tag.includes('phone') || r.tag.startsWith('shedevil'), r.tag + ': bodies load on desktop, and on phones only in She Devil'); if (r.moved !== null) assert.ok(r.moved > 0.2, r.tag + ' input'); }
console.log('OK', after.length); process.exit(0);
