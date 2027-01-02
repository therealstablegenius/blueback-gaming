import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,chmod,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {initializeAttemptLedger as init,reserveObservationAttempt as reserve,finishObservationAttempt as completeTransport} from './observation-attempt-ledger.mjs';
const D=86400000,H=3600000,now=Math.floor(1800000000000/D)*D+2*H;
import {REVIEW_WRITE_OUT} from './adsblol-curl-result.mjs';
const marker=REVIEW_WRITE_OUT.replace('%{stderr}','').split('%{http_code}')[0];
const ok={solePoller:true,completeHistory:true,termsUnchanged:true};
// Existing accounting tests now exercise the atomic transport completion API
// with synthetic known 404/429 status instead of manually asserting booleans.
const finish=(dir,{rateLimited,retryAfter,...args})=>completeTransport(dir,{...args,stdout:Buffer.alloc(0),stderr:Buffer.from(marker+(rateLimited?'429':'404')+'\n0\n0\n'+JSON.stringify(retryAfter?{'retry-after':[retryAfter]}:{})),exitCode:0});
async function fixture(t){const dir=await mkdtemp(join(tmpdir(),'bb-observation-ledger-'));t.after(()=>rm(dir,{force:true,recursive:true}));return dir;}
test('missing/malformed/unknown history and unsafe folder fail closed',async t=>{
 const dir=await fixture(t);
 assert.equal((await reserve(dir,{now,...ok})).allowed,false);
 assert.equal((await init(dir,{now,attemptTimes:[],...ok,completeHistory:false})).allowed,false);
 assert.equal((await init(dir,{now,attemptTimes:[now+1],...ok})).allowed,false);
 await chmod(dir,0o755);assert.equal((await init(dir,{now,attemptTimes:[],...ok})).allowed,false);
 await chmod(dir,0o700);await writeFile(join(dir,'attempts.json'),'{');
 assert.equal((await reserve(dir,{now,...ok})).allowed,false);
 assert.equal((await init(dir,{now,attemptTimes:[],...ok})).allowed,false);
});
test('persist before request, count failed attempts, never reset or expose anything but timestamps',async t=>{
 const dir=await fixture(t);
 assert.equal((await init(dir,{now,attemptTimes:[],...ok})).allowed,true);
 assert.equal((await reserve(dir,{now,...ok})).allowed,true);
 assert.equal((await reserve(dir,{now:now+1,...ok})).reason,'unresolved reserved attempt');
 assert.equal((await finish(dir,{now,reservedAt:now,rateLimited:false,...ok})).allowed,true);
 assert.equal((await reserve(dir,{now:now+1,...ok})).allowed,true);
 assert.equal((await finish(dir,{now:now+1,reservedAt:now+1,rateLimited:false,...ok})).allowed,true);
 assert.equal((await reserve(dir,{now:now+2,...ok})).reason,'hour cap');
 assert.equal((await init(dir,{now:now+2,attemptTimes:[],...ok})).allowed,false);
 const s=JSON.parse(await readFile(join(dir,'attempts.json'),'utf8'));
 assert.deepEqual(s,{version:1,attemptTimes:[now,now+1],retryUntil:0,lastClock:now+1,pendingAt:null});
 assert.equal((await reserve(dir,{now:now-1,...ok})).allowed,false);
 assert.equal((await reserve(dir,{now:now+H,...ok})).allowed,true);
});
test('concurrent reservations never bypass the 2/hour budget; lock held fails closed',async t=>{
 const dir=await fixture(t);await init(dir,{now,attemptTimes:[now-1000],...ok});
 const all=await Promise.all(Array.from({length:12},()=>reserve(dir,{now,...ok})));
 assert.equal(all.filter(x=>x.allowed).length,1);
 assert.equal((await reserve(dir,{now:now+5,...ok})).reason,'unresolved reserved attempt');
 assert.equal((await finish(dir,{now:now+5,reservedAt:now+1,rateLimited:false,...ok})).allowed,false);
 assert.equal((await finish(dir,{now:now+5,reservedAt:now,rateLimited:false,...ok})).allowed,true);
 assert.equal((await reserve(dir,{now:now+5,...ok})).reason,'hour cap');
 await mkdir(join(dir,'attempt.lock'));assert.equal((await reserve(dir,{now:now+H,...ok})).allowed,false);
});
test('429 backoff across restart and UTC rollover never shortens; no retry before deadline',async t=>{
 const dir=await fixture(t);const at=now+21*H+50*60000;
 await init(dir,{now:at,attemptTimes:[],...ok});
 assert.equal((await reserve(dir,{now:at,...ok})).allowed,true);
 const a=await finish(dir,{now:at,reservedAt:at,rateLimited:true,retryAfter:'7200',...ok});
 assert.equal(a.retryUntil,at+2*H);
 assert.equal((await finish(dir,{now:at+1000,reservedAt:at,rateLimited:true,retryAfter:'2',...ok})).allowed,false);
 assert.equal((await reserve(dir,{now:at+H,...ok})).reason,'provider backoff');
 assert.equal((await reserve(dir,{now:at+2*H,...ok})).allowed,true);
});
test('rolling day cap retains previous UTC-bucket reservations; explicit review required every time',async t=>{
 const dir=await fixture(t);
 const prior=Array.from({length:48},(_,i)=>now-23*H+i*H*0.45);
 await init(dir,{now,attemptTimes:prior,...ok});
 assert.equal((await reserve(dir,{now,...ok,termsUnchanged:false})).allowed,false);
 assert.equal((await reserve(dir,{now,...ok})).reason,'rolling day cap');
 assert.equal((await reserve(dir,{now:now+H,...ok})).allowed,true);
});

