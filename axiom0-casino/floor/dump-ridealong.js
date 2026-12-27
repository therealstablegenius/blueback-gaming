// dump-ridealong.js — the dump truck out in the world: crew-driven runs and
// the Chamber ride-along (Howard, 2026-12-26 23:01 CST: "Dump truck should
// be out with crews doing jobs and taking ride along.")
//
// The truck is a working world asset: crewed by named citizens through the
// Citizen Link (see dump-sim.js musterCrew), running the City Works job
// loop, and carrying a guest seat on live jobs. This module holds:
//
//   WaypointDriver — P-steering transit between named points.
//   LanePark       — lane-frame parking controller (the course lanes are
//                    straight; a PD law on cross-track + heading parks the
//                    truck inside the turning-circle problem point pursuit
//                    cannot solve).
//   CrewDriver     — the citizen driver running a whole job hands-off, so a
//                    ride-along guest rides a real run end to end.
//   RideAlongSession — the Chamber experience lifecycle from the ticketed
//                    catalog: booked -> joined -> live -> debrief -> closed,
//                    with the play-credit session split (operator / guest /
//                    Chamber) from the sim's session record. Play credits
//                    only; the real-money rail stays gated shut and is not
//                    touched here.
//
// A guest can also be the operator: mode 'operator' hands the sim's
// controls to the caller while the guest rides the cab. Both modes are
// first-class; both end in the same debrief.

import { DumpSim, COURSE } from './dump-sim.js';
import { EventBus } from './simkit-core.js';
import { jobReport } from './kc3d-report.js';
import { assertDisplayName } from './kc3d-tickets.js';
import { ROUTES, SITE_DISTRICTS } from './kc3d-works.js';

const ZERO = Object.freeze({ steer: 0, throttle: 0, brake: false, bed: 0, gate: false, park: false });
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** Transit between waypoints at a cruise speed, one sim step per call. */
export class WaypointDriver {
  constructor(sim, points, { speed = 6.5, tol = 6 } = {}) {
    this.sim = sim; this.points = points.map((p) => [...p]); this.speed = speed; this.tol = tol;
    this.i = 0; this.done = false;
  }
  step() {
    if (this.done) return true;
    const t = this.sim.truck;
    const [tx, tz] = this.points[this.i];
    const dist = Math.hypot(tx - t.x, tz - t.z);
    if (dist < this.tol) {
      this.i++;
      if (this.i >= this.points.length) { this.done = true; this.sim.setControls({ ...ZERO, brake: true }); this.sim.stepN(1); }
      return this.done;
    }
    const desired = Math.atan2(tx - t.x, tz - t.z);
    const err = wrap(desired - t.yaw);
    const steer = clamp(err * 1.6, -1, 1);
    const target = Math.min(this.speed, Math.max(1.2, dist * 0.35));
    const throttle = t.speed < target ? 0.7 : 0;
    const brake = t.speed > target + 0.4;
    this.sim.setControls({ steer, throttle, brake, bed: 0, gate: false, park: false });
    this.sim.stepN(1);
    return false;
  }
}

/**
 * Park on a straight lane: stop at (tx, tz) travelling along approachYaw.
 * Lane-frame PD: cross-track and heading errors drive the steering; an
 * overshoot reverses back into the window with flipped heading gain.
 */
export class LanePark {
  constructor(sim, tx, tz, approachYaw, { tol = 1.8 } = {}) {
    this.sim = sim; this.tx = tx; this.tz = tz; this.yaw = approachYaw; this.tol = tol; this.done = false;
  }
  #frame() {
    const t = this.sim.truck, Y = this.yaw;
    const dx = t.x - this.tx, dz = t.z - this.tz;
    const remaining = -(dx * Math.sin(Y) + dz * Math.cos(Y)); // > 0: target still ahead
    const cross = dx * Math.cos(Y) - dz * Math.sin(Y);         // signed offset off the lane line
    return { remaining, cross, yawRel: wrap(t.yaw - Y) };
  }
  step() {
    if (this.done) return true;
    const t = this.sim.truck;
    const { remaining, cross, yawRel } = this.#frame();
    if (Math.abs(remaining) < this.tol && Math.abs(cross) < 3 && Math.abs(t.speed) < 0.3) {
      this.sim.setControls({ ...ZERO, brake: true }); this.sim.stepN(30);
      this.done = true; return true;
    }
    if (remaining < -this.tol) { // overshot: reverse back into the window
      const steer = clamp(-cross * 0.22 + yawRel * 1.35, -1, 1);
      this.sim.setControls({ steer, throttle: t.speed > -1.2 ? -0.5 : 0, brake: t.speed < -1.4, bed: 0, gate: false, park: false });
    } else {
      const steer = clamp(-cross * 0.22 - yawRel * 1.35, -1, 1);
      const target = clamp(remaining * 0.3, 0.2, 1.3);
      this.sim.setControls({ steer, throttle: t.speed < target ? 0.5 : 0, brake: t.speed > target + 0.25, bed: 0, gate: false, park: false });
    }
    this.sim.stepN(1);
    return false;
  }
}

