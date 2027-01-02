import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {qualifyDecodedObservation,MAX_DECODED_BYTES} from './adsblol-decoded-response.mjs';
const now=1_800_000_000_000;
const service={verified:true,publicPassenger:true,currentlyDue:true,operatorCallsign:'ZZZ999'};
const record={flight:'ZZZ999',type:'adsb_icao',dbFlags:0,lat:39.2976,lon:-94.7139,seen_pos:1,hex:'synthetic-secret-id',r:'synthetic-registration'};
const sample={now:now-300,total:1,ac:[record]};
const bytes=v=>Buffer.from(typeof v==='string'?v:JSON.stringify(v));
const run=(body=bytes(sample),extra={})=>qualifyDecodedObservation({status:200,contentType:'application/json; charset=utf-8',redirected:false,body,service,now,...extra});
test('same strict qualifier receives decoded JSON; no raw fields in result',()=>{
 const q=run();assert.equal(q.scopedFreshClearCandidates,1);assert.equal(q.kmciInScope,1);assert.equal(q.kmkcInScope,0);assert.equal(q.freshnessSeconds,1.3);assert.equal(q.eligibleToDisplay,0);assert.equal(q.published,0);
 assert.doesNotMatch(JSON.stringify(q),/ZZZ999|synthetic-secret|synthetic-registration|39\.2976|94\.7139/);
});
test('gzip is not raw decoded JSON; separately bounded decompression example',()=>{
 const compressed=gzipSync(bytes(sample));assert.equal(run(compressed).state,'RESPONSE_REJECTED');
 assert.equal(run(gunzipSync(compressed,{maxOutputLength:MAX_DECODED_BYTES})).freshDirectPositions,1);
});
test('non-200, 429, redirect and unknown redirect fail without parsing',()=>{
 for(const status of [0,206,301,403,429,500,'200'])assert.equal(run(bytes(sample),{status}).state,'RESPONSE_REJECTED');
 assert.match(run(bytes(sample),{status:429}).reason,/Retry-After/);
 for(const redirected of [true,undefined,null])assert.equal(run(bytes(sample),{redirected}).state,'RESPONSE_REJECTED');
});
test('HTML challenge and header ambiguity rejected, JSON suffix and UTF8 accepted',()=>{
 for(const contentType of ['text/html','text/plain','application/json,text/html','application/json\r\n','application/json\n','application/json; charset=latin1','application/json; charset=utf-8; charset=utf-8',undefined])assert.equal(run(bytes(sample),{contentType}).state,'RESPONSE_REJECTED');
 assert.equal(run(bytes(sample),{contentType:'application/vnd.example+json; charset="UTF-8"'}).freshDirectPositions,1);
});
test('reject malformed UTF-8, HTML, malformed and non-object JSON; no exception or provider text',()=>{
 for(const body of [Buffer.from([255,254]),bytes('<html>synthetic-secret-id</html>'),bytes('{"error":"synthetic-secret-id"'),bytes('null'),bytes('[]'),bytes('5')]){
  const q=run(body);assert.equal(q.state,'RESPONSE_REJECTED');assert.doesNotMatch(JSON.stringify(q),/synthetic-secret-id/);
 }
});
test('decoded byte ceiling exact, empty and nonbinary body rejected',()=>{
 const raw=bytes(sample),padded=Buffer.concat([raw,Buffer.alloc(MAX_DECODED_BYTES-raw.length,32)]);
 assert.equal(run(padded).freshDirectPositions,1);
 for(const body of [Buffer.alloc(MAX_DECODED_BYTES+1,32),Buffer.alloc(0),sample,JSON.stringify(sample)])assert.equal(run(body).state,'RESPONSE_REJECTED');
});
test('contradictory duplicate flags, escaped aliases and envelope fields rejected before last-wins parse result',()=>{
 const body=JSON.stringify(sample);
 for(const text of [body.replace('"dbFlags":0','"dbFlags":8,"dbFlags":0'),body.replace('"dbFlags":0','"dbFlags":8,"db\\u0046lags":0'),body.replace('"total":1','"total":2,"total":1')]){
  const q=run(bytes(text));assert.equal(q.state,'RESPONSE_REJECTED');assert.equal(q.eligibleToDisplay,0);assert.equal(q.reason,'ambiguous or excessively nested JSON envelope');
 }
});
test('same nested keys in different objects allowed; string contents not structure',()=>{
 const q=run(bytes({...sample,extra:{left:{name:'a'},right:{name:'b'},quote:'}\\"name": { [ ]'}}));assert.equal(q.freshDirectPositions,1);
 const nested={...sample,extra:JSON.parse('['.repeat(32)+'0'+']'.repeat(32))};assert.equal(run(bytes(nested)).state,'RESPONSE_REJECTED');
});
test('strict privacy and original time gates remain intact including empty schedule-only case',()=>{
 for(const dbFlags of [undefined,null,1,'0']){const q=run(bytes({...sample,ac:[{...record,dbFlags}]}));assert.equal(q.clearFlags,0);assert.equal(q.scopedFreshClearCandidates,0);}
 const stale=run(bytes({...sample,ac:[{...record,seen_pos:120,seen:0}]}));assert.equal(stale.freshDirectPositions,0);
 assert.equal(run(bytes(sample),{service:{...service,verified:false}}).state,'NOT_QUALIFIED_SERVICE');
 assert.equal(run(bytes({now,total:0,ac:[]})).state,'NO_RECORDS');
});
