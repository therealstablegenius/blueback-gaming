// Offline evidence helper only. Not a fetcher or a map/runtime adapter.
export const SOURCE = 'Environment Agency rainfall API (Beta)';
export const REGION = 'London / Holland Park public gauge';
const QUARTER = 900_000;
const MAX_RECORDS = 96;
const WINDOWS = [4, 24, 96]; // 1, 6, 24 hours
const MIN = 60_000;
const parseUtc = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) && new Date(t).toISOString() === v.replace('Z','.000Z') ? t : null;
};
const rejected = (reason) => ({ status: 'rejected', reason, displayEligible: false, totalsMm: null });
const freshness = (ageMs) => ageMs <= 60 * MIN ? 'recent' : ageMs <= 180 * MIN ? 'delayed' : 'stale';
const finiteMm = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1000;

// Evidence of a public summary is not proof of raw 15-minute coverage.
export function reviewPublishedSummary(summary, nowMs) {
  if (!summary || summary.region !== REGION || summary.source !== SOURCE ||
      summary.kind !== 'public-summary' || summary.unit !== 'mm' ||
      !Number.isFinite(nowMs)) return rejected('source-or-clock');
  const t = parseUtc(summary.endUtc);
  if (t === null || t % QUARTER !== 0 || t > nowMs) return rejected('invalid-time');
  const totals = summary.totalsMm;
  if (!Array.isArray(totals) || totals.length !== 3 ||
      ![0,1,2].every(i => finiteMm(totals[i])) ||
      totals[0] > totals[1] || totals[1] > totals[2]) return rejected('invalid-aggregate');
  return { status: 'unverified-coverage', ageMinutes: (nowMs-t)/MIN,
    freshness: freshness(nowMs-t), endUtc: summary.endUtc, displayEligible: false,
    reportedTotalsMm: [...totals], totalsMm: null };
}

// Normalized synthetic inputs only; the raw API-to-station mapping remains unverified.
// The caller supplies period END times, not receipt times. Every window must end
// at the latest period; absent or conflicting samples must never become dry weather.
export function reviewSyntheticIntervals(batch, nowMs) {
  if (!batch || batch.kind !== 'synthetic' || batch.source !== SOURCE || batch.region !== REGION ||
    batch.parameter !== 'rainfall' || batch.statistic !== 'total' ||
    batch.periodSeconds !== 900 || batch.unit !== 'mm' ||
    !Number.isFinite(nowMs)) return rejected('source-or-contract');
  if (!Array.isArray(batch.records) || batch.records.length === 0 ||
    batch.records.length > MAX_RECORDS) return rejected('record-bound');
  const rows = new Map();
  let latest = -Infinity;
  for (const row of batch.records) {
    const t = parseUtc(row?.endUtc);
    if (t === null || t % QUARTER !== 0 || t > nowMs || !finiteMm(row?.mm))
      return rejected('invalid-interval');
    if (rows.has(t)) return rejected('duplicate-interval');
    rows.set(t, row.mm);
    latest = Math.max(latest,t);
  }
  for (const t of rows.keys()) if (latest-t >= MAX_RECORDS*QUARTER) return rejected('out-of-window');
  const age = nowMs-latest;
  if (freshness(age) === 'stale') return { ...rejected('stale'), ageMinutes: age/MIN };
  const totals = {};
  const missing = {};
  for (const count of WINDOWS) {
    let sum = 0, absent = 0;
    for (let i = 0; i < count; i++) {
      const value = rows.get(latest-i*QUARTER);
      if (value === undefined) absent++;
      else sum += value;
    }
    const key = count/4 + 'h';
    missing[key] = absent;
    // No zero fill; no partial sum presented as a complete total.
    totals[key] = absent ? null : sum;
  }
  return { status: 'synthetic-only', freshness: freshness(age), endUtc: new Date(latest).toISOString(),
    ageMinutes: age/MIN, totalsMm: totals, missingIntervals: missing, displayEligible: false };
}