/** The citizen driver runs a whole job: load, haul, park, dump, return. */
export class CrewDriver {
  constructor(sim) {
    this.sim = sim; this.stage = 'load'; this.driver = null; this.park = null; this.timer = 0; this.done = false;
  }
  step() {
    if (this.done) return true;
    const sim = this.sim, t = sim.truck;
    const idle = (n = 1) => { sim.stepN(n); };
    switch (this.stage) {
      case 'load':
        sim.setControls({ ...ZERO });
        if (sim.phase === 'loaded') this.stage = 'park-off';
        idle(); break;
      case 'park-off':
        sim.setControls({ ...ZERO, park: true }); idle(2);
        this.driver = new WaypointDriver(sim, COURSE.waypoints.map((w) => [w.x, w.z]), { speed: 6.5, tol: 6 });
        this.stage = 'out'; break;
      case 'out':
        if (this.driver.step()) { this.driver = new WaypointDriver(sim, [[58, 138]], { speed: 3, tol: 3 }); this.stage = 'approach'; }
        break;
      case 'approach':
        if (this.driver.step()) { this.park = new LanePark(sim, 58, 150, 0, { tol: 1.8 }); this.stage = 'park-zone'; }
        break;
      case 'park-zone':
        if (this.park.step()) { this.timer = 0; this.stage = 'settle'; }
        break;
      case 'settle': // stopped on the zone while the spotter takes their post
        sim.setControls({ ...ZERO, brake: true });
        if (++this.timer >= 150) this.stage = 'set-park';
        idle(); break;
      case 'set-park':
        sim.setControls({ ...ZERO, park: true }); idle(2); this.stage = 'gate'; break;
      case 'gate':
        sim.setControls({ ...ZERO, gate: true }); idle(2); this.stage = 'raise'; break;
      case 'raise':
        sim.setControls({ ...ZERO, bed: 1 });
        if (t.payloadKg <= 0 && sim.dumped) this.stage = 'lower';
        idle(); break;
      case 'lower':
        sim.setControls({ ...ZERO, bed: -1 });
        if (t.bedAngle <= 0) this.stage = 'gate-shut';
        idle(); break;
      case 'gate-shut':
        sim.setControls({ ...ZERO, gate: true }); idle(2); this.stage = 'park-off-2'; break;
      case 'park-off-2':
        sim.setControls({ ...ZERO, park: true }); idle(2);
        this.driver = new WaypointDriver(sim, [...COURSE.waypoints].reverse().map((w) => [w.x, w.z]), { speed: 6.5, tol: 6 });
        this.stage = 'back'; break;
      case 'back':
        if (this.driver.step()) { this.park = new LanePark(sim, 0, 6, Math.PI, { tol: 3 }); this.stage = 'park-pad'; }
        break;
      case 'park-pad':
        if (this.park.step()) { this.done = true; return true; }
        break;
      default:
        this.done = true; return true;
    }
    return false;
  }
}

/**
 * A ride-along on a live job — the dump truck's instance of the Chamber
 * catalog's ride-along experience. The guest pays play credits; the split
 * (operator / guest / Chamber) comes from the sim's own session record and
 * must sum to the price. The debrief is the ride-along report card: the
 * route run, the load hauled, the conduct at the site.
 */
