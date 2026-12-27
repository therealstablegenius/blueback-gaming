import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdsbExchangeReader,normalizeAdsbExchange} from './services/adsbexchange/kmkc-reader.mjs';
import {normalize} from './src/kmkc-air.mjs';
const now=1800000000000,key='fixture-pseudonym-key-never-real-12345678';
const record={hex:'000001',callsign:'ZZZ123',commercialPassenger:true,publicDisplayApproved:true,airport:'KMKC',expiresAt:now+60000};
const aircraft={hex:'000001',flight:'ZZZ123 ',dbFlags:0,type:'adsb_icao',emergency:'none',alt_baro:1200,alt_geom:1250,track:10,gs:80,lat:39.123,lon:-94.5928,seen_pos:1};
const payload={ac:[aircraft],now};
const config={approved:[{id:record.hex,flight:record.callsign,expiresAt:record.expiresAt}],now,key,toMsl:()=>350};
const base={enabled:true,displayRightsConfirmed:true,apiKey:'fixture-secret-not-real',pseudonymKey:key,approvedRecords:[record],altitudeDatumVerified:true,toMsl:()=>350,reserveAttempt:async()=>true,clock:()=>now};
test('ADSB Exchange provider normalization converts only reviewed current positions into anonymous existing 3D contract',()=>{
 const f=normalizeAdsbExchange(payload,config);assert.equal(f.state,'AVAILABLE');assert.equal(f.tracks.length,1);assert.equal(f.tracks[0].ts_ms,now-1000);
 assert.equal(normalize(f,now,'Test provider').tracks.length,1);
 const serialized=JSON.stringify(f);for(const value of ['000001','ZZZ123','fixture-secret'])assert.ok(!serialized.includes(value));
 assert.equal(normalizeAdsbExchange({...payload,now:now/1000},config).tracks.length,1);
});
test('missing flags, private/military flags, emergency, unknown aircraft, wrong callsign, derived positions, stale observations and unconverted altitude fail closed',()=>{
 for(const p of [{dbFlags:undefined},{dbFlags:1},{dbFlags:4},{dbFlags:8},{emergency:'general'},{hex:'000002'},{flight:'ZZZ456'},{type:'mlat'},{seen_pos:46},{lat:40},{alt_baro:'ground'},{alt_geom:undefined}]){
  assert.equal(normalizeAdsbExchange({ac:[{...aircraft,...p}],now},config).tracks.length,0);
 }
 assert.equal(normalizeAdsbExchange(payload,{...config,toMsl:()=>null}).tracks.length,0);
 assert.equal(normalizeAdsbExchange({...payload,now:now-46000},config).state,'STALE');
});
test('disabled or incomplete rights/altitude/budget/eligibility never contacts provider',async()=>{
 let calls=0;const fetcher=async()=>{calls++;throw Error('unexpected network');};
 for(const p of [{enabled:false},{displayRightsConfirmed:false},{altitudeDatumVerified:false},{reserveAttempt:null},{approvedRecords:[]},{approvedRecords:[{...record,publicDisplayApproved:false}]},{approvedRecords:[{...record,expiresAt:now-1}]}])
  assert.equal((await createAdsbExchangeReader({...base,...p,fetcher})()).state,'NOT_CONFIGURED');
 assert.equal((await createAdsbExchangeReader({...base,reserveAttempt:async()=>false,fetcher})()).state,'BUDGET_BLOCKED');assert.equal(calls,0);
});
test('direct licensed API reader coalesces viewers, reserves budget before request, uses server key and never serves expired tracks',async()=>{
 let t=now,calls=0,reservations=0;
 const poll=createAdsbExchangeReader({...base,clock:()=>t,reserveAttempt:async()=>{reservations++;return true;},fetcher:async(url,options)=>{
  assert.equal(reservations,1);calls++;assert.equal(url,'https://gateway.adsbexchange.com/api/aircraft/v2/icao/000001');
  assert.equal(options.headers['api-auth'],base.apiKey);assert.equal(options.headers['Accept-Encoding'],'gzip');assert.equal(options.redirect,'error');
  return new Response(JSON.stringify({ac:[{...aircraft,seen_pos:44}],now}));}});
 const rs=await Promise.all([poll(),poll()]);assert.equal(calls,1);assert.equal(rs[0].tracks.length,1);t+=5000;
 assert.equal((await poll()).state,'STALE');assert.equal(calls,1);
});
test('429 pauses direct enterprise API requests and respects Retry-After',async()=>{
 let t=now,calls=0;const poll=createAdsbExchangeReader({...base,approvedRecords:[{...record,expiresAt:now+3600000}],clock:()=>t,
 fetcher:async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'900'}});}});
 assert.equal((await poll()).state,'UNAVAILABLE');t+=310000;assert.equal((await poll()).state,'UNAVAILABLE');assert.equal(calls,1);
});

test('reviewed registry revocation invalidates cached public data before next request',async()=>{
 const approvedRecords=[{...record}];let calls=0,t=now;
 const poll=createAdsbExchangeReader({...base,approvedRecords,clock:()=>t,fetcher:async()=>{calls++;return new Response(JSON.stringify(payload));}});
 assert.equal((await poll()).tracks.length,1);approvedRecords[0].publicDisplayApproved=false;t+=1000;
 assert.equal((await poll()).state,'NOT_CONFIGURED');assert.equal(calls,1);
});
