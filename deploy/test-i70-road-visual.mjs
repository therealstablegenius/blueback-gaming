/** Local production-build regression; never interacts with live accounts. */
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=resolve(process.env.BASELINE_ASSET_DIR||'../i70-road-before');
const evidence=resolve(process.env.EVIDENCE_DIR||'docs/graphics-evidence/2026-12-21-i70-road-kit');
await mkdir(evidence,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const profiles=[
 ['desktop-day-before',960,540,false,false,'before'],
 ['desktop-day-after',960,540,false,false,'after'],
 ['desktop-night-before',960,540,false,true,'before'],
 ['desktop-night-after',960,540,false,true,'after'],
 ['mobile-fallback',390,844,true,false,'after'],
 ['desktop-failed-asset',640,360,false,false,'failure'],
 ['desktop-default',640,360,false,false,'default'],
 ['desktop-low',640,360,false,false,'low'],
];
async function run([name,w,h,mobile,night,version]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 const p=await ctx.newPage();const errors=[], shaders=[], requests=[], missing=[], warnings=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text())&&m.type()==='error')shaders.push(m.text().slice(0,400));if(m.text().includes('I-70 road kit unavailable'))warnings.push(m.text())});
 p.on('request',r=>{if(r.url().includes('/i70-road-v1-'))requests.push(r.url().split('/').pop())});
 p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
 try{
 await ctx.addInitScript(({night})=>{let seed=1970;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296); window.__bbTime=night?'2026-12-21T06:00:00Z':'2026-12-21T18:00:00Z'},{night});
 await p.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();
   if(version==='failure'&&u.pathname.endsWith('/i70-road-v1-normal.webp'))return r.abort();
   if(u.pathname.endsWith('/i70.js')){
      let js=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor','i70.js'),'utf8');
      const anchor='window.I70 = {';
      assert.ok(js.includes(anchor));
      js=js.replace(anchor,'window.I70 = { renderer, scene, camera, asphalt, camPos, get player(){return player}, updateWorld, cameraFollow, ');
      return r.fulfill({body:js,contentType:'text/javascript'});
   }
   return r.continue();
 });
 const start=Date.now();
 await p.goto(origin+'/casino-floor/i70.html?night='+(night?'1':'0')+'&photo=off'+(version==='default'?'':'&road-kit=1')+(version==='low'?'&quality=low':''),{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.I70,null,{timeout:45000});
 const readyMs=Date.now()-start;
 if(version==='after'&&!mobile)await p.waitForFunction(()=>I70.asphalt.normalMap?.image?.width===512,null,{timeout:30000});
 if(version==='failure'&&!warnings.length)await p.waitForEvent('console',{predicate:m=>m.text().includes('I-70 road kit unavailable'),timeout:30000}).catch(e=>{if(!warnings.length)throw e});
 const readyAssetMs=Date.now()-start;
 const tap=async loc=>mobile?loc.tap({timeout:30000}):loc.click({timeout:30000});
 await tap(p.locator('[data-mode=open]'));
 await tap(p.locator('#i70-go'));
 await p.waitForFunction(()=>I70.st.phase==='drive',null,{timeout:30000});
 const init=await p.evaluate(()=>({s:I70.st.s,r:I70.st.r,mode:I70.st.mode,veh:I70.st.veh,dir:I70.st.dir}));
 const ctrl=await p.evaluate(()=>{const e=document.querySelector('#t-gas'),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {rect:[r.x,r.y,r.width,r.height],hit:hit===e||e.contains(hit),ariaHidden:!!e.closest('[aria-hidden=true]')}});
 let inputError=null;
 try{
 if(mobile){
   const r=await p.locator('#t-gas').boundingBox();assert.ok(r,'gas bounds');
   const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
   try{await p.waitForFunction(s=>I70.st.s>s+.25,init.s,{timeout:15000})}
   finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
 }else{
   await p.keyboard.down('KeyW');
   try{await p.waitForFunction(s=>I70.st.s>s+.25,init.s,{timeout:20000})}finally{await p.keyboard.up('KeyW')}
 }
 }catch(e){inputError=String(e)}
 const moved=await p.evaluate(()=>({s:I70.st.s,v:I70.st.v,fuel:I70.st.fuel,damage:I70.st.dmg}));
 await p.keyboard.press('KeyP');await p.waitForFunction(()=>I70.st.phase==='paused');
 await p.keyboard.press('KeyP');await p.waitForFunction(()=>I70.st.phase==='drive');
 await p.keyboard.press('KeyP');await p.waitForFunction(()=>I70.st.phase==='paused');
 // Fixed diagnostic pose after real input proof. Same positions and camera
 // for both versions; do not infer game progression from this diagnostic.
 const scene=await p.evaluate(()=>{
   const {st,player,asphalt,scene,camera,renderer,camPos,pos,frame}=I70;
   st.s=110;st.r=13.05;st.v=0;
   pos(st.s,st.r,.02,player.position);const f=frame(st.s).t;player.rotation.y=Math.atan2(f.x,f.z);
   camPos.copy(player.position).addScaledVector(f,-8.5).setY(3.3);I70.updateWorld();I70.cameraFollow(1);renderer.render(scene,camera);
   const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const maps=[asphalt.map,asphalt.normalMap,asphalt.roughnessMap].map(t=>t?[t.image.width,t.image.height,t.colorSpace]:null);
   const roads=scene.children.filter(o=>o.material===asphalt).map(o=>[...o.geometry.attributes.position.array,...o.geometry.attributes.uv.array,...o.geometry.index.array]);
   const samples=[];let pixel=new Uint8Array(4);
   for(let i=0;i<9;i++){let t=performance.now();renderer.render(scene,camera);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(i>1)samples.push(performance.now()-t)}
   return {maps,roads,samples,camera:camera.position.toArray(),canvas:[renderer.domElement.width,renderer.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',render:{...renderer.info.render},memory:{...renderer.info.memory},reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,document:[document.documentElement.scrollWidth,innerWidth]};
 });
 scene.roads=digest(scene.roads);scene.samples.sort((a,b)=>a-b);scene.median=scene.samples[3];
 await p.screenshot({path:resolve(evidence,name+'.jpg'),type:'jpeg',quality:88,timeout:60000});
 if(version==='failure')assert.ok(warnings.length>0,'fallback warning');
 if(version!=='after'||mobile){assert.equal(scene.maps[0][0],256);assert.equal(scene.maps[1],null);}
 else {assert.deepEqual(scene.maps.map(x=>x.slice(0,2)),[[1024,2048],[512,1024],[512,1024]]);assert.equal(scene.maps[0][2],'srgb');assert.equal(scene.maps[1][2],'');assert.equal(scene.maps[2][2],'');}
 if(mobile||version==='default'||version==='low')assert.deepEqual(requests,[]);
 if(mobile)assert.ok(ctrl.hit&&ctrl.rect[2]>=44&&ctrl.rect[3]>=44&&!ctrl.ariaHidden,'mobile gas reachability');
 assert.deepEqual(errors,[]);assert.deepEqual(shaders,[]);assert.deepEqual(missing,[]);
 return{name,readyMs,readyAssetMs,init,moved,ctrl,inputError,scene,requests,errors,shaders,missing,warnings,pauseResume:true};
 }finally{await ctx.close()}
}
const results=[];
try{
 for(const c of profiles){if(process.env.VISUAL_CASE&&!c[0].includes(process.env.VISUAL_CASE))continue;
   try{const data=await run(c);results.push(data);console.log(JSON.stringify(data));if(data.inputError)process.exitCode=1}
   catch(e){console.error(JSON.stringify({name:c[0],error:String(e),stack:e.stack}));process.exitCode=1}
 }
 for(const prefix of ['desktop-day','desktop-night']){
 const a=results.find(r=>r.name===prefix+'-before'),b=results.find(r=>r.name===prefix+'-after');
 if(a&&b){assert.equal(a.scene.roads,b.scene.roads);assert.deepEqual(a.init,b.init);assert.deepEqual(a.scene.camera,b.scene.camera);}
 }
}finally{await browser.close();server.close()}
