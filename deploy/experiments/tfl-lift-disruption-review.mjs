// Reserve-only synthetic review model. NOT a TfL wire-format decoder or accessibility routing service.
export const POLICY = Object.freeze({
  source: 'TfL Step-Free Disruptions candidate',
  endpoint: 'https://api.tfl.gov.uk/Disruptions/Lifts/',
  maxRows: 256,
  maxAgeMs: 300000,
  proposedRefreshMs: 60000
});
const stations = new Set(['FIXTURE-WATERLOO', 'FIXTURE-LONDON-BRIDGE']);
const safeTime = t => Number.isSafeInteger(t) && t >= 0;
const safeLift = s => typeof s === 'string' && /^FIXTURE-LIFT-[A-Z0-9-]{1,32}$/.test(s);

function result(state, reason, ageMs = null, counts = null) {
  return {
    state, reason, ageMs, counts,
    sourceClass: 'synthetic-reported-disruption-fixture',
    liveEligible: false,
    routeAccessibility: 'UNVERIFIED',
    equipmentOperational: 'UNVERIFIED'
  };
}

// Original timestamp must be separately evidenced in the fixture. Receipt time never substitutes.
export function reviewLiftFixture(envelope, nowMs) {
  if (!safeTime(nowMs) || !envelope || typeof envelope !== 'object' ||
      envelope.fixture !== true || envelope.source !== POLICY.source ||
      envelope.endpoint !== POLICY.endpoint || envelope.httpStatus !== 200) {
    return result('HELD', 'invalid-or-unavailable-fixture');
  }
  const { receivedAtMs, sourceGeneratedAtMs, originalTimestampVerified, station, rows } = envelope;
  if (!stations.has(station) || !Array.isArray(rows) || rows.length > POLICY.maxRows) {
    return result('HELD', 'invalid-scope-or-size');
  }
  if (!safeTime(receivedAtMs) || receivedAtMs > nowMs ||
      originalTimestampVerified !== true || !safeTime(sourceGeneratedAtMs) ||
      sourceGeneratedAtMs > receivedAtMs) {
    return result('HELD', 'original-age-unverified');
  }
  const age = nowMs - sourceGeneratedAtMs;
  if (age > POLICY.maxAgeMs) return result('STALE', 'source-too-old', age);
  // All rows must belong to the requested fictional station. Keep IDs internal only.
  const lifts = new Map();
  for (const row of rows) {
    if (!row || row.station !== station || !safeLift(row.lift) ||
        !safeTime(row.startsAtMs) ||
        !(row.endsAtMs === null || (safeTime(row.endsAtMs) && row.endsAtMs > row.startsAtMs))) {
      return result('HELD', 'malformed-or-out-of-scope-row', age);
    }
    const status = row.startsAtMs > nowMs ? 1 :
      (row.endsAtMs === null || row.endsAtMs > nowMs) ? 2 : 0;
    // Unique lift, highest-impact window wins; duplicates never inflate counts.
    lifts.set(row.lift, Math.max(status, lifts.get(row.lift) ?? 0));
  }
  const counts = { active: 0, planned: 0, ended: 0 };
  for (const status of lifts.values()) {
    counts[status === 2 ? 'active' : status === 1 ? 'planned' : 'ended']++;
  }
  const state = counts.active ? 'REPORTED_DISRUPTIONS' :
    counts.planned ? 'PLANNED_DISRUPTIONS' : 'NO_CURRENT_REPORT';
  return result(state, 'fixture-only-no-clearance', age, counts);
}
