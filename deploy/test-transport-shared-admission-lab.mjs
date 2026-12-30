import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,chmodSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';import {createServer} from 'node:http';import {once} from 'node:events';import {writeFileSync} from 'node:fs';
import {initializeSynthetic,admitSynthetic,finishSynthetic} from './transport-shared-admission-lab.mjs';
const A='synthetic-air',R='synthetic-rail',T=Date.UTC(2026,11,27,23,59,0),H=3600000;
const child=fileURLToPath(new URL('./transport-shared-admission-child.mjs',import.meta.url));
const invoke=async(op,p,s,t,...rest)=>JSON.parse((await promisify(execFile)(process.execPath,[child,op,p,s,String(t),...rest.map(String)],{timeout:15000})).stdout);
function fixture(t){const d=mkdtempSync(join(tmpdir(),'bb-synth-admission-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const p=join(d,'fixture.sqlite');assert.equal(initializeSynthetic(p,T).status,'INITIALIZED');return p;}
const status=(p,s,t)=>admitSynthetic(p,s,t).status;
const empty=(p,s,now,token,at=now)=>finishSynthetic(p,s,now,token,{kind:'empty',sampleAt:at});
function attemptCount(p,s){const db=new DatabaseSync(p,{readOnly:true});try{return db.prepare('SELECT count(*) AS n FROM attempts WHERE source=?').get(s).n}finally{db.close()}}
test('eight independent OS processes: one admission, seven pending, then eight shared cache hits, per source',async t=>{
 const p=fixture(t);
 for(const s of [A,R]){
  const a=await Promise.all(Array.from({length:8},()=>invoke('admit',p,s,T)));
  assert.equal(a.filter(q=>q.status==='RESERVED').length,1);assert.equal(a.filter(q=>q.status==='PENDING').length,7);
  const token=a.find(q=>q.status==='RESERVED').token;
  assert.equal((await invoke('finish',p,s,T+1,token,'empty',T)).status,'CLOSED_EMPTY');
  const h=await Promise.all(Array.from({length:8},()=>invoke('admit',p,s,T+2)));
  assert(h.every(x=>x.status==='CACHED_EMPTY'&&x.ageMs===2&&x.count===0));assert.equal(attemptCount(p,s),1);
  t.diagnostic(`${s}: 8 independent process admissions => 1 mock reservation, 7 pending; 8 later cache hits; 1 persisted attempt`);
 }
});
test('original timestamp and exact expiry, not cache-hit receipt time',t=>{
 const p=fixture(t);for(const [s,ttl] of [[A,45000],[R,30000]]){
  const q=admitSynthetic(p,s,T);assert.equal(empty(p,s,T+5000,q.token,T).status,'CLOSED_EMPTY');
  assert.equal(admitSynthetic(p,s,T+ttl-1).ageMs,ttl-1);const next=admitSynthetic(p,s,T+ttl);assert.equal(next.status,'RESERVED');
  assert.equal(empty(p,s,T+ttl,next.token,T).status,'CLOSED_STALE');assert.notEqual(status(p,s,T+ttl),'CACHED_EMPTY');
 }
});
test('900 second Retry-After survives process exit/reopen, blocks +31 and +301 seconds',async t=>{
 const p=fixture(t),q=await invoke('admit',p,A,T);
 const b=await invoke('finish',p,A,T,q.token,'429','900');assert.equal(b.retryUntil,T+900000);
 for(const d of [31000,301000,899999])assert.deepEqual(await invoke('admit',p,A,T+d),{status:'BACKOFF',retryUntil:T+900000});
 assert.equal(attemptCount(p,A),1);assert.equal((await invoke('admit',p,A,T+900000)).status,'RESERVED');assert.equal(attemptCount(p,A),2);
});
test('HTTP-date backoff and source isolation across UTC day boundary',t=>{
 const p=fixture(t),q=admitSynthetic(p,A,T);const until=T+900000;
 assert.equal(finishSynthetic(p,A,T,q.token,{kind:'429',retryAfter:new Date(until).toUTCString()}).retryUntil,until);
 assert.equal(status(p,A,T+60001),'BACKOFF');assert.equal(status(p,R,T+60001),'RESERVED');
});
test('unknown/crash, wrong token, duplicate completion fail closed without lease reissue',async t=>{
 const p=fixture(t),q=await invoke('admit',p,A,T);
 assert.equal((await invoke('admit',p,A,T+8*H)).status,'PENDING'); // simulated original process exit
 assert.equal(finishSynthetic(p,A,T+8*H,q.token+1,{kind:'empty',sampleAt:T}).status,'NO_MATCH');
 assert.equal((await invoke('finish',p,A,T+8*H,q.token,'unknown')).status,'HOLD');
 assert.equal((await invoke('admit',p,A,T+24*H)).status,'HOLD');assert.equal(empty(p,A,T+24*H,q.token).status,'NO_MATCH');
 assert.equal(attemptCount(p,A),1);
});
test('malformed/missing Retry-After and unexpected payload cannot clear the reservation',t=>{
 for(const bad of ['', '1.5', '-1', '123, 5', 'bogus', 'Mon, 27 Dec 2026 00:00:00 GMT']){
  const p=fixture(t),q=admitSynthetic(p,A,T);assert.equal(finishSynthetic(p,A,T,q.token,{kind:'429',retryAfter:bad}).status,'HOLD');assert.equal(status(p,A,T+H),'HOLD');
 }
 const p=fixture(t),q=admitSynthetic(p,A,T);assert.equal(finishSynthetic(p,A,T,q.token,{kind:'empty',sampleAt:T,records:[]}).status,'HOLD');
});
test('two per rolling hour, 48 per rolling day, not reset by epoch midnight',t=>{
 const p=fixture(t);for(let k=0;k<48;k++){
  const at=T+k*1800000,q=admitSynthetic(p,A,at);assert.equal(q.status,'RESERVED');assert.equal(empty(p,A,at,q.token,at-45000).status,'CLOSED_STALE');
 }
 assert.equal(status(p,A,T+47*1800000+45000),'BUDGET');assert.equal(attemptCount(p,A),48);
 assert.equal(status(p,A,T+24*H),'RESERVED');assert.equal(attemptCount(p,A),48); // one pruned, one counted
});
test('clock rollback and missing/corrupt or nonprivate database do not create or reset state',t=>{
 const p=fixture(t);assert.equal(status(p,A,T+100),'RESERVED');assert.equal(status(p,A,T),'UNAVAILABLE');assert.equal(initializeSynthetic(p,T).status,'UNAVAILABLE');assert.equal(status(p,A,T+100),'PENDING');
 chmodSync(p,0o644);assert.equal(status(p,A,T+200),'UNAVAILABLE');chmodSync(p,0o600);assert.equal(status(p,'real-provider',T+200),'INVALID');rmSync(p);assert.equal(status(p,A,T+200),'UNAVAILABLE');
});
test('late result and duplicate completion cannot overwrite the next reservation',t=>{
 const p=fixture(t),a=admitSynthetic(p,A,T);assert.equal(empty(p,A,T,a.token).status,'CLOSED_EMPTY');
 const b=admitSynthetic(p,A,T+45000);assert.equal(b.status,'RESERVED');assert.notEqual(a.token,b.token);assert.equal(empty(p,A,T+45000,a.token).status,'NO_MATCH');assert.equal(status(p,A,T+45000),'PENDING');
 assert.equal(empty(p,A,T+45000,b.token,T+45001).status,'HOLD');assert.equal(status(p,A,T+45001),'HOLD');
});

test('actual loopback mock upstream: eight concurrent independent processes trigger exactly one HTTP read, per source',async t=>{
 const p=fixture(t);let reads=0;
 const server=createServer((req,res)=>{assert.equal(req.url,'/synthetic-empty');reads++;setTimeout(()=>{res.writeHead(200,{'Content-Type':'text/plain','Connection':'close'});res.end('synthetic-empty')},250)});
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());const port=server.address().port;
 for(const s of [A,R]){
  const before=reads;const batch=await Promise.all(Array.from({length:8},()=>invoke('poll',p,s,T,port)));
  assert.equal(batch.filter(x=>x.status==='MOCK_READ'&&x.closed==='CLOSED_EMPTY').length,1);assert(batch.every(x=>['MOCK_READ','PENDING','CACHED_EMPTY'].includes(x.status)));
  assert.equal(reads-before,1);assert.equal(attemptCount(p,s),1);
  const cache=await Promise.all(Array.from({length:8},()=>invoke('poll',p,s,T+1,port)));assert(cache.every(x=>x.status==='CACHED_EMPTY'));assert.equal(reads-before,1);
  t.diagnostic(`${s}: loopback 8 concurrent clients + 8 cached clients => 1 actual mock HTTP request, 0 external provider calls`);
 }
});
test('actual mock HTTP 429 persists and prevents reads after independent process restart',async t=>{
 const p=fixture(t);let reads=0;const server=createServer((req,res)=>{reads++;res.writeHead(429,{'Retry-After':'900','Connection':'close'});res.end('synthetic rate limit')});
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());const port=server.address().port;
 assert.deepEqual(await invoke('poll',p,A,T,port),{status:'MOCK_READ',closed:'BACKOFF_RECORDED'});
 for(const d of [31000,301000,899999])assert.deepEqual(await invoke('poll',p,A,T+d,port),{status:'BACKOFF',retryUntil:T+900000});
 assert.equal(reads,1);assert.equal(attemptCount(p,A),1);t.diagnostic('900-second loopback 429: 1 initial HTTP request, 0 premature after restart');
});
test('rolling-hour cap and rail synthetic interval survive midnight; corrupt DB fails closed',t=>{
 const p=fixture(t);for(const at of [T,T+30000]){const q=admitSynthetic(p,A,at);assert.equal(q.status,'RESERVED');empty(p,A,at,q.token,at-45000)}
 assert.equal(status(p,A,T+60001),'BUDGET');assert.equal(status(p,A,T+H-1),'BUDGET');assert.equal(status(p,A,T+H),'RESERVED');
 const q=admitSynthetic(p,R,T);assert.equal(q.status,'RESERVED');empty(p,R,T,q.token,T-30000);assert.equal(status(p,R,T+29999),'BUDGET');assert.equal(status(p,R,T+30000),'RESERVED');
 const p2=fixture(t);writeFileSync(p2,'invalid database');assert.equal(status(p2,A,T),'UNAVAILABLE');assert.equal(initializeSynthetic(p2,T).status,'UNAVAILABLE');
});
