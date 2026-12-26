// Real-browser smoke for the standalone station only. Uses a temporary local
// server with a real in-memory MachineCore, production page policy and a
// strict asset allowlist. No network media, music/speech generation, actual
// audio playback, production requests, or transaction writes.
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {performance} from 'node:perf_hooks';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assets=mkdtempSync(join(tmpdir(),'mandingo-radio-browser-'));
const key='mandingo-browser-test-only-key-not-real';
let browser,server,store;
try{
  mkdirSync(join(assets,'casino-floor'));
  for(const name of ['index.html','sexchun8-radio.html','sexchun8-radio.css','sexchun8-radio.js','radio-queue-client.js','radio-mixer.js','radio-mixer-core.js','mandingo-wave-radio.webmanifest','icon-192.png','icon-512.png'])cpSync(join('public',name),join(assets,name));
  for(const name of ['sexchun8.js','sexchun8-lines.js','bb-music.js'])cpSync(join('axiom0-casino/floor',name),join(assets,'casino-floor',name));
  store=openStore();server=localServer(new MachineCore(store,key),{assetsDir:assets});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const origin='http://127.0.0.1:'+server.address().port;
  const lobby=await fetch(origin+'/');
  assert.equal(lobby.status,200);assert.match(await lobby.text(),/href="\/mandingo-wave-radio"/);
  for(const route of ['/mandingo-wave-radio','/mandingo-wave-radio/','/sexchun8-radio','/sexchun8-radio/']){
    const result=await fetch(origin+route);assert.equal(result.status,200);
    assert.match(result.headers.get('content-type'),/^text\/html/);
    assert.match(result.headers.get('content-security-policy'),/frame-src 'none'/);
  }
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--mute-audio']});
  for(const profile of [{name:'desktop',viewport:{width:1280,height:900},route:'/mandingo-wave-radio'},{name:'mobile',viewport:{width:390,height:844},isMobile:true,hasTouch:true,route:'/sexchun8-radio/'},{name:'compact',viewport:{width:320,height:640},isMobile:true,hasTouch:true,route:'/mandingo-wave-radio/'},{name:'landscape',viewport:{width:844,height:390},isMobile:true,hasTouch:true,route:'/sexchun8-radio'}]){
    const {name,route,...options}=profile,context=await browser.newContext({...options,reducedMotion:'reduce'});
    const forbidden=[],errors=[];
    await context.route('**/*',request=>{
      const r=request.request();
      if(!r.url().startsWith(origin+'/')||r.resourceType()==='media'){
        forbidden.push(r.url());return request.abort();
      }
      return request.continue();
    });
    await context.addInitScript(()=>{
      // Capture the real context for a silent suspend/resume check. Do not
      // generate signal or alter any graph processing or native methods.
      const Original=window.AudioContext;
      if(Original)window.AudioContext=class extends Original{constructor(...args){super(...args);window.stationTestContext=this;}};
    });
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    // Hold a schedule module response on desktop. The public queue and
    // request form must initialize without waiting for directory metadata.
    let releaseSchedule;
    if(name==='desktop'){
      const gate=new Promise(resolve=>{releaseSchedule=resolve;});
      await page.route('**/casino-floor/sexchun8.js',async route=>{await gate;await route.continue();});
    }
    const at=performance.now(),response=await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
    if(releaseSchedule){
      try{
        await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE CONNECTED',{},{timeout:5000});
        assert.equal(await page.locator('#lineup-count').textContent(),'—');
        await page.locator('#shout-open').click();
        assert.equal(await page.getByRole('dialog',{name:'Send a shout-out'}).isVisible(),true);
        await page.locator('#form-close').click();
      }finally{releaseSchedule();}
    }
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE CONNECTED'&&document.getElementById('lineup-count').textContent==='50 ENTRIES');
    const ready=Math.round(performance.now()-at);
    assert.equal(await page.locator('h1').textContent(),'MANDINGO WAVE RADIO');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,name+' horizontal overflow');
    assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
    assert.equal(await page.locator('iframe').count(),0);
    assert.equal(await page.evaluate(()=>typeof window.BBStation),'undefined');
    assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('audio')).every(a=>a.paused&&!a.getAttribute('src'))),true);

    await page.locator('#artist-search').fill('Tech N9ne');
    assert.equal(await page.locator('#artist-match-count').textContent(),'1 artist entries shown');
    await page.getByRole('button',{name:'Favorite Tech N9ne',exact:true}).click();
    await page.locator('#favorites-only').click();
    assert.equal(await page.locator('#artist-match-count').textContent(),'1 artist entries shown');
    await page.locator('#skin-select').selectOption('gold');
    assert.equal(await page.locator('body').getAttribute('data-radio-skin'),'gold');

    await page.locator('#request-open').focus();await page.keyboard.press('Enter');
    const dialog=page.getByRole('dialog',{name:'Request a song'});
    assert.equal(await dialog.isVisible(),true);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'listener');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement.id==='request-open');
    await page.locator('#request-open').click();
    await page.locator('#listener').fill('Fixture '+name);
    await page.locator('#message').fill('Reference only '+name);
    await page.locator('#request-link').fill('https://youtu.be/example');
    await page.locator('#send').click();
    await page.waitForFunction(()=>document.getElementById('submit-status').textContent.includes('in the DJ review queue'));
    await page.locator('#form-close').click();
    assert.doesNotMatch(await page.locator('#request-list').textContent(),new RegExp('Reference only '+name));
    await page.locator('#dj-key').fill(key);await page.locator('#dj-form button[type=submit]').click();
    await page.getByText('Fixture '+name+': Reference only '+name,{exact:true}).waitFor();
    const row=page.locator('.review-row').filter({hasText:'Fixture '+name+': Reference only '+name});
    await row.getByRole('button',{name:'Approve',exact:true}).click();
    await page.waitForFunction(expected=>document.getElementById('request-list').textContent.includes(expected),'Reference only '+name);
    assert.doesNotMatch(await page.locator('#request-list').textContent(),/youtu\.be|Fixture/);
    await page.locator('#dj-close').click();
    assert.equal(await page.locator('#dj-rows').textContent(),'');
    assert.equal(await page.locator('#dj-key').inputValue(),'');

    if(name==='desktop'){
      // A slow POST must never clear or overwrite a different form after the
      // listener closes the first dialog and opens another. Use a controlled
      // acknowledgement to avoid adding fixture submissions or retrying.
      const pattern='**/api/radio/queue';
      let release,postCount=0;
      const gate=new Promise(resolve=>{release=resolve;});
      await page.route(pattern,async route=>{
        if(route.request().method()!=='POST')return route.continue();
        postCount++;
        await gate;
        return route.fulfill({status:201,json:{id:'test-ack',status:'pending',kind:'request'}});
      });
      try{
        await page.locator('#request-open').click();
        await page.locator('#message').fill('First request');
        const seen=page.waitForRequest(r=>r.url().endsWith('/api/radio/queue')&&r.method()==='POST',{timeout:5000});
        await page.locator('#send').click();
        assert.equal((await seen).postDataJSON().kind,'request');
        await page.keyboard.press('Escape');
        await page.locator('#shout-open').click();
        await page.locator('#message').fill('Second form must survive');
        assert.equal(await page.locator('#send').isDisabled(),true);
        release();
        await page.waitForFunction(()=>!document.getElementById('send').disabled);
        assert.equal(await page.locator('#message').inputValue(),'Second form must survive');
        assert.match(await page.locator('#submit-status').textContent(),/Previous request.*DJ review queue/i);
        assert.equal(postCount,1);
        await page.locator('#form-close').click();
        assert.match(await page.locator('#submission-result').textContent(),/request.*DJ review queue/i);
      }finally{release();await page.unroute(pattern);}

      // A structurally invalid success response is not a confirmed receipt;
      // keep the current draft for correction and do not retry automatically.
      let malformedPosts=0;
      await page.route(pattern,route=>{
        if(route.request().method()!=='POST')return route.continue();
        malformedPosts++;
        return route.fulfill({status:200,json:{status:'ok'}});
      });
      try{
        await page.locator('#shout-open').click();
        await page.locator('#message').fill('Keep this draft');
        await page.locator('#send').click();
        await page.waitForFunction(()=>!document.getElementById('send').disabled);
        assert.match(await page.locator('#submit-status').textContent(),/may have been received/i);
        assert.equal(await page.locator('#message').inputValue(),'Keep this draft');
        assert.equal(malformedPosts,1);
        await page.locator('#form-close').click();
      }finally{await page.unroute(pattern);}
    }

    // Real browser transport interrupted, then restored. Previously moderated
    // text is cleared while offline or paused and reloaded only on success.
    const queuePattern='**/api/radio/queue';
    await page.route(queuePattern,r=>r.request().method()==='GET'?r.abort('failed'):r.continue());
    await page.locator('#refresh').click();
    await page.waitForFunction(()=>document.getElementById('connection').textContent.includes('OFFLINE'));
    assert.doesNotMatch(await page.locator('#request-list').textContent(),/Reference only/);
    await page.unroute(queuePattern);
    await page.locator('#refresh').click();
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE CONNECTED');
    await page.locator('#monitor').click();
    assert.equal(await page.locator('#onair').textContent(),'Queue paused.');
    await page.locator('#monitor').click();
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE CONNECTED');

    // Chromium's genuine offline/online transition and simulated bfcache
    // lifecycle events must clear the old content before another poll.
    await context.setOffline(true);
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE OFFLINE');
    assert.doesNotMatch(await page.locator('#request-list').textContent(),/Reference only/);
    await context.setOffline(false);
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE CONNECTED');
    assert.match(await page.locator('#request-list').textContent(),/Reference only/);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    assert.equal(await page.locator('#connection').textContent(),'QUEUE HIDDEN');
    assert.doesNotMatch(await page.locator('#request-list').textContent(),/Reference only/);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='QUEUE CONNECTED');
    assert.match(await page.locator('#request-list').textContent(),/Reference only/);

    // No real audio is loaded or played. Real WebAudio initializes and
    // resumes a silent graph; unsupported media is rejected by the file input.
    await page.locator('#enable-mixer').click();
    await page.waitForFunction(()=>window.stationTestContext?.state==='running'&&!document.getElementById('eq-reset').disabled);
    assert.equal(await page.locator('#eq-bands input').count(),10);
    await page.locator('#crossfader').fill('80');
    assert.equal(await page.locator('#crossfader-value').textContent(),'80% toward B');
    await page.locator('#cue-select').selectOption('a');
    assert.equal(await page.locator('#crossfader-value').textContent(),'Cue A (main output)');
    await page.locator('#eq-0').fill('8');await page.locator('#eq-reset').click();
    assert.equal(await page.locator('#eq-0').inputValue(),'0');
    await page.evaluate(()=>window.stationTestContext.suspend());
    await page.waitForFunction(()=>document.getElementById('enable-mixer').textContent==='Resume audio engine');
    await page.locator('#enable-mixer').click();
    await page.waitForFunction(()=>window.stationTestContext.state==='running');
    await page.locator('#deck-a-file').setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not media')});
    assert.match(await page.locator('#mixer-status').textContent(),/Choose an audio file/);
    assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('audio')).every(a=>a.paused&&!a.getAttribute('src'))),true);
    assert.equal(await page.locator('#peak-meter').evaluate(n=>n.value),0);
    assert.equal(await page.locator('#rms-meter').evaluate(n=>n.value),0);
    assert.deepEqual(forbidden,[],'No external or media request should occur');
    assert.deepEqual(errors,[],'No uncaught browser errors');
    console.log(name+': pass; local queue/directory ready '+ready+' ms; no media played, no external requests');
    await context.close();
  }
}finally{
  await browser?.close();
  if(server?.listening)await new Promise(resolve=>server.close(resolve));
  store?.db.close();
  rmSync(assets,{recursive:true,force:true});
}
