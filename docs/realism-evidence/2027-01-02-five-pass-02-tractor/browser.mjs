// Paired real game regression, no production write/network/API access.
// node browser.mjs <source-paired-fixture-root> <evidence-directory>
// Low graphics tier on both profiles: deterministic SwiftShader test, not a physical-device benchmark.
// The HTTP fixture pauses only the game's frame loop for equal, controlled integration;
// native RAF remains available to browser actionability/wait polling and the rest of the UI.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=resolve(process.argv[2]); 
const out=resolve(process.argv[3]);await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
let served=new Set(),missing=new Set(),active='before';
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg'};
async function blob(path,variant=active){
  const dir=resolve(root,variant),file=resolve(dir,path);
  if(!file.startsWith(dir+'/'))return null;
  try { return await readFile(file); }catch(e){if(e.code==='ENOENT')return null;throw e;}
}
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');const p=decodeURIComponent(u.pathname);
  if(req.method!=='GET'||/\/api\/|\/ws\b|the[-_]don/i.test(p)){res.writeHead(403).end();return;}
  const file=p.startsWith('/casino-floor/')?'axiom0-casino/floor/'+p.slice(14):'public'+p;
  let data=await blob(file);if(!data){missing.add(p);res.writeHead(404).end();return;}
  served.add(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch(e){res.writeHead(500).end(String(e));}
});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined, headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const records=[];
try{
 for(const [profile, width,height,touch] of [['desktop',960,540,false],['touch',390,844,true]]){
  for(const version of ['before','after']){
   if(process.env.PROFILE&&profile!==process.env.PROFILE)continue;
   active=version;
   const reqErrors=[],pageErrors=[],consoleErrors=[],blocked=[];
   const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    await ctx.addInitScript(()=>{let n=0x118aab;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
    const page=await ctx.newPage();page.setDefaultTimeout(180000);
    page.on('pageerror',e=>{pageErrors.push(e.message);console.error('PAGE',e.message);});
    page.on('console',m=>{if(/shader error|GL_INVALID|WebGLProgram/i.test(m.text()))consoleErrors.push(m.text().slice(0,500));});
    page.on('response',r=>{if(r.status()>=400 && r.url().startsWith(origin))reqErrors.push([r.status(),new URL(r.url()).pathname]);});
    await page.routeWebSocket('**/*',ws=>ws.close());
    await page.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/ws')||/\.(mp3|ogg|mp4|wav)$/i.test(u.pathname)){blocked.push(u.pathname);return route.abort();}
     if(['/casino-floor/estates.js','/casino-floor/estate-farm-world.js'].includes(u.pathname)){
      const path='axiom0-casino/floor/'+u.pathname.split('/').at(-1);
      let s=(await blob(path,version)).toString();
      if(u.pathname.endsWith('/estates.js')){
       const raf='  requestAnimationFrame(loop);';assert.ok(s.includes(raf));s=s.replace(raf,'  if(!window.__tractorFreeze)requestAnimationFrame(loop);');
      }
      return route.fulfill({contentType:'text/javascript',body:s});
     }
     return route.continue();
    });
    console.log('BOOT',profile,version);
    await page.goto(origin+'/casino-floor/estates.html?at=kc&flat&noimagery&quality=low&sky=day&wx=clear'+(touch?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:180000});
    await page.waitForFunction(()=>window.Estates,null,{timeout:180000});
    const claim=page.locator('button',{hasText:'Claim the deed'}).first();await claim.click();
    await page.waitForFunction(()=>Estates.st.mode==='estate');
    const story=page.locator('#es-story-go');if(await story.isVisible())await story.click();
    await page.evaluate(()=>{window.__tractorFreeze=true;return new Promise(r=>requestAnimationFrame(r));});
    await page.evaluate(()=>{const E=Estates,b=E.estates.kc;E.me.x=b.e.x-268;E.me.z=b.e.z+40;E.me.yaw=E.me.camYaw=-Math.PI/2;E.simulateGround(1/30);E.renderer.render(E.scene,E.camera);});
    await page.locator('#es-prompt').waitFor({state:'visible'});assert.match(await page.locator('#es-prompt').textContent(),/Drive the tractor/);
    if(touch)await page.locator('#es-prompt').tap();else await page.keyboard.press('KeyE');
    await page.waitForFunction(()=>Estates.st.tractor);
    const snap=()=>page.evaluate(()=>{const E=Estates,t=E.st.tractor,w=t.g.userData.wheels,gl=E.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');t.g.updateMatrixWorld(true);t.b.field.updateWorldMatrix(true,true);const wheelMin=w.map(o=>{const a=o.geometry.attributes.position,m=o.matrixWorld.elements;let y=Infinity;for(let i=0;i<a.count;i++)y=Math.min(y,m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i)+m[13]);return y;});return {ground:E.ground(t.x,t.z),wheelMin,fieldPlane:t.b.field.children[0].matrixWorld.elements[13],x:t.x,z:t.z,v:t.v,yaw:t.yaw,spin:w.map(o=>o.rotation.x),radii:w.map(o=>o.geometry.parameters.radiusTop),job:t.job,visible:E.me.mesh.visible,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',calls:E.renderer.info.render.calls,triangles:E.renderer.info.render.triangles,field:JSON.parse(localStorage.getItem('bb-truth-ave-v1')).farm.kc.field};});
    const start=await snap();
    let cdp,point;if(touch){
     cdp=await ctx.newCDPSession(page);point=await page.evaluate(()=>{const c=Estates.renderer.domElement;for(const fy of [.45,.55,.65,.75,.85])for(const fx of [.10,.18,.28,.38]){const x=Math.round(innerWidth*fx),y=Math.round(innerHeight*fy);if(document.elementFromPoint(x,y)===c&&document.elementFromPoint(x,y-64)===c&&document.elementFromPoint(x,y+64)===c)return{x,y};}return null;});assert.ok(point,'unobstructed touch canvas');
    }
    async function control(reverse,seconds){
     if(touch){const {x,y}=point;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(reverse?64:-64),id:1}]});}
     else await page.keyboard.down(reverse?'KeyS':'KeyW');
     await page.evaluate(sec=>Estates.simulateGround(sec),seconds);
     if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(reverse?'KeyS':'KeyW');
     return snap();
    }
    const forward=await control(false,4);
    // Match the camera to actual tractor after identical controlled integration.
    await page.evaluate(touch=>{const E=Estates,t=E.st.tractor,gy=E.ground(t.x,t.z);E.camera.position.set(t.x+(touch?9:5),gy+(touch?4.5:3.1),t.z+(touch?10:6));E.camera.lookAt(t.x,gy+1.5,t.z);E.renderer.render(E.scene,E.camera);},touch);
    await page.screenshot({path:out+'/'+profile+'-'+version+'-forward.jpg',type:'jpeg',quality:88});
    const forwardRender=await snap();
    const hubAngles=await page.evaluate(async()=>{const T=await import('/casino-floor/three.module.js'),g=Estates.st.tractor.g;g.updateMatrixWorld(true);return g.userData.wheels.map(w=>{const h=w.children[0]||g.children.find(o=>o!==w&&o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.position.equals(w.position));return w.getWorldQuaternion(new T.Quaternion()).angleTo(h.getWorldQuaternion(new T.Quaternion()));});});
    if(version==='after')assert.ok(hubAngles.every(a=>a<1e-6));else assert.ok(hubAngles.some(a=>a>.01));
    // Coast to a physically stopped input state; test reverse from rest with
    // explicit equivalent fixture velocity, not a different trajectory.
    await page.evaluate(()=>{Estates.st.tractor.v=0;});
    console.log('FORWARD',profile,version,forward.x,forward.z,forward.yaw);
    const revStart=await snap(),reverse=await control(true,3);
    console.log('REVERSE',profile,version,reverse.x,reverse.z,reverse.yaw);
    const delta=(a,b)=>{const distance=(b.x-a.x)*Math.sin(a.yaw)+(b.z-a.z)*Math.cos(a.yaw);return {distance,roll:b.spin.map((v,i)=>(v-a.spin[i])*b.radii[i]),mismatch:b.spin.map((v,i)=>(v-a.spin[i])*b.radii[i]-distance)};};
    const fw=delta(start,forward),rv=delta(revStart,reverse);
    assert.ok(fw.distance>5&&rv.distance<-.5,'actual input drove in both directions');
    if(version==='before'){assert.ok(Math.abs(fw.mismatch[0])>.5&&Math.abs(fw.mismatch[2])>.5);}
    else for(const v of [...fw.mismatch,...rv.mismatch])assert.ok(Math.abs(v)<1e-6,'rolling mismatch '+v);
    // Real interaction to climb down, then persist the simulated local farm.
    await page.evaluate(()=>Estates.simulateGround(1/30));
    if(touch){
      await cdp.detach();
      await page.waitForTimeout(750); // Chromium's cancelled/drag click suppression window
      await page.locator('#es-prompt').tap({timeout:15000});
      if(await page.evaluate(()=>!!Estates.st.tractor)){await page.waitForTimeout(750);await page.locator('#es-prompt').tap({timeout:15000});}
    }else await page.keyboard.press('KeyE');
    console.log('DISMOUNT INPUT',profile,version,await page.evaluate(()=>({tractor:!!Estates.st.tractor,prompt:document.getElementById('es-prompt').textContent})));
    await page.waitForFunction(()=>!Estates.st.tractor&&Estates.me.mesh.visible,null,{timeout:15000});
    const saved=await page.evaluate(()=>{Estates.autosave();const s=JSON.parse(localStorage.getItem('bb-truth-ave-v1'));return {estate:s.estateLast.id,mode:s.estateLast.mode,field:s.farm.kc.field,position:[s.estateLast.x,s.estateLast.z],owned:Estates.deeds().owned};});
    assert.equal(saved.estate,'kc');assert.equal(saved.mode,'estate');
    assert.ok(saved.field.cells.length>0,'actual tractor field progression');
    assert.deepEqual(pageErrors,[]);assert.deepEqual(consoleErrors,[]);
    assert.ok(reqErrors.every(([status,path])=>status===404&&path==='/casino/me'),'unexpected local asset failure');
    for(let i=0;i<4;i++){const r=forward.radii[i],gap=forward.wheelMin[i]-forward.ground;assert.ok(gap>=-1e-7&&gap<=r*(1-Math.cos(Math.PI/18))+1e-7,'nominal plane contact envelope '+gap);}
    const row={profile,version,start,forward,forwardRender,reverse,fw,rv,saved,hubAngles,pageErrors,consoleErrors,reqErrors,blockedCount:blocked.length};
    records.push(row);await writeFile(out+'/results.json',JSON.stringify(records,null,2)+'\n');console.log('PASS',profile,version,JSON.stringify({fw,rv,saved,calls:forwardRender.calls,tris:forwardRender.triangles,requestErrors:reqErrors}));
   }finally{await ctx.close();}
  }
 }
 for(const profile of ['desktop','touch']){
  if(process.env.PROFILE&&profile!==process.env.PROFILE)continue;
  const a=records.find(r=>r.profile===profile&&r.version==='before'),b=records.find(r=>r.profile===profile&&r.version==='after');
  assert.deepEqual(a.saved,b.saved);assert.equal(a.forwardRender.calls,b.forwardRender.calls);assert.equal(a.forwardRender.triangles,b.forwardRender.triangles);
  assert.deepEqual(a.forward.field,b.forward.field);assert.equal(a.fw.distance,b.fw.distance);assert.equal(a.rv.distance,b.rv.distance);
 }
}finally{await browser.close();server.close();await writeFile(out+'/resources.json',JSON.stringify({served:[...served],missing:[...missing]},null,2)+'\n');}
