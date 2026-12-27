import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSeismicReviewCache,MIN_REFRESH_MS as M} from './usgs-seismic-review-cache.mjs';
import {SOURCE_URL} from './usgs-seismic-context.mjs';
const T=Date.UTC(2026,11,27,14);
const response=(generated=T,{status=200,headers={},body}={})=>{
 const r=new Response(body??JSON.stringify({type:'FeatureCollection',metadata:{url:SOURCE_URL,status:200,generated,count:0},features:[]}),
  {status,headers:{'content-type':'application/json',...headers}});
 Object.defineProperties(r,{url:{value:SOURCE_URL},redirected:{value:false}});
 return r;
};
test('no implicit fetch and private, review-only cache',()=>{
 assert.throws(()=>createSeismicReviewCache(),TypeError);
});
test('one concurrent request, no second poll inside interval, cloned results',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>{calls++;return response(now);}});
 const values=await Promise.all(Array.from({length:25},()=>c.read()));
 assert.equal(calls,1);assert.ok(values.every(x=>x.state==='FRESH_REVIEW'&&x.publicDisplayEligible===false));
 values[0].regions[0].preferredUSNetworkCount=999;
 now+=M-1;const b=await c.read();assert.equal(calls,1);
 assert.equal(b.regions[0].preferredUSNetworkCount,0);assert.equal(b.ageSeconds,899.999);
 now=T+M;await c.read();assert.equal(calls,2);
});
test('minimum interval starts at completion, not request start',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>{calls++;now+=1000;return response(now);}});
 await c.read();now=T+M;await c.read();assert.equal(calls,1);
 now=T+M+1000;await c.read();assert.equal(calls,2);
});
test('failed refresh preserves age and explicit failure marker until expiry',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>++calls===1?response():response(now,{status:503})});
 await c.read();now=T+M+1;
 const r=await c.read();assert.equal(r.state,'DELAYED_REVIEW');assert.equal(r.refreshState,'ATTEMPT_REJECTED');
 assert.equal(r.lastAttemptState,'HTTP_UNAVAILABLE');assert.equal(r.ageSeconds,900.001);
 now+=1;assert.equal((await c.read()).refreshState,'CACHED_AFTER_FAILURE');assert.equal(calls,2);
 now=T+4*M;assert.equal((await c.read()).state,'DELAYED_REVIEW');
 now=T+4*M+1;const x=await c.read();assert.equal(x.state,'EXPIRED');assert.equal(x.regions,null);assert.equal(x.exclusions,null);
});
test('no accept or retry after first failure without cache',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>{calls++;return response(now,{body:'invalid'});}});
 const a=await c.read();assert.equal(a.state,'NO_REVIEW_DATA');assert.equal(a.lastAttemptState,'INVALID_JSON');
 now+=1000;assert.equal((await c.read()).regions,null);assert.equal(calls,1);
});
test('429 honors longer Retry-After, including concurrent callers',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>{calls++;return calls===1?response(now,{status:429,headers:{'retry-after':'3600'}}):response(now);}});
 await Promise.all([c.read(),c.read()]);assert.equal(calls,1);
 now=T+M;assert.equal((await c.read()).lastAttemptState,'SOURCE_RATE_LIMITED');assert.equal(calls,1);
 now=T+3600000-1;await c.read();assert.equal(calls,1);
 now++;assert.equal((await c.read()).state,'FRESH_REVIEW');assert.equal(calls,2);
});
test('429 without reliable deadline stops all later requests on same instance',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>{calls++;return response(now,{status:429});}});
 await c.read();now+=20*M;
 const a=await c.read();assert.equal(a.refreshState,'RATE_LIMIT_REVIEW_REQUIRED');assert.equal(a.regions,null);assert.equal(calls,1);
});
test('clock reversal permanently stops requests and drops cached data',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>{calls++;return response(now);}});
 await c.read();now--;const r=await c.read();assert.equal(r.state,'INVALID_CLOCK');assert.equal(r.regions,null);
 now=T+M;assert.equal((await c.read()).state,'INVALID_CLOCK');assert.equal(calls,1);
});
test('older source generation does not replace reviewed newer snapshot',async()=>{
 let now=T,calls=0;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>response(++calls===1?T:T-1)});
 await c.read();now=T+M;
 const a=await c.read();assert.equal(a.lastAttemptState,'SOURCE_TIME_REGRESSION');
 assert.equal(a.generatedAt,new Date(T).toISOString());assert.equal(a.ageSeconds,900);
});
test('a repeated generation cannot extend the original source lifetime',async()=>{
 let now=T;
 const c=createSeismicReviewCache({clock:()=>now,request:async()=>response(T)});
 await c.read();now=T+3*M;assert.equal((await c.read()).ageSeconds,2700);
 now=T+4*M+1;assert.equal((await c.read()).regions,null);
});
