// Browser check that a campaign video board never goes black: the module before and after, on one real board, with slow,
// failing, stalled and out-of-sight clips. Localhost only. This Chromium has no H.264, so CLIPS holds WebM copies of our clips
// (ffmpeg -i x.mp4 -t 3 -an -c:v libvpx x.webm).
// Run: npm run build:casino && BASELINE_JS=<bb-campaign.js from main> CLIPS=<dir> node deploy/test-campaign-film-visual.mjs [outdir]
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {localServer, openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = process.argv[2] || 'campaign-film-evidence'; mkdirSync(out, {recursive: true});
const js = {before: readFileSync(process.env.BASELINE_JS, 'utf8'), after: readFileSync('dist-casino/casino-floor/bb-campaign.js', 'utf8')};
const server = localServer(new MachineCore(openStore()), {assetsDir: 'dist-casino'}); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required']});
const PAGE = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#357"><script type="module">
import * as THREE from './three.module.js'; import { place, campaign } from './bb-campaign.js';
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); r.setSize(480, 360); document.body.append(r.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 4 / 3, 0.1, 300); scene.background = new THREE.Color(0x4477aa); const [b] = place(scene, camera, [{ x: 0, z: -14, kind: 'screen' }]); const face = [...campaign.screens][0], at = new THREE.Vector3(); 
const gl = r.getContext(), px = new Uint8Array(160 * 120 * 4), log = window.__log = []; window.__campaign = campaign; window.__away = false; const t0 = performance.now(); let was = '';
(function loop() { requestAnimationFrame(loop); face.getWorldPosition(at); camera.position.set(at.x, at.y, at.z + 14); camera.lookAt(at); if (window.__away) camera.rotateY(Math.PI); // in reach, but looking the other way
  r.render(scene, camera); if (window.__away || !face.material.visible) return; gl.readPixels(160, 120, 160, 120, gl.RGBA, gl.UNSIGNED_BYTE, px); let sum = 0, max = 0; for (let i = 0; i < px.length; i += 4) { const v = (px[i] + px[i + 1] + px[i + 2]) / 3; sum += v; if (v > max) max = v; }
  const m = face.material.map, show = !m ? 'plain' : m.isVideoTexture ? 'film' : 'picture', mean = sum / (px.length / 4); log.push({ t: Math.round(performance.now() - t0), show, mean: +mean.toFixed(1), file: campaign.clip?.src.split('/').pop() }); if (max < 24 && !window.__black) window.__black = r.domElement.toDataURL('image/png'); })();
</script>`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CASES = {
  normal: {}, slow: {delay: 2500}, 'opens-black': {only: 'howard-final-cut-01.mp4'}, 'all-fail': {fail: () => true}, 'some-fail': {fail: (n) => n % 2 === 0}, 'never-answers': {hang: true}, 'half-a-file': {cut: true}, 'looks-away': {away: true}, 'no-frame-callbacks': {plain: true},
};
const results = []; let failed = 0;
for (const [name, c] of Object.entries(CASES).filter(([k]) => !process.env.ONLY || process.env.ONLY.split(',').includes(k))) for (const version of ['before', 'after']) {
  const ctx = await browser.newContext({viewport: {width: 480, height: 360}, serviceWorkers: 'block'}), p = await ctx.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); let n = 0;
  if (c.plain) await p.addInitScript(() => { delete HTMLVideoElement.prototype.requestVideoFrameCallback; });
  await p.route('**/*', async (r) => { const u = new URL(r.request().url()), f = u.pathname.split('/').pop(); if (u.origin !== origin && /^http/.test(u.protocol)) return r.abort();
    if (f === 'film-check.html') return r.fulfill({contentType: 'text/html', body: PAGE}); if (f === 'bb-campaign.js') return r.fulfill({contentType: 'text/javascript', body: js[version]});
    if (f === 'pack.json') { const pack = JSON.parse(readFileSync('dist-casino/casino-floor/campaign/pack.json')); if (c.only) pack.videos = [c.only, ...pack.videos.filter((v) => v !== c.only).slice(0, 1)]; return r.fulfill({json: pack}); }
    if (!f.endsWith('.mp4')) return r.continue(); const i = n++; if (c.hang) return; if (c.delay) await wait(c.delay); if (c.fail?.(i)) return r.fulfill({status: 404, body: ''}).catch(() => {});
    const body = readFileSync(`${process.env.CLIPS}/${f.replace('.mp4', '.webm')}`); return r.fulfill({contentType: 'video/webm', body: c.cut ? body.subarray(0, body.length >> 1) : body}).catch(() => {}); });
  await p.goto(origin + '/casino-floor/film-check.html', {timeout: 60000}); await p.waitForFunction(() => window.__log?.length > 3, null, {timeout: 60000});
  if (c.away) for (let i = 0; i < 6; i++) { await p.evaluate(() => { window.__away = true; }); await wait(1300); await p.evaluate(() => { window.__away = false; }); await wait(900); } else await wait(11000);
  const {log, black} = await p.evaluate(() => ({log: window.__log, black: window.__black || null})); await ctx.close();
  const dark = log.filter((l) => l.mean < 6), r = {case: name, version, frames: log.length, darkFrames: dark.length, film: log.filter((l) => l.show === 'film').length, clips: [...new Set(log.filter((l) => l.show === 'film').map((l) => l.file))], first: log[0].show, last: log.at(-1).show, errors};
  if (black) writeFileSync(`${out}/${name}-${version}-black.png`, Buffer.from(black.split(',')[1], 'base64')); results.push(r); console.log(JSON.stringify(r));
  if (version === 'after' && (dark.length || errors.length || (!c.hang && name !== 'all-fail' && !r.film))) { failed++; console.log('FAIL', name); }
}
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
