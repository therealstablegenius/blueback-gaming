// Independent, invented 4×4 fixture only. No network, runtime or geospatial adapter.
export const FIXTURE = Object.freeze({
  origin: 'synthetic', satellite: 'GOES-19', product: 'GLM-FED-5MIN',
  grid: 'KC-RESEARCH-FIXTURE-4X4', units: 'flashes-per-cell-per-5min',
});
const FRAME_MS = 300_000;
const MAX_AGE_MS = 900_000;
const MAX_RECEIPT_AGE_MS = 600_000;
const CELLS = 16;
function instant(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)) return NaN;
  const n = Date.parse(s);
  return Number.isFinite(n) && new Date(n).toISOString() === s ? n : NaN;
}
const reject = reason => ({ status: 'rejected', reason, liveEligible: false, runtimeEligible: false,
  maximumPerCell: null, positiveCellFraction: null, observedUniqueFlashes: null, groundStrikes: null });

export function qualifyFed(frame, reviewTime, previousEnd = null) {
  if (!frame || typeof frame !== 'object' || Array.isArray(frame)) return reject('invalid-envelope');
  for (const [key, value] of Object.entries(FIXTURE)) {
    if (frame[key] !== value) return reject('unsupported-provenance');
  }
  const start = instant(frame.start), end = instant(frame.end), received = instant(frame.received);
  const review = instant(reviewTime), prior = previousEnd === null ? null : instant(previousEnd);
  if (![start, end, received, review].every(Number.isFinite) || (prior !== null && !Number.isFinite(prior)))
    return reject('invalid-time');
  if (end - start !== FRAME_MS) return reject('invalid-window');
  if (end > received || received > review) return reject('future-or-reversed-time');
  if (prior !== null && (prior > review || end <= prior)) return reject('non-increasing-frame');
  if (review - end > MAX_AGE_MS || review - received > MAX_RECEIPT_AGE_MS) return reject('stale');
  if (!Array.isArray(frame.cells) || frame.cells.length !== CELLS) return reject('incomplete-grid');
  let seen = 0, maximum = 0, positive = 0;
  for (const cell of frame.cells) {
    if (!cell || typeof cell !== 'object' || !Number.isInteger(cell.index) || cell.index < 0 || cell.index >= CELLS)
      return reject('invalid-cell');
    const bit = 1 << cell.index;
    if ((seen & bit) !== 0) return reject('duplicate-cell');
    if (cell.coverage !== 'complete' || cell.quality !== 'valid') return reject('unverified-coverage');
    if (!Number.isFinite(cell.value) || cell.value < 0) return reject('invalid-value');
    seen |= bit;
    maximum = Math.max(maximum, cell.value);
    if (cell.value > 0) positive++;
  }
  if (seen !== 0xffff) return reject('incomplete-grid');
  // A flash may extend across multiple cells. Neither a sum nor a ground-strike
  // count is justified. Even this valid result is not a provider observation.
  return { status: 'synthetic-qualified', reason: null, origin: 'synthetic',
    end: frame.end, ageMs: review - end, maximumPerCell: maximum,
    positiveCellFraction: positive / CELLS, observedUniqueFlashes: null,
    groundStrikes: null, liveEligible: false, runtimeEligible: false };
}
