import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeRail,kcRail} from './src/kc-rail.mjs';
const now=1800000000000;
const p={source:'LIVE',kind:'streetcar',public_eligible:true,id:'public-car',lat:39.0999,lon:-94.5835,heading_deg:90,ts_ms:now};
test('observed coordinates preserved; schedule never substituted',()=>{
 const a=normalizeRail({source:'LIVE',at:now,tracks:[p,{...p,id:'sim',source:'GTFS_SIM'}]},now,'source','LIVE');
 assert.equal(a.tracks.length,1);assert.equal(a.tracks[0].lat,p.lat);assert.equal(a.tracks[0].lon,p.lon);
 assert.equal(normalizeRail({source:'GTFS_SIM',at:now,tracks:[]},now,'x','LIVE').state,'STALE');
});
test('invalid, outside region, or old tracks rejected',()=>assert.equal(normalizeRail({source:'LIVE',at:now,tracks:[{...p,ts_ms:now-31000},{...p,lat:40},{...p,public_eligible:false}]},now,'x','LIVE').tracks.length,0));
test('unconfigured does not issue requests',async()=>{const r=await kcRail(new Request('https://example.com/api/kc-rail'),{}, {now,fetch:()=>{throw Error('unexpected');}});assert.equal((await r.json()).state,'NOT_CONFIGURED');});


const request=()=>new Request('https://example.invalid/api/kc-rail');
const config=(suffix,mode='LIVE',token='fixture-token')=>({
 KC_RAIL_MODE:mode,KC_RAIL_URL:'https://rail.example.invalid/'+suffix,
 KC_RAIL_ATTRIBUTION:'Synthetic source',KC_RAIL_TOKEN:token
});
const response=(at,tracks,source='LIVE')=>new Response(JSON.stringify({at,tracks,source}));
const read=async(env,options)=> (await kcRail(request(),env,options)).json();

test('snapshot timestamp and track age boundary are preserved on cached reads, without extra polls',async()=>{
 const env=config('boundary'); let calls=0;
 const at=now-29000, fetch=async()=>{calls++;return response(at,[{...p,ts_ms:at}]);};
 const first=await read(env,{now,fetch});
 assert.equal(first.at,at);assert.equal(first.tracks[0].ts_ms,at);
 const boundary=await read(env,{now:now+1000,fetch});
 assert.equal(boundary.state,'AVAILABLE');assert.equal(boundary.tracks.length,1);
 const expired=await read(env,{now:now+1001,fetch});
 assert.equal(expired.state,'STALE');assert.deepEqual(expired.tracks,[]);assert.equal(calls,1);
});

test('cached mixed ages keep only fresh observations, then expire the last one',async()=>{
 const env=config('mixed');let calls=0;
 const fetch=async()=>{calls++;return response(now,[
  {...p,id:'earlier',ts_ms:now-29000},{...p,id:'later',ts_ms:now-26000}
 ]);};
 assert.equal((await read(env,{now,fetch})).tracks.length,2);
 const partial=await read(env,{now:now+3000,fetch});
 assert.equal(partial.state,'AVAILABLE');assert.equal(partial.at,now);
 assert.deepEqual(partial.tracks.map(t=>t.id),['later']);
 const expired=await read(env,{now:now+4001,fetch});
 assert.equal(expired.state,'STALE');assert.deepEqual(expired.tracks,[]);assert.equal(calls,1);
});

test('a genuinely empty fresh snapshot remains AVAILABLE, but its original snapshot time expires',async()=>{
 const env=config('empty');let calls=0;
 const fetch=async()=>{calls++;return response(now-29500,[]);};
 assert.equal((await read(env,{now,fetch})).state,'AVAILABLE');
 const expired=await read(env,{now:now+501,fetch});
 assert.equal(expired.state,'STALE');assert.deepEqual(expired.tracks,[]);assert.equal(calls,1);
});

test('a slow upstream response is checked against the delivery clock',async()=>{
 const env=config('slow');let time=now,calls=0;
 const fetch=async()=>{calls++;time+=2000;return response(now-29000,[{...p,ts_ms:now-29000}]);};
 const r=await read(env,{clock:()=>time,fetch});
 assert.equal(r.state,'STALE');assert.deepEqual(r.tracks,[]);assert.equal(calls,1);
});

test('concurrent waiting callers share one upstream acquisition but verify their own delivery age',async()=>{
 const env=config('pending');let calls=0,finish;
 const fetch=()=>{calls++;return new Promise(resolve=>{finish=resolve;});};
 let t1=now,t2=now+500;
 const first=read(env,{clock:()=>t1,fetch});
 const second=read(env,{clock:()=>t2,fetch});
 finish(response(now,[{...p,ts_ms:now-29000}]));
 t2=now+2000;
 const a=await first,b=await second;
 assert.equal(calls,1);assert.equal(a.state,'AVAILABLE');assert.equal(a.tracks.length,1);
 assert.equal(b.state,'STALE');assert.deepEqual(b.tracks,[]);
});

test('credentials are isolated in cache selection and never included in response',async()=>{
 const old=config('auth','LIVE','fixture-first'), next=config('auth','LIVE','fixture-second');
 let calls=0;const seen=[];
 const fetch=async(_url,opts)=>{calls++;seen.push(opts.headers.Authorization);return response(now,[p]);};
 await read(old,{now,fetch});const r=await read(next,{now:now+1000,fetch});
 assert.equal(calls,2);assert.deepEqual(seen,['Bearer fixture-first','Bearer fixture-second']);
 assert(!JSON.stringify(r).includes('fixture-second'));
});

test('simulation remains separately sourced and cannot fill LIVE after expiry',async()=>{
 const live=config('mode','LIVE'),sim=config('mode','GTFS_SIM');let calls=0;
 const fetch=async()=>{calls++;return response(now,[{...p,source:'GTFS_SIM'}],'GTFS_SIM');};
 const a=await read(sim,{now,fetch});assert.equal(a.source,'GTFS_SIM');assert.equal(a.tracks.length,1);
 const b=await read(live,{now,fetch});assert.equal(b.source,'LIVE');assert.equal(b.state,'STALE');
 assert.deepEqual(b.tracks,[]);assert.equal(calls,2);
});

test('network outage and missing configuration stay fail-closed',async()=>{
 const env=config('outage');let calls=0;const fetch=async()=>{calls++;throw Error('offline');};
 const a=await read(env,{now,fetch});assert.equal(a.state,'UNAVAILABLE');assert.deepEqual(a.tracks,[]);
 const b=await read({}, {now,fetch});assert.equal(b.state,'NOT_CONFIGURED');assert.deepEqual(b.tracks,[]);assert.equal(calls,1);
});
