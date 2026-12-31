// KC3D REMOTE PARTICIPATION — a real person, somewhere else, driving here.
//
// Howard, 2026-12-26: "truck driving classes that are real people driving
// in our universe remotely interacting with our citizens."
//
// THE DESIGN, ON WHAT ALREADY EXISTS
//   • Pairing is the cabinets' pairing. A host issues a short-lived code;
//     the guest's browser redeems it and is enrolled — the same shape as
//     src/machine.ts pairNode: browser-kind requests must be same-origin,
//     attempts are limited per source (30/min) with a global backstop
//     (300/min), codes expire in 10 minutes, and only hashes of codes and
//     tokens are ever stored. PairingDesk below mirrors those rules at the
//     session layer so the model runs and tests in source today;
//     production redemption belongs server-side in pairNode, and this
//     module says so rather than pretending to be the server.
//   • The rig is a RigRegistry rig. The guest's inputs never touch the
//     world directly: they enter a validated, sequenced input queue and
//     are applied only by fixedStepper at CONFIG.fixedDt (60 Hz), so a
//     session is deterministic — the same input log replays to the same
//     state, hash for hash (the harness proves it).
//   • The citizens are the city's semi-souls (kc-souls.js): statistical
//     profiles with wake-on-talk dialogue. At a stop they hail the rig and
//     address the driver with their scripted lines — labelled scripted,
//     never passed off as a live mind — and they react to how the rig is
//     driven. Reactions write back through the Citizen Link (a memory in
//     their book) and through Citizen Standing (the district remembers
//     the driving), exactly like every other system in the city.
//   • The lifecycle is the city's own: booked → paired → live → debrief,
//     closing on a job report card (kc3d-report.js). The host can cut the
//     session at any moment; the yard's own limits and an input-silence
//     rule can cut it without the host. A cut is a record, not a crash.
//   • Identity is a display name the guest chooses — nothing else is
//     asked, accepted or stored (kc3d-tickets.js enforces the allowlist).
//
// The handling model is SimKit's classroom yard kinematics. This is a
// class inside a game universe — not driver training, not CDL
// preparation, and the catalog says so on the experience itself.
import { EventBus, Telemetry, RigRegistry, fixedStepper, CONFIG } from './simkit-core.js';
import { yardStart, yardStep } from './simkit-dynamics.js';
import { rigLayout, RIG_CONFIGS } from './simkit-rig.js';
import { soul, line } from './kc-souls.js';
import { jobReport } from './kc3d-report.js';
import { assertDisplayName, localHash, makeCode } from './kc3d-tickets.js';

export const PAIR_CODE_TTL_MS = 10 * 60 * 1000;      // pairNode: codes live 10 minutes
export const PAIR_LIMIT_PER_SOURCE = 30;             // pairNode: per-source attempts / minute
export const PAIR_LIMIT_GLOBAL = 300;                // pairNode: global attempts / minute
export const SILENCE_STEPS = 600;                    // 10 s at 60 Hz with no input → auto-cut
export const SMOOTH_ARTICULATION = 40;               // degrees: under this, an arrival can be smooth

/**
 * The pairing desk: the session-layer mirror of pairNode's rules.
 * Attempts are counted BEFORE the code is looked at, exactly as the
 * server limits first — a junk burst spends its own budget, nobody
 * else's. Only hashes are stored.
 */
