/**
 * Sexchun 8 Radio layout survey: every page the build puts the radio on, at desktop (1280×720), phone upright
 * (390×844) and phone on its side (844×390). Each page is opened, started once if it has an obvious Start/Play
 * button, and the radio box is measured in two states: as drawn (idle) and as it is while a song plays (the
 * 200×200 YouTube player shown; a blank stand-in iframe here, since the survey runs offline). Every visible
 * gauge, control or text element the box intersects is listed with measured rectangles.
 *
 *   npm run build:casino && node deploy/survey-radio.mjs
 *   env: PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, ASSET_DIR (default dist-casino), OUT (json + shots),
 *        PAGES (comma list, optional), SHOTS (comma list of page names to screenshot), STRICT=1 (exit 1 on any
 *        gauge/control overlap)
 * Offline: no live accounts, multiplayer, wagering or API requests.
 */
import { resolve, join, basename } from 'node:path';
import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir = resolve(process.env.ASSET_DIR || 'dist-casino'), out = resolve(process.env.OUT || 'radio-survey'); await mkdir(out, { recursive: true });
const server = localServer(new MachineCore(openStore()), { assetsDir: dir }); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let browser = await launch(); // relaunched if it crashes partway (a long survey on a small machine)
const VIEWS = [['desktop', 1280, 720, false], ['phone', 390, 844, true], ['phone-land', 844, 390, true]];
let pages = [];
for (const f of await readdir(join(dir, 'casino-floor'))) if (f.endsWith('.html') && (await readFile(join(dir, 'casino-floor', f), 'utf8')).includes('data-sexchun8')) pages.push('/casino-floor/' + f);
if ((await readFile(join(dir, 'room.html'), 'utf8')).includes('data-sexchun8')) pages.push('/room.html');
if (process.env.PAGES) { const want = process.env.PAGES.split(','); pages = pages.filter((p) => want.includes(basename(p, '.html'))); }
const shots = new Set((process.env.SHOTS || '').split(',').filter(Boolean));

/* Runs in the page: what the box covers. */
function measure(state) {
  const box = document.querySelector('.sx8'); if (!box) return { none: true };
  const W = innerWidth, H = innerHeight;
  if (state === 'tv') { const v = box.querySelector('.sx8-v'), S = globalThis.BBStation; const fs = v.querySelectorAll('iframe'); if (fs.length > 1) for (const f of fs) if (f.srcdoc) f.remove(); // the station made its own player: drop the stand-in
    if (!v.querySelector('iframe')) { const f = document.createElement('iframe'); f.srcdoc = '<body style="margin:0;background:#111;color:#888;font:12px sans-serif;display:grid;place-items:center;height:100vh">YouTube player 200×200 (stand-in)'; f.title = 'stand-in'; f.dataset.standin = ''; f.width = 200; f.height = 200; v.append(f); }
    // Stay in the playing look even when the station redraws (it would otherwise drop the class: no real song here).
    if (S && !S.pinned) { S.pinned = true; const d = S.draw.bind(S); S.draw = () => { d(); box.classList.add('on', 'tv'); }; } box.classList.add('on', 'tv'); }
  const b = box.getBoundingClientRect(), R = (r) => [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
  const seen = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
  const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const kind = (e) => { const t = e.tagName, c = (e.id + ' ' + (typeof e.className === 'string' ? e.className : '')).toLowerCase();
    if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t) || /button|slider|switch|tab/.test(e.getAttribute('role') || '')) return 'control';
    if (/^(CANVAS|SVG|PROGRESS|METER|VIDEO|IFRAME)$/i.test(t) || /gauge|meter|fuel|depth|budget|speed|dash|bar|dial|compass|map|hp|health|ammo|clock/.test(c)) return 'gauge';
    return ownText(e) ? 'text' : null; };
  const hits = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (box.contains(e) || e.closest('script,style,noscript,template')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.width * r.height > W * H * 0.3) continue;
    if (r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom) continue;
    if (r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
    const k = kind(e); if (!k || !seen(e)) continue;
    // Only the part a scrolling or clipping ancestor leaves visible counts: a control scrolled out of its panel is not under the box.
    let L = r.left, T = r.top, Rr = r.right, B = r.bottom;
    for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const q = n.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); Rr = Math.min(Rr, q.right); B = Math.min(B, q.bottom); } if (s.position === 'fixed') break; }
    const ix = Math.min(Rr, b.right) - Math.max(L, b.left), iy = Math.min(B, b.bottom) - Math.max(T, b.top);
    if (ix < 2 || iy < 2) continue;
    hits.push({ kind: k, el: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''), text: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), rect: R(r), covered: Math.round(ix * iy) });
  }
  // Keep the outermost of nested hits of the same kind with the same text.
  const out = (r) => r.left < 0 || r.top < 0 || r.right > W || r.bottom > H, sw = box.querySelector('.sx8-sw')?.getBoundingClientRect();
  const off = out(b), switchOff = !!sw && (out(sw) || sw.left < b.left || sw.right > b.right || sw.top < b.top || sw.bottom > b.bottom);
  return { box: R(b), cls: box.className, off, switchOff, area: Math.round(b.width * b.height), share: +(b.width * b.height / (W * H)).toFixed(3), widthShare: +(b.width / W).toFixed(2), hits };
}

