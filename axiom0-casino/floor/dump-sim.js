// DUMP TRUCK SIM — the City Works dump truck as a driveable simulator.
//
// Howard, 2026-12-26 22:47 CST: "i want the dump truck sim built and made
// functional — the full kit is there with rigging or use the rigging we
// already have." Built on the kit that exists: SimKit core (fixed stepper,
// EventBus, Telemetry, RigRegistry), the SimKit yard kinematics' steering
// and brake feel, the works yard's planLoad grading and DumpWeek, and the
// remote-drive session discipline (sequenced inputs, deterministic core,
// input log → state hash). It is NOT the CDL school and imports nothing
// from the school branch; it is not Truck It Up. It is the works truck,
// in the universe, and a completed sim shift IS a works run: the plan
// grade feeds in, DumpWeek wear accrues, standing is paid in the district
// served, and the shift closes on the shared job report card.
//
// PURE ACTION (Howard, 2026-12-26 22:51 CST): there is no quiz anywhere in
// this sim and no question is ever asked. Everything the player does is
// done to the truck — plan the load by placing it, drive, position, work
// the hydraulics, dump, come home. Checks are physical: the pre-shift
// walkaround is a set of stations you work at the truck, not a deck.
//
// GRADE LADDER (sims program): Grade 1 Operable → Grade 2 Systems →
// Grade 3 Fidelity → Grade 4 Aerospace spec, each grade proven by numeric
// tolerance tests. This build is Grade 1 in full (a full shift drives end
// to end) and Grade 2 in the systems it honestly reaches: the interlock
// pair, bed hydraulics with real mass transfer, load-dependent braking,
// site rules enforced on the ground, and the DumpWeek wear/inspection
// hold. The rig registers with its grade noted (registerDumpRig).
// Canonical spec: goals/blueback-gaming-casino/files/aerospace-grade-spec.md
// — grade claims here are recorded in the ladder's terms pending a final
// conformance read of that document.
//
// IN-GAME ECONOMY (Howard, 2026-12-26 22:52 CST): a shift is a priced
// session in PLAY CREDITS, accounted in the session record and on the
// report card with the operator / guest / Chamber split — the same
// shapes as kc3d-tickets / kc3d-works. Play credits only; real-money
// sales stay behind the box office gate, untouched here. Sponsor signage
// slots ride on the truck as registry data: draft inventory only,
// nothing sold, nothing named.
//
// Loads, masses, rates and wear are classroom abstractions inside the
// fiction. No real payload, capacity, hydraulic or maintenance guidance
// is given or implied.
import { EventBus, Telemetry, RigRegistry, fixedStepper, CONFIG } from './simkit-core.js';
import { planLoad, SITES, MATERIALS } from './simkit-dump.js';
import { ROUTES, SITE_DISTRICTS, YARD } from './kc3d-works.js';
import { jobReport } from './kc3d-report.js';
import { localHash } from './kc3d-tickets.js';
import { soul, line } from './kc-souls.js';

export const DUMP_SIM_SCHEMA = 'blueback-simkit-1';
export const DUMP_DISCLAIMER = 'Fictional dump truck simulator. Masses, hydraulics, rates and wear are classroom abstractions inside the game; earnings and prices are play credits. No real payload, capacity, or operating guidance is given or implied.';

// ---- grade ladder -------------------------------------------------------
export const GRADE_LADDER = Object.freeze(['Grade 1 — Operable', 'Grade 2 — Systems', 'Grade 3 — Fidelity', 'Grade 4 — Aerospace spec']);
export const SIM_GRADE = Object.freeze({
  reached: 2,
  label: GRADE_LADDER[1],
  basis: 'Grade 1 proven end to end (full driven shift completes and records as a works run). Grade 2 proven in: the interlock pair, bed hydraulics with mass transfer, load-dependent braking, site rules on the ground, DumpWeek wear and inspection hold. Grade claims recorded in ladder terms; canonical spec conformance pending.',
});

// ---- the truck ----------------------------------------------------------
export const DUMP_RIG_ID = 'dump-single';
// Geometry in metres, nose +Z like the fleet rig layouts in simkit-rig.js.
export const DUMP_LAYOUT = Object.freeze({ nose: 5.3, rear: -4.1, length: 9.4, center: 0.6, width: 2.6, wheelbase: 5.5 });
export const TARE_KG = 8200;                 // fictional tare mass
export const KG_PER_UNIT = 900;              // fictional mass per planned unit
export const CAPACITY_WEIGHTED = 14;         // planLoad weighted units the bed is rated for, in-fiction
export const CRAWL = 0.6;                    // m/s — the bed may only move at or under this speed
export const CREEP = 0.8;                    // m/s — with the bed up, the truck cannot be driven faster than this
export const MAX_BED_ANGLE = 0.85;           // radians ≈ 49°
export const DISCHARGE_ANGLE = 0.58;         // radians — past this, a load with the gate open actually leaves
export const RAISE_RATE = 0.30;              // rad/s
export const LOWER_RATE = 0.38;              // rad/s

