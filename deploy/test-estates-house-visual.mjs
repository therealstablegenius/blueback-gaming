// Offline full-app browser comparison; no live financial, auth or multiplayer operations.
// BASELINE_ASSET_DIR=... CHROMIUM_EXECUTABLE_PATH=... node deploy/test-estates-house-visual.mjs
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=resolve(process.env.BASELINE_ASSET_DIR||'../estate-house-base');
const out=resolve(process.env.EVIDENCE_DIR||'../estate-house-evidence'); await mkdir(out,{recursive:true});
const originServer=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>originServer.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+originServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const profiles={desktop:[960,540,false,false],mobile:[390,844,true,true],landscape:[568,320,true,true],low:[960,540,false,true]};
const poses=[['foyer',1,0,7.6,0,0],['great-room',1,-8,4.5,Math.PI/2,0],['kitchen',1,9,-1.3,-Math.PI/2,-.12],['theater',0,-8,4.5,Math.PI/2,0],['cellar',0,12,-1.15,0,-.08],['master',2,-9,-2,Math.PI/2,-.10],['library',3,8,4.5,-.75,-.08]];
const entries=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile,landscape,low').split(',')){
 const [width,height,touch,low]=profiles[profile],contexts=[];
 try{
 for(const version of (process.env.VERSIONS||'before,after').split(',')){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:low?'reduce':'no-preference',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],shaders=[],miss=[];page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|WebGL.*(error|invalid)/i.test(m.text()))shaders.push(m.text().slice(0,500))});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|glb|jpg|png|webp|gz)$/.test(new URL(r.url()).pathname))miss.push(r.status()+' '+new URL(r.url()).pathname)});
  await ctx.addInitScript(()=>{let n=0x118aab;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
  await page.routeWebSocket('**/*',ws=>ws.close());
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/ws'))return route.abort();
   const f=u.pathname.split('/').at(-1),dir=version==='before'?baseline:'dist-casino/casino-floor';
   if(f==='estates.js'){
    let s=await readFile(resolve(dir,f),'utf8');const raf='  requestAnimationFrame(loop);';assert.ok(s.includes(raf));s=s.replace(raf,'  if(!window.__freezeEstate)requestAnimationFrame(loop);');
    s+='\nwindow.__houseTest={THREE,walk,houseFrame,step:loop,estateData:()=>estates[hs.estate].e,touch:()=>({...touchMove}),setNear:()=>{const b=estates.kc;me.x=b.e.x;me.z=b.e.z+16.5;walk(0);}};';
    return route.fulfill({contentType:'text/javascript',body:s});
   }
   if(f==='estate-house-control.js'||f==='estate-house-candidate.js')return route.fulfill({contentType:'text/javascript',body:await readFile(resolve(f==='estate-house-control.js'?baseline:'dist-casino/casino-floor','estate-house.js'),'utf8')});
   if(f==='estate-house.js')return route.fulfill({contentType:'text/javascript',body:await readFile(resolve(dir,f),'utf8')});
   return route.continue();
  });
  await page.goto(origin+'/casino-floor/estates.html?at=kc&flat&noimagery&sky=day&wx=clear'+(touch?'&touch=1':'')+(profile==='low'?'&quality=low':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.Estates&&window.__houseTest);
  await page.locator('button',{hasText:'Claim the deed'}).first().click();await page.waitForFunction(()=>Estates.st.mode==='estate');
  await page.locator('#es-story-go').click();
  await page.evaluate(()=>{window.__freezeEstate=true;return new Promise(r=>requestAnimationFrame(r));});
  const start=await page.evaluate(()=>{__houseTest.setNear();return document.querySelector('#es-prompt').textContent;});assert.match(start,/Go inside/);
  if(touch)await page.locator('#es-prompt').tap();else await page.keyboard.press('KeyE');
  await page.waitForFunction(()=>Estates.st.mode==='house');
  const selected=await page.evaluate(()=>{const E=Estates,r=E.renderer,original=r.render;let selected=null;r.render=(s,c)=>{selected=s;};try{__houseTest.step(performance.now());}finally{r.render=original;}return selected===E.hs.house.root.parent;});assert.equal(selected,true);
  const info=await page.evaluate(()=>{let E=Estates,H=E.hs.house,r=E.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');__houseTest.houseFrame(0);let counts={meshes:0,lights:0,triangles:0,geometries:0,materials:0};let geo=new Set(),mat=new Set();H.root.traverse(o=>{if(o.isMesh){counts.meshes++;counts.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);geo.add(o.geometry);mat.add(o.material);}if(o.isLight)counts.lights++});counts.geometries=geo.size;counts.materials=mat.size;const tvs=H.tvs.map(t=>({name:t.name,xy:[t.x,t.y,t.z],level:t.level,screen:t.screen.position.toArray(),bounds:[t.w,t.h]}));return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),buffer:[r.domElement.width,r.domElement.height],counts,tvs,sceneType:H.root.parent?.type,isolated:H.root.parent!==E.scene};});
  const rec={version,profile,info,views:{},errors,shaders,miss};contexts.push({ctx,page,rec});
 }
 const chosen=process.env.INTERACTION_ONLY?[]:process.env.PARITY_ONLY?poses.filter(v=>['foyer','cellar','library'].includes(v[0])):poses;
 for(const pose of chosen){
  const [name,level,x,z,yaw,pitch]=pose;
  for(const {page,rec} of contexts){await page.evaluate(({level,x,z,yaw,pitch})=>{const E=Estates;Object.assign(E.hs,{level,x,z,yaw,pitch,on:null,paintT:0});E.st.t=30;__houseTest.houseFrame(0);E.scene.updateMatrixWorld(true);E.hs.house.root.parent.updateMatrixWorld(true);E.camera.updateMatrixWorld(true);}, {level,x,z,yaw,pitch});rec.views[name]=[];}
  const capture=async(page,full=false)=>page.evaluate(full=>{const E=Estates,r=E.renderer,gl=r.getContext(),w=r.domElement.width,h=r.domElement.height,pix=new Uint8Array(full?w*h*4:4);let s=E.hs.house.root.parent;const t=performance.now();r.render(s,E.camera);gl.finish();gl.readPixels(full?0:w>>1,full?0:h>>1,full?w:1,full?h:1,gl.RGBA,gl.UNSIGNED_BYTE,pix);const ms=performance.now()-t;let bytes=null;if(full){let a='';for(let i=0;i<pix.length;i+=16384)a+=String.fromCharCode(...pix.subarray(i,i+16384));bytes=btoa(a);}return {ms,render:{...r.info.render},memory:{...r.info.memory},bytes};},full);
  for(const {page} of contexts){await capture(page);await capture(page);}
  if(process.env.PARITY_ONLY){const imgs=[];for(const {page,rec} of contexts){const a=await capture(page,true);imgs.push(Buffer.from(a.bytes,'base64'));delete a.bytes;rec.views[name].push(a);}if(imgs.length===2){assert.equal(imgs[0].length,imgs[1].length);let changed=0,max=0;for(let k=0;k<imgs[0].length;k++){const d=Math.abs(imgs[0][k]-imgs[1][k]);if(d){changed++;max=Math.max(max,d);}}console.log(JSON.stringify({profile,name,changed,max}));for(const {rec} of contexts)rec.views[name][0].parity={changed,max};if(changed){
      // Separate contexts can have different asynchronously warmed outdoor
      // shadows/terrain. Hold the exact same actual scene, camera and random
      // seed fixed and swap only the two legacy house models.
      const same=await contexts[1].page.evaluate(async()=>{
       const E=Estates,old=E.hs.house.root,scene=old.parent,r=E.renderer,gl=r.getContext(),w=r.domElement.width,h=r.domElement.height,baseline=await import('/casino-floor/estate-house-control.js'),candidate=await import('/casino-floor/estate-house-candidate.js');
       const rand=Math.random;let models=[];
       try{
        for(const mod of [baseline,candidate]){let n=0x118aab;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);const H=mod.buildHouse(__houseTest.estateData(),{detail:false});H.root.position.copy(old.position);H.levels.forEach((g,L)=>g.visible=Math.abs(L-E.hs.level)<=1);for(const t of H.tvs)mod.paintTV(t,30,false);models.push(H);}
       }finally{Math.random=rand;}
       old.removeFromParent();const buffers=[],calls=[];
       try{for(const H of models){scene.add(H.root);for(let i=0;i<2;i++)r.render(scene,E.camera);gl.finish();let pix=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pix);buffers.push(pix);calls.push(r.info.render.calls);H.root.removeFromParent();}
        let count=0,max=0;for(let i=0;i<buffers[0].length;i++){const d=Math.abs(buffers[0][i]-buffers[1][i]);if(d){count++;max=Math.max(max,d);}}return {changed:count,max,calls};
       }finally{scene.add(old);r.render(scene,E.camera);for(const H of models){let geo=new Set(),mat=new Set(),tex=new Set();H.root.traverse(o=>{if(o.isMesh){geo.add(o.geometry);mat.add(o.material);}});for(const m of mat){for(const v of Object.values(m))if(v?.isTexture)tex.add(v);m.dispose();}for(const g of geo)g.dispose();for(const t of tex)t.dispose();}}
      });console.log(JSON.stringify({profile,name,sameContext:same}));assert.equal(same.changed,0);assert.equal(same.calls[0],same.calls[1]);for(const {rec} of contexts)rec.views[name][0].parity.sameContext=same;
     }}}
  else for(let i=0;i<5;i++)for(const {page,rec} of i%2?contexts.slice().reverse():contexts)rec.views[name].push(await capture(page));
  // Validate that conservative rack culling removes only pixels already occluded.
  for(const {page,rec} of contexts){
   if(rec.version==='after'&&profile==='desktop'){
    const has=await page.evaluate(()=>Estates.hs.house.wineRacks?.visible);
    if(name==='cellar')assert.equal(has,true);
    if(name==='foyer')assert.equal(has,false);
    if(has===false){
      const hidden=await capture(page,true);
      await page.evaluate(()=>{Estates.hs.house.wineRacks.visible=true;});
      const shown=await capture(page,true);
      await page.evaluate(()=>{Estates.hs.house.wineRacks.visible=false;});
      assert.ok(hidden.bytes===shown.bytes,'culling must not change the framebuffer');
      const restored=await capture(page);rec.cullChecks??={};rec.cullChecks[name]={pixelParity:true,hiddenDraws:hidden.render.calls,visibleDraws:shown.render.calls,restoredDraws:restored.render.calls};
    }
   }
  }
  for(const {page,rec} of contexts){await page.screenshot({path:out+'/'+rec.version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:86});console.log(JSON.stringify({profile,name,version:rec.version,ms:rec.views[name].map(v=>v.ms),draws:rec.views[name][0].render.calls,tris:rec.views[name][0].render.triangles}));}
 }
 for(const {page,ctx,rec} of contexts){
  await page.bringToFront();
  // Walk in the foyer with real input; camera ground and stairs remain real source.
  await page.evaluate(()=>{Object.assign(Estates.hs,{level:1,x:0,z:7.6,yaw:0,pitch:0,on:null});__houseTest.houseFrame(0);});
  const p0=await page.evaluate(()=>[Estates.hs.x,Estates.hs.z]);
  if(touch){const cdp=await ctx.newCDPSession(page),point=await page.evaluate(()=>{const canvas=Estates.renderer.domElement;for(const fy of [.50,.60,.7,.8])for(const fx of [.08,.18,.28,.38]){const x=innerWidth*fx,y=innerHeight*fy;if(document.elementFromPoint(x,y)===canvas&&document.elementFromPoint(x,y-64)===canvas)return{x,y};}return null;});assert.ok(point,'touch point');const x=Math.round(point.x),y=Math.round(point.y);
    await page.evaluate(()=>{window.__touchTrace=[];for(const k of ['touchstart','touchmove','touchend','touchcancel'])Estates.renderer.domElement.addEventListener(k,e=>window.__touchTrace.push([k,...Array.from(e.changedTouches,t=>[t.identifier,t.clientX,t.clientY])]),{passive:true});});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-30,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-64,id:1}]});
    let nativeDrag=true;
    try{await page.waitForFunction(()=>__houseTest.touch().y>.7,{},{timeout:2500});}catch{
      nativeDrag=false;
      // This headless Chromium build sometimes does not deliver CDP drag
      // events at all (including on the parent). Record the missing native
      // witness and exercise actual DOM TouchEvent handlers deterministically.
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      rec.nativeDragTrace=await page.evaluate(()=>window.__touchTrace.slice());
      await page.evaluate(({x,y})=>{const target=Estates.renderer.domElement;const emit=(type,cy)=>{const t=new Touch({identifier:722,target,clientX:x,clientY:cy});target.dispatchEvent(new TouchEvent(type,{changedTouches:[t],touches:type==='touchcancel'?[]:[t],bubbles:true,cancelable:true}));};window.__cancelHouseTouch=()=>emit('touchcancel',y-64);emit('touchstart',y);emit('touchmove',y-64);},{x,y});
      assert.ok(await page.evaluate(()=>__houseTest.touch().y>.7));
    }
    await page.evaluate(()=>{for(let i=0;i<15;i++)__houseTest.houseFrame(1/30);});
    if(nativeDrag)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});else await page.evaluate(()=>window.__cancelHouseTouch());
    await page.waitForFunction(()=>__houseTest.touch().y===0&&__houseTest.touch().x===0);assert.deepEqual(await page.evaluate(()=>__houseTest.touch()),{x:0,y:0});rec.touchTrace=await page.evaluate(()=>window.__touchTrace);rec.nativeDrag=nativeDrag;await cdp.detach();
  }else{await page.keyboard.down('KeyW');await page.evaluate(()=>{for(let i=0;i<15;i++)__houseTest.houseFrame(1/30);});await page.keyboard.up('KeyW');}
  const p1=await page.evaluate(()=>[Estates.hs.x,Estates.hs.z]);assert.ok(p1[1]<p0[1]-.7);
  const stairs=await page.evaluate(()=>{let p={x:1.2,z:-7.1,level:1,on:null};for(let i=0;i<90;i++)p=Estates.houseStepFn(p,p.x,p.z+.1);return p;});assert.equal(stairs.level,2);
  // Existing TV mapping and front-door exit through same visible prompt.
  await page.evaluate(()=>{Object.assign(Estates.hs,{level:1,x:-12,z:0,yaw:Math.PI/2,pitch:0,on:null});__houseTest.houseFrame(0);});
  let prompt=await page.locator('#es-prompt').innerText();assert.match(prompt,/great room tv/i);
  if(touch)await page.locator('#es-prompt').tap();else await page.keyboard.press('KeyE');
  const tvOn=await page.evaluate(()=>Estates.hs.tvOn);
  if(rec.version==='after'||!touch)assert.equal(tvOn,true); // parent mobile bug is intentionally recorded
  let tvOverlay=null;
  if(tvOn){tvOverlay=await page.evaluate(()=>{Estates.camera.updateMatrixWorld(true);__houseTest.houseFrame(0);const frame=document.querySelector('.es-tv-frame');return {hidden:frame.hidden,src:frame.getAttribute('src'),matrix:frame.style.transform};});assert.match(tvOverlay.src,/youtube-nocookie\.com\/embed\//);assert.equal(tvOverlay.hidden,false);assert.match(tvOverlay.matrix,/matrix3d/);if(touch)await page.locator('#es-prompt').tap();else await page.keyboard.press('KeyE');assert.equal(await page.evaluate(()=>Estates.hs.tvOn),false);}
  await page.evaluate(()=>{Object.assign(Estates.hs,{level:1,x:0,z:7.6,yaw:0,pitch:0,on:null});__houseTest.houseFrame(0);});
  if(touch)await page.locator('#es-prompt').tap();else await page.keyboard.press('KeyE');
  const mode=await page.evaluate(()=>Estates.st.mode);
  if(rec.version==='after'||!touch)assert.equal(mode,'estate');
  const state=await page.evaluate(()=>{const E=Estates,r=E.renderer,original=r.render;let selected=null;r.render=(s,c)=>{selected=s;};try{__houseTest.step(performance.now());}finally{r.render=original;}return {mode:E.st.mode,playerVisible:E.me.mesh.visible,houseVisible:E.hs.house.root.visible,scene:E.hs.house.root.parent.type,outsideSelected:selected===E.scene};});
  if(rec.version==='after'||!touch){assert.equal(state.playerVisible,true);assert.equal(state.houseVisible,false);assert.equal(state.outsideSelected,true);}
  let reentry=null;
  if(mode==='estate'){await page.evaluate(()=>{window.__priorHouse=Estates.hs.house.root;__houseTest.setNear();});if(touch)await page.locator('#es-prompt').tap();else await page.keyboard.press('KeyE');reentry=await page.evaluate(()=>({mode:Estates.st.mode,reused:Estates.hs.house.root===window.__priorHouse,visible:Estates.hs.house.root.visible}));assert.deepEqual(reentry,{mode:'house',reused:true,visible:true});}
  rec.interaction={p0,p1,stairs,tvOn,tvOverlay,exit:state,prompt,reentry};
  assert.deepEqual(rec.errors,[]);assert.deepEqual(rec.shaders,[]);entries.push(rec);
 }
 if(contexts.length===2)assert.deepEqual(contexts[0].rec.info.tvs,contexts[1].rec.info.tvs);
 await writeFile(out+'/results-'+profile+'.json',JSON.stringify(entries,null,2));
 }finally{for(const {ctx} of contexts)await ctx.close();}
}
}finally{await browser.close();originServer.close();}
