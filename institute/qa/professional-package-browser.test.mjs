import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import test from 'node:test';
import { chromium } from '../../engine/axiom/node_modules/playwright/index.mjs';
import { siteRedirect, siteAssetPath, sitePagePolicy } from '../../src/site-assets.ts';
import { importFloor } from '../test/import-simkit-floor.mjs';
const { TECHNICAL_TRACKS } = await importFloor('simkit-technical-tracks.js');
const { HUMAN_TRACKS } = await importFloor('simkit-human-tracks.js');

const directory = resolve('dist-casino');
const tracks = { ...TECHNICAL_TRACKS, ...HUMAN_TRACKS };
const contentTypes = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const server = createServer(async (request, response) => {
  if (request.method !== 'GET') {
    response.writeHead(405).end();
    return;
  }
  const url = new URL(request.url, 'http://127.0.0.1');
  const redirect = siteRedirect(url.pathname, url.search);
  if (redirect) {
    response.writeHead(307, { location: redirect }).end();
    return;
  }
  const route = siteAssetPath(url.pathname);
  const file = resolve(join(directory, route));
  if (!file.startsWith(directory + sep)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(file);
    const headers = { 'content-type': contentTypes[extname(file)] ?? 'application/octet-stream' };
    const policy = sitePagePolicy(route);
    if (policy) headers['content-security-policy'] = policy;
    response.writeHead(200, headers).end(data);
  } catch {
    response.writeHead(404).end();
  }
});

async function waitText(page, selector, pattern) {
  await page.waitForFunction(({ selector, source }) =>
    new RegExp(source).test(document.querySelector(selector)?.textContent ?? ''),
  { selector, source: pattern.source });
}

async function downloadJSON(page, selector) {
  const wait = page.waitForEvent('download');
  await page.locator(selector).click();
  const download = await wait;
  assert.match(download.suggestedFilename(), /\.json$/);
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

test('both viewports exercise the built assessment and paper ledger', { timeout: 120000 }, async t => {
  await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
  t.after(() => new Promise(resolveClose => server.close(resolveClose)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
  t.after(() => browser.close());

  for (const mobile of [false, true]) {
    await t.test(mobile ? 'touch-emulated portrait' : 'desktop keyboard', async () => {
      const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
        isMobile: mobile, hasTouch: mobile, acceptDownloads: true, serviceWorkers: 'block'
      });
      try {
        const errors = [];
        const nonlocal = [];
        const nonGet = [];
        const missingAssets = [];
        await context.route('**/*', route => {
          const request = route.request();
          if (!request.url().startsWith(origin + '/')) {
            nonlocal.push(request.url());
            return route.abort();
          }
          if (request.method() !== 'GET') {
            nonGet.push(request.method());
            return route.abort();
          }
          return route.continue();
        });
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', response => {
          if (response.status() >= 400 && /\.(?:html|js|css)(?:\?|$)/.test(response.url())) {
            missingAssets.push(response.url());
          }
        });
        const activate = async selector => {
          const control = page.locator(selector);
          if (mobile) await control.tap();
          else {
            await control.focus();
            await page.keyboard.press('Enter');
          }
        };

        await page.goto(origin + '/flight-school');
        await page.waitForFunction(() => typeof document.querySelector('#platform').onchange === 'function');
        await page.locator('#platform').selectOption('specialty');
        await page.waitForURL('**/casino-floor/specialty-school.html');
        await page.waitForSelector('#track option', { state: 'attached' });
        assert.equal(await page.locator('#track option').count(), 17);

        for (const [key, track] of Object.entries(tracks)) {
          await page.locator('#track').selectOption(key);
          assert.equal(await page.locator('#track-name').textContent(), track.name);
          assert.equal(await page.locator('#lesson-select option').count(), track.steps.length);
        }

        const [key, track] = Object.entries(tracks)[0];
        const step = track.steps[0];
        await page.locator('#track').selectOption(key);
        await page.locator('#mode').selectOption('challenge');
        assert.equal(await page.locator('#lesson').isVisible(), false);
        await page.locator('#choices input[value="' + ((step.answer + 1) % step.choices.length) + '"]').check();
        await activate('#submit');
        assert.equal(await page.locator('#submit').isDisabled(), true);
        assert.equal(await page.locator('#accuracy').textContent(), '0%');
        assert.equal(await page.locator('#brier').textContent(), '0.423');
        await activate('#review');
        await page.locator('#choices input[value="' + step.answer + '"]').check();
        await activate('#review-submit');
        await waitText(page, '#review-status', /Review complete/);
        const practice = await downloadJSON(page, '#export-json');
        assert.equal(practice.educationalOnly, true);
        assert.equal(practice.meta.result.answered, 1);
        assert.equal(practice.meta.result.reviewed, 1);
        assert.equal(practice.meta.result.hits, 0);
        assert.equal(practice.meta.result.records[0].confidence, 0.65);
        assert.ok(Math.abs(practice.meta.result.brier - 0.4225) < 1e-12);

        await page.getByRole('link', { name: 'Blockchain lab' }).click();
        await page.waitForURL('**/casino-floor/blockchain-school.html');
        await waitText(page, '#integrity', /^Verified/);
        const ledgerStyle = await page.locator('#chain').evaluate(element => getComputedStyle(element).display);
        assert.equal(ledgerStyle, 'grid', 'the ledger stylesheet must apply under its production CSP');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'ledger must stay within the viewport');
        await page.locator('#mode').selectOption('authority');
        await activate('#buy');
        assert.equal(await page.locator('#pending tr').count(), 1);
        await activate('#commit');
        await waitText(page, '#alert', /paper orders settled/);
        assert.equal(await page.locator('.ledger-block').count(), 2);
        const ledger = await downloadJSON(page, '#json');
        assert.equal(ledger.meta.fictional, true);
        assert.equal(ledger.meta.verification.valid, true);
        assert.equal(ledger.meta.balance.units, 10);
        assert.equal(ledger.meta.pending.length, 0);

        await activate('#tamper');
        await waitText(page, '#integrity', /^INVALID/);
        assert.equal(await page.locator('#buy').isDisabled(), true);
        await activate('#restore');
        await waitText(page, '#integrity', /^Verified/);
        const restored = await downloadJSON(page, '#json');
        assert.deepEqual(restored.meta.balance, ledger.meta.balance);
        assert.deepEqual(restored.meta.chain, ledger.meta.chain);
        await activate('#reset');
        await waitText(page, '#alert', /Fresh fictional account/);
        assert.equal(await page.locator('.ledger-block').count(), 1);

        const state = await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length, cookies: document.cookie }));
        assert.deepEqual(state, { local: 0, session: 0, cookies: '' });
        assert.deepEqual(nonlocal, []);
        assert.deepEqual(nonGet, []);
        assert.deepEqual(missingAssets, []);
        assert.deepEqual(errors, []);
        console.log('PROFESSIONAL_QA', JSON.stringify({ mobile, tracks: 17, decisions: Object.values(tracks).reduce((n, v) => n + v.steps.length, 0),
          package: 'casino build over loopback', exports: 3, externalRequests: 0, nonGetRequests: 0,
          deviceAudio: 'unmeasured', threeDimensionalCompliance: 'assessment and ledger are two-dimensional' }));
      } finally {
        await context.close();
      }
    });
  }
});