export class RideAlongSession {
  constructor({ yard, standing = null, bus = null, guestName = 'Guest', guestCitizenId = null, mode = 'guest' } = {}) {
    if (!yard) throw new Error('RideAlongSession needs the works yard — the run is a works run.');
    this.guestName = assertDisplayName(guestName);
    this.guestCitizenId = guestCitizenId;
    this.mode = mode === 'operator' ? 'operator' : 'guest';
    this.yard = yard; this.state = 'booked'; this.driver = null; this.debriefCard = null;
    this.sim = new DumpSim({ yard, standing, bus: bus || new EventBus(), guestAboard: true });
  }
  /** Booked -> joined: the guest takes the seat and the job goes on the board. */
  join(spec) {
    if (this.state !== 'booked') return { ok: false, note: `Cannot join from ${this.state}.` };
    if (this.guestCitizenId) this.yard.citizens.register('dump-ridealong', this.guestCitizenId, 'ride-along guest');
    this.sim.musterCrew();
    const r = this.sim.startJob(spec);
    if (!r.ok) return r;
    this.spec = spec; this.state = 'joined';
    return { ok: true, crew: this.sim.crew };
  }
  /** Joined -> live: the run starts. In guest mode the crew drives. */
  start() {
    if (this.state !== 'joined') return { ok: false, note: `Cannot start from ${this.state}.` };
    this.state = 'live';
    if (this.mode === 'guest') this.driver = new CrewDriver(this.sim);
    return { ok: true, mode: this.mode };
  }
  /** Advance the run. Guest mode: the crew driver works. Operator mode: the caller drives this.sim. */
  advance(steps = 1) {
    if (this.state !== 'live') return { ok: false, note: `Not live (${this.state}).` };
    if (this.mode === 'guest') { for (let i = 0; i < steps && !this.driver.step(); i++); return { ok: true, done: this.driver.done }; }
    this.sim.stepN(steps);
    return { ok: true, done: this.sim.phase === 'done' };
  }
  /** Live -> debrief: close the shift into the works week and produce the ride-along card. */
  debrief() {
    if (this.state !== 'live') return { ok: false, note: `Cannot debrief from ${this.state}.` };
    const { card, result } = this.sim.finishShift();
    const sim = this.sim, route = (ROUTES[sim.job.siteId] || []).find((r) => r.id === sim.job.routeId);
    const conduct = [];
    conduct.push({ label: 'route run', ok: !!result?.completed, note: `${route ? route.label : sim.job.routeId} — ${route ? route.streets.join(' → ') : ''}.` });
    conduct.push({ label: 'load hauled', ok: sim.dumped, note: `${sim.job.materialId}, ${sim.plan.weighted} weighted units on the plan — ${sim.plan.verdict}` });
    const contacts = sim.journal.filter((j) => /contact/i.test(j.label)).length;
    conduct.push({ label: 'site conduct', ok: contacts === 0 && !sim.turnedAway && !sim.truck.settled, note: contacts ? `${contacts} contact(s) on the run.` : sim.turnedAway ? 'Turned away at the site window.' : sim.truck.settled ? 'The truck settled on the soft ground.' : 'Clean at the site: window kept, spotter honoured, load on the ground where it belongs.' });
    if (this.guestCitizenId && result) {
      this.yard.citizens.recordOutcome(this.guestCitizenId, {
        text: `Rode along on a City Works dump run to ${sim.job.siteId} — ${result.completed ? 'completed' : 'did not complete'}.`,
        standingDelta: 0, source: 'dump-ridealong',
      });
    }
    this.debriefCard = jobReport({
      system: 'dump-ridealong',
      title: `Ride-along — ${sim.job.site.name} with ${sim.crew ? `${sim.crew.driver.name} driving, ${sim.crew.spotter.name} on the ground` : 'the City Works crew'}`,
      district: SITE_DISTRICTS[sim.job.siteId],
      decisions: conduct,
      costs: [
        { label: 'Ride price (play credits)', amount: sim.session.price, unit: 'credits' },
        { label: 'Operator share (play credits)', amount: sim.session.split.operator, unit: 'credits' },
        { label: 'Guest share (play credits)', amount: sim.session.split.guest, unit: 'credits' },
        { label: 'Chamber share (play credits)', amount: sim.session.split.chamber, unit: 'credits' },
        { label: 'Distance ridden', amount: Math.round(sim.truck.distance), unit: 'm (course model)' },
      ],
      standingEntry: result?.standingEntry || null,
      result: { mode: this.mode, guest: this.guestName, session: sim.session, worksResult: result?.result || null, crew: sim.crew, crewTalk: sim.crewTalk },
    });
    this.state = 'debrief';
    return { ok: true, card: this.debriefCard, worksCard: card, result };
  }
  close() { if (this.state === 'debrief') this.state = 'closed'; return { ok: true, state: this.state }; }
}
