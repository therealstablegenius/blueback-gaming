import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {handle} from './worker.mjs';

const out=process.env.QA_OUTPUT_DIR||'evidence/2026-12-27-forklift',root=resolve('axiom0-casino/floor');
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
 let page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));page.on('response',r=>{if(r.status()>=400)responses.push({url:r.url(),status:r.status()});});
 return {ctx,page,errors,external,failed,responses};
}
const progress=page=>page.locator('#progress').evaluate(e=>e.value);
const distance=page=>page.locator('#distance').innerText().then(Number);
async function download(page,device,name){
 let d=page.waitForEvent('download');await page.locator('#export').click();d=await d;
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
const baseline=process.env.QA_BASELINE==='1',devices=baseline?['desktop']:['desktop','mobile-emulated'];
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const device of devices){
  const r=await prepareContext(browser,device),p=r.page;
  const tap=async b=>{
   if(device==='desktop'){await b.focus();await p.keyboard.press('Enter');}
   else await b.tap();
  };
  const move=async(dir,n=1)=>{for(let i=0;i<n;i++)await tap(p.locator('[data-move='+dir+']'));};
  const action=async n=>{await tap(p.locator('#action'));await p.waitForFunction(n=>document.querySelector('#progress').value===n,n);};
  const dump=async(name)=>{const {run}=await download(p,device,(baseline?'before-':'after-')+name);return run;};
  try{
   await p.goto(origin+'/casino-floor/specialty-school.html?track=forklift',{waitUntil:'domcontentloaded'});
   await p.waitForURL('**/practice3d.html?lab=forklift');await ready(p);
   assert.equal(await p.locator('h1').innerText(),'Forklift and material handling');
   await r.ctx.setOffline(true);
   await action(0); // Away from pickup.
   await p.locator('#object').selectOption('pallet');await action(0);assert(await p.locator('[data-move=left]').isDisabled());await p.locator('#object').selectOption('vehicle');
   await move('right',6);await move('north',24);await action(1);
   // Rotate before pickup to verify the initial locked transform as well.
   await move('leftTurn');await action(2);
   const attached=await dump('attached');assert.equal(attached.cargo,'pallet');assert.equal(attached.step,2);
   await move('leftTurn');const rotated=await dump('rotated');
   assert.notEqual(rotated.objects.vehicle.heading,attached.objects.vehicle.heading);
   if(baseline){assert.notEqual(attached.objects.pallet.heading,attached.objects.vehicle.heading);assert.notEqual(rotated.objects.pallet.heading,rotated.objects.vehicle.heading);}
   else{assert.equal(attached.objects.pallet.heading,attached.objects.vehicle.heading);assert.equal(rotated.objects.pallet.heading,rotated.objects.vehicle.heading);}
   assert.equal(rotated.objects.vehicle.x,rotated.objects.pallet.x);assert.equal(rotated.objects.vehicle.z,rotated.objects.pallet.z);
   if(!baseline){
    await lose(p);await p.locator('[data-move=leftTurn]').evaluate(e=>e.click());const lost=await dump('lost');assert.deepEqual(lost,rotated);
    await restore(p);const restored=await dump('restored');assert.deepEqual(restored,rotated);
   }
   await move('right',22);await action(3);
   const arrived=await dump('arrived');assert.equal(arrived.cargo,'pallet');assert.equal(arrived.objects.vehicle.heading,arrived.objects.pallet.heading);
   await action(4);const released=await dump('released');assert.equal(released.cargo,null);assert.equal(released.objects.pallet.y,0);
   await move('south',22);await action(5);
   const completed=await dump('completed');assert(completed.completed);assert.equal(completed.actions.length,5);assert.equal(completed.collisions,0);assert.deepEqual(completed.objects.pallet,released.objects.pallet);
   assert.equal(await p.locator('#action').isDisabled(),true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert.deepEqual(r.failed,[]);assert.deepEqual(r.responses,[]);
   results.push({device,baseline,checkpoints:completed.step,collisions:completed.collisions,attachHeading:[attached.objects.vehicle.heading,attached.objects.pallet.heading],turnHeading:[rotated.objects.vehicle.heading,rotated.objects.pallet.heading],releaseStable:true,draws:await p.evaluate(()=>window.qaDraws),external:r.external,errors:r.errors});
  }finally{await r.ctx.close();}
 }
 console.log(JSON.stringify(results,null,2));
}finally{
 await browser?.close();await new Promise(r=>server.close(r));writeFileSync(out+'/'+(baseline?'before':'after')+'-summary.json',JSON.stringify(results,null,2)+'\n');
}
