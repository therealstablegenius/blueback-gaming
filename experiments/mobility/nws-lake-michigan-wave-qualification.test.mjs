import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE, qualifySyntheticOffshoreForecast as qualify} from './nws-lake-michigan-wave-qualification.mjs';
const now = '2026-12-29T19:00:00Z';
const envelope = () => ({ ...SOURCE, unit:'ft', issuedAtUtc:'2026-12-29T14:48:00Z',
  periods: [{validFromUtc:'2026-12-29T18:00:00Z',validToUtc:'2026-12-30T00:00:00Z',
    significantFt:[4,6], occasionalFt:8}]
});
const status = (input, at=now) => qualify(input,at).status;
test('exact international foot conversion and separate statistics',()=> {
  const x=qualify(envelope(),now);
  assert.equal(x.status,'synthetic-forecast-qualified');
  assert.deepEqual(x.forecast.significantHeightM,[4*0.3048,6*0.3048]);
  assert.equal(x.forecast.occasionalHeightM,8*0.3048);
  assert.equal(x.forecast.issueAgeMs,15120000);
});
test('forecast cannot become live, observed or game runtime data',()=> {
  const x=qualify(envelope(),now); assert.equal(x.observedWaveHeightM,null);
  assert.equal(x.observationStatus,'unverified'); assert.equal(x.liveEligible,false);
  assert.equal(x.runtimeEligible,false); assert.match(x.forecast.label,/not an observation/);
});
test('rejects adjacent offshore, harbor and nearshore zone substitutions',()=> {
  for(const zone of ['LMZ777','LMZ742','LMZ743','LMZ080']) assert.equal(status({...envelope(),zone}),'unqualified-source');
  assert.equal(status({...envelope(),domain:'nearshore'}),'unqualified-source');
});
test('requires synthetic provenance, forecast class, product and explicit units',()=> {
  for(const patch of [{provenance:'live'},{sourceClass:'observation'},{product:'GLFLM'},{unit:'m'},{unit:undefined}])
    assert.equal(status({...envelope(),...patch}),'unqualified-source');
});
test('does not interpret offset, local, invalid dates or missing issue as UTC',()=> {
  for(const issuedAtUtc of ['2026-12-29T14:48:00','2026-12-29T08:48:00-06:00','2026-02-30T14:48:00Z',undefined])
    assert.equal(status({...envelope(),issuedAtUtc}),'invalid-issue-time');
  assert.equal(status(envelope(),'2026-12-29T19:00:00'),'invalid-review-time');
});
test('future issue rejected',()=>assert.equal(status({...envelope(),issuedAtUtc:'2026-12-29T19:00:01Z'}),'future-issue'));
test('issue age maximum is inclusive, stale one second after',()=> {
  const a=envelope();a.issuedAtUtc='2026-12-29T07:00:00Z';
  assert.equal(status(a),'synthetic-forecast-qualified');
  assert.equal(status(a,'2026-12-29T19:00:01Z'),'stale-issue');
});
test('valid period is half-open; no early or expired extrapolation',()=> {
  const a=envelope();assert.equal(status(a,'2026-12-29T17:59:59Z'),'no-current-forecast-period');
  assert.equal(status(a,'2026-12-29T18:00:00Z'),'synthetic-forecast-qualified');
  assert.equal(status(a,'2026-12-30T00:00:00Z'),'no-current-forecast-period');
});
test('unknown, equal, reversed and pre-issue period limits rejected',()=> {
  for(const patch of [{validFromUtc:'REST OF TODAY'},{validToUtc:'2026-12-29T18:00:00Z'},
    {validToUtc:'2026-12-29T17:00:00Z'},{validFromUtc:'2026-12-29T14:47:59Z'},{validToUtc:'2027-01-10T00:00:00Z'}]) {
    const a=envelope();Object.assign(a.periods[0],patch);assert.equal(status(a),'ambiguous-validity');
  }
});
test('missing/invalid range never translates to calm',()=> {
  for(const significantFt of [undefined,null,[],[0],['0',1],[7,4],[-1,3],[0,NaN],[0,Infinity],[1,101]]) {
    const a=envelope();a.periods[0].significantFt=significantFt;
    assert.equal(status(a),'invalid-wave-statistic');assert.equal(qualify(a,now).forecast,null);
  }
});
test('explicit synthetic zero accepted; unknown occasional remains null',()=> {
  const a=envelope();a.periods[0].significantFt=[0,0];delete a.periods[0].occasionalFt;
  const x=qualify(a,now);assert.deepEqual(x.forecast.significantHeightM,[0,0]);assert.equal(x.forecast.occasionalHeightM,null);
});
test('reject contradictory occasional values rather than inventing a ratio',()=> {
  for(const occasionalFt of [5,null,'8',Infinity]) {
    const a=envelope();a.periods[0].occasionalFt=occasionalFt;assert.equal(status(a),'invalid-wave-statistic');
  }
});
test('overlap rejected for the whole envelope',()=> {
  const a=envelope();a.periods.push({...a.periods[0],validFromUtc:'2026-12-29T20:00:00Z',validToUtc:'2026-12-30T03:00:00Z'});
  assert.equal(status(a),'overlapping-periods');
});
test('unordered contiguous intervals, correct boundary selection, input unchanged',()=> {
  const a=envelope(),p={...a.periods[0],validFromUtc:'2026-12-29T15:00:00Z',validToUtc:'2026-12-29T18:00:00Z',significantFt:[1,2]};
  a.periods.push(p);const before=JSON.stringify(a);
  assert.deepEqual(qualify(a,'2026-12-29T17:59:59Z').forecast.significantHeightM,[0.3048,0.6096]);
  assert.deepEqual(qualify(a,'2026-12-29T18:00:00Z').forecast.significantHeightM,[4*0.3048,6*0.3048]);
  assert.equal(JSON.stringify(a),before);
});
test('empty and oversized period sets rejected',()=> {
  for(const periods of [null,[],Array(49).fill(envelope().periods[0])]) assert.equal(status({...envelope(),periods}),'invalid-period-count');
});
test('malformed later period rejected even if current one valid',()=> {
  const a=envelope();a.periods.push(null);assert.equal(status(a),'ambiguous-validity');
});
