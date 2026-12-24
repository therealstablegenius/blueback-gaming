// Live Kansas City weather lying in the games, checked in a real browser with a made-up snow day (the sources are faked; nothing is fetched).
// Run: npm run build:casino && ONLY=truth,estates CHROME_PATH=... node deploy/test-kc-weather-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
import {lying, job} from '../src/kc-today.ts';
const out = process.argv[2] || 'wx-shots', only = (process.env.ONLY || 'truth,estates,diesel,riverboat,paramotor,bullet-train,killa-city,paseo,she-devil,i70').split(','); mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources()}); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port, T = {timeout: 240000}, weather = {ok: true, code: 71, kind: 'snow', words: 'Light Snow', tempF: 27, feels: 16, wind: 18, gust: 38, cloud: 100, precip: 0.2, rise: 7.57, set: 16.98, source: 'test', ground: lying([{t: -3, snow: 3.5, rain: 0}], 0, 'snow')}, alerts = [{event: 'Winter Weather Advisory'}];
const today = JSON.stringify({at: new Date().toISOString(), city: 'Kansas City, Missouri', weather, alerts, news: [], job: job(weather, alerts, []), missing: []});
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']}); let failed = false; const res = {};
const check = (n, ok, more = '') => { res[n] = (ok ? 'ok ' : 'FAIL ') + more; if (!ok) failed = true; };
for (const g of only) {
  const page = await (await browser.newContext({viewport: {width: 1100, height: 640}})).newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security|shader|WebGLProgram|THREE.*error/i.test(m.text()) && !/youtube/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.route('**/api/kc-today', (r) => r.fulfill({contentType: 'application/json', body: today}));
  try {
    await page.goto(`${origin}/${g === 'truth' ? 'truth-ave?quality=low&' : g + '?'}sky=day`, {waitUntil: 'domcontentloaded'});
    if (g === 'truth') {
      await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, T); await page.waitForSelector('.kc-today', T); check('card', /Dig out the block/.test(await page.locator('.kc-today').innerText()), (await page.locator('.kc-today').innerText()).replace(/\n/g, ' | ')); await page.locator('.kc-today').scrollIntoViewIfNeeded(); await page.screenshot({path: `${out}/truth-card.png`, timeout: 120000});
      await page.click('#btn-start'); await page.waitForFunction(() => TruthAve.state.phase === 'running' && TruthAve.core.tick > 60, null, T); await page.waitForTimeout(9000);
      const s = await page.evaluate(() => ({grip: TruthAve.core.grip, car: TruthAve.vehicles.grip, hud: document.getElementById('hud-weather').textContent, chip: __kcSky.state.label, worn: __kcSky.lying?.worn, cover: __kcSky.lying?.cover.value, job: TruthAve.scene?.getObjectByName?.('kc-today')?.children.length}));
      check('street is snow', s.grip === 0.45 && s.car === 0.45 && /SNOW/.test(s.hud) && s.worn > 3 && /Dig out the block 0\/5/.test(s.chip), JSON.stringify(s));
    } else { await page.waitForTimeout(g === 'paseo' ? 22000 : 16000); }
    await page.screenshot({path: `${out}/${g}.png`, timeout: 120000}); check(g, errors.length === 0, errors[0] || '');
  } catch (e) { check(g, false, String(e.message).slice(0, 200) + ' | ' + (errors[0] || '')); await page.screenshot({path: `${out}/${g}-fail.png`, timeout: 60000}).catch(() => {}); }
  await page.context().close();
}
console.log(JSON.stringify(res, null, 1)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
