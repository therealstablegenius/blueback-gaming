// Ticketed experiences suite: the Afrosphere Chamber of Commerce catalog,
// the gated box office (calendar, holds, waitlist — sales locked), the
// pairing desk, and the remote-drive session harness — a scripted remote
// driver takes the rig through the class route and the citizens react.
// Floor files are staged into a module tree (the kc3d-simkit pattern)
// because axiom0-casino ships CommonJS packaging while floor/ is browser
// ESM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'kc3d-tickets-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
// Stage only this suite's import closure, not the whole floor tree: the
// tree is ~307 MB of game assets and /tmp cannot hold two suites' copies
// at once. The list is the transitive imports of the modules under test.
const NEEDED = ['kc3d-tickets-catalog.js', 'kc3d-tickets.js', 'kc3d-remote-drive.js', 'kc3d-standing.js', 'kc3d-citizen-link.js', 'kc3d-report.js', 'simkit-core.js', 'simkit-dynamics.js', 'simkit-rig.js', 'kc-souls.js', 'kc-grid.js', 'kc-society.js', 'kc-living-core.js', 'kc-municipal-justice.js'];
for (const f of NEEDED) cpSync(join('axiom0-casino/floor', f), join(dir, f));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const F = (f) => import(pathToFileURL(join(dir, f)).href);

const { TICKET_CATALOG, STOREFRONT, validateCatalog, catalogEntry } = await F('kc3d-tickets-catalog.js');
const { BoxOffice, GateClosedError, SALES_ENABLED, TICKET_GATES, purchase } = await F('kc3d-tickets.js');
const { PairingDesk, RemoteRigSession, CLASS_ROUTE } = await F('kc3d-remote-drive.js');
const { CitizenStanding } = await F('kc3d-standing.js');
const { CitizenLink } = await F('kc3d-citizen-link.js');
const { EventBus } = await F('simkit-core.js');
const { MemoryBook } = await F('kc-souls.js');

// Deterministic rng so codes are reproducible inside a test.
const seeded = (seed = 42) => { let s = seed; return () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x80000000; }; };
const world = () => {
  const bus = new EventBus();
  const standing = new CitizenStanding({ bus });
  const citizens = new CitizenLink({ standing, bus, memory: new MemoryBook() });
  return { bus, standing, citizens };
};

// ---------- the storefront ----------
test('storefront: the Afrosphere Chamber of Commerce presents the catalog', () => {
  assert.equal(STOREFRONT.name, 'Afrosphere Chamber of Commerce');
  assert.match(STOREFRONT.role, /seller and host/i);
});

// ---------- catalog integrity ----------
test('catalog: complete, honest, and free of money-shaped fields', () => {
  assert.deepEqual(validateCatalog(), []);
  assert.equal(TICKET_CATALOG.length, 9);
  const ids = TICKET_CATALOG.map((e) => e.id);
  for (const want of ['works-ride-along', 'rec-ride-along', 'courthouse-day', 'remote-rig-class', 'remote-rig-free-drive', 'river-passenger', 'river-helm-school', 'barber-chair-guest', 'history-tour'])
    assert.ok(ids.includes(want), 'missing experience: ' + want);
  for (const e of TICKET_CATALOG) assert.ok(e.gaps.length >= 3, e.id + ' names its gaps');
});

test('catalog: the history tour rides the tour that already runs', () => {
  const t = catalogEntry('history-tour');
  assert.equal(t.format, 'guided-tour');
  assert.equal(t.capacity, 25);           // tour-core SEATS
  assert.ok(t.rides.includes('kc-tour'));
  assert.ok(t.gaps.some((g) => /campaign/i.test(g)), 'the campaign segment in the current script is flagged, not hidden');
  assert.ok(t.gaps.some((g) => /approval/i.test(g)), 'narration approval is flagged');
});

// ---------- the gate ----------
test('gate: sales are locked and purchase names the missing gates', () => {
  assert.equal(SALES_ENABLED, false);
  assert.throws(() => purchase({ guestName: 'Ada', experienceId: 'works-ride-along' }), (e) =>
    e instanceof GateClosedError && e.code === 'GATE_CLOSED' &&
    e.missingGates.includes('HOWARD_PRICING_APPROVAL') && e.missingGates.includes('STRIPE_TEST_AND_REFUND_PATH'));
  const box = new BoxOffice({ rng: seeded() });
  assert.throws(() => box.buy({ guestName: 'Ada', experienceId: 'works-ride-along' }), /GATE_CLOSED/);
  assert.equal(TICKET_GATES.length, 2);
});

