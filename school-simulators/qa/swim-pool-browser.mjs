// Independent pool action-room regression, exact packaged school Worker with loopback-only assets.
// Actual desktop and mobile-viewport Chromium; WEBGL_lose_context is a synthetic fault.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { handle } from '../worker.mjs';
const baseline=process.argv.includes('--baseline'),assetRoot=resolve(process.env.SIMKIT_ASSET_DIR||'dist-school-preview/casino-floor');
const mode=baseline?'baseline':'candidate',results=[],metricsOnly=process.argv.includes('--metrics-only');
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
 const profile=mobile?'mobile-touch':'desktop-keyboard';
 const context=await browser.newContext(mobile
   ? {viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}
   : {viewport:{width:1280,height:800},deviceScaleFactor:1});
 const requests=[],errors=[];
 try {
   await context.route('**/*',r=>{
     const request=r.request();
     if(request.method()==='GET'&&request.url().startsWith(origin+'/'))return r.continue();
     requests.push(request.method()+' '+request.url());
     return r.abort();
   });
   await context.addInitScript(()=>{
     window.draws=0;
     window.losses=0;
     window.restores=0;
     window.spoken=[];
     for(const name of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
       const original=WebGL2RenderingContext.prototype[name];
       WebGL2RenderingContext.prototype[name]=function(...args){
         if(!this.isContextLost())window.draws++;
         return original.apply(this,args);
       };
     }
     document.addEventListener('webglcontextlost',()=>window.losses++,true);
     document.addEventListener('webglcontextrestored',()=>window.restores++,true);
     if(window.speechSynthesis){
       const speak=speechSynthesis.speak.bind(speechSynthesis);
       speechSynthesis.speak=utterance=>{
         window.spoken.push(utterance.text);
         speak(utterance);
       };
     }
   });
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
   const response=await page.goto(origin+'/swim-school');
   assert.equal(response.status(),200);
   assert.match(page.url(),/practice3d.html\?lab=swim$/);
   await page.waitForFunction(()=>window.draws>0&&document.querySelector('#graphics').textContent==='3D workspace ready');
   assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   await page.evaluate(async()=>{
     // Observe actual descendants of the selectable swimmer model. No scene
     // mutator is exposed, and no production asset response is substituted.
     const {Object3D}=await import('/simulation-lab/three.module.js');
     const original=Object3D.prototype.updateMatrix;
     window.poseSamples=new Map();
     Object3D.prototype.updateMatrix=function(...args){
       let ancestor=this.parent;
       while(ancestor&&!ancestor.userData.id)ancestor=ancestor.parent;
       if(ancestor?.userData.id==='vehicle'){
         const sample=window.poseSamples.get(this.uuid)||{name:this.name,poses:new Set()};
         if(sample.poses.size<12)sample.poses.add(this.quaternion.toArray().map(n=>n.toFixed(5)).join(','));
         window.poseSamples.set(this.uuid,sample);
       }
       return original.apply(this,args);
     };
   });
   const press=selector=>mobile?page.locator(selector).tap():page.locator(selector).press('Enter');
   const progress=()=>page.locator('#progress').evaluate(e=>e.value);
   const motion=async(direction,count)=>{
     for(let i=0;i<count;i++)await press('[data-move="'+direction+'"]');
   };
   const poseCounts=()=>page.evaluate(()=>Array.from(window.poseSamples.values(),s=>[s.name,s.poses.size]));
   await press('#action');
   assert.equal(await progress(),0,'spawn cannot earn checkpoint credit');
   assert.match(await page.locator('#feedback').textContent(),/closer to Lane midpoint/);
   if(await page.evaluate(()=>Boolean(window.speechSynthesis))){
     const objective=await page.locator('#objective').textContent();
     await press('#narrate');
     assert.deepEqual(await page.evaluate(()=>window.spoken),[objective]);
   }
   await motion('right',2);
   await press('#focus');
   for(let i=0;i<4;i++)await press('#zoom-in');
   await page.waitForTimeout(400);
   await mkdir('simkit-swim-evidence',{recursive:true});
   if(!metricsOnly)await page.screenshot({path:'simkit-swim-evidence/'+mode+'-'+profile+'.jpg',type:'jpeg',quality:80});
   const metrics=await page.evaluate(async()=>{
     const gl=document.querySelector('#view').getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info');
     const a=[];let p;for(let i=0;i<72;i++){const t=await new Promise(requestAnimationFrame);if(i>=12&&p!==undefined)a.push(t-p);p=t;}
     a.sort((x,y)=>x-y);return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],sampleCount:a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],p99:a[Math.floor(a.length*.99)],reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
   });
   if(metricsOnly){const result={mode,profile,metrics};results.push(result);console.log('SWIM_METRICS',JSON.stringify(result));return;}
   await motion('right',3);
   await motion('north',13);
   await page.waitForFunction(()=>Number(document.querySelector('#distance').textContent)>9);
   await page.waitForFunction(()=>window.poseSamples.size>0);
   await press('#action');
   assert.equal(await progress(),1);
   const first=await exported(page);
   assert.equal(first.lab,'swim');
   assert.ok(first.trainingOnly);
   assert.equal(first.run.actions[0].target,'g1');
   assert.ok(Math.abs(first.run.objects.vehicle.x+5)<=1.5);
   assert.ok(Math.abs(first.run.objects.vehicle.z-1)<=1.5);
   const poses=await poseCounts();
   {
     const joints=poses.filter(([name])=>/^swim-(shoulder|hip)-(left|right)$/.test(name));
     assert.equal(joints.length,4);
     assert.ok(joints.every(([,count])=>count>=3),'all four rendered joints must articulate');
     await page.evaluate(()=>window.poseSamples.clear());
     await page.waitForFunction(()=>window.poseSamples.size>0);
     await page.waitForTimeout(300);
     assert.ok((await poseCounts()).every(([,count])=>count===1),'no stroke advance without displacement');
     await page.evaluate(()=>{
       const gl=document.querySelector('#view').getContext('webgl2');
       window.lose=gl.getExtension('WEBGL_lose_context');
       if(!window.lose)throw Error('WEBGL_lose_context unavailable');
       window.lose.loseContext();
     });
     await page.waitForFunction(()=>window.losses===1&&document.querySelector('#graphics').textContent.includes('3D interrupted'));
     const draws=await page.evaluate(()=>window.draws);
     assert.ok(await page.locator('[data-move="north"]').isDisabled());
     await page.locator('#view').focus();
     await page.keyboard.press('ArrowUp');
     assert.deepEqual((await exported(page)).run,first.run);
     assert.equal(await page.evaluate(()=>window.draws),draws);
     await page.waitForTimeout(1200);
     await page.evaluate(()=>window.lose.restoreContext());
     await page.waitForFunction(()=>window.restores===1&&document.querySelector('#resume-graphics').hidden===false);
     assert.deepEqual((await exported(page)).run,first.run);
     await press('#resume-graphics');
     await page.waitForFunction(before=>window.draws>before,draws);
     await motion('north',20);
     await press('#action');
     assert.equal(await progress(),2);
     await motion('south',33);
     await press('#action');
     assert.equal(await progress(),3);
     const finished=await exported(page);
     assert.deepEqual(Object.keys(finished).sort(),['lab','paper','run','trainingOnly']);
     assert.equal(finished.paper,null);
     assert.equal(finished.run.completed,true);
     assert.equal(finished.run.collisions,0);
     assert.deepEqual(finished.run.actions.map(a=>a.target),['g1','g2','g3']);
     assert.equal((await page.locator('#action').isDisabled()),true);
     await press('#reset');
     const reset=await exported(page);
     assert.equal(reset.run.step,0);
     assert.equal(reset.run.distance,0);
     assert.deepEqual(reset.run.actions,[]);
   }
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(await context.cookies(),[]);
   assert.deepEqual(requests,[]);
   assert.deepEqual(errors,[]);
   const result={mode,profile,checkpoints:3,joints:poses.filter(([name])=>name.startsWith('swim-')).length,
     maxPoseSamples:Math.max(...poses.map(([,count])=>count)),idleStable:true,metrics,
     graphicsRecovery:true,privacy:true,narrationRequests:await page.evaluate(()=>window.spoken.length)};
   results.push(result);
   console.log('SWIM_RESULT',JSON.stringify(result));
 }finally{
   await context.close();
 }
}
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await check(false);
 await check(true);
}finally{
 await mkdir('simkit-swim-evidence',{recursive:true});
 await writeFile('simkit-swim-evidence/'+mode+(metricsOnly?'-metrics':'')+'.json',JSON.stringify(results,null,2)+'\n');
 await browser?.close();
 await new Promise(resolve=>server.close(resolve));
}

