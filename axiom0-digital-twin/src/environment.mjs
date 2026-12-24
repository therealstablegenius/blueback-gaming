// NASA POWER hourly history. The request runs only when you call fetchPOWER; nothing here runs per frame.
import { solarPosition } from './sun.mjs';
const API = 'https://power.larc.nasa.gov/api/temporal/hourly/point', HOUR = 3600000;
/** Our name, NASA's parameter, the units NASA documents, and the range we accept as plausible. */
export const POWER_FIELDS = Object.freeze({
  temperature: { parameter: 'T2M', units: 'C', min: -60, max: 60 },
  windSpeed: { parameter: 'WS10M', units: 'm/s', min: 0, max: 100 },
  windDirection: { parameter: 'WD10M', units: 'Degrees', min: 0, max: 360 },
  precipitation: { parameter: 'PRECTOTCORR', units: 'mm/hour', min: 0, max: 400 },
  sunlight: { parameter: 'ALLSKY_SFC_SW_DWN', units: 'Wh/m^2', min: 0, max: 1500 },
});
export const NASA_NOTICE = 'Not affiliated with or endorsed by NASA.';

const day = (s) => { const m = /^(\d{4})(\d{2})(\d{2})$/.exec(s), t = m && Date.UTC(+m[1], m[2] - 1, +m[3]); if (!m || new Date(t).toISOString().slice(0, 10).replaceAll('-', '') !== s) throw new RangeError('Dates must be real days written YYYYMMDD'); return t; };

export function powerURL({ start, end = start, longitude = -94.5786, latitude = 39.0997 } = {}) {
  if (day(end) < day(start)) throw new RangeError('end is before start');
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || Math.abs(longitude) > 180 || Math.abs(latitude) > 90) throw new RangeError('Invalid position');
  const u = new URL(API);
  for (const [k, v] of Object.entries({ parameters: Object.values(POWER_FIELDS).map((f) => f.parameter).join(','), community: 'RE', longitude, latitude, start, end, format: 'JSON', 'time-standard': 'UTC' })) u.searchParams.set(k, v);
  return u.href;
}

export async function fetchPOWER({ fetchImpl = globalThis.fetch, signal, ...query } = {}) {
  const url = powerURL(query), r = await fetchImpl(url, { signal });
  if (!r.ok) throw new Error(`NASA POWER answered ${r.status}`);
  return parsePOWER(await r.json(), { url, retrievedAt: new Date().toISOString() });
}

/** Read a POWER hourly response. Fill values, bad numbers, implausible values and unexpected units become null. */
export function parsePOWER(raw, { url = null, retrievedAt = null } = {}) {
  const h = raw?.header, p = raw?.properties?.parameter, at = raw?.geometry?.coordinates;
  if (!h || !p || !Array.isArray(at)) throw new TypeError('This is not a NASA POWER hourly response');
  if (h.time_standard !== 'UTC') throw new TypeError(`Expected UTC times, got ${h.time_standard}`);
  if (!Number.isFinite(h.fill_value)) throw new TypeError('The response does not state its fill value');
  const start = day(h.start), end = day(h.end) + 24 * HOUR, units = {}, warnings = [], hours = [];
  for (const [name, f] of Object.entries(POWER_FIELDS)) {
    units[name] = raw.parameters?.[f.parameter]?.units ?? null;
    if (!p[f.parameter]) warnings.push(`${f.parameter} is missing`); else if (units[name] !== f.units) warnings.push(`${f.parameter} units are ${units[name]}, expected ${f.units}; values left unknown`);
  }
  if ((end - start) / HOUR > 24 * 400) throw new RangeError('Too many hours in one response');
  for (let t = start; t < end; t += HOUR) {
    const key = new Date(t).toISOString().slice(0, 13).replace(/[-T]/g, ''), row = { timeMs: t };
    for (const [name, f] of Object.entries(POWER_FIELDS)) { const v = p[f.parameter]?.[key]; row[name] = units[name] === f.units && Number.isFinite(v) && v !== h.fill_value && v >= f.min && v <= f.max ? v : null; }
    hours.push(Object.freeze(row));
  }
  return Object.freeze({ kind: 'historical', provider: 'NASA POWER', apiVersion: h.api?.version ?? null, sources: h.sources ?? [], longitude: at[0], latitude: at[1], url, retrievedAt, startMs: start, endMs: end, units, warnings, hours });
}

/**
 * Scene settings for a moment in the record. POWER stamps the start of each hour, so a value is held for its
 * own hour only. Outside the record everything is null. `artistic` holds display choices, not measurements.
 */
export function sceneEnvironment(weather, timeMs) {
  if (weather?.kind !== 'historical' || !Array.isArray(weather.hours)) throw new TypeError('sceneEnvironment needs a parsed POWER record');
  if (!Number.isFinite(timeMs)) throw new RangeError('sceneEnvironment needs a time in milliseconds');
  const row = weather.hours.find((h) => timeMs >= h.timeMs && timeMs < h.timeMs + HOUR) ?? null, values = {};
  for (const [name, f] of Object.entries(POWER_FIELDS)) values[name] = { value: row?.[name] ?? null, units: f.units, parameter: f.parameter };
  const sun = solarPosition(timeMs, weather.longitude, weather.latitude), w = values.sunlight.value;
  // Rough brightest-case sunlight for this sun height, averaged over the held hour. Used only to pick a sky look.
  let clear = null; if (row) { clear = 0; for (let m = 5; m < 60; m += 10) clear += 1000 * Math.max(0, Math.sin(solarPosition(row.timeMs + m * 60000, weather.longitude, weather.latitude).elevation * Math.PI / 180)) / 6; }
  return {
    label: 'Historical NASA POWER data', notice: NASA_NOTICE, known: row !== null, requestedTimeMs: timeMs, dataHourMs: row?.timeMs ?? null, ...values,
    computed: { sunElevation: sun.elevation, sunAzimuth: sun.azimuth, note: 'Sun position is computed, not NASA POWER data' },
    artistic: { daylight: w === null ? null : Math.min(1, w / 700), clearness: w === null || clear < 60 ? null : Math.min(1, w / clear), note: 'Artistic light level, not measured brightness' },
  };
}
