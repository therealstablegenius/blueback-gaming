// Offline review only. No fetch, runtime import, observation synthesis or navigation advice.
export const SOURCE = Object.freeze({
  product: 'FZUS63 KMKX', zone: 'LMZ779', domain: 'offshore',
  sourceClass: 'forecast', provenance: 'synthetic-fixture'
});
export const MAX_ISSUE_AGE_MS = 12 * 3600_000;
const MAX_HORIZON_MS = 7 * 86400_000;
const MAX_PERIODS = 48;
const FT_TO_M = 0.3048;

function utc(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return NaN;
  const n = Date.parse(value);
  return Number.isFinite(n) && new Date(n).toISOString() === value.replace('Z', '.000Z') ? n : NaN;
}
const finiteFt = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100;
const validRange = r => Array.isArray(r) && r.length === 2 && r.every(finiteFt) && r[0] <= r[1];
const result = (status, forecast = null) => ({
  status,
  observedWaveHeightM: null,
  observationStatus: 'unverified',
  forecast,
  liveEligible: false,
  runtimeEligible: false
});

// The envelope is manually normalized synthetic input, not a parser of NWS prose.
// Time, zone, units and source class must be known, never guessed from receipt time.
export function qualifySyntheticOffshoreForecast(input, nowUtc) {
  const now = utc(nowUtc);
  if (!Number.isFinite(now)) return result('invalid-review-time');
  if (!input || input.product !== SOURCE.product || input.zone !== SOURCE.zone ||
      input.domain !== SOURCE.domain || input.sourceClass !== SOURCE.sourceClass ||
      input.provenance !== SOURCE.provenance || input.unit !== 'ft') {
    return result('unqualified-source');
  }
  const issued = utc(input.issuedAtUtc);
  if (!Number.isFinite(issued)) return result('invalid-issue-time');
  if (issued > now) return result('future-issue');
  if (now - issued > MAX_ISSUE_AGE_MS) return result('stale-issue');
  if (!Array.isArray(input.periods) || !input.periods.length || input.periods.length > MAX_PERIODS) {
    return result('invalid-period-count');
  }
  const periods = [];
  for (const p of input.periods) {
    const from = utc(p?.validFromUtc), to = utc(p?.validToUtc);
    if (!Number.isFinite(from) || !Number.isFinite(to) || from < issued ||
        to <= from || to - issued > MAX_HORIZON_MS) return result('ambiguous-validity');
    if (!validRange(p.significantFt) ||
        (p.occasionalFt !== undefined &&
         (!finiteFt(p.occasionalFt) || p.occasionalFt < p.significantFt[1]))) {
      return result('invalid-wave-statistic');
    }
    periods.push({ from, to, p });
  }
  periods.sort((a,b) => a.from - b.from);
  for (let i = 1; i < periods.length; i++) {
    if (periods[i].from < periods[i-1].to) return result('overlapping-periods');
  }
  const selected = periods.find(x => now >= x.from && now < x.to);
  if (!selected) return result('no-current-forecast-period');
  return result('synthetic-forecast-qualified', {
    label: 'SIMULATION FIXTURE — offshore forecast, not an observation',
    product: SOURCE.product, zone: SOURCE.zone, sourceClass: 'forecast',
    issuedAtUtc: input.issuedAtUtc, issueAgeMs: now - issued,
    validFromUtc: selected.p.validFromUtc, validToUtc: selected.p.validToUtc,
    significantHeightM: selected.p.significantFt.map(n => n * FT_TO_M),
    occasionalHeightM: selected.p.occasionalFt === undefined ? null : selected.p.occasionalFt * FT_TO_M,
    statistic: 'mean of highest third; occasional = mean of highest tenth',
    limitations: 'Not instantaneous, maximum, harbor, or navigation wave height'
  });
}
