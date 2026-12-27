// DISCOVERY FLIGHT — WHEELER DOWNTOWN AIRPORT (KMKC).
// The classic intro flight, run as an Afrosphere Chamber of Commerce
// experience on the ride-along pattern: a citizen pilot flies a guest
// out of Wheeler on a scenic circuit of the Kansas City the universe
// already carries — downtown, the riverfront, the stadiums district,
// the Truth Ave corridor from the air — and brings her home.
// Two first-class modes:
//   GUEST — ride along. The pilot works the walkaround, flies the
//     circuit, talks the whole way; the guest gets the views, the
//     chatter, a debrief and a flight-log entry.
//   FIRST LESSON — dual controls. The guest flies with the pilot
//     instructing: talked through the takeoff and one circuit, and the
//     pilot takes over for the landing if the approach leaves the
//     tolerances. Graded gently — a discovery flight, not a checkride.
// The pre-flight walkaround is the KMKC action sim (kmkc-action.js),
// performed, never recited. Weather is the aviation line's deterministic
// set. Play credits only — settlement runs through chamber-economy.js.
import { JetCore, KT, FT } from './jet-core.js';
import { WEATHERS, RWY, onStrip, FLIGHT_DISCLAIMER } from './chamber-flight.js';
import { WalkaroundSim, STATIONS } from './kmkc-action.js';

export { FLIGHT_DISCLAIMER as DISCOVERY_DISCLAIMER };
export const DISCOVERY_PILOT = Object.freeze({ id: 'citizen:kmkc-discovery-pilot', role: 'discovery pilot (citizen)', home: 'KMKC — Wheeler Downtown Airport' });
/** The circuit, in order. Local metres on the JetCore field at KMKC;
 *  cruise is 300 m local. The landmarks are the ones the universe
 *  already carries — seen from the air, in the order a Wheeler
 *  discovery ride meets them. */
