import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {handle} from './worker.mjs';
import {validateChain} from '../axiom0-casino/floor/simkit-blockchain.js';

const out=process.env.QA_OUTPUT_DIR||'evidence/2026-12-27',root=resolve('axiom0-casino/floor');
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
function checkExportHashes(chain){
 return chain.map((b,i)=>{
  const payload=JSON.stringify([b.index,b.previous,b.mode,b.difficulty,b.nonce,b.validator,b.txs.map(t=>[t.id,t.side,t.quantity,t.mark,t.fill,t.fee])]);
  const hash=createHash('sha256').update(payload).digest('hex');
  return {index:i,hashMatches:hash===b.hash,linkMatches:b.previous===(i?chain[i-1].hash:'0'.repeat(64)),proofMatches:b.mode!=='pow'||hash.startsWith('0'.repeat(b.difficulty))};
 });
}
function assertQuiet(run){assert.deepEqual(run.errors,[]);assert.deepEqual(run.external,[]);assert.deepEqual(run.responses,[]);assert.deepEqual(run.failed,[]);}
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const device of ['desktop','mobile-emulated']){
  const r=await prepareContext(browser,device),p=r.page;
  try{
   await p.goto(origin+'/casino-floor/specialty-school.html?track=tugboat',{waitUntil:'domcontentloaded'});
   await p.waitForURL('**/practice3d.html?lab=tugboat');
   await ready(p);assert.equal(await p.locator('h1').innerText(),'Tugboat harbor maneuvering');
   await r.ctx.setOffline(true);
   // Wrong checkpoint while vessel is away must not award any task.
   await p.locator('#action').click();assert.equal(await progress(p),0);
   // Hold a physical-input simulation across real loss and restore.
   const moving=p.locator('[data-move=forward]');
   let cdp, touch;
   if(device==='desktop'){await p.locator('#view').focus();await p.keyboard.down('w');}
   else {
    await moving.scrollIntoViewIfNeeded();const b=await moving.boundingBox();touch={x:b.x+b.width/2,y:b.y+b.height/2,id:1};
    cdp=await r.ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});
   }
   await p.waitForFunction(()=>Number(document.querySelector('#distance').textContent)>.5);
   await lose(p);let atLoss=await distance(p);
   await sleep(250);assert.equal(await distance(p),atLoss);
   // Enter, pointer and scripted button clicks remain guarded.
   await p.locator('#view').focus();await p.keyboard.press('Enter');await moving.evaluate(e=>e.click());assert.equal(await distance(p),atLoss);assert.equal(await progress(p),0);
   const lost=await download(p,device,'tugboat-lost');
   await restore(p);await sleep(270);
   assert.equal(await distance(p),atLoss,'stale held control moved vessel after restore');
   const restored=await download(p,device,'tugboat-restored');
   assert.deepEqual(restored.run,lost.run,'logical state changed across restore');
   if(device==='desktop')await p.keyboard.up('w');else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   let beforeTap=await distance(p);if(device==='desktop'){await moving.focus();await p.keyboard.press('Enter');}else await moving.tap();await p.waitForFunction(d=>Number(document.querySelector('#distance').textContent)>d,beforeTap);
   // Complete one real checkpoint with repeated actual UI movement from exported position.
   const curr=await download(p,device,'tugboat-moved');
   let o=curr.run.objects.vehicle,t=curr.run.objects.g1;
   for(const [dir,n] of [[o.x<t.x?'right':'left',Math.round(Math.abs(o.x-t.x)/.54)],[o.z<t.z?'south':'north',Math.round(Math.abs(o.z-t.z)/.54)]]){
    for(let i=0;i<n;i++){const b=p.locator('[data-move='+dir+']');if(device==='desktop'){await b.focus();await p.keyboard.press('Enter');}else await b.tap();}
   }
   if(device==='desktop'){await p.locator('#action').focus();await p.keyboard.press('Enter');}else await p.locator('#action').tap();
   await p.waitForFunction(()=>document.querySelector('#progress').value===1);
   const completed=await download(p,device,'tugboat-checkpoint');assert.equal(completed.run.collisions,0);assert.equal(completed.run.actions.filter(x=>x.type==='drive').length,1);
   assertQuiet(r);
   results.push({device,room:'tugboat',sourceRoute:'legacy Worker redirect',atLoss,restoredDistance:restored.run.distance,afterNewInput:curr.run.distance,checkpointTasks:completed.run.step,draws:await p.evaluate(()=>window.qaDraws),offlineAfterLoad:true,staleInputCleared:true,errors:r.errors,external:r.external});
  }finally{await r.ctx.close();}
  const q=await prepareContext(browser,device),l=q.page;
  try{
   await l.goto(origin+'/blockchain-school',{waitUntil:'domcontentloaded'});await l.waitForURL('**/practice3d.html?lab=blockchain');await ready(l);await q.ctx.setOffline(true);
   await l.locator('#object').selectOption('node');await l.locator('#action').click();assert.equal(await progress(l),0);
   const action=async (id,n)=>{await l.locator('#object').selectOption(id);if(device==='desktop'){await l.locator('#action').focus();await l.keyboard.press('Enter');}else await l.locator('#action').tap();await l.waitForFunction(n=>document.querySelector('#progress').value===n,n);};
   await action('client',1);
   await l.locator('#object').selectOption('node');await lose(l);
   await l.locator('#action').evaluate(e=>e.click());assert.equal(await progress(l),1);
   const pending=await download(l,device,'ledger-pending');assert.equal(pending.ledger.pending.length,1);assert.equal(pending.ledger.chain.length,1);
   await restore(l);
   const afterRestore=await download(l,device,'ledger-restored-pending');assert.deepEqual(afterRestore.ledger,pending.ledger);assert.deepEqual(afterRestore.run,pending.run);
   if(device==='desktop'){
    // Inject a transient local SHA-256 failure. A failed commit must retain the
    // pending transaction and must not award a completed workflow step.
    await l.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let once=true;crypto.subtle.digest=(...a)=>{if(once){once=false;return Promise.reject(Error('Injected digest failure'))}return digest(...a)}});
    await l.locator('#object').selectOption('node');await l.locator('#action').click();
    await l.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Injected digest failure')&&!document.querySelector('#action').disabled);
    let failed=await download(l,device,'ledger-digest-failure');assert.equal(failed.run.step,1);assert.deepEqual(failed.ledger,pending.ledger);
    await l.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let once=true;crypto.subtle.digest=(...a)=>{if(once){once=false;return new Promise((resolve,reject)=>{window.qaHeldDigest=()=>digest(...a).then(resolve,reject)})}return digest(...a)}});
    // A commit accepted while visible may finish atomically if its graphics
    // context is lost before the digest completes; no second action is accepted.
    await l.locator('#action').click();await l.waitForFunction(()=>typeof window.qaHeldDigest==='function');
    await lose(l);assert.equal(await progress(l),1);
    await l.locator('#action').evaluate(e=>e.click());await l.evaluate(()=>window.qaHeldDigest());
    await l.waitForFunction(()=>document.querySelector('#progress').value===2);
    let committed=await download(l,device,'ledger-inflight-complete');assert.equal(committed.ledger.chain.length,2);assert.equal(committed.ledger.chain[1].txs.length,1);assert.equal(committed.ledger.pending.length,0);
    await restore(l);let resumed=await download(l,device,'ledger-inflight-restored');assert.deepEqual(resumed.ledger,committed.ledger);assert.equal(resumed.run.actions.length,2);
   }else await action('node',2);
   await action('audit',3);await action('node',4);
   const corrupted=await download(l,device,'ledger-tampered');assert.equal(corrupted.ledger.fault,1);let invalid=await validateChain(corrupted.ledger.chain);assert.equal(invalid.valid,false);assert.match(invalid.errors[0].reason,/SHA-256/);assert.equal(checkExportHashes(corrupted.ledger.chain)[1].hashMatches,false);
   await action('audit',5);
   await lose(l);const faultAtLoss=await download(l,device,'ledger-fault-lost');assert.equal(faultAtLoss.ledger.fault,1);
   await restore(l);const faultRestored=await download(l,device,'ledger-fault-restored');assert.deepEqual(faultRestored.ledger,faultAtLoss.ledger);
   await action('repair',6);await action('audit',7);assert.match(await l.locator('#feedback').innerText(),/Hash chain verified/);
   const final=await download(l,device,'ledger-complete');assert.equal(final.run.completed,true);assert.equal(final.run.actions.length,7);assert.equal(final.ledger.fault,null);assert.equal(final.ledger.fictional,true);
   const verification=await validateChain(final.ledger.chain);assert.equal(verification.valid,true);assert.deepEqual(verification.balance,final.ledger.balance);
   const independentlyRecomputed=checkExportHashes(final.ledger.chain);assert.ok(independentlyRecomputed.every(b=>b.hashMatches&&b.linkMatches&&b.proofMatches));
   assert.equal(final.ledger.balance.units,1);assert.equal(final.ledger.pending.length,0);
   assertQuiet(q);
   results.push({device,room:'blockchain',sourceRoute:'legacy Worker redirect',actions:final.run.actions.length,tamperRejected:true,restoredVerified:true,independentHashCheck:independentlyRecomputed,balance:verification.balance,offlineAfterLoad:true,pendingAndFaultPreserved:true,digestFailureAndInflight:device==='desktop'?'passed':'not tested',draws:await l.evaluate(()=>window.qaDraws),errors:q.errors,external:q.external});
  }finally{await q.ctx.close();}
 }
 // Device lacking WebGL: initialization failure must not award fictitious credit.
 const r=await prepareContext(browser,'mobile-emulated');
 try{
  await r.ctx.addInitScript(()=>{let f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...a){return type.startsWith('webgl')?null:f.call(this,type,...a);}});
  await r.page.goto(origin+'/casino-floor/specialty-school.html?track=airplane-preflight');await r.page.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('unavailable'));
  assert.equal(await r.page.locator('#action').isDisabled(),true);await r.page.locator('#view').focus();await r.page.keyboard.press('Enter');assert.equal(await progress(r.page),0);
  assertQuiet(r);results.push({device:'mobile-emulated',room:'airplane-preflight',noWebGL:true,progress:0,actionDisabled:true,errors:r.errors,external:r.external});
 }finally{await r.ctx.close();}
 console.log(JSON.stringify(results,null,2));
}finally{
 await browser?.close();await new Promise(r=>server.close(r));writeFileSync(out+'/movement-ledger-summary.json',JSON.stringify(results,null,2)+'\n');
}
