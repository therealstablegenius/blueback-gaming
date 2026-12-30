// Offline experiment only. Never import into a playing world or feed adapter.
// This is a synthetic normalized contract, NOT NOAA's raw file schema.
const DAY_MS = 86_400_000;
const MAX_ROWS = 366;
const MAX_ANALYSIS_AGE_DAYS = 2; // reviewer-selected date policy, not provider SLA
const PRODUCT = 'noaa-glsea-lakewide-daily-analysis';
const REGION = 'lake-michigan-lakewide';
const SOURCE_CLASS = 'derived-lakewide-daily-analysis';

function utcDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const ms = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value
    ? ms / DAY_MS : NaN;
}

function record(status, reason, analysis = null) {
  return Object.freeze({
    status, reason, analysis, sourceClass: SOURCE_CLASS,
    provenance: 'synthetic-fixture', liveEligible: false, runtimeEligible: false,
    samplingAgeKnown: false, observedWaterTempC: null,
    publicationTimeKnown: false, localHarborCondition: false,
  });
}

// reviewDay is an explicit UTC calendar label; it is not the player's time/location.
// A fresh analysis label does not imply fresh underlying satellite observations.
export function qualifySyntheticGlsea(packet, { targetDay, reviewDay } = {}) {
  const target = utcDay(targetDay);
  const review = utcDay(reviewDay);
  if (!Number.isFinite(target) || !Number.isFinite(review) || target > review)
    return record('rejected', 'invalid-review-date');
  if (!packet || packet.provenance !== 'synthetic-fixture' || packet.product !== PRODUCT ||
      packet.region !== REGION || packet.sourceClass !== SOURCE_CLASS)
    return record('rejected', 'wrong-product-region-or-provenance');
  if (packet.unit !== 'C' && packet.unit !== 'F')
    return record('rejected', 'unknown-unit');
  if (!Array.isArray(packet.rows) || packet.rows.length === 0 || packet.rows.length > MAX_ROWS)
    return record('rejected', 'missing-or-unbounded-series');

  const days = new Set();
  let selected = null;
  for (const row of packet.rows) {
    const day = utcDay(row?.analysisDay);
    if (!Number.isFinite(day) || day > review)
      return record('rejected', 'invalid-or-future-analysis-day');
    if (days.has(day)) return record('rejected', 'duplicate-analysis-day');
    days.add(day);
    if (!Number.isFinite(row.value)) return record('rejected', 'invalid-temperature');
    const c = packet.unit === 'F' ? (row.value - 32) * 5 / 9 : row.value;
    // Broad engineering sanity envelope for freshwater lake surface analysis;
    // not a NOAA product validation range and not an operating limit.
    if (!Number.isFinite(c) || c < -2 || c > 40)
      return record('rejected', 'outside-review-envelope');
    if (day === target) selected = c;
  }
  if (selected === null) return record('unavailable', 'target-analysis-day-missing');
  const analysisAgeDays = review - target;
  if (analysisAgeDays > MAX_ANALYSIS_AGE_DAYS)
    return record('stale', 'analysis-date-too-old');
  return record('synthetic-analysis-qualified', 'analysis-date-only-not-observation', Object.freeze({
    analysisDay: targetDay, analysisAgeDays, lakewideMeanC: selected,
    label: 'SIM fixture: derived daily lakewide mean; sample freshness unknown',
  }));
}
