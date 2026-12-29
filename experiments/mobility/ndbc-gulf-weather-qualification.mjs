// Reserve experiment only: no fetch, runtime registration, or game-state mutation.
export const SOURCE_URL = 'https://www.ndbc.noaa.gov/data/5day2/42035_5day.txt';
export const STATION = '42035';
export const FRESH_MS = 60 * 60_000;
export const EXPIRE_MS = 180 * 60_000;
export const MAX_BYTES = 120_000;
const MAX_ROWS = 2000;
const HEADER = '#YY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES ATMP WTMP DEWP VIS PTDY TIDE';
const UNITS = '#yr mo dy hr mn degT m/s m/s m sec sec degT hPa degC degC degC nmi hPa ft';
const normalize = line => line.trim().split(/\s+/).join(' ');
const missing = () => ({ status: 'UNAVAILABLE', observedAt: null, ageSeconds: null, values: null });
const base = () => ({
  station: STATION, source: SOURCE_URL, sourceClass: 'OBSERVED_FIXED_STATION',
  publicDisplayEligible: false, latestRecordAt: null, recordCount: 0,
  wind: missing(), waves: missing()
});
function timestamp(fields) {
  if (!/^\d{4}$/.test(fields[0]) || !fields.slice(1, 5).every(s => /^\d{2}$/.test(s))) return null;
  const [y, m, d, h, min] = fields.slice(0, 5).map(Number);
  if (y < 2000 || y > 2099) return null;
  const ms = Date.UTC(y, m - 1, d, h, min);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 ||
      check.getUTCDate() !== d || check.getUTCHours() !== h ||
      check.getUTCMinutes() !== min) return null;
  return ms;
}
// Explicit engineering sanity bounds, not NOAA QC thresholds. Missing is never zero.
function number(token, min, max) {
  if (!/^\d+(?:\.\d+)?$/.test(token)) return null;
  const n = Number(token);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
function wind(f) {
  const fromTrueDeg = number(f[5], 0, 360);
  const speedMps = number(f[6], 0, 100);
  if (fromTrueDeg === null || speedMps === null) return null;
  const gustMps = number(f[7], speedMps, 120);
  return { fromTrueDeg, speedMps, gustMps, anemometerHeightM: 4.1 };
}
function waves(f) {
  const significantHeightM = number(f[8], 0, 40);
  const dominantPeriodS = number(f[9], 0.1, 40);
  const fromTrueDeg = number(f[11], 0, 360);
  if ([significantHeightM, dominantPeriodS, fromTrueDeg].includes(null)) return null;
  return { significantHeightM, dominantPeriodS, fromTrueDeg,
    averagePeriodS: number(f[10], 0.1, 40) };
}
function group(rows, fn, now) {
  for (const row of rows) {
    const age = now - row.ms;
    if (age > EXPIRE_MS) break;
    const values = fn(row.fields);
    if (values !== null) return {
      status: age <= FRESH_MS ? 'FRESH_REVIEW' : 'DELAYED_REVIEW',
      observedAt: new Date(row.ms).toISOString(),
      ageSeconds: Math.floor(age / 1000), values
    };
  }
  return missing();
}
// Caller must provide verified final HTTPS response URL and evaluation time.
// The text format does not authenticate the station itself; no redirects are accepted
// by the proposed adapter. Re-evaluate original timestamps on every cached delivery.
export function qualifyNdbcGulf(text, { finalUrl, nowMs } = {}) {
  const result = base();
  const reject = reason => ({ ...result, status: 'REJECTED', reason });
  if (finalUrl !== SOURCE_URL) return reject('SOURCE_MISMATCH');
  if (!Number.isSafeInteger(nowMs) || nowMs < 0 || nowMs > 8.64e15) return reject('INVALID_CLOCK');
  if (typeof text !== 'string' || text.length > MAX_BYTES ||
      new TextEncoder().encode(text).length > MAX_BYTES) return reject('INVALID_BODY_SIZE');
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 3 || lines.length > MAX_ROWS + 2 ||
      normalize(lines[0]) !== HEADER || normalize(lines[1]) !== UNITS) return reject('SCHEMA_OR_ROW_LIMIT');
  const byTime = new Map();
  for (const line of lines.slice(2)) {
    if (!line.trim()) continue;
    if (line.length > 300) return reject('ROW_TOO_LONG');
    const fields = line.trim().split(/\s+/);
    if (fields.length !== 19) return reject('ROW_SCHEMA');
    const ms = timestamp(fields);
    if (ms === null) return reject('INVALID_TIMESTAMP');
    if (ms > nowMs) return reject('FUTURE_TIMESTAMP');
    const prior = byTime.get(ms);
    if (prior && prior.fields.join(' ') !== fields.join(' ')) return reject('CONFLICTING_DUPLICATE');
    if (!prior) byTime.set(ms, { ms, fields });
  }
  const rows = [...byTime.values()].sort((a, b) => b.ms - a.ms);
  if (!rows.length) return reject('NO_RECORDS');
  result.latestRecordAt = new Date(rows[0].ms).toISOString();
  result.recordCount = rows.length;
  result.wind = group(rows, wind, nowMs);
  result.waves = group(rows, waves, nowMs);
  return { ...result, status: result.wind.values || result.waves.values ? 'REVIEW_ONLY' : 'UNAVAILABLE' };
}
