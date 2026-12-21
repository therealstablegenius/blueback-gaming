/**
 * London Cue 1, checked in a real browser against the local build: the rising moon, the MOON meter, the Stage 5
 * turn, wolves locked out of cars, and the howl on H and on the phone button. Kansas City is loaded too, to show it
 * gets none of it. Offline: no live accounts, multiplayer, wagering or API requests.
 *
 *   npm run build:casino && node deploy/test-london-moon.mjs
 *   env: PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, EVIDENCE_DIR (screenshots), BEFORE_ASSET_DIR (a prior dist-casino, for "before" shots)
 */
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = resolve(process.env.EVIDENCE_DIR || 'london-moon-evidence'); await mkdir(out, { recursive: true });
const serve = async (dir) => { const s = localServer(new MachineCore(openStore()), { assetsDir: resolve(dir) }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
const after = await serve('dist-casino'), before = process.env.BEFORE_ASSET_DIR ? await serve(process.env.BEFORE_ASSET_DIR) : null;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const VIEWS = [['phone-portrait', 390, 844, true], ['phone-landscape', 844, 390, true], ['desktop', 1280, 720, false]];
const report = [];

async function open(server, city, [name, width, height, mobile], reduced = 'no-preference') {
  const origin = 'http://127.0.0.1:' + server.address().port;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [], shader = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (/WebGL|shader|VALIDATE_STATUS|GL_INVALID/i.test(t)) shader.push(t.slice(0, 300)); else if (!/Failed to load resource|net::ERR|WebSocket connection/i.test(t)) /* offline: no multiplayer server here */ errors.push(t.slice(0, 300)); } });
  await ctx.addInitScript(() => { let seed = 824911; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; window.__bbTime = '2026-12-21T22:00:00Z'; });
  await page.route('**/*', (r) => { const u = new URL(r.request().url()); return u.origin !== origin || u.pathname.startsWith('/api/') ? r.abort() : r.continue(); });
  await page.goto(origin + `/casino-floor/truth-ave.html?city=${city}&osm=0&quality=low` + (mobile ? '&touch=1' : ''), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
  const btn = page.locator('#btn-start'); if (mobile) await btn.tap({ timeout: 30000 }); else await btn.click({ timeout: 30000 });
  await page.waitForFunction(() => TruthAve.state.phase === 'running' && TruthAve.core.tick > 0, null, { timeout: 90000 });
  return { ctx, page, errors, shader };
}
const frames = (page, n = 3) => page.evaluate((n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
/** Point the camera at the moon (yaw 0 looks north, -z), a little below it so the rooftops show. */
const faceMoon = (page, below = 0.22) => page.evaluate((below) => { const d = TruthAve.nightmare.moonDir; TruthAve.look(Math.atan2(-d.x, -d.z), Math.asin(d.y) - below); }, below);
const moonInfo = (page) => page.evaluate(() => {
  const t = TruthAve, m = t.scene.getObjectByName('london-moon'); if (!m) return null; t.camera.updateMatrixWorld();
  const p = m.position.clone().project(t.camera), w = innerWidth, h = innerHeight;
  return { visible: m.visible, inScene: !!m.parent, el: t.nightmare.moonEl, rise: t.nightmare.moonRise, screen: [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h], onScreen: Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1 };
});
/** Waterloo Bridge, looking down the Thames: open sky to the east-south-east, where the moon comes up. */
const toBridge = (page) => page.evaluate(() => { const t = TruthAve, p = t.atlas.latLonToMeters(51.5087, -0.1171); t.core.setPosition(p.x, p.z); });
/** Draw one frame and read the pixels under the moon: true when the disc is actually lit on screen (not behind a building). */
const moonLit = (page) => page.evaluate(() => {
  const t = TruthAve, r = t.renderer, gl = r.getContext(), m = t.scene.getObjectByName('london-moon'); t.camera.updateMatrixWorld(); t.nightmare.placeMoon();
  const q = m.position.clone().project(t.camera), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, x = Math.round((q.x + 1) / 2 * w), y = Math.round((q.y + 1) / 2 * h);
  r.render(t.scene, t.camera); const px = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const sky = new Uint8Array(4); gl.readPixels(x, Math.max(0, y - Math.round(h * 0.18)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sky);
  return { lit: px[0] > 170 && px[1] > 150, px: [...px.slice(0, 3)], sky: [...sky.slice(0, 3)] };
});
const hudInfo = (page) => page.evaluate(() => {
  const me = document.getElementById('moon-meter'), r = (e) => { if (!e || (e !== me && e.contains(me)) || e.hidden || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; const b = e.getBoundingClientRect(); return b.width && b.height ? [b.left, b.top, b.right, b.bottom] : null; };
  const meter = r(me), others = {}; // the panel the meter sits inside is not an overlap
  for (const [k, sel] of Object.entries({ nightmare: '#nightmare', tasks: '.task-box', telemetry: '.telemetry-box', minimap: '#minimap', compass: '#compass', stick: '#stick', toast: '#event-toast', prompt: '#prompt', caption: '#voice-caption', chat: '#bb-chat-btn', ptt: '#bb-ptt' })) others[k] = r(document.querySelector(sel));
  document.querySelectorAll('#touch .touch-buttons button').forEach((b, i) => { others['btn-' + (b.dataset.t || i)] = r(b); });
  const hit = (a, b) => a && b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
  const overlaps = Object.entries(others).filter(([, b]) => hit(meter, b)).map(([k]) => k);
  const howl = r(document.querySelector('#touch [data-t=howl]'));
  return { meter, onScreen: !!meter && meter[0] >= 0 && meter[1] >= 0 && meter[2] <= innerWidth && meter[3] <= innerHeight, overlaps, text: document.getElementById('moon-meter')?.innerText.replace(/\s+/g, ' ').trim(), howl, howlLabel: document.querySelector('#touch [data-t=howl]')?.textContent };
});

for (const view of VIEWS) {
  const [name, , , mobile] = view;
  if (before) { // the same moment on the build before this change, for the before/after pair
    const b = await open(before, 'ldn', view);
    try { await toBridge(b.page); await b.page.evaluate(() => { const d = { x: Math.sin(118 * Math.PI / 180), z: -Math.cos(118 * Math.PI / 180) }; TruthAve.look(Math.atan2(-d.x, -d.z), 14 * Math.PI / 180 - 0.22); }); await frames(b.page, 4); await b.page.screenshot({ path: `${out}/before-${name}-stage1.jpg`, type: 'jpeg', quality: 85 }); } finally { await b.ctx.close(); }
  }
  const { ctx, page, errors, shader } = await open(after, 'ldn', view);
  const row = { view: name };
  try {
    await frames(page, 4); await toBridge(page); await faceMoon(page); await frames(page, 3);
    const m0 = await moonInfo(page), h0 = await hudInfo(page), lit0 = await moonLit(page); row.lit0 = lit0;
    assert.ok(lit0.lit, 'moon lit on screen at Stage 1 ' + JSON.stringify(lit0));
    assert.ok(m0 && m0.visible && m0.inScene, 'moon in the sky'); assert.ok(m0.onScreen, 'moon on screen when you look up at it');
    assert.ok(h0.meter && h0.onScreen, 'MOON meter visible'); assert.deepEqual(h0.overlaps, [], 'MOON meter overlaps nothing'); assert.match(h0.text, /MOON/);
    await page.screenshot({ path: `${out}/after-${name}-stage1.jpg`, type: 'jpeg', quality: 85 });
    // Stages 1 to 4 done: the moon climbs and is full as Stage 5 opens.
    const els = [m0.el];
    for (let i = 0; i < 4; i++) { await page.evaluate(() => TruthAve.completeTask()); await page.waitForTimeout(1200); await frames(page, 2); els.push((await moonInfo(page)).el); }
    await page.waitForFunction(() => TruthAve.nightmare.moonTurned, null, { timeout: 20000 });
    for (let i = 1; i < els.length; i++) assert.ok(els[i] > els[i - 1], 'moon rises every stage ' + els);
    const st5 = await page.evaluate(() => ({ task: TruthAve.state.taskIndex, wolf: TruthAve.nightmare.lycan.on, body: document.body.classList.contains('wolf'), rage: TruthAve.nightmare.lycan.rage, meter: document.getElementById('moon-val').textContent, health: TruthAve.state.health }));
    assert.equal(st5.task, 4); assert.ok(st5.wolf && st5.body, 'Stage 5 turns the wolf'); assert.equal(st5.meter, 'FULL');
    await page.waitForFunction(() => TruthAve.nightmare.moonRise > 0.98, null, { timeout: 60000 }); await faceMoon(page); await frames(page, 4); const m5 = await moonInfo(page), h5 = await hudInfo(page), lit5 = await moonLit(page); row.lit5 = lit5; assert.ok(lit5.lit, 'moon lit on screen at Stage 5 ' + JSON.stringify(lit5));
    assert.ok(m5.el > m0.el + 30 && m5.onScreen); assert.deepEqual(h5.overlaps, []);
    await page.screenshot({ path: `${out}/after-${name}-stage5-wolf.jpg`, type: 'jpeg', quality: 85 });
    // Wolf at a parked car: V (or the CAR button) does nothing but say why.
    const car = await page.evaluate(() => { const t = TruthAve, v = t.vehicles; let c = v.cars.find((c) => c.kind !== 'bike') || v.cars[0]; if (!c) c = v.add(t.core.x + 3, t.core.z, 0, 0xaa2222); t.core.setPosition(c.x + 1.5, c.z); return { n: v.cars.length, near: !!v.nearest(t.core.x, t.core.z) }; });
    assert.ok(car.near, 'standing at a car');
    if (mobile) { await page.locator('#touch [data-t=more]').tap(); await page.locator('#touch [data-t=car]').tap(); await page.locator('#touch [data-t=more]').tap(); } else await page.keyboard.press('KeyV');
    await frames(page, 2);
    const lock = await page.evaluate(() => ({ driving: !!TruthAve.vehicles.driving, toast: document.getElementById('event-toast').textContent, shown: !document.getElementById('event-toast').hidden, wolf: TruthAve.nightmare.lycan.on }));
    assert.equal(lock.driving, false, 'wolf cannot drive'); assert.ok(lock.shown && /WOLVES CAN'T DRIVE/.test(lock.toast), 'and is told why');
    await page.screenshot({ path: `${out}/after-${name}-car-lockout.jpg`, type: 'jpeg', quality: 85 });
    // Howl: H on the keyboard, and the HOWL button on a phone. Each costs LYCAN.howlCost rage and shows its reach.
    const howlOnce = async (how) => {
      await page.evaluate(() => { TruthAve.nightmare.lycan.gain(100); TruthAve.nightmare.lycan.howlCd = 0; TruthAve.state.health = 60; });
      const r0 = await page.evaluate(() => TruthAve.nightmare.lycan.rage);
      if (how === 'key') await page.keyboard.press('KeyH'); else await page.locator('#touch [data-t=howl]').tap();
      await frames(page, 2);
      const r = await page.evaluate(() => ({ rage: TruthAve.nightmare.lycan.rage, ring: TruthAve.nightmare.howlRing.visible || TruthAve.nightmare.howlT >= 0, cost: TruthAve.nightmare.lycan.howlCd > 0, health: TruthAve.state.health }));
      assert.ok(r0 - r.rage > 20 && r.cost && r.ring, how + ' howls'); assert.equal(r.health, 60, 'H howls instead of the medkit while you are the wolf'); return true;
    };
    row.keyHowl = await howlOnce('key');
    if (mobile) { assert.ok(h5.howl && h5.howl[2] - h5.howl[0] >= 48 && h5.howl[3] - h5.howl[1] >= 48, 'HOWL button at least 48 px'); assert.equal(h5.howlLabel, 'HOWL'); row.buttonHowl = await howlOnce('button'); }
    // Turn back and the car is yours again.
    await page.evaluate(() => TruthAve.shiftWolf()); await frames(page, 2);
    if (mobile) { await page.locator('#touch [data-t=more]').tap(); await page.locator('#touch [data-t=car]').tap(); } else await page.keyboard.press('KeyV');
    await frames(page, 2); row.humanDrives = await page.evaluate(() => !!TruthAve.vehicles.driving); assert.ok(row.humanDrives, 'a man can drive again');
    assert.deepEqual(errors, [], 'no page errors'); assert.deepEqual(shader, [], 'no shader errors');
    Object.assign(row, { moonEl: els.map((e) => +e.toFixed(1)), moonRiseAtStage5: +m5.rise.toFixed(2), meterAtStart: h0.text, meterAtStage5: h5.text, meterRect: h0.meter.map(Math.round), howlButton: h5.howl && h5.howl.map(Math.round), stage5: st5, lockout: lock, errors, shader });
    report.push(row); console.log(JSON.stringify(row));
  } finally { await ctx.close(); }
}

// Reduced motion: the moon steps instead of easing and the howl ring does not grow.
{
  const { ctx, page, errors } = await open(after, 'ldn', VIEWS[0], 'reduce');
  try {
    await page.evaluate(() => TruthAve.completeTask()); await frames(page, 2);
    const r = await page.evaluate(() => ({ still: TruthAve.nightmare.still, rise: TruthAve.nightmare.moonRise }));
    assert.ok(r.still); assert.equal(r.rise, 0.25, 'reduced motion: the moon steps straight to its place');
    await page.evaluate(() => { const n = TruthAve.nightmare; n.lycan.gain(100); TruthAve.shiftWolf(); n.lycan.howlCd = 0; TruthAve.howl(); });
    await frames(page, 4); const s = await page.evaluate(() => TruthAve.nightmare.howlRing.scale.x); assert.equal(s, 16, 'ring shows at full reach without growing');
    assert.deepEqual(errors, []); report.push({ view: 'reduced-motion', ...r, ring: s }); console.log(JSON.stringify(report.at(-1)));
  } finally { await ctx.close(); }
}

// Kansas City: none of it loads; H stays the medkit; the run and its seals start as before.
for (const view of [VIEWS[0], VIEWS[2]]) {
  const { ctx, page, errors, shader } = await open(after, 'kc', view);
  try {
    await page.evaluate(() => { TruthAve.state.health = 50; TruthAve.save.armory.medkits = 1; });
    if (!view[3]) await page.keyboard.press('KeyH'); else await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' })));
    await page.waitForTimeout(1500); await frames(page, 2);
    const kc = await page.evaluate(() => ({ city: TruthAve.city, nightmare: !!TruthAve.nightmare, moon: !!TruthAve.scene.getObjectByName('london-moon'), meter: !!document.getElementById('moon-meter'), howlBtn: !!document.querySelector('#touch [data-t=howl]'), health: TruthAve.state.health, medkits: TruthAve.save.armory.medkits, tick: TruthAve.core.tick, chain: TruthAve.core.stateChainHash, seals: !document.getElementById('hud-seals') ? null : document.getElementById('hud-seals').textContent }));
    assert.equal(kc.city, 'kc'); assert.equal(kc.nightmare, false); assert.equal(kc.moon, false); assert.equal(kc.meter, false); assert.equal(kc.howlBtn, false);
    assert.equal(kc.health, 100, 'Kansas City: H is still the medkit'); assert.equal(kc.medkits, 0); assert.ok(kc.tick > 0 && kc.chain > 0);
    await page.evaluate(() => TruthAve.toggleCar()); // KC car rules unchanged: no wolf check gets in the way
    assert.deepEqual(errors, []); assert.deepEqual(shader, []);
    if (view[0] === 'desktop') await page.screenshot({ path: `${out}/after-kc-desktop.jpg`, type: 'jpeg', quality: 80 });
    report.push({ view: 'kc-' + view[0], ...kc }); console.log(JSON.stringify(report.at(-1)));
  } finally { await ctx.close(); }
}
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
await browser.close(); after.close(); before?.close();
console.log('PASS: London moon, meter, Stage 5 wolf, vehicle lockout, howl (H + phone), reduced motion; Kansas City unchanged.');
