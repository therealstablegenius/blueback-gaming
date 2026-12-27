/** Offline controlled paired game render. Real controls; no external traffic or account activity. Both versions use London kit; only facade module differs. */
import { resolve } from 'node:path';
import { readFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'london-environment-evidence');
await mkdir(out,{recursive:true});
const root=resolve(process.env.BUILD_DIR||'dist-casino');
const server=localServer(new MachineCore(openStore()),{assetsDir:root});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
try {
for(const profile of (process.env.PROFILE?[process.env.PROFILE]:['desktop-low','mobile-low','desktop-full'])){
 const mobile=profile==='mobile-low',low=profile!=='desktop-full',width=mobile?390:960,height=mobile?844:540;
 const results={};
 for(const version of ['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],assetErrors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text());if(m.type()==='warning'&&m.text().includes('[London environment]'))assetErrors.push(m.text());});
  await ctx.addInitScript(()=>{let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T20:00:00Z'});
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||r.request().resourceType()==='media'||/\.(mp[34]|ogg|wav|m4a|webm)$/i.test(u.pathname))return r.abort();
   const file=u.pathname.split('/').pop();
   if(version==='before'&&file==='london-environment.js')return r.fulfill({path:resolve(baseline,file),contentType:'text/javascript'});
   if(u.pathname.startsWith('/casino-floor/london3d/')){
    const path=resolve(root,'.'+u.pathname);requests.push(u.pathname);return r.fulfill({body:await readFile(path),contentType:file.endsWith('.jpg')?'image/jpeg':'application/octet-stream'});
   }
   return r.continue();
  });
  const start=Date.now();
  await page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0'+'&london-assets=1'+(low?'&quality=low':'')+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.TruthAve&&!document.querySelector('#btn-start').disabled,null,{timeout:120000});
  const ready=Date.now()-start;
  await page.waitForFunction(()=>TruthAve.atlas.worldGroup.getObjectByName('london-original-environment')?.userData.status==='ready',null,{timeout:120000});
  const loadTime=Date.now()-start;
  const snapshot=()=>page.evaluate(()=>{const t=TruthAve,a=t.atlas;return{osm:a.osmStatus,colliders:a.colliders.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.maxY,c.tag]),road:a.roadSegments,task:t.state.taskIndex,health:t.state.health,phase:t.state.phase,afk:t.save.afk,position:t.core?[t.core.x,t.core.y,t.core.z]:null}});
  const initial=await snapshot();
  const click=async l=>mobile?l.tap({timeout:30000}):l.click({timeout:30000});
  await click(page.locator('#btn-start'));
  await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0,null,{timeout:60000});
  const spawn=await snapshot();
  if(mobile){
   const b=await page.locator('#stick').boundingBox(),cdp=await ctx.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.5,y:b.y+b.height*.8}]});
   try{await page.waitForFunction(([x,,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.35,spawn.position,{timeout:30000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  }else{
   await page.keyboard.down('KeyS');try{await page.waitForFunction(([x,,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.35,spawn.position,{timeout:30000});}finally{await page.keyboard.up('KeyS');}
  }
  const moved=await snapshot();
  if(mobile){await click(page.locator('#touch [data-t=more]'));await click(page.locator('#touch [data-t=pause]'));}else await page.keyboard.press('KeyP');
  await page.waitForFunction(()=>TruthAve.state.paused,null,{timeout:30000});
  const paused=await snapshot();await page.waitForTimeout(180);assert.deepEqual((await snapshot()).position,paused.position);
  await click(page.locator('#btn-resume'));await page.waitForFunction(()=>!TruthAve.state.paused,null,{timeout:30000});
  const resumed=await snapshot();assert.equal(resumed.task,spawn.task);assert.equal(resumed.health,spawn.health);assert.equal(resumed.afk,spawn.afk);
  await page.evaluate(()=>{const t=TruthAve,h=t.atlas._waypoints[0].worldPos;t.state.paused=true;
    for(const id of ['hud','combat-hud','center-ui','touch','voice-caption','event-toast','bb-chat-btn']){const e=document.getElementById(id);if(e)e.style.visibility='hidden';}
    const c=t.camera;c.position.set(h.x+6,2.2,h.z+17);c.lookAt(h.x,3,h.z-20);c.fov=66;c.updateProjectionMatrix();});
  await page.waitForTimeout(400);
  const frame=()=>page.evaluate(()=>{const t=TruthAve,r=t.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),group=t.atlas.worldGroup.getObjectByName('london-original-environment');
   r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);if(t.composer){t.composer.setPixelRatio(1);t.composer.setSize(innerWidth,innerHeight);}
   const px=new Uint8Array(r.domElement.width*r.domElement.height*4),old=r.info.autoReset;r.info.autoReset=false;
   const samples=[];let render;
   for(let i=0;i<6;i++){const a=performance.now();r.info.reset();if(t.composer)t.composer.render();else r.render(t.scene,t.camera);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=2)samples.push(performance.now()-a);render={...r.info.render};}
   r.info.autoReset=old;
   const sorted=samples.slice().sort((a,b)=>a-b);
   return {canvas:[r.domElement.width,r.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',composer:!!t.composer,samples,median:(sorted[1]+sorted[2])/2,max:sorted.at(-1),render,memory:{...r.info.memory},kit:group?{...group.userData,objects:group.children.map(o=>o.name)}:null};
  });
  const street=await frame();
  await page.screenshot({path:out+'/'+version+'-'+profile+'-street.jpg',type:'jpeg',quality:87,timeout:60000});
  // Same deterministic existing block in both variants, facing the façade with the player-side view.
  const site=await page.evaluate(()=>{const t=TruthAve,h=t.atlas._waypoints[0].worldPos;const list=t.atlas.colliders.filter(c=>c.tag==='KCMO_BLOCK'&&c.maxY>=7&&c.maxY<=20).map(c=>({x:(c.minX+c.maxX)/2,z:(c.minZ+c.maxZ)/2,w:c.maxX-c.minX,d:c.maxZ-c.minZ,height:c.maxY})).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z));const b=list.find(b=>b.height>=16&&b.height<=20&&!t.atlas.worldGroup.getObjectByName('london-original-environment').children.some(o=>o.name.startsWith('london-block-')&&Math.hypot(o.position.x-b.x,o.position.z-b.z)<1)),c=t.camera;
   if(!b)return null;const dx=h.x-b.x,dz=h.z-b.z;
   if(Math.abs(dz)>=Math.abs(dx))c.position.set(b.x,Math.min(b.height*.45,8),b.z+Math.sign(dz)*(b.d/2+14));else c.position.set(b.x+Math.sign(dx)*(b.w/2+14),Math.min(b.height*.45,8),b.z);
   c.lookAt(b.x,b.height*.5,b.z);c.fov=66;c.updateProjectionMatrix();return b;
  });
  assert.ok(site);await page.waitForTimeout(1000);
  
  const near=await frame();
  await page.screenshot({path:out+'/'+version+'-'+profile+'-facade.jpg',type:'jpeg',quality:87,timeout:60000});
  const row={version,profile,ready,loadTime,colliders:digest(initial.colliders),roads:digest(initial.road),colliderCount:initial.colliders.length,delta:Math.hypot(moved.position[0]-spawn.position[0],moved.position[2]-spawn.position[2]),spawn:spawn.position,site,street,near,requestCount:requests.length,errors,assetErrors};
  console.log(JSON.stringify(row));results[version]=row;
  assert.deepEqual(errors,[]);assert.deepEqual(assetErrors,[]);assert.equal(near.kit.buildings,3);assert.ok(near.kit.models>=8);assert.ok(requests.length>0);
  await ctx.close();
 }
 assert.equal(results.before.colliders,results.after.colliders);assert.equal(results.before.roads,results.after.roads);assert.deepEqual(results.before.spawn,results.after.spawn);assert.deepEqual(results.before.site,results.after.site);assert.deepEqual(results.before.near.kit,results.after.near.kit);
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
