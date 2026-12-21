// Optional production-build browser fixture. Uses only localhost; no live game or API writes.
import { resolve } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseline = process.env.BASELINE_ASSET_DIR;
if (!baseline) throw Error('Set BASELINE_ASSET_DIR to the previous built i70.js');
const root = resolve('dist-casino'), out = resolve(process.env.EVIDENCE_DIR || 'i70-visual-evidence');
await mkdir(out,{recursive:true});
const server = localServer(new MachineCore(openStore()),{assetsDir:root});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const data=await Promise.all([readFile(resolve(baseline,'i70.js'),'utf8'),readFile(resolve(root,'casino-floor/i70.js'),'utf8')]);
const instrument='\nwindow.__audit={THREE,renderer,scene,camera,camPos,get player(){return player},newOldCar(){const c=makeCar(playerColor);if(NIGHT)addPlayerHeadlamp(c,false);return c;}};';
const cases=[
 ['east-desktop-day',960,540,false,'open','car',false],
 ['west-mobile-night',390,844,true,'gates','car',true],
 ['bike-mobile-day',390,844,true,'open','bike',false],
 ['east-desktop-high',960,540,false,'open','car',false,true],
];
async function run(test,version) {
 const [name,width,height,mobile,mode,veh,night,high=false]=test;
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try {
  const page=await ctx.newPage(),errors=[],shaders=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shaders.push(m.text().slice(0,300))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html)$/.test(new URL(r.url()).pathname))failed.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T15:44:00Z'});
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
    if(u.pathname==='/casino-floor/i70.js')return r.fulfill({contentType:'text/javascript',body:data[version==='before'?0:1]+instrument});
    return r.continue()});
  const t=Date.now();
  await page.goto(origin+'/casino-floor/i70.html?photo=off&wx=clear&night='+(night?1:0)+(mobile?'&touch=1':'')+(high?'&quality=high':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__audit&&window.I70,null,{timeout:60000});
  const readyMs=Date.now()-t;
  const select=async l=>mobile?l.tap():l.click();
  await select(page.locator('[data-mode='+mode+']'));await select(page.locator('[data-veh='+veh+']'));await select(page.locator('#i70-go'));
  await page.waitForFunction(()=>I70.st.phase==='drive'&&I70.st.time>.05,null,{timeout:60000});
  await page.keyboard.press('KeyP');await page.waitForFunction(()=>I70.st.phase==='paused');
  // Align the existing follow camera at its normal settled pose for matched screenshots.
  await page.evaluate(()=>{const A=__audit,st=I70.st,f=I70.frame(st.s).t.multiplyScalar(st.dir),bike=st.veh==='bike';
   const p=A.player.position.clone().addScaledVector(f,bike?-6.2:-8.5).setY(bike?2.3:3.3);A.camPos.copy(p);A.camera.position.copy(p);
   A.camera.lookAt(A.player.position.clone().addScaledVector(f,14).setY(1.2));
   return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  const stats=()=>page.evaluate(()=>{const A=__audit,T=A.THREE,st=I70.st,gl=A.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   let meshes=0,tris=0;A.player.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});
   const b=new T.Box3().setFromObject(A.player);
   return {s:st.s,r:st.r,v:st.v,mode:st.mode,dir:st.dir,veh:st.veh,phase:st.phase,goal:I70.MODES[st.mode].goal,gps:I70.gpsAtMile(st.s/I70.S),traffic:I70.traffic.length,troopers:I70.troopers.length,exits:I70.EXITS.length,stops:I70.STOPS.length,position:A.player.position.toArray(),camera:A.camera.position.toArray(),bounds:b.getSize(new T.Vector3()).toArray(),heroMeshes:meshes,heroTriangles:tris,quality:A.player.userData.visualQuality||null,wheels:A.player.userData.visualWheels?.map(w=>w.rotation.x)||null,render:{...A.renderer.info.render},memory:{...A.renderer.info.memory},viewport:[innerWidth,innerHeight],canvas:[A.renderer.domElement.width,A.renderer.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,overflow:document.documentElement.scrollWidth>innerWidth,gasVisible:!!document.querySelector('#t-gas').getClientRects().length,
   controls:[...document.querySelectorAll('.i70-touch button')].map(e=>[e.id,e.getAttribute('aria-label')||e.textContent])};
  });
  const initial=await stats();
  const framePacing=await page.evaluate(()=>new Promise(resolve=>{let last=null, samples=[];function frame(now){if(last!==null)samples.push(now-last);last=now;if(samples.length<20)requestAnimationFrame(frame);else {const sorted=[...samples].sort((a,b)=>a-b);resolve({samples,median:(sorted[9]+sorted[10])/2,p95:sorted[18]})}}requestAnimationFrame(frame)}));
  await page.screenshot({path:out+'/'+version+'-'+name+'.jpg',type:'jpeg',quality:88,timeout:60000});
  // Candidate vs unchanged original in the same still scene, alternating warmed draws.
  // Includes JS submission + synchronous framebuffer readback, not a GPU-only timer.
  let timing=null;
  if(version==='after'&&veh==='car')timing=await page.evaluate(pairs=>{
   const A=__audit, g=A.renderer.getContext(), newer=A.player, older=A.newOldCar();
   older.position.copy(newer.position);older.rotation.copy(newer.rotation);A.scene.add(older);
   const draw=(old)=>{older.visible=old;newer.visible=!old;const p=new Uint8Array(4),t=performance.now();A.renderer.render(A.scene,A.camera);g.readPixels(g.drawingBufferWidth>>1,g.drawingBufferHeight>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,p);g.finish();return performance.now()-t};
   for(let i=0;i<3;i++){draw(true);draw(false)}
   let oldCount,newCount;draw(true);oldCount={...A.renderer.info.render};draw(false);newCount={...A.renderer.info.render};
   const old=[],candidate=[];for(let i=0;i<pairs;i++){if(i%2){candidate.push(draw(false));old.push(draw(true))}else{old.push(draw(true));candidate.push(draw(false))}}
   newer.visible=true;A.scene.remove(older);
   const summarize=a=>{const s=[...a].sort((x,y)=>x-y);return {median:(s[(s.length-1)>>1]+s[s.length>>1])/2,p95:s[Math.ceil(s.length*.95)-1],samples:a}};
   return {before:summarize(old),after:summarize(candidate),oldCount,newCount};
  },Math.max(20, Math.min(120, Math.floor(Number(process.env.TIMING_PAIRS)||20))));
  // Input through the app's actual keyboard and pointer events, with paused physics verified.
  await page.keyboard.press('KeyP');await page.waitForFunction(()=>I70.st.phase==='drive');
  const hold=async(id,key,condition)=>{
   let cdp; if(mobile){const box=await page.locator(id).boundingBox();assert.ok(box);cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});}
   else await page.keyboard.down(key);
   try{await page.waitForFunction(condition,null,{timeout:45000})}finally{if(mobile){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else await page.keyboard.up(key)}
  };
  await hold('#t-gas','KeyW',()=>I70.st.v>=5);
  const accelerated=await stats();assert.ok(Math.abs(accelerated.s-initial.s)>.5);
  await hold('#t-left','KeyA',()=>I70.st.r<12.9);
  const steered=await stats();
  await hold('#t-brake','KeyS',()=>I70.st.v<.8);
  await page.keyboard.press('KeyP');await page.waitForFunction(()=>I70.st.phase==='paused');
  const stopped=await stats();
  await page.screenshot({path:out+'/'+version+'-'+name+'-moved.jpg',type:'jpeg',quality:85,timeout:60000});
  const still=await stats();assert.equal(still.s,stopped.s);assert.equal(still.r,stopped.r);
  assert.equal(initial.overflow,false);assert.equal(initial.reduced,true);assert.equal(initial.gasVisible,mobile);
  assert.deepEqual(errors,[]);assert.deepEqual(shaders,[]);assert.deepEqual(failed,[]);
  if(version==='after'&&veh==='car'){assert.equal(initial.heroMeshes,9);assert.equal(initial.quality,high?'full':'low');assert.ok(initial.heroTriangles<(high?3500:1200));assert.ok(steered.wheels.some(x=>Math.abs(x)>.01));}
  return {name,version,readyMs,initial,accelerated,steered,stopped,framePacing,timing,errors,shaders,failed};
 } finally{await ctx.close()}
}
try{
 for(const test of cases){
  if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==test[0])continue;
  const a=await run(test,'before');console.log(JSON.stringify(a));const b=await run(test,'after');console.log(JSON.stringify(b));
  for(const k of ['s','r','mode','dir','veh','goal','gps','traffic','troopers','exits','stops','position','controls'])assert.deepEqual(b.initial[k],a.initial[k],k);
  if(test[5]==='bike'){assert.equal(b.initial.heroMeshes,a.initial.heroMeshes);assert.equal(b.initial.heroTriangles,a.initial.heroTriangles)}
 }
}finally{await browser.close();server.close()}
