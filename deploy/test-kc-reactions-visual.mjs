// NPC reaction panel in a real browser, with Chromium's fake camera. Run after npm run build:casino: node deploy/test-kc-reactions-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out = process.argv[2] || 'kc-reactions-shots'; mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources()});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']});
let failed = false; const check = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) failed = true; };
for (const [name, view, opt] of [['desktop', {width: 1280, height: 760}, {}], ['phone', {width: 390, height: 844}, {isMobile: true, hasTouch: true}]]) {
  const ctx = await browser.newContext({viewport: view, permissions: ['camera'], ...opt}), page = await ctx.newPage(), errors = [], T = {timeout: 120000}; page.on('pageerror', (e) => errors.push(e.message));
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort());
  await page.goto(origin + '/kc-3d?at=39.07700,-94.55220', {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.KC3D?.city.live.size >= 9, null, T);
  await page.evaluate(() => { KC3D.setMode('walk'); KC3D.souls.world.minute = 18.5 * 60; KC3D.souls.age = 9; });
  await page.waitForFunction(() => KC3D.souls.near.length > 5, null, T);
  await page.click('#react-btn'); await page.waitForSelector('#reacts article', T);
  const first = await page.evaluate(() => ({cards: document.querySelectorAll('#reacts article').length, names: [...document.querySelectorAll('#reacts .name')].map((e) => e.textContent), real: KC3D.souls.near.map((e) => e.s.name)}));
  check(name + ': cards are real residents nearby', first.cards > 0 && first.cards <= 4 && first.names.every((n) => first.real.includes(n)), first.names.join(', '));
  check(name + ': says the camera is off', /Camera off/.test(await page.innerText('#reacts')));
  await page.screenshot({path: `${out}/${name}-reactions.png`});
  const fits = () => page.evaluate(() => { const r = document.querySelector('#reacts').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight && document.querySelector('#reacts').scrollWidth <= document.querySelector('#reacts').clientWidth; });
  check(name + ': panel fits', await fits()); check(name + ': tool buttons stay on screen', await page.evaluate(() => [...document.querySelectorAll('#tools button')].every((b) => { const r = b.getBoundingClientRect(); b.scrollIntoView({inline: 'center', block: 'nearest'}); const q = b.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && r.top >= 0; })));
  await page.click('#reacts .name'); const id = await page.evaluate(() => KC3D.souls.sel), state = () => page.evaluate((i) => KC3D.reacts.rules.of(i).state, id);
  await page.waitForFunction((i) => KC3D.reacts.rules.of(i).state === 'greeting', id, T); check(name + ': opening a resident greets', true);
  if (name === 'phone') check('phone: their page replaces the panel', await page.isHidden('#reacts'));
  await page.waitForFunction((i) => KC3D.reacts.rules.of(i).state === 'engaged', id, T);
  await page.evaluate(() => KC3D.cam2.open()); await page.getByRole('button', {name: 'Enable camera'}).click(); await page.waitForFunction(() => KC3D.cam2.on && /Brightness/.test(KC3D.cam2.box.textContent), null, T);
  await page.waitForTimeout(1500); check(name + ': camera on but not shared changes nobody', (await state()) === 'engaged', await state());
  await page.getByRole('button', {name: 'Share these words with them'}).click(); const after = await state(); check(name + ': sharing gets a reaction', ['curious', 'startled'].includes(after), after);
  if (name === 'desktop') { await page.waitForTimeout(500); check('desktop: panel shows what was shared', /Last shared: /.test(await page.innerText('#reacts'))); await page.screenshot({path: `${out}/desktop-camera.png`}); }
  await page.evaluate(() => { [...KC3D.cam2.box.querySelectorAll('button')].find((b) => b.textContent === 'Close').click(); }); await page.click('#souls [data-do=close]');
  await page.waitForFunction((i) => KC3D.reacts.rules.of(i).state === 'farewell', id, T); check(name + ': closing says farewell', true);
  if (name === 'phone') await page.click('#react-btn'); await page.waitForTimeout(400); check(name + ': still fits', await fits()); await page.screenshot({path: `${out}/${name}-farewell.png`});
  check(name + ': no page errors', errors.length === 0, errors.join(' | ')); await ctx.close();
}
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
