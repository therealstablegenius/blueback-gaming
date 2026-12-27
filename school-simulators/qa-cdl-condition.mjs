import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {handle} from './worker.mjs';

const out=process.env.QA_OUTPUT_DIR||'evidence/2026-12-27-cdl',root=resolve(process.env.QA_ASSET_DIR||'axiom0-casino/floor');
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
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const device of process.env.QA_DEVICES?.split(',')||['desktop','mobile-emulated']){
  const r=await prepareContext(browser,device),p=r.page;
  const tap=async b=>{if(device==='desktop'){await b.focus();await p.keyboard.press('Enter');}else{await b.scrollIntoViewIfNeeded();await sleep(200);await b.tap();}};
  const action=async n=>{await tap(p.locator('#action'));await p.waitForFunction(n=>document.querySelector('#progress').value===n,n);};
  const choose=async id=>{await p.locator('#object').selectOption(id);assert.equal(await p.locator('#object').inputValue(),id);};
  const dump=async name=>(await download(p,device,name)).run;
  try{
   await p.goto(origin+'/cdl-school',{waitUntil:'domcontentloaded'});
   await p.waitForURL('**/practice3d.html?lab=cdl');await ready(p);
   assert.equal(await p.locator('h1').innerText(),'Commercial vehicle walkaround');
   assert(await p.locator('[data-move=up]').isDisabled());
   await r.ctx.setOffline(true);
   await choose('rig');await action(0);
   assert.match(await p.locator('#feedback').innerText(),/Select Wheel and tire/i);
   await choose('tire');await action(1);
   assert.match(await p.locator('#feedback').innerText(),/red discrepancy marker on the simulated tire sidewall/i);
   await tap(p.locator('#focus'));await tap(p.locator('#zoom-in'));
   await p.locator('#view').scrollIntoViewIfNeeded();await sleep(500);
   await p.locator('#view').screenshot({path:out+'/'+device+'-tire.png'});
   const inspected=await dump('tire-inspected');assert(inspected.objects.tire.inspected);assert(!inspected.objects.tire.reported);
   await lose(p);
   await p.locator('#action').evaluate(e=>e.click());assert.equal(await progress(p),1);
   const lost=await dump('tire-lost');assert.deepEqual(lost,inspected);
   await restore(p);const restored=await dump('tire-restored');assert.deepEqual(restored,inspected);
   await action(2);assert.match(await p.locator('#feedback').innerText(),/discrepancy recorded/i);
   await choose('lamp');await action(3);assert.match(await p.locator('#feedback').innerText(),/Lens is intact in this scenario/i);
   await action(3); // Reject repeat of healthy item before correct hose inspection.
   await choose('hose');await action(4);assert.match(await p.locator('#feedback').innerText(),/red discrepancy marker on the simulated hose covering/i);
   await tap(p.locator('#focus'));await tap(p.locator('#zoom-in'));
   await p.locator('#view').scrollIntoViewIfNeeded();await sleep(500);
   await p.locator('#view').screenshot({path:out+'/'+device+'-hose.png'});
   await action(5);
   await choose('coupling');await action(6);
   const completed=await dump('completed');
   assert(completed.completed);assert.equal(completed.actions.length,6);
   assert(completed.objects.tire.reported&&completed.objects.hose.reported);
   assert(!completed.objects.lamp.reported&&!completed.objects.coupling.reported);
   assert(await p.locator('#action').isDisabled());
   const voices=await p.evaluate(()=>window.speechSynthesis?.getVoices().length??null);
   assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert.deepEqual(r.failed,[]);assert.deepEqual(r.responses,[]);
   results.push({device,actions:completed.actions.length,tireReport:completed.objects.tire.reported,hoseReport:completed.objects.hose.reported,healthyItemsNotReported:!completed.objects.lamp.reported&&!completed.objects.coupling.reported,wrongOrderBlocked:true,lossStatePreserved:true,offlineAfterLoad:true,voiceCount:voices,draws:await p.evaluate(()=>window.qaDraws),external:r.external,errors:r.errors});
  }finally{await r.ctx.close();}
 }
 console.log(JSON.stringify(results,null,2));
}finally{
 await browser?.close();await new Promise(r=>server.close(r));writeFileSync(out+'/summary.json',JSON.stringify(results,null,2)+'\n');
}
