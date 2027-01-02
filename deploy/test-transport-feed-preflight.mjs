import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectConfig,inspectSnapshots,inspectPublicResponses} from './transport-feed-preflight.mjs';
import {kmkcAir,forgetAir} from '../src/kmkc-air.mjs';
import {kcRail} from '../src/kc-rail.mjs';
const now=1_800_000_000_000;
const airTrack={public_id:'anon_fixture_test_0001',public_eligible:true,civil:true,lat:39.123,lon:-94.5928,alt_msl_m:400,heading_deg:45,speed_mps:60,ts_ms:now,on_ground:false,kind:'prop'};
const railTrack={id:'fixture-car',public_eligible:true,kind:'streetcar',source:'LIVE',lat:39.0999,lon:-94.5835,heading_deg:90,ts_ms:now,speed_mps:8};
const a=(tracks=[airTrack],at=now)=>({at,tracks});
const r=(tracks=[railTrack],at=now,source='LIVE')=>({at,source,tracks});
const env={KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://air.example.invalid/normalized',KMKC_FEED_TOKEN:'secret-air-fixture',KMKC_FEED_ATTRIBUTION:'fixture-air',BLUEBACK_AIR_PUBLIC_DISPLAY_APPROVED:'true',KC_RAIL_MODE:'LIVE',KC_RAIL_URL:'https://rail.example.invalid/normalized',KC_RAIL_TOKEN:'secret-rail-fixture',KC_RAIL_ATTRIBUTION:'fixture-rail',BLUEBACK_RAIL_PUBLIC_DISPLAY_APPROVED:'true'};
test('lists missing configuration names, no values or provider call',()=>{
  const out=inspectConfig({});
  assert.deepEqual(out.aircraft.missing,['KMKC_FEED_ENABLED','KMKC_FEED_URL','KMKC_FEED_TOKEN','KMKC_FEED_ATTRIBUTION','BLUEBACK_AIR_PUBLIC_DISPLAY_APPROVED']);
  assert.deepEqual(out.rail.missing,['KC_RAIL_MODE','KC_RAIL_URL','KC_RAIL_ATTRIBUTION','BLUEBACK_RAIL_PUBLIC_DISPLAY_APPROVED']);
  assert.equal(out.rail.readyForProviderValidation,false);
});
test('complete operator-attested configuration is ready for validation, not proof of live service',()=>{
  const out=inspectConfig(env);
  assert.equal(out.aircraft.readyForProviderValidation,true);
  assert.equal(out.rail.readyForProviderValidation,true);
  assert.doesNotMatch(JSON.stringify(out),/secret|example\.invalid|fixture/);
});
test('unsafe URLs, false approvals, unknown modes and whitespace rejected without disclosing values',()=>{
  const out=inspectConfig({...env,KMKC_FEED_URL:'https://user:supersecret@air.invalid/normalized',BLUEBACK_AIR_PUBLIC_DISPLAY_APPROVED:'false',KC_RAIL_URL:'https://rail.invalid/?key=secret',KC_RAIL_MODE:'bad',KC_RAIL_ATTRIBUTION:'   '});
  assert.deepEqual(out.aircraft.invalid,['KMKC_FEED_URL','BLUEBACK_AIR_PUBLIC_DISPLAY_APPROVED']);
  assert.deepEqual(out.rail.invalid,['KC_RAIL_MODE','KC_RAIL_URL']);
  assert.deepEqual(out.rail.missing,['KC_RAIL_ATTRIBUTION']);
  assert.doesNotMatch(JSON.stringify(out),/supersecret|https:|\bbad\b/);
});
test('valid fixture tracks are accepted; output only includes source classes and counts',()=>{
  const out=inspectSnapshots({air:a(),rail:r(),now});
  assert.deepEqual(out,{aircraft:{result:'OBSERVED_TRACKS',count:1},rail:{result:'OBSERVED_TRACKS',count:1}});
  assert.doesNotMatch(JSON.stringify(out),/anon_|fixture-car|39\.123/);
});
test('stale and future snapshots are not accepted',()=>{
  assert.deepEqual(inspectSnapshots({air:a([airTrack],now-45001),rail:r([railTrack],now+2001),now}),{aircraft:{result:'STALE',count:0},rail:{result:'STALE',count:0}});
});
test('all-ineligible, empty or aged tracks are distinct from configured failure',()=>{
  const out=inspectSnapshots({air:a([{...airTrack,civil:false}]),rail:r([{...railTrack,ts_ms:now-31000}]),now});
  assert.deepEqual(out,{aircraft:{result:'NO_ELIGIBLE_TRACKS',count:0},rail:{result:'NO_ELIGIBLE_TRACKS',count:0}});
  assert.deepEqual(inspectSnapshots({air:a([]),rail:r([]),now}),out);
});
test('GTFS scheduled tracks never count as observed live',()=>{
  const schedule=r([{...railTrack,source:'GTFS_SIM'}],now,'GTFS_SIM');
  assert.equal(inspectSnapshots({air:a(),rail:schedule,now}).rail.result,'STALE');
  assert.deepEqual(inspectSnapshots({air:a(),rail:schedule,railMode:'GTFS_SIM',now}).rail,{result:'SCHEDULED_TRACKS',count:1});
});
test('public status classification preserves actual failure reason and disallows fake available envelopes',()=>{
  const out=inspectPublicResponses({air:{state:'NOT_CONFIGURED',tracks:[]},rail:{state:'UNAVAILABLE',tracks:[]},now});
  assert.deepEqual(out,{aircraft:{result:'NOT_CONFIGURED',count:0},rail:{result:'UNAVAILABLE',count:0}});
  const fake={state:'AVAILABLE',at:now,attribution:'fixture',source:'OBSERVED',tracks:[{source:'SIM',ts_ms:now}]};
  assert.equal(inspectPublicResponses({air:fake,rail:{state:'NOT_CONFIGURED',tracks:[]},now}).aircraft.result,'INVALID_ENVELOPE');
  const malformed={...fake,tracks:[{source:'OBSERVED',ts_ms:now}]};
  assert.equal(inspectPublicResponses({air:malformed,rail:{state:'NOT_CONFIGURED',tracks:[]},now}).aircraft.result,'INVALID_ENVELOPE');
});
test('existing handlers transition NOT_CONFIGURED to fresh tracks only on configured mock upstream',async()=>{
  forgetAir();let calls=0;
  const mock=async(url,opt)=>{
    calls++;
    assert.equal(opt.redirect,'error');
    if(url===env.KMKC_FEED_URL) {
      assert.equal(opt.headers.Authorization,'Bearer '+env.KMKC_FEED_TOKEN);
      return new Response(JSON.stringify(a()));
    }
    assert.equal(url,env.KC_RAIL_URL);
    assert.equal(opt.headers.Authorization,'Bearer '+env.KC_RAIL_TOKEN);
    return new Response(JSON.stringify(r()));
  };
  const reqA=new Request('https://example.invalid/api/kmkc-air'),reqR=new Request('https://example.invalid/api/kc-rail');
  const initial=await Promise.all([kmkcAir(reqA,{}, {now,fetch:mock}),kcRail(reqR,{}, {now,fetch:mock})]);
  assert.equal(calls,0);
  for (const v of initial) assert.equal((await v.json()).state,'NOT_CONFIGURED');
  const next=await Promise.all([kmkcAir(reqA,env,{now,fetch:mock}),kcRail(reqR,env,{now,fetch:mock})]);
  const [air,rail]=await Promise.all(next.map(x=>x.json()));
  assert.equal(calls,2);
  assert.deepEqual(inspectPublicResponses({air,rail,now}),{aircraft:{result:'OBSERVED_TRACKS',count:1},rail:{result:'OBSERVED_TRACKS',count:1}});
  assert.doesNotMatch(JSON.stringify([air,rail]),/secret-air|secret-rail/);
  assert.equal(air.tracks[0].ts_ms,now);assert.equal(rail.tracks[0].ts_ms,now);
});
