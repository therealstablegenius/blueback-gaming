// Standalone local-only browser smoke (requires Playwright and Chromium).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep) || request.method !== 'GET') return response.writeHead(404).end();
  try {
    const data = await readFile(file);
    response.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    response.end(data);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [device, opts] of [
    ['desktop', { viewport: { width: 1100, height: 760 } }],
    ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }]
  ]) {
    const context = await browser.newContext({ ...opts, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      if (!route.request().url().startsWith(base + '/')) { external.push(route.request().url()); return route.abort(); }
      return route.continue();
    });
    await page.goto(base + '/reserve/federal-highway-waterways/index.html');
    await page.locator('#status').filter({hasText:/Ready/}).waitFor();
    assert.equal(await page.locator('canvas').count(), 1);
    assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), device === 'mobile' ? 'true' : 'false');
    await page.locator('#pause').click();
    assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), device === 'mobile' ? 'false' : 'true');
    await page.locator('#reset').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    const pausedBeforeLoss = await page.locator('#pause').getAttribute('aria-pressed');
    const injected = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2');
      const extension = gl?.getExtension('WEBGL_lose_context');
      if (!extension) return false;
      window.__restoreTestContext = () => extension.restoreContext();
      extension.loseContext();
      return true;
    });
    assert.equal(injected, true);
    await page.locator('#status').filter({hasText:/Graphics temporarily unavailable/}).waitFor();
    assert.ok(await page.locator('#pause').isDisabled());
    await page.evaluate(() => window.__restoreTestContext());
    await page.locator('#status').filter({hasText:/Ready/}).waitFor();
    assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), pausedBeforeLoss);
    assert.equal(await page.locator('#pause').isDisabled(), false);

    if (process.env.SCREENSHOTS) await page.screenshot({path: process.env.SCREENSHOTS + '/' + device + '.png'});
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log(device + ': canvas, pause/play, reset, reduced motion, context loss/restoration, no overflow, no page errors/external requests: passed');
    await context.close();
  }
} finally { await browser?.close(); server.close(); }
