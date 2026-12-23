// Run after build:casino. An optional I70_BASELINE_JS repeats the same test on
// the original input code, served in the identical locally built game.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = localServer(new MachineCore(openStore()), { assetsDir: resolve('dist-casino') });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
const fallback = process.env.I70_BASELINE_JS ? await readFile(process.env.I70_BASELINE_JS) : null;
const output = resolve(process.env.EVIDENCE_DIR || 'i70-control-evidence');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const report = [];
try {
  for (const profile of [
    { name: 'desktop', width: 1280, height: 720, touch: false },
    { name: 'phone', width: 390, height: 844, touch: true },
  ]) {
    for (const baseline of fallback ? [true, false] : [false]) {
      const context = await browser.newContext({
        viewport: { width: profile.width, height: profile.height },
        deviceScaleFactor: 1,
        hasTouch: profile.touch,
        isMobile: profile.touch,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      });
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await context.routeWebSocket('**/*', (socket) => socket.close());
        await context.route('**/*', (route) => {
          const url = new URL(route.request().url());
          if (url.origin !== origin || url.pathname.startsWith('/api/') || route.request().method() !== 'GET') return route.abort();
          if (baseline && url.pathname.endsWith('/i70.js')) {
            return route.fulfill({ status: 200, contentType: 'text/javascript', body: fallback });
          }
          return route.continue();
        });
        await context.addInitScript(() => {
          let seed = 1970;
          Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        });
        const start = performance.now();
        await page.goto(origin + '/casino-floor/i70.html?wx=clear&quality=low' + (profile.touch ? '&touch=1' : ''));
        await page.waitForFunction(() => !!window.I70);
        const readyMs = Math.round(performance.now() - start);
        await page.locator('[data-mode="open"]').click();
        await page.locator('#i70-go').click();
        await page.waitForFunction(() => I70.st.phase === 'drive');
        const result = await page.evaluate(({ touch }) => {
          const sim = I70.st;
          const key = (type, code, init = {}) => document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true, ...init }));
          const pointer = (target, type, pointerId, button = 0) => target.dispatchEvent(new PointerEvent(type, {
            pointerId, pointerType: 'touch', button, bubbles: true, cancelable: true,
          }));
          const gas = document.getElementById('t-gas');
          const press = () => touch ? pointer(gas, 'pointerdown', 3) : key('keydown', 'KeyW');
          const release = () => touch ? pointer(gas, 'pointerup', 3) : key('keyup', 'KeyW');
          const sample = () => { sim.v = 0; I70.step(1 / 60); return sim.v; };
          const windowBlur = () => window.dispatchEvent(new Event('blur'));
          press();
          const acceleration = sample();
          windowBlur();
          const afterBlur = sample();
          if (!touch) key('keydown', 'KeyW', { repeat: true });
          const repeatAfterBlur = sample();
          release();
          press();
          window.dispatchEvent(new Event('pagehide'));
          const afterPageHide = sample();
          release();
          press();
          Object.defineProperty(document, 'hidden', { configurable: true, value: true });
          document.dispatchEvent(new Event('visibilitychange'));
          delete document.hidden;
          const afterHidden = sample();
          release();
          press();
          key('keydown', 'KeyP');
          const paused = sim.phase;
          key('keydown', 'KeyP', { repeat: true });
          const repeatedPause = sim.phase;
          if (sim.phase === 'paused') key('keydown', 'KeyP');
          const afterResume = sample();
          release();
          const released = sample();
          let tracked = null;
          if (touch) {
            pointer(gas, 'pointerdown', 5);
            pointer(gas, 'pointerdown', 6);
            pointer(window, 'pointerup', 5);
            const secondStillHeld = sample();
            pointer(window, 'pointercancel', 6);
            const afterCancel = sample();
            pointer(gas, 'pointerdown', 8, 2);
            const secondaryButton = sample();
            tracked = { secondStillHeld, afterCancel, secondaryButton };
            pointer(gas, 'pointerleave', 8);
          }
          const canvas = document.querySelector('canvas');
          const gl = canvas?.getContext('webgl2');
          const info = gl?.getExtension('WEBGL_debug_renderer_info');
          return {
            acceleration, afterBlur, repeatAfterBlur, afterPageHide, afterHidden, paused,
            repeatedPause, afterResume, released, tracked,
            renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
            buffer: [canvas?.width, canvas?.height],
          };
        }, profile);
        const phase = baseline ? 'before' : 'after';
        // Capture the dashboard after a focus-loss event, with the same car, route and weather.
        await page.screenshot({ path: resolve(output, phase + '-' + profile.name + '.jpg'), type: 'jpeg', quality: 82, timeout: 35000 });
        assert.deepEqual(errors, []);
        assert.ok(result.acceleration > 0 && result.released === 0);
        if (baseline) {
          assert.ok(result.afterBlur > 0 && result.afterPageHide > 0 && result.afterHidden > 0, 'baseline reproduces the lost release');
          assert.equal(result.repeatedPause, 'drive');
        } else {
          for (const key of ['afterBlur', 'repeatAfterBlur', 'afterPageHide', 'afterHidden', 'afterResume']) assert.equal(result[key], 0, key);
          assert.equal(result.paused, 'paused');
          assert.equal(result.repeatedPause, 'paused');
          if (profile.touch) {
            assert.ok(result.tracked.secondStillHeld > 0);
            assert.equal(result.tracked.afterCancel, 0);
            assert.equal(result.tracked.secondaryButton, 0);
          }
        }
        const frameIntervalsMs = process.env.I70_SAMPLE_FRAMES === '1' ? await page.evaluate(() => new Promise((done) => {
          const intervals = [];
          let previous;
          function sample(time) {
            if (previous !== undefined) intervals.push(Number((time - previous).toFixed(2)));
            previous = time;
            if (intervals.length < 40) requestAnimationFrame(sample);
            else done(intervals.slice(5));
          }
          requestAnimationFrame(sample);
        })) : undefined;
        report.push({ profile, phase, readyMs, ...result, frameIntervalsMs });
        console.log(JSON.stringify(report.at(-1)));
      } finally {
        await context.close();
      }
    }
  }
  await writeFile(resolve(output, 'control-results.json'), JSON.stringify({ chromium: browser.version(), report }, null, 2) + '\n');
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
