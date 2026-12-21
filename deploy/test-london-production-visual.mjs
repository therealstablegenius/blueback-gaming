// Local paired builds; no live accounts, multiplayer, wagering or API requests.
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('Set BASELINE_ASSET_DIR to the prior built assets: london-landmarks.js, truth-ave.html/js/css, photo-art.js');
const out=resolve(process.env.EVIDENCE_DIR||'london-visual-evidence');
await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const variants=['london-landmarks.js','truth-ave.html','truth-ave.js','truth-ave.css','photo-art.js','truth-ave-atlas.js','truth-ave-humans.js'];
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const cases=[['desktop-low',960,540,false,true],['mobile-low',390,844,true,true],['desktop-full',960,540,false,false]];
async function run([profile,width,height,mobile,low],version){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(),errors=[],shader=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))shader.push(m.text().slice(0,350))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|webp|glb|html)$/.test(new URL(r.url()).pathname))failed.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T20:00:00Z'});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
    const file=u.pathname.split('/').pop();if(version==='before'&&variants.includes(file))return r.fulfill({path:resolve(baseline,file),contentType:file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'text/javascript'});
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
  await page.screenshot({path:out+'/'+version+'-'+profile+'-intro.jpg',type:'jpeg',quality:86,timeout:60000});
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
  await page.screenshot({path:out+'/'+version+'-'+profile+'-play.jpg',type:'jpeg',quality:90,timeout:60000});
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
  const sample=()=>page.evaluate(()=>new Promise(r=>{let prev,ds=[];function f(n){if(prev!==undefined)ds.push(n-prev);prev=n;if(ds.length>=12)r(ds);else requestAnimationFrame(f)}requestAnimationFrame(f)}));
  const info=()=>page.evaluate(()=>{
   const t=TruthAve,g=t.atlas.worldGroup,parts=['london-clock-dials','london-clock-bezels','london-tower-stone-relief','london-tower-window-insets'].map(n=>{const m=g.getObjectByName(n);return m?{name:n,count:m.count,texture:m.material.map?.image?.width||0,triangles:(m.geometry.index?.count||m.geometry.attributes.position.count)/3*m.count}:null});
   const blocks=[];g.traverse(m=>{if(m.isInstancedMesh&&/^london-(offline|near)-/.test(m.name))blocks.push({name:m.name,count:m.count,triangles:m.geometry.index.count/3,vertices:m.geometry.attributes.position.count});});
   return{blocks,camera:t.camera.position.toArray(),rotation:t.camera.rotation.toArray(),render:{...t.renderer.info.render},memory:{...t.renderer.info.memory},parts,canvas:[t.renderer.domElement.width,t.renderer.domElement.height],composer:!!t.composer};
  });
  await page.evaluate(()=>{const t=TruthAve,p=t.atlas.latLonToMeters(51.5117,-.1235),c=t.camera;c.position.set(p.x+6,2.2,p.z+17);c.lookAt(p.x,3,p.z-20);c.fov=66;c.updateProjectionMatrix()});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await page.screenshot({path:out+'/'+version+'-'+profile+'-covent-garden.jpg',type:'jpeg',quality:90,timeout:60000});
  await pose(false);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const far=await info();
  await page.screenshot({path:out+'/'+version+'-'+profile+'-tower.jpg',type:'jpeg',quality:88,timeout:60000});
  await pose(true);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const near=await info();
  await page.screenshot({path:out+'/'+version+'-'+profile+'-dial.jpg',type:'jpeg',quality:90,timeout:60000});
  let cadence=await sample();cadence.sort((a,b)=>a-b);
  if(version==='after'){assert.equal(near.blocks.reduce((n,m)=>n+m.count,0),2120,'all offline transforms retained');assert.ok(near.blocks.some(m=>m.name.startsWith('london-near-')&&m.triangles>12&&m.count>0),'near detailed batches');assert.ok(near.blocks.some(m=>m.name.startsWith('london-offline-')&&m.triangles===12&&m.count>0),'cheap far batches');assert.deepEqual(near.parts.map(p=>p?.count),[4,4,84,12]);assert.equal(near.parts[0].texture,low?256:512)}
  assert.equal(initial.osm,'offline');assert.equal(initial.city,'ldn');assert.equal(initial.reduced,true);assert.equal(initial.warders,6);assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);
  const summary=s=>({...s,colliders:s.colliders.length,roads:s.roads.length,colliderHash:digest(s.colliders.map(c=>JSON.stringify(c)).sort()),roadHash:digest(s.roads)});
  return{profile,version,readyMs,initialIntro,laterIntro,scrollGesture,initial:summary(initial),moved:summary(moved),paused:summary(paused),resumed:summary(resumed),far,near,cadence:{median:(cadence[5]+cadence[6])/2,p95:cadence[11],intervals:cadence},errors,shader,failed};
 }finally{await ctx.close()}
}

async function artRouting(){
 for(const [name,city,extra,blocked] of [['KC','kc','',false],['LDN','ldn','',false],['LDN-off','ldn','&photo=off',false],['LDN-missing','ldn','',true]]){
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),requests=[];
   page.on('request',r=>requests.push(new URL(r.url()).pathname));
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
    // Test just the real photo loader, without running another entire city.
    if(u.pathname.endsWith('/truth-ave.js'))return r.fulfill({contentType:'text/javascript',body:''});
    if(blocked&&u.pathname.endsWith('/london-keyart.webp'))return r.abort();return r.continue()});
   await page.goto(origin+'/casino-floor/truth-ave.html?city='+city+extra,{waitUntil:'load'});
   await page.waitForTimeout(600);
   const result=await page.evaluate(()=>({hidden:document.querySelector('#photo-truth-hero').hidden,captionHidden:document.querySelector('#london-keyart-caption').hidden,src:document.querySelector('#photo-truth-hero').src.startsWith('data:')?'data':document.querySelector('#photo-truth-hero').getAttribute('src')}));
   assert.equal(result.hidden,blocked||extra!==''||false);assert.equal(result.captionHidden,name!=='LDN');
   if(name==='KC')assert.equal(result.src,'data');
   if(city==='ldn')assert.ok(!requests.some(p=>p.endsWith('/photo-i70-keyart.js')));
   if(name==='LDN-off')assert.ok(!requests.some(p=>p.endsWith('/london-keyart.webp')));
   console.log(JSON.stringify({artRouting:name,result,requests:requests.filter(p=>/keyart/.test(p))}));
  }finally{await ctx.close()}
 }
}
try{
 if(process.env.ART_ONLY){await artRouting()}else for(const c of cases){if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==c[0])continue;
  try{const a=await run(c,'before');console.log(JSON.stringify(a));const b=await run(c,'after');console.log(JSON.stringify(b));
   for(const k of ['colliderHash','roadHash','credits','task','health','eye','warders','canvas'])assert.deepEqual(b.initial[k],a.initial[k],k);
  }catch(e){console.error(JSON.stringify({profile:c[0],error:String(e),stack:e.stack}));process.exitCode=1}
 }
}finally{await browser.close();server.close()}
