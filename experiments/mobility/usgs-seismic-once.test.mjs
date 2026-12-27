import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewSeismicOnce} from './usgs-seismic-once.mjs';
import {SOURCE_URL,MAX_BYTES} from './usgs-seismic-context.mjs';
const T=Date.UTC(2026,11,27,13);
const data=JSON.stringify({type:'FeatureCollection',metadata:{url:SOURCE_URL,status:200,generated:T,count:0},features:[]});
const enc=new TextEncoder();
const response=(body=data,{status=200,url=SOURCE_URL,redirected=false,type='application/geo+json',headers={}}={})=>{
 const r=new Response(body,{status,headers:{'content-type':type,...headers}});
 Object.defineProperties(r,{url:{value:url},redirected:{value:redirected}});
 return r;
};
const run=(r,extra={})=>reviewSeismicOnce({request:async()=>r,clock:()=>T,...extra});
const noData=(r,state)=>{assert.equal(r.state,state);assert.equal(r.regions,null);assert.equal(r.publicDisplayEligible,false);assert.equal(r.exclusions,null);};
test('exact pinned GET, with no credentials redirects or caching; no raw content in result',async()=>{
 let calls=0;
 const r=await reviewSeismicOnce({clock:()=>T,request:async(url,opts)=>{
  ++calls;assert.equal(url,SOURCE_URL);assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');
  assert.equal(opts.credentials,'omit');assert.equal(opts.cache,'no-store');assert.ok(opts.signal instanceof AbortSignal);
  assert.deepEqual(Object.keys(opts.headers),['accept']);return response();
 }});
 assert.equal(calls,1);assert.equal(r.state,'FRESH_REVIEW');assert.equal(r.receivedBytes,enc.encode(data).length);
 assert.equal(r.httpStatus,200);assert.equal(r.publicDisplayEligible,false);assert.ok(!JSON.stringify(r).includes('FeatureCollection'));
});
test('reject source substitution and redirect before reading body',async()=>{
 for(const opt of [{url:'https://example.org'},{redirected:true}]) noData(await run(response(data,opt)),'SOURCE_MISMATCH');
});
test('429 and 503 stop after one request and expose no error bodies',async()=>{
 for(const [status,state] of [[429,'SOURCE_RATE_LIMITED'],[503,'HTTP_UNAVAILABLE']]){
  let count=0;const r=await reviewSeismicOnce({clock:()=>T,request:async()=>{count++;return response('DO NOT STORE',{status});}});
  noData(r,state);assert.equal(count,1);assert.equal(r.httpStatus,status);assert.ok(!JSON.stringify(r).includes('DO NOT STORE'));
 }
});
test('HTML or absent content type refused',async()=>{
 noData(await run(response(data,{type:'text/html'})),'INVALID_CONTENT_TYPE');
 noData(await run(response(data,{type:''})),'INVALID_CONTENT_TYPE');
});
test('reject declared oversized or invalid content-length before decoding',async()=>{
 for(const length of [String(MAX_BYTES+1),'oops','1e4'])noData(await run(response(data,{headers:{'content-length':length}})),'INVALID_SIZE');
});
test('stream cap applies even when declared small or absent',async()=>{
 for(const headers of [{},{'content-length':'1'}]){
  let cancelled=false;const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(MAX_BYTES));c.enqueue(enc.encode('more'));},cancel(){cancelled=true;}});
  noData(await run(response(stream,{headers})),'INVALID_SIZE');assert.equal(cancelled,true);
 }
});
test('valid multi-chunk UTF-8 decodes, malformed sequence fails closed',async()=>{
 const bytes=enc.encode(data.slice(0,-1)+',"extra":"日"}'),cut=bytes.length-4;
 const stream=new ReadableStream({start(c){c.enqueue(bytes.slice(0,cut));c.enqueue(bytes.slice(cut));c.close();}});
 assert.equal((await run(response(stream))).state,'FRESH_REVIEW');
 noData(await run(response(new Uint8Array([0xc3,0x28]))),'INVALID_ENCODING');
});
test('timeout covers unresolved initial request',async()=>{
 let calls=0,signal;
 const r=await reviewSeismicOnce({clock:()=>T,deadlineMs:20,request:async(_,opts)=>{calls++;signal=opts.signal;return new Promise(()=>{});}});
 noData(r,'SOURCE_TIMEOUT');assert.equal(calls,1);assert.equal(signal.aborted,true);
});
test('timeout covers in-progress body and cancels stream',async()=>{
 let cancelled=false;
 const stream=new ReadableStream({start(c){c.enqueue(enc.encode('{'));},cancel(){cancelled=true;}});
 noData(await run(response(stream),{deadlineMs:20}),'SOURCE_TIMEOUT');assert.equal(cancelled,true);
});
test('unavailable network or body failure does not expose error text',async()=>{
 const r=await reviewSeismicOnce({request:async()=>{throw Error('private secret');},clock:()=>T});noData(r,'SOURCE_UNAVAILABLE');assert.ok(!JSON.stringify(r).includes('private secret'));
 const stream=new ReadableStream({start(c){c.error(Error('private body'));}});
 noData(await run(response(stream)),'SOURCE_UNAVAILABLE');
});
test('clock is sampled at delivery and expiry/rollback fail closed',async()=>{
 let i=0;let r=await run(response(),{clock:()=>i++===0?T:T+3600001});noData(r,'EXPIRED');
 i=0;r=await run(response(),{clock:()=>i++===0?T:T-1});noData(r,'INVALID_CLOCK');
});
test('source malformed JSON remains parser rejection; no actual network default',async()=>{
 noData(await run(response('{')),'INVALID_JSON');noData(await reviewSeismicOnce(),'INVALID_TRANSPORT_OPTIONS');
});

test('rate limiting retains normalized deadline only, invalid deadline needs operator reconciliation',async()=>{
 const r=await run(response('no raw',{status:429,headers:{'retry-after':'120'}}));
 noData(r,'SOURCE_RATE_LIMITED');assert.equal(r.retryNotBefore,new Date(T+120000).toISOString());
 for(const header of ['nonsense','99999999999999999999999999']) {
  const b=await run(response('no raw',{status:429,headers:{'retry-after':header}}));
  assert.equal(b.retryNotBefore,null);assert.ok(!JSON.stringify(b).includes(header));
 }
});
test('pathological tiny chunks stop at bounded chunk count',async()=>{
 let cancelled=false;
 const stream=new ReadableStream({pull(c){c.enqueue(enc.encode(' '));},cancel(){cancelled=true;}});
 noData(await run(response(stream)),'INVALID_SIZE');assert.equal(cancelled,true);
});
