// Exercise the compiled scene without contacting external services or joining multiplayer.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
const root = resolve('dist-casino'), out = 'engine/axiom/visual-output/anchorage-panel';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
try {
  for (const [width,height] of [[1280,720],[390,844],[844,390]]) {
    const touch = width < 1000;
    const page = await browser.newPage({viewport:{width,height}, deviceScaleFactor:1, hasTouch:touch, isMobile:touch,
      reducedMotion:'reduce', serviceWorkers:'block'});
    page.setDefaultTimeout(90000);
    const errors = [];
    let calls = 0, spaceCalls = 0;
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)});
    await page.routeWebSocket(/.*/, ws=>ws.close());
    await page.route('**/*',async route=>{
      const req = route.request(), url = new URL(req.url());
      if (url.href === 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=water_level&application=BluebackGaming&range=1&datum=MLLW&station=9455920&time_zone=gmt&units=metric&format=json') {
        calls++;
        if (width === 844) return route.abort();
        assert.equal(req.headers().referer,undefined);
        const t = new Date(Date.now()-40*60000).toISOString().slice(0,16).replace('T',' ');
        return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
          metadata:{id:'9455920'},data:[{t,v:'8.095',q:'p',f:'0,0,0,0'}]
        }});
      }
      if (url.href === 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json') {
        spaceCalls++;
        if (width === 844) return route.abort();
        assert.equal(req.headers().referer,undefined);
        assert.equal(req.headers().cookie,undefined);
        // Reproduce a valid SWPC response arriving beyond the water gauges' 8 s deadline.
        if (width === 1280) await new Promise(resolve=>setTimeout(resolve,9500));
        const time_tag = new Date(Date.now()-20*60000).toISOString().slice(0,16)+':00';
        return route.fulfill({headers:{'access-control-allow-origin':'*'},json:[{time_tag,kp_index:1,estimated_kp:1.33,kp:'1P'}]});
      }
      if (url.origin !== 'https://blueback.test' || req.method() !== 'GET' || url.pathname.startsWith('/api/') ||
          /\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname)) return route.abort();
      const file = resolve(root,'.'+url.pathname);
      if (!file.startsWith(root+'/')) return route.abort();
      const body = await readFile(file).catch(()=>null);
      return body ? route.fulfill({body,contentType:types[extname(file)]||'application/octet-stream'}) : route.fulfill({status:404,body:''});
    });
    try {
      await page.goto('https://blueback.test/casino-floor/truth-ave.html?city=anc&quality=low',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.TruthAve?.city==='anc' && !document.querySelector('#btn-start').disabled);
      const activate = async locator => touch ? locator.tap() : locator.click();
      await activate(page.locator('#btn-start'));
      await page.waitForFunction(()=>document.body.dataset.phase==='running');
      await page.keyboard.press('p');
      await page.locator('#pause-modal').waitFor({state:'visible'});
      const button = page.getByRole('button',{name:'Check Anchorage water level · NOAA'});
      const space = page.getByRole('button',{name:'Check global space weather · NOAA'});
      const tideStatus = page.locator('#live-feeds > [role=status]');
      const kpStatus = space.locator('..').getByRole('status');
      assert.equal(calls,0); assert.equal(spaceCalls,0);
      assert.match(await button.innerText(),/Anchorage/);
      assert.equal(await page.locator('#live-feeds a[href*="modot"]').count(),0);
      if (touch) await button.tap(); else {await button.focus(); await page.keyboard.press('Enter');}
      await page.waitForFunction(()=>/Delayed observation|Reading unavailable/.test(document.querySelector('#live-feeds [role=status]').textContent));
      const label = await tideStatus.innerText();
      assert.match(label,width===844 ? /unavailable/ : /Delayed observation.*8\.095 m/);
      await button.dispatchEvent('click');
      assert.equal(calls,1); assert.equal(spaceCalls,0);
      const details=page.locator('#anchorage-space-weather');
      assert.equal(await details.getAttribute('open'),null);
      // Resume must stay above the new collapsed section in both DOM and layout.
      const resume=page.locator('#btn-resume');
      assert.equal(await details.evaluate(el=>el.previousElementSibling.id),'btn-resume');
      assert.ok(await resume.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight}));
      await page.screenshot({path:out+'/'+width+'-collapsed.jpg',quality:75});
      await activate(details.locator('summary'));
      assert.notEqual(await details.getAttribute('open'),null);
      if(touch) await space.tap(); else {await space.focus();await page.keyboard.press('Enter');}
      await page.waitForFunction(()=>/Delayed estimate|Space weather estimate unavailable/.test(document.querySelector('#anchorage-space-weather [role=status]')?.textContent));
      const spaceLabel=await kpStatus.innerText();
      assert.match(spaceLabel,width===844?/Space weather estimate unavailable/:/Delayed estimate.*Global Kp 1\.33 \/ 9/);
      await space.dispatchEvent('click');assert.equal(spaceCalls,1);assert.equal(calls,1);
      assert.equal(await tideStatus.innerText(),label);
      assert.equal(await page.getByRole('link',{name:'NOAA SWPC product (new tab)'}).getAttribute('rel'),'noopener noreferrer');
      assert.ok(await page.locator('.pause-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await page.screenshot({path:out+'/'+width+'.jpg',quality:75});
      await activate(page.locator('#btn-resume'));
      await page.locator('#pause-modal').waitFor({state:'hidden'});
      assert.equal(await page.locator('body').getAttribute('data-phase'),'running');
      assert.deepEqual(errors,[]);
      console.log({width,height,calls,label,spaceCalls,spaceLabel,resumed:true});
    } catch (e) {
      await page.screenshot({path:out+'/'+width+'-failed.jpg',timeout:10000}).catch(()=>{});
      throw e;
    } finally {await page.close()}
  }
} finally {await browser.close()}