test('separate Node processes share one pending reservation on local filesystem',async t=>{
 const dir=await fixture(t);await init(dir,{now,attemptTimes:[],...ok});
 const code=`import {reserveObservationAttempt} from ${JSON.stringify(new URL('./observation-attempt-ledger.mjs',import.meta.url).href)};console.log(JSON.stringify(await reserveObservationAttempt(process.argv[1],{now:Number(process.argv[2]),solePoller:true,completeHistory:true,termsUnchanged:true})))`;
 const results=await Promise.all(Array.from({length:5},()=>new Promise((resolve,reject)=>{
  const p=spawn(process.execPath,['--input-type=module','-e',code,dir,String(now)],{stdio:['ignore','pipe','pipe']});
  let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);
  p.on('error',reject);p.on('close',n=>{if(n!==0)reject(Error(err));else try{resolve(JSON.parse(out));}catch(e){reject(e);}});
 })));
 assert.equal(results.filter(x=>x.allowed).length,1);
 assert.equal((await reserve(dir,{now:now+H,...ok})).reason,'unresolved reserved attempt');
 assert.equal((await finish(dir,{now:now+H,reservedAt:now,rateLimited:false,...ok})).allowed,true);
 assert.equal((await reserve(dir,{now:now+H+1,...ok})).allowed,true);
});
test('operator review marker blocks reservations without altering accounted history',async t=>{
 const dir=await fixture(t);
 assert.equal((await init(dir,{now,attemptTimes:[],...ok})).allowed,true);
 assert.equal((await reserve(dir,{now,...ok})).allowed,true);
 assert.equal((await finish(dir,{now,reservedAt:now,rateLimited:false,...ok})).allowed,true);
 const before=await readFile(join(dir,'attempts.json'),'utf8');
 await writeFile(join(dir,'review-required'),'previous transport status uncertain',{mode:0o600});
 assert.equal((await reserve(dir,{now:now+H,...ok})).reason,'independent transport review required');
 assert.equal(await readFile(join(dir,'attempts.json'),'utf8'),before);
});
test('legacy false assertion or forged stdout cannot complete unknown pending status',async t=>{
 const dir=await fixture(t);await init(dir,{now,attemptTimes:[],...ok});await reserve(dir,{now,...ok});
 const before=await readFile(join(dir,'attempts.json'),'utf8');
 const fake=Buffer.from(marker+'200\n0\n0\n{}');
 for(const args of [{rateLimited:false},{stdout:fake,stderr:Buffer.alloc(0),exitCode:23},{stdout:fake,stderr:Buffer.from('unexpected diagnostic'),exitCode:0}]){
  const r=await completeTransport(dir,{...args,now:now+1,reservedAt:now,...ok});assert.equal(r.allowed,false);assert.match(r.reason,/remains pending/);
  assert.equal(await readFile(join(dir,'attempts.json'),'utf8'),before);
 }
 assert.equal((await reserve(dir,{now:now+H,...ok})).reason,'unresolved reserved attempt');
});
test('atomic integrated 429 backoff uses metadata not caller boolean; no payload stored',async t=>{
 const dir=await fixture(t);await init(dir,{now,attemptTimes:[],...ok});await reserve(dir,{now,...ok});
 const r=await completeTransport(dir,{now:now+1,reservedAt:now,stdout:Buffer.from('PRIVATE_BODY'),stderr:Buffer.from(marker+'429\n0\n12\n{"retry-after":["7200"]}'),exitCode:23,rateLimited:false,...ok});
 assert.equal(r.allowed,true);assert.equal(r.retryUntil,now+1+7200000);assert.equal(r.report.published,0);
 const bytes=await readFile(join(dir,'attempts.json'),'utf8');assert.doesNotMatch(bytes,/PRIVATE|retry-after/);
 assert.equal((await reserve(dir,{now:now+H,...ok})).reason,'provider backoff');
});
