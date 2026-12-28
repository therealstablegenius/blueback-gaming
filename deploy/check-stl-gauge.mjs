// Exercise the compiled scene without contacting external services or joining multiplayer.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
const root = resolve('dist-casino'), out = 'engine/axiom/visual-output/stl-gauge-panel';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
try {
  for (const world of ['kc','kc-highway','truth','highway','jefferson','columbia']) for (const [width,height] of [[1280,720],[390,844],[844,390]]) {
    const touch = width < 1000;
    const jc = world === 'jefferson', como = world === 'columbia';
    const riders = world === 'kc' || world === 'kc-highway';
    const city = riders ? 'kc' : jc ? 'jc' : como ? 'como' : 'stl';
    const station = jc ? 'USGS-06910450' : como ? 'USGS-06910230' : 'USGS-07010000';
    const page = await browser.newPage({viewport:{width,height}, deviceScaleFactor:1, hasTouch:touch, isMobile:touch,
      reducedMotion:(jc || riders) && !touch ? 'no-preference' : 'reduce', serviceWorkers:'block'});
    page.setDefaultTimeout(90000);
    const errors = [];
    if(world==='highway')await page.addInitScript(()=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;Storage.prototype.getItem=function(k){if(k==='bb-stl-07010000-stage-ft-v1')throw Error('test storage disabled');return get.call(this,k)};Storage.prototype.setItem=function(k,v){if(k==='bb-stl-07010000-stage-ft-v1')throw Error('test storage disabled');return set.call(this,k,v)}});
    let calls = 0, hubRequests = 0, boardRequests = 0, streetcarRequests = 0, kansasRequests = 0;
    const hub = 'https://lets.ridekc.org/', board = 'https://flykc.com/flight-information';
    const streetcar = 'https://kcstreetcar.org/how-to-ride/arrival-times/', kansas = 'https://www.kandrive.gov/';
    // Stub the first external navigation too. A popup's first request bypasses page.route().
    await page.context().route('**/*', async r => {
      const href=r.request().url();
      if(href===hub) hubRequests++;
      else if(href===board) boardRequests++;
      else if(href===streetcar) streetcarRequests++;
      else if(href===kansas) kansasRequests++;
      else return r.abort();
      assert.equal(r.request().headers().referer, undefined);
      return r.fulfill({contentType:'text/html', body:'<title>Test transit destination</title>'});
    });
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)});
    await page.routeWebSocket(/.*/, ws=>ws.close());
    await page.route('**/*',async route=>{
      const req = route.request(), url = new URL(req.url());
      if (url.hostname === 'lets.ridekc.org') {hubRequests++; return route.abort();}
      if (url.hostname === 'kcstreetcar.org') {streetcarRequests++; return route.abort();}
      if (url.hostname === 'www.kandrive.gov') {kansasRequests++; return route.abort();}
      if (url.hostname === 'flykc.com') {boardRequests++; return route.abort();}
      if (url.href === 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?monitoring_location_id=' + station + '&parameter_code=00065&limit=2&f=json') {
        calls++;
        if (width === 844) return route.abort();
        assert.equal(req.headers().referer,undefined);
        const t = new Date(Date.now()-75*60000).toISOString().slice(0,19)+'Z';
        return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
          type:'FeatureCollection',features:[{type:'Feature',properties:{monitoring_location_id:station,parameter_code:'00065',statistic_id:'00011',unit_of_measure:'ft',value:jc?'7.43':como?'4.02':'2.37',time:t,qualifier:null,approval_status:'Provisional'}}]
        }});
      }
      if (url.origin !== 'https://blueback.test' || req.method() !== 'GET' || url.pathname.startsWith('/api/') ||
          /\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname)) return route.abort();
      const file = resolve(root,'.'+url.pathname);
      if (!file.startsWith(root+'/')) return route.abort();
      const body = await readFile(file).catch(()=>null);
      return body ? route.fulfill({body,contentType:types[extname(file)]||'application/octet-stream'}) : route.fulfill({status:404,body:''});
    });
    try {
      const activate = async locator => touch ? locator.tap() : locator.click();
      const openHighwayLive=async()=>{
        if(await page.locator('body').evaluate(el=>el.classList.contains('ph-on'))){
          await activate(page.locator('#ph-menu'));
          await activate(page.locator('#ph-tabs').getByRole('button',{name:'LIVE',exact:true}));
        } else await activate(page.locator('#i70-live-btn'));
      };
      const truth=!world.endsWith('highway'), list=truth?'#live-feeds':'#i70-live-list', panel=truth?'#pause-modal':'#i70-live', resume=truth?'#btn-resume':'#i70-live-close';
      if(truth){
        await page.goto('https://blueback.test/casino-floor/truth-ave.html?city='+city+'&quality=low',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(id=>window.TruthAve?.city===id && !document.querySelector('#btn-start').disabled,city);
        await activate(page.locator('#btn-start'));await page.waitForFunction(()=>document.body.dataset.phase==='running');await page.keyboard.press('p');
      }else{
        await page.goto('https://blueback.test/casino-floor/i70.html?quality=low',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.I70?.start);
        await activate(page.locator(riders ? '[data-mode="castle"]' : '[data-mode="gates"]'));await activate(page.locator('#i70-go'));
        await page.waitForFunction(()=>I70.st.phase==='drive');await openHighwayLive();
      }
      await page.locator(panel).waitFor({state:'visible'});
      const link=page.locator(list+' a[href="https://lets.ridekc.org/"]');
      const flightLink=page.locator(list+' a[href="https://flykc.com/flight-information"]');
      const streetcarLink=page.locator(list+' a[href="'+streetcar+'"]');
      const kansasLink=page.locator(list+' a[href="'+kansas+'"]');
      assert.equal(await kansasLink.count(),riders?1:0);assert.equal(kansasRequests,0);
      assert.equal(await streetcarLink.count(),riders?1:0);
      assert.equal(streetcarRequests,0);
      assert.equal(await link.count(),riders?1:0);
      assert.equal(await flightLink.count(),riders?1:0);
      assert.equal(boardRequests,0);
      if (riders) {
        assert.equal(hubRequests,0);
        assert.equal(calls,0);
        assert.equal(await link.getAttribute('target'),'_blank');
        assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
        assert.match(await link.innerText(),/ridekc.*predictions.*new tab/i);
        await link.scrollIntoViewIfNeeded();
        assert.ok(await page.locator(panel).evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await page.screenshot({path:out+'/'+world+'-'+width+'.jpg',quality:75});
        const popupEvent=page.context().waitForEvent('page',{timeout:30000});
        if(touch) await link.tap(); else {await link.focus(); await page.keyboard.press('Enter');}
        const popup=await popupEvent;
        await popup.waitForLoadState('domcontentloaded');
        assert.equal(popup.url(),hub);
        assert.equal(await popup.evaluate(()=>window.opener===null),true);
        assert.equal(hubRequests,1);
        await popup.close();
        assert.equal(await flightLink.getAttribute('target'),'_blank');
        assert.equal(await flightLink.getAttribute('rel'),'noopener noreferrer');
        assert.match(await flightLink.innerText(),/MCI.*arrivals and departures.*new tab/i);
        await flightLink.scrollIntoViewIfNeeded();
        await page.screenshot({path:out+'/'+world+'-'+width+'-mci.jpg',quality:75});
        const flightEvent=page.context().waitForEvent('page',{timeout:30000});
        if(touch)await flightLink.tap();else{await flightLink.focus();await page.keyboard.press('Enter');}
        const flightPopup=await flightEvent;
        await flightPopup.waitForLoadState('domcontentloaded');
        assert.equal(flightPopup.url(),board);
        assert.equal(await flightPopup.evaluate(()=>window.opener===null),true);
        assert.equal(boardRequests,1);assert.equal(hubRequests,1);
        await flightPopup.close();
        assert.equal(await streetcarLink.getAttribute('target'),'_blank');
        assert.equal(await streetcarLink.getAttribute('rel'),'noopener noreferrer');
        assert.match(await streetcarLink.innerText(),/KC Streetcar.*arrival predictions.*new tab/);
        const streetcarEvent=page.context().waitForEvent('page',{timeout:30000});
        if(touch) await streetcarLink.tap(); else {await streetcarLink.focus();await page.keyboard.press('Enter');}
        const streetcarPopup=await streetcarEvent;
        await streetcarPopup.waitForLoadState('domcontentloaded');
        assert.equal(streetcarPopup.url(),streetcar);
        assert.equal(await streetcarPopup.evaluate(()=>window.opener===null),true);
        assert.equal(streetcarRequests,1);
        await streetcarPopup.close();
        assert.equal(await kansasLink.getAttribute('target'),'_blank');
        assert.equal(await kansasLink.getAttribute('rel'),'noopener noreferrer');
        assert.match(await kansasLink.innerText(),/KDOT.*Kansas road conditions and work zones.*new tab/);
        await kansasLink.scrollIntoViewIfNeeded();
        assert.ok(await page.locator(panel).evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        const kansasEvent=page.context().waitForEvent('page',{timeout:30000});
        if(touch) await kansasLink.tap(); else {await kansasLink.focus();await page.keyboard.press('Enter');}
        const kansasPopup=await kansasEvent;
        await kansasPopup.waitForLoadState('domcontentloaded');
        assert.equal(kansasPopup.url(),kansas);
        assert.equal(await kansasPopup.evaluate(()=>window.opener===null),true);
        assert.equal(kansasRequests,1);
        await kansasPopup.close();
        await page.screenshot({path:out+'/'+world+'-'+width+'-kdot.jpg',quality:75});
        await activate(page.locator(resume));
        await page.locator(panel).waitFor({state:'hidden'});
        if(truth)assert.equal(await page.locator('body').getAttribute('data-phase'),'running');
        else assert.equal(await page.evaluate(()=>I70.st.phase),'drive');
        assert.deepEqual(errors,[]);
        console.log({world,width,height,hubRequests,boardRequests,streetcarRequests,kansasRequests,resumed:true});
        continue;
      }
      const button=page.locator(list+' button'), status=page.locator(list+' [role=status]');
      assert.equal(calls,0);assert.match(await button.innerText(),jc ? /Missouri River level/ : como ? /Hinkson Creek level/ : /Mississippi River level/);
      assert.equal(await page.locator(list+' a[href*="monitoring-location"]').getAttribute('href'),
        'https://waterdata.usgs.gov/monitoring-location/'+station+'/');
      assert.ok(await page.locator(list+' a[href*="modot"]').count()>0);
      if(touch)await button.tap();else{await button.focus();await page.keyboard.press('Enter');}
      await status.waitFor();await page.waitForFunction(sel=>/Delayed observation|Reading unavailable/.test(document.querySelector(sel).textContent),list+' [role=status]');
      const label=await status.innerText();
      assert.match(label,width===844 ? /unavailable/ : jc ? /Delayed observation.*7\.43 ft.*provisional/ : como ? /Delayed observation.*4\.02 ft.*provisional/ : /Delayed observation.*2\.37 ft.*provisional/);
      await button.dispatchEvent('click');assert.equal(calls,1);
      assert.ok(await page.locator(panel).evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(!truth){
        const exitVisible=()=>page.locator(resume).evaluate(b=>{
          const r=b.getBoundingClientRect();
          return r.top>=0 && r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
        assert.ok(await exitVisible(),'Back to road must accept taps after observation');
        await status.scrollIntoViewIfNeeded();
        assert.ok(await exitVisible(),'Back to road must remain accessible after scrolling');
      }
      await page.screenshot({path:out+'/'+world+'-'+width+'.jpg',quality:75});
      await activate(page.locator(resume));await page.locator(panel).waitFor({state:'hidden'});
      if(truth)assert.equal(await page.locator('body').getAttribute('data-phase'),'running');
      else{
        assert.equal(await page.evaluate(()=>I70.st.phase),'drive');
        // I-70 rebuilds the panel on re-open. Blocked storage must not defeat cooldown.
        await openHighwayLive();
        await page.locator(panel).waitFor({state:'visible'});
        await button.dispatchEvent('click');assert.equal(calls,1);
        assert.match(await status.innerText(),width===844?/unavailable/:/Cached · Delayed observation/);
        await activate(page.locator(resume));await page.locator(panel).waitFor({state:'hidden'});
        assert.equal(await page.evaluate(()=>I70.st.phase),'drive');
      }
      assert.deepEqual(errors,[]);
      console.log({world,width,height,calls,label,resumed:true});
    } catch (e) {
      await page.screenshot({path:out+'/'+world+'-'+width+'-failed.jpg',timeout:10000}).catch(()=>{});
      throw e;
    } finally {await page.close()}
  }
} finally {await browser.close()}

