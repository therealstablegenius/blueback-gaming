// Isolated, synthetic software-WebGL test, no production API or settlements.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=createRequire(new URL('../engine/axiom/package.json',import.meta.url))('playwright');
const base=process.env.DIESEL_BASELINE_FILE;assert.ok(base);
const out=resolve(process.env.EVIDENCE_DIR||'engine/axiom/visual-output/diesel-weather');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,640,false],mobile:[390,844,true]};
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const distance=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
const results=[];
try{for(const [profile,[width,height,mobile]] of Object.entries(profiles)){
 for(const weather of ['dry','snow'])for(const version of ['before','after']){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[],missing=[],shaderErrors=[];page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shaderErrors.push(m.text().slice(0,600));});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|png|jpg|webp|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
 await page.addInitScript(()=>{localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false,vol:0}));localStorage.setItem('bb-narrator-off','1');window.__fixtureSeed=7529;Math.random=()=>((window.__fixtureSeed=Math.imul(window.__fixtureSeed,1664525)+1013904223|0)>>>0)/4294967296;});
 await page.routeWebSocket('**/*',w=>w.close());
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||r.request().resourceType()==='media')return r.abort();
  if(u.pathname.endsWith('/diesel.js')){
   let s=await readFile(version==='before'?base:'dist-casino/casino-floor/diesel.js','utf8');
   assert.ok(s.includes('requestAnimationFrame(loop); const raw'));
   s=s.replace('requestAnimationFrame(loop); const raw','if(!window.__dieselFreeze)requestAnimationFrame(loop); const raw');
   s+='\nwindow.__diesel={THREE,renderer,scene,camera,st,trucks,rigs,loop,boardDecal,groundM,asphalt,boardTex,kcSky,diceFrame,driveInput,get table(){return table}};';
   return r.fulfill({contentType:'text/javascript',body:s});
  }return r.continue();
 });
 const start=Date.now();await page.goto(origin+'/casino-floor/diesel.html?sky=day&wx=clear&ground='+weather+'&quality=low',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__diesel?.boardTex.image?.width>0);
 await page.waitForLoadState('networkidle');await page.evaluate(()=>window.__dieselFreeze=true);
 const tick=()=>page.evaluate(()=>__diesel.loop(performance.now()));
 await page.locator('#sd-start').click();await page.waitForFunction(()=>__diesel.st.phase==='table');
 await page.evaluate(()=>{const z=__diesel;z.kcSky.update(.05,z.camera);z.loop(performance.now());});
 const bootMs=Date.now()-start;
 const probe=await page.evaluate(()=>{
  const z=__diesel,r=z.renderer,g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info'),w=r.domElement.width,h=r.domElement.height;
  const full=new Uint8Array(w*h*4),samples=[];let board=[];
  for(let i=0;i<6;i++){const t=performance.now();r.render(z.scene,z.camera);g.finish();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,full);if(i)samples.push(performance.now()-t);}
  // Sample interior points of actual board in the real overhead camera; clip offscreen points.
  for(let y=-1000;y<=1000;y+=100)for(let x=-1000;x<=1000;x+=100){
   const q=new z.THREE.Vector3(x,.61,y).project(z.camera),ix=Math.floor((q.x+1)*w/2),iy=Math.floor((q.y+1)*h/2);
   if(ix>=0&&ix<w&&iy>=0&&iy<h){const k=(iy*w+ix)*4;board.push(...full.slice(k,k+3));}
  }
  const patched=m=>m.customProgramCacheKey().includes('|kc-ground-');
  // A separate synchronous render is required before exporting the default WebGL buffer.
  r.render(z.scene,z.camera);
  return {gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',width:w,height:h,samples,board,boardSnow:patched(z.boardDecal.material),landSnow:patched(z.groundM),roadSnow:patched(z.asphalt),cover:z.kcSky.lying?.cover.value||0,kind:z.kcSky.state.ground.kind,calls:r.info.render.calls,triangles:r.info.render.triangles,png:r.domElement.toDataURL('image/png')};
 });
 assert.equal(probe.kind,weather);assert.equal(probe.boardSnow,weather==='snow'&&version==='before');assert.equal(probe.landSnow,weather==='snow');assert.equal(probe.roadSnow,weather==='snow');assert.ok(probe.board.length>=60);
 const prefix=out+'/'+profile+'-'+weather+'-'+version;
 await writeFile(prefix+'-canvas.png',Buffer.from(probe.png.split(',')[1],'base64'));delete probe.png;
 await tick();await page.screenshot({path:prefix+'-hud.png'});
 let interaction=null;
 if(weather==='snow'){
  await page.evaluate(()=>window.__fixtureSeed=4130);
  await page.locator('#sd-roll').click();await page.evaluate(()=>{for(let i=0;i<32;i++)__diesel.diceFrame(.05);});
  await page.locator('#sd-broker').waitFor({state:'visible'});const rolled=await page.locator('#sd-dice').innerText();const opt=page.locator('#sd-options .pay').first();assert.ok(await opt.count());const selected=await opt.innerText();await opt.click();
  await page.waitForFunction(()=>__diesel.st.phase==='drive');await tick();
  if(mobile)await page.locator('[data-k=KeyV]').tap();else await page.keyboard.press('v');
  await tick();assert.equal(await page.evaluate(()=>__diesel.st.cam),'cab');
  const read=()=>page.evaluate(()=>{const z=__diesel,t=z.trucks[0];return {x:t.x,z:t.z,v:t.v,throttle:z.driveInput().throttle,cam:z.st.cam,target:z.st.drive.target};});
  const first=await read();
  if(mobile){const c=await ctx.newCDPSession(page),b=await page.locator('[data-t=gas]').boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});assert.equal((await read()).throttle,1);await page.evaluate(()=>StartYoDiesel.simulate(3));await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await c.detach();}
  else{await page.keyboard.down('w');assert.equal((await read()).throttle,1);await page.evaluate(()=>StartYoDiesel.simulate(3));await page.keyboard.up('w');}
  const final=await read();assert.equal(final.throttle,0);assert.ok(Math.hypot(final.x-first.x,final.z-first.z)>.1);
  await tick();await page.screenshot({path:prefix+'-cab.png'});
  interaction={rolled,selected,first,final};
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(shaderErrors,[]);
 results.push({profile,version,weather,bootMs,medianMs:median(probe.samples),...probe,interaction});
 await writeFile(out+'/report.json',JSON.stringify(results,null,2));
 }finally{await ctx.close();}
 }
 const by=(w,v)=>results.find(r=>r.profile===profile&&r.weather===w&&r.version===v);
 const dry=by('dry','before'),dryAfter=by('dry','after'),snow=by('snow','before'),snowAfter=by('snow','after');
 for(const q of [dryAfter,snow,snowAfter])assert.equal(q.board.length,dry.board.length);
 const beforeDelta=distance(dry.board,snow.board),afterDelta=distance(dryAfter.board,snowAfter.board);
 assert.ok(beforeDelta>2,'baseline snow must visibly alter printed board');
 assert.ok(afterDelta<beforeDelta*.5,'snow opt-out should preserve printed board color');
 assert.ok(distance(dry.board,dryAfter.board)<2,'fresh dry board should remain visually unchanged');
 assert.deepEqual(snowAfter.interaction,snow.interaction);
 console.log(JSON.stringify({profile,beforeDelta,afterDelta,medians:[dry.medianMs,dryAfter.medianMs,snow.medianMs,snowAfter.medianMs],buffer:[snow.width,snow.height],gpu:snow.gpu}));
}}finally{await browser.close();server.close();}
