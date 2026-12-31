// Exercise the compiled scene without contacting external services or joining multiplayer.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
const root = resolve('dist-casino'), out = 'engine/axiom/visual-output/london-panel';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const boardURL = 'https://www.nationalrail.co.uk/live-trains/departures/london-waterloo/';
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
try {
  for (const [width,height] of [[1280,720],[390,844],[844,390]]) {
    const touch = width < 1000;
    const page = await browser.newPage({viewport:{width,height}, deviceScaleFactor:1, hasTouch:touch, isMobile:touch,
      reducedMotion:'reduce', serviceWorkers:'block'});
    page.setDefaultTimeout(90000);
    const errors = [];
    let calls = 0, boardVisits = 0;
    await page.context().route(boardURL, route => {
      boardVisits++;
      assert.equal(route.request().headers().referer, undefined);
      return route.fulfill({contentType:'text/html', body:'<title>Waterloo fixture</title>'});
    });
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)});
    await page.routeWebSocket(/.*/, ws=>ws.close());
    await page.route('**/*',async route=>{
      const req = route.request(), url = new URL(req.url());
      if (url.href === 'https://environment.data.gov.uk/flood-monitoring/id/stations/3400TH/readings?latest') {
        calls++;
        if (width === 844) return route.abort();
        const dateTime = new Date(Date.now()-70*60000).toISOString().replace(/\.\d+Z$/,'Z');
        return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{items:[{
          measure:'http://environment.data.gov.uk/flood-monitoring/id/measures/3400TH-level-stage-i-15_min-mASD', dateTime, value:4.552
        }]}});
      }
      if (url.origin !== 'https://blueback.test' || req.method() !== 'GET' || url.pathname.startsWith('/api/') ||
          /\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname)) return route.abort();
      const file = resolve(root,'.'+url.pathname);
      if (!file.startsWith(root+'/')) return route.abort();
      const body = await readFile(file).catch(()=>null);
      return body ? route.fulfill({body,contentType:types[extname(file)]||'application/octet-stream'}) : route.fulfill({status:404,body:''});
    });
    try {
      await page.goto('https://blueback.test/casino-floor/truth-ave.html?city=ldn&quality=low',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.TruthAve?.city==='ldn' && !document.querySelector('#btn-start').disabled);
      const activate = async locator => touch ? locator.tap() : locator.click();
      await activate(page.locator('#btn-start'));
      await page.waitForFunction(()=>document.body.dataset.phase==='running');
      await page.keyboard.press('p');
      await page.locator('#pause-modal').waitFor({state:'visible'});
      const button = page.locator('#live-feeds button');
      assert.equal(calls,0);
      assert.equal(boardVisits,0);
      const board = page.getByRole('link', {name:'National Rail · Waterloo departures (new tab)'});
      assert.equal(await board.count(), 1);
      assert.ok(await board.evaluate(link => {
        const bounds = link.getBoundingClientRect();
        const gaugeLink = document.querySelector('#live-feeds a.live-link');
        return bounds.height >= 24 && getComputedStyle(link).color === getComputedStyle(gaugeLink).color;
      }));
      assert.equal(await board.getAttribute('href'), boardURL);
      assert.equal(await board.getAttribute('target'), '_blank');
      assert.equal(await board.getAttribute('rel'), 'noopener noreferrer');
      assert.ok(await page.locator('#btn-resume').evaluate((resume, target) => {
        const link = document.querySelector('a[href="' + target + '"]');
        return !!(resume.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING);
      }, boardURL));
      const [boardPage] = await Promise.all([
        page.waitForEvent('popup'),
        touch ? board.tap() : board.press('Enter'),
      ]);
      await boardPage.waitForLoadState('domcontentloaded');
      assert.equal(await boardPage.title(), 'Waterloo fixture');
      assert.equal(await boardPage.evaluate(() => window.opener), null);
      await boardPage.close();
      assert.equal(boardVisits,1);
      assert.equal(calls,0);
      assert.equal(await page.locator('#live-feeds a[href*="modot"]').count(),0);
      if (touch) await button.tap(); else {await button.focus(); await page.keyboard.press('Enter');}
      await page.waitForFunction(()=>/Delayed observation|Reading unavailable/.test(document.querySelector('#live-feeds [role=status]').textContent));
      const label = await page.locator('#live-feeds [role=status]').innerText();
      assert.match(label,width===844 ? /unavailable/ : /Delayed observation.*4\.552 m/);
      await button.dispatchEvent('click');
      assert.equal(calls,1);
      assert.ok(await page.locator('.pause-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await page.screenshot({path:out+'/'+width+'.jpg',quality:75});
      await activate(page.locator('#btn-resume'));
      await page.locator('#pause-modal').waitFor({state:'hidden'});
      assert.equal(await page.locator('body').getAttribute('data-phase'),'running');
      assert.deepEqual(errors,[]);
      await page.keyboard.press('p');
      await page.locator('#pause-modal').waitFor({state:'visible'});
      assert.equal(await board.count(),1);
      assert.equal(boardVisits,1);
      await activate(page.locator('#btn-resume'));
      await page.locator('#pause-modal').waitFor({state:'hidden'});
      console.log({width,height,calls,boardVisits,label,resumed:true});
    } catch (e) {
      await page.screenshot({path:out+'/'+width+'-failed.jpg',timeout:10000}).catch(()=>{});
      throw e;
    } finally {await page.close()}
  }
} finally {await browser.close()}
