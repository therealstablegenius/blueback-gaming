// Controlled comparison of the actual built Ozark Deep world, offline. No live
// profile or reward is used. Play real launch, descent and lamp inputs, then
// isolate camera poses on the local test route for repeatable visual evidence.
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const before=process.env.BASELINE_ASSET_DIR;
if(!before) throw Error('BASELINE_ASSET_DIR required');
const evidence=resolve(process.env.EVIDENCE_DIR||'ozark-water-evidence');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const paired=['ozark-dive.js','ozark-dive.css','ozark-dive.html'], records=[];
const views={
 surface:{pos:[37,.2,241],yaw:.25,pitch:-.045,light:false},
 shallows:{pos:[36,-5,242],yaw:.20,pitch:-.61,light:false},
 snell:{pos:[36,-3,240],yaw:.20,pitch:1.05,light:false},
 town:{pos:[0,-42,26],yaw:.7,pitch:-.13,light:true},
 cave:{pos:[0,-118,-435],yaw:0,pitch:0,light:true},
};
async function run(mobile,version) {
 const w=mobile?390:960,h=mobile?844:540,tag=version+'-'+(mobile?'mobile':'desktop');
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
 try {
  const p=await ctx.newPage(), errors=[], shader=[], missing=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,2500))});
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|glb|png|jpg)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=731992;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   const f=u.pathname.split('/').pop();
   if(paired.includes(f)){
    let body=await readFile(resolve(version==='before'?before:'dist-casino/casino-floor',f),'utf8');
    if(f==='ozark-dive.css')body+='\nbody[data-local-audit] :is(#dv-hud,#ez-nav,#dv-toast,#dv-card,#dv-caption,#dv-narc,#dv-hurt,#dv-title,#dv-end){visibility:hidden!important}';
    if(f==='ozark-dive.js'){
     assert.ok(body.includes('function loop(now) {\n  requestAnimationFrame(loop);'),'loop anchor');
     body=body.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if (!window.__auditFreeze) requestAnimationFrame(loop);');
     const anchor='window.OzarkDive = {';
     assert.ok(body.includes(anchor));
     body=body.replace(anchor,'window.OzarkDive = { surface, surfU, causticU, rays, beam, get composer(){return composer;}, ');
     // Match pose/time, do not execute the success/reward path or simulate hidden gameplay.
     body+='\nwindow.__auditDraw=(a)=>{st.phase="audit";pos.fromArray(a.pos);st.yaw=a.yaw;st.pitch=a.pitch;st.light=a.light;st.t=12;last=performance.now();loop(last);};';
    }
    return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body});
   }
   return r.continue();
  });
  const begin=Date.now(), url=origin+'/casino-floor/ozark-dive.html'+(mobile?'?quality=low':'');
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForFunction(()=>window.OzarkDive&&document.getElementById('dv-start'),null,{timeout:90000});
  const readyMs=Date.now()-begin;
  const tap=loc=>mobile?loc.tap({timeout:60000}):loc.click({timeout:60000});
  const load=Date.now();
  await tap(p.locator('#dv-start'));await p.waitForFunction(()=>OzarkDive.st.phase==='dive',null,{timeout:90000});
  const startMs=Date.now()-load;
  const snapshot=()=>p.evaluate(()=>{
   const o=OzarkDive,r=o.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const buttons=Array.from(document.querySelectorAll('.dv-touch button')).map(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {k:el.dataset.k,rect:[b.x,b.y,b.width,b.height],hit:hit===el||el.contains(hit)}});
   return {pos:o.pos.toArray(),phase:o.st.phase,light:o.st.light,gas:o.diver.gasL,treasure:o.st.treasure.length,ciphers:o.st.ciphers,canvas:[r.domElement.width,r.domElement.height],viewport:[innerWidth,innerHeight],docWidth:document.documentElement.scrollWidth,buttons,render:{...r.info.render},memory:{...r.info.memory},composer:!!o.composer,under:o.surfU.uUnder.value,waveTime:o.surfU.uTime.value,caustic:o.causticU.uSurf.value,waterLow:!!o.surface.material.defines?.BB_WATER_LOW,beamAngle:o.beam.rotation.x,rayPos:o.rays.position.toArray(),rayVisible:o.rays.visible,beamVisible:o.beam.visible,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
  });
  const start=await snapshot();
  const interactionErrors=[];
  await p.screenshot({path:evidence+'/'+tag+'-start.jpg',type:'jpeg',quality:85,timeout:90000});
  console.log(JSON.stringify({tag,stage:'launch',buttons:start.buttons,canvas:start.canvas,viewport:start.viewport,docWidth:start.docWidth}));
  if(mobile){
    const down=p.locator('[data-k="KeyC"]'), box=await down.boundingBox();assert.ok(box,'descend button');
    const cdp=await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    try{await p.waitForFunction(()=>OzarkDive.pos.y<-1.45,null,{timeout:120000})}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
    await p.screenshot({path:evidence+'/'+tag+'-descend.jpg',type:'jpeg',quality:85,timeout:90000});
    try {
      const lampHit=(await snapshot()).buttons.find(b=>b.k==='KeyF'); assert.ok(lampHit?.hit,'light button center is reachable');
      const [x,y,w,h]=lampHit.rect; const lightCdp=await ctx.newCDPSession(p);
      try { await lightCdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]});
        await lightCdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); }
      finally { await lightCdp.detach(); }
      await p.waitForFunction(()=>OzarkDive.st.light,null,{timeout:10000});
    } catch(e) { if(version==='after')throw e; interactionErrors.push('Flashlight center touch failed: '+e.message.slice(0,1200)); }
  }else{
    await p.keyboard.down('KeyC');
    try{await p.waitForFunction(()=>OzarkDive.pos.y<-1.45,null,{timeout:120000})}finally{await p.keyboard.up('KeyC')}
    await p.keyboard.press('KeyF');
  }
  if(!interactionErrors.length) await p.waitForFunction(()=>OzarkDive.st.light,null,{timeout:10000});
  const moved=await snapshot();
  assert.equal(moved.phase,'dive');assert.ok(start.pos[1]-moved.pos[1]>.35, JSON.stringify({tag,start,moved}));assert.equal(moved.treasure,0);assert.equal(moved.ciphers,0);
  console.log(JSON.stringify({tag,stage:'input',buttons:moved.buttons,light:moved.light,interactionErrors}));
  await p.screenshot({path:evidence+'/'+tag+'-gameplay.jpg',type:'jpeg',quality:86,timeout:90000});
  await p.evaluate(()=>{window.__auditFreeze=true;});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  // Keep the live source camera and world, hide DOM instrumentation only for
  // water screenshots. UI remains in the preceding actual game screenshot.
  await p.evaluate(()=>document.body.setAttribute('data-local-audit',''));
  const samples={};
  for(const [name,v] of Object.entries(views)){
    if(mobile&&['town','cave'].includes(name))continue;
    await p.evaluate(a=>window.__auditDraw(a),v);
    const s=await snapshot();
    await p.screenshot({path:evidence+'/'+tag+'-'+name+'.jpg',type:'jpeg',quality:89,timeout:90000});
    let ms=null;
    if(name==='surface'||name==='shallows'){
      const cad=await p.evaluate(a=>new Promise(resolve=>{let prev;const intervals=[];function frame(n){if(prev!==undefined)intervals.push(n-prev);prev=n;window.__auditDraw(a);if(intervals.length>=35)resolve(intervals);else requestAnimationFrame(frame)}requestAnimationFrame(frame)}),v);
      cad.sort((a,b)=>a-b);ms={p50:cad[17],p95:cad[33],max:cad[34],n:cad.length};
    }
    samples[name]={...s,frameMs:ms};
  }
  if(version==='after'){
    if(mobile) { assert.equal(moved.buttons.length,5); assert.ok(moved.buttons.every(b=>b.hit&&b.rect[2]>=44&&b.rect[3]>=44)); assert.equal(moved.docWidth,moved.viewport[0]); }
    assert.equal(samples.surface.under,0);assert.equal(samples.shallows.under,1);
    assert.equal(samples.surface.waterLow,mobile);assert.equal(samples.surface.waveTime,mobile?0:12);assert.equal(samples.shallows.waveTime,mobile?0:12);
    assert.ok(samples.shallows.rayVisible);assert.deepEqual(samples.shallows.rayPos,[40,0,250]);
    assert.equal(samples.shallows.beamAngle,Math.PI/2);
    if(!mobile){assert.equal(samples.cave.caustic,0);assert.equal(samples.cave.rayVisible,false);assert.equal(samples.cave.beamVisible,true);}
  }
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(missing,[]);
  const result={tag,readyMs,startMs,start,moved,samples,errors,shader,missing,interactionErrors};records.push(result);
  console.log(JSON.stringify({tag,readyMs,startMs,deltaY:start.pos[1]-moved.pos[1],moved:moved.pos,buttons:moved.buttons.map(x=>[x.k,x.hit]),renders:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,{calls:v.render.calls,triangles:v.render.triangles,ms:v.frameMs,memory:v.memory}]))}));
 }finally{await ctx.close()}
}
try{
 for(const mobile of [false,true])for(const version of ['before','after'])if(!process.env.VISUAL_CASE||process.env.VISUAL_CASE===version+'-'+(mobile?'mobile':'desktop'))await run(mobile,version);
}finally{await writeFile(evidence+'/results.json',JSON.stringify(records,null,2));await browser.close();server.close();}
