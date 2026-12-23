// Start with npm run build:casino. Use BASELINE_DIR for the four original root
// assets, and CHROMIUM_EXECUTABLE_PATH for a locally installed Chromium.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { BASELINE_DIR, CHROMIUM_EXECUTABLE_PATH } = process.env;
const evidence = resolve(process.env.EVIDENCE_DIR || 'cabinet-practice-evidence');
const sourceAssets = new Set(['cabinet.html', 'app.js', 'styles.css', 'stage.css']);
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROMIUM_EXECUTABLE_PATH,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const report = [];
try {
  for (const [profile, width, height, mobile] of [
    ['desktop', 1280, 720, false], ['touch', 390, 844, true], ['compact', 320, 568, true],
  ]) {
    if (process.env.PROFILE && process.env.PROFILE !== profile) continue;
    for (const phase of BASELINE_DIR ? ['before', 'after'] : ['after']) {
      const server = localServer(new MachineCore(openStore()), { assetsDir: resolve('dist-casino') });
      await new Promise((done) => server.listen(0, '127.0.0.1', done));
      const origin = 'http://127.0.0.1:' + server.address().port;
      const ctx = await browser.newContext({
        viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
        reducedMotion: mobile ? 'reduce' : 'no-preference', serviceWorkers: 'block',
      });
      try {
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await ctx.routeWebSocket('**/*', (ws) => ws.close());
        await ctx.route('**/*', (route) => {
          const url = new URL(route.request().url());
          if (url.origin !== origin) return route.abort();
          const file = basename(url.pathname === '/cabinet' ? '/cabinet.html' : url.pathname);
          if (phase !== 'before' || !sourceAssets.has(file)) return route.continue();
          const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript';
          return route.fulfill({ path: resolve(BASELINE_DIR, file), contentType: type });
        });
        const start = performance.now();
        await page.goto(origin + '/cabinet?mode=classic', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.body.classList.contains('focused') &&
          !document.querySelector('#spin-button').disabled);
        const readyMs = Math.round(performance.now() - start);
        const frameIntervalsMs = await page.evaluate(() => new Promise((done) => {
          const intervals = [];
          let previous;
          function collect(now) {
            if (previous !== undefined) intervals.push(Number((now - previous).toFixed(2)));
            previous = now;
            if (intervals.length < 35) requestAnimationFrame(collect);
            else done(intervals.slice(5));
          }
          requestAnimationFrame(collect);
        }));
        const receipt = page.locator('.spin-receipt');
        const spin = page.locator('#spin-button');
        const status = page.locator('#spin-status');
        const visibleBeforeSpin = await receipt.isVisible();
        const practiceVisible = await page.locator('#cabinet-practice').isVisible();
        const screenshot = (state) => page.screenshot({
          path: resolve(evidence, [phase, profile, state].join('-') + '.jpg'), type: 'jpeg', quality: 83,
        });
        await screenshot('ready');
        const spinReply = page.waitForResponse((r) => new URL(r.url()).pathname === '/spin' && r.request().method() === 'POST');
        if (mobile) await spin.tap();
        else await spin.press('Enter');
        const response = await spinReply;
        assert.equal(response.status(), 200);
        const result = await response.json();
        await page.waitForFunction(() => !document.querySelector('#spin-button').disabled &&
          document.querySelector('#receipt-kind').textContent !== 'No spin recorded');
        const fields = await Promise.all(['cost', 'return', 'net'].map(
          (name) => page.locator('#receipt-' + name).innerText(),
        ));
        const returned = result.totalAward ?? result.totalWin;
        const net = returned - result.totalBet;
        const number = (value) => Number(value.replaceAll(',', '').replace('−', '-'));
        assert.deepEqual(fields.map(number), [result.totalBet, returned, net]);
        assert.equal(await status.getAttribute('role'), 'status');
        const dims = await page.evaluate(() => {
          const element = (selector) => document.querySelector(selector);
          const rect = (selector) => {
            const r = element(selector)?.getBoundingClientRect();
            return r && { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), width: Math.round(r.width), height: Math.round(r.height) };
          };
          const gl = document.querySelector('.stage canvas')?.getContext('webgl2');
          const debug = gl?.getExtension('WEBGL_debug_renderer_info');
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            viewport: [innerWidth, innerHeight], spin: rect('#spin-button'),
            receipt: rect('.spin-receipt'), practice: rect('#cabinet-practice'),
            renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
            rendererActive: document.body.classList.contains('rendered'),
          };
        });
        const statusText = await status.innerText();
        assert.equal(await page.locator('#focus').getAttribute('aria-pressed'), 'true');
        assert.deepEqual(errors, []);
        assert.ok(!dims.overflow);
        if (phase === 'before') {
          assert.equal(visibleBeforeSpin, false);
          assert.equal(dims.receipt.height, 0);
          assert.ok(!await page.locator('.demo-label').isVisible());
        } else {
          assert.ok(visibleBeforeSpin && practiceVisible);
          assert.match(await receipt.ariaSnapshot(), /Last completed spin/);
          assert.equal(await spin.getAttribute('aria-describedby'), 'cabinet-practice');
          assert.match(statusText, /wagered, .* returned, .* net demo credits/);
          assert.ok(dims.receipt.bottom <= dims.spin.top, 'receipt does not overlap action');
          assert.ok(dims.spin.width >= 44 && dims.spin.height >= 44);
          assert.ok(dims.spin.bottom <= height, 'the entire spin button fits in the initial viewport');
          assert.ok(await receipt.isVisible());
        }
        await screenshot('result');
        const row = { phase, profile, readyMs, visibleBeforeSpin, practiceVisible, ...dims, settled: fields.map(number), status: statusText, frameIntervalsMs, errors };
        report.push(row);
        console.log(JSON.stringify(row));
        if (phase === 'after') {
          // Switch variants using the existing control. Clearing the receipt must
          // leave the play-credit disclosure in place.
          await page.getByRole('combobox', { name: 'Switch machine' }).selectOption('five');
          await page.waitForFunction(() => document.querySelector('#receipt-kind').textContent === 'No spin recorded');
          assert.ok(await receipt.isVisible() && await page.locator('#cabinet-practice').isVisible());
          await page.locator('#focus').click();
          assert.ok(await receipt.isVisible() && await page.locator('.demo-label').isVisible());
        }
      } finally {
        await ctx.close();
        await new Promise((done) => server.close(done));
      }
    }
  }
  await writeFile(resolve(evidence, 'receipt-results.json'), JSON.stringify({ chromium: browser.version(), report }, null, 2) + '\n');
} finally {
  await browser.close();
}
