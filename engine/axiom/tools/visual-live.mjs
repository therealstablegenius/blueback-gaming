// Live-game screenshot gate (the lab gate is visual.mjs). Run from the repo root on Node 24:
// npm run test:visual            compare against engine/axiom/baselines-live
// npm run test:visual:update     rewrite baselines (review the PNGs before committing)
// Headless Chromium with SwiftShader, seeded Math.random, fixed wall clock and a virtual frame clock.
// Only WebGL canvases are captured (DOM HUD is hidden) so fonts do not affect the comparison.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localServer, openStore } from '../../../local.mjs';
import { MachineCore } from '../../../src/machine.ts';
import { sitePagePolicy } from '../../../src/site-assets.ts';

const update = process.argv.includes('--update');
const only = process.env.VISUAL_CASE;
const MAX_DIFF = Number(process.env.VISUAL_MAX_DIFF || 0.01); // fraction of pixels
const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..'), repo = resolve(pkg, '../..');
const baselines = resolve(pkg, 'baselines-live'), results = resolve(pkg, 'visual-output/live');
await mkdir(baselines, { recursive: true }); await mkdir(results, { recursive: true });

const PAGES = [
  { name: 'i70', path: '/casino-floor/i70.html?sky=day&wx=clear' },
  { name: 'killa-city', path: '/casino-floor/killa-city.html?sky=night&wx=clear' },
  { name: 'ozark-dive', path: '/casino-floor/ozark-dive.html' },
  { name: 'she-devil', path: '/casino-floor/she-devil.html?sky=day&wx=cloudy', click: '#sd-go' },
  { name: 'engine-smoke', path: '/casino-floor/engine-smoke.html', smoke: true },
  { name: 'engine-webgpu', path: '/casino-floor/engine-webgpu.html', smoke: true, webgpu: true },
  // Same page forced onto WebGL2 and held to the WebGPU baselines: the two backends must look the same.
  { name: 'engine-webgpu-parity', path: '/casino-floor/engine-webgpu.html?backend=webgl2', smoke: true, webgpu: true, backend: 'webgl2', baseline: 'engine-webgpu' },
];
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 720 }, { name: 'mobile', width: 390, height: 844, mobile: true }];

function determinism() {
  let seed = 731992;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  let now = 1000, queue = [], id = 0;
  performance.now = () => now;
  window.requestAnimationFrame = (fn) => { queue.push([++id, fn]); return id; };
  window.cancelAnimationFrame = (x) => { queue = queue.filter((q) => q[0] !== x); };
  window.__step = (frames) => {
    for (let i = 0; i < frames; i++) {
      now += 1000 / 30;
      for (const [, fn] of queue.splice(0)) fn(now);
    }
  };
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (/^webg(l|pu)/.test(type)) this.dataset.webgl = '1';
    return getContext.call(this, type, ...rest);
  };
}

const server = localServer(new MachineCore(openStore()), { assetsDir: resolve(repo, 'dist-casino') });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const launch = (args) => chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: [...args, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb', '--font-render-hinting=none'],
});
const browser = await launch([]);
// WebGPU runs in its own browser so these flags cannot shift the WebGL baselines. SwiftShader has to be the
// Vulkan driver for the compositor too, otherwise the device is destroyed on the first frame drawn to a canvas.
let webgpuBrowser;
const browserFor = async (page) => !page.webgpu ? browser :
  (webgpuBrowser ||= await launch(['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader']));

// waitForFunction would use the (virtual) rAF or be blocked by the page CSP, so poll with evaluate.
async function until(page, fn, timeout = 120000) {
  for (const end = Date.now() + timeout; !(await page.evaluate(fn)); await page.waitForTimeout(250)) {
    if (Date.now() > end) throw new Error('timed out waiting for ' + fn);
  }
}

