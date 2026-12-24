/**
 * Sexchun 8 Radio must not steal the first tap. On a phone (390×844, touch emulation, real touch taps through the
 * browser's touch input, not scripted clicks) the first touch turns the radio on. That same tap must still reach the
 * button the player touched, and the radio box, with its video open, must not sit over the start button or any of
 * the game's controls afterwards. Checked on every page the build puts the radio on.
 *
 *   npm run build:casino && node deploy/test-radio-start.mjs
 *   env: PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, ASSET_DIR (default dist-casino), PAGES (comma list),
 *        EVIDENCE_DIR (report.json + a screenshot per page), SLOT_AT (seconds into the radio slot, default 30; under 13
 *        is Sexchun 8's spoken intro), SCROLL (center | end | none: where the start button is when tapped),
 *        ALLOW_YT=1 (let the YouTube player load instead of blocking it)
 * Offline: no live accounts, multiplayer, wagering or API requests. YouTube is not reached, so the video box shows
 * its empty frame; the clock is set 30 s into a radio slot so the video box opens as it would during a song.
 */
import { resolve, join, basename } from 'node:path';
import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir = resolve(process.env.ASSET_DIR || 'dist-casino'), out = process.env.EVIDENCE_DIR ? resolve(process.env.EVIDENCE_DIR) : null; if (out) await mkdir(out, { recursive: true });
const server = localServer(new MachineCore(openStore()), { assetsDir: dir }); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let pages = [];
for (const f of await readdir(join(dir, 'casino-floor'))) if (f.endsWith('.html') && (await readFile(join(dir, 'casino-floor', f), 'utf8')).includes('data-sexchun8')) pages.push('/casino-floor/' + f);
if ((await readFile(join(dir, 'room.html'), 'utf8')).includes('data-sexchun8')) pages.push('/room.html');
if (process.env.PAGES) { const want = process.env.PAGES.split(','); pages = pages.filter((p) => want.includes(basename(p, '.html'))); }
const YT_OK = !!process.env.ALLOW_YT;
const START = /^\s*(▶\s*)?(start|play|begin|drive|launch|enter|go|ride|fly|race|cast off|set sail|dive|board|deal|let'?s)\b/i;

/* In the page: visible controls of the game (not the radio's own) whose centre the radio box covers. */
function covered() {
  const box = document.querySelector('.sx8'); if (!box) return { none: true };
  const b = box.getBoundingClientRect(), hits = [], W = innerWidth, H = innerHeight;
  for (const e of document.querySelectorAll('button, input, select, textarea, a[href], [role=button], [role=slider], [class*="stick"], [class*="touch"] [class*="btn"]')) {
    if (box.contains(e) || e.disabled || (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
    const x = Math.min(Math.max((r.left + r.right) / 2, 0), W - 1), y = Math.min(Math.max((r.top + r.bottom) / 2, 0), H - 1), top = document.elementFromPoint(x, y);
    if (top && box.contains(top)) hits.push({ start: e.hasAttribute('data-tapme'), el: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''), text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30), rect: [r.left, r.top, r.right, r.bottom].map(Math.round) });
  }
  const S = globalThis.BBStation; return { box: [b.left, b.top, b.right, b.bottom].map(Math.round), cls: box.className, live: !!S?.live, hits };
}

async function check(path) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(), name = basename(path, '.html'), res = { page: name };
  await ctx.addInitScript((AT) => {
    // 30 s into a four-minute radio slot: past Sexchun 8's intro, so the first touch opens the video box at once.
    const real = Date.now, shift = AT * 1000 - (real() % 240000); Date.now = () => real() + shift;
    window.__clicks = []; addEventListener('click', (e) => { const t = e.target; window.__clicks.push({ tapped: !!t.closest?.('[data-tapme]'), radio: !!t.closest?.('.sx8'), el: t.tagName + (t.id ? '#' + t.id : '') }); }, true);
  }, +(process.env.SLOT_AT ?? 30));
  await page.route('**/*', (r) => { const u = new URL(r.request().url()); return (u.origin !== origin && !(YT_OK && /(^|\.)(youtube-nocookie\.com|youtube\.com|ytimg\.com|googlevideo\.com|ggpht\.com|google\.com|gstatic\.com|googleapis\.com|doubleclick\.net)$/.test(u.hostname))) || u.pathname.startsWith('/api/') ? r.abort() : r.continue(); });
  try {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForSelector('.sx8', { timeout: 30000 }); await page.waitForTimeout(3000);
    const own = { 'bullet-train': /KANSAS CITY\s*→/i }[name]; // pages whose start button says where it goes
    let btn = page.locator('button:visible, [role=button]:visible').filter({ hasText: own || START }).first();
    if (!(await btn.count())) btn = page.locator('button:visible:not(.sx8 *), [role=button]:visible:not(.sx8 *)').first();
    if (!(await btn.count())) { res.skip = 'no button on the first screen'; return res; }
    res.button = (await btn.innerText()).trim().replace(/\s+/g, ' ').slice(0, 30);
    await btn.evaluate((e, SCROLL) => { e.setAttribute('data-tapme', ''); if (SCROLL !== 'none') e.scrollIntoView({ block: SCROLL }); }, process.env.SCROLL || 'center'); await page.waitForTimeout(400); // a player scrolls to it first
    const r = await btn.boundingBox(); if (!r || r.y + r.height / 2 > 844 || r.y + r.height / 2 < 0) { res.skip = 'start button off screen: ' + res.button; return res; }
    // A player looks before tapping: wait (up to 3 s) until the box has finished sliding out of the way.
    for (let k = 0, last = ''; k < 20; k++) { const now = await page.evaluate(() => JSON.stringify(document.querySelector('.sx8')?.getBoundingClientRect())); if (now === last) break; last = now; await page.waitForTimeout(150); }
    res.radioBefore = await page.evaluate(() => !!globalThis.BBStation?.live);
    res.boxBefore = await page.evaluate(() => { const b = document.querySelector('.sx8')?.getBoundingClientRect(); return b && [b.left, b.top, b.right, b.bottom].map(Math.round); }); res.tapAt = [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)];
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    await page.waitForTimeout(2500);
    const clicks = await page.evaluate(() => window.__clicks);
    res.firstClick = clicks[0] || null; res.reached = !!clicks[0]?.tapped; res.stolen = clicks.some((c) => c.radio);
    res.after = await page.evaluate(covered); res.radioOn = res.after.live;
    // The page may change under the box after the tap (a menu opens, a card expands): the box gets 3 s to step aside.
    for (let k = 0; k < 6 && res.after.hits?.length; k++) { await page.waitForTimeout(500); res.after = await page.evaluate(covered); res.settledMs = 2500 + 500 * (k + 1); }
    // A second touch on the first game control: it must reach that control, not the radio.
    // On a known-limit page, a control already listed as covered is skipped here (it is reported above).
    const ctl = await page.evaluate((skip) => { const box = document.querySelector('.sx8'); for (const e of document.querySelectorAll('button, [role=button]')) { if (box?.contains(e) || (skip && box && (() => { const r = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; })()) || e.closest('[data-tapme]') || (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue; const r = e.getBoundingClientRect(); if (r.width < 20 || r.height < 20 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue; if (/^(a|button)$/i.test(e.tagName) && (e.getAttribute('href') || '').length > 1) continue; return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30) }; } return null; }, !!FULL[name]);
    if (ctl) { const top = await page.evaluate(([x, y]) => { const t = document.elementFromPoint(x, y); return t ? { radio: !!t.closest('.sx8'), el: t.tagName } : null; }, [ctl.x, ctl.y]); res.control = { text: ctl.text, radio: !!top?.radio }; }
    if (out) await page.screenshot({ path: join(out, `${name}-390x844.jpg`), type: 'jpeg', quality: 65 });
    res.ok = res.reached && !res.stolen && !res.control?.radio && res.radioOn && (!res.after.hits.length || (FULL[name] && !res.after.hits.some((h) => h.start)));
    if (FULL[name] && res.after.hits.length) res.limit = FULL[name];
  } catch (e) { res.error = String(e.message || e).split('\n')[0]; }
  finally { await ctx.close(); }
  return res;
}

