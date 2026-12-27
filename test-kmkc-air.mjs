import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalize,kmkcAir,forgetAir} from './src/kmkc-air.mjs';
const {ObservedAirBuffer}=await import('data:text/javascript;base64,'+(await readFile(new URL('./axiom0-casino/floor/kmkc-air-core.js',import.meta.url))).toString('base64'));
const now=1_800_000_000_000;
const track={public_id:'anon_abcdefghijklmnop',public_eligible:true,civil:true,lat:39.123,lon:-94.5928,alt_msl_m:400,heading_deg:350,speed_mps:50,on_ground:false,ts_ms:now,kind:'prop',callsign:'PRIVATE',icao24:'123456'};
const snap=(tracks,at=now)=>({at,tracks});
test('only eligible fresh civilian tracks, identifiers never forwarded',()=>{
 const out=normalize(snap([track,{...track,public_id:'N123AB'},{...track,public_id:'anon_bcdefghijklmnopq',civil:false},{...track,public_id:'anon_cdefghijklmnopqr',public_eligible:false},{...track,public_id:'anon_defghijklmnopqrs',lat:40},{...track,public_id:'anon_efghijklmnopqrst',ts_ms:now-46000}]),now,'Example licensed source');
 assert.equal(out.tracks.length,1);assert.equal(out.tracks[0].source,'OBSERVED');assert.ok(!JSON.stringify(out).includes('PRIVATE'));assert.ok(!('icao24' in out.tracks[0]));
});
test('stale and empty are explicitly distinct',()=>{
 assert.equal(normalize(snap([track],now-46000),now,'x').state,'STALE');
 assert.equal(normalize(snap([]),now,'x').state,'AVAILABLE');
});
test('not configured never calls upstream; errors never synthesize a track',async()=>{
 forgetAir();const req=new Request('https://example.com/api/kmkc-air');
 let calls=0;const f=async()=>{calls++;throw Error('outage');};
 assert.equal((await (await kmkcAir(req,{}, {fetch:f,now})).json()).state,'NOT_CONFIGURED');assert.equal(calls,0);
 const env={KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://feed.example.com/normalized',KMKC_FEED_TOKEN:'secret',KMKC_FEED_ATTRIBUTION:'Example'};
 const out=await (await kmkcAir(req,env,{fetch:f,now})).json();assert.equal(out.state,'UNAVAILABLE');assert.deepEqual(out.tracks,[]);
});
test('concurrent request shares upstream snapshot; auth remains server-side',async()=>{
 forgetAir();const req=new Request('https://example.com/api/kmkc-air');
 const env={KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://feed.example.com/normalized',KMKC_FEED_TOKEN:'secret',KMKC_FEED_ATTRIBUTION:'Example'};
 let calls=0;const f=async(u,i)=>{calls++;assert.equal(i.headers.Authorization,'Bearer secret');assert.equal(i.redirect,'error');return new Response(JSON.stringify(snap([track])));};
 const replies=await Promise.all([kmkcAir(req,env,{fetch:f,now}),kmkcAir(req,env,{fetch:f,now})]);assert.equal(calls,1);
 for(const r of replies){assert.ok(!(await r.text()).includes('secret'));}
});
test('shortest-angle interpolation, no extrapolation, stale expiry and invalid source',()=>{
 const b=new ObservedAirBuffer();b.ingest(normalize(snap([track]),now,'x'),now);
 const next={...track,lat:39.124,heading_deg:10,ts_ms:now+10000};
 b.ingest(normalize(snap([next],now+10000),now+10000,'x'),now+10000);
 const p=b.positions(now+15000)[0];assert.ok(Math.abs(p.lat-39.1235)<1e-8);assert.equal(p.heading_deg,0);
 assert.equal(b.positions(now+25000)[0].lat,next.lat);assert.equal(b.positions(now+56000).length,0);
 b.ingest({source:'SIM',state:'AVAILABLE',tracks:[track]},now);assert.equal(b.positions(now).length,0);
});
test('runway endpoints agree with published lengths and map anchor',async()=>{
 const source=(await readFile(new URL('./axiom0-casino/floor/kmkc-airport.js',import.meta.url),'utf8')).replace("import * as THREE from './three.module.js';","");
 const {KMKC,RUNWAYS}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.equal(KMKC.lat,39.122935);assert.equal(KMKC.lon,-94.5928233);
 for(const r of RUNWAYS){const d=Math.hypot((r.b.lat-r.a.lat)*111025,(r.b.lon-r.a.lon)*86480);assert.ok(Math.abs(d-r.lengthM)<12,r.id+' length '+d);}
});


const {sampleAirportTraffic,SIM_CYCLE_SECONDS}=await import('data:text/javascript;base64,'+(await readFile(new URL('./axiom0-casino/floor/kmkc-air-core.js',import.meta.url))).toString('base64'));
const runway={a:{x:0,y:2,z:0},b:{x:425,y:5,z:-2037}};
test('fictional KMKC cycle lands within 18 seconds, rolls out, takes off, and climbs on the runway axis',()=>{
  const sample=t=>sampleAirportTraffic(runway,t);
  for(const [t,phase] of [[0,'APPROACH'],[14,'FLARE'],[18,'ROLLOUT'],[38,'STOPPED'],[43,'TAKEOFF_ROLL'],[63,'CLIMB'],[83,'RESET']]){
    const p=sample(t);assert.equal(p.phase,phase);assert.equal(p.source,'SIM');assert.ok(Math.abs(p.x*(-2037)-p.z*425)<1e-8);assert.ok(p.height>=0);
  }
  assert.ok(sample(0).height>sample(14).height);assert.ok(sample(14).height>sample(18).height);
  assert.equal(sample(18).height,0);assert.equal(sample(38).speed,0);assert.equal(sample(43).height,0);
  assert.ok(sample(62).speed>sample(44).speed);assert.ok(sample(80).height>sample(65).height);
  assert.equal(sample(83).visible,false);assert.deepEqual(sample(SIM_CYCLE_SECONDS),sample(0));
  for(const t of [14,18,38,43,63]){const p=sample(t-1e-5),q=sample(t);assert.ok(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.002);}
});
test('airport controls retain separate SIM and observed modes, with an external FlightAware window',async()=>{
  const html=await readFile(new URL('./axiom0-casino/floor/kc-3d.html',import.meta.url),'utf8');
  const js=await readFile(new URL('./axiom0-casino/floor/kc-3d.js',import.meta.url),'utf8');
  assert.match(html,/id="kmkc-demo-btn" aria-pressed="false"/);assert.match(html,/id="kmkc-flightaware-btn"/);
  assert.ok(js.includes("window.open('https://www.flightaware.com/live/airport/KMKC','_blank','noopener,noreferrer,width=950,height=760')"));
  assert.ok(js.includes('else startAirportTraffic();'));assert.ok(js.includes('setAirportTraffic(false);'));assert.ok(js.includes('airportTraffic.update(dt'));
});

// Run readiness regressions through the existing KMKC test entrypoint.
import "./test-kmkc-readiness.mjs";

import "./test-kmkc-adsbexchange.mjs";

import "./test-flightaware-bridge.mjs";
