// Local-only browser integration gate for the assembled KC 3D call manager.
// The public map and radio providers are never contacted. Existing KC map
// fixtures stand in for terrain/roads; all call exercises are invented.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { MachineCore } from '../src/machine.ts';
import { localServer, openStore } from '../local.mjs';
import { fakeSources } from './kc-fixture.mjs';

// Keep startup failure evidence bounded and local. Never read response bodies,
// external resource contents or browser storage. Strip query strings from
// URLs in diagnostic messages; never include request/response bodies.
function diagnosticText(value, origin) {
  return String(value).replace(/https?:\/\/[^\s"'<>]+/g, raw => {
    try {
      const url = new URL(raw);
      return url.origin === origin ? url.pathname : '[external URL]';
    } catch { return '[URL]'; }
  }).slice(0, 400);
}
function bootDiagnostics(page, origin) {
  const evidence = { consoleErrors: [], failedLocalScripts: [], domReady: false };
  const keep = (list, value) => { if (list.length < 12) list.push(diagnosticText(value, origin)); };
  const localScript = request => {
    if (!['script', 'document'].includes(request.resourceType())) return null;
    const url = new URL(request.url());
    return url.origin === origin ? url.pathname : null;
  };
  page.on('domcontentloaded', () => { evidence.domReady = true; });
  page.on('console', msg => {
    if (msg.type() === 'error') keep(evidence.consoleErrors, msg.text());
  });
  page.on('response', response => {
    const path = localScript(response.request());
    if (path && response.status() >= 400) keep(evidence.failedLocalScripts, response.status() + ' ' + path);
  });
  page.on('requestfailed', request => {
    const path = localScript(request);
    if (path) keep(evidence.failedLocalScripts, 'request failed ' + path);
  });
  return evidence;
}

