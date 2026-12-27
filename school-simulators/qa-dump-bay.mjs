import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {handle} from './worker.mjs';

const out=process.env.QA_OUTPUT_DIR||'evidence/2026-12-27-dump',root=resolve(process.env.QA_ASSET_DIR||'axiom0-casino/floor');
mkdirSync(out,{recursive:true});
const env={ASSETS:{fetch:async req=>{
 const name=new URL(req.url).pathname.slice('/casino-floor/'.length);
 const path=name==='three.module.js'&&!process.env.QA_ASSET_DIR?resolve('node_modules/three/build/three.module.js'):resolve(root,name);
 if(name!=='three.module.js'&&!path.startsWith(root+sep))return new Response('',{status:404});
 try{return new Response(await readFile(path),{headers:{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'}});}
 catch{return new Response('',{status:404});}
}}};
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1:'+server.address().port);
 const r=await handle(new Request(url,{method:req.method}),env,async()=>{throw Error('Unexpected upstream access');});
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
}catch(e){res.writeHead(500).end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const results=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function prepareContext(browser,device,options={}){
 const ctx=await browser.newContext({viewport:device==='desktop'?{width:1140,height:800}:{width:390,height:844},isMobile:device!=='desktop',hasTouch:device!=='desktop',acceptDownloads:true,...options});
 let errors=[],external=[],failed=[],responses=[];
 await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin))return r.continue();external.push(r.request().url());return r.abort()});
 await ctx.addInitScript(()=>{window.qaDraws=0;for(const k of ['drawElements','drawArrays']){let f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...args){window.qaDraws++;return f.apply(this,args)}}});
 let page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));page.on('response',r=>{if(r.status()>=400)responses.push({url:r.url(),status:r.status()});});
 return {ctx,page,errors,external,failed,responses};
}
const progress=page=>page.locator('#progress').evaluate(e=>e.value);
const distance=page=>page.locator('#distance').innerText().then(Number);
async function download(page,device,name){
 let d=page.waitForEvent('download');if(device==='desktop')await page.locator('#export').click();else{await page.locator('#export').scrollIntoViewIfNeeded();await sleep(300);await page.locator('#export').tap();}d=await d;
 const log=JSON.parse(await readFile(await d.path(),'utf8'));
 assert.equal(log.trainingOnly,true);
 assert.doesNotMatch(JSON.stringify(log),/@|https?:\/\/|\b(?:playerId|studentId|email|phone|geolocation)\b/i);
 writeFileSync(out+'/'+device+'-'+name+'.json',JSON.stringify(log,null,2)+'\n');return log;
}
async function ready(page){
 await page.waitForFunction(()=>window.qaDraws>0&&document.querySelector('#graphics')?.textContent.includes('3D workspace ready')&&!document.querySelector('#action').disabled);
 assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
}
async function lose(page){
 await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');window.qaLose=gl.getExtension('WEBGL_lose_context');if(!window.qaLose)throw Error('WEBGL_lose_context unavailable');window.qaLose.loseContext()});
 await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('3D interrupted'));
 assert.equal(await page.locator('#action').isDisabled(),true);
 assert.equal(await page.locator('#object').isDisabled(),true);
 assert.equal(await page.locator('#reset').isDisabled(),true);
 assert.equal(await page.locator('[data-move=forward]').isDisabled(),true);
}
async function restore(page){
 await page.evaluate(()=>window.qaLose.restoreContext());
 await page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('exercise restored'));
 let count=await page.evaluate(()=>window.qaDraws);
 await page.waitForFunction(n=>window.qaDraws>n,count);
 assert.equal(await page.locator('#object').isDisabled(),false);
 assert.equal(await page.locator('#reset').isDisabled(),false);
}
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const device of process.env.QA_DEVICES?.split(',')||['desktop','mobile-emulated']){
  const r=await prepareContext(browser,device),p=r.page;
  const tap=async b=>{if(device==='desktop'){await b.focus();await p.keyboard.press('Enter');}else{await b.scrollIntoViewIfNeeded();await b.tap();}};
  const action=async n=>{await tap(p.locator('#action'));await p.waitForFunction(n=>document.querySelector('#progress').value===n,n);};
  const dump=async name=>(await download(p,device,name)).run;
  const move=async (d,n)=>{for(let i=0;i<n;i++)await tap(p.locator('[data-move='+d+']'));};
  const assertNear=(o,t)=>assert(Math.hypot(o.x-t.x,o.y-t.y,o.z-t.z)<=1.5);
  try {
   await p.goto(origin+'/dump-school',{waitUntil:'domcontentloaded'});
   await p.waitForURL('**/practice3d.html?lab=dump');await ready(p);
   assert.equal(await p.locator('h1').innerText(),'Dump truck worksite');
   const gl=await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return {vendor:gl.getParameter(gl.VENDOR),renderer:gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION)}});
   // We're measuring the local software-rendered browser loop, not devices.
   const timing=await p.evaluate(async()=>{const times=[];let prev=performance.now();for(let i=0;i<75;i++){await new Promise(requestAnimationFrame);const t=performance.now();times.push(t-prev);prev=t;}times.sort((a,b)=>a-b);return {samples:times.length,p50:times[Math.ceil(.5*times.length)-1],p95:times[Math.ceil(.95*times.length)-1],p99:times[Math.ceil(.99*times.length)-1]}});
   // Only observe rendered model positions; no synthetic mutation of run state.
   await p.evaluate(async()=>{const {Object3D}=await import('./three.module.js');const update=Object3D.prototype.updateMatrixWorld;window.qaModelPose={};Object3D.prototype.updateMatrixWorld=function(force){if(this.userData.id)window.qaModelPose[this.userData.id]={x:this.position.x,y:this.position.y,z:this.position.z,heading:this.rotation.y};return update.call(this,force)}});
   await r.ctx.setOffline(true);
   const pose=id=>p.evaluate(id=>window.qaModelPose[id],id);
   async function coordinate(axis,target,minus,plus){
    // Use observed model pose to adapt to native touch button repeat; all inputs
    // still travel through actual UI controls.
    for(let i=0;i<45;i++){
     const from=await pose('vehicle');
     if(!from) {await sleep(50);continue;}
     const delta=target-from[axis];if(Math.abs(delta)<=.35)return;
     await move(delta<0?minus:plus,1);
     await sleep(40);
    }
    assert.fail('Actual pose failed to reach '+axis+'='+target);
   }
   await p.locator('#object').selectOption('vehicle');
   await action(0);assert.match(await p.locator('#feedback').innerText(),/Loading bay/i);
   await coordinate('z',-6,'north','south');await coordinate('x',-5,'left','right');await action(1);
   await coordinate('z',-3,'north','south');
   const beforeLoad=await dump('outside-load');
   assert(Math.hypot(beforeLoad.objects.vehicle.x-beforeLoad.objects.load.x,beforeLoad.objects.vehicle.z-beforeLoad.objects.load.z)>1.5);
   await tap(p.locator('#action'));
   assert.equal(await progress(p),1,'Load outside station must not advance');
   assert.match(await p.locator('#feedback').innerText(),/Return to Loading bay/);
   assert.deepEqual(await dump('outside-load-refused'),beforeLoad);
   await coordinate('z',-6,'north','south');await action(2);
   const loaded=await dump('loaded');assertNear(loaded.objects.vehicle,loaded.objects.load);assert.equal(loaded.cargo,'material');
   await p.locator('#focus').click();await p.locator('#view').scrollIntoViewIfNeeded();await p.locator('#view').screenshot({path:out+'/'+device+'-loaded.png'});
   await lose(p);await p.locator('#action').evaluate(e=>e.click());assert.equal(await progress(p),2);
   assert.deepEqual(await dump('loaded-context-loss'),loaded);
   await restore(p);assert.deepEqual(await dump('loaded-restored'),loaded);
   await coordinate('x',7,'left','right');await action(3);
   await coordinate('z',-3,'north','south');
   const beforeUnload=await dump('outside-unload');assert.equal(beforeUnload.cargo,'material');
   await tap(p.locator('#action'));assert.equal(await progress(p),3,'Unload outside station must not advance');
   assert.match(await p.locator('#feedback').innerText(),/Return to Unloading bay/);
   assert.deepEqual(await dump('outside-unload-refused'),beforeUnload);
   await coordinate('z',-6,'north','south');await action(4);
   const unloaded=await dump('unloaded');assertNear(unloaded.objects.vehicle,unloaded.objects.unload);assert.equal(unloaded.cargo,null);
   await coordinate('z',8,'north','south');await coordinate('x',8,'left','right');await action(5);
   const complete=await dump('completed');assert(complete.completed);assert.equal(complete.cargo,null);assert.equal(complete.actions.length,5);assert.deepEqual(complete.objects.material,unloaded.objects.material);
   await p.locator('#view').scrollIntoViewIfNeeded();await p.locator('#view').screenshot({path:out+'/'+device+'-complete.png'});
   await tap(p.locator('#reset'));assert.equal(await progress(p),0);const reset=await dump('reset');assert.equal(reset.cargo,null);assert.equal(reset.actions.length,0);
   assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert.deepEqual(r.failed,[]);assert.deepEqual(r.responses,[]);
   results.push({device,completed:true,actions:complete.actions.length,contacts:complete.collisions,loadOutOfBayBlocked:true,unloadOutOfBayBlocked:true,lossStatePreserved:true,offlineAfterLoad:true,draws:await p.evaluate(()=>window.qaDraws),timingMs:timing,gl,voices:await p.evaluate(()=>window.speechSynthesis?.getVoices().length??null),external:r.external,errors:r.errors});
  }finally{await r.ctx.close();}
 }
 console.log(JSON.stringify(results,null,2));
}finally{
 await browser?.close();await new Promise(r=>server.close(r));writeFileSync(out+'/summary.json',JSON.stringify(results,null,2)+'\n');
}
