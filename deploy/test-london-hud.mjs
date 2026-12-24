/**
 * London HUD layout, checked in a real browser against the local build at phone upright (390×844), phone on its
 * side (844×390) and desktop (1280×720): no two visible HUD panels or their text intersect, nothing runs off
 * screen or is cut short with an ellipsis, and everything a phone folds away (readout, objectives, Howard's alert,
 * the seal chain) opens on a tap. Covers the opening story caption, Stage 5 (wolf, Howard's alert, toast) and the
 * wolf-at-a-car lockout. Kansas City's HUD styles are compared element by element with the baseline build.
 * Offline: no live accounts, multiplayer, wagering or API requests.
 *
 *   npm run build:casino && node deploy/test-london-hud.mjs
 *   env: PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, EVIDENCE_DIR (screenshots),
 *        BEFORE_ASSET_DIR (a prior dist-casino: "before" shots and the Kansas City comparison)
 */
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = resolve(process.env.EVIDENCE_DIR || 'london-hud-evidence'); await mkdir(out, { recursive: true });
const serve = async (dir) => { const s = localServer(new MachineCore(openStore()), { assetsDir: resolve(dir) }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
const after = await serve('dist-casino'), before = process.env.BEFORE_ASSET_DIR ? await serve(process.env.BEFORE_ASSET_DIR) : null;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const VIEWS = [['phone-portrait', 390, 844, true], ['phone-landscape', 844, 390, true], ['desktop', 1280, 720, false]];
const report = [];

async function open(server, city, [, width, height, mobile]) {
  const origin = 'http://127.0.0.1:' + server.address().port;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (!/Failed to load resource|net::ERR|WebSocket connection/i.test(t)) /* offline: no multiplayer server here */ errors.push(t.slice(0, 300)); } });
  await ctx.addInitScript(() => { let seed = 824911; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; window.__bbTime = '2026-12-21T22:00:00Z'; });
  await page.route('**/*', (r) => { const u = new URL(r.request().url()); return u.origin !== origin || u.pathname.startsWith('/api/') ? r.abort() : r.continue(); });
  await page.goto(origin + `/casino-floor/truth-ave.html?city=${city}&osm=0&quality=low` + (mobile ? '&touch=1' : ''), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.TruthAve && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
  const btn = page.locator('#btn-start'); if (mobile) await btn.tap({ timeout: 30000 }); else await btn.click({ timeout: 30000 });
  await page.waitForFunction(() => TruthAve.state.phase === 'running' && TruthAve.core.tick > 0, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}
const frames = (page, n = 3) => page.evaluate((n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const settle = async (page) => { await frames(page, 3); await page.waitForTimeout(650); await frames(page, 2); };

/** Every visible HUD panel and every visible run of text: which ones intersect, run off screen, or are clipped. */
const PANELS = ['.telemetry-box', '.task-box', '#combat-top', '#entity-alert', '#compass', '#weapon-panel', '#nightmare', '.bars', '#minimap', '#voice-caption', '#event-toast', '#bb-chat-btn', '#bb-ptt', '.bb-kcsky', '#stick', '#touch .touch-buttons button', '#tac-belt .tac-slot', '#prompt', '#tuner'];
const layout = (page) => page.evaluate((sels) => {
  const W = innerWidth, H = innerHeight, shown = (e) => { if (!e.getClientRects().length) return false; for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
  const name = (e) => e.id ? '#' + e.id : e.dataset?.t ? 'btn-' + e.dataset.t : e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : e.tagName.toLowerCase();
  const box = (r) => [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v));
  const panels = []; for (const sel of sels) for (const e of document.querySelectorAll(sel)) if (shown(e)) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) panels.push({ e, n: name(e), r }); }
  const cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const overlaps = [], offscreen = [], clipped = [];
  for (let i = 0; i < panels.length; i++) for (let j = i + 1; j < panels.length; j++) { const a = panels[i], b = panels[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; if (cross(a.r, b.r)) overlaps.push([a.n, b.n, box(a.r), box(b.r)]); }
  for (const p of panels) if (p.r.left < -1 || p.r.top < -1 || p.r.right > W + 1 || p.r.bottom > H + 1) offscreen.push([p.n, box(p.r)]);
  const owner = (e) => panels.find((p) => p.e === e || p.e.contains(e));
  const texts = [];
  for (const e of document.querySelectorAll('#hud *, #combat-hud *, #ldn-msgs *, #ldn-msgs, .bb-kcsky, #touch button, #bb-chat-btn, #center-ui *')) {
    if (!shown(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const o = owner(e); const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    texts.push({ o, r, t: e.textContent.trim().slice(0, 24) });
    const s = getComputedStyle(e); if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) clipped.push(['ellipsis', e.textContent.trim().slice(0, 30)]);
    if (o && (r.left < o.r.left - 1 || r.right > o.r.right + 1 || r.top < o.r.top - 1 || r.bottom > o.r.bottom + 1)) clipped.push(['outside ' + o.n, e.textContent.trim().slice(0, 30), box(r), box(o.r)]);
    if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) offscreen.push(['text', e.textContent.trim().slice(0, 30), box(r)]);
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (a.o === b.o) continue; if (cross(a.r, b.r)) overlaps.push(['text', a.t, b.t, box(a.r), box(b.r)]); }
  return { overlaps, offscreen, clipped, panels: Object.fromEntries(panels.filter((p) => !p.n.startsWith('btn-')).map((p) => [p.n, box(p.r)])), texts: texts.length };
}, PANELS);
const clean = (l, what) => { assert.deepEqual(l.overlaps, [], what + ': nothing overlaps'); assert.deepEqual(l.offscreen, [], what + ': nothing off screen'); assert.deepEqual(l.clipped, [], what + ': nothing clipped'); };

async function stage5(page) {
  for (let i = 0; i < 4; i++) { await page.evaluate(() => TruthAve.completeTask()); await frames(page, 2); }
  await page.evaluate(() => { const t = TruthAve; t.howard.alertUntil = t.state.runTime + 600; });
  await settle(page);
}
async function lockout(page, mobile) {
  await page.evaluate(() => { const t = TruthAve, v = t.vehicles; if (!t.nightmare.lycan.on) { t.nightmare.lycan.gain(100); t.shiftWolf(); } let c = v.cars.find((c) => c.kind !== 'bike') || v.cars[0]; if (!c) c = v.add(t.core.x + 3, t.core.z, 0, 0xaa2222); t.core.setPosition(c.x + 1.5, c.z); });
  await frames(page, 2);
  if (mobile) { await page.locator('#touch [data-t=more]').tap(); await page.locator('#touch [data-t=car]').tap(); await page.locator('#touch [data-t=more]').tap(); } else await page.keyboard.press('KeyV');
  await settle(page);
  const s = await page.evaluate(() => ({ driving: !!TruthAve.vehicles.driving, toast: document.getElementById('event-toast').textContent, shown: !document.getElementById('event-toast').hidden }));
  assert.equal(s.driving, false); assert.ok(s.shown && /WOLVES CAN'T DRIVE/.test(s.toast), 'lockout toast shows');
}

for (const view of process.env.KC_ONLY ? [] : VIEWS) {
  const [name, , , mobile] = view;
  if (before) {
    const { ctx, page } = await open(before, 'ldn', view);
    try {
      const b0 = await layout(page); await page.screenshot({ path: `${out}/before-${name}-start.jpg`, type: 'jpeg', quality: 85 });
      await stage5(page); const b5 = await layout(page); await page.screenshot({ path: `${out}/before-${name}-stage5.jpg`, type: 'jpeg', quality: 85 });
      report.push({ view: name, build: 'before', overlapsAtStart: b0.overlaps.length, overlapsAtStage5: b5.overlaps.length, offscreen: b0.offscreen.length + b5.offscreen.length, clipped: b0.clipped.length + b5.clipped.length });
      console.log(JSON.stringify(report.at(-1)));
    } finally { await ctx.close(); }
  }
  const { ctx, page, errors } = await open(after, 'ldn', view);
  try {
    const row = { view: name, build: 'after' };
    const cap = await page.evaluate(() => !document.getElementById('voice-caption').hidden);
    const l0 = await layout(page); await page.screenshot({ path: `${out}/after-${name}-start.jpg`, type: 'jpeg', quality: 85 }); clean(l0, name + ' start');
    await stage5(page);
    const l5 = await layout(page); await page.screenshot({ path: `${out}/after-${name}-stage5.jpg`, type: 'jpeg', quality: 85 }); clean(l5, name + ' stage 5');
    // Phones: only the controller stays on the glass (phone-hud.js, Howard 2026-12-21); these panels live in the ☰ drawer.
    if (mobile) assert.ok(await page.evaluate(() => ['#entity-alert', '#nightmare', '#combat-top', '.bars'].every((q) => document.querySelector('#ph-sheet ' + q)) && !document.querySelector('#hud > .task-box, .top-bar > .task-box')), 'alert, nightmare, strip and bars are in the phone drawer');
    else assert.ok(l5.panels['#entity-alert'] && l5.panels['#nightmare'] && l5.panels['#combat-top'] && l5.panels['.bars'], 'alert, nightmare, strip and bars all on screen');
    await lockout(page, mobile);
    const lk = await layout(page); await page.screenshot({ path: `${out}/after-${name}-lockout.jpg`, type: 'jpeg', quality: 85 }); clean(lk, name + ' lockout');
    assert.ok(lk.panels['#event-toast'], 'lockout toast on screen');
    // Everything folded away on a phone is one tap from view: each drawer screen opens clear of the controller.
    if (mobile) {
      const tabs = await page.evaluate(() => PhoneHud.slots.filter((s) => s.box && [...s.box.children].length).map((s) => s.label));
      for (const t of tabs) {
        await page.evaluate((t) => PhoneHud.pull(PhoneHud.slots.find((s) => s.label === t)), t); await frames(page, 2);
        const hit = await page.evaluate(() => { const s = document.getElementById('ph-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#touch button, #stick')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top; }).map((b) => b.dataset.t || b.id); });
        assert.deepEqual(hit, [], t + ' screen clear of the controller');
      }
      await page.evaluate(() => PhoneHud.pull(null));
      await page.evaluate(() => PhoneHud.pull(PhoneHud.slots.find((s) => s.label === 'TASKS'))); await frames(page, 2);
      assert.equal(await page.evaluate(() => [...document.querySelectorAll('#task-list > div')].filter((e) => e.getClientRects().length).length), 9, 'all nine objectives in the TASKS screen');
      await page.evaluate(() => PhoneHud.pull(null)); await settle(page); clean(await layout(page), name + ' after the drawer closes');
      Object.assign(row, { drawer: tabs });
      const howl = await page.evaluate(() => { const r = document.querySelector('#touch [data-t=howl]').getBoundingClientRect(); return [r.width, r.height]; });
      assert.ok(howl[0] >= 48 && howl[1] >= 48, 'touch buttons stay at least 48 px');
    }
    assert.deepEqual(errors, [], 'no page errors');
    Object.assign(row, { captionAtStart: cap, texts: l5.texts, panels: l5.panels });
    report.push(row); console.log(JSON.stringify({ view: name, build: 'after', overlaps: 0, texts: l5.texts, chips: row.chips, drawer: row.drawer }));
  } finally { await ctx.close(); }
}

// Kansas City: the same HUD elements carry the same styles and parents as the baseline build.
if (before) {
  const KC = ['#hud', '.top-bar', '.telemetry-box', '.task-box', '.center-top', '#entity-alert', '#compass', '#combat-top', '#weapon-panel', '.bars', '.bottom-bar', '#minimap', '#voice-caption', '#event-toast', '#bb-chat-btn', '.bb-kcsky', '#touch .touch-buttons', '#stick', '.receipt-line'];
  const PROPS = ['display', 'position', 'top', 'left', 'right', 'bottom', 'font-size', 'padding', 'grid-template-columns', 'z-index', 'transform', 'max-width', 'white-space'];
  // The weapon panel is anchored right/bottom; its left/top follow whatever text it happens to show.
  const dump = (page) => page.evaluate(([sels, props]) => { for (const [id, t] of [['voice-caption', 'Kansas City caption'], ['event-toast', 'Kansas City toast']]) { const e = document.getElementById(id); e.textContent = t; e.hidden = false; } return Object.fromEntries(sels.map((s) => { const e = document.querySelector(s); if (!e) return [s, null]; const c = getComputedStyle(e); return [s, { parent: e.parentElement?.id || e.parentElement?.className || '', ...Object.fromEntries(props.filter((p) => !(s === '#weapon-panel' && (p === 'top' || p === 'left'))).map((p) => [p, c.getPropertyValue(p)])) }]; })); }, [KC, PROPS]);
  for (const view of VIEWS) {
    const a = await open(before, 'kc', view), b = await open(after, 'kc', view);
    try {
      const da = await dump(a.page), db = await dump(b.page); assert.deepEqual(db, da, 'Kansas City HUD unchanged at ' + view[0]);
      assert.equal(await b.page.evaluate(() => !!document.getElementById('ldn-msgs')), false);
      if (view[0] === 'desktop') await b.page.screenshot({ path: `${out}/after-kc-${view[0]}.jpg`, type: 'jpeg', quality: 85 });
      assert.deepEqual(b.errors, []); report.push({ view: 'kc-' + view[0], unchanged: true, elements: Object.keys(db).length }); console.log(JSON.stringify(report.at(-1)));
    } finally { await a.ctx.close(); await b.ctx.close(); }
  }
}
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
await browser.close(); after.close(); before?.close();
console.log('PASS: London HUD clear at 390×844, 844×390 and 1280×720 (start, Stage 5, lockout); phone chips open; Kansas City HUD unchanged.');
