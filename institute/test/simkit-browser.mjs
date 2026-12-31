// Requires npm run build:casino and an installed Playwright Chromium.
// Set CHROMIUM_PATH for a separately installed browser.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { assetType, siteAssetPath, sitePagePolicy, siteRedirect } from '../../src/site-assets.ts';

const root = resolve(process.env.SIMKIT_ASSET_DIR || 'dist-casino');
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const redirect = siteRedirect(url.pathname, url.search);
    if (redirect) return res.writeHead(302, { location: redirect }).end();
    const assetsPath = siteAssetPath(url.pathname);
    const filename = resolve(root, '.' + assetsPath);
    assert.ok(filename.startsWith(root + sep));
    const policy = sitePagePolicy(assetsPath);
    const headers = { 'content-type': assetType(assetsPath, null) || 'application/octet-stream' };
    if (policy) headers['content-security-policy'] = policy;
    const bytes = await readFile(filename);
    res.writeHead(200, headers).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;

async function downloadJson(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()]);
  const stream = await file.createReadStream();
  const parts = [];
  for await (const part of stream) parts.push(part);
  return JSON.parse(Buffer.concat(parts).toString());
}

async function runAircraft(mobile) {
  const context = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 800 } });
  try {
    const remote = [];
    await context.route('**/*', route => {
      if (route.request().url().startsWith(origin + '/')) return route.continue();
      remote.push(route.request().url());
      return route.abort();
    });
    await context.addInitScript(() => {
      window.simKitDraws = 0;
      for (const method of ['drawArrays', 'drawElements']) {
        const original = WebGL2RenderingContext.prototype[method];
        WebGL2RenderingContext.prototype[method] = function (...args) {
          if (!this.isContextLost()) window.simKitDraws++;
          return original.apply(this, args);
        };
      }
    });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', error => problems.push(error.message));
    page.on('response', res => {
      if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) problems.push(res.status() + ' ' + res.url());
    });
    await page.goto(origin + '/flight-school?lab=aircraft');
    await page.waitForFunction(() => document.querySelector('#module-title')?.textContent === 'Aircraft walkaround');
    assert.ok(page.url().endsWith('/casino-floor/flight-school.html?lab=aircraft'));
    await page.waitForFunction(() => window.simKitDraws > 0);
    assert.ok(await page.locator('#start').isDisabled());
    const answers = await page.evaluate(async () => (await import('/casino-floor/simkit-aviation.js')).FLIGHT_STEPS.map(x => x.answer));
    await page.locator('#choices input').nth((answers[0] + 1) % await page.locator('#choices input').count()).check();
    await page.locator('#submit').click();
    assert.equal(await page.locator('#score').textContent(), '0 / 10 correct');
    for (const [i, answer] of answers.entries()) {
      await page.locator('#step-select').selectOption(String(i));
      await page.locator('#choices input').nth(answer).check();
      await page.locator('#submit').click();
    }
    assert.equal(await page.locator('#score').textContent(), '10 / 10 correct');
    assert.equal(await page.locator('#start').isEnabled(), true);
    await page.locator('#start').click();
    await page.waitForFunction(() => document.querySelectorAll('#metrics strong')[3]?.textContent === '55%');
    const control = page.getByRole('button', { name: 'Power +' });
    if (mobile) {
      const cdp = await context.newCDPSession(page);
      await control.scrollIntoViewIfNeeded();
      const box = await control.boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]
      });
      await page.waitForFunction(() => document.querySelectorAll('#metrics strong')[3]?.textContent !== '55%');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else {
      await page.keyboard.down('KeyR');
      await page.waitForFunction(() => document.querySelectorAll('#metrics strong')[3]?.textContent !== '55%');
      await page.keyboard.up('KeyR');
    }
    assert.equal(await page.locator('#pause').textContent(), 'Pause');
    const hasExtension = await page.evaluate(() => {
      const canvas = document.querySelector('#sim-view');
      const gl = canvas.getContext('webgl2');
      window.simKitLossExtension = gl?.getExtension('WEBGL_lose_context');
      return Boolean(window.simKitLossExtension);
    });
    assert.equal(hasExtension, true);
    await page.evaluate(() => window.simKitLossExtension.loseContext());
    await page.waitForFunction(() => document.querySelector('#sim-view').getContext('webgl2').isContextLost());
    // Context-loss notification is asynchronous in Chromium. Wait for the actual handler before asserting UI state.
    await page.waitForFunction(() => document.querySelector('#scene-note')?.textContent.includes('3D paused while graphics recover'));
    const paused = await page.locator('#pause').isDisabled();
    const lost = await downloadJson(page, '#json');
    await page.waitForTimeout(450);
    const stillLost = await downloadJson(page, '#json');
    console.log(JSON.stringify({ contextLossPauseDisabled: paused, elapsedAtLoss: lost.meta.exercise.elapsed,
      elapsedWhileLost: stillLost.meta.exercise.elapsed }));
    assert.ok(paused, 'graphics loss must disable Resume until the context is restored');
    assert.equal(lost.meta.exercise.elapsed, stillLost.meta.exercise.elapsed, 'virtual flight advanced while graphics were unavailable');
    assert.equal(stillLost.meta.score, 10, 'graphics loss must preserve prior training decisions');
    await page.evaluate(() => {
      window.simKitDraws = 0;
      window.simKitLossExtension.restoreContext();
    });
    await page.waitForFunction(() => !document.querySelector('#sim-view').getContext('webgl2').isContextLost());
    await page.waitForFunction(() => window.simKitDraws > 0);
    assert.equal(await page.locator('#pause').textContent(), 'Resume');
    assert.equal(await page.locator('#pause').isEnabled(), true);
    const restored = await downloadJson(page, '#json');
    assert.equal(restored.meta.exercise.elapsed, lost.meta.exercise.elapsed, 'graphics recovery must require deliberate Resume');
    assert.equal(restored.educationalOnly, true);
    assert.equal(restored.events.filter(e => e.type === 'graphics-context-lost').length, 1);
    assert.equal(restored.events.filter(e => e.type === 'graphics-context-restored').length, 1);
    await page.locator('#pause').click();
    await page.waitForTimeout(350);
    const resumed = await downloadJson(page, '#json');
    assert.ok(resumed.meta.exercise.elapsed > restored.meta.exercise.elapsed, 'Resume must advance the exercise');
    await page.locator('#reset-sim').click();
    assert.equal(await page.locator('#score').textContent(), '0 / 10 correct');
    assert.deepEqual(remote, []);
    assert.deepEqual(problems, []);
    console.log(JSON.stringify({ profile: mobile ? '390px simulated mobile touch' : '1280px desktop keyboard',
      decisions: answers.length, pausedElapsed: lost.meta.exercise.elapsed,
      resumedElapsed: resumed.meta.exercise.elapsed, remoteRequests: remote.length }));
  } finally {
    await context.close();
  }
}

