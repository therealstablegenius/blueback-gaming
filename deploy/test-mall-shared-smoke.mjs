// Default shared Crowd consumers must still boot after Mall's opt-in LOD.
// No external network, production accounts, real geolocation or transactions.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {fakeSources} from './kc-fixture.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const cache=new Map();
const server=localServer(new MachineCore(openStore(),'k'.repeat(32)),{assetsDir:resolve('dist-casino'),kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>{cache.set(k,v);}}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try {
 for(const [route,global] of [['/causeway','Causeway'],['/drag','Drag'],['/kc-3d','KC3D']]){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try {
   const ctx=await browser.newContext({viewport:{width:568,height:320},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
   await ctx.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();window.__geo=0;navigator.geolocation.getCurrentPosition=(ok,err)=>{window.__geo++;err?.({code:1,message:'disabled in lab'});};if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>Promise.reject(Error('camera disabled in lab'));});
   const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(90000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))errors.push(m.text());});
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await p.routeWebSocket('**/*',w=>w.close());
   await p.goto(origin+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(g=>window[g],global);
   await p.waitForFunction(()=>[...document.querySelectorAll('canvas')].some(c=>c.width>0&&c.height>0));
   const state=await p.evaluate(async()=>{
    const THREE=await import('/casino-floor/three.module.js'),{Crowd}=await import('/casino-floor/kc-people.js');
    const mesh=window.Causeway?(()=>{let q;Causeway.W.scene.traverse(m=>{if(m.isInstancedMesh&&m.geometry.getAttribute('aGait'))q=m;});return q;})():window.KC3D?KC3D.people.crowd.mesh:new Crowd(new THREE.Scene(),1).mesh;
    const g=mesh.geometry;let h=2166136261;for(const a of [g.index,...['position','normal','aPart','aLimb'].map(k=>g.getAttribute(k))])for(const b of new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))h=Math.imul(h^b,16777619);
    return {triangles:g.index.count/3,hash:h>>>0,geoRequests:window.__geo,canvas:[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height]),doors:window.Causeway?.doors.length};
   });
   assert.equal(state.triangles,1898);assert.equal(state.hash,2090951816);assert.equal(state.geoRequests,0);
   if(route==='/causeway'){await p.locator('#list').click();assert.equal(await p.locator('#panel').isVisible(),true);assert(await p.locator('#panel-b a').count()>0);await p.locator('#panel-x').click();}
   if(route==='/drag')assert(await p.locator('#menu').isVisible());
   assert.deepEqual(errors,[]);console.log(JSON.stringify({route,state,errors}));
   await ctx.close();
  }finally{await browser.close();}
 }
}finally{server.close();}
