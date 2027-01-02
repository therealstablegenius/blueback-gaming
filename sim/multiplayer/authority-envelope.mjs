// Detached, synthetic review only. No storage, transport, authentication, event
// delivery, payment, or game integration. Inputs are JSON-shaped local fixtures,
// not requests from players; actual identity/clock/owner binding is still TBD.
import { createHash } from 'node:crypto';

export const MAX_REVIEW_EVENTS = 32;
const VERSION = 1;
const SCOPES = ['world', 'owner', 'actor', 'producer'];
const ACTIVITIES = ['civic-practice', 'shop-practice', 'calendar-practice'];
const hex = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const tickOk = v => Number.isSafeInteger(v) && v >= 0;
const exact = (v, keys) => v !== null && typeof v === 'object' &&
  Object.getPrototypeOf(v) === Object.prototype &&
  Reflect.ownKeys(v).length === keys.length &&
  keys.every(k => Object.hasOwn(v, k) && Object.getOwnPropertyDescriptor(v, k)?.get === undefined &&
    Object.getOwnPropertyDescriptor(v, k)?.set === undefined);
const validScope = s => exact(s, SCOPES) && SCOPES.every(k =>
  typeof s[k] === 'string' && new RegExp('^fixture-' + k + '-[a-z0-9]{1,24}$').test(s[k]));
const orderedScope = s => Object.fromEntries(SCOPES.map(k => [k, s[k]]));
const sameScope = (a, b) => SCOPES.every(k => a[k] === b[k]);
const hash = (domain, value) => createHash('sha256').update(JSON.stringify([domain, value])).digest('hex');
const genesis = scope => hash('bb-fixture-genesis-v1', orderedScope(scope));
const eventId = (scope, sequence) => hash('bb-fixture-id-v1', [orderedScope(scope), sequence]);
const eventKeys = ['version', 'scope', 'sequence', 'tick', 'priorDigest', 'eventId', 'kind', 'activity'];
const canonical = e => ({
  version: VERSION, scope: orderedScope(e.scope), sequence: e.sequence, tick: e.tick,
  priorDigest: e.priorDigest, eventId: e.eventId, kind: e.kind, activity: e.activity
});
const digestEvent = e => hash('bb-fixture-envelope-v1', canonical(e));
const validEvent = e => exact(e, eventKeys) && e.version === VERSION && validScope(e.scope) &&
  Number.isSafeInteger(e.sequence) && e.sequence >= 1 && tickOk(e.tick) &&
  hex(e.priorDigest) && hex(e.eventId) && e.eventId === eventId(e.scope, e.sequence) &&
  e.kind === 'nonpayable-practice-observation' && ACTIVITIES.includes(e.activity);
const validContext = c => exact(c, ['scope', 'fixtureTick']) && validScope(c.scope) && tickOk(c.fixtureTick);

// Validates every entry independently; the digest is ordinary integrity evidence,
// not a signature or protection against a writer who can replace the entire log.
function inspectCheckpoint(checkpoint, scope, now) {
  if (!exact(checkpoint, ['version', 'scope', 'entries', 'digest']) ||
      checkpoint.version !== VERSION || !validScope(checkpoint.scope) ||
      !Array.isArray(checkpoint.entries) || checkpoint.entries.length > MAX_REVIEW_EVENTS ||
      !hex(checkpoint.digest)) return 'invalid-checkpoint';
  if (!sameScope(checkpoint.scope, scope)) return 'foreign-checkpoint';
  let prior = genesis(scope), tick = 0;
  for (let i = 0; i < checkpoint.entries.length; i++) {
    const event = checkpoint.entries[i];
    if (!validEvent(event) || !sameScope(event.scope, scope) || event.sequence !== i + 1 ||
        event.priorDigest !== prior || event.tick < tick) return 'invalid-checkpoint';
    prior = digestEvent(event); tick = event.tick;
  }
  if (prior !== checkpoint.digest) return 'invalid-checkpoint';
  if (now < tick) return 'fixture-clock-behind';
  return null;
}
export function emptyFixtureCheckpoint(scope) {
  if (!validScope(scope)) throw new TypeError('invalid fixture scope');
  return {version: VERSION, scope: orderedScope(scope), entries: [], digest: genesis(scope)};
}

// Helper for the test harness only: no actor-provided identity is trusted in
// review. One stream per fixture scope; no global ordering/ID claim.
export function fixtureEnvelope(scope, sequence, tick, priorDigest, activity) {
  if (!validScope(scope) || !Number.isSafeInteger(sequence) || sequence < 1)
    throw new TypeError('invalid fixture identity');
  const e = {version: VERSION, scope: orderedScope(scope), sequence, tick, priorDigest,
    eventId: eventId(scope, sequence), kind: 'nonpayable-practice-observation', activity};
  if (!validEvent(e)) throw new TypeError('invalid fixture envelope');
  return e;
}

const outcome = status => ({status, fictional: true, writeAuthorized: false, deliveryAuthorized: false, payable: false});

// Context represents a *stub* for a separately authenticated owner/actor/clock.
// A successful review returns a detached CAS candidate, never a write receipt.
// The caller may compare a fixture projection with another candidate; this code
// does not choose a winner, touch the supplied checkpoint, or make a payment.
export function reviewFixtureEnvelope(context, checkpoint, envelope) {
  if (!validContext(context)) return outcome('invalid-context');
  const {scope, fixtureTick} = context;
  const bad = inspectCheckpoint(checkpoint, scope, fixtureTick);
  if (bad) return outcome(bad);
  if (!validEvent(envelope)) return outcome('invalid-envelope');
  if (!sameScope(scope, envelope.scope)) return outcome('foreign-envelope');
  const e = canonical(envelope);
  if (e.tick > fixtureTick) return outcome('future-tick');
  const length = checkpoint.entries.length;
  if (e.sequence <= length) {
    const old = checkpoint.entries[e.sequence - 1];
    return outcome(digestEvent(old) === digestEvent(e) ? 'exact-replay' : 'sequence-conflict');
  }
  if (e.sequence !== length + 1) return outcome('sequence-gap');
  if (e.priorDigest !== checkpoint.digest) return outcome('stale-precondition');
  if (length && e.tick < checkpoint.entries[length - 1].tick) return outcome('tick-regression');
  if (length === MAX_REVIEW_EVENTS) return outcome('review-capacity');
  const nextDigest = digestEvent(e);
  return {
    ...outcome('review-candidate'),
    expected: {revision: length, digest: checkpoint.digest},
    proposed: {version: VERSION, scope: orderedScope(scope),
      entries: [...checkpoint.entries.map(canonical), e], digest: nextDigest}
  };
}
