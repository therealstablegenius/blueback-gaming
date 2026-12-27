// Offline evidence review only. No fetch, UI, storage, warning or gameplay integration.
export const SOURCE_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
export const MAX_BYTES = 2_000_000;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const REGIONS = Object.freeze([
  Object.freeze({ name: 'Anchorage regional envelope', minLon: -152, maxLon: -145, minLat: 59, maxLat: 63 }),
  Object.freeze({ name: 'Tokyo / Kanto regional envelope', minLon: 138, maxLon: 142, minLat: 34, maxLat: 37 }),
]);
const time = n => Number.isSafeInteger(n) && n > 0 && n <= 8.64e15;
const inBox = (r, lon, lat) => lon >= r.minLon && lon <= r.maxLon && lat >= r.minLat && lat <= r.maxLat;
const base = state => ({
  state, source: 'USGS ComCat summary', sourceClass: 'CATALOG_REVIEW_ONLY',
  publicDisplayEligible: false, generatedAt: null, ageSeconds: null, regions: null,
});
export function reviewSeismicContext({ body, finalUrl, now } = {}) {
  if (finalUrl !== SOURCE_URL) return base('SOURCE_MISMATCH');
  if (!time(now)) return base('INVALID_CLOCK');
  if (typeof body !== 'string' || body.length > MAX_BYTES ||
      new TextEncoder().encode(body).length > MAX_BYTES) return base('INVALID_SIZE');
  let data;
  try { data = JSON.parse(body); } catch { return base('INVALID_JSON'); }
  const meta = data?.metadata;
  if (data?.type !== 'FeatureCollection' || meta?.url !== SOURCE_URL ||
      meta.status !== 200 || !Number.isSafeInteger(meta.count) || meta.count < 0 ||
      meta.count > 1000 || !Array.isArray(data.features) || meta.count !== data.features.length ||
      !time(meta.generated) || meta.generated > now) return base('INVALID_FEED');
  const generatedAt = new Date(meta.generated).toISOString();
  const ageSeconds = (now - meta.generated) / 1000;
  if (ageSeconds > 3600) return { ...base('EXPIRED'), generatedAt, ageSeconds };
  const regions = REGIONS.map(({name}) => ({
    name, preferredUSNetworkCount: 0, excludedOtherNetworks: 0,
    reviewedCount: 0, automaticCount: 0, newestEventAt: null, maxMagnitude: null,
  }));
  const seen = new Set();
  const invalid = reason => ({ ...base('INVALID_RECORD'), generatedAt, ageSeconds, reason });
  for (const f of data.features) {
    const p = f?.properties;
    const coords = f?.geometry?.coordinates;
    if (f?.type !== 'Feature' || typeof f.id !== 'string' || !f.id || f.id.length > 128)
      return invalid('FEATURE_ID_OR_TYPE');
    if (seen.has(f.id)) return invalid('DUPLICATE_ID');
    if (f.geometry?.type !== 'Point' || !Array.isArray(coords) ||
        coords.length !== 3 || !coords.every(Number.isFinite) ||
        Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 90)
      return invalid('INVALID_POINT');
    if (typeof p?.type !== 'string' || typeof p?.net !== 'string' || !p.net)
      return invalid('MISSING_EVENT_TYPE_OR_NETWORK');
    if (!time(p.time) || !time(p.updated) || p.time > meta.generated ||
        p.updated < p.time || p.updated > meta.generated) return invalid('EVENT_TIME_ORDER');
    seen.add(f.id);
    if (p.type !== 'earthquake') continue;
    if (!Number.isFinite(p.mag) || p.mag < 2.5 || p.mag > 10)
      return invalid('MAGNITUDE');
    if (!['reviewed', 'automatic'].includes(p.status)) return invalid('REVIEW_STATUS');
    if (p.time < meta.generated - DAY) return invalid('OUTSIDE_CATALOG_WINDOW');
    const [lon, lat] = coords;
    REGIONS.forEach((r, i) => {
      if (!inBox(r, lon, lat)) return;
      const out = regions[i];
      // "net" is the preferred network, NOT proof of exclusive USGS authorship.
      if (p.net !== 'us') { out.excludedOtherNetworks++; return; }
      out.preferredUSNetworkCount++;
      out[p.status === 'reviewed' ? 'reviewedCount' : 'automaticCount']++;
      const origin = new Date(p.time).toISOString();
      if (!out.newestEventAt || origin > out.newestEventAt) out.newestEventAt = origin;
      out.maxMagnitude = Math.max(out.maxMagnitude ?? p.mag, p.mag);
    });
  }
  return {
    ...base(ageSeconds <= 900 ? 'FRESH_REVIEW' : 'DELAYED_REVIEW'),
    generatedAt, ageSeconds, regions,
    caveat: 'Filtered catalog subset, not completeness, shaking, damage, warning, transport status or safety.',
  };
}
