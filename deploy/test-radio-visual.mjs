// Sexchun 8 Radio in a real browser, with a stand-in for YouTube's player that answers the way the real one does. ONLY=truth-ave,heavell CHROME_PATH=... node deploy/test-radio-visual.mjs [outdir]
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer, openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const out = process.argv[2] || 'radio-shots', only = (process.env.ONLY || 'truth-ave,stl-nights,heavell,killa-city,estates,black-salt,room').split(','); mkdirSync(out, {recursive: true});
const server = localServer(new MachineCore(openStore(), 'k'.repeat(32)), {assetsDir: 'dist-casino', kcFetch: fakeSources()}); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port;
const FAKE = `<body style="margin:0;background:#234;color:#fff;font:14px sans-serif">YouTube stand-in<script>let v='',s=-1;const say=(e,i)=>parent.postMessage(JSON.stringify({event:e,info:i}),'*');addEventListener('message',(e)=>{const d=JSON.parse(e.data);if(d.event==='listening')say('onReady');if(d.func==='loadVideoById'){v=d.args[0].videoId;document.title=JSON.stringify(d.args[0]);document.body.textContent='Playing '+v+' from '+d.args[0].startSeconds+'s';say('onStateChange',1)}if(d.func==='pauseVideo')say('onStateChange',2);if(d.func==='stopVideo')say('onStateChange',5);if(d.func==='setVolume')window.vol=d.args[0]})</script>`;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']}); let failed = false; const res = {}, check = (n, ok, more = '') => { res[n] = (ok ? 'ok ' : 'FAIL ') + more; if (!ok) failed = true; };
for (const [w, h] of [[1280, 720], [390, 844]]) for (const g of only) {
  if (w < 500 && !['truth-ave', 'heavell'].includes(g)) continue; const tag = g + (w < 500 ? '-phone' : ''), ctx = await browser.newContext({viewport: {width: w, height: h}, isMobile: w < 500, hasTouch: w < 500}), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security/i.test(m.text())) errors.push(m.text().slice(0, 240)); });
  await page.route((u) => u.origin !== origin && /^https?:$/.test(u.protocol), (r) => (/youtube-nocookie\.com\/embed/.test(r.request().url()) ? r.fulfill({contentType: 'text/html', body: FAKE}) : r.abort()));
  try {
    await page.goto(`${origin}/${g}${g === 'room' ? '?game=blackjack' : g === 'truth-ave' ? '?quality=low' : ''}`, {waitUntil: 'domcontentloaded'}); await page.waitForSelector('.sx8', {timeout: 60000}); await page.waitForTimeout(2500);
    check(tag + ' waits for you', await page.evaluate(() => !BBStation.live && BBStation.on));
    await page.evaluate(() => { BBStation.begin(); const t = Date.now, wait = 240 - (t() / 1000) % 240; if (wait > 200) Date.now = () => t() + (60 - (240 - wait)) * 1000; }); await page.waitForTimeout(4500); const s = await page.evaluate(() => ({song: BBStation.air.song.id, yt: BBStation.yt, gap: BBStation.gap, wave: BBStation.wave.on, now: document.querySelector('.sx8-now').textContent, box: document.querySelector('.sx8').getBoundingClientRect().toJSON()}));
    check(tag + ' plays', g === 'black-salt' ? s.gap && s.wave && !(await page.$('.sx8 iframe')) : s.yt === 1 && !s.wave || s.now.length > 25, JSON.stringify(s)); await page.screenshot({path: `${out}/${tag}.png`, timeout: 120000});
    await page.evaluate(() => document.querySelector('.sx8-sw').click()); await page.waitForTimeout(300); check(tag + ' off', await page.evaluate(() => !BBStation.on && !BBStation.wave.on && BBStation.yt !== 1 && JSON.parse(localStorage.getItem('bb-sexchun8-v1')).on === false)); check(tag + ' clean', !errors.length, errors[0] || '');
  } catch (e) { check(tag, false, String(e.message).slice(0, 200) + ' | ' + (errors[0] || '')); } await ctx.close();
}
console.log(JSON.stringify(res, null, 1)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
