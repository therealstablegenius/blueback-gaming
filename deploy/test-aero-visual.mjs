// Browser check: the space-program garage inside each game, offline, on the test city.
// Run: npm run build:casino && CHROME_PATH=... node deploy/test-aero-visual.mjs [outdir]   (ONLY=paseo,i70,... to pick)
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out = process.argv[2] || 'aero-shots', only = (process.env.ONLY || '').split(',').filter(Boolean); mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources()}); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']}), results = {}; let failed = false;
const note = (k, ok, more = '') => { results[k] = (ok ? 'ok ' : 'FAIL ') + more; if (!ok) failed = true; };
async function game(name, path, play) {
  if (only.length && !only.includes(name)) return; const ctx = await browser.newContext({viewport: {width: 1100, height: 640}}), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(150000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security|WebGLProgram|shader error/i.test(m.text())) errors.push(m.text().slice(0, 300)); }); await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => r.abort());
  try { await page.goto(origin + path, {waitUntil: 'domcontentloaded'}); await play(page, (n = '') => page.screenshot({path: `${out}/${name}${n}.png`, timeout: 150000}), ctx); note(name, errors.length === 0, errors.slice(0, 2).join(' / ')); } catch (e) { note(name, false, String(e.message).slice(0, 300) + ' | ' + errors.slice(0, 2).join(' / ')); await page.screenshot({path: `${out}/${name}-fail.png`, timeout: 150000}).catch(() => {}); } await ctx.close();
}
export {game, note, browser, server, results}; await import('./test-aero-plays.mjs').then((m) => (process.env.ROOMS ? m.rooms : m.default)(game, note));
await browser.close(); server.close(); console.log(results); process.exit(failed ? 1 : 0);
