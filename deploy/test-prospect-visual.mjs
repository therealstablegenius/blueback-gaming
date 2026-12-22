// Paired local-only smoke and render-cost audit. No crew connection, actual
// money, external media playback, mission dispatch, betting or settlement.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;assert.ok(baseline);
const out=resolve(process.env.EVIDENCE_DIR||'prospect-visual-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2]};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile],rows={};
 for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[],warnings=[],missing=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,500));});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
   await ctx.addInitScript(()=>{let n=0x7f176;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);const D=Date;window.__testTime='2026-12-21T18:00:00Z';window.Date=class extends D{constructor(...args){super(...(args.length?args:[window.__testTime]));}};});
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/ws'))return route.abort();
    const f=u.pathname.split('/').at(-1);
    if(f==='prospect.js'){
     let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');
     const loop='function loop(now) {\n  requestAnimationFrame(loop);';assert.ok(s.includes(loop));
     s=s.replace(loop,'function loop(now) {\n  if(!window.__freezeProspect)requestAnimationFrame(loop);');
     s+='\nwindow.__prospectVisual={THREE,renderer,scene,camera,outside,camFeeds,rides,hall,step:loop,touch,buildRunner};';
     return route.fulfill({contentType:'text/javascript',body:s});
    }
    if(version==='before'&&['prospect.html','prospect.css','prospect-outside.js'].includes(f))return route.fulfill({contentType:f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'text/javascript',body:await readFile(resolve(baseline,f),'utf8')});
    return route.continue();
   });
   const t0=Date.now();
   await page.goto(origin+'/casino-floor/prospect.html?crew=off'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.Prospect&&window.__prospectVisual,null,{timeout:90000});
   const readyMs=Date.now()-t0,spawn=await page.evaluate(()=>({...Prospect.me}));
   const movement=await page.evaluate(()=>Prospect.me.z);
   if(mobile){
     const cdp=await ctx.newCDPSession(page),x=75,y=height*.55;
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-44}]});
     try{await page.waitForFunction(z=>Prospect.me.z<z-.2,movement,{timeout:60000});}
     finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await cdp.detach();}
   }else{
     await page.keyboard.down('KeyW');try{await page.waitForFunction(z=>Prospect.me.z<z-.2,movement,{timeout:60000});}finally{await page.keyboard.up('KeyW');}
   }
   const moved=await page.evaluate(z=>({distance:z-Prospect.me.z,touch:{...__prospectVisual.touch}}),movement);
   assert.ok(moved.distance>.2);
   if(version==='after'&&mobile)assert.equal(moved.touch.mz,0);
   if(mobile)await page.locator('#pr-t-board').tap();else await page.keyboard.press('KeyM');
   await page.waitForFunction(()=>Prospect.st.panel);
   const panel=await page.evaluate(()=>{
    const e=document.querySelector('#pr-panel'),r=e.getBoundingClientRect();
    return {bounds:[r.x,r.y,r.width,r.height],overflowX:Math.max(0,-r.x,r.right-innerWidth,e.scrollWidth-e.clientWidth),options:[...document.querySelector('#pr-car').options].map(o=>o.value),street:document.querySelectorAll('#pr-street li').length,world:document.querySelectorAll('#pr-world li').length};
   });
   assert.equal(panel.options.length,5);assert.ok(panel.street&&panel.world);
   await page.screenshot({path:out+'/'+version+'-'+profile+'-board.jpg',type:'jpeg',quality:86,timeout:90000});
   await page.locator('#pr-close')[mobile?'tap':'click']();
   assert.equal(await page.evaluate(()=>Prospect.st.panel),false);
   // Fixture-only pose near garage; actual use input must select the same car.
   await page.evaluate(()=>Object.assign(Prospect.me,{x:-24,z:-12,yaw:Math.PI/2,pitch:0}));
   if(mobile)await page.locator('#pr-t-use').tap();else await page.keyboard.press('KeyE');
   await page.waitForFunction(()=>Prospect.st.panel);
   const chosen=await page.locator('#pr-car').inputValue();assert.equal(chosen,panel.options[0]);
   await page.locator('#pr-close')[mobile?'tap':'click']();
   // Security view input and next/back UI. No external connection or actual mission.
   await page.evaluate(()=>Object.assign(Prospect.me,{x:9.4,z:16,yaw:Math.PI,pitch:0}));
   if(mobile)await page.locator('#pr-t-use').tap();else await page.keyboard.press('KeyE');
   await page.waitForFunction(()=>Prospect.st.cam===0);
   const cameraName=await page.locator('#pr-cam-name').textContent();
   await page.evaluate(()=>{const {renderer:r,outside:o}=__prospectVisual;const render=r.render.bind(r);r.render=(scene,cam)=>{if(scene===o.scene&&r.getRenderTarget()===null)window.__fullscreenAspect=cam.aspect;return render(scene,cam);};});
   await page.waitForFunction(()=>window.__fullscreenAspect!==undefined);
   const fullscreenAspect=await page.evaluate(()=>window.__fullscreenAspect);
   if(version==='after')assert.ok(Math.abs(fullscreenAspect-width/height)<.001);
   await page.locator('#pr-cam-next')[mobile?'tap':'click']();
   await page.waitForFunction(()=>Prospect.st.cam===1);
   const cameraNext=await page.locator('#pr-cam-name').textContent();assert.notEqual(cameraName,cameraNext);
   await page.screenshot({path:out+'/'+version+'-'+profile+'-camera.jpg',type:'jpeg',quality:86,timeout:90000});
   await page.locator('#pr-cam-close')[mobile?'tap':'click']();assert.equal(await page.evaluate(()=>Prospect.st.cam),null);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
   const monitorState=await page.evaluate(()=>({aspect:__prospectVisual.outside.cams.map(c=>c.cam.aspect),rec:__prospectVisual.camFeeds.map(c=>c.rec.visible)}));
   assert.ok(monitorState.aspect.every(a=>Math.abs(a-16/9)<.001));
   if(version==='after')assert.ok(monitorState.rec.every(Boolean));
   const controls=await page.evaluate(()=>({group:document.querySelector('.pr-touch').getAttribute('aria-label'),hidden:document.querySelector('.pr-touch').getAttribute('aria-hidden'),buttons:[...document.querySelectorAll('.pr-touch button')].filter(e=>e.getBoundingClientRect().width).map(e=>{const b=e.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {id:e.id,w:b.width,h:b.height,hit:h===e||e.contains(h)}})}));
   if(version==='after'){assert.equal(panel.overflowX,0);assert.equal(controls.group,'Warehouse controls');assert.equal(controls.hidden,null);if(mobile)assert.ok(controls.buttons.every(b=>b.w>=44&&b.h>=44&&b.hit));}
   // Freeze at a deterministic time and sample real built scene renders.
   const prep=await page.evaluate(()=>{window.__freezeProspect=true;return new Promise(r=>requestAnimationFrame(r));});
   const layout=await page.evaluate(()=>{
    const {THREE,renderer,rides}=__prospectVisual,gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[renderer.domElement.width,renderer.domElement.height],cars:rides.map(({car,g,x,z})=>({id:car.id,slot:[x,z],bounds:new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).toArray()})),feeds:__prospectVisual.camFeeds.map(f=>[f.rt.width,f.rt.height])};
   });
   await page.evaluate(()=>{for(const e of document.querySelectorAll('body > :not(#stage):not(script):not(link)'))e.style.visibility='hidden';});
   async function study(name,pos,target,outside=false){
    const row=await page.evaluate(({pos,target,outside})=>{
     const {renderer:r,scene,camera:c,outside:o}=__prospectVisual;
     const camera=outside?o.cams[pos].cam:c;
     if(!outside){c.position.set(...pos);c.lookAt(...target);c.updateProjectionMatrix();}
     const gl=r.getContext(),pixels=new Uint8Array(r.domElement.width*r.domElement.height*4),samples=[];
     for(let i=0;i<5;i++){const t=performance.now();r.render(outside?o.scene:scene,camera);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(i>=2)samples.push(performance.now()-t);}
     return {median:samples.slice().sort((a,b)=>a-b)[1],samples,render:{...r.info.render},memory:{...r.info.memory}};
    },{pos,target,outside});
    await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86,timeout:90000});return row;
   }
   const studies={garage:await study('garage',[-21.5,2,-7.5],[-27,.8,-12])};
   if(!mobile){studies.fastback=await study('fastback',[-22,1.75,2.6],[-27,.85,-2]);studies.suv=await study('suv',[-21,2.35,12],[-27,1.1,8]);studies.van=await study('van',[-20,2.8,-7],[-15,1.3,-12]);studies.lounge=await study('lounge',[2,1.7,-1.5],[2,1.7,-14]);}
   // Verify day/night changes exercise actual scene lights and retain facade
   // handles (all front textures have non-default repeated UVs).
   const outside=await page.evaluate(()=>{
    const {renderer:r,outside:o}=__prospectVisual;
    const maps=()=>{const out=[];o.scene.traverse(x=>{if(x.isMesh&&x.material.map&&x.material.map.image?.width===256&&x.material.map.repeat.x>=2)out.push(x.material.map.uuid);});return out;};
    const start=maps(),counts=[],ids=[];
    for(const time of ['2026-12-22T05:00:00Z','2026-12-21T18:00:00Z','2026-12-22T05:00:00Z']){window.__testTime=time;o.update(31);r.render(o.scene,o.cams[0].cam);r.getContext().finish();counts.push(r.info.memory.textures);ids.push(maps());}
    return {total:start.length,dayRetained:start.filter(x=>ids[1].includes(x)).length,nightRetained:ids[0].filter(x=>ids[2].includes(x)).length,counts,clock:o.clock()};
   });
   studies.outside=await study('outside',0,null,true);
   if(version==='after'){assert.equal(outside.dayRetained,outside.total);assert.equal(outside.nightRetained,outside.total);assert.ok(layout.canvas[0]<=Math.ceil(width*(mobile?1.25:1.75)));assert.ok(layout.canvas[1]<=Math.ceil(height*(mobile?1.25:1.75)));}
   // Exercise the actual loop with a local fixture remote, then remove it.
   // Never join a real crew or send traffic. Check the cache refreshes for
   // animated avatar shadows and clears them after departure.
   const crewShadowState=await page.evaluate(()=>{
     const {renderer:r,scene,step,buildRunner}=__prospectVisual,shadows=[];
     scene.traverse(o=>{if(o.isSpotLight&&o.castShadow)shadows.push(o.shadow);});
     const flags=[],render=r.render.bind(r);
     r.render=(s,c)=>{if(s===scene)flags.push(shadows.map(sh=>sh.needsUpdate));return render(s,c);};
     Object.assign(Prospect.me,{x:-21,z:-12,yaw:0,pitch:0});step(performance.now()+20);
     const avatar=buildRunner('marcus');avatar.position.set(-22,0,-12);scene.add(avatar);
     Prospect.crew.remotes.set('local-visual-check',{mesh:avatar,tx:-22,tz:-12,tyaw:0,s:0});
     step(performance.now()+20);scene.remove(avatar);Prospect.crew.remotes.delete('local-visual-check');
     step(performance.now()+20);step(performance.now()+20);r.render=render;
     return {flags,lights:shadows.length};
   });
   if(version==='after'){
     const f=crewShadowState.flags;
     assert.ok(crewShadowState.lights>0&&f.length===4);
     assert.ok(f[0].every(v=>!v)&&f[1].every(Boolean)&&f[2].every(Boolean)&&f[3].every(v=>!v));
   }
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
   rows[version]={profile,version,readyMs,spawn,moved,panel,chosen,cameraName,cameraNext,fullscreenAspect,monitorState,controls,layout,studies,outside,crewShadowState,errors,warnings,missing};
   console.log(JSON.stringify(rows[version]));
  }finally{await ctx.close();}
 }
 if(rows.before&&rows.after){assert.deepEqual(rows.before.spawn,rows.after.spawn);assert.deepEqual(rows.before.panel.options,rows.after.panel.options);assert.equal(rows.before.panel.street,rows.after.panel.street);assert.equal(rows.before.panel.world,rows.after.panel.world);assert.deepEqual(rows.before.layout.cars.map(c=>[c.id,c.slot]),rows.after.layout.cars.map(c=>[c.id,c.slot]));assert.deepEqual(rows.before.layout.feeds,rows.after.layout.feeds);}
}}finally{await browser.close();await new Promise(r=>server.close(r));}