const store = openStore(), cache = new Map();
const server = localServer(new MachineCore(store), {
  assetsDir: 'dist-casino', kcFetch: fakeSources(),
  kcCache: { match: async k => cache.get(k)?.clone(), put: async (k,v) => cache.set(k,v) },
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const radioAttempts = [], pageErrors = [];
  // Block external requests BEFORE opening the page, including any future
  // radio/incident ingestion regression. No external listening link is clicked.
  await ctx.route('**/*', route => {
    const req = route.request(), u = new URL(req.url());
    if (/broadcastify|radioreference/i.test(u.hostname)) radioAttempts.push(u.hostname);
    if (u.origin !== origin || req.method() !== 'GET') return route.abort();
    if (/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(u.pathname)) return route.abort();
    if (u.pathname.startsWith('/api/') && !u.pathname.startsWith('/api/kc/')) return route.fulfill({ status: 503, body: 'Fixture: unavailable' });
    return route.continue();
  });
  const page = await ctx.newPage();
  await page.routeWebSocket('**/*', ws => ws.close());
  page.on('pageerror', e => pageErrors.push(e.message));
  const startup = bootDiagnostics(page, origin);
  try {
    await page.goto(origin + '/kc-3d?quality=low', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(() => !!window.KC3D?.callManager, null, { timeout: 120000 });
  } catch (error) {
    // Failure evidence only; the gate still fails on the original exception.
    // No external requests, page body, location, session state or feed data.
    console.error('KC 3D startup diagnostics (loopback fixture): ' + JSON.stringify({
      ...startup, pageErrorCount: pageErrors.length, pageErrors: pageErrors.slice(0, 12).map(message => diagnosticText(message, origin)),
      radioAttemptCount: radioAttempts.length,
    }));
    throw error;
  }
  const launcher = page.getByRole('button', { name: 'Public safety calls', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Public safety call manager' });
  await launcher.click();
  await dialog.waitFor({ state: 'visible' });
  const label = await dialog.innerText();
  assert.match(label, /SIM only/);
  assert.match(label, /Monthly KCPD-dispatched records, not EMS demand or live calls/);
  assert.match(label, /Official static GIS facilities, not live incidents/);
  assert.match(label, /2026-12-07/);
  assert.match(label, /2026-11-02/);
  assert.match(label, /USFA NERIS Public/);
  assert.match(label, /publisher-declared 60-day lag, not a verified local record date/);
  assert.match(label, /governing reuse terms unverified; no incident data imported, no EMS-only or replay input/);
  assert.match(label, /MARC regional 911 call-taking statistics/);
  assert.match(label, /Call intake is not dispatched incidents, EMS-only demand, field response time or service coverage/);
  assert.match(label, /Local reporting period and reuse terms unverified; no records or figures imported/);
  const regional = await dialog.getByRole('link', { name: 'MARC regional 911 call-taking statistics' }).evaluate(a => ({ href: a.href, target: a.target, rel: a.rel }));
  assert.equal(regional.href, 'https://www.marc.org/safety-security/public-safety-communications/911-statistics-and-maintenance');
  assert.equal(regional.target, '_blank');
  assert.ok(regional.rel.includes('noopener') && regional.rel.includes('noreferrer'));
  assert.match(label, /KCPD 2023 annual report/);
  assert.match(label, /ambulance and fire intake categories/);
  assert.match(label, /Not verified KCFD-dispatched incidents, unique patient counts, EMS demand or replay input/);
  const listening = await dialog.locator('a[href*="broadcastify.com"]').evaluateAll(links =>
    links.map(a => ({ href: a.href, target: a.target, rel: a.rel })));
  assert.equal(listening.length, 3, 'three service labels');
  assert.equal(new Set(listening.map(a => a.href)).size, 2, 'two distinct references, not measured coverage');
  assert.ok(listening.every(a => a.target === '_blank' && a.rel.includes('noopener') && a.rel.includes('noreferrer')));
  assert.equal(await dialog.locator('iframe,audio,video,object,embed').count(), 0, 'links only');
  assert.equal(await dialog.getByRole('button', { name: 'Auto SIM off' }).getAttribute('aria-pressed'), 'false');
  const snapshot = () => page.evaluate(() => window.KC3D.callManager.snapshot());
  assert.deepEqual(await snapshot(), []);
  for (const [service,name] of [['POLICE','Police exercise'],['FIRE','Fire exercise'],['EMS','EMS exercise']]) {
    await dialog.getByRole('button', { name, exact: true }).click();
    const calls = await snapshot();
    const c = calls.at(-1);
    assert.equal(c.service, service);
    assert.equal(c.source, 'SIM');
    assert.equal(c.status, 'QUEUED');
    assert.match(c.id, /^SIM-/);
    assert.ok(!Object.keys(c).some(k => /latitude|longitude|location|address|patient|responderPosition|gps/i.test(k)));
  }
  assert.equal((await snapshot()).length, 3);
  await dialog.getByRole('button',{name:'Advance SIM queue'}).click();
  assert.equal((await snapshot())[0].status,'ASSIGNED_SIM');
  assert.ok((await page.evaluate(() => window.KC3D.callManager.activeVehicles())).every(v => v.source === 'SIM'));
  await dialog.getByRole('button',{name:'Advance SIM queue'}).click();
  assert.equal((await snapshot())[0].status,'COMPLETE_SIM');
  assert.equal(await dialog.getByRole('button',{name:'File fictional municipal referral'}).count(),1);
  // Do not file even a fictional referral in this smoke; docket integration
  // is separately covered by the deterministic tests.
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  await launcher.click();
  await dialog.waitFor({state:'visible'});
  assert.equal((await snapshot()).length,3);
  await dialog.getByRole('button',{name:'Clear',exact:true}).click();
  assert.deepEqual(await snapshot(),[]);
  assert.match(await dialog.innerText(),/No simulated calls queued/);
  // Drive synthetic time synchronously while the actual dialog is open. This
  // avoids wall-clock sleeps/RAF races and still exercises the real UI handlers.
  const autoProof = await page.evaluate(() => {
    const dlg = document.querySelector('#public-safety'), q = window.KC3D.callManager;
    const select = name => dlg.querySelector('[data-safety-' + name + ']');
    const queue = select('queue'), status = select('status'), read = select('read');
    const state = stage => queue.textContent.includes(stage) && status.textContent.includes(stage);
    dlg.querySelector('[data-safety-service="EMS"]').click();
    select('advance').click(); select('advance').click();
    const manualComplete = state('COMPLETE_SIM') && !read.disabled;
    select('auto').click();
    q.tick(8);
    const expired = q.snapshot().length === 0 && queue.textContent.includes('No simulated calls queued') && read.disabled;
    q.tick(27);
    const queued = state('QUEUED') && q.snapshot().length === 1 && q.snapshot()[0].source === 'SIM';
    const row = queue.firstElementChild;
    q.tick(1);
    const idleSameNode = row === queue.firstElementChild;
    q.tick(3);
    const assigned = state('ASSIGNED_SIM') && q.activeVehicles().length === 1;
    q.tick(26);
    const completed = state('COMPLETE_SIM') && q.activeVehicles().length === 0;
    const previous = q.snapshot()[0].exerciseKey;
    q.tick(8);
    const rollover = q.snapshot().length === 1 && q.snapshot().every(c => c.exerciseKey !== previous && c.source === 'SIM') && state('QUEUED');
    select('reset').click(); select('auto').click();
    q.tick(100);
    const clearedAndOff = !q.auto && q.snapshot().length === 0 && queue.textContent.includes('No simulated calls queued') && read.disabled;
    return {manualComplete, expired, queued, idleSameNode, assigned, completed, rollover, clearedAndOff};
  });
  assert.deepEqual(autoProof, {
    manualComplete: true, expired: true, queued: true, idleSameNode: true,
    assigned: true, completed: true, rollover: true, clearedAndOff: true,
  }, 'opt-in automatic fictional queue and expired announcement controls');
  console.log('KC 3D assembled browser: Auto SIM queue creation, assignment, completion, expiry, rollover, idle-node stability and opt-out passed.');
  assert.deepEqual(radioAttempts, [], 'No automatic radio request (even blocked)');
  assert.equal(ctx.pages().length, 1, 'No listening popup was opened');
  assert.deepEqual(pageErrors, [], 'Page errors');
  console.log('KC 3D assembled browser: panel, source vintage, link isolation, three SIM exercises, progress, referral control and clear passed.');
  await ctx.close();
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  store.db.close();
}