async function survey(path, [view, width, height, mobile]) {
  if (!browser.isConnected()) browser = await launch();
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  const page = await ctx.newPage(), name = basename(path, '.html');
  await ctx.addInitScript(() => { let seed = 824911; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; });
  await page.route('**/*', (r) => { const u = new URL(r.request().url()); return u.origin !== origin || u.pathname.startsWith('/api/') ? r.abort() : r.continue(); });
  const res = { page: name, view };
  try {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 150000 });
    await page.waitForSelector('.sx8', { timeout: 30000 }); await page.waitForTimeout(3500);
    const start = page.locator('button:visible, [role=button]:visible').filter({ hasText: /^\s*(▶\s*)?(start|play|begin|drive|launch|enter|go|ride|fly|race|cast off|set sail|dive|board|deal|let'?s)\b/i }).first();
    if (await start.count()) { res.started = (await start.innerText()).trim().slice(0, 30); try { if (mobile) await start.tap({ timeout: 5000 }); else await start.click({ timeout: 5000 }); } catch { res.started += ' (click failed)'; } await page.waitForTimeout(4000); }
    res.idle = await page.evaluate(measure, 'idle');
    if (shots.has(name)) await page.screenshot({ path: join(out, `${name}-${view}-idle.jpg`), type: 'jpeg', quality: 70 });
    await page.evaluate(measure, 'tv'); await page.waitForTimeout(2200); // the box gets a moment to find its spot once it has grown
    res.tv = await page.evaluate(measure, 'tv');
    if (shots.has(name)) await page.screenshot({ path: join(out, `${name}-${view}-playing.jpg`), type: 'jpeg', quality: 70 });
  } catch (e) { res.error = String(e.message || e).split('\n')[0]; }
  await ctx.close().catch(() => {}); return res;
}

const jobs = []; for (const p of pages) for (const v of VIEWS) jobs.push([p, v]);
const results = []; let i = 0;
await Promise.all([...Array(+(process.env.WORKERS || 2)).keys()].map(async () => { while (i < jobs.length) { const j = jobs[i++]; const r = await survey(...j).catch(async (e) => { browser = await launch(); return { page: j[0].replace(/.*\//, '').replace('.html', ''), view: j[1][0], error: String(e.message || e).split('\n')[0] }; }); results.push(r); const n = (s) => s ? s.hits.filter((h) => h.kind !== 'text').length + '/' + s.hits.length : '-'; console.log(`${r.page.padEnd(18)} ${r.view.padEnd(10)} idle ${n(r.idle)} tv ${n(r.tv)} box ${r.tv?.box || ''}${r.error ? ' ERR ' + r.error : ''}`); } }));
results.sort((a, b) => (a.page + a.view).localeCompare(b.page + b.view));
await writeFile(join(out, 'survey.json'), JSON.stringify(results, null, 1));
await browser.close(); server.close();
const bad = results.filter((r) => [r.tv, r.idle].some((s) => s && (s.off || s.switchOff || s.hits.some((h) => h.kind !== 'text'))));
console.log(`${results.length} page views; ${bad.length} with a gauge or control under the radio box, or the box or its switch outside the screen.`);
if (process.env.STRICT && bad.length) process.exitCode = 1;
