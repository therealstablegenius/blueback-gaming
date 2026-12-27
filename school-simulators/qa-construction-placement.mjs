import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {handle} from './worker.mjs';

const out=process.env.QA_OUTPUT_DIR||'evidence/2026-12-27-construction',root=resolve('axiom0-casino/floor');
mkdirSync(out,{recursive:true});
const env={ASSETS:{fetch:async req=>{
 const name=new URL(req.url).pathname.slice('/casino-floor/'.length);
 const path=name==='three.module.js'?resolve('node_modules/three/build/three.module.js'):resolve(root,name);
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
 await ctx.addInitScript(()=>{window.qaInput=[];for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{window.qaInput.push({type,tag:e.target.tagName,id:e.target.id,pointerType:e.pointerType,x:e.clientX,y:e.clientY});if(window.qaInput.length>50)window.qaInput.shift()},true)});
 let page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));page.on('response',r=>{if(r.status()>=400)responses.push({url:r.url(),status:r.status()});});
 return {ctx,page,errors,external,failed,responses};
}
const progress=page=>page.locator('#progress').evaluate(e=>e.value);
const distance=page=>page.locator('#distance').innerText().then(Number);
async function download(page,device,name,tap){
 let d=page.waitForEvent('download',{timeout:6000});await tap(page.locator('#export'));d=await d;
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
const deviceList=process.env.QA_DEVICES?.split(',')||['desktop','mobile-emulated'];
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const device of deviceList){
  const r=await prepareContext(browser,device),p=r.page;
  const tap=async b=>{if(device==='desktop'){await b.focus();await p.keyboard.press('Enter');}else{await b.scrollIntoViewIfNeeded();await sleep(300);await b.tap();}};
  const action=async n=>{await tap(p.locator('#action'));try{await p.waitForFunction(n=>document.querySelector('#progress').value===n,n,{timeout:3500});}catch(e){console.log(JSON.stringify({device,n,details:await p.locator('#feedback').innerText(),selected:await p.locator('#object').inputValue(),disabled:await p.locator('#action').isDisabled(),progress:await progress(p)}));throw e;}};
  const dump=async(name)=>{const {run}=await download(p,device,name,tap);return run;};
  const move=async(dir,n=1)=>{for(let i=0;i<n;i++)await tap(p.locator('[data-move='+dir+']'));};
  // Reconstruct the initial camera from its published source settings, not from
  // screenshots or direct writes to the run state. Map known sandbox coordinates
  // to actual canvas pointer events. The test runs before any camera controls.
  const point=async xyz=>p.evaluate(async xyz=>{
   const T=await import('/simulation-lab/three.module.js'),b=document.querySelector('canvas').getBoundingClientRect();
   const c=new T.PerspectiveCamera(45,b.width/b.height,.1,180);
   c.position.set(Math.sin(.55)*34*.78,34*.73,Math.cos(.55)*34*.78);c.lookAt(0,0,0);c.updateMatrixWorld(true);
   const q=new T.Vector3(...xyz).project(c);
   if(Math.abs(q.x)>=1||Math.abs(q.y)>=1)throw Error('Expected visible point '+xyz+' NDC '+q.x+','+q.y);
   return {x:b.left+(q.x+1)*b.width/2,y:b.top+(1-q.y)*b.height/2};
  },xyz);
  const cdp=device==='desktop'?null:await r.ctx.newCDPSession(p);
  const pointer=async(type,pt)=>{
   if(device==='desktop'){
    if(type==='start'){await p.mouse.move(pt.x,pt.y);await p.mouse.down();}
    if(type==='move')await p.mouse.move(pt.x,pt.y,{steps:5});
    if(type==='end')await p.mouse.up();
   }else await cdp.send('Input.dispatchTouchEvent',{type:{start:'touchStart',move:'touchMove',end:'touchEnd'}[type],touchPoints:type==='end'?[]:[{x:pt.x,y:pt.y,id:1}]});
  };
  const drag=async(from,to,expect)=>{
    await p.locator('#view').scrollIntoViewIfNeeded();
    const a=await point(from),b=await point(to);
    await pointer('start',a);
    assert.equal(await p.locator('#object').inputValue(),expect,'screen pointer must select actual model');
    await pointer('move',b);await pointer('end');
  };
  try{
   await p.goto(origin+'/casino-floor/specialty-school.html?track=construction',{waitUntil:'domcontentloaded'});
   await p.waitForURL('**/practice3d.html?lab=construction');await ready(p);
   assert.equal(await p.locator('h1').innerText(),'Construction site layout');
   // Ensure the expected module is loaded before going offline (the renderer
   // already imports it, but the independent projection is now cached as well).
   await p.evaluate(()=>import('/simulation-lab/three.module.js'));
   await r.ctx.setOffline(true);
   await action(0); // Selected barrier, but not at destination.
   await p.locator('#object').selectOption('crate');await action(0);
   await drag([-6,.28,5],[-7,0,-5],'bar');
   const positioned=await dump('barrier-positioned');
   assert(Math.hypot(positioned.objects.bar.x+7,positioned.objects.bar.z+5)<.3);
   await action(1);const placed=await dump('barrier-placed');
   assert(placed.objects.bar.placed);assert.equal(placed.objects.bar.x,-7);assert.equal(placed.objects.bar.z,-5);assert.equal(placed.objects.bar.y,.35);
   assert(await p.locator('[data-move=left]').isDisabled());
   // Crate uses accessible directional controls. A raise then move to the
   // correct X/Z but wrong Y must be rejected without awarding progress.
   await p.locator('#object').selectOption('crate');
   await move('up',4);await move('north',19);await action(1);
   await move('down',4);await action(2);
   const withCrate=await dump('crate-placed');
   assert(withCrate.objects.crate.placed);assert.equal(withCrate.objects.crate.x,0);assert.equal(withCrate.objects.crate.z,-5);assert.equal(withCrate.objects.crate.y,.35);
   // Actual pointer drag interrupted by graphics loss. Verify no state advance
   // or stale movement after the renderer returns. Then select a fresh pointer.
   await p.locator('#view').scrollIntoViewIfNeeded();
   const a=await point([6,1.65,5]),mid=await point([6,0,1]),end=await point([7,0,-5]);
   await pointer('start',a);assert.equal(await p.locator('#object').inputValue(),'sign');await pointer('move',mid);
   await lose(p);await pointer('move',end);await pointer('end');
   const lost=await dump('sign-lost');assert.equal(lost.step,2);
   assert(Math.hypot(lost.objects.sign.x-6,lost.objects.sign.z-1)<.3);
   await restore(p);const restored=await dump('sign-restored');assert.deepEqual(restored,lost);
   // Move the stored model using the same real projection and screen controls.
   await drag([restored.objects.sign.x,1.65,restored.objects.sign.z],[7,0,-5],'sign');const endPosition=await dump('sign-positioned');assert(Math.hypot(endPosition.objects.sign.x-7,endPosition.objects.sign.z+5)<.3);await action(3);
   const final=await dump('completed');assert(final.completed);assert.equal(final.actions.length,3);
   assert.equal(final.objects.sign.x,7);assert.equal(final.objects.sign.z,-5);
   assert.deepEqual(final.objects.bar,withCrate.objects.bar);assert.deepEqual(final.objects.crate,withCrate.objects.crate);
   assert(await p.locator('#action').isDisabled());assert(await p.locator('[data-move=left]').isDisabled());
   assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert.deepEqual(r.failed,[]);assert.deepEqual(r.responses,[]);
   results.push({device,actions:final.run?.actions?.length??final.actions.length,pointerModelSelection:true,verticalMismatchRejected:true,placedObjectsLocked:true,lossStatePreserved:true,draws:await p.evaluate(()=>window.qaDraws),errors:r.errors,external:r.external});
  }catch(e){writeFileSync(out+'/'+device+'-input-failure.json',JSON.stringify({events:await p.evaluate(()=>window.qaInput),feedback:await p.locator('#feedback').innerText(),step:await progress(p),selected:await p.locator('#object').inputValue()},null,2)+'\n');throw e;}finally{await r.ctx.close();}
 }
 console.log(JSON.stringify(results,null,2));
}finally{
 await browser?.close();await new Promise(r=>server.close(r));writeFileSync(out+'/summary.json',JSON.stringify(results,null,2)+'\n');
}