async function checkRoster() {
  const roster = JSON.parse(await readFile(new URL('../SIMKIT-WORKFORCE.json', import.meta.url), 'utf8'));
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const remote = [];
    const errors = [];
    await context.route('**/*', route => {
      if (route.request().url().startsWith(origin + '/')) return route.continue();
      remote.push(route.request().url());
      return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', res => {
      if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) errors.push(res.status() + ' ' + res.url());
    });
    for (const entry of roster.workstreams.filter(e=>!['bodywork','consent','range','vault'].includes(e.id))) {
      const response = await page.goto(origin + entry.route, { waitUntil: 'load' });
      assert.equal(response.status(), 200, entry.id);
      assert.ok(await page.locator('h1').first().isVisible(), entry.id);
      const expectedTrack = new URL(entry.route, origin).searchParams.get('track');
      if (expectedTrack) {
        assert.equal(await page.locator('#track').inputValue(), expectedTrack, entry.id);
        assert.ok(await page.locator('#title').textContent(), entry.id);
      }
      const platform = { aircraft: 'aircraft', yard: 'truck', atc: 'atc' }[entry.id];
      if (platform) assert.equal(await page.locator('#platform').inputValue(), platform);
    }
    await page.goto(origin + '/specialty-school?track=airplane-preflight');
    await page.locator('#mode').selectOption('challenge');
    assert.ok(await page.locator('#lesson').isHidden());
    const { station, correct } = await page.evaluate(async () => {
      const track = (await import('/casino-floor/simkit-public-tracks.js')).TECHNICAL_TRACKS['airplane-preflight'];
      const station = track.steps.findIndex(step => step.evidence);
      return { station, correct: track.steps[station].answer };
    });
    await page.locator('#lesson-select').selectOption(String(station));
    await page.locator('#probe').click();
    assert.ok(await page.locator('#evidence').isVisible());
    await page.locator('#choices input[value="' + (correct === 0 ? 1 : 0) + '"]').check();
    await page.locator('#submit').click();
    const first = await downloadJson(page, '#export-json');
    assert.equal(first.meta.result.answered, 1);
    assert.equal(first.meta.result.hits, 0);
    assert.equal(first.meta.result.records[0].evidenceUsed, true);
    await page.locator('#mode').selectOption('guided');
    const guided = await downloadJson(page, '#export-json');
    assert.equal(guided.meta.result.answered, 0);
    await page.locator('#mode').selectOption('challenge');
    await page.locator('#lesson-select').selectOption(String(station));
    await page.locator('#review').click();
    await page.locator('#choices input[value="' + correct + '"]').check();
    await page.locator('#review-submit').click();
    const reviewed = await downloadJson(page, '#export-json');
    assert.equal(reviewed.meta.result.reviewed, 1);
    assert.equal(reviewed.meta.result.brier, first.meta.result.brier);
    assert.deepEqual(reviewed.meta.result.records, first.meta.result.records);

    await page.goto(origin + '/flight-school?lab=atc');
    await page.locator('#platform').selectOption('blockchain');
    await page.waitForURL('**/blockchain-school.html');
    await page.waitForFunction(() => !document.querySelector('#verify')?.disabled);
    const genesis = await downloadJson(page, '#json');
    assert.ok(genesis.meta.fictional && genesis.meta.verification.valid);
    await page.locator('#buy').click();
    await page.waitForFunction(() => !document.querySelector('#commit')?.disabled);
    const queued = await downloadJson(page, '#json');
    assert.equal(queued.meta.pending.length, 1);
    assert.deepEqual(queued.meta.balance, genesis.meta.balance);
    await page.locator('#commit').click();
    await page.waitForFunction(() => !document.querySelector('#tamper')?.disabled);
    const committed = await downloadJson(page, '#json');
    assert.equal(committed.meta.pending.length, 0);
    assert.equal(committed.meta.chain.length, 2);
    assert.ok(committed.meta.verification.valid);
    await page.locator('#tamper').click();
    await page.waitForFunction(() => document.querySelector('#integrity')?.textContent.startsWith('INVALID'));
    assert.ok(await page.locator('#buy').isDisabled());
    const failed = await downloadJson(page, '#json');
    assert.equal(failed.meta.verification.valid, false);
    await page.locator('#restore').click();
    await page.waitForFunction(() => document.querySelector('#integrity')?.textContent.startsWith('Verified'));
    const restored = await downloadJson(page, '#json');
    assert.deepEqual(restored.meta.balance, committed.meta.balance);
    assert.deepEqual(restored.meta.chain, committed.meta.chain);
    assert.equal(restored.meta.fault, null);
    assert.ok(restored.meta.verification.valid);
    assert.deepEqual(errors, []);
    assert.deepEqual(remote, []);
    console.log(JSON.stringify({ rosterRoutes: roster.workstreams.length, firstAttemptRemediation: 'pass', ledgerRecovery: 'pass', remoteRequests: remote.length }));
  } finally {
    await context.close();
  }
}

