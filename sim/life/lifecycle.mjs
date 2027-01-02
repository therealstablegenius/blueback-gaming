// Development-only fictional KC life projection. No wall clock, IO, network, or core-world writes.
export const YEAR_DAYS = 365;
export const MAX_DAY = 30 * YEAR_DAYS;
export const MAX_RESIDENTS = 100;
export const MAX_CHECKPOINT_BYTES = 256;
export const DEFAULT_SEED = 229;
const VERSION = 1;
const CLOCK = 'fictional-365-day-v1';
const ID_LIMIT = 50000;
const ACTIVITIES = Object.freeze(['reading break', 'personal planning', 'hobby time', 'quiet reflection']);
const boundedInt = (x, min, max) => Number.isSafeInteger(x) && x >= min && x <= max;
const requireDay = day => {
  if (!boundedInt(day, 0, MAX_DAY)) throw new RangeError('invalid simulated day');
  return day;
};
const mix = x => {
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
};
const draw = (seed, id, day, stream) =>
  mix(seed ^ Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(day + 1, 0x85ebca6b) ^ Math.imul(stream, 0xc2b2ae35));

// Neutral age bands, not a workforce eligibility, retirement, health or legal decision.
export function lifeStage(age) {
  if (!boundedInt(age, 0, 150)) throw new RangeError('invalid fictional age');
  return age < 13 ? 'child' : age < 18 ? 'teen' : age < 65 ? 'adult' : 'retirement-age';
}
function compatibleRoster(rows) {
  // Compatibility marker only, not cryptographic authentication.
  let h = 2166136261;
  for (const ch of JSON.stringify(rows)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Input is a bounded read-only projection of canonical fictional citizens:
 * {id, age, freeSlots} with 30-minute starts derived from their existing routine.
 * The original ID and age at fictional day 0 are preserved. Birthdays are seeded,
 * day 1..365, then repeat annually. No retroactive births, deaths or jobs are inferred.
 */
export function createLifePilot(residents, { seed = DEFAULT_SEED } = {}) {
  if (!boundedInt(seed, 0, 0xffffffff)) throw new RangeError('invalid seed');
  if (!Array.isArray(residents) || residents.length < 1 || residents.length > MAX_RESIDENTS)
    throw new RangeError('invalid pilot roster size');
  const roster = new Map();
  for (const row of residents) {
    if (!row || !boundedInt(row.id, 0, ID_LIMIT - 1) || !boundedInt(row.age, 0, 120) ||
        roster.has(row.id) || !Array.isArray(row.freeSlots) || row.freeSlots.length > 34 ||
        row.freeSlots.some(slot => !boundedInt(slot, 360, 1350) || slot % 30 !== 0) ||
        new Set(row.freeSlots).size !== row.freeSlots.length) throw new RangeError('invalid pilot resident');
    roster.set(row.id, Object.freeze({
      id: row.id, age: row.age, freeSlots: Object.freeze([...row.freeSlots].sort((a,b) => a-b))
    }));
  }
  const ids = Object.freeze([...roster.keys()].sort((a,b) => a-b));
  const sourceSignature = compatibleRoster(ids.map(id => roster.get(id)));
  const event = (id, day, kind, details = {}) => Object.freeze({
    id: `life:v1:${seed}:${id}:${day}:${kind}`,
    residentId: id, day, kind, fictional: true, ...details,
  });
  function residentDay(id, day) {
    requireDay(day);
    const row = roster.get(id);
    if (!row) throw new RangeError('unknown pilot resident ID');
    const firstBirthday = 1 + draw(seed, id, 0, 1) % YEAR_DAYS;
    const elapsed = day < firstBirthday ? 0 : 1 + Math.floor((day - firstBirthday) / YEAR_DAYS);
    const age = row.age + elapsed, stage = lifeStage(age);
    const birthday = day >= firstBirthday && (day - firstBirthday) % YEAR_DAYS === 0;
    const events = [];
    if (birthday) {
      events.push(event(id, day, 'birthday', { age }));
      const previousStage = lifeStage(age - 1);
      if (stage !== previousStage) events.push(event(id, day, 'life-stage', { from: previousStage, to: stage }));
    }
    const appointments = [];
    if (row.freeSlots.length) {
      const startMinute = row.freeSlots[draw(seed, id, day, 2) % row.freeSlots.length];
      const activity = birthday ? 'birthday reflection' : ACTIVITIES[draw(seed, id, day, 3) % ACTIVITIES.length];
      appointments.push(event(id, day, 'personal-appointment', { activity, startMinute, endMinute: startMinute + 30 }));
    }
    return Object.freeze({
      residentId: id, day, age, stage, nextBirthdayDay: firstBirthday + elapsed * YEAR_DAYS,
      events: Object.freeze(events), appointments: Object.freeze(appointments),
      summary: Object.freeze({ plannedAppointments: appointments.length, birthday, stageChanged: events.length === 2 })
    });
  }
  function dailySnapshot(day) {
    requireDay(day);
    return Object.freeze(ids.map(id => residentDay(id, day)));
  }
  // Explicit consent is required for a small offline checkpoint. Never store it or send it.
  function exportCheckpoint(day, { consent = false } = {}) {
    if (consent !== true) return null;
    requireDay(day);
    return JSON.stringify({ v: VERSION, clock: CLOCK, sourceSignature, seed, day });
  }
  function restoreCheckpoint(serialized, { consent = false } = {}) {
    if (consent !== true) throw new Error('checkpoint restore requires opt-in');
    if (typeof serialized !== 'string' || serialized.length > MAX_CHECKPOINT_BYTES ||
        new TextEncoder().encode(serialized).length > MAX_CHECKPOINT_BYTES) throw new RangeError('invalid checkpoint size');
    const d = JSON.parse(serialized);
    if (!d || typeof d !== 'object' || Array.isArray(d) ||
        Object.keys(d).sort().join(',') !== 'clock,day,seed,sourceSignature,v' ||
        d.v !== VERSION || d.clock !== CLOCK || d.sourceSignature !== sourceSignature || d.seed !== seed)
      throw new Error('unsupported or incompatible checkpoint');
    return dailySnapshot(requireDay(d.day));
  }
  return Object.freeze({ ids, seed, residentDay, dailySnapshot, exportCheckpoint, restoreCheckpoint });
}
