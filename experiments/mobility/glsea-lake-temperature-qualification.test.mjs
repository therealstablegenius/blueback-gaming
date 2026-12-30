import test from 'node:test';
import assert from 'node:assert/strict';
import { qualifySyntheticGlsea as q } from './glsea-lake-temperature-qualification.mjs';
const day = '2026-12-29';
const opts = { targetDay: day, reviewDay: day };
const p = (changes = {}) => ({
  provenance: 'synthetic-fixture', product: 'noaa-glsea-lakewide-daily-analysis',
  region: 'lake-michigan-lakewide', sourceClass: 'derived-lakewide-daily-analysis',
  unit: 'C', rows: [{ analysisDay: day, value: 8 }], ...changes
});
const checkOffline = out => {
  assert.equal(out.liveEligible, false);
  assert.equal(out.runtimeEligible, false);
  assert.equal(out.samplingAgeKnown, false);
  assert.equal(out.publicationTimeKnown, false);
  assert.equal(out.localHarborCondition, false);
  assert.equal(out.observedWaterTempC, null);
};
test('matching synthetic daily mean remains explicitly non-observation', () => {
  const out = q(p(), opts); checkOffline(out);
  assert.equal(out.status, 'synthetic-analysis-qualified');
  assert.deepEqual(out.analysis, { analysisDay: day, analysisAgeDays: 0, lakewideMeanC: 8,
    label: 'SIM fixture: derived daily lakewide mean; sample freshness unknown' });
  assert.ok(Object.isFrozen(out) && Object.isFrozen(out.analysis));
});
test('Fahrenheit converted to Celsius with defined unit', () => {
  assert.equal(q(p({ unit: 'F', rows: [{analysisDay: day, value: 50}] }), opts).analysis.lakewideMeanC, 10);
});
test('zero Celsius valid rather than missing', () => {
  assert.equal(q(p({rows: [{analysisDay: day, value: 0}]}), opts).analysis.lakewideMeanC, 0);
});
test('does not silently use prior day', () => {
  const out = q(p({rows: [{analysisDay: '2026-12-28', value: 9}]}), opts);
  assert.equal(out.reason, 'target-analysis-day-missing'); assert.equal(out.analysis, null); checkOffline(out);
});
test('stale analysis withheld even when current rows exist', () => {
  const old = '2026-12-26';
  const out = q(p({rows: [{analysisDay: old, value: 8}, {analysisDay: day, value: 9}]}),
    {targetDay: old, reviewDay: day});
  assert.equal(out.status, 'stale'); assert.equal(out.analysis, null); checkOffline(out);
});
test('two days accepted only as date-age policy', () => {
  const targetDay = '2026-12-27';
  const out = q(p({rows: [{analysisDay: targetDay, value: 8}]}), {targetDay, reviewDay: day});
  assert.equal(out.analysis.analysisAgeDays, 2); checkOffline(out);
});
test('duplicate day, including identical values, is ambiguous', () => {
  assert.equal(q(p({rows: [{analysisDay: day, value: 8}, {analysisDay: day, value: 8}]}), opts).reason, 'duplicate-analysis-day');
});
test('future source date blocks whole packet', () => {
  assert.equal(q(p({rows: [{analysisDay: day, value: 8}, {analysisDay: '2026-12-30', value: 8}]}), opts).reason, 'invalid-or-future-analysis-day');
});
test('invalid Gregorian date cannot be normalized silently', () => {
  assert.equal(q(p({rows: [{analysisDay: '2026-02-30', value: 8}]}), opts).reason, 'invalid-or-future-analysis-day');
  assert.equal(q(p(), {targetDay: '2026-02-30', reviewDay: day}).reason, 'invalid-review-date');
});
test('leap day valid and timezone independent', () => {
  const targetDay = '2024-02-29';
  assert.equal(q(p({rows: [{analysisDay: targetDay, value: 8}]}), {targetDay, reviewDay: '2024-03-01'}).analysis.analysisAgeDays, 1);
});
test('unqualified target and ambiguous datetime rejected', () => {
  for (const targetDay of ['2026-12-30', day + 'T00:00:00Z', undefined])
    assert.equal(q(p(), {targetDay, reviewDay: day}).reason, 'invalid-review-date');
});
test('cannot claim harbor, river, aircraft weather or actual observations', () => {
  for (const changes of [{region:'chicago-harbor'}, {region:'missouri-river'}, {product:'METAR'},
    {sourceClass:'real-time-observation'}, {provenance:'provider-raw'}]) {
    const out = q(p(changes), opts); assert.equal(out.status, 'rejected'); checkOffline(out);
  }
});
test('unknown units and invalid numerical input reject', () => {
  assert.equal(q(p({unit: 'K'}), opts).reason, 'unknown-unit');
  for (const value of [null, undefined, NaN, Infinity, '8'])
    assert.equal(q(p({rows: [{analysisDay: day, value}]}), opts).reason, 'invalid-temperature');
});
test('out-of-envelope temperatures reject in either unit', () => {
  for (const [unit,value] of [['C',41],['C',-3],['F',110],['F',20]])
    assert.equal(q(p({unit,rows:[{analysisDay:day,value}]}),opts).reason,'outside-review-envelope');
});
test('series bound prevents unbounded work', () => {
  for (const rows of [null, [], Array(367).fill({analysisDay: day,value:8})])
    assert.equal(q(p({rows}),opts).reason,'missing-or-unbounded-series');
});
test('unordered input selected by exact date, without mutation', () => {
  const rows = Object.freeze([Object.freeze({analysisDay:day,value:8}),Object.freeze({analysisDay:'2026-12-28',value:9})]);
  assert.equal(q(Object.freeze(p({rows})), opts).analysis.lakewideMeanC, 8);
  assert.equal(q(p({rows:[...rows].reverse()}), opts).analysis.lakewideMeanC, 8);
});
