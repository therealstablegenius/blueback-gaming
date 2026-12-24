/**
 * Visual regression gate. Renders fixed views of the lab, compares them with baselines/, and exits 1 on a visible change.
 *   npm run visual            compare
 *   npm run visual:update     accept the current look as the new baseline (review the images in the PR)
 * It also renders deliberately broken frames and fails if the gate would let them through.
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(root, 'dist'), base = join(root, 'baselines'), out = join(root, 'visual-output'), updating = process.argv.includes('--update');
const LIMIT = .005; // share of pixels allowed to differ
const CASES = [['road', 'high'], ['figure', 'high'], ['feet', 'high'], ['sign', 'high'], ['street', 'high'], ['figure', 'medium'], ['figure', 'low'], ['road', 'low']].map(([shot, tier]) => ({ shot, tier, name: `${shot}-${tier}`, w: 960, h: 540 }));
CASES.push({ shot: 'figure', tier: 'low', name: 'figure-phone', w: 390, h: 844 });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const server = createServer(async (q, r) => {
  const p = normalize(join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')));
  if (!p.startsWith(dist + sep) || !existsSync(p)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(p));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] });
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true }); await mkdir(base, { recursive: true });

async function capture(c, extra = '') {
  const page = await browser.newPage({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1 }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/fonts\.g/.test(m.text() + m.location().url) && errors.push(m.text()));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto(`${origin}/?shot=${c.shot}&quality=${c.tier}${extra}`);
  await page.waitForFunction(() => window.axiomReady || window.axiomError, null, { timeout: 180000 });
  const png = PNG.sync.read(await page.screenshot({ timeout: 120000 })), state = await page.evaluate(() => JSON.parse(render_game_to_text()));
  await page.close();
  if (errors.length) throw Error(`${c.name}: ${errors.join(' | ')}`);
  return { png, state };
}
function compare(a, b) {
  if (a.width !== b.width || a.height !== b.height) return { ratio: 1, tone: 1, diff: b };
  const diff = new PNG({ width: a.width, height: a.height });
  // Pixel share catches local damage; mean brightness catches a uniform shift too small to trip any one pixel.
  const mean = (p) => { let s = 0; for (let i = 0; i < p.data.length; i += 4) s += .2126 * p.data[i] + .7152 * p.data[i + 1] + .0722 * p.data[i + 2]; return s / (p.width * p.height) / 255; };
  return { ratio: pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: .1 }) / (a.width * a.height), tone: Math.abs(mean(a) - mean(b)), diff };
}
const bad = (r) => r.ratio > LIMIT || r.tone > .008;
const report = []; let failed = false;
try {
  for (const c of CASES) {
    const { png, state } = await capture(c), file = join(base, c.name + '.png');
    await writeFile(join(out, c.name + '.png'), PNG.sync.write(png));
    const row = { view: c.name, draws: state.info.drawCalls ?? state.info.calls, triangles: state.info.triangles, textureMB: +(state.assets.textureGpuBytes / 1048576).toFixed(1) };
    if (updating) { await writeFile(file, PNG.sync.write(png, { deflateLevel: 9 })); row.result = 'saved'; }
    else if (!existsSync(file)) { row.result = 'NO BASELINE'; failed = true; }
    else { const r = compare(PNG.sync.read(await readFile(file)), png); row.changed = (r.ratio * 100).toFixed(3) + '%'; row.tone = r.tone.toFixed(4); row.result = bad(r) ? 'FAIL' : 'pass'; if (bad(r)) { failed = true; await writeFile(join(out, c.name + '.diff.png'), PNG.sync.write(r.diff)); } }
    report.push(row);
  }
  for (const fault of ['untextured', 'dark']) {
    const c = CASES[1], r = compare(PNG.sync.read(await readFile(join(base, c.name + '.png'))), (await capture(c, '&fault=' + fault)).png), caught = bad(r);
    report.push({ view: `self-check: ${fault}`, changed: (r.ratio * 100).toFixed(3) + '%', tone: r.tone.toFixed(4), result: caught ? 'caught' : 'MISSED' }); if (!caught) failed = true;
  }
} finally { await browser.close(); server.close(); }
await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 1)); console.table(report);
if (failed) { console.error('Visual gate failed. See engine/axiom/visual-output.'); process.exit(1); }