// ---------- waitlist: interest capture, nothing else ----------
test('waitlist: a display name is all a guest can leave', () => {
  const box = new BoxOffice({ rng: seeded() });
  const w = box.joinWaitlist({ guestName: 'Ada W', experienceId: 'remote-rig-class' });
  assert.equal(w.position, 1);
  assert.throws(() => box.joinWaitlist({ guestName: 'Ada', experienceId: 'remote-rig-class', card: '4242' }), /Unexpected field/);
  assert.throws(() => box.joinWaitlist({ guestName: 'ada@example.com', experienceId: 'remote-rig-class' }), /display name/);
  assert.throws(() => box.joinWaitlist({ guestName: 'Call 816 555 0142', experienceId: 'remote-rig-class' }), /display name/);
  assert.throws(() => box.joinWaitlist({ guestName: 'Ada', experienceId: 'nope' }), /Unknown experience/);
});

// ---------- holds + calendar + booking ----------
test('box office: a hold books a seat; codes are single-use and experience-bound', () => {
  const box = new BoxOffice({ rng: seeded(7) });
  const slot = box.calendar.slots('remote-rig-class', '2027-01-09')[0];
  assert.equal(slot.capacity, 1);
  assert.throws(() => box.book({ guestName: 'Ada', experienceId: 'remote-rig-class', slotId: slot.id, code: 'ZZZZZZ' }), /not recognised/);
  const slot2 = box.calendar.slots('remote-rig-class', '2027-01-09')[1];
  const code = box.holds.issue('remote-rig-class');
  const b = box.book({ guestName: 'Ada', experienceId: 'remote-rig-class', slotId: slot.id, code });
  assert.equal(b.state, 'booked'); assert.equal(b.via, 'hold');
  assert.throws(() => box.book({ guestName: 'Bo', experienceId: 'remote-rig-class', slotId: slot2.id, code }), /already used/);
  const code2 = box.holds.issue('remote-rig-class');
  assert.throws(() => box.book({ guestName: 'Bo', experienceId: 'remote-rig-class', slotId: slot.id, code: code2 }), /full/);
  const wrong = box.holds.issue('history-tour');
  assert.throws(() => box.book({ guestName: 'Bo', experienceId: 'remote-rig-class', slotId: slot2.id, code: wrong }), /different experience/);
});

// ---------- pairing desk: the cabinet rules, mirrored ----------
test('pairing desk: origin, expiry and attempt limits hold', () => {
  let t = 1_000_000;
  const desk = new PairingDesk({ rng: seeded(9), now: () => t });
  const { code } = desk.issue();
  assert.throws(() => desk.redeem(code, { origin: 'https://evil.example', sessionOrigin: 'https://bluebackgaming.com', source: 'a' }), /Same-origin/);
  const { token } = desk.redeem(code, { origin: 'https://bluebackgaming.com', sessionOrigin: 'https://bluebackgaming.com', source: 'a' });
  assert.ok(desk.valid(token));
  assert.throws(() => desk.redeem(code, { origin: 'https://bluebackgaming.com', sessionOrigin: 'https://bluebackgaming.com', source: 'a' }), /invalid/);
  const again = desk.issue(); t += 11 * 60 * 1000;
  assert.throws(() => desk.redeem(again.code, { origin: 'https://bluebackgaming.com', sessionOrigin: 'https://bluebackgaming.com', source: 'b' }), /expired/);
  const desk2 = new PairingDesk({ rng: seeded(3), now: () => t });
  for (let i = 0; i < 30; i++) assert.throws(() => desk2.redeem('XXXXXX', { origin: 'o', sessionOrigin: 'o', source: 'burst' }), /invalid/);
  assert.throws(() => desk2.redeem('XXXXXX', { origin: 'o', sessionOrigin: 'o', source: 'burst' }), /limited/);
});

// ---------- session lifecycle ----------
test('session: booked → paired → live → debrief, and the host cut is a record', () => {
  const { citizens, standing } = world();
  const desk = new PairingDesk({ rng: seeded(11) });
  const s = new RemoteRigSession({ citizens, standing, desk, guestName: 'Ada' });
  assert.equal(s.state, 'booked');
  assert.throws(() => s.start(), /cannot start/);
  assert.throws(() => s.debrief(), /No session to debrief/);
  assert.equal(s.pushInput({ seq: 1, throttle: 0.5 }), false);
  const { code } = desk.issue();
  s.pair(code, { origin: 'https://bluebackgaming.com', sessionOrigin: 'https://bluebackgaming.com' });
  assert.equal(s.state, 'paired');
  s.start();
  assert.equal(s.state, 'live');
  assert.equal(s.pushInput({ seq: 1, steer: 0, throttle: 0.4 }), true);
  assert.equal(s.pushInput({ seq: 1, steer: 0, throttle: 0.4 }), false, 'a repeated sequence is dropped');
  assert.equal(s.pushInput({ seq: 0, steer: 0, throttle: 0.4 }), false, 'a regressed sequence is dropped');
  s.advance(0.5);
  assert.ok(s.rigState().distance > 0);
  const card = s.hostCut('instructor ended the lesson');
  assert.equal(s.state, 'debrief');
  assert.equal(s.cutReason, 'instructor ended the lesson');
  assert.equal(s.rigState().stopped, true);
  assert.ok(card.costs.some((c) => c.label === 'Session cut'));
});

