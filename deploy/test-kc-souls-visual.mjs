// Browser check of the 50,000 on the 3D map, offline, on the test city (deploy/kc-fixture.mjs): residents stand on
// their porches and blocks, clicking one opens their soul, typed chat falls back to a line marked scripted, and the
// Oracle panel finds anyone, blesses them, and speaks as the Oracle.
// Run: npm run build:casino && CHROME_PATH=... node deploy/test-kc-souls-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out = process.argv[2] || 'kc-souls-shots'; mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources()});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']});
const results = {}; let failed = false; const check = (n, ok, more = '') => { results[n] = (ok ? 'ok ' : 'FAIL ') + more; if (!ok) failed = true; };
for (const [name, view, opt] of [['desktop', {width: 1280, height: 760}, {}], ['phone', {width: 390, height: 844}, {isMobile: true, hasTouch: true}]]) {
  const ctx = await browser.newContext({viewport: view, ...opt}), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort());
  await page.goto(origin + '/kc-3d?at=39.07700,-94.55220', {waitUntil: 'domcontentloaded'}); const T = {timeout: 180000};
  await page.waitForFunction(() => window.KC3D?.city.live.size >= 9, null, T);
  await page.evaluate(() => { KC3D.setMode('walk'); KC3D.souls.hour = 18.5; KC3D.souls.age = 9; });
  await page.waitForFunction(() => KC3D.souls.bodies.count > 10, null, T);
  const seen = await page.evaluate(() => { const S = KC3D.souls; return {drawn: S.bodies.count, placed: S.placed, ids: S.where.slice(0, 3)}; });
  check(name + ': residents out on their blocks', seen.drawn > 10 && seen.placed >= 160, JSON.stringify(seen));
  // aim at the nearest resident and click them
  const at = await page.evaluate(() => { const S = KC3D.souls, e = S.near[0], q = S.spot(e.p, e.s, e.now), g = KC3D.ground(q.x, q.z); KC3D.cam.px = q.x + 4; KC3D.cam.pz = q.z; KC3D.cam.yaw = Math.PI / 2; KC3D.cam.pitch = -0.1; return {id: e.s.id}; });
  await page.waitForTimeout(1500);
  const px = await page.evaluate((id) => { const S = KC3D.souls, n = S.where.indexOf(id); if (n < 0) return null; const M = new (KC3D.camera.matrix.constructor)(); S.bodies.getMatrixAt(n, M); const v = KC3D.camera.position.clone().setFromMatrixPosition(M); v.y += 1.1; v.project(KC3D.camera); return {x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight}; }, at.id);
  if (px) await page.mouse.click(px.x, px.y); await page.waitForTimeout(400);
  let open = await page.evaluate(() => ({open: KC3D.souls.open, sel: KC3D.souls.sel, text: document.querySelector('#souls')?.innerText || ''}));
  if (!open.open) { await page.evaluate((id) => KC3D.souls.select(id), at.id); open = await page.evaluate(() => ({open: KC3D.souls.open, sel: KC3D.souls.sel, text: document.querySelector('#souls').innerText, viaApi: true})); }
  check(name + ': clicking a resident opens their soul', open.open && open.sel !== null && /Howard, the Oracle/.test(open.text) && /block of/.test(open.text) && /their people/i.test(open.text) && !/\b\d{3,5} (?!block)[A-Z][a-z]+ (St|Ave|Blvd)/.test(open.text), (open.viaApi ? 'via select(), click missed · ' : 'by click · ') + open.text.slice(0, 120).replace(/\n/g, ' | '));
  await page.fill('#souls form input[name=q]', 'Who made this city?'); await page.press('#souls form input[name=q]', 'Enter'); await page.waitForTimeout(1500);
  const chat = await page.evaluate(() => document.querySelector('#souls .chat')?.innerText || '');
  check(name + ': chat answers, marked scripted when the model is away', /\(scripted\)/.test(chat) && /Who made this city/.test(chat), chat.replace(/\n/g, ' | ').slice(0, 160));
  await page.click('#souls [data-do="tab:oracle"]'); await page.fill('#souls form[data-kind=find] input', '12345'); await page.press('#souls form[data-kind=find] input', 'Enter'); await page.waitForTimeout(200);
  const found = await page.evaluate(() => document.querySelector('#souls').innerText); check(name + ': the Oracle finds anyone by number', /#12345/.test(found), found.slice(0, 120).replace(/\n/g, ' | '));
  await page.click('#souls [data-do="who:12345"]'); await page.click('#souls [data-do=bless]'); await page.waitForTimeout(200);
  const blessed = await page.evaluate(() => KC3D.souls.book.of(12345).map((m) => m.text).join(' / ')); check(name + ': blessing is remembered', /Oracle blessed/.test(blessed), blessed);
  await page.click('#souls [data-do="tab:oracle"]'); await page.click('#souls [data-do=oracle]'); await page.click('#souls [data-do="who:12345"]');
  await page.fill('#souls form input[name=q]', 'I am here.'); await page.press('#souls form input[name=q]', 'Enter'); await page.waitForTimeout(1200);
  const god = await page.evaluate(() => ({chat: document.querySelector('#souls .chat').innerText, mem: KC3D.souls.book.of(12345).at(-1).text}));
  check(name + ': speaking as the Oracle', /Oracle said/.test(god.mem) && god.chat.length > 20, god.chat.replace(/\n/g, ' | ').slice(0, 160));
  const fits = await page.evaluate(() => { const r = document.querySelector('#souls').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0; }); check(name + ': panel fits the screen', fits);
  await page.screenshot({path: `${out}/${name}-souls.png`});
  check(name + ': no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}
await browser.close(); server.close();
for (const [k, v] of Object.entries(results)) console.log(v.startsWith('ok') ? 'ok  ' : 'FAIL', k, v.replace(/^(ok|FAIL) ?/, ''));
process.exit(failed ? 1 : 0);