// Pages where the game's own buttons fill the whole phone screen: no 210×305 spot (the box with YouTube's 200×200 minimum
// player) is clear of all of them. The first touch must still reach its button and the start button must stay clear;
// the box may cover other buttons there, which the page scrolls out from under it.
const FULL = { index: 'the casino hall: menu buttons above, room doors below, on every part of the screen' };
const results = []; let i = 0;
await Promise.all([...Array(+(process.env.WORKERS || 2)).keys()].map(async () => { while (i < pages.length) { const r = await check(pages[i++]); results.push(r); console.log(JSON.stringify({ page: r.page, button: r.button, reached: r.reached, stolen: r.stolen, radioOn: r.radioOn, covered: r.after?.hits?.map((h) => h.text || h.el), control: r.control, limit: r.limit, skip: r.skip, error: r.error, ok: r.ok })); } }));
results.sort((a, b) => a.page.localeCompare(b.page));
if (out) await writeFile(join(out, 'report.json'), JSON.stringify(results, null, 1));
await browser.close(); server.close();
const bad = results.filter((r) => !r.skip && !r.ok);
if (bad.length) { console.error('FAIL: ' + bad.map((r) => r.page + (r.error ? ' (' + r.error + ')' : '')).join(', ')); process.exitCode = 1; }
else console.log(`PASS: first touch reaches the button on ${results.filter((r) => !r.skip).length} pages; the radio comes on and covers no control (known limit: ${results.filter((r) => r.limit).map((r) => r.page).join(', ') || 'none'}; ${results.filter((r) => r.skip).length} skipped: ${results.filter((r) => r.skip).map((r) => r.page).join(', ') || 'none'}).`);
