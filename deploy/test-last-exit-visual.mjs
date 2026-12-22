// Last Exit rendering and real keyboard/touch smoke, local full build only.
// No real purchases, game settlements, external media or network requests.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;assert.ok(baseline);
const out=resolve(process.env.EVIDENCE_DIR||'last-exit-visual-evidence');await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles={desktop:[960,540,false,1],mobile:[390,844,true,1],compact:[320,568,true,2]};
try{for(const profile of process.env.PROFILE?[process.env.PROFILE]:Object.keys(profiles)){
 const [width,height,mobile,dpr]=profiles[profile],paired={};
 for(const version of process.env.VERSION?[process.env.VERSION]:['before','after']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[],warnings=[],missing=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))warnings.push(m.text().slice(0,500));});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname);});
   await ctx.addInitScript(()=>{let n=0x972fa;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('bb-gate70-v1',JSON.stringify({voice:false}));});
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/ws'))return route.abort();
    const f=u.pathname.split('/').at(-1);
    if(f==='gate70.js'){
     let s=await readFile(resolve(version==='before'?baseline:'dist-casino/casino-floor',f),'utf8');
     const raf='  requestAnimationFrame(frame);';assert.ok(s.includes(raf));s=s.replace(raf,'  if(!window.__freezeGate)requestAnimationFrame(frame);');
     s+='\nwindow.__gateVisual={THREE,renderer,scene,camera,road,ground,step:frame,syncMeshes,layRoad,layProps,terrainTick,wx,wz,bend,bendD,props:()=>propSet,player:()=>playerMesh,entities:()=>meshes,pools:()=>poolMeshes,paused:()=>paused,inputs:()=>({keys:{...keys},tbtn:{...tbtn}}),setCameraS:s=>camS=s,getHangar:()=>hangar};';
     return route.fulfill({contentType:'text/javascript',body:s});
    }
    if(version==='before'&&['gate70.html','gate70.css','gate70-core.js','gate70-farm.js','gate70-fly.js'].includes(f))return route.fulfill({contentType:f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'text/javascript',body:await readFile(resolve(baseline,f),'utf8')});
    return route.continue();
   });
   const t0=Date.now();await page.goto(origin+'/casino-floor/gate70.html?unlock=1'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.GATE70&&window.__gateVisual,null,{timeout:90000});
   const readyMs=Date.now()-t0,layout=await page.evaluate(()=>{const r=__gateVisual.renderer,gl=r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return {gpu:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[r.domElement.width,r.domElement.height]};});
   const counts={},studies={};const routes=mobile?['uk']:['us','eu','uk'];
   async function capture(name,i,route){
    // Test fixture fixes positions only for matching captures, not gameplay.
    const row=await page.evaluate(({i,route})=>{
     const {renderer:r,scene,camera:c,step,syncMeshes,player,entities,setCameraS,wx,wz}=__gateVisual;
     const g=GATE70.g;g.p.s=150;g.p.d=-1.75;g.p.v=24;
     // Fixed, non-running local actor fixture; stage targets/rules aren't played.
     g.ents=[];g.add({kind:'civilian',s:162,d:1.75,v:20,hp:1});g.add({kind:'thrall',s:177,d:-5.25,v:22,hp:1});g.add({kind:'hearse',s:196,d:5.25,v:20,hp:2});
     syncMeshes();setCameraS(141);step(performance.now()+17);
     for(const e of document.querySelectorAll('#g-hud,#g-dark,#g-vig'))e.style.visibility='hidden';
     const gl=r.getContext(),pixels=new Uint8Array(r.domElement.width*r.domElement.height*4),samples=[];
     for(let i=0;i<5;i++){const t=performance.now();r.render(scene,c);gl.finish();gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(i>=2)samples.push(performance.now()-t);}
     return {mission:g.m.id,city:g.m.city,route,median:samples.slice().sort((a,b)=>a-b)[1],samples,render:{...r.info.render},memory:{...r.info.memory},cam:c.position.toArray(),player:player().position.toArray(),lane:[...__gateVisual.road.geometry.attributes.position.array.slice(0,6)],entities:g.ents.map(e=>[e.kind,e.s,e.d])};
    },{i,route});
    await page.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86,timeout:90000});return row;
   }
   for(const route of routes){
    await page.locator('[data-route='+route+']')[mobile?'tap':'click']();
    counts[route]=await page.evaluate(()=>({missions:document.querySelectorAll('#g-list button').length,houses:document.querySelectorAll('#g-houses button').length,quests:document.querySelectorAll('#g-quests button').length,hangar:document.querySelectorAll('#g-hangar button').length}));
    assert.equal(counts[route].missions,9);assert.equal(counts[route].houses,9);assert.equal(counts[route].hangar,5);
    if(route==='uk')assert.equal(counts[route].quests,14);
    await page.locator('#g-list button').first()[mobile?'tap':'click']();
    await page.locator('#c-go')[mobile?'tap':'click']();await page.waitForFunction(()=>GATE70.phase==='drive');
    const s=await page.evaluate(()=>GATE70.g.p.s),v=await page.evaluate(()=>GATE70.g.p.v);
    if(mobile){
     const b=await page.locator('[data-k=gas]').boundingBox();assert.ok(b);
     const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
     await page.waitForFunction(v=>GATE70.g.p.v>v+.3,v,{timeout:40000});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await cdp.detach();assert.ok(await page.evaluate(()=>!__gateVisual.inputs().tbtn.gas));
    }else{await page.keyboard.down('KeyW');await page.waitForFunction(v=>GATE70.g.p.v>v+.3,v,{timeout:40000});await page.keyboard.up('KeyW');}
    assert.ok(await page.evaluate(s=>GATE70.g.p.s>s,s));
    const controls=await page.evaluate(()=>({buttons:[...document.querySelectorAll('#g-touch button')].filter(e=>e.getBoundingClientRect().width).map(e=>{const b=e.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {id:e.dataset.k,x:b.x,y:b.y,w:b.width,h:b.height,hit:h===e||e.contains(h)};}),bars:[...document.querySelectorAll('.g-top,.g-bars,.g-obj,.g-ammo,.g-speed,.g-say')].filter(e=>!e.hidden).map(e=>{const b=e.getBoundingClientRect();return {name:e.className,box:[b.x,b.y,b.width,b.height]};})}));
    const overlaps=[];for(let i=0;i<controls.buttons.length;i++)for(let j=i+1;j<controls.buttons.length;j++){const a=controls.buttons[i],b=controls.buttons[j];if(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y)overlaps.push([a.id,b.id]);}
    controls.overlaps=overlaps;
    await page.screenshot({path:out+'/'+version+'-'+profile+'-'+route+'-hud.jpg',type:'jpeg',quality:86,timeout:90000});
    if(version==='after'&&mobile){assert.equal(overlaps.length,0);assert.ok(controls.buttons.every(b=>b.w>=44&&b.h>=44&&b.hit));assert.ok(controls.bars.every(b=>b.box[0]>=-.5&&b.box[0]+b.box[2]<=width+.5));}
    if(mobile&&version==='after'){await page.locator('#g-pause').tap();await page.waitForFunction(()=>__gateVisual.paused());await page.locator('#g-pause').tap();await page.waitForFunction(()=>!__gateVisual.paused());await page.locator('#g-pause').tap();}else await page.keyboard.press('KeyP');await page.waitForFunction(()=>__gateVisual.paused());
    // Freeze after real pause, then fixed visual study without advancing rules.
    await page.evaluate(()=>{window.__freezeGate=true;return new Promise(r=>requestAnimationFrame(r));});
    const study=await capture(route+'-road',0,route);study.controls=controls;studies[route]=study;
    // Reset fixture, restore UI and let the next route launch normally.
    await page.evaluate(()=>{GATE70.toMenu();for(const e of document.querySelectorAll('#g-hud,#g-dark,#g-vig'))e.style.visibility='';window.__freezeGate=false;__gateVisual.step(performance.now()+16);});
   }
   if(!mobile){
    // Scene transition smoke for tunnel, house, and hangar. A real menu click
    // selects the house and aircraft; no completed run or credits.
    await page.locator('#g-houses button').first().click();await page.locator('#c-go').click();await page.waitForFunction(()=>GATE70.phase==='drive');
    assert.ok(await page.evaluate(()=>GATE70.g.m.house));await page.keyboard.press('KeyP');await page.evaluate(()=>{window.__freezeGate=true;return new Promise(r=>requestAnimationFrame(r));});studies.house=await capture('house',0,'uk');
    await page.evaluate(()=>{GATE70.toMenu();window.__freezeGate=false;__gateVisual.step(performance.now()+16);});
    await page.locator('#g-list button').nth(5).click();await page.locator('#c-go').click();await page.waitForFunction(()=>GATE70.phase==='drive');assert.ok(await page.evaluate(()=>GATE70.g.m.dark));await page.keyboard.press('KeyP');await page.evaluate(()=>{window.__freezeGate=true;return new Promise(r=>requestAnimationFrame(r));});studies.tunnel=await capture('tunnel',5,'uk');
    await page.evaluate(()=>{GATE70.toMenu();for(const e of document.querySelectorAll('#g-hud,#g-dark,#g-vig'))e.style.visibility='';window.__freezeGate=false;__gateVisual.step(performance.now()+16);});
    await page.locator('#g-hangar button').first().click();await page.waitForFunction(()=>GATE70.phase==='fly',null,{timeout:90000});await page.waitForFunction(()=>document.querySelector('#f-line').textContent.length>10);
    const flight=await page.evaluate(()=>({hud:document.querySelector('#f-line').textContent,plane:!!__gateVisual.getHangar()?.mesh,rings:__gateVisual.getHangar()?.rings.length}));assert.ok(flight.plane&&flight.rings===9);await page.screenshot({path:out+'/'+version+'-'+profile+'-flight.jpg',type:'jpeg',quality:86,timeout:90000});await page.keyboard.press('Escape');await page.waitForFunction(()=>GATE70.phase==='menu');studies.flight=flight;
   }
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(missing,[]);
   const result={profile,version,readyMs,layout,counts,studies,errors,warnings,missing};paired[version]=result;console.log(JSON.stringify(result));
  }finally{await ctx.close();}
 }
 if(paired.before&&paired.after)assert.deepEqual(paired.before.counts,paired.after.counts);
}}finally{await browser.close();await new Promise(r=>server.close(r));}
