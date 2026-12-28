import assert from 'node:assert/strict';
import test from 'node:test';
import {cases,fixture,validateFixture} from './air-altitude-fixture-gate.mjs';
import {checkAgainst} from './check-air-altitude-boundary.mjs';

for(const {name,f,expected} of cases()){
  test(name,()=>{
    const r=validateFixture(f);
    assert.equal(r.fixtureEligible,expected);
    assert.equal(r.productionEligible,false);
    assert.deepEqual(Object.keys(r).sort(),['fixtureEligible','productionEligible','reason']);
  });
}
test('non-fixture input fails closed',()=>{
  for(const f of [null,{},[],{...fixture(),synthetic:false}]){
    assert.equal(validateFixture(f).fixtureEligible,false);
  }
});
test('NaN and numeric strings cannot become an altitude',()=>{
  for(const value of [NaN,Infinity,'1000',null]){
    const f=fixture();f.source.value=value;
    assert.equal(validateFixture(f).fixtureEligible,false);
  }
});
test('strict upper timestamp and skew limits',()=>{
  const f=fixture();f.source.altitudeAtMs=f.receivedAtMs+2001;
  assert.equal(validateFixture(f).fixtureEligible,false);
  f.source.altitudeAtMs=f.receivedAtMs-3001;
  assert.equal(validateFixture(f).fixtureEligible,false);
});
test('orthometric direct datum mismatch',()=>{
  const f=fixture();f.source.type='ORTHOMETRIC';f.source.reference='NAVD88';delete f.source.geoid;
  assert.equal(validateFixture(f).reason,'SOURCE_DATUM_MISMATCH');
});
test('wrong output units rejected despite matching numeric height',()=>{
  const f=fixture();f.normalized.unit='FT';
  assert.equal(validateFixture(f).reason,'NORMALIZED_HEIGHT_MISMATCH');
});
test('out-of-range height after conversion rejected',()=>{
  const f=fixture();f.source.value=100000;
  assert.equal(validateFixture(f).reason,'OUTSIDE_FIXTURE_RANGE');
});
test('mock overly trusting normalized boundary is rejected and reports counts only',()=>{
  const r=checkAgainst((s)=>({state:'AVAILABLE',tracks:s.tracks}),{lat:0,lon:0});
  assert.equal(r.fixtureCases,18);assert.equal(r.expectedEligible,3);
  assert.equal(r.falseAccepted,15);assert.equal(r.falseRejected,0);
  assert.equal(r.strictPass,false);assert.equal(r.productionEligible,false);
  assert(!JSON.stringify(r).includes('anon_'));
});
test('mock completely rejecting boundary is not a passing oracle',()=>{
  const r=checkAgainst(()=>({state:'STALE',tracks:[]}),{lat:0,lon:0});
  assert.equal(r.falseRejected,3);assert.equal(r.strictPass,false);
});
