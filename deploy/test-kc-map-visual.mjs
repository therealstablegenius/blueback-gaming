// Browser check of the 3D city map and Truth Ave's live districts, offline, on the test city (deploy/kc-fixture.mjs).
// Run: npm run build:casino && CHROME_PATH=... node deploy/test-kc-map-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {deflateSync, crc32} from 'node:zlib';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out = process.argv[2] || 'kc-shots'; mkdirSync(out, {recursive: true});
const png = (rgb) => { const raw = Buffer.alloc(256 * 769); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) rgb(x, y).forEach((v, i) => { raw[y * 769 + 1 + x * 3 + i] = v; }); const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); }, h = Buffer.alloc(13); h.writeUInt32BE(256, 0); h.writeUInt32BE(256, 4); h[8] = 8; h[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', h), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); };
const store = openStore(), server = localServer(new MachineCore(store, 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources(), kcCache: (() => { const m = new Map(); return {match: async (k) => m.get(k)?.clone(), put: async (k, v) => { m.set(k, v); }}; })()});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']});
const results = {}; let failed = false;
async function open(path, view = {width: 1280, height: 720}, opt = {}) {
  const ctx = await browser.newContext({viewport: view, ...opt}), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security|shader|WebGLProgram/i.test(m.text())) errors.push(m.text().slice(0, 400)); });
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => { const u = r.request().url(); let m;
    if ((m = /terrarium\/14\/(\d+)\/(\d+)/.exec(u))) return r.fulfill({contentType: 'image/png', headers: {'Access-Control-Allow-Origin': '*'}, body: png((x, y) => { const X = +m[1] * 256 + x, Y = +m[2] * 256 + y, h = 268 + 14 * Math.sin(X / 38) + 11 * Math.cos(Y / 47), v = h + 32768; return [Math.floor(v / 256), Math.floor(v % 256), Math.floor((v % 1) * 256)]; })});
    return r.abort(); });
  await page.goto(origin + path, {waitUntil: 'domcontentloaded'}); return {page, errors, ctx};
}
const check = (name, ok, more = '') => { results[name] = ok ? 'ok ' + more : 'FAIL ' + more; if (!ok) failed = true; };
if (process.env.ONLY !== 'game') {
  const {page, errors, ctx} = await open('/kc-3d?at=39.07700,-94.55220'); const T = {timeout: 120000};
  await page.waitForFunction(() => window.KC3D?.city.live.size >= 25, null, T); await page.waitForFunction(() => /Your spot/.test(document.getElementById('say').textContent), null, T);
  const shot = async (n) => { await page.waitForTimeout(900); await page.screenshot({path: `${out}/${n}.png`, timeout: 120000}); };
  await shot('map-day'); check('map loads', errors.length === 0, errors[0] || JSON.stringify(await page.evaluate(() => KC3D.city.count)));
  await page.evaluate(() => { KC3D.cam.dist = 95; KC3D.cam.pitch = 0.5; KC3D.cam.yaw = 0.7; }); await shot('map-close');
  await page.mouse.click(690, 400); await page.waitForTimeout(500); check('click shows a place', !(await page.locator('#card').isHidden()), (await page.locator('#card').innerText()).replace(/\n/g, ' | ')); check('drop link', /\/truth-ave\?at=39\.\d+,-94\.\d+/.test(await page.locator('#drop').getAttribute('href')));
  await page.fill('#find input', '27th & Prospect'); await page.click('#find button'); await page.waitForFunction(() => /27th St & Prospect/.test(document.getElementById('say').textContent) && !/Loading/.test(document.getElementById('say').textContent), null, T); check('corner search', true);
  await page.click('[data-mode=walk]'); await page.waitForTimeout(400); const a = await page.evaluate(() => [KC3D.cam.px, KC3D.cam.pz, KC3D.cam.py - KC3D.ground(KC3D.cam.px, KC3D.cam.pz)]); check('feet on the ground', Math.abs(a[2] - 1.75) < 0.4, String(a[2])); await shot('walk');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW'); const b = await page.evaluate(() => [KC3D.cam.px, KC3D.cam.pz]); check('walks', Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3, Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1) + ' m');
  await page.evaluate(() => { KC3D.setTime(0); }); await page.waitForTimeout(1500); check('people on the sidewalks', await page.evaluate(() => KC3D.people.mesh.count > 5), String(await page.evaluate(() => KC3D.people.mesh.count))); await page.evaluate(() => { const c = KC3D.cam, p = KC3D.people.d.position; const m = KC3D.people.mesh.instanceMatrix.array; let b = 1e9, q; for (let i = 0; i < KC3D.people.mesh.count; i++) { const d = Math.hypot(m[i * 16 + 12] - c.px, m[i * 16 + 14] - c.pz); if (d < b) { b = d; q = [m[i * 16 + 12], m[i * 16 + 14]]; } } c.yaw = Math.atan2(c.px - q[0], c.pz - q[1]); const k = 4 / b; c.px = q[0] + (c.px - q[0]) * k; c.pz = q[1] + (c.pz - q[1]) * k; }); await shot('walk-people'); await page.evaluate(() => { KC3D.setTime(3); }); await shot('walk-night');
  await page.click('[data-mode=fly]'); await page.evaluate(() => { KC3D.setTime(1); }); await page.waitForTimeout(500); await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await page.waitForTimeout(9000); await shot('fly-golden'); const sp = await page.evaluate(() => [KC3D.craft.speed, document.getElementById('flight').textContent]); check('the craft flies', sp[0] > 15, sp.join(' ')); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW'); check('no errors after a tour', errors.length === 0, errors[0]); await ctx.close();
  const ph = await open('/kc-3d?at=39.07700,-94.55220', {width: 390, height: 844}, {isMobile: true, hasTouch: true, deviceScaleFactor: 2}); await ph.page.waitForFunction(() => window.KC3D?.city.live.size >= 9, null, T); await ph.page.waitForTimeout(1500); await ph.page.screenshot({path: `${out}/phone.png`, timeout: 120000}); check('phone fits', await ph.page.evaluate(() => document.documentElement.scrollWidth <= 390) && !ph.errors.length, ph.errors[0]); await ph.ctx.close();
}
if (process.env.ONLY !== 'map') {
  const {page, errors, ctx} = await open('/truth-ave?quality=low'); const T = {timeout: 240000};
  await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, T);
  check('OpenStreetMap down: real outlines raise the mission map', await page.evaluate(() => TruthAve.atlas.osmStatus === 'federal'), await page.evaluate(() => TruthAve.atlas.osmStatus + ' ' + TruthAve.atlas.osmCount));
  await page.click('#btn-start'); await page.waitForFunction(() => TruthAve.state.phase === 'running' && TruthAve.core.tick > 60, null, T);
  await page.waitForFunction(() => TruthAve.atlas.liveCity.live.size >= 4, null, T); const h = await page.evaluate(() => document.getElementById('kc-address').textContent); check('address shows in the mission map', /NEAREST ADDRESS|^$/.test(h), h);
  await page.keyboard.press('KeyP'); await page.waitForSelector('#kc-go:not([hidden])'); await page.screenshot({path: `${out}/panel.png`, timeout: 120000});
  await page.fill('#kc-go input', '2701 Prospect Ave'); await page.click('#kc-go form button'); await page.waitForFunction(() => { const g = TruthAve.atlas.metersToLatLon(TruthAve.core.x, TruthAve.core.z); return Math.abs(g.lat - 39.0769) < 0.001 && !TruthAve.state.paused; }, null, T);
  await page.waitForFunction(() => TruthAve.atlas.liveCity.live.size >= 9 && /PROSPECT|27TH/.test(document.getElementById('hud-street').textContent), null, T); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => { const t = TruthAve, a = t.atlas; return {street: document.getElementById('hud-street').textContent, address: document.getElementById('kc-address').textContent, walls: a.colliders.filter((c) => c.live).length, indexed: t.core.spatialIndex.colliders.filter((c) => c.live).length, roads: a.roadSegments.filter((r) => r.live).length, y: t.core.y, stuck: t.core.spatialIndex.queryRadius(t.core.x, t.core.z, 1, []).filter((c) => t.core.x > c.minX && t.core.x < c.maxX && t.core.z > c.minZ && t.core.z < c.maxZ).length}; });
  check('rides to 2701 Prospect', /PROSPECT/.test(s.address) && s.walls > 100 && s.walls === s.indexed && s.roads > 50 && !s.stuck && Math.abs(s.y - 1.75) < 0.2, JSON.stringify(s)); await page.screenshot({path: `${out}/game-prospect.png`, timeout: 120000});
  const say = await page.evaluate(async () => { TruthAve.core.setPosition(TruthAve.core.x, TruthAve.core.z); const l = []; for (const b of document.querySelectorAll('#kc-go .kc-list button')) if (/18th/.test(b.textContent)) b.click(); await new Promise((r) => setTimeout(r, 400)); const g = TruthAve.atlas.metersToLatLon(TruthAve.core.x, TruthAve.core.z); return {text: document.querySelector('#kc-go [role=status]').textContent, lat: g.lat, lon: g.lon, task: TruthAve.state.taskIndex}; });
  check('no shortcut into the tasks: goes home instead', Math.abs(say.lat - 39.1082) < 0.0005 && say.task === 0, JSON.stringify(say));
  await page.waitForTimeout(7000); const left = await page.evaluate(() => { const t = TruthAve, z = t.atlas.latLonToMeters(39.0769, -94.5524).z; return {near: t.atlas.colliders.filter((c) => c.live && Math.abs(c.minZ - z) < 200).length, same: t.atlas.colliders.filter((c) => c.live).length === t.core.spatialIndex.colliders.filter((c) => c.live).length}; }); check('Prospect walls are gone after leaving', left.near === 0 && left.same, JSON.stringify(left));
  check('game: no page errors', errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
}
await browser.close(); server.close(); console.log(results); process.exit(failed ? 1 : 0);
