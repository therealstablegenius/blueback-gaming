// Actual assembled KC-3D candidate, loopback in-memory fixture, controlled loss during shader log.
// No production or runtime file modifications. Test-only mesh added after real boot.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || '../engine/axiom/node_modules/playwright/index.mjs');
import { MachineCore } from '../src/machine.ts';
import { localServer,openStore } from '../local.mjs';
import { fakeSources } from './kc-fixture.mjs';
import { writeFileSync,mkdirSync } from 'node:fs';
import path from 'node:path';
const out=process.argv[2]||'kc-shader-recovery-evidence', variant=process.argv[3]||'reserve-context-guard';
if(!['baseline','reserve-context-guard'].includes(variant))throw Error('Unknown variant');mkdirSync(out,{recursive:true});
const store=openStore(),cache=new Map();
const server=localServer(new MachineCore(store),{assetsDir:'dist-casino',kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port,realFetch=globalThis.fetch;
globalThis.fetch=(input,init)=>{const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);if(u.origin!==origin)throw Error('External server request forbidden');return realFetch(input,init)};
const evidence={base:'80ff21f224307468c5bf7c48474710b1d4e6b1bf',variant,method:'controlled real context loss inside getProgramInfoLog, native return, exact assembled candidate plus test-only unique shader mesh',profiles:[]};
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});evidence.chromium=browser.version();
 for(const profile of [{name:'desktop',viewport:{width:1280,height:800},hasTouch:false,isMobile:false},{name:'mobile',viewport:{width:390,height:844},hasTouch:true,isMobile:true}]){
  const r={name:profile.name,pageErrors:[],localAssetFailures:[],stage:'boot',tileSuccess:0,blockedExternal:0};evidence.profiles.push(r);
  const ctx=await browser.newContext({...profile,serviceWorkers:'block'});
  await ctx.addInitScript(()=>{for(const k of ['getCurrentPosition','watchPosition'])Object.defineProperty(navigator.geolocation,k,{value:()=>{throw Error('physical location forbidden')}})});
  await ctx.route('**/*',route=>{
   const q=route.request(),u=new URL(q.url());
   if(u.origin!==origin||q.method()!=='GET'){r.blockedExternal++;return route.abort()}
   if(u.pathname==='/api/kc/real')return route.fulfill({json:{key:null}});
   if(u.pathname.startsWith('/api/')&&!u.pathname.startsWith('/api/kc/tile/'))return route.fulfill({status:503,body:'Fixture unavailable'});
   if(/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(u.pathname))return route.abort();return route.continue();
  });
  const page=await ctx.newPage();await page.routeWebSocket('**/*',ws=>ws.close());
  page.on('pageerror',e=>r.pageErrors.push(String(e.stack||e.message).replaceAll(origin,'')));
  page.on('response',q=>{const u=new URL(q.url());if(u.origin===origin&&q.ok()&&u.pathname.startsWith('/api/kc/tile/'))r.tileSuccess++;if(u.origin===origin&&q.status()>=400&&['script','stylesheet','document'].includes(q.request().resourceType()))r.localAssetFailures.push([u.pathname,q.status()]);});
  try{
   await page.goto(origin+'/kc-3d?quality=low',{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForFunction(()=>{const k=window.KC3D;return k&&window.__kcLive&&k.city.live.size>0&&Number.isFinite(k.ground(k.cam.x,k.cam.z))&&k.renderer.info.render.calls>0&&!k.renderer.getContext().isContextLost()},null,{timeout:120000});
   r.boot=await page.evaluate(()=>{const k=window.KC3D;return {frame:k.renderer.info.render.frame,calls:k.renderer.info.render.calls,pose:[k.cam.x,k.cam.z],mode:k.cam.mode}});
   r.stage='arm native loss during real shader diagnostics';
   r.armed=await page.evaluate(async()=>{
    const k=window.KC3D,gl=k.renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context');
    if(!ext)return false;
    const THREE=await import('/casino-floor/three.module.js');
    const probe=window.__shaderLossProbe={lost:0,restored:0,triggered:0,nativeNull:false,contextLostAtReturn:false};
    k.renderer.domElement.addEventListener('webglcontextlost',()=>probe.lost++);
    k.renderer.domElement.addEventListener('webglcontextrestored',()=>probe.restored++);
    const orig=gl.getProgramInfoLog;
    gl.getProgramInfoLog=function(program){if(!probe.triggered){probe.triggered++;ext.loseContext();const v=orig.call(this,program);probe.nativeNull=v===null;probe.contextLostAtReturn=gl.isContextLost();gl.getProgramInfoLog=orig;return v;}return orig.call(this,program)};
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'void main(){gl_FragColor=vec4(0.123456,0.345678,0.58765,1.0);}'}));
    mesh.position.copy(k.camera.position);const dir=new THREE.Vector3();k.camera.getWorldDirection(dir);mesh.position.addScaledVector(dir,10);mesh.frustumCulled=false;k.scene.add(mesh);
    window.__shaderLossMesh=mesh;window.__shaderLossExt=ext;
    return true;
   });
   await page.waitForFunction(()=>window.__shaderLossProbe?.triggered===1&&window.__shaderLossProbe.lost===1,null,{timeout:25000});
   r.loss=await page.evaluate(()=>({...window.__shaderLossProbe,frame:window.KC3D.renderer.info.render.frame}));
   r.stage='restore and observe actual render loop';
   await page.evaluate(()=>{const k=window.KC3D,m=window.__shaderLossMesh;k.scene.remove(m);m.geometry.dispose();m.material.dispose();window.__shaderLossExt.restoreContext()});
   await page.waitForFunction(()=>window.__shaderLossProbe.restored===1&&!window.KC3D.renderer.getContext().isContextLost(),null,{timeout:30000});
   r.afterRestore=await page.evaluate(()=>({...window.__shaderLossProbe,frame:window.KC3D.renderer.info.render.frame,calls:window.KC3D.renderer.info.render.calls}));
   try{await page.waitForFunction(n=>window.KC3D.renderer.info.render.frame>n&&window.KC3D.renderer.info.render.calls>0,r.afterRestore.frame,{timeout:15000});r.resumed=true}catch{r.resumed=false}
   r.after=await page.evaluate(()=>({frame:window.KC3D.renderer.info.render.frame,calls:window.KC3D.renderer.info.render.calls,pose:[window.KC3D.cam.x,window.KC3D.cam.z],mode:window.KC3D.cam.mode,lost:window.KC3D.renderer.getContext().isContextLost()}));
   if(r.resumed){
    r.stage='actual movement after native context recovery';
    if(!profile.hasTouch){
     const before=await page.evaluate(()=>[window.KC3D.cam.x,window.KC3D.cam.z]);await page.locator('#view').focus();await page.keyboard.down('ArrowUp');
     try{await page.waitForFunction(p=>Math.hypot(window.KC3D.cam.x-p[0],window.KC3D.cam.z-p[1])>1,before,{timeout:15000})}finally{await page.keyboard.up('ArrowUp')}
    }else{
     await page.locator('[data-mode="walk"]').tap({timeout:15000});await page.waitForFunction(()=>window.KC3D.cam.mode==='walk',null,{timeout:15000});
     const b=page.locator('#pad [data-k="KeyW"]');await b.waitFor({state:'visible'});const box=await b.boundingBox(),before=await page.evaluate(()=>[window.KC3D.cam.px,window.KC3D.cam.pz]),cdp=await ctx.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
     try{await page.waitForFunction(p=>Math.hypot(window.KC3D.cam.px-p[0],window.KC3D.cam.pz-p[1])>.15,before,{timeout:15000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
    }
    r.postRecoveryMovement=true;
   }
   r.stage='complete';await page.screenshot({path:path.join(out,profile.name+'.png'),timeout:30000});
  }catch(e){r.failure=String(e.message).replaceAll(origin,'');}
  finally{console.log(JSON.stringify(r));await ctx.close();writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2)+'\n')}
 }
}finally{globalThis.fetch=realFetch;await browser?.close();await new Promise(resolve=>server.close(resolve));store.db.close()}

const passed=evidence.profiles.length===2&&evidence.profiles.every(r=>r.stage==='complete'&&!r.failure&&r.loss?.nativeNull&&r.loss?.contextLostAtReturn&&r.loss?.lost===1&&r.afterRestore?.restored===1&&r.tileSuccess>0&&r.localAssetFailures.length===0&&(variant==='baseline'?(!r.resumed&&r.pageErrors.some(e=>e.includes("reading 'trim'"))):(r.resumed&&r.postRecoveryMovement&&r.pageErrors.length===0)));
if(!passed)throw Error('Controlled context-loss regression evidence did not meet expectations');
