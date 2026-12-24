// Browser check of the 3D map's opt-in ?twin=1 mode and of the default page, offline, on the test city.
// Run: npm run build:casino && CHROME_PATH=... node deploy/test-kc-twin-visual.mjs outdir [assets folder] [before|after]
import {chromium} from 'playwright';
import {mkdirSync, writeFileSync} from 'node:fs';
import {deflateSync, crc32} from 'node:zlib';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const [out = 'twin-shots', assetsDir = 'dist-casino', phase = 'after'] = process.argv.slice(2); mkdirSync(out, {recursive: true});
const png = (rgb) => { const raw = Buffer.alloc(256 * 769); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) rgb(x, y).forEach((v, i) => { raw[y * 769 + 1 + x * 3 + i] = v; }); const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); }, h = Buffer.alloc(13); h.writeUInt32BE(256); h.writeUInt32BE(256, 4); h[8] = 8; h[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', h), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); };
const kept = new Map(), server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir, kcFetch: fakeSources(), kcCache: {match: async (k) => kept.get(k)?.clone(), put: async (k, v) => { kept.set(k, v); }}});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port, T = {timeout: 150000}, results = {}; let failed = false;
const check = (name, ok, more = '') => { results[name] = (ok ? 'ok ' : 'FAIL ') + more; if (!ok) failed = true; };
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']});
async function open(query, view = {width: 1280, height: 720}, more = {}) {
  const ctx = await browser.newContext({viewport: view, reducedMotion: 'reduce', ...more}), page = await ctx.newPage(), errors = [], own = [], other = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security|shader|WebGLProgram/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('request', (r) => { const u = new URL(r.url()); if (u.origin !== origin) other.push(u.host); else if (/\.(js|css|json|html)$/.test(u.pathname)) own.push(u.pathname); });
  await page.addInitScript(() => { let a = 5; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => { const m = /terrarium\/14\/(\d+)\/(\d+)/.exec(r.request().url()); return m ? r.fulfill({contentType: 'image/png', headers: {'Access-Control-Allow-Origin': '*'}, body: png((x, y) => { const v = 268 + 14 * Math.sin((+m[1] * 256 + x) / 38) + 11 * Math.cos((+m[2] * 256 + y) / 47) + 32768; return [Math.floor(v / 256), Math.floor(v % 256), Math.floor((v % 1) * 256)]; })}) : r.abort(); });
  await page.goto(origin + '/kc-3d?at=39.07700,-94.55220' + (/quality=/.test(query) ? '' : '&quality=low') + query, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.KC3D?.city.live.size >= 9 && /Your spot/.test(document.getElementById('say').textContent), null, T);
  await page.evaluate(() => { KC3D.cam.dist = 130; KC3D.cam.pitch = 0.42; KC3D.cam.yaw = 0.7; }); await page.waitForFunction(() => KC3D.traffic.cars.length > 4 && KC3D.traffic.beams.count > 4, null, T); await page.waitForTimeout(2500);
  return {ctx, page, errors, own: [...new Set(own)].sort(), other};
}
const shot = async (page, name) => { await page.screenshot({path: `${out}/${name}.png`, timeout: 120000}); };
{
  const {ctx, page, errors, own, other} = await open(''); await shot(page, `default-${phase}`); writeFileSync(`${out}/default-${phase}-files.json`, JSON.stringify(own, null, 1));
  check('default page: no errors', !errors.length, errors[0]); check('default page: nothing extra', !own.some((p) => /twin|power/i.test(p)) && !other.some((h) => /nasa/.test(h)) && !await page.evaluate(() => !!(KC3D.twin || document.getElementById('twin'))), own.length + ' files'); await ctx.close();
}
if (phase === 'after') {
  const {ctx, page, errors, own, other} = await open('&twin=1'); await page.waitForSelector('#twin', T); await page.waitForTimeout(1500); await shot(page, 'twin-day');
  check('panel names the source and day', /Historical NASA POWER data: November 1, 2025/.test(await page.locator('#twin').innerText()), (await page.locator('#twin').innerText()).replace(/\n+/g, ' | ')); check('one extra file, no NASA request', own.filter((p) => /twin/.test(p)).length === 1 && !other.some((h) => /nasa/.test(h)));
  const run = await page.evaluate(async () => { const c = KC3D.twin.steady.clock, a = [c.tick, performance.now(), c.droppedSeconds]; await new Promise((r) => setTimeout(r, 6000)); return {steps: c.tick - a[0], seconds: (performance.now() - a[1]) / 1000, dropped: c.droppedSeconds - a[2]}; }); check('60 steps a second, allowing for dropped time', Math.abs((run.steps / 60 + run.dropped) - run.seconds) < 0.7, JSON.stringify(run));
  const off = await page.evaluate(() => { const p = KC3D.twin.steady.traffic, o = []; for (const k of p.pools.values()) for (let i = 0; i < k.used; i++) { const e = k.mesh.instanceMatrix.array, g = KC3D.ground(e[i * 16 + 12], e[i * 16 + 14]); if (g !== null) o.push(Math.abs(e[i * 16 + 13] - g)); } return [o.length, Math.max(...o)]; }); check('cars sit on the ground', off[0] > 4 && off[1] < 0.01, `${off[0]} cars, largest gap ${off[1].toFixed(4)} m`);
  await page.locator('#twin input').evaluate((n) => { n.value = 94; n.dispatchEvent(new Event('input')); }); await page.waitForTimeout(1200); check('evening is darker', await page.evaluate(() => KC3D.twin.replay.on && KC3D.scene.fog.color.getHSL({}).l < 0.35)); await shot(page, 'twin-evening');
  await page.click('#twin button'); const from = await page.evaluate(() => KC3D.twin.replay.at); await page.waitForTimeout(1500); check('play moves the day on', await page.evaluate((a) => KC3D.twin.replay.at !== a, from)); await page.click('#time'); check('the time button takes over', await page.evaluate(() => !KC3D.twin.replay.on && /Replay is off/.test(document.getElementById('twin').textContent)), await page.locator('#time').innerText()); check('opt-in: no errors', !errors.length, errors[0]); await ctx.close();
  const p = await open('&twin=1', {width: 390, height: 844}, {isMobile: true, hasTouch: true}); await p.page.waitForSelector('#twin', T); await p.page.waitForTimeout(1000); await shot(p.page, 'twin-phone'); check('phone fits', await p.page.evaluate(() => document.documentElement.scrollWidth <= 390 && document.getElementById('twin').getBoundingClientRect().right <= 390)); await p.ctx.close();
  const h = await open('&twin=1&quality=high'); await h.page.waitForSelector('#twin', T); await h.page.waitForTimeout(1000); await shot(h.page, 'twin-high'); await h.page.locator('#twin input').evaluate((n) => { n.value = 91; n.dispatchEvent(new Event('input')); }); await h.page.waitForTimeout(1500); await shot(h.page, 'twin-high-sunset'); await h.page.click('#time'); await h.page.waitForTimeout(500); check('high quality sky: no errors', !h.errors.length && await h.page.evaluate(() => !!KC3D.scene.background.isTexture), h.errors[0]); await h.ctx.close();
}
await browser.close(); server.close(); console.log(results); process.exit(failed ? 1 : 0);
