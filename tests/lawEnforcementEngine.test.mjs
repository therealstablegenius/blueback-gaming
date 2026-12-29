import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEnforcementState,
  evaluateViolation,
  commitCitation,
  payTicket,
  resolveInCourt,
  loadDrivingRecord,
  tickEnforcement
} from '../src/systems/lawEnforcementEngine.js';

const memoryStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memoryStorage.has(k) ? memoryStorage.get(k) : null),
  setItem: (k, v) => memoryStorage.set(k, String(v)),
  removeItem: (k) => memoryStorage.delete(k),
  clear: () => memoryStorage.clear()
};

test('first offense is always a warning with zero fine and guarded link', () => {
  localStorage.clear();
  const record = loadDrivingRecord();
  const citation = evaluateViolation({
    jurisdictionId: 'kansas_city',
    violationType: 'speeding',
    mphOver: 18,
    fleeSeconds: 0,
    record
  });

  assert.equal(citation.type, 'WARNING');
  assert.equal(citation.fine, 0);
  assert.equal(citation.points, 0);
  assert.equal(citation.lawLink.clickable, false);

  const saved = commitCitation(citation);
  assert.equal(saved.warnings, 1);
  assert.equal(saved.tickets, 0);
});

test('repeat speeding scales fine and fleeing escalation increases citation', () => {
  localStorage.clear();
  commitCitation({ type: 'WARNING', points: 0, fine: 0 });

  const r1 = loadDrivingRecord();
  const cleanTicket = evaluateViolation({
    jurisdictionId: 'chicago',
    violationType: 'speeding',
    mphOver: 16,
    fleeSeconds: 0,
    record: r1
  });
  commitCitation(cleanTicket);

  const r2 = loadDrivingRecord();
  const fledTicket = evaluateViolation({
    jurisdictionId: 'chicago',
    violationType: 'speeding',
    mphOver: 16,
    fleeSeconds: 18,
    record: r2
  });

  assert.equal(cleanTicket.type, 'TICKET');
  assert.equal(fledTicket.fleeEscalated, true);
  assert.ok(fledTicket.fine > cleanTicket.fine);
  assert.ok(fledTicket.points > cleanTicket.points);
});

test('stopping always ends pursuit and issues a citation', () => {
  localStorage.clear();
  const state = createEnforcementState();
  state.pursuitActive = true;
  state.pendingViolation = { jurisdictionId: 'tulsa', type: 'speeding', mphOver: 12 };

  tickEnforcement(state, { dt: 1.6, x: 0, z: 0, speedMph: 0, hasPatrolNearby: true });
  assert.equal(state.pursuitActive, false);
  assert.ok(state.activeCitation);
});

test('guilty plea reduces fine by 20% and payTicket settles docket', () => {
  localStorage.clear();
  const ticket = evaluateViolation({
    jurisdictionId: 'oklahoma_city',
    violationType: 'signal',
    record: { warnings: 1, tickets: 0, points: 0 }
  });
  commitCitation(ticket);

  const beforeFine = ticket.fine;
  const courtRes = resolveInCourt(ticket.id, 'guilty');
  assert.equal(courtRes.ok, true);
  assert.equal(courtRes.ticket.fine, Math.round(beforeFine * 0.8));

  let spent = 0;
  const paid = payTicket(ticket.id, (amt) => {
    spent = amt;
    return true;
  });
  assert.equal(paid.ok, true);
  assert.equal(spent, courtRes.ticket.fine);
  assert.equal(paid.record.docket.length, 0);
  assert.equal(paid.record.totalFinesPaid, courtRes.ticket.fine);
});
