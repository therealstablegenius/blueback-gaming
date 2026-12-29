import test from 'node:test';
import assert from 'node:assert/strict';
import {ENDPOINT, FIXTURE_SERIES, MAX_AGE_MS, PROPOSED_REFRESH_MS, CFS_TO_CMS, qualifyDischarge} from './kansas-river-desoto-discharge.mjs';
const NOW = Date.parse('2026-12-29T07:00:00Z');
const iso = ms => new Date(ms).toISOString().replace('.000Z','Z');
function fixture(properties = {}, wrapper = {}) {
  return {fixture:true, source:ENDPOINT, httpStatus:200, nowMs:NOW, receivedAtMs:NOW-1000,
    payload:{type:'FeatureCollection',features:[{type:'Feature',properties:{
      monitoring_location_id:'USGS-06892350', parameter_code:'00060', statistic_id:'00011',
      time_series_id:FIXTURE_SERIES, unit_of_measure:'ft3/s', approval_status:'Provisional',
      qualifier:'', time:iso(NOW-60000), value:'1000', ...properties
    }}]},...wrapper};
}
function rejected(input, reason) {
  const r=qualifyDischarge(input);
  assert.equal(r.status,'HELD'); assert.equal(r.reason,reason);
  assert.equal(r.cfs,null); assert.equal(r.cms,null);
  assert.equal(r.liveEligible,false); assert.equal(r.cacheEligible,false);
}
test('canonical conversion and provisional status',()=>{
  const r=qualifyDischarge(fixture());
  assert.equal(r.status,'FIXTURE_CURRENT'); assert.equal(r.cfs,1000);
  assert.ok(Math.abs(r.cms-28.316846592)<1e-12);
  assert.equal(r.approval,'Provisional'); assert.equal(r.ageMs,60000);
  assert.equal(r.liveEligible,false); assert.equal(r.cacheEligible,false);
});
test('international foot conversion within binary64 tolerance',()=>assert.ok(Math.abs(CFS_TO_CMS-0.3048**3)<1e-17));
test('approved zero accepted',()=>{const r=qualifyDischarge(fixture({value:'0',approval_status:'Approved'}));assert.equal(r.cfs,0);assert.equal(r.cms,0);assert.equal(r.approval,'Approved')});
test('refresh policy is proposal only',()=>{assert.equal(PROPOSED_REFRESH_MS,900000);assert.equal(MAX_AGE_MS,3600000)});
test('fixture flag required',()=>rejected(fixture({}, {fixture:false}),'fixture-only'));
test('fixed endpoint required',()=>rejected(fixture({}, {source:ENDPOINT+'&x=1'}),'source-or-http'));
test('rate limited is held',()=>rejected(fixture({}, {httpStatus:429}),'source-or-http'));
test('failed request held',()=>rejected(fixture({}, {httpStatus:503}),'source-or-http'));
test('receipt future held',()=>rejected(fixture({}, {receivedAtMs:NOW+1}),'clock'));
test('invalid clocks held',()=>rejected(fixture({}, {nowMs:NaN}),'clock'));
test('wrong site rejected',()=>rejected(fixture({monitoring_location_id:'USGS-OTHER'}),'identity-or-statistic'));
test('wrong parameter rejected',()=>rejected(fixture({parameter_code:'00065'}),'identity-or-statistic'));
test('wrong statistic rejected',()=>rejected(fixture({statistic_id:'00003'}),'identity-or-statistic'));
test('unknown series rejected',()=>rejected(fixture({time_series_id:'UNVERIFIED'}),'identity-or-statistic'));
test('unconfirmed unit rejected',()=>rejected(fixture({unit_of_measure:'m3/s'}),'unit'));
test('unknown approval rejected',()=>rejected(fixture({approval_status:null}),'approval'));
test('qualifier missing or flagged rejected',()=>{for(const qualifier of [undefined,null,'estimated','ice',[]])rejected(fixture({qualifier}),'qualified-or-unknown')});
test('ambiguous and empty collections held',()=>{for(const count of [0,2,6]){const f=fixture();f.payload.features=Array(count).fill(f.payload.features[0]);rejected(f,'ambiguous-or-missing-series')}});
test('bad feature shape held',()=>{const f=fixture();f.payload.features[0].properties=null;rejected(f,'shape')});
test('invalid timestamp and rollover rejected',()=>{for(const time of [undefined,'2026-02-30T00:00:00Z','2026-12-29T07:00:00-00:00','2026-12-29'])rejected(fixture({time}),'observation-time')});
test('observation later than receipt rejected',()=>rejected(fixture({time:iso(NOW)}),'observation-time'));
test('exact expiry accepted',()=>assert.equal(qualifyDischarge(fixture({time:iso(NOW-MAX_AGE_MS)})).status,'FIXTURE_CURRENT'));
test('old source cannot be refreshed by last_modified and receipt',()=>{const r=qualifyDischarge(fixture({time:iso(NOW-MAX_AGE_MS-1000),last_modified:iso(NOW-1000)}));assert.equal(r.status,'STALE');assert.equal(r.ageMs,MAX_AGE_MS+1000);assert.equal(r.cfs,null);assert.equal(r.cms,null);assert.equal(r.liveEligible,false);assert.equal(r.cacheEligible,false)});
test('missing observation cannot be replaced by last_modified',()=>rejected(fixture({time:undefined,last_modified:iso(NOW-1000)}),'observation-time'));
test('noncanonical values held',()=>{for(const value of [null,1000,'','-1','1e3','NaN','Infinity',' 1','01','1.'])rejected(fixture({value}),'value-format')});
test('out of synthetic envelope held',()=>rejected(fixture({value:'1000000001'}),'fixture-envelope'));
test('no raw payload, raw IDs, geometry or operational inference returned',()=>{const f=fixture();f.payload.features[0].geometry={type:'Point',coordinates:[1,2]};const r=qualifyDischarge(f);assert.deepEqual(Object.keys(r).sort(),['ageMs','approval','cacheEligible','cfs','cms','liveEligible','reason','sourceClass','status'].sort());});
