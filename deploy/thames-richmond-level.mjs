// Reserve-only independent, network-free qualification of one public fixed gauge.
// Not a water-mesh transform, flood warning, navigation aid or polling adapter.
export const STATION = '0009';
export const MEASURE = '0009-level-tidal_level-i-15_min-mAOD';
const EA = 'environment.data.gov.uk/flood-monitoring/';
const ref = path => ['http://' + EA + path, 'https://' + EA + path];
const inRef = (value, path) => ref(path).includes(value);
const license = ['http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/', 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'];
export const ENDPOINT = 'https://' + EA + 'id/measures/' + MEASURE + '.json';
export const ATTRIBUTION = 'this uses Environment Agency flood and river level data from the real-time data API (Beta)';
export const POLICY = Object.freeze({ maxBodyBytes: 65536, sourceMaxAgeMs: 45 * 60000, receiptMaxAgeMs: 30 * 60000, proposedRefreshMs: 30 * 60000 });
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const clock = x => Number.isSafeInteger(x) && x >= 0 && x <= 8640000000000000;
const fail = reason => Object.freeze({ accepted: false, reason });
const accepted = new WeakSet();
function canonicalTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return NaN;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value.replace('Z', '.000Z') ? ms : NaN;
}
// receivedAtMs is the caller's trusted local response receipt clock, not an HTTP Date.
export function qualifyRichmondLevel(body, receivedAtMs) {
  if (!clock(receivedAtMs)) return fail('receipt-clock');
  if (typeof body !== 'string' || body.length > POLICY.maxBodyBytes || new TextEncoder().encode(body).length > POLICY.maxBodyBytes) return fail('body-bound');
  let doc;
  try { doc = JSON.parse(body); } catch { return fail('json'); }
  if (!record(doc) || !record(doc.meta) || !record(doc.items)) return fail('envelope');
  const m = doc.meta, i = doc.items;
  if (m.publisher !== 'Environment Agency' || !license.includes(m.licence) || !inRef(m.documentation, 'doc/reference') || m.version !== '0.9') return fail('source-license-version');
  if (!inRef(i['@id'], 'id/measures/' + MEASURE) || !inRef(i.station, 'id/stations/' + STATION) || i.stationReference !== STATION || i.notation !== MEASURE) return fail('station-measure');
  if (i.parameter !== 'level' || i.qualifier !== 'Tidal Level' || i.period !== 900 || i.valueType !== 'instantaneous' || i.unitName !== 'mAOD' || !inRef(i.datumType, 'def/core/datumAOD') || !['http://qudt.org/1.1/vocab/unit#Meter', 'https://qudt.org/1.1/vocab/unit#Meter'].includes(i.unit)) return fail('units-datum-kind');
  const r = i.latestReading;
  if (!record(r) || !inRef(r.measure, 'id/measures/' + MEASURE)) return fail('reading-measure');
  const observedAtMs = canonicalTime(r.dateTime);
  if (!Number.isFinite(observedAtMs) || r.date !== r.dateTime.slice(0, 10) || !inRef(r['@id'], 'data/readings/' + MEASURE + '/' + r.dateTime.replace(/:/g, '-'))) return fail('observation-time');
  if (observedAtMs > receivedAtMs) return fail('future-observation');
  if (receivedAtMs - observedAtMs >= POLICY.sourceMaxAgeMs) return fail('stale-observation');
  if (typeof r.value !== 'number' || !Number.isFinite(r.value)) return fail('missing-nonfinite-level');
  const out = Object.freeze({ accepted:true, observedAtMs, receivedAtMs, levelMAOD:r.value });
  accepted.add(out);
  return out;
}
const unavailable = (state, reason) => Object.freeze({ state, reason, source:'ENVIRONMENT_AGENCY', scope:'RICHMOND_FIXED_GAUGE', attribution:ATTRIBUTION, sceneWaterLevel:false, navigationUse:false });
export function richmondContextAt(receipt, nowMs) {
  if (!clock(nowMs) || !receipt || !accepted.has(receipt)) return unavailable('UNAVAILABLE', 'unqualified-receipt');
  if (nowMs < receipt.receivedAtMs) return unavailable('UNAVAILABLE','clock-rollback');
  if (nowMs - receipt.observedAtMs >= POLICY.sourceMaxAgeMs) return unavailable('STALE','source-age');
  if (nowMs - receipt.receivedAtMs >= POLICY.receiptMaxAgeMs) return unavailable('STALE','receipt-age');
  return Object.freeze({state:'OBSERVED_CONTEXT', source:'ENVIRONMENT_AGENCY', scope:'RICHMOND_FIXED_GAUGE', attribution:ATTRIBUTION, observedAt:new Date(receipt.observedAtMs).toISOString(), ageMs:nowMs-receipt.observedAtMs, levelMAOD:receipt.levelMAOD, unit:'mAOD', datum:'ORDNANCE_SURVEY_DATUM', sceneWaterLevel:false, navigationUse:false});
}
// One local experimental cache only. No distributed/Worker claim. Failed or reordered
// refreshes never extend either source or receipt expiry. Duplicate readings don't
// refresh the receipt clock; same-time revision is held for manual review.
export function createRichmondContextCache() {
  let current;
  return Object.freeze({
    ingest(body, receivedAtMs) {
      if (current && (!clock(receivedAtMs) || receivedAtMs < current.receivedAtMs)) return fail('receipt-rollback');
      const candidate = qualifyRichmondLevel(body, receivedAtMs);
      if (!candidate.accepted) return candidate;
      if (current && candidate.observedAtMs < current.observedAtMs) return fail('out-of-order-observation');
      if (current && candidate.observedAtMs === current.observedAtMs) return fail(candidate.levelMAOD === current.levelMAOD ? 'duplicate-observation' : 'same-time-revision');
      current = candidate;
      return Object.freeze({accepted:true});
    },
    read(nowMs) { return richmondContextAt(current, nowMs); }
  });
}
