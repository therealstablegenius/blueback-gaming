// Reserve-only candidate qualification. No fetch, timers, storage, or gameplay wiring.
export const SITE = "USGS-06818000";
export const PARAMETER = "00010";
export const STATISTIC = "00011";
export const MAX_AGE_MS = 3600000;
const base = "https://api.waterdata.usgs.gov/ogcapi/v1/collections/";
const query = "?monitoring_location_id=USGS-06818000&parameter_code=00010&limit=2&f=json";
export const META_URL = base + "time-series-metadata/items" + query;
export const OBS_URL = base + "latest-continuous/items" + query;
const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
function utc(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v)) return NaN;
  const n = Date.parse(v);
  if (!Number.isFinite(n)) return NaN;
  const normalized = v.replace(/(?:\.(\d{1,3}))?Z$/, (_,fraction) => "." + (fraction || "").padEnd(3,"0") + "Z");
  return new Date(n).toISOString() === normalized ? n : NaN;
}
function transport(t,url,now) {
  if (!object(t) || t.url !== url || t.status !== 200 || t.redirected !== false ||
      typeof t.contentType !== "string" ||
      !/^(application\/json|application\/geo\+json)(?:\s*;|$)/i.test(t.contentType) ||
      typeof t.cacheControl !== "string" ||
      !/(?:^|,)\s*no-store\s*(?:,|$)/i.test(t.cacheControl)) return NaN;
  const received = utc(t.receivedAt);
  return received <= now && now-received <= 600000 ? received : NaN;
}
function onlyFeature(c) {
  if (!object(c) || c.type !== "FeatureCollection" || !Array.isArray(c.features) ||
      c.features.length !== 1 || c.numberMatched !== 1 || c.numberReturned !== 1 ||
      !Array.isArray(c.links) || c.links.some(l => !object(l) || l.rel === "next")) return null;
  const f = c.features[0];
  if (!object(f) || f.type !== "Feature" || !object(f.properties)) return null;
  const p = f.properties;
  if (own(f,"id") && own(p,"id") && f.id !== p.id) return null;
  return {...p,id:own(f,"id") ? f.id : p.id};
}
const match = p => p.monitoring_location_id === SITE && p.parameter_code === PARAMETER &&
  p.statistic_id === STATISTIC && p.unit_of_measure === "degC";
const series = v => typeof v === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(v);
const reject = reason => ({status:"unavailable",reason,sourceClass:"USGS provisional observation candidate"});
// Caller must supply trusted receipt metadata. This screen is deliberately narrower than
// the documented API and the site-specific units/series/response headers are unverified.
export function qualifyWaterTemperature(input) {
  if (!object(input)) return reject("invalid-input");
  const {metadata,observation,metaReceipt,obsReceipt,checkedAt} = input;
  const now = utc(checkedAt);
  if (!Number.isFinite(now)) return reject("invalid-clock");
  const mt = transport(metaReceipt,META_URL,now), ot = transport(obsReceipt,OBS_URL,now);
  if (!(Number.isFinite(mt) && Number.isFinite(ot) && Math.abs(mt-ot) <= 600000))
    return reject("transport-unverified");
  const m = onlyFeature(metadata), o = onlyFeature(observation);
  if (!m || !o || !match(m) || !match(o) || !series(m.id) || !series(o.time_series_id) ||
      m.id !== o.time_series_id || m.computation_identifier !== "Instantaneous")
    return reject("series-unverified");
  if (!["Provisional","Approved"].includes(o.approval_status) ||
      !own(o,"qualifier") || o.qualifier !== null) return reject("quality-unverified");
  const measured = utc(o.time), modified = utc(o.last_modified);
  if (!(measured <= modified && modified <= ot && measured <= now))
    return reject("timestamp-unverified");
  const ageMs = now-measured;
  if (ageMs > MAX_AGE_MS) return {...reject("stale"),ageMs};
  if (typeof o.value !== "string" || !/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(o.value))
    return reject("value-unverified");
  const valueC = Number(o.value);
  if (!Number.isFinite(valueC) || valueC < -2 || valueC > 50) return reject("value-unverified");
  // Deliberately never a live label. Fixture evidence does not enable a source.
  return {status:"candidate-only",sourceClass:"USGS provisional observation candidate",
    ageMs,valueC,approval:o.approval_status,measuredAt:o.time};
}
