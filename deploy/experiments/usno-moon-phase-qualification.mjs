// Reserve-only computed lunar calendar qualification. No fetch, timer or game import.
export const SOURCE = 'https://aa.usno.navy.mil/api/moon/phases/date?date=2026-12-28&nump=8';
const version = '4.0.1';
const DAY = 86400000;
const MIN = 60000;
const CYCLE = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter'];
const HEADER = {year:2026, month:12, day:28, numphases:8};
const utcDay = Date.UTC(2026, 11, 28);
const MAX_RECEIPT_AGE = 10 * MIN;

function eventMinute(row) {
  if (!row || !CYCLE.includes(row.phase) || !Number.isInteger(row.year) ||
      row.year < 2026 || row.year > 2027 || !Number.isInteger(row.month) ||
      !Number.isInteger(row.day) || typeof row.time !== 'string' ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.time)) throw Error('invalid phase row');
  const [h,m] = row.time.split(':').map(Number);
  const t = Date.UTC(row.year,row.month-1,row.day,h,m);
  const d = new Date(t);
  if (d.getUTCFullYear() !== row.year || d.getUTCMonth()+1 !== row.month ||
      d.getUTCDate() !== row.day) throw Error('invalid calendar date');
  // USNO documentation says Universal Time (UT), not an observed UTC timestamp.
  // UTC calendar arithmetic is a minute-resolution convenience for this display only.
  return t;
}

export function qualifyMoonCalendar({source, payload, receiptMs, nowMs, httpStatus,
    cacheControl, contentType} = {}) {
  const unavailable = reason => Object.freeze({status:'UNAVAILABLE', reason,
    sourceClass:'COMPUTED_EPHEMERIS', observed:false, publicDisplayEligible:false,
    simulationEligible:false, persistentCacheEligible:false});
  if (source !== SOURCE) return unavailable('source-mismatch');
  if (httpStatus !== 200 || typeof contentType !== 'string' ||
      !/^application\/json(?:\s*;|$)/i.test(contentType) ||
      typeof cacheControl !== 'string' || !/(?:^|,)\s*no-cache\s*(?:,|$)/i.test(cacheControl))
    return unavailable('unverified-http-contract');
  if (!Number.isSafeInteger(receiptMs) || !Number.isSafeInteger(nowMs) ||
      receiptMs < utcDay || nowMs < receiptMs ||
      nowMs - receiptMs > MAX_RECEIPT_AGE) return unavailable('review-receipt-expired-or-invalid');
  if (!payload || payload.error !== undefined || payload.apiversion !== version ||
      Object.entries(HEADER).some(([key,value]) => payload[key] !== value) ||
      !Array.isArray(payload.phasedata) || payload.phasedata.length !== 8)
    return unavailable('schema-or-version-mismatch');
  try {
    let last = null, priorPhase = null;
    for (const row of payload.phasedata) {
      const t = eventMinute(row);
      if (t < utcDay || t >= utcDay+70*DAY ||
          (last === null && t >= utcDay+11*DAY) ||
          (last !== null && (t-last < 4*DAY || t-last > 11*DAY ||
            CYCLE.indexOf(row.phase) !== (CYCLE.indexOf(priorPhase)+1)%4)))
        return unavailable('inconsistent-phase-sequence');
      last = t; priorPhase = row.phase;
    }
    const upcoming = payload.phasedata.find(row => eventMinute(row) > nowMs);
    if (!upcoming) return unavailable('calendar-exhausted');
    const next = Object.freeze({phase:upcoming.phase, year:upcoming.year,
      month:upcoming.month, day:upcoming.day, timeUT:upcoming.time});
    return Object.freeze({status:'COMPUTED_REVIEW_ONLY', sourceClass:'COMPUTED_EPHEMERIS',
      observed:false, publicDisplayEligible:false, simulationEligible:false,
      persistentCacheEligible:false, receiptAgeMs:nowMs-receiptMs,
      sourceVersion:version, eventCount:8, next});
  } catch { return unavailable('invalid-phase-row'); }
}
