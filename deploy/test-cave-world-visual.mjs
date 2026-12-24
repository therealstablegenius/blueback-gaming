// Paired, deterministic actual Cave World page; local built assets, no remote APIs.
// BASELINE_ASSET_DIR=... EVIDENCE_DIR=... node deploy/test-cave-world-visual.mjs
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir,readFile } from 'node:fs/promises';
import { localServer,openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;assert.ok(baseline);
const out=resolve(process.env.EVIDENCE_DIR||'cave-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2]};
const opts={timeout:60000};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile];
 for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],warnings=[],missing=[];page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,700));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp|gz)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.routeWebSocket('**/*',ws=>ws.close());
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/'))return route.abort();
 const f=u.pathname.split('/').at(-1);
 if(f==='cave-world-page.js'){
 let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');
 const raf='requestAnimationFrame(frame);';assert.ok(s.includes(raf));s=s.replace(raf,'if(!window.__freezeCave)requestAnimationFrame(frame);');
 s+='\nwindow.__caveVisual={THREE,renderer,scene,lamp,frame,keys};';
 return route.fulfill({contentType:'text/javascript',body:s});
 }
 if(version==='before'&&['cave-world.js','cave-world.html','cave-world.css'].includes(f))return route.fulfill({contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body:await readFile(resolve(baseline,f),'utf8')});
 return route.continue();});
 const t0=Date.now();await page.goto(origin+'/casino-floor/cave-world.html',{waitUntil:'domcontentloaded',...opts});await page.waitForFunction(()=>window.CAVE&&window.__caveVisual,null,opts);
 const readyMs=Date.now()-t0,layout=await page.evaluate(()=>{const r=__caveVisual.renderer,gl=r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return {gpu:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[r.domElement.width,r.domElement.height],hud:document.querySelector('#hud').getBoundingClientRect().toJSON(),tele:document.querySelector('#tele').getBoundingClientRect().toJSON(),defaultYaw:CAVE.camera.rotation.y};});
 await page.screenshot({path:out+'/'+version+'-'+profile+'-spawn.jpg',type:'jpeg',quality:84,...opts});
 const before=await page.evaluate(()=>({overlay:document.elementFromPoint(innerWidth/2,innerHeight/2)?.id, clickVisible:getComputedStyle(document.querySelector('#click')).display!=='none'}));
 await page.locator('#click').click({force:true});await page.waitForTimeout(300);
 const afterClick=await page.evaluate(()=>getComputedStyle(document.querySelector('#click')).display==='none');
 if(version==='after')assert.ok(afterClick,'enter button dismisses overlay');
 // Test teleport UI, keyboard or touch hold. Actual actions, then fixed-camera comparison.
 const stops=page.locator('#tele button');assert.equal(await stops.count(),6);
 async function stop(i){if(version==='after'&&!await page.locator('#tele').evaluate(el=>el.open))await page.locator('#tele summary').click();await stops.nth(i).click();}
 await stop(0);await page.waitForTimeout(200);
 const p0=await page.evaluate(()=>CAVE.camera.position.toArray());
 if(mobile&&version==='after'){
 const btn=page.locator('[data-key="KeyW"]');const b=await btn.boundingBox();assert.ok(b);
 const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
 await page.waitForFunction(p=>CAVE.camera.position.distanceTo(new __caveVisual.THREE.Vector3(...p))>.18,p0,opts);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>!!__caveVisual.keys.KeyW),false);await cdp.detach();
 }else if(!mobile){await page.keyboard.down('KeyW');await page.waitForFunction(p=>CAVE.camera.position.distanceTo(new __caveVisual.THREE.Vector3(...p))>.18,p0,opts);await page.keyboard.up('KeyW');}
 const moved=await page.evaluate(p=>CAVE.camera.position.distanceTo(new __caveVisual.THREE.Vector3(...p)),p0);
 if(version==='after'||!mobile)assert.ok(moved>.18);
 let lookDelta=null,quietWater=null;
 if(version==='after'){
   const point=await page.evaluate(()=>{const canvas=__caveVisual.renderer.domElement;for(const y of [.45,.53,.62])for(const x of [.45,.55,.32,.67]){const px=innerWidth*x,py=innerHeight*y;if(document.elementFromPoint(px,py)===canvas&&document.elementFromPoint(px+55,py)===canvas)return {x:px,y:py};}return null;});assert.ok(point,'unobstructed look area');
   const yaw0=await page.evaluate(()=>CAVE.camera.rotation.y);
   if(mobile){const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:2}]});await page.waitForTimeout(90);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+55,y:point.y,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
   else{await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+55,point.y,{steps:4});await page.mouse.up();}
   await page.waitForFunction(y=>Math.abs(CAVE.camera.rotation.y-y)>.03,yaw0,opts);lookDelta=await page.evaluate(y=>CAVE.camera.rotation.y-y,yaw0);
   quietWater=await page.evaluate(()=>{let timer;CAVE.cave.group.traverse(o=>{if(o.material?.uniforms?.time)timer=o.material.uniforms.time;});return timer?.value;});assert.equal(quietWater,0);
 }
 if(version==='after'&&mobile){await page.locator('#walk-toggle').tap();assert.equal(await page.locator('#mode').textContent(),'WALKING');await page.locator('#walk-toggle').tap();}
 else {await page.keyboard.press('KeyG');assert.equal(await page.locator('#mode').textContent(),'WALKING');await page.keyboard.press('KeyG');}
 const expected=['ENTRY PASSAGE','CATHEDRAL OF THE FIRST RIVER','THE LOW GALLERY','CATHEDRAL OF THE DEEP LAKE','THE SUMP GALLERY','THE GREAT CATHEDRAL'];
 for(let i=0;i<6;i++){await stop(i);await page.waitForFunction(n=>document.querySelector('#place').textContent===n,expected[i],opts);const p=await page.evaluate(()=>CAVE.camera.position.toArray());assert.ok(p.every(Number.isFinite));}
 await page.screenshot({path:out+'/'+version+'-'+profile+'-hud.jpg',type:'jpeg',quality:83,...opts});
 await page.evaluate(()=>{window.__freezeCave=true;return new Promise(r=>requestAnimationFrame(r));});
 const studies={};
 for(const [name,t,dy,pitch] of [['entry',.02,0,.05],['cathedral',.20,3,.17],['lake',.55,4,.18],['gallery',.38,0,.04]]){
  const row=await page.evaluate(({t,dy,pitch})=>{
   const {THREE,renderer:r,scene,lamp}=__caveVisual,{cave,camera}=CAVE;
   const s=cave.samples[Math.floor(t*cave.rings)];camera.position.copy(cave.teleport(t));camera.position.y+=dy;
   camera.rotation.order='YXZ';camera.rotation.set(pitch,Math.atan2(-s.T.x,-s.T.z),0);lamp.position.copy(camera.position);
   if(cave.prepareView)cave.prepareView(camera.position);scene.updateMatrixWorld(true);
   for(const el of document.body.children)if(el!==r.domElement&&!el.contains(r.domElement))el.style.visibility='hidden';
   const gl=r.getContext(),pix=new Uint8Array(r.domElement.width*r.domElement.height*4),samples=[];
   for(let i=0;i<9;i++){const t0=performance.now();r.render(scene,camera);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);if(i>=2)samples.push(performance.now()-t0);}
   const median=[...samples].sort((a,b)=>a-b)[3];
   let n=0,lit=0,lum=0,clipped=0;for(let i=0;i<pix.length;i+=16){const v=.2126*pix[i]+.7152*pix[i+1]+.0722*pix[i+2];n++;lum+=v;if(v>22)lit++;if(v>245)clipped++;}
   return {samples,median,render:{...r.info.render},memory:{...r.info.memory},pixels:{avgLuma:lum/n,litFrac:lit/n,clippedFrac:clipped/n},camera:camera.position.toArray(),rotation:camera.rotation.toArray()};
  },{t,dy,pitch});studies[name]=row;
  await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:85,...opts});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,version,readyMs,layout,before,afterClick,moved,lookDelta,quietWater,studies,errors,warnings,missing}));
 }finally{await ctx.close();}
 }
}}finally{await browser.close();await new Promise(r=>server.close(r));}
