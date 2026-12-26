// Actual built Mr. DooBeFlunkin scene; exact pinned baseline overrides only story-engine.js.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import os from 'node:os';
const root=resolve('dist-casino'), out=resolve(process.env.EVIDENCE_DIR), baseline=resolve(process.env.BASELINE_ASSET_DIR,'story-engine.js');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles=[{name:'desktop',width:960,height:640,touch:false,reduce:false},{name:'portrait',width:390,height:844,touch:true,reduce:true},{name:'landscape',width:844,height:390,touch:true,reduce:true}];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm'};
const rows=[];
try {
 for(const p of profiles) for(const version of ['before','after']){
  const page=await browser.newPage({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,isMobile:p.touch,hasTouch:p.touch,reducedMotion:p.reduce?'reduce':'no-preference',serviceWorkers:'block'});
  const errors=[], fault=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error' && /frame failed|mode step failed|fade step failed|frame job failed/.test(m.text())) fault.push(m.text());});
  await page.routeWebSocket(/.*/,ws=>ws.close());
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   const pathname=decodeURIComponent(url.pathname);
   if(url.origin!=='http://doobe.test'||!pathname.startsWith('/casino-floor/')||!mime[extname(pathname)]||pathname.includes('..')) return route.fulfill({status:404,body:'offline'});
   const file=version==='before'&&pathname.endsWith('/story-engine.js')?baseline:resolve(root,'.'+pathname);
   try{await route.fulfill({status:200,body:await readFile(file),contentType:mime[extname(pathname)]});}catch{await route.fulfill({status:404,body:'offline'});}
  });
  // Keep dialogue controllable and never use actual voice service / player data.
  await page.addInitScript(()=>{ if(window.speechSynthesis) window.speechSynthesis.speak=()=>{}; });
  await page.goto('http://doobe.test/casino-floor/doobeflunkin.html'+(p.touch?'?quality=low':''),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.misfits,{},{timeout:90000});
  await page.evaluate(()=>{misfits.W.hold=true;misfits.g.fast=20;});
  await page.locator('#enter').click({timeout:30000});
  await page.waitForFunction(()=>!document.querySelector('#talk').hidden && document.querySelector('#who').textContent.includes('DOOBEFLUNKIN'),{},{timeout:120000});
  assert.match(await page.locator('#line').innerText(),/Good morning, class/);
  await page.evaluate(async()=>{misfits.g.fast=1;const jobs=[];misfits.scene.traverse(o=>{if(o.userData?.humanReady)jobs.push(o.userData.humanReady);});await Promise.race([Promise.allSettled(jobs),new Promise(r=>setTimeout(r,5000))]);});
  const diagnostic=await page.evaluate(()=>{
   const m=misfits,W=m.W,c=W.camera;
   c.position.set(m.eye.x,m.eye.y,m.eye.z);c.rotation.set(m.eye.pitch,m.eye.yaw,0);c.updateMatrixWorld();
   W.renderer.render(m.scene,c);
   const gl=W.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
   const a=document.querySelector('#talk').getBoundingClientRect(), radio=document.querySelector('.sx8'), b=radio?.getBoundingClientRect(), overlap=b?Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)):0;
   const ui={caption:{x:a.x,y:a.y,w:a.width,h:a.height},radio:b?{x:b.x,y:b.y,w:b.width,h:b.height}:null,overlapPixels:overlap};
   const parts=[];m.scene.traverse(o=>{if(o.name.startsWith('doobe-classroom-')) parts.push({name:o.name,count:o.count});});
   return {ui,eye:{x:m.eye.x,y:m.eye.y,z:m.eye.z,yaw:m.eye.yaw,pitch:m.eye.pitch},parts,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),drawing:[W.renderer.domElement.width,W.renderer.domElement.height],calls:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,sound:document.querySelector('#sound').getAttribute('aria-pressed')};
  });
  assert.equal(diagnostic.parts.length,version==='after'?6:0);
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
  const seen=[];
  for(let i=0;i<12;i++){
   await page.waitForFunction(()=>!document.querySelector('#talk').hidden||!document.querySelector('#tasks').hidden,{},{timeout:90000});
   if(await page.locator('#tasks').evaluate(e=>!e.hidden))break; // landscape intentionally CSS-hides the list; goal is still the HUD
   const line=await page.locator('#line').innerText();seen.push(line);
   await page.locator('#picks button').first().click();
   await page.waitForFunction(prev=>document.querySelector('#talk').hidden||document.querySelector('#line').textContent!==prev,line,{timeout:90000});
  }
  await page.waitForFunction(()=>!document.querySelector('#tasks').hidden&&!!misfits.target,{},{timeout:90000});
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
  rows.push({profile:p,version,diagnostic,fixed,seen,task,movement:Math.hypot(interaction.x-before.x,interaction.z-before.z),interaction});
  await writeFile(resolve(out,'results.json'),JSON.stringify({host:{platform:process.platform,cpu:os.cpus()[0]?.model,os:os.release(),browser:browser.version()},rows},null,2));
  await page.close();
 }
 for(const p of profiles){const pair=rows.filter(r=>r.profile.name===p.name);assert.equal(pair.length,2);const [a,b]=pair;assert.deepEqual(a.seen,b.seen);assert.equal(a.task,b.task);assert.equal(a.interaction.storage,b.interaction.storage);assert.equal(a.interaction.sound,b.interaction.sound);assert.ok(b.fixed.calls<=a.fixed.calls+1,'classroom should not materially increase draw calls');assert.ok(b.fixed.triangles-a.fixed.triangles<4000,'bounded geometry cost');}
}finally{await browser.close();}
