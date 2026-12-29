// Reserve-only synthetic discharge qualification; never imported by production.
export const ENDPOINT = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?monitoring_location_id=USGS-06892350&parameter_code=00060&limit=5&f=json';
export const FIXTURE_SERIES = 'FIXTURE-SERIES-DESOTO';
export const MAX_AGE_MS = 60 * 60 * 1000;
export const PROPOSED_REFRESH_MS = 15 * 60 * 1000;
export const CFS_TO_CMS = 0.028316846592; // International foot cubed.
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function epoch(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)) return NaN;
  const t = Date.parse(s);
  return Number.isFinite(t) && new Date(t).toISOString() === s.slice(0, -1) + '.000Z' ? t : NaN;
}
const result = (status, reason, values = {}) => ({
  status, reason, sourceClass: 'synthetic-instantaneous-discharge-fixture',
  liveEligible: false, cacheEligible: false, cfs: null, cms: null,
  ageMs: null, approval: null, ...values
});
export function qualifyDischarge(input) {
  const hold = reason => result('HELD', reason);
  if (!record(input) || input.fixture !== true) return hold('fixture-only');
  const {source, httpStatus, payload, receivedAtMs, nowMs} = input;
  if (source !== ENDPOINT || httpStatus !== 200) return hold('source-or-http');
  if (!Number.isSafeInteger(nowMs) || !Number.isSafeInteger(receivedAtMs) ||
      nowMs < 0 || receivedAtMs < 0 || receivedAtMs > nowMs) return hold('clock');
  if (!record(payload) || payload.type !== 'FeatureCollection' ||
      !Array.isArray(payload.features) || payload.features.length !== 1) return hold('ambiguous-or-missing-series');
  const feature = payload.features[0];
  if (!record(feature) || feature.type !== 'Feature' || !record(feature.properties)) return hold('shape');
  const p = feature.properties;
  // These are deliberately fixture conventions, NOT confirmed real provider series/unit/qualifier.
  if (p.monitoring_location_id !== 'USGS-06892350' || p.parameter_code !== '00060' ||
      p.statistic_id !== '00011' || p.time_series_id !== FIXTURE_SERIES) return hold('identity-or-statistic');
  if (p.unit_of_measure !== 'ft3/s') return hold('unit');
  if (p.approval_status !== 'Approved' && p.approval_status !== 'Provisional') return hold('approval');
  if (p.qualifier !== '') return hold('qualified-or-unknown');
  const observedAt = epoch(p.time);
  if (!Number.isFinite(observedAt) || observedAt > receivedAtMs) return hold('observation-time');
  // last_modified and receipt clocks never reset observation freshness.
  const ageMs = nowMs - observedAt;
  if (ageMs > MAX_AGE_MS || nowMs - receivedAtMs > MAX_AGE_MS)
    return result('STALE', 'expired-observation', {ageMs});
  if (typeof p.value !== 'string' || p.value.length > 32 ||
      !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(p.value)) return hold('value-format');
  const cfs = Number(p.value);
  // Transparent synthetic test envelope, not an operational river limit.
  if (!Number.isFinite(cfs) || cfs < 0 || cfs > 1e9) return hold('fixture-envelope');
  return result('FIXTURE_CURRENT', 'synthetic-only', {
    cfs, cms: cfs * CFS_TO_CMS, ageMs, approval: p.approval_status
  });
}
