import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalize,kmkcAir,forgetAir,readTailRegistry} from './src/kmkc-air.mjs';
const {ObservedAirBuffer,sampleLanding,DEMO_CYCLE,SimATCRadio}=await import('data:text/javascript;base64,'+(await readFile(new URL('./axiom0-casino/floor/kmkc-air-core.js',import.meta.url))).toString('base64'));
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

test('verified registration privately resolves an allowed aircraft model type, never emits identity',()=>{
 const registry=readTailRegistry('{"N123AB":"C172","N555AA":"B350","N987XY":"../../bad"}');
 const input={...track,registration:'N123AB',registration_eligible:true,aircraft_type:'C172',destination_icao:'KMKC'};
 const [p]=normalize(snap([input]),now,'fixture',registry).tracks;
 assert.equal(p.asset_id,'C172');assert.equal(p.asset_match,'TAIL_REGISTRY');assert.equal(p.airport_relation,'INBOUND');
 assert.ok(!JSON.stringify(p).includes('N123AB'));assert.ok(!Object.hasOwn(p,'registration'));
 const [contradiction]=normalize(snap([{...input,aircraft_type:'C525'}]),now,'fixture',registry).tracks;
 assert.equal(contradiction.asset_id,'C525');assert.equal(contradiction.asset_match,'REPORTED_TYPE');
 const [unapproved]=normalize(snap([{...input,registration_eligible:false,aircraft_type:undefined}]),now,'fixture',registry).tracks;
 assert.equal(unapproved.asset_match,'CLASS_ONLY');assert.equal(unapproved.asset_id,'LIGHT_PROP');
 assert.equal(registry.size,2);assert.equal(readTailRegistry('!bad').size,0);
});
test('SIM landing maintains runway axis, continuous descending approach and ground rollout',()=>{
 const runway={a:{x:100,z:100,y:5},b:{x:100,z:-1980,y:6}};
 const first=sampleLanding(runway,0),flare=sampleLanding(runway,18),touch=sampleLanding(runway,22),roll=sampleLanding(runway,30),done=sampleLanding(runway,45);
 assert.equal(first.source,'SIM');assert.equal(first.phase,'APPROACH');assert.equal(flare.phase,'FLARE');
 assert.equal(touch.phase,'ROLLOUT');assert.equal(done.phase,'COMPLETE');
 assert.ok(first.y>flare.y&&flare.y>touch.y);assert.equal(touch.heading,0);
 assert.ok(touch.z<100&&touch.z>runway.b.z);assert.ok(done.z>runway.b.z);
 assert.ok(roll.speed<touch.speed&&done.speed===0);assert.equal(first.x,100);assert.equal(done.x,100);
 for(const edge of [18,22,44]){const a=sampleLanding(runway,edge-1e-6),b=sampleLanding(runway,edge);assert.ok(Math.abs(a.y-b.y)<.001);assert.ok(Math.abs(a.z-b.z)<.001);}
 assert.deepEqual(sampleLanding(runway,DEMO_CYCLE),first);
});
test('SIM radio requires opt-in, speaks explicitly fictional speech and stops on device failure',()=>{
 const lines=[],reports=[];class U{constructor(text){this.text=text;}}
 const synth={speaking:false,speak:u=>lines.push(u)};
 const radio=new SimATCRadio({synth,Utterance:U,onStatus:s=>reports.push(s)});
 assert.equal(radio.say('not opted in'),false);assert.equal(radio.toggle(),true);assert.match(lines[0].text,/fictional/i);
 lines[0].onend();radio.phase('ROLLOUT');assert.match(lines[1].text,/Simulation.*wheels down/);
 lines[1].onerror();assert.equal(radio.enabled,false);assert.match(reports.at(-1),/failed/);
});
