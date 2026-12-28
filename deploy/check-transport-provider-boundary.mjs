// OFFLINE diagnostic only. Supply exact local adapter + bridge files.
// No provider account, credentials, aircraft records, server or network is used.
// Deliberately tests a historical, UNAPPROVED bridge as a negative-control gate;
// success here never authorizes this provider or proves cross-host coordination.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { strict as assert } from 'node:assert';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const NOW=1800000000000, TOKEN='fixture-not-a-secret-0000000000000000';
const FIXTURE_URL='https://bridge.example.invalid/normalized';
const env={KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:FIXTURE_URL,
 KMKC_FEED_TOKEN:TOKEN,KMKC_FEED_ATTRIBUTION:'offline fixture only'};
const count=(arr,p)=>arr.filter(p).length;
const denyNetwork=()=>{globalThis.fetch=async()=>{throw Error('Network forbidden in offline diagnostic');}};
const urlFor=file=>pathToFileURL(resolve(file)).href;
const blobSHA=file=>{const b=readFileSync(file);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const request=()=>new Request(FIXTURE_URL,{headers:{authorization:'Bearer '+TOKEN}});
function fakeUpstream({first429=false}={}){
  let usage=0,flights=0;
  return {
    counts:()=>({usage,flights}),
    fetch:async(url,opts)=>{
      assert.equal(opts?.method,'GET');
      assert.equal(opts?.redirect,'error');
      assert.equal(opts?.headers?.['x-apikey'],'synthetic-not-a-real-key');
      // Consume only an in-memory URL constructed by the exact legacy source.
      // The stub deliberately never logs URLs or forwards requests.
      const path=new URL(url).pathname;
      if(path.endsWith('/account/usage')){usage++;return Response.json({total_cost:0});}
      assert.ok(path.endsWith('/flights/search'),'unexpected mock path');
      flights++;
      if(first429&&flights===1)return new Response('',{status:429,headers:{'Retry-After':'900'}});
      return Response.json({num_pages:1,flights:[]});
    }
  };
}
function makeFixture(bridge,upstream,clock){
 const dir=mkdtempSync(join(tmpdir(),'bb-offline-boundary-'));
 const ledgerPath=join(dir,'ledger.ndjson');writeFileSync(ledgerPath,'',{mode:0o600});
 let ledger;
 const open=()=>{
   ledger=new bridge.SpendLedger(ledgerPath,{dailyCents:30,monthlyCents:30,intervalMs:30000});
   return bridge.createBridge({apiKey:'synthetic-not-a-real-key',token:TOKEN,
    pseudonymKey:TOKEN,registry:new Map([['fixture-only',{expiry:NOW+7200000}]]),
    altitudeReference:'CONFIRMED_MSL_HUNDREDS_FT',ledger,enabled:true,fetchImpl:upstream.fetch,clock});
 };
 return {open,close:()=>ledger?.close(),ledgerPath,stats:()=>ledger.entries.length,
  clean:()=>{ledger?.close();rmSync(dir,{recursive:true,force:true});}};
}
async function consumer(){
 denyNetwork();
 const handler=(await import(urlFor(workerData.air))).kmkcAir;
 assert.equal(typeof handler,'function');
 let seq=0;const pending=new Map();
 parentPort.on('message',m=>{if(m?.type==='reply'&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}});
 async function stub(url,opts){
   assert.equal(url,FIXTURE_URL);assert.equal(opts.headers.Authorization,'Bearer '+TOKEN);
   const id=++seq;const reply=await new Promise(r=>{pending.set(id,r);parentPort.postMessage({type:'bridge',id});});
   return new Response(reply.body,{status:reply.status,headers:{'content-type':'application/json'}});
 }
 const call=async()=>{
  const r=await handler(new Request('https://blueback.example.invalid/local'),env,{now:NOW,fetch:stub});
  const b=await r.json();
  return {state:b.state,count:b.tracks.length,originalTime:b.at===NOW};
 };
 const results=await Promise.all([call(),call()]);
 parentPort.postMessage({type:'done',results});parentPort.close();
}
async function independentHeaps(air,bridge){
 const upstream=fakeUpstream(),fixture=makeFixture(bridge,upstream,()=>NOW);
 const workers=[];let requests=0,timer;
 try{
  const handle=fixture.open();
  // Ledger lock should prevent a second holder on the SAME host; not a distributed lock.
  assert.throws(()=>new bridge.SpendLedger(fixture.ledgerPath),{code:'EEXIST'});
  const start=()=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{air}});workers.push(w);
    let completed=false;
    w.on('message',async m=>{
      try{
        if(m?.type==='bridge'){
          requests++;const response=await handle(request());
          w.postMessage({type:'reply',id:m.id,status:response.status,body:await response.text()});
        }else if(m?.type==='done'){completed=true;resolve(m.results);}
      }catch(e){reject(e);}
    });
    w.on('error',reject);w.on('exit',()=>{if(!completed)reject(Error('worker exited without result'));});
  });
  const results=(await Promise.race([Promise.all(Array.from({length:4},start)),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('offline test timeout')),12000);})])).flat();
  return {heaps:4,consumers:8,bridgeRequests:requests,mockSourceReads:upstream.counts().flights,
   mockUsageReads:upstream.counts().usage,fictionalReservations:fixture.stats(),sameHostExclusiveLock:true,
   availableEmpty:count(results,r=>r.state==='AVAILABLE'&&r.count===0&&r.originalTime),
   tracks:results.reduce((n,r)=>n+r.count,0)};
 }finally{clearTimeout(timer);await Promise.all(workers.map(w=>w.terminate()));fixture.clean();}
}
async function rateLimit(bridge,restart){
 let now=NOW;
 const upstream=fakeUpstream({first429:true}),f=makeFixture(bridge,upstream,()=>now);
 try{
  let handle=f.open();
  const first=await handle(request());const initialReads=upstream.counts().flights;
  // 301 seconds exceeds the legacy five-minute backoff, less than 900 seconds.
  // Restart scenario uses 31 seconds, also past persisted minimum interval.
  now+=restart?31000:301000;
  if(restart){f.close();handle=f.open();}
  const second=await handle(request());const subsequentReads=upstream.counts().flights-initialReads;
  return {restart,firstStatus:first.status,advanceSeconds:(now-NOW)/1000,providerRetryAfterSeconds:900,
    subsequentStatus:second.status,mockReadsBeforeDeadline:subsequentReads,pass:subsequentReads===0};
 }finally{f.clean();}
}
export async function audit(airFile,bridgeFile){
 denyNetwork();
 const air=resolve(airFile),bridgePath=resolve(bridgeFile);
 const bridge=await import(urlFor(bridgePath));
 const concurrency=await independentHeaps(air,bridge);
 const rateLimits=[await rateLimit(bridge,false),await rateLimit(bridge,true)];
 const singleHostPass=concurrency.bridgeRequests===4&&concurrency.mockSourceReads===1&&
   concurrency.mockUsageReads===1&&concurrency.fictionalReservations===1&&concurrency.availableEmpty===8&&concurrency.tracks===0;
 return {offlineOnly:true,actualProviderRequests:0,charges:0,airBlob:blobSHA(air),bridgeBlob:blobSHA(bridgePath),
  concurrency,singleHostPass,rateLimits,rateLimitPass:rateLimits.every(x=>x.pass),
  gatePass:singleHostPass&&rateLimits.every(x=>x.pass),distributedCacheProven:false};
}
if(!isMainThread)await consumer();
else if(process.argv[1]&&import.meta.url===urlFor(process.argv[1])){
 const [air,bridge,...flags]=process.argv.slice(2);
 if(!air||!bridge||flags.some(x=>x!=='--strict')){
   console.error('Usage: node deploy/check-transport-provider-boundary.mjs LOCAL_AIR_MODULE LOCAL_BRIDGE_MODULE [--strict]');process.exitCode=2;
 }else{
   const result=await audit(air,bridge);console.log(JSON.stringify(result,null,2));
   if(flags.includes('--strict')&&!result.gatePass)process.exitCode=1;
 }
}
