// Optional local production-build fixture. No live service, wager or network writes.
import { resolve } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=resolve('dist-casino'), baseline=process.env.BASELINE_ASSET_DIR, out=resolve(process.env.EVIDENCE_DIR || 'arena-visual-evidence');
if(!baseline)throw Error('Set BASELINE_ASSET_DIR to the original built killa-city.js');
await mkdir(out,{recursive:true});
const data=await Promise.all([readFile(resolve(baseline,'killa-city.js'),'utf8'),readFile(resolve(root,'casino-floor/killa-city.js'),'utf8')]);
const server=localServer(new MachineCore(openStore()),{assetsDir:root});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[['desktop',960,540,false,false],['mobile-low',390,844,true,true],['desktop-low',960,540,false,true]];
const extension='\nwindow.__audit={renderer,scene,camera,colliders,draw,get composer(){return composer}};';
async function run([name,width,height,mobile,low],version){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(),errors=[],shader=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,400))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html)$/.test(new URL(r.url()).pathname))failed.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T16:10:00Z'});
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   if(u.pathname==='/casino-floor/killa-city.js')return r.fulfill({contentType:'text/javascript',body:data[version==='before'?0:1]+extension});
   return r.continue()});
  const t=Date.now();await page.goto(origin+'/casino-floor/killa-city.html?wx=clear'+(low?'&quality=low':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__audit&&window.KillaCity&&!document.querySelector('#screen-title').classList.contains('hidden'),null,{timeout:60000});
  await page.waitForFunction(()=>__audit.renderer.info.render.frame>2,null,{timeout:60000});
  const readyMs=Date.now()-t;
  const click=async l=>mobile?l.tap():l.click();
  await click(page.locator('#btn-deploy-solo'));await page.waitForFunction(()=>KillaCity.state.phase==='playing',null,{timeout:60000});
  // Fixture-only identical stationary camera views before movement; no combat or game rewards.
  await page.evaluate(()=>{KillaCity.state.paused=true;KillaCity.core.setPosition(0,30);KillaCity.look(0,0);const A=__audit;A.camera.position.set(0,1.7,30);A.camera.rotation.set(0,0,0);A.camera.fov=75;A.camera.updateProjectionMatrix();});
  const stats=()=>page.evaluate(()=>{const A=__audit,K=KillaCity,g=A.renderer.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info');
   const buildings=A.scene.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry'&&K.ARENA_LAYOUT.some(([x,z,w,d,h])=>h>=4&&o.position.x===x&&o.position.z===z&&o.position.y===h/2));
   const tex=new Set();for(const b of buildings)for(const m of [b.material.map,b.material.emissiveMap])if(m)tex.add(m);
   return {position:A.camera.position.toArray(),core:[K.core.x,K.core.z],arena:K.ARENA_LAYOUT,colliders:A.colliders,buildings:buildings.map(b=>({size:b.geometry.parameters,triangles:b.geometry.index.count/3,roofUV:Array.from(b.geometry.attributes.uv.array.slice(16,32)),separateEmission:b.material.map!==b.material.emissiveMap})),maps:[...tex].map(m=>[m.image.width,m.image.height]),health:K.state.health,kills:K.state.kills,credits:K.save.afk,online:K.state.online,render:{...A.renderer.info.render},memory:{...A.renderer.info.memory},canvas:[A.renderer.domElement.width,A.renderer.domElement.height],gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,overflow:document.documentElement.scrollWidth>innerWidth,touch:!document.querySelector('#touch').hidden,settings:!!document.querySelector('#btn-settings2')};
  });
  const initial=await stats();
  await page.screenshot({path:out+'/'+version+'-'+name+'.jpg',type:'jpeg',quality:87,timeout:60000});
  await page.evaluate(()=>{const A=__audit;A.camera.position.set(0,1.7,-2);A.camera.rotation.set(0,0,0);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  await page.screenshot({path:out+'/'+version+'-'+name+'-facade.jpg',type:'jpeg',quality:87,timeout:60000});
  const framePacing=await page.evaluate(()=>new Promise(resolve=>{let last=null,samples=[];function f(now){if(last!==null)samples.push(now-last);last=now;if(samples.length<16)requestAnimationFrame(f);else{const s=[...samples].sort((a,b)=>a-b);resolve({samples,median:(s[7]+s[8])/2,p95:s[15]})}}requestAnimationFrame(f)}));
  // Synchronous actual rendered frame + readback at matched fixed viewpoint. Not GPU-only.
  const timing=await page.evaluate(()=>{const A=__audit,g=A.renderer.getContext(),p=new Uint8Array(4),sample=()=>{let t=performance.now();A.draw();g.readPixels(g.drawingBufferWidth>>1,g.drawingBufferHeight>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,p);g.finish();return performance.now()-t};for(let i=0;i<3;i++)sample();const samples=Array.from({length:12},sample),s=[...samples].sort((a,b)=>a-b);return {samples,median:(s[5]+s[6])/2,p95:s[11]}});
  console.error(JSON.stringify({name,version,readyMs,initial,framePacing,timing}));
  await page.evaluate(()=>{KillaCity.core.setPosition(0,30);KillaCity.look(0,0);document.querySelector('#screen-pause').classList.remove('hidden')});
  if(mobile)await click(page.locator('#btn-resume'));else await page.keyboard.press('KeyP');await page.waitForFunction(()=>!KillaCity.state.paused);
  if(mobile){
    const box=await page.locator('#stick').boundingBox();assert.ok(box);const cdp=await ctx.newCDPSession(page),x=box.x+box.width/2,y=box.y+box.height/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-42}]});
    try{await page.waitForFunction(()=>KillaCity.core.z<29.7,null,{timeout:30000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
  }else{await page.keyboard.down('KeyW');try{await page.waitForFunction(()=>KillaCity.core.z<29.7,null,{timeout:30000})}finally{await page.keyboard.up('KeyW')}}
  const moved=await stats();
  await page.keyboard.press('KeyP');await page.waitForFunction(()=>KillaCity.state.paused);const pause=await stats();
  await page.waitForTimeout(250);assert.deepEqual((await stats()).core,pause.core);
  await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()});await page.waitForFunction(()=>!document.pointerLockElement);await click(page.locator('#btn-settings2'));await page.waitForFunction(()=>!document.querySelector('#kc-settings').classList.contains('hidden'));
  await click(page.locator('#kc-settings-close'));await click(page.locator('#btn-quit'));await page.waitForFunction(()=>KillaCity.state.phase==='title');
  assert.equal(initial.touch,mobile);assert.equal(initial.reduced,true);assert.equal(initial.overflow,false);
  assert.equal(initial.buildings.length,5);assert.equal(initial.health,100);assert.equal(initial.kills,0);assert.equal(initial.online,false);
  assert.equal(initial.credits,moved.credits);assert.ok(moved.core[1]<29.7);assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);
  if(version==='after'){assert.equal(initial.maps.length,4);assert.ok(initial.maps.every(m=>m[0]===(low?256:512)&&m[0]===m[1]));assert.ok(initial.buildings.every(b=>b.separateEmission&&b.triangles===12&&Math.max(...b.roofUV.filter((_,i)=>i%2===1))<.25))}
  return {name,version,readyMs,initial,moved,pause,framePacing,timing,errors,shader,failed};
 }finally{await ctx.close()}
}
try{for(const c of cases){if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==c[0])continue;const a=await run(c,'before');console.log(JSON.stringify(a));const b=await run(c,'after');console.log(JSON.stringify(b));for(const k of ['arena','colliders','position','canvas','credits','health','kills','online'])assert.deepEqual(b.initial[k],a.initial[k],k);assert.deepEqual(b.initial.buildings.map(o=>o.size),a.initial.buildings.map(o=>o.size));}}
finally{await browser.close();server.close()}
