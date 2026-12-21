// Local paired builds; no live accounts, multiplayer, wagering or API requests.
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseline=process.env.BASELINE_ASSET_DIR, held=process.env.HELD_ASSET_DIR;
if(!baseline||!held)throw Error('Set BASELINE_ASSET_DIR to main production built assets, HELD_ASSET_DIR to 872e420 build');
const out=resolve(process.env.EVIDENCE_DIR||'london-visual-evidence');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const variants=['london-landmarks.js','truth-ave.html','truth-ave.js','truth-ave.css','photo-art.js','truth-ave-atlas.js','truth-ave-humans.js'];
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const cases=[['desktop-low',960,540,false,true],['mobile-low',390,844,true,true],['desktop-full',960,540,false,false],['mobile-full',390,844,true,false]];
async function run([profile,width,height,mobile,low],version){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(),errors=[],shader=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,350))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|webp|glb|html)$/.test(new URL(r.url()).pathname))failed.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T20:00:00Z'});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
    const file=u.pathname.split('/').pop();if(version!=='after'&&variants.includes(file))return r.fulfill({path:resolve(version==='before'?baseline:held,file),contentType:file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'text/javascript'});
    return r.continue()});
  const t=Date.now();await page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0'+(low?'&quality=low':'')+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.TruthAve&&!document.getElementById('btn-start').disabled&&document.getElementById('photo-truth-hero').naturalWidth>0&&!document.getElementById('photo-truth-hero').hidden,null,{timeout:120000});
  const readyMs=Date.now()-t;
  const intro=()=>page.evaluate(()=>{
   const el=document.querySelector('#intro-screen'),img=document.querySelector('#photo-truth-hero'),h=el.querySelector('h1'),btn=document.querySelector('#btn-start'),r=img.getBoundingClientRect();
   return{photo:img.src.startsWith('data:')?'embedded-i70':new URL(img.src).pathname,alt:img.alt,natural:[img.naturalWidth,img.naturalHeight],headingY:h.getBoundingClientRect().top,photoRect:[r.x,r.y,r.width,r.height],scroll:[el.scrollTop,el.scrollHeight,el.clientHeight],buttonY:btn.getBoundingClientRect().top,caption:!document.querySelector('#london-keyart-caption')?.hidden&&!!document.querySelector('#london-keyart-caption'),overflow:el.scrollWidth>el.clientWidth,camera:TruthAve.camera.position.toArray()};
  });
  const initialIntro=await intro();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  const laterIntro=await intro();
  if(version==='after'){assert.ok(initialIntro.photo.endsWith('/london-keyart.webp'));assert.equal(initialIntro.caption,true);assert.ok(initialIntro.photoRect[1]>=0);assert.ok(initialIntro.headingY>=0);assert.deepEqual(initialIntro.camera,laterIntro.camera,'reduced motion intro camera');assert.equal(initialIntro.overflow,false)}

  const tap=async l=>mobile?l.tap({timeout:30000}):l.click({timeout:30000});
  let scrollGesture=null;
  if(mobile){
   const cdp=await ctx.newCDPSession(page),x=width/2,y=height*.8;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*65}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   await page.waitForTimeout(300);scrollGesture=(await intro()).scroll[0]-initialIntro.scroll[0];
   if(version==='after')assert.ok(scrollGesture>0,'actual finger swipe scrolls introduction');
  }
  await tap(page.locator('#btn-start'));await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0,null,{timeout:60000});
  const snapshot=()=>page.evaluate(()=>{
   const ta=TruthAve,a=ta.atlas,G=ta.renderer.getContext(),ext=G.getExtension('WEBGL_debug_renderer_info');
   return{city:ta.city,osm:a.osmStatus,light:ta.state.lightPhase,phase:ta.state.phase,paused:ta.state.paused,task:ta.state.taskIndex,health:ta.state.health,credits:ta.save.afk,position:[ta.core.x,ta.core.y,ta.core.z],canvas:[ta.renderer.domElement.width,ta.renderer.domElement.height],colliders:a.colliders.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.maxY,c.tag]),roads:a.roadSegments,eye:!!ta.stl?.eye,warders:ta.stl?.warders?.length,gpu:ext?G.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  });
  const initial=await snapshot();
  // Actual backwards input from safe-house spawn (the marker is in front).
  if(mobile){
   const stick=page.locator('#stick');const b=await stick.boundingBox(),x=b.x+b.width/2,y=b.y+b.height*.80,cdp=await ctx.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   try{await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.35,[initial.position[0],initial.position[2]],{timeout:30000})}
   finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
  }else{await page.keyboard.down('KeyS');try{await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.35,[initial.position[0],initial.position[2]],{timeout:30000})}finally{await page.keyboard.up('KeyS')}}
  const moved=await snapshot();

  // Existing mobile pause can be reached from More. If found blocked in both
  // versions, fail the gate rather than assume an interaction passed.
  if(mobile){await tap(page.locator('#touch [data-t=more]'));await tap(page.locator('#touch [data-t=pause]'))}
  else await page.keyboard.press('KeyP');
  await page.waitForFunction(()=>TruthAve.state.paused,null,{timeout:15000});
  const paused=await snapshot();await page.waitForTimeout(250);assert.deepEqual((await snapshot()).position,paused.position);
  await tap(page.locator('#btn-resume'));await page.waitForFunction(()=>!TruthAve.state.paused,null,{timeout:15000});
  const resumed=await snapshot();assert.equal(resumed.task,initial.task);assert.equal(resumed.credits,initial.credits);assert.equal(resumed.health,initial.health);
  // Matched fixture-only camera. Game is paused; hide HUD just for the
  // architectural comparison. Outside the live route, no changes to gameplay.
  await page.evaluate(()=>{TruthAve.state.paused=true;for(const id of ['hud','combat-hud','center-ui','touch','voice-caption','event-toast','bb-chat-btn']){const e=document.getElementById(id);if(e)e.style.visibility='hidden'}});
  const pose=async (near)=>page.evaluate(near=>{
    const t=TruthAve,e=t.atlas.latLonToMeters(51.50072,-.12462);const c=t.camera;
    c.position.set(e.x+(near?19:64),near?66:29,e.z+(near?23:54));c.lookAt(e.x,near?66:51,e.z);c.fov=near?39:58;c.updateProjectionMatrix();
  },near);
  const fixed=()=>page.evaluate(readback=>{
    const t=TruthAve,r=t.renderer,gl=r.getContext();
    r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);
    if(t.composer){t.composer.setPixelRatio(1);t.composer.setSize(innerWidth,innerHeight);}
    t.atlas.updateLondonLOD?.(t.camera.position);
    if(readback)t.scene.fog.color.copy(t.cityLook.frame(t.camera,0));
    const oldAuto=r.info.autoReset; r.info.autoReset=false;
    const pixels=readback?new Uint8Array(r.domElement.width*r.domElement.height*4):null;
    const draw=()=>{r.info.reset(); if(t.composer)t.composer.render();else r.render(t.scene,t.camera);gl.finish();
      if(pixels)gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);};
    try{
      for(let i=0;i<2;i++)draw();
      const samples=[]; let render;
      for(let i=0;i<(readback?11:7);i++){const a=performance.now();draw();samples.push(performance.now()-a);render={...r.info.render};}
      const sorted=samples.slice().sort((a,b)=>a-b);
      const blocks=[];t.atlas.worldGroup.traverse(o=>{
        if(o.isInstancedMesh&&/^london-(offline|near)-/.test(o.name))
          blocks.push({name:o.name,count:o.count,triangles:o.geometry.index.count/3});
      });
      return {canvas:[r.domElement.width,r.domElement.height],samples,median:sorted[(sorted.length-1)/2],max:sorted.at(-1),readback,checksum:pixels?pixels.reduce((a,b)=>(a+b)>>>0,0):null,render,blocks,
       memory:{...r.info.memory},composer:!!t.composer,camera:t.camera.position.toArray()};
    }finally{r.info.autoReset=oldAuto;}
  },process.env.READBACK==='1');
  await page.evaluate(()=>{const t=TruthAve,p=t.atlas.latLonToMeters(51.5117,-.1235),c=t.camera;c.position.set(p.x+6,2.2,p.z+17);c.lookAt(p.x,3,p.z-20);c.fov=66;c.updateProjectionMatrix()});
  const street=await fixed();
  if(!process.env.NO_SCREENSHOTS)await page.screenshot({path:out+'/'+version+'-'+profile+'-covent-garden.jpg',type:'jpeg',quality:88,timeout:60000});
  await pose(true);
  const near=await fixed();
  if(!process.env.NO_SCREENSHOTS)await page.screenshot({path:out+'/'+version+'-'+profile+'-dial.jpg',type:'jpeg',quality:88,timeout:60000});
  let invariants=null;
  if(version==='after'){
    invariants=await page.evaluate(()=>{
      const t=TruthAve,lod=t.atlas.londonLOD,c=t.camera, original=lod.batches.map(b=>b.matrices.slice());
      const total=lod.batches.reduce((n,b)=>n+b.list.length,0);
      const points=[c.position.clone(),c.position.clone().add({x:350,y:0,z:0}),c.position.clone().add({x:0,y:0,z:400}),c.position.clone()];
      // Validate the full transform multiset at each location, not only counts.
      const hash=(a,start)=>Array.from(a.subarray(start,start+16)).join(',');
      const expected=original.map(a=>{const set=[];for(let i=0;i<a.length;i+=16)set.push(hash(a,i));return set.sort().join('|');});
      const checks=points.map(p=>{t.atlas.updateLondonLOD(p);return lod.batches.every((b,j)=>{
        const got=[];for(const m of [b.near,b.far])for(let i=0;i<m.count;i++)got.push(hash(m.instanceMatrix.array,i*16));
        return b.near.count+b.far.count===b.list.length&&got.sort().join('|')===expected[j];
      });});
      return{total,checks,near:lod.batches.reduce((n,b)=>n+b.near.count,0),far:lod.batches.reduce((n,b)=>n+b.far.count,0)};
    });
    assert.equal(invariants.total,2120);
    assert.ok(invariants.checks.every(Boolean),'all transforms exactly represented at every camera position');
    assert.ok(street.blocks.some(b=>b.name.startsWith('london-near-')&&b.count>0));
    assert.ok(street.blocks.some(b=>b.name.startsWith('london-offline-')&&b.count>0&&b.triangles===12));
    const triangles=street.blocks.reduce((n,b)=>n+b.count*b.triangles,0);
    assert.ok(triangles<2120*(low?36:68)*.55,'at least 45% less fallback geometry than held candidate');
  }
  let sunGate=null;
  if(process.env.CHECK_SUN&&version==='after'&&!low){
    sunGate=await page.evaluate(()=>{
      const t=TruthAve;
      const state=()=>({intensity:t.cityLook.sun.intensity,cast:t.cityLook.sun.castShadow,phase:t.state.lightPhase});
      const starting=state();
      // Same exact paused scene, light intensity zero; toggle only shadow casting.
      const r=t.renderer,gl=r.getContext(),oldAuto=r.info.autoReset;
      const render=flag=>{
        t.cityLook.sun.castShadow=flag;r.info.autoReset=false;
        const w=r.domElement.width,h=r.domElement.height,px=new Uint8Array(w*h*4);
        const draw=()=>{r.info.reset();t.composer.render();gl.finish();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);};
        draw();draw();
        const samples=[];let info;
        for(let i=0;i<7;i++){let a=performance.now();draw();samples.push(performance.now()-a);info={...r.info.render};}
        return{px,samples,render:info};
      };
      let shadowAB;
      try{
        const on=render(true),off=render(false);let sum=0,max=0;
        for(let i=0;i<on.px.length;i++){if(i%4===3)continue;const d=Math.abs(on.px[i]-off.px[i]);sum+=d;max=Math.max(max,d);}
        shadowAB={on:{samples:on.samples,render:on.render},off:{samples:off.samples,render:off.render},meanRGB:sum/(on.px.length*.75),maxRGB:max};
      }finally{t.cityLook.sun.castShadow=false;r.info.autoReset=oldAuto;}
      t.applyLight(true,new Date('2026-06-21T12:00:00Z'));const daylight=state();
      t.renderer.render(t.scene,t.camera);t.renderer.getContext().finish();
      t.applyLight(true,new Date('2026-12-21T20:00:00Z'));const night=state();
      t.renderer.render(t.scene,t.camera);t.renderer.getContext().finish();
      return{starting,daylight,night,shadowAB,glError:t.renderer.getContext().getError()};
    });
    assert.equal(sunGate.starting.intensity,0);assert.equal(sunGate.starting.cast,false);
    assert.ok(sunGate.daylight.intensity>0&&sunGate.daylight.cast);
    assert.equal(sunGate.night.intensity,0);assert.equal(sunGate.night.cast,false);
    assert.equal(sunGate.glError,0);
    assert.ok(sunGate.shadowAB.off.render.calls<sunGate.shadowAB.on.render.calls,'night avoids redundant shadow submissions');
    assert.ok(sunGate.shadowAB.meanRGB<1,'night shadow skip preserves visual output');
  }
  assert.deepEqual(street.canvas,[width,height]);assert.deepEqual(near.canvas,[width,height]);
  if(process.env.READBACK){assert.ok(street.checksum>0&&near.checksum>0,'nonempty synchronized framebuffer');}
  assert.equal(initial.osm,'offline');assert.equal(initial.city,'ldn');assert.equal(initial.reduced,true);assert.equal(initial.warders,6);assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);
  const summary=s=>({...s,colliders:s.colliders.length,roads:s.roads.length,colliderHash:digest(s.colliders.map(c=>JSON.stringify(c)).sort()),roadHash:digest(s.roads)});
  return{profile,version,readyMs,initialIntro,laterIntro,scrollGesture,initial:summary(initial),moved:summary(moved),paused:summary(paused),resumed:summary(resumed),street,near,invariants,sunGate,errors,shader,failed};
 }finally{await ctx.close()}
}

try{
 for(const c of cases){
  if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==c[0])continue;
  let a;
  for(const version of ['before','held','after']){
    if(process.env.VISUAL_VERSION&&process.env.VISUAL_VERSION!==version)continue;
    if(process.env.VISUAL_VERSIONS&&!process.env.VISUAL_VERSIONS.split(',').includes(version))continue;
    const b=await run(c,version);console.log(JSON.stringify(b));
    if(!a)a=b;else for(const k of ['colliderHash','roadHash','credits','task','health','eye','warders'])assert.deepEqual(b.initial[k],a.initial[k],k);
  }
 }
}finally{await browser.close();server.close()}
