// Local paired production build and live-matched baseline. No external APIs.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;assert.ok(baseline);
const out=resolve(process.env.EVIDENCE_DIR||'ug-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2]},opts={timeout:60000};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile];
 for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)|Skinned humans unavailable/i.test(m.text()))warnings.push(m.text().slice(0,700));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp|gz)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.routeWebSocket('**/*',ws=>ws.close());
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();
 const f=u.pathname.split('/').at(-1);
 if(f==='underground.js'){
 let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');const raf='renderer.render(scene, camera); requestAnimationFrame(loop);';assert.ok(s.includes(raf));s=s.replace(raf,'renderer.render(scene, camera); if(!window.__freezeUG)requestAnimationFrame(loop);');
 s+='\nwindow.__ugVisual={THREE,renderer,scene,doorMeshes,get figs(){return figMap;},input:()=>typeof touchKeys==="undefined"?null:touchKeys.size,cacheSize:()=>typeof cache==="undefined"?null:cache.size,rebuild,view:(x,y)=>{yaw=x;pitch=y;}};';
 return route.fulfill({contentType:'text/javascript',body:s});}
 if(version==='before'&&['underground.html','underground.css'].includes(f))return route.fulfill({contentType:f.endsWith('.html')?'text/html':'text/css',body:await readFile(resolve(baseline,f),'utf8')});return route.continue();});
 const t0=Date.now();await page.goto(origin+'/casino-floor/underground.html?city=ldn'+(process.env.QUALITY?'&quality='+process.env.QUALITY:''),{waitUntil:'domcontentloaded',...opts});await page.waitForFunction(()=>window.UG&&window.__ugVisual,null,opts);
 const readyMs=Date.now()-t0;
 // Let any existing character/material promises settle, before timing.
 const rigs=await page.evaluate(()=>__ugVisual.figs.filter(x=>x.userData.head&&x.userData.arms?.length===2).length);
 let decorativeMotion=null;if(version==='after'){
  const angles=()=>page.evaluate(()=>__ugVisual.figs.slice(0,3).flatMap(g=>[g.userData.head.rotation.x,g.userData.head.rotation.y,...g.userData.arms.map(a=>a.rotation.x)]));
  const before=await angles();await page.waitForTimeout(400);const after=await angles();
  decorativeMotion=Math.max(...before.map((a,i)=>Math.abs(a-after[i])));
  if(process.env.MOTION==='normal')assert.ok(decorativeMotion>.001);else assert.equal(decorativeMotion,0);
 }
 const layout=await page.evaluate(()=>{const r=__ugVisual.renderer,gl=r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return {gpu:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[r.domElement.width,r.domElement.height],figures:__ugVisual.figs.length,city:document.querySelector('#city').textContent,doorUrls:__ugVisual.doorMeshes.map(o=>o.userData.door.url)};});
 assert.ok(layout.city.includes('London'));assert.equal(layout.doorUrls.length,9);
 await page.screenshot({path:out+'/'+version+'-'+profile+'-spawn.jpg',type:'jpeg',quality:85,...opts});
 // Preserve every original panel and route. Local actual UI inspection.
 const names=['Doors','Council','Roster','Nightlife','Depth','Manor'],baselineObscured=[];let rosterCells=0;
 for(const name of names){await page.locator('.tab',{hasText:name}).click();assert.equal(await page.locator('#panel h3').textContent(),name.toUpperCase());if(name==='Doors'){const urls=await page.locator('#panel a.go').evaluateAll(a=>a.map(x=>x.getAttribute('href')));assert.deepEqual(urls,layout.doorUrls);}if(name==='Roster'&&await page.locator('.cells').count()){const grids=await page.locator('.cells').evaluateAll(gs=>gs.map(g=>g.children.length));assert.deepEqual(grids,[24,40]);rosterCells=grids.reduce((a,b)=>a+b,0);const cell=page.locator('.cell.held').first();if(await cell.count()){await cell.click();assert.match(await page.locator('#cellinfo').textContent(),/cell \d+:/i);}}const tab=page.locator('.tab',{hasText:name});const obscured=await tab.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==el;});if(version==='before'&&obscured){baselineObscured.push(name);await page.evaluate(()=>document.querySelector('#panel').hidden=true);}else await tab.click();}
 const p0=await page.evaluate(()=>UG.camera.position.toArray());let moved=0;
 if(!mobile){await page.keyboard.press('KeyW');moved=await page.evaluate(p=>UG.camera.position.distanceTo(new __ugVisual.THREE.Vector3(...p)),p0);assert.ok(moved>.3);}
 else if(version==='after'){
  const b=await page.locator('[data-move="w"]').boundingBox();assert.ok(b);
  const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});await page.waitForFunction(p=>UG.camera.position.distanceTo(new __ugVisual.THREE.Vector3(...p))>.3,p0,opts);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await cdp.detach();assert.equal(await page.evaluate(()=>__ugVisual.input()),0);moved=await page.evaluate(p=>UG.camera.position.distanceTo(new __ugVisual.THREE.Vector3(...p)),p0);
 }
 // Actual drag; verify camera changes for candidate and desktop.
 const pt=await page.evaluate(()=>{const c=__ugVisual.renderer.domElement;for(const y of [.43,.52,.62])for(const x of [.3,.43,.55]){const px=innerWidth*x,py=innerHeight*y;if(document.elementFromPoint(px,py)===c&&document.elementFromPoint(px+55,py)===c)return {x:px,y:py};}return null;});
 let look=null;if(pt&&(version==='after'||!mobile)){
  const yaw=await page.evaluate(()=>UG.camera.rotation.y);
  if(mobile){const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pt,id:2}]});await page.waitForTimeout(70);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pt.x+55,y:pt.y,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  else{await page.mouse.move(pt.x,pt.y);await page.mouse.down();await page.mouse.move(pt.x+55,pt.y,{steps:3});await page.mouse.up();}
  await page.waitForFunction(y=>Math.abs(UG.camera.rotation.y-y)>.04,yaw,opts);look=await page.evaluate(y=>UG.camera.rotation.y-y,yaw);
 }if(version==='after')assert.ok(pt);
 // Test NPC click through actual canvas: position camera 2.5m away and aim at actor body.
 const npc=await page.evaluate(()=>{const {THREE,figs,view}=__ugVisual,g=figs[0],p=g.position;UG.camera.position.set(p.x,1.45,p.z+2.5);view(0,-.05);return g.userData.agent.name;});
 await page.waitForTimeout(250);const hit=await page.evaluate(()=>{const {THREE,figs}=__ugVisual,p=figs[0].position.clone();p.y+=1.10;p.project(UG.camera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};});
 if(mobile)await page.touchscreen.tap(hit.x,hit.y);else await page.mouse.click(hit.x,hit.y);
 await page.waitForFunction(()=>!document.querySelector('#talk').hidden,null,opts);
 assert.ok((await page.locator('#talk-name').textContent()).includes(npc));await page.locator('#talk-in').fill('work');await page.locator('#talk-go').click();assert.ok((await page.locator('#talk-text').textContent()).length>0);
 await page.screenshot({path:out+'/'+version+'-'+profile+'-talk.jpg',type:'jpeg',quality:85,...opts});
 await page.locator('#talk-x').click();
 // Freeze actual game renderer and compare identical viewpoints.
 await page.evaluate(()=>{window.__freezeUG=true;return new Promise(r=>requestAnimationFrame(r));});
 const cacheCheck=await page.evaluate(()=>{UG.world.min=1200;UG.world.day=1;UG.world.place();__ugVisual.rebuild();const f=__ugVisual.figs.map(g=>g.uuid),size=__ugVisual.cacheSize();__ugVisual.rebuild();return {figures:f.length,reused:f.every((v,i)=>v===__ugVisual.figs[i].uuid),size,stableSize:size===__ugVisual.cacheSize()};});if(version==='after'){assert.ok(cacheCheck.reused&&cacheCheck.stableSize);}
 const studies={};
 for(const [name,pos,lookAt] of [['bar',[0,1.6,7],[0,1.7,-7]],['counter',[3,1.65,-1],[0,1.8,-6]],['doors',[-4,1.6,3],[-11.5,1.6,-3]],['patron',[0,1.6,0],[0,1.5,-4]]]){
  const row=await page.evaluate(({pos,lookAt})=>{const {THREE,renderer:r,scene,figs}=__ugVisual;
   UG.camera.position.set(...pos);if(lookAt[0]===0&&lookAt[2]===-4&&pos[2]===0){const g=figs[0];UG.camera.position.set(g.position.x,1.5,g.position.z+2.4);UG.camera.lookAt(g.position.x,1.4,g.position.z);}else UG.camera.lookAt(...lookAt);
   for(const g of figs){if(g.userData.tag){g.userData.tag.rotation.y=Math.atan2(UG.camera.position.x-g.position.x,UG.camera.position.z-g.position.z)-g.rotation.y;} }
   for(const el of document.body.children)if(el!==r.domElement&&!el.contains(r.domElement))el.style.visibility='hidden';
   const gl=r.getContext(),pix=new Uint8Array(r.domElement.width*r.domElement.height*4),samples=[];
   for(let i=0;i<9;i++){const t0=performance.now();r.render(scene,UG.camera);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);if(i>=2)samples.push(performance.now()-t0);}
   let n=0,lum=0,lit=0;for(let i=0;i<pix.length;i+=16){const v=.2126*pix[i]+.7152*pix[i+1]+.0722*pix[i+2];n++;lum+=v;if(v>22)lit++;}
   return{samples,median:[...samples].sort((a,b)=>a-b)[3],render:{...r.info.render},memory:{...r.info.memory},luma:lum/n,litFrac:lit/n,camera:UG.camera.position.toArray()};
  },{pos,lookAt});studies[name]=row;
  await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:85,...opts});
 }
 // All 9 independent physical door targets must still be raycastable.
 const doors=await page.evaluate(()=>{const {THREE,doorMeshes}=__ugVisual,ray=new THREE.Raycaster();return doorMeshes.map(d=>{const p=d.position.clone(),from=p.clone();if(Math.abs(p.x)>5)from.x*=.70;else from.z-=3;ray.set(from,p.clone().sub(from).normalize());const h=ray.intersectObjects(doorMeshes,false)[0];return {desired:d.userData.door.url,observed:h?.object?.userData?.door?.url};});});
 for(const d of doors)assert.equal(d.observed,d.desired);
 // Navigate through a real picked door; stop at a harmless local destination fixture.
 await page.route(origin+'/courtroom',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Courtroom route fixture</title>'}));
 await page.evaluate(()=>{const d=__ugVisual.doorMeshes[0];UG.camera.position.set(d.position.x+4,1.5,d.position.z);UG.camera.lookAt(d.position);__ugVisual.renderer.render(__ugVisual.scene,UG.camera);});
 if(mobile)await page.touchscreen.tap(width/2,height/2);else await page.mouse.click(width/2,height/2);
 await page.waitForURL(origin+'/courtroom',opts);

 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,version,readyMs,quality:process.env.QUALITY||'default',motion:process.env.MOTION||'reduced',decorativeMotion,rigs,cacheCheck,rosterCells,baselineObscured,physicalDoorNavigation:true,layout,moved,look,npc,doors,studies,errors,warnings,missing}));
 }finally{await ctx.close();}
 }
}}finally{await browser.close();await new Promise(r=>server.close(r));}
