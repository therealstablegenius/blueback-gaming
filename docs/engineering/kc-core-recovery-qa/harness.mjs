// Regression/diagnostic only. Real assembled map, synthetic map API; no site, accounts or providers.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { MachineCore } from '../src/machine.ts';
import { localServer, openStore } from '../local.mjs';
import { fakeSources } from './kc-fixture.mjs';

const out='kc-patrol-build-stability-evidence';
mkdirSync(out,{recursive:true});
const store=openStore(), cache=new Map();
const server=localServer(new MachineCore(store),{
  assetsDir:'dist-casino', kcFetch:fakeSources(),
  kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const sanitize=s=>String(s).replace(/https?:\/\/[^\s"'<>]+/g,u=>{
  try{const t=new URL(u);return t.origin===origin?t.pathname:'[external URL]'}catch{return '[URL]'}
}).slice(0,1600);
const originalFetch=globalThis.fetch;
// Server side test-network isolation. The map source adapter is the injected fixture,
// rather than any federal/public or commercial provider. No request body is logged.
globalThis.fetch=(input,init)=>{
  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(u.origin!==origin) throw new Error('External server request forbidden');
  return originalFetch(input,init);
};
const evidence={candidate:'68ebe9dddd6b1d06d43159613f95bc1cec65d25c',method:'loopback, Chromium software SwiftShader, fixture terrain/roads, public-safety UI pause/resume, no live feeds',devices:[]};
const configs=[
  {name:'desktop',viewport:{width:1280,height:800},deviceScaleFactor:1,isMobile:false,hasTouch:false,reducedMotion:'no-preference'},
  {name:'mobile-reduced-motion',viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}
];
let browser;
try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  evidence.chromium=browser.version();
  for(const {name,...config} of configs){
    const record={name,config,stage:'start',checks:[],pageErrors:[],localAssetFailures:[],blockedExternalCount:0,tileSuccess:0};
    evidence.devices.push(record);
    const ctx=await browser.newContext({...config,serviceWorkers:'block'});
    const keep=(list,v)=>{if(list.length<20)list.push(sanitize(v))};
    await ctx.route('**/*',route=>{
      const q=route.request(),u=new URL(q.url());
      if(u.origin!==origin){record.blockedExternalCount++;if(/(^|\.)broadcastify\.com$/i.test(u.hostname))record.radioAttempt=(record.radioAttempt||0)+1;return route.abort()}
      if(q.method()!=='GET')return route.abort();
      if(u.pathname==='/api/kc/real')return route.fulfill({json:{key:null}});
      if(u.pathname.startsWith('/api/')&&!u.pathname.startsWith('/api/kc/tile/'))return route.fulfill({status:503,body:'Fixture: unavailable'});
      if(/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(u.pathname))return route.abort();
      return route.continue();
    });
    const page=await ctx.newPage();
    await page.routeWebSocket('**/*',ws=>ws.close());
    page.on('pageerror',e=>keep(record.pageErrors,e.message));
    page.on('response',r=>{
      const u=new URL(r.url());
      if(u.origin!==origin)return;
      if(u.pathname.startsWith('/api/kc/tile/')&&r.ok())record.tileSuccess++;
      if(u.pathname==='/casino-floor/kc-on-the-beat.js'&&r.ok())record.patrolModuleServed=true;
      if(['script','stylesheet','document'].includes(r.request().resourceType())&&r.status()>=400)keep(record.localAssetFailures,r.status()+' '+u.pathname);
    });
    page.on('requestfailed',r=>{
      const u=new URL(r.url());
      if(u.origin===origin&&['script','stylesheet','document'].includes(r.resourceType()))keep(record.localAssetFailures,'failed '+u.pathname);
    });
    const check=async(stage,fn)=>{record.stage=stage;await fn();record.checks.push(stage)};
    const frame=()=>page.evaluate(()=>window.KC3D.renderer.info.render.frame);
    const waitFrame=async n=>page.waitForFunction(n=>window.KC3D?.renderer.info.render.frame>n&&!window.KC3D.renderer.getContext().isContextLost()&&window.KC3D.renderer.info.render.calls>0,n,{timeout:45000});
    const ready=()=>page.waitForFunction(()=>{
      const k=window.KC3D;if(!k||!window.__kcLive)return false;
      return k.city.live.size>0&&Number.isFinite(k.ground(k.cam.x,k.cam.z))&&k.renderer.info.render.calls>0&&!k.renderer.getContext().isContextLost();
    },null,{timeout:120000});
    const pose=mode=>page.evaluate(mode=>{const c=window.KC3D.cam;return mode==='walk'?[c.px,c.pz]:[c.x,c.z]},mode);
    try{
      await check('assembled boot, actual draw and loaded ground',async()=>{
        const t=performance.now();
        await page.goto(origin+'/kc-3d?quality=low',{waitUntil:'domcontentloaded',timeout:45000});
        await ready();
        await waitFrame(await frame());
        record.bootMs=Math.round(performance.now()-t);
        assert.ok(record.tileSuccess>0,'at least one successful local tile response');
        assert.equal(record.patrolModuleServed,true,'the exact imported patrol module must be served');
        record.render=await page.evaluate(()=>{
          const k=window.KC3D,r=k.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
          return {canvas:[r.domElement.width,r.domElement.height],drawCalls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};
        });
        await page.screenshot({path:out+'/'+name+'-boot.png',timeout:45000});
      });
      const dialog=page.locator('#public-safety');
      const click=locator=>config.hasTouch?locator.tap({timeout:15000}):locator.click({timeout:15000});
      const openPanel=async()=>{await click(page.locator('#public-safety-btn'));await dialog.waitFor({state:'visible'});};
      const closePanel=async()=>{await click(dialog.getByRole('button',{name:'Close',exact:true}));await dialog.waitFor({state:'hidden'});};
      await check('public-safety modal, fictional calls, isolated source links',async()=>{
        await openPanel();
        assert.match(await dialog.innerText(),/SIM only/);
        const links=await dialog.locator('[data-safety-sources] a').evaluateAll(as=>as.map(a=>({href:a.href,target:a.target,rel:a.rel})));
        assert.ok(links.length>=8&&links.every(l=>l.target==='_blank'&&l.rel.includes('noopener')&&l.rel.includes('noreferrer')));
        assert.equal(await dialog.locator('audio,video,iframe').count(),0,'no embedded actual audio');
        const queue=dialog.locator('[data-safety-queue]');
        for(const service of ['POLICE','FIRE','EMS'])await click(dialog.locator('[data-safety-service="'+service+'"]'));
        for(const service of ['POLICE','FIRE','EMS'])assert.match(await queue.innerText(),new RegExp('SIM-0[0-9]+ · '+service));
        await click(dialog.locator('[data-safety-advance]'));
        assert.match(await queue.innerText(),/ASSIGNED_SIM/);
        assert.equal(await page.evaluate(()=>window.KC3D.callManager.activeVehicles().length===1&&window.KC3D.callManager.activeVehicles().every(v=>v.source==='SIM')),true);
        await page.screenshot({path:out+'/'+name+'-safety.png',timeout:45000});
      });
      await check('modal pauses world draw, input and Auto SIM cadence',async()=>{
        const auto=dialog.locator('[data-safety-auto]');
        await click(auto);
        assert.equal(await auto.getAttribute('aria-pressed'),'true');
        const before=await page.evaluate(()=>({x:window.KC3D.cam.x,z:window.KC3D.cam.z,frame:window.KC3D.renderer.info.render.frame,cadence:window.KC3D.callManager.cadence}));
        if(!config.hasTouch){await page.keyboard.down('ArrowUp');}
        try{await page.evaluate(()=>new Promise(resolve=>{let n=0;const sample=()=>{if(++n===5)resolve();else requestAnimationFrame(sample)};requestAnimationFrame(sample)}))}
        finally{if(!config.hasTouch)await page.keyboard.up('ArrowUp')}
        const after=await page.evaluate(()=>({x:window.KC3D.cam.x,z:window.KC3D.cam.z,frame:window.KC3D.renderer.info.render.frame,cadence:window.KC3D.callManager.cadence}));
        record.modalPaused={before,after};
        assert.deepEqual(after,before,'modal should hold world and fictional cadence');
        await click(auto);
        assert.equal(await auto.getAttribute('aria-pressed'),'false');
      });
      await check('WebGL context fault while public-safety modal open; close resumes draw',async()=>{
        const before=await pose('orbit');
        const supported=await page.evaluate(()=>{
          const r=window.KC3D.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_lose_context');
          if(!ext)return false;
          window.__stabilityProbe={lost:0,restored:0};
          r.domElement.addEventListener('webglcontextlost',()=>window.__stabilityProbe.lost++,{once:true});
          r.domElement.addEventListener('webglcontextrestored',()=>window.__stabilityProbe.restored++,{once:true});
          window.__stabilityExt=ext;ext.loseContext();return true;
        });
        assert.equal(supported,true,'context injection unavailable');
        await page.waitForFunction(()=>window.__stabilityProbe.lost===1&&window.KC3D.renderer.getContext().isContextLost(),null,{timeout:15000});
        await page.evaluate(()=>window.__stabilityExt.restoreContext());
        await page.waitForFunction(()=>window.__stabilityProbe.restored===1&&!window.KC3D.renderer.getContext().isContextLost(),null,{timeout:30000});
        await closePanel();
        await waitFrame(await frame());
        const after=await pose('orbit');
        assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])<1,'camera not reset by modal/context recovery');
        assert.equal(await page.evaluate(()=>window.KC3D.callManager.snapshot().length),3,'fictional queue retained');
        await page.screenshot({path:out+'/'+name+'-restored.png',timeout:45000});
      });
      await check('reopen, clear fictional queue and resume map navigation',async()=>{
        await openPanel();
        assert.match(await dialog.locator('[data-safety-queue]').innerText(),/ASSIGNED_SIM/);
        await click(dialog.locator('[data-safety-reset]'));
        assert.match(await dialog.locator('[data-safety-queue]').innerText(),/No simulated calls queued/);
        assert.equal(await dialog.locator('[data-safety-read]').isDisabled(),true);
        await closePanel();
        await waitFrame(await frame());
        const before=await pose('orbit');
        await click(page.locator('#places').getByRole('button',{name:'27th & Prospect',exact:true}));
        await page.waitForFunction(()=>document.querySelector('#say').textContent.startsWith('27th & Prospect')&&window.KC3D.city.live.size>0&&Number.isFinite(window.KC3D.ground(window.KC3D.cam.x,window.KC3D.cam.z)),null,{timeout:120000});
        const after=await pose('orbit');
        assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])>100,'district actually moved');
      });
      await check('actual movement after closing call manager',async()=>{
        if(!config.hasTouch){
          const before=await pose('orbit');
          await page.locator('#view').focus();
          await page.keyboard.down('ArrowUp');
          try{await page.waitForFunction(p=>Math.hypot(window.KC3D.cam.x-p[0],window.KC3D.cam.z-p[1])>1,before,{timeout:15000})}
          finally{await page.keyboard.up('ArrowUp')}
        }else{
          await click(page.locator('[data-mode="walk"]'));
          await page.waitForFunction(()=>window.KC3D.cam.mode==='walk',null,{timeout:15000});
          const b=page.locator('#pad [data-k="KeyW"]');
          await b.waitFor({state:'visible'});
          const box=await b.boundingBox(),before=await pose('walk'),cdp=await ctx.newCDPSession(page);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
          try{await page.waitForFunction(p=>Math.hypot(window.KC3D.cam.px-p[0],window.KC3D.cam.pz-p[1])>0.15,before,{timeout:15000})}
          finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
          // Known separate mobile Map-button overlap is #565; do not bypass or conflate.
          record.touchMovementPassed=true;
        }
        await waitFrame(await frame());
      });
      // Existing #565 mobile overlap is known; use a real tap and retain
      // its failure if still present. This packaging repair does not fix it.
      await check('actual return to Map mode (no forced click)',async()=>{
        await click(page.locator('[data-mode="orbit"]'));
        await page.waitForFunction(()=>window.KC3D.cam.mode==='orbit',null,{timeout:15000});
        await waitFrame(await frame());
      });
      await check('frame timing sample (software only)',async()=>{
        record.frameMs=await page.evaluate(()=>new Promise(resolve=>{
          let last=performance.now();const s=[];
          const f=now=>{s.push(now-last);last=now;if(s.length<31)requestAnimationFrame(f);else{const a=s.slice(1).sort((x,y)=>x-y),pct=p=>Math.round(a[Math.ceil(p*a.length)-1]*10)/10;resolve({n:a.length,p50:pct(.5),p95:pct(.95),p99:pct(.99)})}};
          requestAnimationFrame(f);
        }));
      });
      await check('no page exception or broken script/style, no hidden feature failure',async()=>{
        record.featureErrors=await page.evaluate(()=>window.__kcFeatureErrors?.slice(0,12)||[]);
        record.featureErrors=record.featureErrors.map(sanitize);
        assert.deepEqual(record.pageErrors,[]);
        assert.deepEqual(record.localAssetFailures,[]);
        assert.deepEqual(record.featureErrors,[]);
        assert.equal(record.radioAttempt||0,0,'no automatic actual-radio request');
      });
      record.pass=true;
    }catch(err){
      record.pass=false;record.failure=sanitize(err.message);
      try{
        record.featureErrors=await page.evaluate(()=>window.__kcFeatureErrors?.slice(0,12)||[]);
        record.featureErrors=record.featureErrors.map(sanitize);
        record.status=sanitize(await page.locator('#say').innerText({timeout:3000}));
        await page.screenshot({path:out+'/'+name+'-failure.png',timeout:10000});
      }catch{}
    }finally{
      console.log(JSON.stringify(record));
      await ctx.close();
      writeFileSync(out+'/results.json',JSON.stringify(evidence,null,2)+'\n');
    }
  }
  assert.ok(evidence.devices.length===2&&evidence.devices.every(d=>d.pass),'public safety modal stability diagnostic failed');
}finally{
  globalThis.fetch=originalFetch;
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
  store.db.close();
}
