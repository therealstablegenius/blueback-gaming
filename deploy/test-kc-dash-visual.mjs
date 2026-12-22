// Browser check of Kansas City Dash on the 3D map, offline, on the test city (deploy/kc-fixture.mjs): start a neighbourhood,
// take an order, walk it to the shop and the door, talk to a neighbour, and look at the street trees and lamps by night.
// Run: npm run build:casino && CHROME_PATH=... node deploy/test-kc-dash-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out = process.argv[2] || 'kc-dash-shots'; mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources()});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']});
const results = {}; let failed = false; const check = (n, ok, more = '') => { results[n] = (ok ? 'ok ' : 'FAIL ') + more; if (!ok) failed = true; };
for (const [name, view, opt] of [['desktop', {width: 1280, height: 760}, {}], ['phone', {width: 390, height: 844}, {isMobile: true, hasTouch: true}]]) {
  const ctx = await browser.newContext({viewport: view, ...opt}), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort());
  await page.goto(origin + '/kc-3d?at=39.07700,-94.55220', {waitUntil: 'domcontentloaded'}); const T = {timeout: 180000};
  await page.waitForFunction(() => window.KC3D?.city.live.size >= 9, null, T); await page.waitForTimeout(1500);
  await page.click('#dash-btn'); await page.click('#dash [data-do=start]'); await page.waitForTimeout(300);
  const s = await page.evaluate(() => { const S = KC3D.dash.society; return S && {n: S.citizens.length, shops: S.shops.length, blocks: S.citizens.every((c) => /^\d+00 block of /.test(c.home.block))}; });
  check(name + ': neighbourhood starts', s && s.n >= 6 && s.shops >= 3 && s.blocks, JSON.stringify(s));
  const run = await page.evaluate(async () => { const K = KC3D, S = K.dash.society; K.setMode('walk'); const c = S.citizens[0]; c.hunger = 95; c.wallet = 200; c.at = 'home'; S.order(c); K.dash.render();
    document.querySelector('#dash [data-do^=take]').click(); const o = S.run; const go = async (p) => { K.cam.px = p.x; K.cam.pz = p.z; for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame); };
    await go(S.shops[o.from]); const stage = o.stage; const before = S.credits; await go(o.to); return {stage, paid: S.credits - before, runs: S.runs}; });
  check(name + ': a delivery run pays', run.stage === 'dropoff' && run.paid > 0 && run.runs === 1, JSON.stringify(run));
  await page.evaluate(() => { const K = KC3D; K.dash.sel = 1; K.dash.render(); });
  await page.fill('#dash form input', 'How was work?'); await page.press('#dash form input', 'Enter'); await page.waitForFunction(() => document.querySelectorAll('#dash .chat p').length >= 2, null, {timeout: 20000});
  check(name + ': talking works, and says when a line is scripted', /scripted/.test(await page.locator('#dash .chat').innerText()), await page.locator('#dash .chat').innerText());
  check(name + ': saved', await page.evaluate(() => { KC3D.dash.save(); return JSON.parse(localStorage.getItem('kc-dash-v1')).runs === 1; }));
  if (name === 'phone') { const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.getElementById('dash').getBoundingClientRect().bottom, document.getElementById('tools').getBoundingClientRect().top]); check('phone: fits, above the buttons', w[0] <= w[1] && w[2] <= w[3] + 1, JSON.stringify(w)); }
  await page.waitForTimeout(800); await page.screenshot({path: `${out}/${name}-dash.png`, timeout: 120000});
  if (name === 'desktop') { await page.evaluate(() => { KC3D.dash.toggle(false); KC3D.setMode('orbit'); KC3D.cam.dist = 90; KC3D.cam.pitch = 0.35; KC3D.setTime(3); }); await page.waitForTimeout(1500); await page.screenshot({path: `${out}/night-street.png`, timeout: 120000});
    await page.evaluate(() => KC3D.setTime(0)); await page.waitForTimeout(1200); await page.screenshot({path: `${out}/day-street.png`, timeout: 120000}); }
  check(name + ': no page errors', errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
}
await browser.close(); server.close(); console.log(results); process.exit(failed ? 1 : 0);
