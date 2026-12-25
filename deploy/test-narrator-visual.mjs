// The narrator inside the real games, in a real browser, with the site's own security rules on. What does each one say in its first minute?
// Run: npm run build:casino && ONLY=paseo,gate70 CHROME_PATH=... node deploy/test-narrator-visual.mjs
import {chromium} from 'playwright';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {said} from './narrate-lines.mjs';
const all = said(), only = (process.env.ONLY || 'paseo,she-devil,gate70,black-salt,ales-circle,i70,heist,crossing,underground,truth-ave,diesel,prospect,howard-mall,river-run,sunken-town,queen').split(',');
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino'}); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required']}); let bad = 0;
for (const g of only) {
  const page = await (await browser.newContext({viewport: {width: 900, height: 560}, serviceWorkers: 'block'})).newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security/.test(m.text())) errors.push(m.text().slice(0, 200)); }); await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort());
  try {
    await page.goto(`${origin}/casino-floor/${g}.html?quality=low`, {waitUntil: 'load', timeout: 120000}); await page.waitForFunction(() => window.BBNarrator?.have.size > 100, null, {timeout: 60000}); await page.waitForTimeout(2500); await page.evaluate(() => { const n = BBNarrator; n.el.playbackRate = n.el.defaultPlaybackRate = 6; });
    // go in the way a player would: the biggest button, then whatever comes up
    for (let i = 0; i < 9; i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button, .btn, a.go')].filter((e) => !e.disabled && e.getClientRects().length && !e.matches('.bb-say') && !/leave|quit|exit|sound|voice|back|causeway|camera|off|share|sign|chat|close/i.test(e.textContent)); (b.find((e) => /start|play|go|enter|begin|drive|ride|open|next|on\b/i.test(e.textContent + e.id + e.className)) || b[0])?.click(); }).catch(() => {}); await page.mouse.click(450, 300).catch(() => {}); await page.keyboard.press('KeyW').catch(() => {}); await page.waitForTimeout(2500); }
    const r = await page.evaluate(() => ({log: BBNarrator.log, failed: BBNarrator.failed, have: BBNarrator.have.size, button: !!document.querySelector('.bb-say')})); const text = r.log.map((n) => all.get(n)?.text || n); if (errors.length || r.failed) bad++; console.log(`${g}: ${text.length} spoken, ${r.failed} failed${r.button ? '' : ', no button'}${errors.length ? ' ERRORS ' + errors[0] : ''}\n   ${text.slice(0, 4).map((t) => t.slice(0, 80)).join('\n   ')}`);
  } catch (e) { bad++; console.log(`${g}: ${String(e.message).slice(0, 160)} ${errors[0] || ''}`); } await page.context().close();
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