async function checkOrdinaryGameEntrypoints() {
  const cases = [
    ['/i70?quality=low', 'I70', async page => {
      assert.ok(await page.locator('#cdl-highway-start').isHidden());
      await page.locator('#i70-go').click();
      assert.ok(await page.locator('#i70-hud').isVisible());
    }],
    ['/i70?cdl=1&quality=low', 'I70', async page => {
      assert.ok(await page.locator('#cdl-highway-start').isVisible());
      assert.ok(await page.locator('#i70-menu').isHidden());
    }],
    ['/kc-3d?quality=low', 'KC3D', async page => {
      assert.ok(await page.locator('#cdl-city-panel').isHidden());
      assert.equal(await page.locator('[data-mode="orbit"]').getAttribute('aria-pressed'), 'true');
    }],
    ['/start-yo-diesel?quality=low', 'StartYoDiesel', async page => {
      assert.ok(await page.locator('#sd-start').isVisible());
      await page.locator('#sd-start').click();
      assert.ok(await page.locator('#sd-start').isHidden());
    }]
  ];
  const results = [];
  for (const [route, global, verify] of cases) {
    const context = await browser.newContext({ viewport: { width: 960, height: 600 } });
    const errors = [];
    let failure;
    try {
      await context.route('**/*', request => request.request().url().startsWith(origin + '/')
        ? request.continue()
        : request.abort());
      await context.routeWebSocket('**/*', socket => socket.close());
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.status() >= 400 && /\.(?:js|mjs)$/.test(new URL(response.url()).pathname)) {
          errors.push(response.status() + ' ' + response.url());
        }
      });
      await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(name => Boolean(window[name]), global);
      await verify(page);
      assert.deepEqual(errors, []);
    } catch (error) {
      failure = error.message;
    } finally {
      await context.close().catch(error => { failure ??= error.message; });
    }
    const result = { route, result: failure ? 'fail' : 'pass', ...(failure && { failure }), errors };
    results.push(result);
    console.log(JSON.stringify(result));
  }
  assert.deepEqual(results.filter(result => result.result === 'fail'), []);
}

