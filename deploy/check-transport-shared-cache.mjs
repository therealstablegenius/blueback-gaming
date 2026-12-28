// Offline release gate. Exact adapter blobs staged outside the branch may be
// supplied as absolute/relative local paths. Never use provider URLs or secrets.
// Worker threads are independent JS heaps, not real Cloudflare isolates/POPs.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';
const NOW=1_800_000_000_000, N=4, CONSUMERS=2, TICK=5000;
const profiles=Object.freeze({
 air:{name:'kmkcAir',age:45000,source:'OBSERVED',env:{KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://air.example.invalid/normalized',KMKC_FEED_TOKEN:'fixture',KMKC_FEED_ATTRIBUTION:'fixture'}},
 rail:{name:'kcRail',age:30000,source:'LIVE',env:{KC_RAIL_MODE:'LIVE',KC_RAIL_URL:'https://rail.example.invalid/normalized',KC_RAIL_TOKEN:'fixture',KC_RAIL_ATTRIBUTION:'fixture'}}
});
function fixture(kind){
 const ts=NOW-profiles[kind].age+1000;
 return kind==='air'?{at:ts,tracks:[{public_id:'anon_fixture_test_0001',public_eligible:true,civil:true,lat:39.123,lon:-94.5928,alt_msl_m:400,heading_deg:45,speed_mps:60,ts_ms:ts,on_ground:false,kind:'prop'}]}:
 {at:ts,source:'LIVE',tracks:[{id:'fixture-car',public_eligible:true,kind:'streetcar',source:'LIVE',lat:39.0999,lon:-94.5835,heading_deg:90,ts_ms:ts,speed_mps:8}]};
}
async function runWorker(){
 // No real fetch can occur even if an adapter disregards the injected fetch.
 globalThis.fetch=async()=>{throw Error('Network disabled in offline gate')};
 const {kind,file}=workerData, p=profiles[kind], f=fixture(kind);
 let seq=0;const pending=new Map();
 parentPort.on('message',m=>{if(m?.type==='reply'&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const handler=(await import(pathToFileURL(file).href))[p.name];assert.equal(typeof handler,'function');
 const fetchStub=async(url,opts)=>{
   assert.equal(url,Object.values(p.env).find(v=>v.startsWith('https:')));
   assert.equal(opts?.headers?.Authorization,'Bearer fixture');
   const id=++seq;const reply=await new Promise(r=>{pending.set(id,r);parentPort.postMessage({type:'bridge',id})});
   return new Response(JSON.stringify(reply.frame),{status:reply.status,headers:{'content-type':'application/json'}});
 };
 const get=async now=>{
   const r=await handler(new Request('https://blueback.example.invalid/local'),p.env,{now,fetch:fetchStub});
   const x=await r.json(), ts=x.tracks?.map(t=>t.ts_ms)??[];
   return {state:x.state,count:ts.length,source:x.source,originalSnapshot:x.at===f.at,
    originalTracks:ts.every(t=>t===f.at),expired:ts.filter(t=>now-t>p.age).length};
 };
 const first=await Promise.all(Array.from({length:CONSUMERS},()=>get(NOW)));
 const later=await get(NOW+TICK);
 parentPort.postMessage({type:'done',first,later});
 parentPort.close();
}
// Parent stands in for the upstream normalized bridge. Its sharedOracle option
// is a SYNTHETIC reference cache, not a deployed broker or proof of a vendor cache.
export async function audit(kind,file,{sharedOracle=false,workerCount=N}={}){
 assert.ok(Object.hasOwn(profiles,kind));assert.ok(Number.isInteger(workerCount)&&workerCount>0&&workerCount<=8);
 let bridgeRequests=0,mockSourceReads=0,held=false;
 const workers=[],frame=fixture(kind);
 const start=()=>new Promise((done,fail)=>{
   const w=new Worker(new URL(import.meta.url),{workerData:{kind,file:resolve(file)}});workers.push(w);
   let completed=false;
   w.on('message',msg=>{
     if(msg?.type==='bridge'){
       bridgeRequests++;
       if(!sharedOracle||!held){mockSourceReads++;held=true;}
       // A small deterministic barrier is unnecessary: all consumers use the
       // same injected logical time; parent cache exists for entire scenario.
       w.postMessage({type:'reply',id:msg.id,status:200,frame});
     }else if(msg?.type==='done'){completed=true;done({first:msg.first,later:msg.later});}
   });
   w.on('error',fail);w.on('exit',code=>{if(!completed)fail(Error('offline worker exited without result'))});
 });
 let results, timer;
 try{results=await Promise.race([Promise.all(Array.from({length:workerCount},start)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('offline gate timeout')),12000)})]);}
 finally{clearTimeout(timer);await Promise.all(workers.map(w=>w.terminate()));}
 const first=results.flatMap(x=>x.first),later=results.map(x=>x.later),p=profiles[kind];
 const initialAccepted=first.filter(x=>x.state==='AVAILABLE'&&x.count===1&&x.originalTracks&&x.source===p.source).length;
 const originalSnapshotPreserved=first.every(x=>x.originalSnapshot);
 const expiredTracks=later.reduce((n,x)=>n+x.expired,0);
 const staleRejected=later.filter(x=>x.state==='STALE'&&x.count===0).length;
 const localSingleFlight=bridgeRequests===workerCount;
 const freshnessPass=initialAccepted===workerCount*CONSUMERS&&originalSnapshotPreserved&&staleRejected===workerCount&&expiredTracks===0;
 const sharedBudgetPass=mockSourceReads===1;
 return {kind,model:sharedOracle?'synthetic-shared-oracle':'no-independent-shared-broker',workers:workerCount,simultaneousConsumers:workerCount*CONSUMERS,
   bridgeRequests,mockSourceReads,localSingleFlight,initialAccepted,originalSnapshotPreserved,staleRejected,expiredTracks,freshnessPass,sharedBudgetPass,gatePass:localSingleFlight&&freshnessPass&&sharedBudgetPass};
}
async function main(){
 const [air,rail,...flags]=process.argv.slice(2);
 if(!air||!rail||flags.some(x=>x!=='--strict')){console.error('Usage: node deploy/check-transport-shared-cache.mjs LOCAL_AIR_MODULE LOCAL_RAIL_MODULE [--strict]');process.exitCode=2;return;}
 const results=[];
 for(const [kind,file] of [['air',air],['rail',rail]]){
   for(const sharedOracle of [false,true])results.push(await audit(kind,file,{sharedOracle}));
 }
 console.log(JSON.stringify({syntheticOnly:true,actualProviderCalls:0,results},null,2));
 if(flags.includes('--strict')&&results.filter(x=>x.model==='no-independent-shared-broker').some(x=>!x.gatePass))process.exitCode=1;
}
if(!isMainThread)await runWorker();
else if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