/** Sponsor signage slots on the truck: registry data, draft inventory only. */
export const SIGNAGE_SLOTS = Object.freeze([
  Object.freeze({ id: 'door-left', surface: 'cab door, left', status: 'draft-inventory', sponsor: null }),
  Object.freeze({ id: 'door-right', surface: 'cab door, right', status: 'draft-inventory', sponsor: null }),
  Object.freeze({ id: 'bed-left', surface: 'dump bed side, left', status: 'draft-inventory', sponsor: null }),
  Object.freeze({ id: 'bed-right', surface: 'dump bed side, right', status: 'draft-inventory', sponsor: null }),
  Object.freeze({ id: 'tailgate', surface: 'tailgate face', status: 'draft-inventory', sponsor: null }),
]);

/** A fresh truck at the yard, parked on the load pad, bed down, gate shut. */
export function dumpTruckStart() {
  return {
    x: 0, z: 4, yaw: 0, speed: 0, steer: 0,
    bedAngle: 0, gateOpen: false, parking: true,
    payloadKg: 0, loadCentrePos: 0.5, listDeg: 0,
    surface: 'firm', settled: false, distance: 0,
  };
}

/**
 * Register the dump truck in a RigRegistry, in the same manifest shape as
 * the remote-drive rigs — stations for the checklists and the remote
 * sessions to come, the grade the sim has honestly reached, and the
 * signage draft inventory riding as data.
 */
export function registerDumpRig(registry = new RigRegistry()) {
  registry.register(DUMP_RIG_ID, Object.freeze({
    kind: 'dump-single',
    label: 'City Works dump truck — single rigid, tipping bed',
    grade: SIM_GRADE.label,
    layout() { return DUMP_LAYOUT; },
    stations() {
      return Object.freeze([
        Object.freeze({ id: 'cab', z: 4.4 }),
        Object.freeze({ id: 'bed', z: 0.2 }),
        Object.freeze({ id: 'gate', z: DUMP_LAYOUT.rear }),
      ]);
    },
    signage() { return SIGNAGE_SLOTS; },
    build() { return dumpTruckStart(); },
  }));
  return registry;
}