async function checkEngineTrack(mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
  try {
    const outbound = [];
    const writes = [];
    await context.route('**/*', route => {
      const request = route.request();
      if (request.method() !== 'GET') writes.push(request.method() + ' ' + request.url());
      if (request.url().startsWith(origin + '/') && request.method() === 'GET') return route.continue();
      if (!request.url().startsWith(origin + '/')) outbound.push(request.url());
      return route.abort();
    });
    await context.addInitScript(() => {
      window.engineNarration = [];
      if (!window.speechSynthesis) return;
      const nativeSpeak = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = utterance => {
        window.engineNarration.push({ event: 'submitted', text: utterance.text });
        for (const name of ['error', 'end']) {
          utterance.addEventListener(name, event => window.engineNarration.push({ event: name, reason: event.error }));
        }
        if (Array.isArray(window.deferredEngineSpeech)) window.deferredEngineSpeech.push(utterance);
        else nativeSpeak(utterance);
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.status() + ' ' + response.url());
    });
    await page.goto(origin + '/specialty-school?track=aircraft-engine');
    await page.waitForFunction(() => document.querySelector('#track-name')?.textContent === 'Aircraft Engine Maintenance Lab');
    assert.ok(page.url().endsWith('/casino-floor/specialty-school.html?track=aircraft-engine'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const steps = await page.evaluate(async () => (await import('/casino-floor/simkit-public-tracks.js')).TECHNICAL_TRACKS['aircraft-engine'].steps);
    assert.equal(steps.length, 7);
    assert.equal(steps.filter(step => step.advanced).length, 2);
    const button = (selector) => mobile ? page.locator(selector).tap() : page.locator(selector).press('Enter');
    const pick = (n) => page.locator('#choices input[value="' + n + '"]').check();
    const exportPractice = () => downloadJson(page, '#export-json');
    const visit = (station) => page.locator('#lesson-select').selectOption(String(station));

    for (const [i, step] of steps.entries()) {
      await visit(i);
      assert.ok(await page.locator('#lesson').isVisible());
      await pick(step.answer);
      await button('#submit');
      assert.ok(await page.locator('#submit').isDisabled());
    }
    const guided = await exportPractice();
    assert.equal(guided.meta.result.hits, 7);
    assert.equal(guided.meta.result.complete, true);

    await page.locator('#mode').selectOption('challenge');
    assert.ok(await page.locator('#lesson').isHidden());
    let staleNarrationCallbackIgnored = null;
    if (mobile) {
      await button('#speak');
      if (await page.evaluate(() => Boolean(window.speechSynthesis))) {
        await page.waitForFunction(() => window.engineNarration.some(event => event.event !== 'submitted'));
      }
      const narration = await page.evaluate(() => ({
        registeredVoices: window.speechSynthesis?.getVoices().length ?? 0,
        events: window.engineNarration.map(({ event, reason }) => ({ event, reason })),
        includedHiddenLesson: window.engineNarration.some(event => event.text?.includes(document.querySelector('#lesson').textContent)),
        fallback: document.querySelector('#narration-status')?.textContent || document.querySelector('#feedback').textContent
      }));
      assert.equal(narration.includedHiddenLesson, false);
      console.log(JSON.stringify({ engineNarration: narration }));
      const failed = narration.events.some(e => e.event === 'error' && !['canceled', 'interrupted'].includes(e.reason));
      if (failed || !narration.events.length) {
        assert.match(narration.fallback, /narration unavailable/i, 'browser speech failure must display a fallback');
      }
      assert.ok(await page.locator('#lesson').isHidden());
      const voiceWasAvailable = await page.evaluate(() => Boolean(window.speechSynthesis));
      if (voiceWasAvailable) {
        await page.evaluate(() => { window.deferredEngineSpeech = []; });
        await button('#speak');
        await visit(1);
        await page.evaluate(() => window.deferredEngineSpeech[0].dispatchEvent(
          new SpeechSynthesisErrorEvent('error', { utterance: window.deferredEngineSpeech[0], error: 'synthesis-failed' })
        ));
        assert.equal(await page.locator('#narration-status').textContent(), '');
        await button('#speak');
        await page.evaluate(() => window.deferredEngineSpeech[1].dispatchEvent(
          new SpeechSynthesisErrorEvent('error', { utterance: window.deferredEngineSpeech[1], error: 'synthesis-failed' })
        ));
        assert.match(await page.locator('#narration-status').textContent(), /narration unavailable/i);
        staleNarrationCallbackIgnored = true;
      }
      await button('#audio');
      assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'false');
      const beforeMute = await page.evaluate(() => window.engineNarration.length);
      await button('#speak');
      assert.match(await page.locator('#narration-status').textContent(), /audio is off/i);
      assert.equal(await page.evaluate(() => window.engineNarration.length), beforeMute);
      assert.equal(await page.locator('#feedback').textContent(), '');
      await button('#audio');
      assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'true');
    }
    for (const [i, step] of steps.entries()) {
      await visit(i);
      assert.ok(await page.locator('#lesson').isHidden());
      await button('#probe');
      assert.ok(await page.locator('#evidence').isVisible());
      assert.ok(await page.locator('#probe').isDisabled());
      await pick(i === 0 ? (step.answer + 1) % step.choices.length : step.answer);
      if (i === 0) await page.locator('#confidence').press('End');
      await button('#submit');
    }
    const challenge = await exportPractice();
    assert.equal(challenge.meta.result.hits, 6);
    assert.equal(challenge.meta.result.probes, 7);
    assert.equal(challenge.meta.result.records[0].brier, 1);
    assert.ok(challenge.meta.result.complete);
    assert.equal(challenge.educationalOnly, true);
    assert.deepEqual(challenge.meta.sessionRuns.find(run => run.key === 'aircraft-engine:guided').result, guided.meta.result);
    await visit(0);
    await button('#review');
    await pick(steps[0].answer);
    await button('#review-submit');
    const reviewed = await exportPractice();
    assert.equal(reviewed.meta.result.reviewed, 1);
    assert.deepEqual(reviewed.meta.result.records, challenge.meta.result.records);
    assert.equal(reviewed.meta.result.brier, challenge.meta.result.brier);
    await button('#reset');
    const reset = await exportPractice();
    assert.equal(reset.meta.result.answered, 0);
    assert.equal(reset.meta.sessionRuns.find(run => run.key === 'aircraft-engine:guided').result.hits, 7);
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(outbound, []);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ engineTrack: mobile ? '390px touch' : '1280px keyboard',
      decisionsPerMode: steps.length, guidedCorrect: 7, challengeCorrect: 6, evidenceProbes: 7,
      firstAttemptUnchanged: true, storageEntries: 0, outboundRequests: outbound.length,
      ...(mobile && { staleNarrationCallbackIgnored, muteBlocksNarration: true }) }));
  } finally {
    await context.close();
  }
}

