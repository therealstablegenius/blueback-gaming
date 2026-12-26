// Exact-source paired DooBeFlunkin opening diagnostic. Synthetic local build, no external network/audio.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import os from 'node:os';
const root=resolve('dist-casino'), out=resolve(process.env.EVIDENCE_DIR), baseline=resolve(process.env.BASELINE_ASSET_DIR);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles=[{name:'desktop',width:960,height:640,touch:false,reduce:false},{name:'portrait',width:390,height:844,touch:true,reduce:true},{name:'landscape',width:844,height:390,touch:true,reduce:true}];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm'};
const rows=[];
const source=await readFile(resolve(root,'casino-floor/doobeflunkin-book.js'),'utf8');
const {BOOK}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const beats=BOOK.chapters[0].beats;
const expected=beats.slice(0,beats.findIndex(b=>b.k==='list')).filter(b=>b.k==='line').map(b=>b.who==='NARRATOR'?b.text:'“'+b.text+'”');
assert.equal(expected.length,6);
try {
 for(const p of profiles) for(const version of ['before','after']){
  const page=await browser.newPage({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,isMobile:p.touch,hasTouch:p.touch,reducedMotion:p.reduce?'reduce':'no-preference',serviceWorkers:'block'});
  const errors=[], fault=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error' && /frame failed|mode step failed|fade step failed|frame job failed/.test(m.text())) fault.push(m.text());});
  await page.routeWebSocket(/.*/,ws=>ws.close());
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   const pathname=decodeURIComponent(url.pathname);
   if(url.origin!=='http://doobe.test'||!pathname.startsWith('/casino-floor/')||!mime[extname(pathname)]||pathname.includes('..')) return route.fulfill({status:404,body:'offline'});
   const pinned=version==='before'&&/\/story-engine\.js$/.test(pathname);
   const file=pinned?resolve(baseline,pathname.split('/').pop()):resolve(root,'.'+pathname);
   try{let body=await readFile(file);await route.fulfill({status:200,body,contentType:mime[extname(pathname)]});}catch{await route.fulfill({status:404,body:'offline'});}
  });
  // Keep dialogue controllable and never use actual voice service / player data.
  await page.addInitScript(()=>{localStorage.setItem('bb-narrator-off','1'); if(window.speechSynthesis) window.speechSynthesis.speak=()=>{}; });
  await page.goto('http://doobe.test/casino-floor/doobeflunkin.html'+(p.touch?'?quality=low':''),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.misfits&&!!window.BBStation?.box&&window.BBNarrator?.off===true,{},{timeout:90000});
  await page.evaluate(()=>{misfits.W.hold=true;misfits.g.fast=1;window.__radioRef=BBStation.box;window.__dialogueTrace=[];new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===3&&n.textContent)window.__dialogueTrace.push(n.textContent);}).observe(document.querySelector('#line'),{childList:true});});
  await page.locator('#enter').click({timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#slug').textContent.startsWith('ACT I'),{},{timeout:30000});
  const opening=await page.evaluate(()=>{
    const m=misfits,W=m.W,c=W.camera;
    m.g.fast=-1; // freeze synthetic simulation at the observed act card for capture
    c.position.set(m.eye.x,m.eye.y,m.eye.z);c.rotation.set(m.eye.pitch,m.eye.yaw,0);c.updateMatrixWorld();
    W.renderer.render(m.scene,c);
    const parts=[];m.scene.traverse(o=>{if(o.name.startsWith('doobe-classroom-'))parts.push(o.name);});
    const s=document.querySelector('#slug'),r=s.getBoundingClientRect(),radio=BBStation.box,rs=getComputedStyle(radio);
    return {veilOn:document.querySelector('#veil').classList.contains('on'),parts,modeNull:m.g.mode===null,heading:s.textContent,cardActive:s.classList.contains('doobe-opening'),opacity:Number(getComputedStyle(s).opacity),animation:getComputedStyle(s).animationName,rect:{x:r.x,y:r.y,right:r.right,bottom:r.bottom},radioVisibility:rs.visibility,radioOn:BBStation.set.on,radioVolume:BBStation.set.vol,sameRadio:radio===window.__radioRef};
  });
  assert.equal(opening.veilOn,version==='before');
  assert.equal(opening.parts.length,version==='after'?6:0);
  assert.equal(opening.modeNull,true);
  if(version==='after'){
   assert.equal(opening.cardActive,true);
   assert.equal(opening.opacity,1);
   assert.equal(opening.animation,'none');
   assert.ok(opening.rect.x>=0 && opening.rect.y>=0 && opening.rect.right<=p.width && opening.rect.bottom<=p.height,'opening caption stays within viewport');
   assert.equal(opening.radioVisibility,'hidden');
   assert.equal(opening.sameRadio,true);
  }
  await page.screenshot({path:resolve(out,p.name+'-'+version+'-act-opening.png'),timeout:90000});
  await page.evaluate(()=>{misfits.g.fast=20;});
  await page.waitForFunction(()=>!document.querySelector('#talk').hidden && document.querySelector('#who').textContent.includes('DOOBEFLUNKIN'),{},{timeout:120000});
  assert.equal(await page.locator('#line').innerText(),expected[0]);
  await page.evaluate(async()=>{misfits.g.fast=1;const jobs=[];misfits.scene.traverse(o=>{if(o.userData?.humanReady)jobs.push(o.userData.humanReady);});await Promise.race([Promise.allSettled(jobs),new Promise(r=>setTimeout(r,5000))]);});
  const diagnostic=await page.evaluate(()=>{
   const m=misfits,W=m.W,c=W.camera;
   c.position.set(m.eye.x,m.eye.y,m.eye.z);c.rotation.set(m.eye.pitch,m.eye.yaw,0);c.updateMatrixWorld();
   W.renderer.render(m.scene,c);
   const gl=W.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
   const a=document.querySelector('#talk').getBoundingClientRect(), radio=document.querySelector('.sx8'), b=radio?.getBoundingClientRect(), overlap=b?Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)):0;
   const visible=radio&&getComputedStyle(radio).visibility==='visible';
   const ui={caption:{x:a.x,y:a.y,w:a.width,h:a.height},radio:b?{x:b.x,y:b.y,w:b.width,h:b.height}:null,overlapPixels:visible?overlap:0,radioVisibility:getComputedStyle(radio).visibility,radioOn:BBStation.set.on,radioVolume:BBStation.set.vol};
   const parts=[];m.scene.traverse(o=>{if(o.name.startsWith('doobe-classroom-')) parts.push({name:o.name,count:o.count});});
   return {ui,eye:{x:m.eye.x,y:m.eye.y,z:m.eye.z,yaw:m.eye.yaw,pitch:m.eye.pitch},parts,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),drawing:[W.renderer.domElement.width,W.renderer.domElement.height],calls:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,sound:document.querySelector('#sound').getAttribute('aria-pressed')};
  });
  assert.equal(diagnostic.parts.length,6);
  if(version==='after'){assert.equal(diagnostic.ui.radioVisibility,'hidden');assert.equal(diagnostic.ui.overlapPixels,0);}
  if(version==='after'){assert.equal(diagnostic.parts.find(o=>o.name.endsWith('-top')).count,12);assert.equal(diagnostic.parts.find(o=>o.name.endsWith('-board')).count,1);}
  // Native story camera; no fixture objects.
  await page.screenshot({path:resolve(out,p.name+'-'+version+'-actual.png'),timeout:90000});
  // Fixed, identical diagnostic room view to exclude camera position and HUD from cost/appearance comparison.
  const fixed=await page.evaluate(()=>{
   const m=misfits,W=m.W,c=W.camera;document.querySelectorAll('#talk,#hud,#tools,#say,#hint,#pad,#use,#extra,#slug,#cue,#camnote,.sx8').forEach(e=>e.style.visibility='hidden');
   c.position.set(5,1.65,4.2);c.lookAt(0,0.9,-2);c.updateMatrixWorld();
   const gl=W.renderer.getContext();W.renderer.render(m.scene,c);gl.finish();
   const times=[]; for(let i=0;i<5;i++){const t=performance.now();W.renderer.render(m.scene,c);gl.finish();times.push(performance.now()-t);}
   return {calls:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,textures:W.renderer.info.memory.textures,geometries:W.renderer.info.memory.geometries,renderFinishMs:times};
  });
  await page.screenshot({path:resolve(out,p.name+'-'+version+'-fixed.png'),timeout:90000});
  await page.evaluate(()=>{document.querySelectorAll('#talk,#hud,#tools,#say,#hint,#pad,#use,#extra,#slug,#cue,#camnote,.sx8').forEach(e=>e.style.visibility='');misfits.g.fast=20;});
  // Advance through authored dialogue using the original button, then verify the actual task entry.
  const seen=[], controls=[];
  for(let i=0;i<expected.length;i++){
   await page.waitForFunction(n=>!document.querySelector('#talk').hidden&&window.__dialogueTrace.length===n+1&&!!document.querySelector('#picks button'),i,{timeout:90000});
   const line=await page.locator('#line').innerText();assert.equal(line,expected[i]);seen.push(line);
   const button=page.locator('#picks button').first();
   const hit=await button.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
   controls.push({hit,method:hit?(p.touch?'tap':'click'):'keyboard'});
   if(version==='after')assert.ok(hit,'dialogue decision must be unobstructed');
   if(hit){if(p.touch)await button.tap();else await button.click();}else await button.press('Enter');
  }
  await page.waitForFunction(()=>!document.querySelector('#tasks').hidden&&!!misfits.target&&getComputedStyle(BBStation.box).visibility==='visible',{},{timeout:90000});
  const restored=await page.evaluate(()=>({trace:window.__dialogueTrace,sameRadio:BBStation.box===window.__radioRef,radioOn:BBStation.set.on,radioVolume:BBStation.set.vol,visibility:getComputedStyle(BBStation.box).visibility}));
  assert.deepEqual(restored.trace,expected);assert.equal(restored.sameRadio,true);assert.equal(restored.radioOn,diagnostic.ui.radioOn);assert.equal(restored.radioVolume,diagnostic.ui.radioVolume);assert.equal(restored.radioOn,opening.radioOn);assert.equal(restored.radioVolume,opening.radioVolume);assert.equal(await page.locator('#slug').evaluate(s=>s.classList.contains('doobe-opening')),false);
  const task=await page.locator('#tasks li.now').textContent();assert.equal(task,'Place eight student tokens next to five.');assert.equal(await page.locator('#goal').textContent(),task);
  await page.evaluate(()=>{misfits.g.fast=1;document.exitPointerLock?.();});
  const before=await page.evaluate(()=>({x:misfits.eye.x,z:misfits.eye.z}));
  if(!p.touch){await page.keyboard.down('KeyW');}else{
   const cdp=await page.context().newCDPSession(page),r=await page.locator('[data-k=KeyW]').boundingBox();assert.ok(r);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});page._inputTestCDP=cdp;
  }
  await page.waitForFunction(q=>Math.hypot(misfits.eye.x-q.x,misfits.eye.z-q.z)>0.05,before,{timeout:12000});
  if(!p.touch)await page.keyboard.up('KeyW');else await page._inputTestCDP.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const interaction=await page.evaluate(()=>({x:misfits.eye.x,z:misfits.eye.z,keys:misfits.W.keys.has('KeyW'),task:document.querySelector('#tasks li.now')?.textContent,storage:localStorage.getItem('doobeflunkin.chapter'),sound:document.querySelector('#sound').getAttribute('aria-pressed')}));
  assert.equal(interaction.keys,false);assert.equal(interaction.task,task);assert.equal(errors.length,0,errors.join(';'));assert.equal(fault.length,0,fault.join(';'));
  rows.push({profile:p,version,opening,diagnostic,fixed,seen,controls,restored,task,movement:Math.hypot(interaction.x-before.x,interaction.z-before.z),interaction});
  await writeFile(resolve(out,'results.json'),JSON.stringify({host:{platform:process.platform,cpu:os.cpus()[0]?.model,os:os.release(),browser:browser.version()},rows},null,2));
  await page.close();
 }
 for(const p of profiles){const pair=rows.filter(r=>r.profile.name===p.name);assert.equal(pair.length,2);const [a,b]=pair;assert.deepEqual(a.seen,b.seen);assert.equal(a.task,b.task);assert.equal(a.interaction.storage,b.interaction.storage);assert.equal(a.interaction.sound,b.interaction.sound);assert.ok(b.fixed.calls<=a.fixed.calls+1,'classroom should not materially increase draw calls');assert.ok(b.fixed.triangles-a.fixed.triangles<4000,'bounded geometry cost');}
}finally{await browser.close();}
