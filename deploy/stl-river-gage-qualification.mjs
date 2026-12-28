// Source qualification only. Not a network client, cache, UI, elevation or navigation model.
// Modern USGS OGC API v1, one fixed public streamgage and one parameter.
export const SOURCE = Object.freeze({
  url: 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?monitoring_location_id=USGS-07010000&parameter_code=00065&limit=5&f=json',
  site: 'USGS-07010000',
  series: '7528efb8588d40199723d81b3a2867b5',
  parameter: '00065',
  statistic: '00011',
  unit: 'ft',
  datum: 'LOCAL_GAGE_DATUM_UNRESOLVED',
  attribution: 'U.S. Geological Survey — Mississippi River at St. Louis, MO',
  maximumSourceAgeMs: 60 * 60 * 1000,
});
const denied = reason => Object.freeze({
  state: 'UNAVAILABLE', reason, productionAdmitted: false, persist: false,
});
function record(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
// Only explicit zero-offset UTC, canonical calendar, seconds and optional fractions.
// The source's sub-ms precision is truncated when used for ordering, not used for source age.
function utc(s) {
  if (typeof s !== 'string' || s.length > 32) return null;
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(?:Z|\+00:00)$/.exec(s);
  if (!m) return null;
  const canonical = m[1] + '.' + (m[2] || '').padEnd(3, '0').slice(0, 3) + 'Z';
  const t = Date.parse(canonical);
  if (!Number.isSafeInteger(t) || new Date(t).toISOString() !== canonical) return null;
  return t;
}
function receiptClock(n) {
  return Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000;
}
function decimal(s) {
  if (typeof s !== 'string' || s.length > 24 || !/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
/**
 * Caller supplies actual trusted receipt clock, status and headers from the fixed HTTPS
 * request. This function cannot attest TLS, source ownership or a real network response.
 * The source returned no-store; only one-shot diagnostic result, no reuse or persistence.
 * Never interpret stage as water depth, NAVD88, WGS84 ellipsoid or game Y.
 */
export function qualifyStLouisGage(payload, transport, receivedAtMs) {
  if (!receiptClock(receivedAtMs)) return denied('INVALID_RECEIPT_CLOCK');
  if (!record(transport) || transport.url !== SOURCE.url || transport.status !== 200)
    return denied('UNVERIFIED_TRANSPORT');
  const media = typeof transport.contentType === 'string' ? transport.contentType.split(';')[0].trim().toLowerCase() : '';
  if (!['application/json', 'application/geo+json'].includes(media)) return denied('INVALID_CONTENT_TYPE');
  const cc = typeof transport.cacheControl === 'string'
    ? transport.cacheControl.split(',').map(v => v.trim().toLowerCase()) : [];
  if (!cc.includes('no-store')) return denied('CACHE_POLICY_CHANGED_REVIEW_REQUIRED');
  if (!record(payload) || payload.type !== 'FeatureCollection' || !Array.isArray(payload.features))
    return denied('INVALID_COLLECTION');
  if (payload.features.length !== 1 || payload.numberReturned !== 1)
    return denied('AMBIGUOUS_OR_MISSING_SERIES');
  // Don't follow a provider pagination link or silently select a subset.
  if (!Array.isArray(payload.links) || payload.links.some(x => !record(x) || x.rel === 'next'))
    return denied('INCOMPLETE_COLLECTION');
  const f = payload.features[0], p = f?.properties;
  if (!record(f) || f.type !== 'Feature' || !record(p)) return denied('INVALID_FEATURE');
  if (p.monitoring_location_id !== SOURCE.site || p.time_series_id !== SOURCE.series ||
      p.parameter_code !== SOURCE.parameter || p.statistic_id !== SOURCE.statistic ||
      p.unit_of_measure !== SOURCE.unit) return denied('SERIES_IDENTITY_MISMATCH');
  if (!['Approved','Provisional'].includes(p.approval_status)) return denied('UNKNOWN_APPROVAL');
  // Only the exact observed explicit null qualifier is supported; no missing, ice, estimate or other flags.
  if (!Object.hasOwn(p,'qualifier') || p.qualifier !== null) return denied('QUALIFIER_REVIEW_REQUIRED');
  const geom = f.geometry, c = geom?.coordinates;
  if (geom?.type !== 'Point' || !Array.isArray(c) || c.length !== 2 ||
      !c.every(Number.isFinite) || Math.abs(c[0] - (-90.1797777777778)) > 0.001 ||
      Math.abs(c[1] - 38.629) > 0.001) return denied('FIXED_STATION_SCOPE_MISMATCH');
  const observedAt = utc(p.time), modifiedAt = utc(p.last_modified);
  if (observedAt === null || modifiedAt === null || modifiedAt < observedAt || modifiedAt > receivedAtMs)
    return denied('INVALID_TIME_LINEAGE');
  const ageMs = receivedAtMs - observedAt;
  if (ageMs < 0) return denied('FUTURE_OBSERVATION');
  if (ageMs >= SOURCE.maximumSourceAgeMs) return denied('STALE_OBSERVATION');
  const heightFt = decimal(p.value);
  if (heightFt === null) return denied('INVALID_OBSERVATION_VALUE');
  return Object.freeze({
    state: 'QUALIFIED_DIAGNOSTIC_ONLY', sourceClass: 'OBSERVED_STAGE',
    site: SOURCE.site, heightFt, unit: SOURCE.unit, datum: SOURCE.datum,
    observedAt: p.time, receivedAt: new Date(receivedAtMs).toISOString(), ageMs,
    approval: p.approval_status, method: typeof p.method_category === 'string' && p.method_category === 'UNKWN' ? 'UNKNOWN' : 'UNREVIEWED',
    notice: 'Gage-relative stage only; not water depth or navigation guidance. Provisional readings may change.',
    attribution: SOURCE.attribution, productionAdmitted: false, persist: false,
    releaseBlock: 'UPSTREAM_NO_STORE_AND_SHARED_ADMISSION_UNRESOLVED',
  });
}
