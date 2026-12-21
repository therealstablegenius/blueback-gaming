// Real-browser smoke test for bluebackgaming.com: opens each game in Chromium (software WebGL), checks that its
// styles and modules loaded, that it starts, and that nothing throws. Catches what HTTP checks cannot
// (a page that returns 200 but renders unstyled or never boots).
// Run: node deploy/smoke.mjs   (needs `playwright` + a Chromium: npx playwright install chromium)
import { writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.MONITOR_BASE || 'https://bluebackgaming.com';
const results = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
mkdirSync('smoke-shots', { recursive: true });

async function scenario(name, path, steps) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage();
  const errors = [], failed = [], foreign = [];
  // our errors fail the check; errors thrown from someone else's script (browser/extension/embed) are reported as warnings
  const host = new URL(BASE).host;
  page.on('pageerror', (e) => { const st = String(e.stack || ''), first = (st.match(/https?:\/\/[^/\s)]+/) || [''])[0]; const ours = !first || first.includes(host); (ours ? errors : foreign).push(String(e.message || e).slice(0, 160) + (first ? ' @ ' + first : '')); });
  page.on('response', (r) => { const u = new URL(r.url()); if (u.host === new URL(BASE).host && r.status() >= 400 && /\.(js|css|mjs)$/.test(u.pathname)) failed.push(`${r.status()} ${u.pathname}`); });
  const t0 = Date.now(); let ok = true, why = '';
  try {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
    why = (await steps(page)) || 'ok';
  } catch (e) { ok = false; why = String(e.message || e).split('\n')[0].slice(0, 180); }
  if (failed.length) { ok = false; why = `asset failed: ${failed.slice(0, 3).join(', ')}`; }
  if (errors.length) { ok = false; why = `page error: ${errors[0]}`; }
  const shot = `smoke-shots/${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
  await page.screenshot({ path: shot }).catch(() => {});
  if (ok && foreign.length) why += ` (third-party warning: ${foreign[0]})`;
  results.push({ name, path, ok, why, ms: Date.now() - t0, url: page.url() });
  await ctx.close();
}
const styled = (page, sel, prop, notValue) => page.waitForFunction(([s, p, n]) => { const el = document.querySelector(s); return el && getComputedStyle(el)[p] !== n; }, [sel, prop, notValue], { timeout: 20000 });

await scenario('Truth Ave (short URL)', '/truth-ave', async (page) => {
  await page.waitForURL(/\/casino-floor\/truth-ave\.html/, { timeout: 15000 });
  await styled(page, '#tv-stage', 'position', 'static'); // truth-ave.css applied
  await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, { timeout: 90000 });
  await page.click('#btn-start');
  await page.waitForFunction(() => TruthAve.state.phase === 'running', null, { timeout: 15000 });
  await page.waitForTimeout(2500);
  const s = await page.evaluate(() => ({ phase: TruthAve.state.phase, tick: TruthAve.core.tick }));
  if (!(s.tick > 0)) throw Error('physics never ticked');
  return `running, ${s.tick} physics ticks`;
});
await scenario('Werewolf in London (short URL)', '/london', async (page) => {
  await page.waitForURL(/city=ldn/, { timeout: 15000 });
  const t = Date.now(); await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, { timeout: 90000 });
  const mapped = ((Date.now() - t) / 1000).toFixed(1);
  await page.click('#btn-start');
  await page.waitForFunction(() => TruthAve.state.phase === 'running' && TruthAve.core.tick > 0, null, { timeout: 20000 });
  const s = await page.evaluate(() => ({ city: TruthAve.city, map: TruthAve.atlas.osmStatus }));
  if (s.city !== 'ldn') throw Error('not London');
  return `running, mapped in ${mapped} s (${s.map} map)`;
});
await scenario('Killa City Arena (short URL)', '/killa-city', async (page) => {
  await page.waitForURL(/\/casino-floor\/killa-city\.html/, { timeout: 15000 });
  await styled(page, '.kc-screen', 'position', 'static'); // killa-city.css applied
  await page.waitForFunction(() => !!window.KillaCity, null, { timeout: 60000 });
  await page.click('#btn-deploy-solo');
  await page.waitForFunction(() => KillaCity.state.wave >= 1 && KillaCity.combat.alive > 0, null, { timeout: 20000 });
  return `solo wave ${await page.evaluate(() => KillaCity.state.wave)} with ${await page.evaluate(() => KillaCity.combat.alive)} hostiles`;
});
await scenario('First minute: solo table with no account', '/room?game=blackjack', async (page) => {
  const t = Date.now();
  await page.click('#solo-table', { timeout: 15000 });
  await page.waitForSelector('#room-play:not([hidden])', { timeout: 10000 });
  const seats = await page.innerText('#seats');
  if (!/AI house/.test(seats)) throw Error('house seat not labeled AI');
  return `seated vs Ezmerelda (AI) in ${((Date.now() - t) / 1000).toFixed(1)} s, no sign-in`;
});
await scenario('Casino floor hallway', '/casino-floor/#/hallway', async (page) => {
  await page.waitForSelector('nav.arcade a', { timeout: 30000 });
  const n = await page.$$eval('nav.arcade a', (a) => a.length);
  if (n < 10) throw Error(`only ${n} doors`);
  return `${n} doors`;
});
await scenario('3D world (walk)', '/casino-floor/#/walk', async (page) => {
  await page.waitForFunction(() => window.Axiom0Walk && Axiom0Walk.debug && Axiom0Walk.debug.renderer, null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  const calls = await page.evaluate(() => { const d = Axiom0Walk.debug; d.renderer.render(d.scene, d.camera); return d.renderer.info.render.calls; });
  if (!(calls > 50)) throw Error(`scene nearly empty (${calls} draw calls)`);
  return `${calls} draw calls`;
});
await browser.close();

const bad = results.filter((r) => !r.ok);
let md = `## ${bad.length ? '🔴' : '🟢'} Real-browser smoke — ${results.length - bad.length}/${results.length} checks pass\n\n| Game | Result | Time |\n|---|---|---|\n`;
md += results.map((r) => `| ${r.name} | ${r.ok ? '✅' : '❌'} ${r.why} | ${(r.ms / 1000).toFixed(1)} s |`).join('\n') + '\n';
if (bad.length) md = md.replace('\n\n|', `\n\n### Failing\n${bad.map((r) => `- **${r.name}** — ${r.why}`).join('\n')}\n\n|`);
writeFileSync('smoke-report.md', md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(md);
process.exit(bad.length ? 1 : 0);
