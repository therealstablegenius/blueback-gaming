import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {kmkcAir,forgetAir} from './src/kmkc-air.mjs';
import {normalizeMetar,kmkcWeather,resetWeather,MAX_AGE_MS} from './src/kmkc-weather.mjs';
const now=Date.parse('2026-12-27T02:55:00Z'), weatherReq=new Request('https://example.com/api/kmkc-weather'), airReq=new Request('https://example.com/api/kmkc-air');
const weatherEnv={KMKC_METAR_ENABLED:'true'}, airEnv={KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://example.com/normalized',KMKC_FEED_TOKEN:'fixture',KMKC_FEED_ATTRIBUTION:'Test'};
const json=x=>new Response(JSON.stringify(x));
const track={public_id:'anon_abcdefghijklmnop',public_eligible:true,civil:true,lat:39.123,lon:-94.5928,alt_msl_m:400,heading_deg:350,speed_mps:50,on_ground:false,kind:'prop',ts_ms:now-44000};
const metar={icaoId:'KMKC',obsTime:Date.parse('2026-12-27T02:54:00Z')/1000,temp:3.3,dewp:1.1,wdir:330,wspd:6,visib:'10+',altim:1024.8,clouds:[{cover:'SCT',base:3400},{cover:'OVC',base:5000}],rawOb:'KMKC 270254Z 33006KT 10SM SCT034 OVC050 03/01 A3025 RMK AO2 RAE49 SLP248 P0002 60004 T00330011 51029 $'};
test('air cache expires its original snapshot and track at delivery without upstream retry',async()=>{
  forgetAir();let calls=0,t=now;const fetch=async()=>{calls++;return json({at:now-44000,tracks:[track]});};
  const get=async()=> (await kmkcAir(airReq,airEnv,{fetch,clock:()=>t})).json();
  const a=await get();assert.equal(a.at,now-44000);assert.equal(a.tracks.length,1);
  t+=5000;const b=await get();assert.equal(b.state,'STALE');assert.deepEqual(b.tracks,[]);assert.equal(calls,1);
});
test('air cache filters stale individual records and preserves fresh empty status',async()=>{
  forgetAir();let t=now,calls=0;
  const fetch=async()=>{calls++;return json({at:now,tracks:[track,{...track,public_id:'anon_bbcdefghijklmnop',ts_ms:now}]});};
  const get=async()=> (await kmkcAir(airReq,airEnv,{fetch,clock:()=>t})).json();
  await get();t+=5000;const b=await get();assert.equal(b.state,'AVAILABLE');assert.equal(b.tracks.length,1);assert.equal(calls,1);
  forgetAir();assert.equal((await (await kmkcAir(airReq,airEnv,{now,fetch:async()=>json({at:now,tracks:[]})})).json()).state,'AVAILABLE');
});
test('air cache uses fresh credentials and ages observations while the fetch is pending',async()=>{
  forgetAir();let t=now,calls=0;
  const fetch=async()=>{calls++;return json({at:now,tracks:[]});};
  await kmkcAir(airReq,airEnv,{fetch,clock:()=>t});
  await kmkcAir(airReq,{...airEnv,KMKC_FEED_TOKEN:'new'},{fetch,clock:()=>t});assert.equal(calls,2);
  forgetAir();t=now;
  const late=await kmkcAir(airReq,airEnv,{clock:()=>t,fetch:async()=>{t+=5000;return json({at:now-44000,tracks:[track]});}});
  assert.equal((await late.json()).state,'STALE');
});
test('METAR matches supplied fixture, uses actual observation UTC and broken/overcast ceiling',()=>{
  const r=normalizeMetar([metar],now);assert.equal(r.state,'AVAILABLE');assert.equal(r.observation.ceilingFt,5000);
  assert.equal(r.observation.windDirectionDeg,330);assert.equal(r.observation.windSpeedKt,6);assert.equal(r.observation.observedAt,metar.obsTime*1000);
  assert.equal(r.observation.temperatureC,3.3);assert.equal(r.observation.altimeterHpa,1024.8);assert.deepEqual(r.observation.visibility,{miles:10,atLeast:true});
  assert.equal(normalizeMetar([{...metar,icaoId:'KMCI'}],now).state,'UNAVAILABLE');
  assert.equal(normalizeMetar([{...metar,rawOb:'KMCI BAD'}],now).state,'UNAVAILABLE');
  assert.equal(normalizeMetar([metar],now+MAX_AGE_MS+1).state,'STALE');
  assert.equal(normalizeMetar([{...metar,obsTime:(now+180000)/1000}],now).state,'UNAVAILABLE');
  const variable=normalizeMetar([{...metar,wdir:'VRB',visib:1.5,clouds:[{cover:'FEW',base:1000}]}],now);
  assert.equal(variable.observation.windVariable,true);assert.equal(variable.observation.ceilingFt,null);
});
test('weather disabled and HEAD do not call provider; configured requests share a fixed endpoint',async()=>{
  resetWeather();let calls=0;const fetch=async(u,opts)=>{calls++;assert.match(u,/aviationweather\.gov\/api\/data\/metar\?ids=KMKC/);assert.equal(opts.redirect,'error');return json([metar]);};
  assert.equal((await (await kmkcWeather(weatherReq,{}, {fetch,now})).json()).state,'NOT_CONFIGURED');
  assert.equal((await kmkcWeather(new Request(weatherReq,{method:'HEAD'}),weatherEnv,{fetch,now})).status,200);
  assert.equal(calls,0);
  const responses=await Promise.all([kmkcWeather(weatherReq,weatherEnv,{fetch,now}),kmkcWeather(weatherReq,weatherEnv,{fetch,now})]);
  for(const r of responses)assert.equal((await r.json()).state,'AVAILABLE');
  assert.equal(calls,1);
});
test('weather revalidates observation timestamps and respects provider 429 retry interval',async()=>{
  resetWeather();let t=now,calls=0;
  const fetch=async()=>{calls++;return json([{...metar,obsTime:(now-MAX_AGE_MS+2000)/1000}]);};
  const get=async()=> (await kmkcWeather(weatherReq,weatherEnv,{fetch,clock:()=>t})).json();
  assert.equal((await get()).state,'AVAILABLE');t+=3000;assert.equal((await get()).state,'STALE');assert.equal(calls,1);
  resetWeather();calls=0;t=now;const throttle=async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'900'}});};
  const rate=async()=> (await kmkcWeather(weatherReq,weatherEnv,{fetch:throttle,clock:()=>t})).json();
  assert.equal((await rate()).state,'UNAVAILABLE');t+=310000;assert.equal((await rate()).state,'UNAVAILABLE');assert.equal(calls,1);
});
test('weather edge cache avoids upstream fetch and revalidates expiry in a restarted isolate',async()=>{
  resetWeather();let stored=null,calls=0,t=now;
  const cache={match:async()=>stored?stored.clone():null,put:async(_,v)=>{stored=v.clone();}};
  const fetch=async()=>{calls++;return json([{...metar,obsTime:(now-MAX_AGE_MS+2000)/1000}]);};
  const get=async()=> (await kmkcWeather(weatherReq,weatherEnv,{fetch,clock:()=>t,cache})).json();
  assert.equal((await get()).state,'AVAILABLE');resetWeather();t+=3000;assert.equal((await get()).state,'STALE');assert.equal(calls,1);
});
test('ground scenery validator accepts only reviewed scoped, nondegenerate geometry, no invented default',async()=>{
  const src=(await readFile(new URL('./axiom0-casino/floor/kmkc-ground-geometry.js',import.meta.url),'utf8')).replace("import * as THREE from './three.module.js';","");
  const {validateGroundPack}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
  const blank=JSON.parse(await readFile(new URL('./axiom0-casino/floor/kmkc-ground-data.json',import.meta.url),'utf8'));
  assert.deepEqual(validateGroundPack(blank),[]);
  // Synthetic fixture: NOT actual airport geometry.
  const f={type:'Feature',id:'fixture',properties:{kind:'taxiway',elevationM:230},geometry:{type:'Polygon',coordinates:[[[-94.59,39.12],[-94.591,39.12],[-94.591,39.121],[-94.59,39.12]]]}};
  const pack={...blank,status:'REVIEWED',provenance:{source:'https://example.com/fixture',license:'TEST ONLY',reviewDate:'2026-12-26'},features:[f]};
  assert.equal(validateGroundPack(pack).length,1);
  assert.throws(()=>validateGroundPack({...pack,provenance:null}));assert.throws(()=>validateGroundPack({...pack,features:[f,f]}));
  assert.throws(()=>validateGroundPack({...pack,features:[{...f,geometry:{...f.geometry,coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}}]}));
  assert.throws(()=>validateGroundPack({...blank,features:[f]}));
});
test('briefing links are explicit external links and new assets are in normal build list',async()=>{
  const html=await readFile(new URL('./axiom0-casino/floor/kc-3d.html',import.meta.url),'utf8'),build=await readFile(new URL('./deploy/build-casino.mjs',import.meta.url),'utf8');
  for(const url of ['globe.adsbexchange.com/?airport=kmkc','MAP=IFRLOW&amp;L=KMKC','MAP=IFRHIGH&amp;L=KMKC','AviationCharts/?L=KMKC'])assert.ok(html.includes(url));
  assert.ok(html.includes('rel="noopener noreferrer"'));assert.ok(html.includes('id="kmkc-metar-status" role="status"'));
  for(const file of ['kmkc-briefing.js','kmkc-ground-geometry.js','kmkc-ground-data.json'])assert.ok(build.includes("'"+file+"'"));
});
