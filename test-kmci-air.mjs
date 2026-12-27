import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {KMCI,RUNWAYS,distanceFromMci,airportFetcher} from './axiom0-casino/floor/kc3d/kmci-reference.js';
import {tileAt,onGrid} from './axiom0-casino/floor/kc-grid.js';
import {makeGeodesic} from './axiom0-casino/floor/truth-ave-core.js';
import {normalizeMci,kmciAir,forgetMci} from './src/kmci-air.mjs';
const now=1800000000000;
const t={public_id:'anon_abcdefghijklmnop',public_eligible:true,civil:true,scheduled_commercial:true,lat:KMCI.lat,lon:KMCI.lon,alt_msl_m:500,heading_deg:10,speed_mps:80,ts_ms:now,on_ground:false,kind:'jet',callsign:'PRIVATE',icao24:'abcdef'};
const frame=(tracks=[t],at=now,airport='KMCI')=>({airport,at,tracks});
const req=new Request('https://game.example/api/kmci-air');
const env={KMCI_FEED_ENABLED:'true',KMCI_FEED_URL:'https://source.example/normalized',KMCI_FEED_TOKEN:'secret',KMCI_FEED_ATTRIBUTION:'Authorized test fixture'};
test('MCI reference and all runway endpoints are inside existing city grid; length agrees with published record',()=>{
 const geo=makeGeodesic();
 for(const p of [KMCI,...RUNWAYS.flatMap(r=>[r.a,r.b])]){
   const tile=tileAt(p.lat,p.lon);assert.ok(onGrid(tile.c,tile.r));
   const xy=geo.toMeters(p.lat,p.lon),back=geo.toLatLon(xy.x,xy.z);
   assert.ok(Math.abs(back.lat-p.lat)<.00002);assert.ok(Math.abs(back.lon-p.lon)<.00002);
 }
 for(const r of RUNWAYS){const a=geo.toMeters(r.a.lat,r.a.lon),b=geo.toMeters(r.b.lat,r.b.lon);assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-r.lengthM)<15,r.id);}
 assert.ok(distanceFromMci(39.122935,-94.5928233)>15000);
});
test('reject wrong airport, bad age and out-of-radius or non-commercial/private tracks',()=>{
 const variants=[{...t,public_id:'anon_bcdefghijklmnopq',civil:false},{...t,public_id:'anon_cdefghijklmnopqr',scheduled_commercial:false},{...t,public_id:'anon_defghijklmnopqrs',public_eligible:false},{...t,public_id:'N12345'},{...t,public_id:'anon_efghijklmnopqrst',lat:39.122935,lon:-94.5928233},{...t,public_id:'anon_fghijklmnopqrstu',ts_ms:now-45001},t];
 const r=normalizeMci(frame([t,...variants]),now,'test');assert.equal(r.tracks.length,1);assert.equal(r.tracks[0].source,'OBSERVED');
 assert.ok(!JSON.stringify(r).includes('PRIVATE'));assert.ok(!JSON.stringify(r).includes('icao24'));assert.equal(normalizeMci(frame([t],now,'KMKC'),now,'test').state,'UNAVAILABLE');
 assert.equal(normalizeMci(frame([t],now-45001),now,'test').state,'STALE');assert.equal(normalizeMci(frame([]),now,'test').state,'AVAILABLE');
});
test('MCI defaults off even if KMKC configured; disabled or invalid URL never hits source',async()=>{
 forgetMci();let count=0;const f=async()=>{count++;throw Error()};
 for(const e of [{KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:env.KMCI_FEED_URL},{...env,KMCI_FEED_URL:'https://source.example/?key=secret'},{}]){
  assert.equal((await (await kmciAir(req,e,{now,fetch:f})).json()).state,'NOT_CONFIGURED');
 }assert.equal(count,0);
});
test('cache bounds polling, rechecks age and does not retain identity fields; new token isolates cache',async()=>{
 forgetMci();let count=0;const f=async(url,opt)=>{count++;assert.equal(opt.redirect,'error');assert.match(opt.headers.Authorization,/Bearer /);return Response.json(frame([{...t,ts_ms:now-44000}],now-44000));};
 const rs=await Promise.all([kmciAir(req,env,{now,fetch:f}),kmciAir(req,env,{now,fetch:f})]);
 assert.equal(count,1);for(const r of rs){const body=await r.json();assert.equal(body.tracks.length,1);assert.ok(!JSON.stringify(body).includes('secret'));}
 assert.equal((await (await kmciAir(req,env,{now:now+2000,fetch:f})).json()).state,'STALE');assert.equal(count,1);
 await kmciAir(req,{...env,KMCI_FEED_TOKEN:'changed'},{now:now+2000,fetch:f});assert.equal(count,2);
});
test('failure and wrong scope never turn into simulated aircraft; HEAD/POST behavior',async()=>{
 forgetMci();const fail=async()=>{throw Error()};
 assert.deepEqual((await (await kmciAir(req,env,{now,fetch:fail})).json()).tracks,[]);
 const head=await kmciAir(new Request(req.url,{method:'HEAD'}),{}, {now,fetch:fail});assert.equal(await head.text(),'');
 assert.equal((await kmciAir(new Request(req.url,{method:'POST'}),env,{now,fetch:fail})).status,405);
});
test('client scope changes route and rejects wrong or late response',async()=>{
 let scope='KMCI',urls=[];
 const f=airportFetcher(()=>scope,async path=>{urls.push(path);return Response.json({airport:scope,source:'OBSERVED',tracks:[]});});
 assert.equal((await (await f('/api/kmkc-air',{})).json()).airport,'KMCI');
 scope='KMKC';assert.equal((await (await f('/api/kmkc-air',{})).json()).airport,'KMKC');
 assert.deepEqual(urls,['/api/kmci-air','/api/kmkc-air']);
 await assert.rejects(airportFetcher(()=>scope,async()=>Response.json({airport:'KMCI',source:'OBSERVED'}))('',{}));
 let resolve;const pending=airportFetcher(()=>scope,()=>new Promise(r=>{resolve=r}))('',{});scope='KMCI';resolve(Response.json({airport:'KMKC',source:'OBSERVED'}));await assert.rejects(pending);
});
test('MCI integrated without replacing Wheeler simulation, rail or transport sound',async()=>{
 const html=await readFile(new URL('./axiom0-casino/floor/kc-3d.html',import.meta.url),'utf8'),js=await readFile(new URL('./axiom0-casino/floor/kc-3d.js',import.meta.url),'utf8');
 assert.match(html,/id="kmci-btn"/);assert.match(html,/id="kmkc-btn"/);
 assert.match(js,/selectObservedAirport\('KMCI'\)/);assert.match(js,/observedAir\.setEnabled\(false\); \/\/ invalidate/);
 assert.match(js,/else startAirportTraffic\(\)/);assert.match(js,/transportAudio\.update\(camera,observedAir,observedRail\)/);
});
