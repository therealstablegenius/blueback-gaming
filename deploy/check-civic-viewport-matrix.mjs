// Regression/diagnostic only. Real assembled map, synthetic map API; no site, accounts or providers.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { MachineCore } from '../src/machine.ts';
import { localServer, openStore } from '../local.mjs';
import { fakeSources } from './kc-fixture.mjs';

const variant=process.env.CIVIC_VARIANT;
assert.ok(['baseline','css-only','candidate'].includes(variant),'explicit isolated variant required');
const out='civic-viewport-matrix-evidence/'+variant;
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
const evidence={baseline:'2d167919707197df80b547dc2fb7d3bb19e955af',candidateSource:'817b06bffa48eee6132d97f6be7ec7663bbc2c9e',variant,method:'loopback, Chromium software SwiftShader, fixture terrain/roads, no live feeds',devices:[]};
const configs=[
  {name:'desktop',viewport:{width:1280,height:800},deviceScaleFactor:1,isMobile:false,hasTouch:false,reducedMotion:'no-preference'},
  {name:'mobile-reduced-motion',viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'},
  {name:'compact-portrait',viewport:{width:320,height:568},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'},
  {name:'phone-landscape',viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}
];
let browser;
try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  evidence.chromium=browser.version();
  for(const {name,...config} of configs){
    const record={name,config,stage:'start',checks:[],pageErrors:[],localAssetFailures:[],blockedExternalCount:0,tileSuccess:0};
    evidence.devices.push(record);
    const ctx=await browser.newContext({...config,serviceWorkers:'block'});
    await ctx.addInitScript(()=>{window.geoCalls=0;for(const key of ['getCurrentPosition','watchPosition'])Object.defineProperty(navigator.geolocation,key,{value:()=>{window.geoCalls++;throw Error('physical location forbidden')}})});
    const keep=(list,v)=>{if(list.length<20)list.push(sanitize(v))};
    await ctx.route('**/*',route=>{
      const q=route.request(),u=new URL(q.url());
      if(u.origin!==origin){record.blockedExternalCount++;return route.abort()}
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
        record.render=await page.evaluate(()=>{
          const k=window.KC3D,r=k.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
          return {canvas:[r.domElement.width,r.domElement.height],drawCalls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};
        });
        await page.screenshot({path:out+'/'+name+'-boot.png',timeout:45000});
      });
      await check('actual civic directory open, search and close',async()=>{
        const open=page.locator('#civic-btn'),dialog=page.locator('#civic-map');
        if(config.hasTouch)await open.tap();else await open.click();
        await dialog.waitFor({state:'visible'});
        assert.equal(await dialog.locator('.civic-links li').count(),variant==='candidate'?430:259);
        const search=dialog.getByRole('searchbox',{name:'Search public resources'});
        await search.fill('North-East Branch Library');
        const a=dialog.getByRole('link',{name:'North-East Branch Library',exact:true});
        assert.equal(await a.getAttribute('href'),'https://kclibrary.org/locations/north-east');
        assert.equal(await a.getAttribute('rel'),'noopener noreferrer');
        if(variant==='candidate'){
          let expected;
          for(const q of ['District 3','Council District 3','Third District','Third Council District','3rd District','3rd Council District','  3rD   CoUnCiL District   ']){
            await search.fill(q);
            const urls=await dialog.locator('.civic-links a').evaluateAll(a=>a.map(n=>n.getAttribute('href')));
            assert.equal(urls.length,53);
            if(expected)assert.deepEqual(urls,expected);else expected=urls;
          }
          await search.fill('KCPL Kids Café information');
          assert.equal(await dialog.getByRole('link',{name:'KCPL Kids Café information',exact:true}).getAttribute('href'),'https://kclibrary.org/kids/cafe');
        }
        await search.fill('');
        const close=dialog.getByRole('button',{name:'Close',exact:true});
        const before=await frame();
        if(config.hasTouch)await close.tap();else await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        await waitFrame(before);
        assert.equal(await page.evaluate(()=>window.geoCalls),0);
      });
      await check('Companies and Flight School menu',async()=>{
        await page.locator('#companies-btn').click();
        const dialog=page.locator('#companies');
        await dialog.waitFor({state:'visible'});
        assert.match(await dialog.innerText(),/Howard Rice Aerospace|Flight School/i);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
      });
      await check('district navigation',async()=>{
        const before=await pose('orbit');
        await page.locator('#places').getByRole('button',{name:'27th & Prospect',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('#say').textContent.startsWith('27th & Prospect')&&window.KC3D.city.live.size>0&&Number.isFinite(window.KC3D.ground(window.KC3D.cam.x,window.KC3D.cam.z)),null,{timeout:120000});
        const after=await pose('orbit');
        assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])>100,'district actually moved');
      });
      await check('real input moves map/walk',async()=>{
        if(!config.hasTouch){
          const before=await pose('orbit');
          await page.locator('#view').focus();
          await page.keyboard.down('ArrowUp');
          try{await page.waitForFunction(p=>Math.hypot(window.KC3D.cam.x-p[0],window.KC3D.cam.z-p[1])>1,before,{timeout:15000})}
          finally{await page.keyboard.up('ArrowUp')}
        }else{
          await page.locator('[data-mode="walk"]').tap();
          await page.waitForFunction(()=>window.KC3D.cam.mode==='walk',null,{timeout:15000});
          const b=page.locator('#pad [data-k="KeyW"]');
          await b.waitFor({state:'visible'});
          const box=await b.boundingBox(),before=await pose('walk'),cdp=await ctx.newCDPSession(page);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
          try{await page.waitForFunction(p=>Math.hypot(window.KC3D.cam.px-p[0],window.KC3D.cam.pz-p[1])>0.15,before,{timeout:15000})}
          finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
          record.touchMovementPassed=true;
          record.mapHit=await page.evaluate(()=>{
            const b=document.querySelector('[data-mode="orbit"]'),p=document.querySelector('#pad'),t=document.querySelector('#tools'),r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            const box=e=>{const q=e.getBoundingClientRect();return [Math.round(q.x),Math.round(q.y),Math.round(q.width),Math.round(q.height)]};
            return {map:box(b),pad:box(p),tools:box(t),targetKey:hit?.getAttribute('data-k')||null,inPad:!!hit?.closest('#pad'),inMap:!!hit?.closest('[data-mode="orbit"]')};
          });
          await page.locator('[data-mode="orbit"]').tap({timeout:8000});
          await page.waitForFunction(()=>window.KC3D.cam.mode==='orbit',null,{timeout:15000});
        }
        await waitFrame(await frame());
      });
      await check('WebGL loss and genuine restored draw',async()=>{
        const before=await pose('orbit');
        const supported=await page.evaluate(()=>{
          const r=window.KC3D.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_lose_context');
          if(!ext)return false;
          window.__stabilityProbe={lost:0,restored:0};
          r.domElement.addEventListener('webglcontextlost',()=>window.__stabilityProbe.lost++,{once:true});
          r.domElement.addEventListener('webglcontextrestored',()=>window.__stabilityProbe.restored++,{once:true});
          // Do not preventDefault in test instrumentation: application owns recovery.
          window.__stabilityExt=ext;ext.loseContext();return true;
        });
        assert.equal(supported,true,'context fault injection must be available');
        await page.waitForFunction(()=>window.__stabilityProbe.lost===1&&window.KC3D.renderer.getContext().isContextLost(),null,{timeout:15000});
        await page.evaluate(()=>window.__stabilityExt.restoreContext());
        await page.waitForFunction(()=>window.__stabilityProbe.restored===1&&!window.KC3D.renderer.getContext().isContextLost(),null,{timeout:30000});
        await waitFrame(await frame());
        const after=await pose('orbit');
        assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])<1,'camera not reset by context loss');
        await page.screenshot({path:out+'/'+name+'-restore.png',timeout:45000});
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
  const [desktop,mobile]=evidence.devices;
  if(variant==='baseline'){
    assert.ok(desktop.pass&&!mobile.pass&&mobile.stage==='real input moves map/walk'&&mobile.touchMovementPassed&&mobile.mapHit?.inPad,'baseline must reproduce exact pad obstruction');
  }else{
    assert.ok(evidence.devices.length===4&&evidence.devices.every(d=>d.pass),'map stability gate failed: see exact stage evidence');
    assert.ok(evidence.devices.filter(d=>d.config.hasTouch).every(d=>d.mapHit?.inMap&&!d.mapHit?.inPad),'actual Map hit must be clear in every touch profile');
  }
}finally{
  globalThis.fetch=originalFetch;
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
  store.db.close();
}