export class PairingDesk {
  constructor({ rng = Math.random, now = () => Date.now() } = {}) {
    this.rng = rng; this.now = now;
    this.pending = new Map();  // codeHash -> {expires}
    this.tokens = new Map();   // tokenHash -> {pairedAt}
    this.attempts = [];        // {source, t}
  }
  issue() {
    const code = makeCode(this.rng);
    this.pending.set(localHash(code), { expires: this.now() + PAIR_CODE_TTL_MS });
    return { code, expires: this.now() + PAIR_CODE_TTL_MS };
  }
  #spend(source) {
    const t = this.now();
    this.attempts = this.attempts.filter((a) => t - a.t < 60000);
    if (this.attempts.filter((a) => a.source === source).length >= PAIR_LIMIT_PER_SOURCE) throw Error('Pairing attempts limited for this source — wait a minute');
    if (this.attempts.length >= PAIR_LIMIT_GLOBAL) throw Error('Pairing is busy — wait a minute');
    this.attempts.push({ source, t });
  }
  /**
   * Redeem a code for a session token. Browser-kind rule, as at the
   * server: the request's origin must be the session's own origin.
   */
  redeem(code, { origin, sessionOrigin, source = 'guest' } = {}) {
    this.#spend(source);
    if (origin !== sessionOrigin) throw Error('Same-origin request required');
    const key = localHash(String(code || '').trim().toUpperCase());
    const p = this.pending.get(key);
    if (!p) throw Error('Pairing code invalid');
    if (this.now() > p.expires) { this.pending.delete(key); throw Error('Pairing code expired'); }
    this.pending.delete(key);
    const token = makeCode(this.rng, 12);
    this.tokens.set(localHash(token), { pairedAt: this.now() });
    return { token };
  }
  /** A token is valid until the session it opened closes. */
  valid(token) { return this.tokens.has(localHash(String(token || ''))); }
  revoke(token) { this.tokens.delete(localHash(String(token || ''))); }
}

/** Register the remote-drive rigs into a RigRegistry, in the A–J manifest shape. */
export function registerRemoteRigs(registry) {
  for (const kind of ['single', 'doubles']) {
    registry.register('works-rig-' + kind, Object.freeze({
      kind, label: 'Works rig — ' + RIG_CONFIGS[kind].label,
      stations() { const l = rigLayout(kind); return Object.freeze([{ id: 'nose', z: l.nose }, ...l.trailers.map((t) => Object.freeze({ id: 'trailer-' + t.n, front: t.front, rear: t.rear })), { id: 'tail', z: l.rear }]); },
      build() { return yardStart(kind); },
    }));
  }
  return registry;
}
export const remoteRigRegistry = () => registerRemoteRigs(new RigRegistry());

/**
 * The class route: three stops over the yard ground. Distances are
 * yard-model metres along the run; each stop stands in a real district
 * of the game's map, and the citizen waiting there is drawn from that
 * district through the Citizen Link.
 */
export const CLASS_ROUTE = Object.freeze([
  Object.freeze({ id: 'yard-gate', label: 'The yard gate', district: 'west-bottoms', atDistance: 30 }),
  Object.freeze({ id: 'market-stop', label: 'River Market stop', district: 'river-market', atDistance: 55 }),
  Object.freeze({ id: 'depot-stop', label: 'The depot stop', district: 'city-hall', atDistance: 80 }),
]);
const ARRIVE_BEFORE = 8, PASS_AFTER = 12; // metres: the window a stop judges — coming to rest a few metres short still serves the stop

/**
 * One remote-drive session. States: booked → paired → live → debrief →
 * closed, with 'cut' recorded as the reason a live session ended early.
 * The rig steps only inside advance(), only through the fixed stepper,
 * only from the sequenced input queue.
 */