export const DISCOVERY_ROUTE = Object.freeze([
  Object.freeze({ id: 'downtown', name: 'Downtown Kansas City', x: -1200, z: -3800, alt: 300, chatter: 'Downtown off the left wing — the Power & Light roof, the library\u2019s bookshelf, City Hall where the tower cab gives us our clearances.' }),
  Object.freeze({ id: 'riverfront', name: 'The Riverfront', x: -2000, z: -5200, alt: 300, chatter: 'The Missouri riverfront — the river that named the town twice. Wheeler sits on its bank; we\u2019ll be home over it.' }),
  Object.freeze({ id: 'stadiums', name: 'The Stadiums District', x: 2600, z: -2400, alt: 320, chatter: 'East side now — the stadiums district. On a game night this whole bowl of parking lots glows.' }),
  Object.freeze({ id: 'truth-ave', name: 'The Truth Ave Corridor', x: 1600, z: 1200, alt: 300, chatter: 'Troost Avenue running south under us — the Truth Ave corridor, straight as a ruled line through the East Side.' }),
]);
export const APPROACH_TOLERANCES = Object.freeze({ maxRollRad: 0.6, maxSinkMps: -8, sinkBelowM: 60, fastFactor: 1.4, fastBelowM: 100, holdSecs: 2 });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export class DiscoveryFlight {
  constructor({ mode = 'guest', weather = 'calm', pilot = DISCOVERY_PILOT, kernel = true } = {}) {
    if (mode !== 'guest' && mode !== 'lesson') throw new Error('mode is guest or lesson');
    this.mode = mode; this.pilot = pilot; this.weather = weather;
    this.walk = new WalkaroundSim();
    this.jet = new JetCore('skylark', { kernel });
    this.jet.msl0 = 244; this.jet.wind = { ...(WEATHERS[weather] || WEATHERS.calm).wind };
    this.jet.place(0, RWY.length / 2 - 60, RWY.heading); this.jet.flaps = 1;
    this.phase = 'preflight'; this.t = 0; this.hash = 2166136261;
    this.wpIndex = 0; this.visited = []; this.log = [];
    this.takeovers = 0; this.instructorFlying = false; this.cues = 0;
    this._overT = 0; this._preT = 0; this.liftoffKt = null; this.touchdown = null; this.maxAgl = 0;
    this.say('pilot', mode === 'guest'
      ? `Welcome aboard. I\u2019m your pilot out of Wheeler — first we walk her around together, then we go see the city.`
      : `Welcome to your first lesson. You\u2019ll work the walkaround, then the controls are yours — I\u2019ll talk, and my hands stay close.`);
  }
  say(who, text) { this.log.push({ t: +this.t.toFixed(1), who, text }); }
  get preflightDone() { return this.walk.done.size >= STATIONS.length && this.walk.found.size === 0; }
  /** Guest mode: the pilot works the walkaround station by station. */
  _pilotPreflight(dt) {
    const w = this.walk;
    if (w.working) { w.step(dt, {}); return; }
    const open = STATIONS.find(s => !w.done.has(s.id));
    if (open) { w.x = open.x; w.z = open.z; w.work(); return; }
    const f = STATIONS.find(s => s.finding && w.found.has(s.finding));
    if (f) { w.x = f.x; w.z = f.z; w.remedy(); }
  }
  /** Start the flight. Refuses until the walkaround is honestly done —
   *  findings handled, every station worked. */
  startFlight() {
    if (!this.preflightDone) return { ok: false, note: 'The walkaround is not done — stations open or findings unhandled. She does not fly on a skipped inspection.' };
    const dep = this.walk.depart();
    if (!dep.ok) return { ok: false, note: dep.note };
    this.phase = 'flight';
    if (this.mode === 'guest') {
      const wp = DISCOVERY_ROUTE[0];
      this.jet.setAutopilot({ mode: 'nav', to: { x: wp.x, z: wp.z }, alt: wp.alt, spd: this.jet.ac.vcruise * 0.62 });
      this.say('pilot', 'Runup\u2019s clean. Wheeler Tower, Discovery One is ready — and away we go.');
    } else {
      this.say('pilot', 'Runup\u2019s clean. Your controls: full power, ease her off at fifty-five, climb for three hundred metres. I\u2019ll be right here.');
    }
    return { ok: true };
  }
  _nextWaypoint() {
    const wp = DISCOVERY_ROUTE[this.wpIndex];
    if (!wp) return;
    this.visited.push(wp.id);
    this.say('pilot', wp.chatter);
    this.wpIndex++;
    const nx = DISCOVERY_ROUTE[this.wpIndex];
    if (this.mode === 'guest' || this.instructorFlying) {
      if (nx) this.jet.setAutopilot({ mode: 'nav', to: { x: nx.x, z: nx.z }, alt: nx.alt, spd: this.jet.ac.vcruise * 0.62 });
      else this.jet.setAutopilot({ mode: 'land', rwy: { x: RWY.x, z: RWY.z, heading: RWY.heading, length: RWY.length } });
    } else if (!nx) {
      this.say('pilot', 'That\u2019s the circuit. Bring her home — line up for runway 01 at Wheeler, flaps as you need them, aim for sixty-five on final. I\u2019ve got the tolerances; you\u2019ve got the aeroplane.');
    }
    if (nx) this.say('pilot', `Next: ${nx.name}.`);
  }
  _instructor(dt, input) {
    const j = this.jet;
    if (this.instructorFlying || j.onGround) return;
    const onFinal = this.wpIndex >= DISCOVERY_ROUTE.length;
    // gentle cues first: drift from the route or the cruise band
    const wp = DISCOVERY_ROUTE[this.wpIndex];
    if (wp && this.t % 6 < dt) {
      const d = Math.hypot(j.pos.x - wp.x, j.pos.z - wp.z);
      if (d > 2600) { this.cues++; this.say('pilot', `Easy — ${wp.name} is the other way. Roll gently toward it and let her come around.`); }
      else if (Math.abs(j.pos.y - wp.alt) > 110) { this.cues++; this.say('pilot', j.pos.y < wp.alt ? 'She wants to climb a touch — a little more power, nose easy.' : 'Ease her down toward the cruise band — no hurry, small hands.'); }
    }
    if (!onFinal) return;
    // the landing is the pilot's if the approach leaves the tolerances
    const bad = Math.abs(j.roll) > APPROACH_TOLERANCES.maxRollRad
      || (j.agl < APPROACH_TOLERANCES.sinkBelowM && j.vel.y < APPROACH_TOLERANCES.maxSinkMps)
      || (j.agl < APPROACH_TOLERANCES.fastBelowM && j.ias > j.ac.vapp * APPROACH_TOLERANCES.fastFactor);
    this._overT = bad ? this._overT + dt : 0;
    if (this._overT >= APPROACH_TOLERANCES.holdSecs) {
      this.instructorFlying = true; this.takeovers++;
      this.jet.setAutopilot({ mode: 'land', rwy: { x: RWY.x, z: RWY.z, heading: RWY.heading, length: RWY.length } });
      this.say('pilot', 'I have the controls — my aeroplane. Watch the hands, feel how she settles. The landing is mine this time; the next one is yours.');
    }
  }
  step(dt, input = {}) {
    this.t += dt;
    if (this.phase === 'preflight') {
      if (this.mode === 'guest') this._pilotPreflight(dt); else this.walk.step(dt, input);
      this.hash = fnv(this.hash, `pre,${this.walk.hash}`);
      return this;
    }
    if (this.phase !== 'flight') return this;
    const j = this.jet, wasGround = j.onGround;
    if (this.mode === 'lesson' && !this.instructorFlying) this._instructor(dt, input);
    j.step(dt, this.mode === 'guest' || this.instructorFlying ? {} : input);
    if (wasGround && !j.onGround && this.liftoffKt === null) { this.liftoffKt = +(j.gs * KT).toFixed(1); this.say('pilot', this.mode === 'guest' ? 'And we\u2019re flying. Feel her lighten — that\u2019s Wheeler falling away.' : 'You\u2019re flying her. That moment never gets old — climb on, gentle hands.'); }
    this.maxAgl = Math.max(this.maxAgl, j.agl);
    const wp = DISCOVERY_ROUTE[this.wpIndex];
    if (wp && !j.onGround) {
      const d = Math.hypot(j.pos.x - wp.x, j.pos.z - wp.z);
      if (d < 800 && Math.abs(j.pos.y - wp.alt) < 160) this._nextWaypoint();
    }
    if (j.touchdown && !this.touchdown) {
      this.touchdown = { ...j.touchdown, onStrip: onStrip(j.pos) };
      this.say('pilot', this.touchdown.ok ? 'Welcome home. That\u2019s a discovery flight in the logbook.' : 'We\u2019re down — firmly. The debrief will be honest, and kind.');
    }
    if (j.crashed) this.phase = 'crashed';
    else if (this.touchdown && j.onGround && j.gs < 1) this.phase = 'done';
    this.hash = fnv(this.hash, `${j.pos.x.toFixed(1)},${j.pos.z.toFixed(1)},${this.wpIndex},${this.takeovers}`);
    return this;
  }
  work() { return this.walk.work(); }
  remedy() { return this.walk.remedy(); }
  flightLog() {
    return {
      schema: 'blueback-discovery-flight-1', experience: 'Discovery Flight — Wheeler Downtown Airport',
      mode: this.mode, pilot: this.pilot, aircraft: 'SKYLARK 172', field: 'KMKC — Wheeler Downtown Airport',
      weather: this.weather, route: DISCOVERY_ROUTE.map(w => w.name), visited: [...this.visited],
      liftoffKt: this.liftoffKt, maxAglFt: Math.round(this.maxAgl * FT),
      touchdown: this.touchdown, takeovers: this.takeovers, cues: this.cues,
      completed: this.phase === 'done', log: this.log,
    };
  }
  reportCard() {
    const td = this.touchdown;
    return { decisions: [
      { label: 'walkaround performed', ok: this.preflightDone, note: `${this.walk.done.size} of ${STATIONS.length} stations worked by hand; findings cleared: ${[...this.walk.cleared].join(', ') || 'none found open'}.` },
      { label: 'the circuit, in order', ok: this.visited.length >= DISCOVERY_ROUTE.length, note: this.visited.length ? `Over: ${this.visited.join(' → ')}.` : 'Never left the pattern.' },
      { label: 'home again', ok: !!td?.ok && !!td?.onStrip, note: td ? `${td.grade} — ${td.fpm} fpm${td.onStrip ? ', on the Wheeler strip' : ', off the strip'}.` : 'No touchdown yet.' },
      { label: this.mode === 'guest' ? 'the ride' : 'the lesson', ok: this.phase === 'done', note: this.mode === 'guest' ? 'The pilot flew; the guest saw the city and holds the log.' : `Instructor cues ${this.cues}, takeovers ${this.takeovers} — ${this.takeovers ? 'the pilot landed her, as briefed.' : 'the student flew the whole way home.'}` },
    ], score: this.phase === 'done' ? Math.max(30, Math.round(96 - this.takeovers * 12 - this.cues * 1.5)) : null, flightLog: this.flightLog(), state: { phase: this.phase, hash: this.hash } };
  }
}