async function capture(page, viewport) {
  const context = await (await browserFor(page)).newContext({ viewport, deviceScaleFactor: 1, isMobile: !!viewport.mobile, hasTouch: !!viewport.mobile, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'en-US', timezoneId: 'America/Chicago' });
  try {
    const p = await context.newPage(), errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.clock.setFixedTime(new Date('2026-06-15T17:00:00Z'));
    await p.addInitScript(determinism);
    await p.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin && url.protocol !== 'blob:' && url.protocol !== 'data:') return route.abort();
      if (url.pathname.startsWith('/api/')) return route.abort();
      if (page.smoke) {
        const headers = { 'Content-Security-Policy': sitePagePolicy('/casino-floor/index.html') };
        if (url.pathname.endsWith('/engine-smoke.html')) return route.fulfill({ headers, contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body><script type="module" src="engine-smoke.js"></script>' });
        if (url.pathname.endsWith('/engine-webgpu.html')) return route.fulfill({ headers, contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body><script type="module" src="engine-webgpu.js"></script>' });
        if (url.pathname.endsWith('/engine-webgpu.js')) return route.fulfill({ contentType: 'text/javascript', body: await readFile(resolve(pkg, 'live/webgpu-page.js')) });
        if (url.pathname.endsWith('/engine-smoke.js')) return route.fulfill({ contentType: 'text/javascript', body: await readFile(resolve(pkg, 'live/smoke-page.js')) });
        if (url.pathname.endsWith('/fixture-ktx2.glb')) return route.fulfill({ contentType: 'model/gltf-binary', body: await readFile(resolve(pkg, 'live/fixture-ktx2.glb')) });
        if (url.pathname.endsWith('/fixture-manifest/manifest.json')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ assets: { torus: { variants: { medium: { file: '../fixture-ktx2.glb', bytes: 1, textureGpuBytes: 1 } } } } }) });
      }
      return route.continue();
    });
    await p.goto(origin + page.path, { waitUntil: 'load', timeout: 120000 });
    let smoke = null;
    if (page.smoke) {
      await until(p, () => !!window.__smoke);
      smoke = await p.evaluate(() => window.__smoke);
      assert.equal(smoke.error, undefined, smoke.error);
      assert.deepEqual(smoke.violations, [], 'CSP violations');
      assert.ok(smoke.triangles > 9000 && smoke.compressed && smoke.width === 64, JSON.stringify(smoke));
      if (page.webgpu) {
        assert.equal(smoke.backend, page.backend || 'webgpu', 'wrong backend: ' + smoke.reason);
        assert.equal(smoke.lost, '', 'WebGPU device lost');
      } else {
        assert.ok(smoke.libraryCompressed, JSON.stringify(smoke));
        assert.equal(smoke.fallback, 'webgl2');
      }
    } else {
      // She Devil builds its world only once a mission is loaded.
      if (page.click) {
        await until(p, () => !!window.SheDevil);
        await p.locator(page.click).click({ timeout: 120000 });
        await until(p, () => window.SheDevil.run.phase === 'card');
      }
      // Let textures/models arrive, render a fixed number of virtual frames, settle, render again.
      for (let i = 0; i < 2; i++) {
        await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
        await p.waitForTimeout(2500);
        await p.evaluate(() => window.__step(3));
      }
    }
    const webgl = await p.evaluate(() => {
      for (const el of document.querySelectorAll('body *')) {
        const keep = el.matches('canvas[data-webgl]') || el.querySelector('canvas[data-webgl]');
        if (!keep) el.style.setProperty('visibility', 'hidden', 'important');
        else if (el.tagName === 'CANVAS') el.style.setProperty('visibility', 'visible', 'important');
      }
      return document.querySelectorAll('canvas[data-webgl]').length;
    });
    assert.ok(webgl > 0, 'no WebGL canvas');
    const shot = await p.screenshot({ timeout: 120000, caret: 'hide' });
    assert.deepEqual(errors, [], 'page errors');
    return { shot, smoke };
  } finally { await context.close(); }
}

let failed = 0;
try {
  for (const page of PAGES) for (const viewport of VIEWPORTS) {
    const id = page.name + '-' + viewport.width + 'x' + viewport.height;
    if (only && !id.startsWith(only)) continue;
    const started = Date.now();
    try {
      const { shot, smoke } = await capture(page, viewport);
      const file = resolve(baselines, (page.baseline || page.name) + '-' + viewport.width + 'x' + viewport.height + '.png'), actual = PNG.sync.read(shot);
      // A blank frame must never become (or match) a baseline.
      const colors = new Set();
      for (let i = 0; i < actual.data.length; i += 4 * 97) colors.add((actual.data[i] >> 3) + ',' + (actual.data[i + 1] >> 3) + ',' + (actual.data[i + 2] >> 3));
      assert.ok(colors.size > 8, 'frame looks blank (' + colors.size + ' colours)');
      // A parity case owns no baseline, so an update must not overwrite the one it is judged against.
      if (update && !page.baseline) { await writeFile(file, shot); console.log('updated', id, smoke ? JSON.stringify(smoke) : ''); continue; }
      assert.ok(existsSync(file), 'missing baseline; run npm run test:visual:update');
      const expected = PNG.sync.read(await readFile(file));
      assert.deepEqual([actual.width, actual.height], [expected.width, expected.height]);
      const diff = new PNG({ width: actual.width, height: actual.height });
      const ratio = pixelmatch(expected.data, actual.data, diff.data, actual.width, actual.height, { threshold: 0.1 }) / (actual.width * actual.height);
      if (ratio > MAX_DIFF) {
        await writeFile(resolve(results, id + '-actual.png'), shot);
        await writeFile(resolve(results, id + '-diff.png'), PNG.sync.write(diff));
        throw new Error((ratio * 100).toFixed(2) + '% of pixels differ (limit ' + MAX_DIFF * 100 + '%)');
      }
      console.log('pass', id, (ratio * 100).toFixed(3) + '%', ((Date.now() - started) / 1000).toFixed(1) + 's');
    } catch (error) {
      failed++; console.error('FAIL', id, error.message);
    }
  }
} finally { await browser.close(); await webgpuBrowser?.close(); server.closeAllConnections?.(); server.close(); }
process.exit(failed ? 1 : 0);
