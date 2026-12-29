import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qualifyNdbcGulf as qualify, SOURCE_URL, FRESH_MS, EXPIRE_MS, MAX_BYTES } from './ndbc-gulf-weather-qualification.mjs';
const header = '#YY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES ATMP WTMP DEWP VIS PTDY TIDE\n#yr mo dy hr mn degT m/s m/s m sec sec degT hPa degC degC degC nmi hPa ft\n';
const row = '2026 12 27 09 20 240 8.0 11.0 1.5 6 4.2 225 1015.9 20.1 21.2 9.5 MM MM MM';
const observed = Date.UTC(2026, 11, 27, 9, 20);
const opts = { finalUrl: SOURCE_URL, nowMs: observed + 44 * 60_000 };
const check = (rows = row, options = opts) => qualify(header + rows, options);
test('fixed station observation, UTC, native units and review-only flags', () => {
  const r = check();
  assert.equal(r.status, 'REVIEW_ONLY');
  assert.equal(r.publicDisplayEligible, false);
  assert.equal(r.sourceClass, 'OBSERVED_FIXED_STATION');
  assert.equal(r.latestRecordAt, '2026-12-27T09:20:00.000Z');
  assert.deepEqual(r.wind.values, { fromTrueDeg: 240, speedMps: 8, gustMps: 11, anemometerHeightM: 4.1 });
  assert.deepEqual(r.waves.values, { significantHeightM: 1.5, dominantPeriodS: 6, fromTrueDeg: 225, averagePeriodS: 4.2 });
  assert.equal(r.wind.ageSeconds, 2640);
});
test('missing wave state uses separate original timestamp, not current wind record', () => {
  const older = row.replace('09 20', '08 40');
  const latest = row.replace('1.5 6 4.2 225', 'MM MM MM MM');
  const r = check(older + '\n' + latest);
  assert.equal(r.wind.status, 'FRESH_REVIEW');
  assert.equal(r.waves.status, 'DELAYED_REVIEW');
  assert.equal(r.waves.observedAt, '2026-12-27T08:40:00.000Z');
  assert.notEqual(r.wind.observedAt, r.waves.observedAt);
});
test('cached body expires against original source time on each evaluation', () => {
  assert.equal(check(row, { ...opts, nowMs: observed + FRESH_MS }).wind.status, 'FRESH_REVIEW');
  assert.equal(check(row, { ...opts, nowMs: observed + FRESH_MS + 1 }).wind.status, 'DELAYED_REVIEW');
  assert.equal(check(row, { ...opts, nowMs: observed + EXPIRE_MS }).waves.status, 'DELAYED_REVIEW');
  const r = check(row, { ...opts, nowMs: observed + EXPIRE_MS + 1 });
  assert.equal(r.status, 'UNAVAILABLE');
  assert.equal(r.wind.values, null);
  assert.equal(r.waves.values, null);
});
test('missing field is not a zero; invalid gust is omitted rather than fabricated', () => {
  const r = check(row.replace('8.0 11.0', '0.0 MM').replace('1.5 6 4.2 225', 'MM MM MM MM'));
  assert.equal(r.wind.values.speedMps, 0);
  assert.equal(r.wind.values.gustMps, null);
  assert.equal(r.waves.values, null);
});
test('range, nonnumeric and negative fields fail closed independently', () => {
  const r = check(row.replace('240 8.0 11.0', '999 Infinity 13.0').replace('1.5 6 4.2 225', '1.5 -6 4.2 225'));
  assert.equal(r.status, 'UNAVAILABLE');
  assert.equal(r.wind.values, null); assert.equal(r.waves.values, null);
});
test('malformed/invalid future calendar and time reject whole file', () => {
  for (const bad of ['2026 02 30 09 20','2026 12 27 24 20','2026 12 27 10 05','2026 12 27 09 60','26 12 27 09 20']) {
    assert.equal(check(row.replace('2026 12 27 09 20', bad)).status, 'REJECTED');
  }
});
test('exact final URL and trusted clock required', () => {
  assert.equal(check(row, { ...opts, finalUrl: SOURCE_URL + '?x=1' }).reason, 'SOURCE_MISMATCH');
  assert.equal(check(row, { ...opts, finalUrl: SOURCE_URL.replace('42035','46081') }).reason, 'SOURCE_MISMATCH');
  assert.equal(check(row, { ...opts, nowMs: NaN }).reason, 'INVALID_CLOCK');
});
test('malformed headers, units, HTML or partial rows reject', () => {
  assert.equal(qualify(header.replace('m/s','knots') + row, opts).reason, 'SCHEMA_OR_ROW_LIMIT');
  assert.equal(qualify('<html>error</html>', opts).reason, 'SCHEMA_OR_ROW_LIMIT');
  assert.equal(check(row.slice(0, -3)).reason, 'ROW_SCHEMA');
});
test('duplicate identical rows deduplicate; conflicting timestamps reject', () => {
  assert.equal(check(row + '\n' + row).recordCount, 1);
  assert.equal(check(row + '\n' + row.replace('8.0','14.0')).reason, 'CONFLICTING_DUPLICATE');
});
test('source size, row count and row width bounded', () => {
  assert.equal(qualify('x'.repeat(MAX_BYTES + 1), opts).reason, 'INVALID_BODY_SIZE');
  assert.equal(qualify(header + 'x\n'.repeat(2001), opts).reason, 'SCHEMA_OR_ROW_LIMIT');
  assert.equal(check(row + ' '.repeat(301) + 'x').reason, 'ROW_TOO_LONG');
});
test('all fields absent or too old cannot qualify as simulated weather', () => {
  const absent = row.replace('240 8.0 11.0 1.5 6 4.2 225', 'MM MM MM MM MM MM MM');
  const r = check(absent);
  assert.equal(r.status, 'UNAVAILABLE');
  assert.equal(r.publicDisplayEligible, false);
  assert.equal(r.sourceClass, 'OBSERVED_FIXED_STATION');
});