export class RemoteRigSession {
  constructor({ citizens, standing = null, bus = new EventBus(), desk = new PairingDesk(), rigId = 'works-rig-single', route = CLASS_ROUTE, cones = [], guestName = 'Guest', registry = remoteRigRegistry() } = {}) {
    if (!citizens) throw Error('A remote session needs the Citizen Link — the citizens are the point');
    this.citizens = citizens; this.standing = standing || citizens.standing; this.bus = bus;
    this.telemetry = new Telemetry(bus);
    this.desk = desk; this.registry = registry; this.rigId = rigId; this.route = route; this.cones = cones;
    this.guestName = assertDisplayName(guestName);
    this.state = 'booked'; this.cutReason = null;
    this.token = null; this.rig = null; this.input = { steer: 0, throttle: 0, brake: false };
    this.lastSeq = 0; this.sinceInput = 0; this.inputLog = [];
    this.stops = route.map((s) => ({ ...s, done: null, collisionsAtLast: 0, artAtLast: 0 }));
    this.encounters = []; this.decisions = [];
    this.stepper = null;
  }
  /** booked → paired. The guest redeems the host's code (desk rules apply). */
  pair(code, opts) {
    if (this.state !== 'booked') throw Error('Session cannot pair from state: ' + this.state);
    const { token } = this.desk.redeem(code, opts);
    this.token = token; this.state = 'paired';
    this.bus.emit('remote', { kind: 'paired', guest: this.guestName });
    return { token };
  }
  /** paired → live. The rig is built from the registry and the stepper armed. */
  start() {
    if (this.state !== 'paired') throw Error('Session cannot start from state: ' + this.state);
    this.rig = this.registry.get(this.rigId).build();
    this.stepper = fixedStepper((dt) => this.#step(dt));
    this.state = 'live';
    this.bus.emit('remote', { kind: 'live', rig: this.rigId });
    return this.rigState();
  }
  /**
   * Queue one input frame. Frames are validated and clamped here; a
   * frame whose sequence does not advance is dropped, not queued — the
   * input path is forgiving to a bad network and strict about order.
   */
  pushInput(frame) {
    if (this.state !== 'live') return false;
    if (!frame || !Number.isInteger(frame.seq) || frame.seq <= this.lastSeq) return false;
    const clamp = (v) => Math.max(-1, Math.min(1, Number.isFinite(v) ? v : 0));
    this.input = { steer: clamp(frame.steer), throttle: clamp(frame.throttle), brake: !!frame.brake };
    this.lastSeq = frame.seq; this.sinceInput = 0;
    this.inputLog.push({ seq: frame.seq, ...this.input });
    return true;
  }
  /** Advance the session clock; the rig moves only in fixed steps. */
  advance(elapsed) {
    if (this.state !== 'live') return 0;
    return this.stepper(elapsed);
  }
  #step(dt) {
    if (this.state !== 'live') return;
    this.sinceInput++;
    if (this.sinceInput > SILENCE_STEPS) return this.#autoCut('input silence — the rig sat driverless');
    yardStep(this.rig, this.input, dt, this.cones);
    for (const stop of this.stops) this.#judgeStop(stop);
    if (this.rig.stopped) this.#autoCut(this.rig.reason || 'the yard stopped the rig');
  }
  #judgeStop(stop) {
    if (stop.done) return;
    const d = this.rig.distance, speed = Math.abs(this.rig.speed);
    if (d >= stop.atDistance - ARRIVE_BEFORE && speed < 0.3) {
      const rough = this.rig.collision > stop.collisionsAtLast || this.rig.maxArt > SMOOTH_ARTICULATION;
      stop.done = rough ? 'rough-arrival' : 'smooth-stop';
      this.#encounter(stop, rough);
    } else if (d > stop.atDistance + PASS_AFTER) {
      stop.done = 'passed';
      this.#encounter(stop, null);
    }
  }
  /**
   * A citizen meets the rig. They hail it, they speak (wake-on-talk
   * scripted line, labelled), they remember it, and the district's
   * standing moves by how the driving treated them.
   */
  #encounter(stop, rough) {
    const pool = this.citizens.idsInDistrict(stop.district, 400);
    const id = pool[Math.floor((stop.atDistance * 7) % pool.length)];
    this.citizens.register('remote-rig', id, 'stop citizen');
    const s = soul(id);
    const topic = rough === null ? 'wave' : rough ? 'work' : 'dream';
    const spoken = line(s, topic, false, this.citizens.memory.of(id));
    const delta = rough === null ? 0 : rough ? -3 : 3;
    const text = rough === null
      ? `Waved a remote-driven rig through ${stop.label}.`
      : rough
        ? `A remote-driven rig came in rough at ${stop.label} — ${this.guestName} was driving.`
        : `A remote-driven rig stopped smooth at ${stop.label} — ${this.guestName} was driving.`;
    const outcome = this.citizens.recordOutcome(id, { text, standingDelta: 0, source: 'remote-rig' });
    let entry = null;
    if (delta && this.standing) entry = this.standing.apply({ district: stop.district, delta, source: 'remote-rig', reason: text });
    const enc = { stop: stop.id, citizen: id, citizenName: s.name, kind: stop.done, spoken, scripted: true, standingDelta: delta, afterwards: outcome.afterwards };
    this.encounters.push(enc);
    this.decisions.push({
      label: `stop: ${stop.label}`,
      ok: stop.done === 'smooth-stop',
      note: stop.done === 'passed' ? `${s.name} waved the rig through — the stop was never made.` : `${s.name}: "${spoken}" Standing ${delta >= 0 ? '+' : ''}${delta}.`,
    });
    stop.collisionsAtLast = this.rig.collision; stop.artAtLast = this.rig.maxArt;
    this.bus.emit('remote', { kind: 'encounter', ...enc });
  }
  /** The host's switch. Immediate: input zeroed, rig stopped, session cut. */
  hostCut(reason = 'host cut the session') {
    if (this.state !== 'live' && this.state !== 'paired') throw Error('Nothing live to cut from state: ' + this.state);
    this.input = { steer: 0, throttle: 0, brake: true };
    if (this.rig) { this.rig.stopped = true; this.rig.speed = 0; }
    this.cutReason = String(reason).slice(0, 120);
    this.state = 'cut';
    this.bus.emit('remote', { kind: 'cut', reason: this.cutReason });
    return this.debrief();
  }
  #autoCut(reason) {
    if (this.state !== 'live') return;
    this.cutReason = String(reason).slice(0, 120);
    this.state = 'cut';
    this.bus.emit('remote', { kind: 'cut', reason: this.cutReason });
  }
  /** Close the driving and take the debrief: the report card is the record. */
  debrief() {
    if (this.state !== 'live' && this.state !== 'cut' && this.state !== 'paired') throw Error('No session to debrief from state: ' + this.state);
    for (const stop of this.stops) if (!stop.done) this.decisions.push({ label: `stop: ${stop.label}`, ok: false, note: 'The stop was never reached.' });
    const rig = this.rig;
    const card = jobReport({
      system: 'remote-rig',
      title: `Remote rig session — ${this.guestName} driving`,
      district: 'west-bottoms',
      decisions: this.decisions,
      costs: rig ? [
        { label: 'Distance driven', amount: Math.round(rig.distance), unit: 'm (yard model)' },
        { label: 'Collisions', amount: rig.collision, unit: 'hits' },
        { label: 'Peak articulation', amount: Math.round(rig.maxArt), unit: 'degrees' },
        ...(this.cutReason ? [{ label: 'Session cut', amount: this.cutReason, unit: '' }] : []),
      ] : [],
      standingEntry: null,
      result: { encounters: this.encounters.length, stops: this.stops.map((s) => ({ id: s.id, done: s.done })) },
    });
    this.state = 'debrief';
    this.bus.emit('remote', { kind: 'debrief', band: card.band });
    return card;
  }
  finish() { const card = this.debrief(); this.close(); return card; }
  close() {
    if (this.token) this.desk.revoke(this.token);
    this.state = 'closed';
  }
  rigState() {
    if (!this.rig) return null;
    const r = this.rig;
    return { distance: Math.round(r.distance * 100) / 100, speed: Math.round(r.speed * 100) / 100, maxArt: Math.round(r.maxArt * 10) / 10, collision: r.collision, stopped: r.stopped };
  }
  /** Determinism evidence: the same input log replays to this same hash. */
  stateHash() {
    const parts = [JSON.stringify(this.rigState()), this.inputLog.length, this.encounters.map((e) => e.stop + ':' + e.kind).join(','), this.standing ? this.standing.journal.length : 0];
    return localHash(parts.join('|'));
  }
  log(meta = {}) { return this.telemetry.json({ game: 'kc3d-remote-drive', guest: this.guestName, ...meta }); }
}
