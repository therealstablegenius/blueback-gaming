// Forklift handling-bay regression, exact packaged school Worker with loopback-only assets.
// Actual desktop and mobile-viewport Chromium; WEBGL_lose_context is a synthetic fault.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { handle } from '../worker.mjs';
const baseline=process.argv.includes('--baseline'),assetRoot=resolve(process.env.SIMKIT_ASSET_DIR||'dist-school-preview/casino-floor');
const mode=baseline?'baseline':'candidate',results=[];
const env={ASSETS:{fetch:async req=>{try{
 const n=new URL(req.url).pathname;
 const file=resolve(assetRoot,n.split('/').pop());assert(file.startsWith(assetRoot+sep));
 const bytes=await readFile(file),type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
 return new Response(bytes,{headers:{'content-type':type}});
 }catch{return new Response('Missing',{status:404});}}}};
const server=createServer(async(req,res)=>{try{
 const response=await handle(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method}),env,()=>{throw Error('Network upstream prohibited');});
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(e.message);}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
async function exported(page){
 const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
 return JSON.parse(await readFile(await file.path(),'utf8'));
}
async function check(mobile) {
 const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
 const external=[], writes=[], errors=[];
 try {
  await context.route('**/*',route=>{
   const request=route.request();
   if(request.method()!=='GET')writes.push(request.method());
   if(request.method()==='GET'&&request.url().startsWith(origin+'/'))return route.continue();
   external.push(request.url());
   return route.abort();
  });
  await context.addInitScript(()=>{
   window.draws=0;window.losses=0;window.restores=0;window.spoken=[];
   for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const original=WebGL2RenderingContext.prototype[method];
    WebGL2RenderingContext.prototype[method]=function(...args){if(!this.isContextLost())window.draws++;return original.apply(this,args);};
   }
   document.addEventListener('webglcontextlost',()=>window.losses++,true);
   document.addEventListener('webglcontextrestored',()=>window.restores++,true);
   if('speechSynthesis' in window)window.speechSynthesis.speak=utterance=>window.spoken.push(utterance.text);
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('/favicon.ico'))errors.push(response.status()+' '+response.url());});
  const response=await page.goto(origin+'/specialty-school?track=forklift');
  assert.equal(response.status(),200);
  assert.match(page.url(),/practice3d.html\?lab=forklift$/);
  await page.waitForFunction(()=>document.querySelector('#graphics')?.textContent==='3D workspace ready'&&window.draws>0);
  assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
  const invoke=locator=>mobile?locator.tap():locator.press('Enter');
  const act=()=>invoke(page.locator('#action'));
  const step=()=>page.locator('#progress').evaluate(node=>node.value);
  const move=async(direction,count)=>{const control=page.locator('[data-move="'+direction+'"]');for(let n=0;n<count;n++)await invoke(control);};
  const snapshot=()=>exported(page);
  const radius=1.5;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  await invoke(page.locator('#narrate'));
  assert.deepEqual(await page.evaluate(()=>window.spoken),['Maneuver into the pickup bay']);
  await act();assert.equal(await step(),0);
  await move('north',24);await move('right',6);
  await act();assert.equal(await step(),1);
  await move('left',5);
  const leftPickup=await snapshot();
  assert.ok(distance(leftPickup.run.objects.vehicle,leftPickup.run.objects.pickup)>radius);
  await act();assert.equal(await step(),baseline?2:1);
  if(!baseline)assert.deepEqual((await snapshot()).run,leftPickup.run);
  await move('right',5);
  if(!baseline){await act();assert.equal(await step(),2);}
  const attached=await snapshot();
  assert.equal(attached.run.cargo,'pallet');
  assert.ok(distance(attached.run.objects.vehicle,attached.run.objects.pallet)<1);
  if(!baseline){
   await page.evaluate(()=>{
    const gl=document.querySelector('#view').getContext('webgl2');
    window.glFault=gl.getExtension('WEBGL_lose_context');
    if(!window.glFault)throw Error('Context loss extension missing');
    window.glFault.loseContext();
   });
   await page.waitForFunction(()=>window.losses===1&&document.querySelector('#graphics')?.textContent.includes('3D interrupted'));
   const draws=await page.evaluate(()=>window.draws);
   assert.ok(await page.locator('#action').isDisabled());
   assert.ok(await page.locator('[data-move="right"]').isDisabled());
   assert.deepEqual((await snapshot()).run,attached.run);
   await page.waitForTimeout(1200);
   await page.evaluate(()=>window.glFault.restoreContext());
   await page.waitForFunction(()=>window.restores===1&&document.querySelector('#graphics')?.textContent.includes('resume exercise'));
   assert.ok(await page.locator('#action').isDisabled());
   assert.deepEqual((await snapshot()).run,attached.run);
   await invoke(page.locator('#resume-graphics'));
   await page.waitForFunction(before=>window.draws>before,draws);
  }
  await move('right',22);await act();assert.equal(await step(),3);
  await move('north',5);
  const leftStorage=await snapshot();
  assert.ok(distance(leftStorage.run.objects.vehicle,leftStorage.run.objects.drop)>radius);
  assert.ok(distance(leftStorage.run.objects.vehicle,leftStorage.run.objects.pallet)<1);
  if(!baseline){
   await act();assert.equal(await step(),3);assert.deepEqual((await snapshot()).run,leftStorage.run);
   await move('south',5);
  }
  await act();assert.equal(await step(),4);
  if(baseline)await move('south',5);
  const released=await snapshot();
  assert.equal(released.run.cargo,null);
  const placement=distance(released.run.objects.pallet,released.run.objects.drop);
  if(baseline)assert.ok(placement>radius);else assert.equal(placement,0);
  await move('south',22);await move('right',2);await act();assert.equal(await step(),5);
  const done=await snapshot();
  assert.equal(done.lab,'forklift');
  assert.equal(done.trainingOnly,true);
  assert.ok(done.run.completed);
  assert.deepEqual(done.run.actions.map(a=>a.operation??a.target),['pickup','attach','drop','release','park']);
  assert.equal(distance(done.run.objects.pallet,released.run.objects.pallet),0);
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(await context.cookies(),[]);
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);assert.deepEqual(external,[]);
  const record={mode,viewport:mobile?'390x844 touch':'1280x800 keyboard',steps:done.run.step,
   acceptedHandlingOutsideBay:baseline,placementFromStorageCenter:placement,
   lossRestored:!baseline,narrationEvent:1,outbound:external.length,writes:writes.length};
  results.push(record);
  console.log('FORKLIFT_RESULT',JSON.stringify(record));
 }finally{await context.close();}
}
try {
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await check(false);await check(true);
}finally{
 await mkdir('simkit-forklift-evidence',{recursive:true});
 await writeFile('simkit-forklift-evidence/'+mode+'.json',JSON.stringify(results,null,2));
 await browser?.close();await new Promise(done=>server.close(done));
}