async function checkNarrationAndSoundSignals() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await context.route('**/*', route => route.request().url().startsWith(origin + '/')
      ? route.continue()
      : route.abort());
    await context.addInitScript(() => {
      window.simKitSpeech = [];
      window.simKitSound = [];
      if (window.speechSynthesis) {
        const speak = speechSynthesis.speak.bind(speechSynthesis);
        speechSynthesis.speak = utterance => {
          window.simKitSpeech.push({ event: 'submitted', textLength: utterance.text.length });
          for (const type of ['start', 'end', 'error']) {
            utterance.addEventListener(type, event => window.simKitSpeech.push({ event: type, error: event.error }));
          }
          speak(utterance);
        };
      }
      if (window.AudioContext) {
        const create = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
          const oscillator = create.call(this);
          const start = oscillator.start.bind(oscillator);
          oscillator.start = (...args) => {
            window.simKitSound.push({ state: this.state, frequency: oscillator.frequency.value });
            start(...args);
          };
          return oscillator;
        };
      }
    });
    const page = await context.newPage();
    await page.goto(origin + '/flight-school');
    await page.waitForFunction(() => document.querySelector('#module-title')?.textContent === 'Aircraft walkaround');
    await page.locator('#voice').tap();
    await page.locator('#sfx').tap();
    await page.waitForFunction(() => window.simKitSound.some(signal => signal.state === 'running'));
    await page.waitForTimeout(650);
    const signals = await page.evaluate(() => ({
      registeredVoices: window.speechSynthesis?.getVoices().length ?? 0,
      speech: window.simKitSpeech,
      beep: window.simKitSound,
      alert: document.querySelector('#alert').textContent
    }));
    assert.ok(signals.speech.some(event => event.event === 'submitted' && event.textLength > 0)
      || signals.alert.includes('narration unavailable'));
    if (signals.speech.some(event => event.event === 'error' && !['canceled', 'interrupted'].includes(event.error))) {
      assert.match(signals.alert, /narration unavailable/i, 'asynchronous speech errors need a visible fallback');
    }
    console.log(JSON.stringify({ narrationAndSoundBrowserSignals: signals }));
  } finally {
    await context.close();
  }
}

try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  if (process.argv.includes('--engine-only')) {
    await checkEngineTrack(false);
    await checkEngineTrack(true);
  } else if (process.argv.includes('--ordinary-only')) {
    await checkOrdinaryGameEntrypoints();
  } else if (process.argv.includes('--narration-only')) {
    await checkNarrationAndSoundSignals();
  } else if (process.argv.includes('--roster-only')) {
    await checkRoster();
  } else {
    await runAircraft(false);
    await runAircraft(true);
    await checkRoster();
    await checkEngineTrack(false);
    await checkEngineTrack(true);
    await checkNarrationAndSoundSignals();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
