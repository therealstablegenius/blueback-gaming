// Independent full 3D ledger exercise on the isolated school Worker; never a production request.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {handle} from '../worker.mjs';
const root=resolve('dist-school-preview/casino-floor'), results=[];
const env={ASSETS:{fetch:async request=>{
 try {
  const file=resolve(root,new URL(request.url).pathname.split('/').at(-1));
  assert(file.startsWith(root+sep)); const bytes=await readFile(file);
  return new Response(bytes,{headers:{'content-type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}});
 }catch{return new Response('Missing',{status:404});}
}}};
const server=createServer(async(req,res)=>{
 try{const response=await handle(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method}),env,()=>{throw Error('No upstream permitted');});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(e.message);}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const startBalance={cash:1000000,units:0,fees:0}, committedBalance={cash:989984,units:1,fees:11};
const canonical=b=>JSON.stringify([b.index,b.previous,b.mode,b.difficulty,b.nonce,b.validator,b.txs.map(t=>[t.id,t.side,t.quantity,t.mark,t.fill,t.fee])]);
const digest=b=>createHash('sha256').update(canonical(b)).digest('hex');
function independentHashes(chain){
 assert.equal(chain.length,2);
 assert.equal(chain[0].previous,'0'.repeat(64));assert.equal(chain[0].txs.length,0);
 assert.equal(chain[0].hash,digest(chain[0]));
 assert.equal(chain[1].previous,chain[0].hash);
 assert.equal(chain[1].index,1);assert.equal(chain[1].mode,'pow');assert.equal(chain[1].difficulty,1);
 assert.match(chain[1].hash,/^0[0-9a-f]{63}$/);assert.equal(chain[1].hash,digest(chain[1]));
 assert.deepEqual(chain[1].txs,[{id:1,side:'BUY',quantity:1,mark:10000,fill:10005,fee:11}]);
}
async function exported(page,mobile){
 const [file]=await Promise.all([page.waitForEvent('download'),mobile?page.locator('#export').tap():page.locator('#export').press('Enter')]);
 assert.equal(file.suggestedFilename(),'blueback-blockchain-practice.json');
 return JSON.parse(await readFile(await file.path(),'utf8'));
}
let browser;
async function check(mobile){
 const viewport=mobile?{width:390,height:844}:{width:1280,height:800};
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 const errors=[],external=[],writes=[];
 try{
  await ctx.route('**/*',route=>{const r=route.request();if(r.method()!=='GET')writes.push(r.method()+' '+r.url());if(r.url().startsWith(origin+'/')&&r.method()==='GET')return route.continue();external.push(r.url());return route.abort();});
  await ctx.addInitScript(()=>{
   window.qaDraws=0;window.qaLost=0;window.qaRestored=0;window.qaFailDigest=false;
   for(const name of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
    const fn=WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name]=function(...args){if(!this.isContextLost())window.qaDraws++;return fn.apply(this,args);};
   }
   document.addEventListener('webglcontextlost',()=>window.qaLost++,true);
   document.addEventListener('webglcontextrestored',()=>window.qaRestored++,true);
   const original=SubtleCrypto.prototype.digest;
   SubtleCrypto.prototype.digest=function(...args){
    if(window.qaFailDigest){window.qaFailDigest=false;return Promise.reject(Error('QA simulated SHA-256 rejection'));}
    return original.apply(this,args);
   };
   window.qaNarration=[];
   if(window.speechSynthesis){speechSynthesis.speak=function(u){window.qaNarration.push(u.text);};}
  });
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
  const response=await p.goto(origin+'/blockchain-school');
  assert.equal(response.status(),200);assert.match(p.url(),/practice3d.html\?lab=blockchain$/);
  await p.waitForFunction(()=>window.qaDraws>0&&document.querySelector('#graphics')?.textContent==='3D workspace ready'&&!document.querySelector('#action')?.disabled);
  assert.equal(await p.locator('input[type=radio],[data-answer]').count(),0);
  assert.equal(await p.locator('#object option').count(),4);
  assert.ok(await p.locator('#view').isVisible());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const timing=await p.evaluate(async()=>{const t=[];await new Promise(done=>{let last;function f(n){if(last!==undefined)t.push(n-last);last=n;if(t.length>=40)done();else requestAnimationFrame(f);}requestAnimationFrame(f)});t.sort((a,b)=>a-b);return Object.fromEntries([['p50',.5],['p95',.95],['p99',.99]].map(([k,q])=>[k,Math.round(t[Math.ceil(q*t.length)-1]*10)/10]));});
  const tap=id=>mobile?p.locator(id).tap():p.locator(id).press('Enter');
  const action=async()=>{if(mobile)await p.locator('#action').tap();else{await p.locator('#view').focus();await p.keyboard.press('Enter');}};
  const select=id=>p.locator('#object').selectOption(id);
  const step=()=>p.locator('#progress').evaluate(e=>e.value);
  const waitStep=n=>p.waitForFunction(n=>document.querySelector('#progress').value===n,n);
  const get=()=>exported(p,mobile);
  // No network even if a browser attempts to fetch; the loaded school assets are self-contained.
  await ctx.setOffline(true);
  const initial=await get();
  assert.equal(initial.trainingOnly,true);assert.equal(initial.lab,'blockchain');
  assert.equal(initial.paper,null);assert.deepEqual(initial.ledger.balance,startBalance);
  assert.equal(initial.ledger.chain.length,1);assert.equal(initial.ledger.pending.length,0);
  await select('audit');await action();assert.equal(await step(),0);
  assert.match(await p.locator('#feedback').textContent(),/Select Fictional client/);
  await select('client');await action();await waitStep(1);
  const queued=await get();assert.equal(queued.ledger.pending.length,1);assert.equal(queued.ledger.chain.length,1);
  assert.deepEqual(queued.ledger.balance,startBalance);assert.deepEqual(queued.ledger.projected,committedBalance);
  await select('node');const before=await get();
  await p.evaluate(()=>window.qaFailDigest=true);await action();
  await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('QA simulated SHA-256 rejection'));
  assert.equal(await step(),1);assert.deepEqual((await get()).ledger,before.ledger);assert.deepEqual((await get()).run,before.run);
  // Real synthetic WebGL fault while a transaction remains pending.
  await p.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');window.qaExt=gl.getExtension('WEBGL_lose_context');if(!window.qaExt)throw Error('WEBGL_lose_context missing');window.qaExt.loseContext();});
  await p.waitForFunction(()=>window.qaLost===1&&document.querySelector('#graphics').textContent.includes('3D interrupted'));
  const stopped=await p.evaluate(()=>window.qaDraws);
  for(const id of ['#action','#object','#reset'])assert.ok(await p.locator(id).isDisabled());
  await p.locator('#view').focus();await p.keyboard.press('Enter');
  assert.equal(await step(),1);assert.deepEqual((await get()).ledger,before.ledger);
  await p.waitForTimeout(1200);await p.evaluate(()=>window.qaExt.restoreContext());
  await p.waitForFunction(()=>window.qaRestored===1&&document.querySelector('#graphics').textContent.includes('resume exercise'));
  assert.ok(await p.locator('#action').isDisabled());assert.equal(await step(),1);
  assert.deepEqual((await get()).ledger,before.ledger);assert.equal(await p.evaluate(()=>window.qaDraws),stopped);
  await tap('#resume-graphics');await p.waitForFunction(n=>window.qaDraws>n,stopped);
  await action();await waitStep(2);
  const committed=await get();assert.equal(committed.ledger.pending.length,0);
  independentHashes(committed.ledger.chain);assert.deepEqual(committed.ledger.balance,committedBalance);
  assert.deepEqual(committed.ledger.projected,committedBalance);assert.equal(committed.ledger.equityCents,999984);
  await select('audit');await action();await waitStep(3);assert.match(await p.locator('#feedback').textContent(),/Hash chain verified/);
  await select('node');await action();await waitStep(4);
  const altered=await get();assert.equal(altered.ledger.fault,1);
  assert.equal(altered.ledger.chain[1].hash,committed.ledger.chain[1].hash);
  assert.notEqual(digest(altered.ledger.chain[1]),altered.ledger.chain[1].hash);
  assert.equal(altered.ledger.chain[1].txs[0].quantity,2);assert.deepEqual(altered.ledger.balance,committedBalance);
  await select('audit');await action();await waitStep(5);assert.match(await p.locator('#feedback').textContent(),/Altered block detected/);
  await select('repair');await action();await waitStep(6);
  const restored=await get();assert.equal(restored.ledger.fault,null);independentHashes(restored.ledger.chain);
  assert.deepEqual(restored.ledger.chain,committed.ledger.chain);assert.deepEqual(restored.ledger.balance,committedBalance);
  await select('audit');await action();await waitStep(7);
  const completed=await get();assert.equal(completed.run.completed,true);assert.equal(completed.ledger.fictional,true);
  assert.deepEqual(completed.run.actions.map(a=>[a.type,a.id,a.operation]),[
   ['ledger','client','queue'],['ledger','node','commit'],['ledger','audit','verify'],
   ['ledger','node','tamper'],['ledger','audit','verifyFault'],['ledger','repair','restore'],['ledger','audit','verify']]);
  assert.ok(await p.locator('#action').isDisabled());
  await tap('#narrate');const narration=await p.evaluate(()=>window.qaNarration);
  // Browser speech request observed if supported; this is not evidence of audible device playback.
  if(await p.evaluate(()=>Boolean(window.speechSynthesis)))assert.deepEqual(narration,['Exercise complete']);
  await tap('#reset');await waitStep(0);
  const reset=await get();assert.equal(reset.ledger.pending.length,0);assert.deepEqual(reset.ledger.balance,startBalance);
  assert.equal(reset.ledger.chain.length,1);assert.deepEqual(reset.ledger.chain[0],committed.ledger.chain[0]);
  await select('client');await action();await waitStep(1);await select('node');await action();await waitStep(2);
  const replay=await get();assert.deepEqual(replay.ledger.chain,committed.ledger.chain);assert.deepEqual(replay.ledger.balance,committedBalance);
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(await ctx.cookies(),[]);
  assert.deepEqual(external,[]);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  const row={viewport,keyboard:!mobile,touch:mobile,fullActions:7,wrongNodeRejected:true,shaFailureRetainedPending:true,
   webglLoss:1,webglRestore:1,requiredResume:true,independentSHA256:true,settlement:committedBalance,tamperDetected:true,
   exactReplay:true,offlineAfterLoad:true,narrationRequest:narration.length,physicalAudioMeasured:false,storage:0,outbound:0,writes:0,
   softwareRendererFrameMs:timing,frameSamples:40};
  results.push(row);console.log('LEDGER_FULL_ACTION_PASS',JSON.stringify(row));
 }finally{await ctx.close();}
}
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await check(false);await check(true);
}finally{
 await mkdir('simkit-ledger-evidence',{recursive:true});
 await writeFile('simkit-ledger-evidence/results.json',JSON.stringify(results,null,2));
 await browser?.close();await new Promise(r=>server.close(r));
}