// ---- the ground ---------------------------------------------------------
// One physical course out of the West Bottoms yard serves all three
// fictional sites; the job you take decides the window, the rules and the
// district that judges you. Waypoints are the road the haul runs.
export const COURSE = Object.freeze({
  bounds: Object.freeze({ x: [-40, 100], z: [-30, 185] }),
  yardPad: Object.freeze({ x: [-16, 16], z: [-14, 20] }),
  loadZone: Object.freeze({ x: [-5, 5], z: [-2, 10] }),
  waypoints: Object.freeze([
    Object.freeze({ id: 'yard-gate', x: 0, z: 26 }),
    Object.freeze({ id: 'ninth-climb', x: 0, z: 62 }),
    Object.freeze({ id: 'east-bend', x: 24, z: 88 }),
    Object.freeze({ id: 'site-approach', x: 52, z: 92 }),
    Object.freeze({ id: 'site-gate', x: 58, z: 122 }),
  ]),
  sitePad: Object.freeze({ x: [40, 76], z: [128, 172] }),
  siteCentre: Object.freeze({ x: 58, z: 150 }),
  dumpZone: Object.freeze({ x: [52, 64], z: [142, 158] }),
  dumpHeading: 0, dumpHeadingTol: 0.4,
  softPatch: Object.freeze({ x: [50, 66], z: [104, 120] }), // the river-pad approach, on the site lane
  spotterPost: Object.freeze({ x: 66.5, z: 150 }),
  barriers: Object.freeze([
    Object.freeze({ id: 'yard-west', x: [-16, -8], z: [18, 20] }),
    Object.freeze({ id: 'yard-east', x: [8, 16], z: [18, 20] }),
    Object.freeze({ id: 'site-west', x: [40, 48], z: [146, 154] }),
  ]),
});
const inRect = (x, z, r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- in-game economy ----------------------------------------------------
// A shift is a priced session in play credits. The split is accounted in
// the session record and printed on the report card: the operator who
// runs the shift, a guest share that accrues only when a guest is aboard
// (ride-along sessions), and the Afrosphere Chamber of Commerce as host
// of record. Play credits only — no real-money path exists in this file.
export const SHIFT_TARIFF = Object.freeze({ 'depot': 40, 'north-yard': 55, 'river-pad': 65 }); // play credits
export const SESSION_SPLIT = Object.freeze({ operator: 0.70, guest: 0.10, chamber: 0.20 });
export function sessionRecord({ siteId, guestAboard = false } = {}) {
  const price = SHIFT_TARIFF[siteId] || 0;
  const operator = Math.floor(price * SESSION_SPLIT.operator);
  const guest = guestAboard ? Math.floor(price * SESSION_SPLIT.guest) : 0;
  const chamber = price - operator - guest; // rounding remainder rests with the host of record
  return {
    schema: 'blueback-dump-session-1', currency: 'play-credits', site: siteId, price,
    split: { operator, guest, chamber },
    guestAboard: !!guestAboard,
    note: guestAboard ? 'Split accounted: operator, guest aboard, Chamber.' : 'Split accounted: operator and Chamber; no guest aboard, so no guest share accrued.',
  };
}

// ---- narration ----------------------------------------------------------
// Written job lines, surfaced as data for the standard narration path
// (Ziggy narrates the written parts). Text only — no audio is generated
// or implied here.
export const DUMP_SIM_LINES = Object.freeze([
  Object.freeze({ id: 'brief-yard', when: 'job-start', narrate: 'ziggy', text: 'City Works Yard, West Bottoms. The truck is on the pad, the bed is down, and the day is yours to drive.' }),
  Object.freeze({ id: 'loaded', when: 'load-complete', narrate: 'ziggy', text: 'Loaded. Feel her settle — that weight is real now, in the brakes and in the wheel.' }),
  Object.freeze({ id: 'gate-out', when: 'leave-yard', narrate: 'ziggy', text: 'Out the gate and up Ninth. The site is keeping a window, and the window is keeping you.' }),
  Object.freeze({ id: 'spotter-ready', when: 'spotter-signal', narrate: 'ziggy', text: 'Your spotter has eyes on the bed and a hand in the air. You may raise when you are ready.' }),
  Object.freeze({ id: 'dumping', when: 'discharge', narrate: 'ziggy', text: 'There she goes. Watch the load walk to the gate — and watch what it does to the truck as it leaves.' }),
  Object.freeze({ id: 'home', when: 'return-yard', narrate: 'ziggy', text: 'Home, bed down, gate shut. End the shift and take your card — the city remembers the work.' }),
]);

const DT = CONFIG.fixedDt;

/**
 * One dump truck shift, driven. Construct with the works yard attached
 * (the KC3DSimKit hub's yard) and a completed shift records as a works
 * run; construct bare and the physics, interlocks and site rules all run
 * the same, with the report card carrying no works record.
 */
export class DumpSim {
  constructor({ yard = null, standing = null, bus = new EventBus(), guestAboard = false } = {}) {
    this.yard = yard; this.standing = standing || (yard ? yard.standing : null); this.bus = bus;
    this.telemetry = new Telemetry(bus);
    this.guestAboard = !!guestAboard;
    this.truck = dumpTruckStart();
    this.controls = { steer: 0, throttle: 0, brake: false, bed: 0, gate: false, park: false };
    this.inputLog = [{ n: 0, key: JSON.stringify(this.controls), c: { ...this.controls } }];
    this.stepCount = 0;
    this.job = null; this.plan = null; this.session = null;
    this.phase = 'idle'; // idle → brief → loading → loaded → haul → site → dumped → return → done
    this.clock = 7; this.driveSeconds = 0;
    this.loadProgress = 0; this.spotterWait = 0; this.spotterReady = false;
    this.arrivalJudged = false; this.turnedAway = false; this.abortedRaise = false;
    this.dumped = false; this.gateCheckDone = false; this.holdMessage = '';
    this.collisions = 0; this.contacts = new Set();
    this.journal = []; this.result = null; this.card = null;
    this.crew = null; this.crewTalk = [];
    this.stepper = fixedStepper((dt) => this.#step(dt));
  }

  // ---- the crew -----------------------------------------------------------
  /**
   * The truck runs crewed (Howard, 2026-12-26 23:01 CST): a named citizen
   * driver and a named citizen spotter/ground hand, drawn through the
   * Citizen Link — the works yard's own muster, registered again on the
   * sim's roll so the same citizens can be met at the barbershop, the
   * courthouse, anywhere the city keeps them. They talk in wake-on-talk
   * scripted lines (labelled scripted, never passed off as a live mind),
   * and they keep the job in memory when it closes.
   */
  musterCrew(seed = 11) {
    if (!this.yard) return null;
    if (!this.yard.crewIds.length) this.yard.musterCrew(seed);
    const [driverId, spotterId] = this.yard.crewIds;
    this.yard.citizens.register('dump-sim', driverId, 'driver');
    this.yard.citizens.register('dump-sim', spotterId, 'spotter');
    const dp = this.yard.citizens.profile(driverId), sp = this.yard.citizens.profile(spotterId);
    this.crew = { driver: { id: driverId, name: dp.name }, spotter: { id: spotterId, name: sp.name } };
    return this.crew;
  }
  /** A crew member speaks: a scripted wake-on-talk line, labelled as such. */
  #talk(speaker, when) {
    if (!this.crew || !this.yard) return;
    const c = this.crew[speaker]; if (!c) return;
    const text = line(soul(c.id), 'work', false, this.yard.citizens.memory.of(c.id));
    const entry = { speaker, citizen: c.id, name: c.name, text, scripted: true, when };
    this.crewTalk.push(entry);
    this.bus.emit('crew', entry);
  }

  // ---- job setup --------------------------------------------------------
  /**
   * Take a job. The plan is graded by the works yard's own planLoad
   * before a wheel turns; an open defect in the week holds the truck at
   * the yard, exactly as the yard holds every job.
   */
  startJob({ siteId, materialId, units, routeId, departHour = 7 } = {}) {
    if (this.yard && this.yard.week.defects.length) {
      return { ok: false, result: 'hold', reason: 'Open defect(s): ' + this.yard.week.defects.map((d) => d.system).join(', ') + '. The truck does not roll on a known defect — book the maintenance day.' };
    }
    const routes = ROUTES[siteId]; if (!routes) return { ok: false, note: 'Unknown fictional site.' };
    const route = routes.find((r) => r.id === routeId) || routes[0];
    const plan = this.yard ? this.yard.plan(materialId, units) : planLoad(materialId, units);
    if (!plan.ok) return plan;
    const site = SITES.find((s) => s.id === siteId);
    this.job = { siteId, materialId, units: [...units], routeId: route.id, route, departHour, site };
    this.plan = { ...plan, overload: plan.weighted > CAPACITY_WEIGHTED };
    this.session = sessionRecord({ siteId, guestAboard: this.guestAboard });
    this.clock = departHour; this.phase = 'brief'; this.driveSeconds = 0;
    this.journal = [{
      label: `load plan: ${plan.material}, ${plan.total} units (${plan.weighted} weighted)`,
      ok: plan.balance <= 0.4 && !this.plan.overload,
      note: plan.verdict + (this.plan.overload ? ` Over the bed's in-fiction rating of ${CAPACITY_WEIGHTED} weighted units — she will pull and stop like it.` : ''),
    }];
    this.bus.emit('dump', { kind: 'job', site: siteId, route: route.id });
    return { ok: true, plan: this.plan, session: this.session };
  }

  /** Crew spotter present: the yard's mustered crew, driver + spotter. */
  get spotterPresent() { return this.yard ? this.yard.crewIds.length >= 2 : true; }

  // ---- input ------------------------------------------------------------
  /**
   * Set the current control state. Controls are the physical kind only:
   * steer, throttle, brake, the bed lever (-1 lower / 0 hold / +1 raise),
   * and two edge actions — gate toggle and parking toggle — consumed by
   * the next step. Every change is written to the input log; the log
   * replays to the same state, hash for hash.
   */
  setControls(c = {}) {
    const next = {
      steer: clamp(Number.isFinite(c.steer) ? c.steer : this.controls.steer, -1, 1),
      throttle: clamp(Number.isFinite(c.throttle) ? c.throttle : this.controls.throttle, -1, 1),
      brake: c.brake !== undefined ? !!c.brake : this.controls.brake,
      bed: clamp(Number.isFinite(c.bed) ? c.bed : this.controls.bed, -1, 1),
      gate: !!c.gate, park: !!c.park,
    };
    const key = JSON.stringify(next);
    const last = this.inputLog[this.inputLog.length - 1];
    if (!last || last.key !== key) this.inputLog.push({ n: 0, key, c: { ...next } });
    this.controls = next;
    return this.controls;
  }

  /** Advance real seconds through the fixed stepper. Returns steps run. */
  advance(elapsed) { return this.stepper(elapsed); }
  /** Advance exactly n fixed steps (the harness path). */
  stepN(n) { let ran = 0; for (let i = 0; i < n; i++) { this.#step(DT); ran++; } return ran; }

  // ---- the fixed step ---------------------------------------------------
  #step(dt) {
    if (this.phase === 'idle' || this.phase === 'done') return;
    this.stepCount++;
    const lastEntry = this.inputLog[this.inputLog.length - 1];
    if (lastEntry) lastEntry.n++;
    const t = this.truck, c = this.controls;
    const hold = [];
    // Edge actions first: parking and gate are things you do to the truck.
    if (c.park) {
      if (!t.parking && t.bedAngle > 0.02) hold.push('Parking hold refused: lower and secure the bed first.');
      else if (!t.parking && Math.abs(t.speed) > 0.15) hold.push('Parking hold refused: bring her to rest first.');
      else { t.parking = !t.parking; this.bus.emit('dump', { kind: t.parking ? 'park-on' : 'park-off' }); }
      c.park = false;
    }
    if (c.gate) {
      t.gateOpen = !t.gateOpen;
      this.bus.emit('dump', { kind: t.gateOpen ? 'gate-open' : 'gate-shut' });
      c.gate = false;
    }
    // Loading: on the pad, parked and stopped, the load comes aboard.
    if (this.phase === 'brief' && this.#inRect(t, COURSE.loadZone) && t.parking && Math.abs(t.speed) < 0.05) this.phase = 'loading';
    if (this.phase === 'loading') {
      if (this.#inRect(t, COURSE.loadZone) && t.parking && Math.abs(t.speed) < 0.05) {
        this.loadProgress = Math.min(1, this.loadProgress + dt / 3);
        t.payloadKg = Math.round(this.plan.weighted * KG_PER_UNIT * this.loadProgress);
        t.loadCentrePos = this.plan.centre / 2;
        if (this.loadProgress >= 1) {
          this.phase = 'loaded';
          this.journal.push({ label: 'load aboard', ok: true, note: `${this.plan.weighted} weighted units on the bed; centre ${this.plan.centre}, balance ${this.plan.balance}.` });
          this.bus.emit('dump', { kind: 'loaded', line: 'loaded' });
          this.#talk('driver', 'loaded');
        }
      }
    }
    // The clock runs while the shift is on the road: a par drive arrives
    // at depart + route.hours, so dawdling costs window and rushing buys it.
    const onRoad = ['loaded', 'haul', 'site', 'dumped', 'return'].includes(this.phase);
    if (onRoad && (Math.abs(t.speed) > 0.05 || this.phase !== 'loaded')) {
      this.clock += dt * (this.job.route.hours / 55);
      this.driveSeconds += dt;
    }
    if (this.phase === 'loaded' && !this.#inRect(t, COURSE.yardPad)) { this.phase = 'haul'; this.bus.emit('dump', { kind: 'depart', line: 'gate-out' }); }

    // ---- bed hydraulics and the load that leaves ----
    const wantRaise = c.bed > 0, wantLower = c.bed < 0;
    if (wantRaise) {
      if (Math.abs(t.speed) > CRAWL) hold.push(`Hoist refused: the bed does not move above a crawl (${CRAWL} m/s). Stop her first.`);
      else if (this.job && this.job.siteId === 'north-yard' && this.#inRect(t, COURSE.dumpZone) && !this.spotterReady) hold.push('Hoist refused: your spotter has not signalled. Hold in the zone and let them take their post.');
      else {
        t.bedAngle = Math.min(MAX_BED_ANGLE, t.bedAngle + RAISE_RATE * dt);
        // River Pad: soft ground and a badly distributed load — the
        // spotter aborts the raise partway, and the load stays aboard.
        if (this.job && this.job.siteId === 'river-pad' && this.plan.balance > 0.4 && t.bedAngle >= 0.3 && !this.abortedRaise && this.#inRect(t, COURSE.dumpZone)) {
          this.abortedRaise = true;
          this.journal.push({ label: 'raise at River Pad', ok: false, note: 'Soft ground plus a badly distributed load: the spotter aborted the raise and the load came back down.' });
          this.bus.emit('dump', { kind: 'raise-aborted' });
        }
      }
    }
    if (wantLower || this.abortedRaise) t.bedAngle = Math.max(0, t.bedAngle - LOWER_RATE * dt);
    if (this.abortedRaise && t.bedAngle <= 0) this.abortedRaise = false; // the bed is down; the refusal is spent
    // Discharge: past the discharge angle, gate open, on the marked zone —
    // the load walks out and the truck gets lighter in the hands.
    if (t.bedAngle >= DISCHARGE_ANGLE && t.gateOpen && t.payloadKg > 0) {
      if (this.#inRect(t, COURSE.dumpZone)) {
        const rate = 0.5 * clamp((t.bedAngle - DISCHARGE_ANGLE) / (MAX_BED_ANGLE - DISCHARGE_ANGLE), 0.15, 1);
        const out = Math.min(t.payloadKg, t.payloadKg * rate * dt + 4 * dt);
        t.payloadKg = Math.round((t.payloadKg - out) * 10) / 10;
        t.loadCentrePos += (1 - t.loadCentrePos) * dt * 0.9; // the load walks to the gate as it leaves
        if (!this.dumped) { this.bus.emit('dump', { kind: 'discharge', line: 'dumping' }); this.#talk('spotter', 'discharge'); }
        if (t.payloadKg <= 0.5) {
          t.payloadKg = 0; this.dumped = true;
          if (this.phase === 'site') this.phase = 'dumped';
          this.journal.push({ label: 'dumped on the zone', ok: true, note: 'The load left on the marked ground, inside the rules of the site.' });
          this.bus.emit('dump', { kind: 'dumped' });
        }
      } else {
        hold.push('The load will not release outside the marked dump zone — no ground is cleared for it there.');
      }
    }
    t.listDeg = Math.round((this.plan ? (this.plan.centre - 1) : 0) * 9 * (t.bedAngle / MAX_BED_ANGLE) * 10) / 10;

    // ---- driving ----
    const loadKg = t.payloadKg;
    const loadFactor = clamp(loadKg / (CAPACITY_WEIGHTED * KG_PER_UNIT), 0, 1.3);
    const inSoft = this.job && this.job.siteId === 'river-pad' && inRect(t.x, t.z, COURSE.softPatch);
    t.surface = inSoft ? 'soft' : 'firm';
    let vmax = 11.2 - 2.6 * loadFactor;
    if (inSoft) vmax = Math.min(vmax, 4.2);
    if (t.bedAngle > 0.02) vmax = Math.min(vmax, CREEP); // bed up: a creep, never a drive
    if (t.parking || t.settled) vmax = 0;
    t.steer += (clamp(c.steer, -1, 1) * 0.42 - t.steer) * Math.min(1, dt * 6);
    let speed = t.speed;
    const accel = (c.throttle * 2.3) / (1 + 0.55 * loadFactor);
    speed += accel * dt;
    if (c.brake) {
      const decel = 5.5 / (1 + 0.9 * loadFactor); // the measured lesson of the sim: weight is stopping distance
      speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - decel * dt);
    }
    speed *= Math.exp(-dt * (inSoft ? 0.35 : 0.15));
    if (speed > vmax) speed = Math.max(vmax, speed - 6 * dt * Math.max(1, speed - vmax));
    speed = clamp(speed, -2.6, 11.2);
    if (!c.throttle && !c.brake && Math.abs(speed) < 0.06) speed = 0;
    if (t.parking || t.settled) speed = 0;
    t.speed = speed;
    t.yaw = wrap(t.yaw + Math.tan(t.steer) * t.speed / DUMP_LAYOUT.wheelbase * dt);
    t.x += Math.sin(t.yaw) * t.speed * dt;
    t.z += Math.cos(t.yaw) * t.speed * dt;
    t.distance += Math.abs(t.speed * dt);
    t.x = clamp(t.x, ...COURSE.bounds.x); t.z = clamp(t.z, ...COURSE.bounds.z);
    // Barriers: a contact stops the truck dead and is counted once per touch.
    for (const b of COURSE.barriers) {
      const inside = inRect(t.x, t.z, { x: [b.x[0] - 1.7, b.x[1] + 1.7], z: [b.z[0] - 1.7, b.z[1] + 1.7] });
      if (inside && !this.contacts.has(b.id)) {
        this.contacts.add(b.id); this.collisions++; t.speed = 0;
        hold.push(`Contact with ${b.id} — the truck is stopped. Back clear and carry on.`);
        this.bus.emit('dump', { kind: 'contact', barrier: b.id });
        this.#talk('driver', 'contact');
      } else if (!inside) this.contacts.delete(b.id);
    }
    // Soft ground judges the crossing: fast and badly loaded settles her.
    if (inSoft && !t.settled && this.plan && this.plan.balance > 0.4 && Math.abs(t.speed) > 2.5) {
      this.settleProgress = (this.settleProgress || 0) + dt * 0.6;
      if (this.settleProgress >= 1) {
        t.settled = true; t.speed = 0;
        this.journal.push({ label: 'crossing the soft ground', ok: false, note: 'She settled on the soft patch — badly distributed weight at speed. The tow is a story the block will tell.' });
        this.bus.emit('dump', { kind: 'settled' });
      }
    } else if (!inSoft) this.settleProgress = 0;

    // ---- the site's own judgments ----
    const distSite = Math.hypot(t.x - COURSE.siteCentre.x, t.z - COURSE.siteCentre.z);
    if ((this.phase === 'haul') && distSite < 26) {
      this.phase = 'site';
      if (!this.arrivalJudged) {
        this.arrivalJudged = true;
        const [open, close] = this.job.site.window;
        const inside = this.clock >= open && this.clock <= close;
        this.turnedAway = !inside;
        this.journal.push({
          label: `arrival at ${this.job.site.name}`,
          ok: inside,
          note: inside ? `On the ground at ${this.clock.toFixed(1)} — inside the window (${open}:00–${close}:00).` : `On the ground at ${this.clock.toFixed(1)} — outside the window (${open}:00–${close}:00). Turned away at the gate.`,
        });
        this.bus.emit('dump', { kind: 'arrival', inside });
      }
    }
    // Positioning and the spotter: stopped on the zone, on the heading.
    const inZone = this.#inRect(t, COURSE.dumpZone);
    const headingOk = Math.abs(wrap(t.yaw - COURSE.dumpHeading)) <= COURSE.dumpHeadingTol;
    if (this.phase === 'site' && inZone && Math.abs(t.speed) < 0.05 && headingOk && !this.turnedAway) {
      this.spotterWait += dt;
      if (this.spotterWait >= 2 && !this.spotterReady && this.spotterPresent) {
        this.spotterReady = true;
        this.journal.push({ label: 'spotter signal', ok: true, note: 'Stopped on the zone, on the heading; the spotter took their post and signalled.' });
        this.bus.emit('dump', { kind: 'spotter-ready', line: 'spotter-ready' });
        this.#talk('spotter', 'spotter-signal');
      }
    } else if (!inZone) { this.spotterWait = 0; }
    // Depot gate rule: body-down at the gate, both directions.
    if (this.dumped && !this.gateCheckDone && distSite >= 26 && this.job && this.job.siteId === 'depot') {
      this.gateCheckDone = true;
      const down = t.bedAngle <= 0.02;
      this.journal.push({ label: 'body-down check at the depot gate', ok: down, note: down ? 'Bed down at the gate, as the depot asks.' : 'Through the gate with the bed still up — the depot rule is body-down, both directions.' });
      if (this.phase === 'dumped') this.phase = 'return';
    } else if (this.dumped && this.phase === 'dumped' && distSite >= 26) this.phase = 'return';
    // Home: back on the yard pad, empty, bed down, and STOPPED — rolling
    // across the pad line at speed is arriving, not parking.
    if ((this.phase === 'return' || this.phase === 'dumped') && this.#inRect(t, COURSE.yardPad) && t.payloadKg === 0 && t.bedAngle <= 0.02 && Math.abs(t.speed) < 0.3) {
      this.phase = 'done';
      this.journal.push({ label: 'returned to the yard', ok: true, note: 'On the pad, empty, bed down, gate shut.' });
      this.bus.emit('dump', { kind: 'home', line: 'home' });
      this.#talk('driver', 'home');
    }
    this.holdMessage = hold[0] || '';
    if (this.holdMessage) this.bus.emit('dump', { kind: 'hold', message: this.holdMessage });
  }

  #inRect(t, r) { return inRect(t.x, t.z, r); }

  // ---- closing the shift --------------------------------------------------
  /**
   * End the shift. If the works yard is attached, the driven run records
   * through it — plan grade, actual arrival hour, DumpWeek wear, standing
   * in the district served — and the report card is the shared one. A
   * load that never got dumped is reported to the yard as the failure it
   * is (failedNote), so the book follows the ground.
   */
  finishShift() {
    if (!this.job) return { ok: false, note: 'No job on the board.' };
    if (this.card) return { ok: true, card: this.card, result: this.result };
    const t = this.truck;
    if (this.collisions) this.journal.push({ label: 'contacts on the run', ok: false, note: `${this.collisions} contact(s) with the yard furniture — each one stopped the truck and is counted here.` });
    let standingEntry = null, weekResult = null;
    if (this.yard) {
      const failedNote = t.settled ? 'The driven truck settled on the soft ground and never delivered.'
        : this.turnedAway ? undefined // the week's own window judgment already fails it, on the same hour
        : !this.dumped ? 'The driven shift ended with the load still aboard — it never reached the ground at the site.'
        : undefined;
      const r = this.yard.runJob({
        siteId: this.job.siteId, materialId: this.job.materialId, units: this.job.units,
        routeId: this.job.routeId, departHour: this.job.departHour,
        arriveHour: this.clock, failedNote,
      });
      if (r.ok) { weekResult = r; standingEntry = r.standingEntry || null; this.result = r; }
      // The crew keeps the job (Howard, 2026-12-26 23:01 CST). The driver
      // remembers the run as it went — rough contacts included; the
      // spotter remembers the guest who rode along.
      if (r.ok && this.crew) {
        this.yard.citizens.recordOutcome(this.crew.driver.id, {
          text: `Drove the dump shift to ${this.job.siteId} — ${r.completed ? 'completed' : 'did not complete'}.${this.collisions ? ` Remembers ${this.collisions} rough contact${this.collisions === 1 ? '' : 's'} on the run.` : ' A clean run, start to finish.'}`,
          standingDelta: 0, source: 'dump-sim',
        });
        this.yard.citizens.recordOutcome(this.crew.spotter.id, {
          text: `Spotted the dump shift at ${this.job.siteId} — ${r.completed ? 'completed' : 'did not complete'}.${this.guestAboard ? ' Remembers the guest who rode along.' : ''}`,
          standingDelta: 0, source: 'dump-sim',
        });
      }
    }
    const card = jobReport({
      system: 'works-yard',
      title: `Driven shift — ${this.job.site.name} out of the ${YARD.name}`,
      district: SITE_DISTRICTS[this.job.siteId],
      decisions: this.journal,
      costs: [
        { label: 'Session price (play credits)', amount: this.session.price, unit: 'credits' },
        { label: 'Operator share (play credits)', amount: this.session.split.operator, unit: 'credits' },
        { label: 'Guest share (play credits)', amount: this.session.split.guest, unit: 'credits' },
        { label: 'Chamber share (play credits)', amount: this.session.split.chamber, unit: 'credits' },
        { label: 'Distance driven', amount: Math.round(t.distance), unit: 'm (course model)' },
        { label: 'Drive time', amount: Math.round(this.driveSeconds), unit: 's' },
        { label: 'Peak bed list', amount: Math.abs(this.plan.centre - 1) > 0 ? `${Math.round(Math.abs(this.plan.centre - 1) * 9 * 10) / 10}° at full raise (plan)` : '0°', unit: '' },
        ...(weekResult ? [{ label: 'Works earnings (play money)', amount: (weekResult.pay || 0) / 100, unit: 'play dollars' }] : []),
      ],
      standingEntry,
      result: weekResult ? { result: weekResult.result, arriveHour: weekResult.arriveHour, session: this.session, crew: this.crew, simGrade: SIM_GRADE } : { session: this.session, crew: this.crew, simGrade: SIM_GRADE },
    });
    this.card = card;
    this.bus.emit('dump', { kind: 'card', band: card.band });
    return { ok: true, card, result: this.result };
  }

  /** Determinism evidence: the same input log replays to this same hash. */
  stateHash() {
    const t = this.truck;
    const parts = [
      Math.round(t.x * 1000), Math.round(t.z * 1000), Math.round(t.yaw * 10000), Math.round(t.speed * 1000),
      Math.round(t.bedAngle * 10000), t.payloadKg, t.gateOpen ? 1 : 0, t.parking ? 1 : 0,
      this.phase, Math.round(this.clock * 10000), this.collisions, this.journal.length, this.inputLog.length,
    ];
    return localHash(parts.join('|'));
  }

  /** Replay a recorded input log (RLE control runs) against a fresh sim. */
  static replay(jobSpec, inputLog, opts = {}) {
    const sim = new DumpSim(opts);
    if (jobSpec) sim.startJob(jobSpec);
    for (const run of inputLog) { sim.setControls(run.c); sim.stepN(run.n); }
    return sim;
  }

  /** SimKit telemetry snapshot — local only, no personal data. */
  log(meta = {}) { return this.telemetry.json({ game: 'dump-sim', grade: SIM_GRADE.label, ...meta }); }
}

export { SITES, MATERIALS, ROUTES, SITE_DISTRICTS, YARD };

/**
 * The day's run, already on (Howard, 2026-12-26 23:01 CST): the truck is
 * not waiting at the yard as an exhibit — it is out with its crew working
 * the City Works loop. joinTodaysRun picks the day's job from the rota by
 * seed, musters the crew through the citizen link, and starts the shift:
 * the player joins the crew on the run. Deterministic — the same seed is
 * the same day's run.
 */
export const TODAYS_ROTA = Object.freeze([
  Object.freeze({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 }),
  Object.freeze({ siteId: 'north-yard', materialId: 'gravel', units: [4, 4, 4], routeId: 'independence-direct', departHour: 7.5 }),
  Object.freeze({ siteId: 'river-pad', materialId: 'soil', units: [4, 4, 4], routeId: 'grand-north', departHour: 10 }),
]);

export function joinTodaysRun({ yard = null, standing = null, bus = null, seed = 1, guestAboard = false } = {}) {
  const sim = new DumpSim({ yard, standing, bus: bus || new EventBus(), guestAboard });
  const spec = TODAYS_ROTA[Math.abs(Math.floor(seed)) % TODAYS_ROTA.length];
  sim.musterCrew(seed);
  const started = sim.startJob(spec);
  return { sim, spec, started };
}