// ---------- the harness: a scripted remote driver meets the citizens ----------
const scriptedRun = ({ cones = [] } = {}) => {
  const { citizens, standing, bus } = world();
  const desk = new PairingDesk({ rng: seeded(21) });
  const s = new RemoteRigSession({ citizens, standing, bus, desk, guestName: 'Ada', cones });
  const { code } = desk.issue();
  s.pair(code, { origin: 'https://bluebackgaming.com', sessionOrigin: 'https://bluebackgaming.com' });
  s.start();
  let seq = 0; const frame = (f) => s.pushInput({ seq: ++seq, ...f });
  for (const stop of CLASS_ROUTE) {
    let guard = 0;
    while (s.rigState().distance < stop.atDistance - 8 && guard++ < 4000) { frame({ steer: 0, throttle: 0.45, brake: false }); s.advance(0.1); }
    guard = 0;
    while (Math.abs(s.rigState().speed) > 0.05 && guard++ < 2000) { frame({ steer: 0, throttle: 0, brake: true }); s.advance(0.1); }
    frame({ steer: 0, throttle: 0, brake: true }); s.advance(0.1);
  }
  return { s, standing, citizens };
};

test('harness: smooth stops earn citizens, standing and a clean card', () => {
  const { s, standing } = scriptedRun();
  assert.equal(s.encounters.length, 3);
  assert.ok(s.encounters.every((e) => e.kind === 'smooth-stop'));
  assert.ok(s.encounters.every((e) => typeof e.spoken === 'string' && e.spoken.length > 0 && e.scripted === true));
  for (const d of ['west-bottoms', 'river-market', 'city-hall']) assert.equal(standing.of(d), 3, d + ' standing');
  assert.ok(standing.journal.every((j) => j.source === 'remote-rig'));
  const card = s.finish();
  assert.equal(card.band, 'clean');
  assert.equal(card.decisions.filter((d) => d.ok).length, 3);
  assert.equal(s.state, 'closed');
});

test('harness: a cone in the path makes the first arrival rough, and the district remembers', () => {
  const { s, standing } = scriptedRun({ cones: [{ x: 0, z: 20 }] });
  assert.ok(s.rigState().collision >= 1);
  assert.equal(s.encounters[0].kind, 'rough-arrival');
  assert.equal(standing.of('west-bottoms'), -3);
  const card = s.finish();
  assert.ok(card.decisions[0].ok === false);
});

test('harness: blowing through every stop is a wave, not a welcome', () => {
  const { citizens, standing } = world();
  const desk = new PairingDesk({ rng: seeded(31) });
  const s = new RemoteRigSession({ citizens, standing, desk, guestName: 'Bo' });
  const { code } = desk.issue();
  s.pair(code, { origin: 'o', sessionOrigin: 'o' });
  s.start();
  let seq = 0, guard = 0;
  while (s.state === 'live' && guard++ < 6000) { s.pushInput({ seq: ++seq, steer: 0, throttle: 0.6, brake: false }); s.advance(0.1); }
  assert.equal(s.encounters.length, 3);
  assert.ok(s.encounters.every((e) => e.kind === 'passed'));
  assert.equal(standing.journal.filter((j) => j.source === 'remote-rig').length, 0, 'a wave moves no standing');
});

test('harness: driverless silence cuts the session by itself', () => {
  const { citizens, standing } = world();
  const desk = new PairingDesk({ rng: seeded(41) });
  const s = new RemoteRigSession({ citizens, standing, desk, guestName: 'Cy' });
  const { code } = desk.issue();
  s.pair(code, { origin: 'o', sessionOrigin: 'o' });
  s.start();
  for (let i = 0; i < 120; i++) s.advance(0.1); // 12 s of clock; the fixed stepper clamps each frame, as it should
  assert.equal(s.state, 'cut');
  assert.match(s.cutReason, /silence/);
});

test('determinism: the same input log replays to the same state hash', () => {
  const a = scriptedRun(); const b = scriptedRun();
  assert.equal(a.s.stateHash(), b.s.stateHash());
  assert.deepEqual(a.s.encounters.map((e) => e.citizen), b.s.encounters.map((e) => e.citizen));
});
