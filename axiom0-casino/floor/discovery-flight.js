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
// FULLY NARRATED (Howard, 2026-12-26): every line the pilot says carries
// a line id from the narration script (discovery-narration.js), and say()
// hands the words to the attached voice as they are logged — the house
// trigger path (the voice routes them to the floor Narrator's recording
// of the exact words, AudioEngine robot as fallback). The walkaround
// beats, the legs, the approach, shutdown and the debrief are spoken
// too: no silent stretches in either mode.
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
const WEATHER_LINES = Object.freeze({ calm: 'df-both-weather-calm', crosswind: 'df-both-weather-crosswind', gusty: 'df-both-weather-gusty' });
const WEATHER_TEXT = Object.freeze({
  calm: 'Weather\u2019s a gift this morning — calm air, clear sky. Kansas City will sit still for her portrait.',
  crosswind: 'Weather note: a crosswind, twelve knots off the west. Nothing to fear — she\u2019ll crab a little, and so will we.',
  gusty: 'Weather note: a gusty front, sixteen knots and restless. We\u2019ll fly her firmly and keep the circuit snug.',
});
const STATION_LINES = Object.freeze({
  prop: 'Prop\u2019s honest — smooth through the arc, spinner tight. Good hands make good flights.',
  cowl: 'Cowl\u2019s open — that\u2019s where you look before the engine ever has to prove itself.',
  'wing-l': 'Left wing walked — surfaces free, hinges honest, nothing hanging that shouldn\u2019t.',
  tire: 'Down at the tire — your thumb tells you more than the gauge sometimes.',
  sump: 'Sump drained and read — fuel tells the truth in a clear cup.',
  tail: 'Tail worked — rudder free stop to stop. She\u2019ll steer where you point her.',
});
const REMEDY_LINES = Object.freeze({
  nest: 'Nest\u2019s out, baffling clear. Birds build fast at Wheeler — we check every time.',
  'soft-tire': 'Tire\u2019s pumped to pressure — she\u2019ll roll straight now.',
  water: 'Drained her again — now work the sump once more and read what comes out.',
});

export class DiscoveryFlight {
  constructor({ mode = 'guest', weather = 'calm', pilot = DISCOVERY_PILOT, kernel = true, voice = null } = {}) {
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
    // narration state: the attached voice (discovery-narration.js), how
    // much of the log it has already spoken, and the one-time beats.
    this.voice = voice; this._voicedCount = 0; this._disclaimerSaid = false;
    this._stSaid = new Set(); this._findSaid = new Set(); this._remedySaid = new Set();
    this._preflightSaid = false; this._rollingSaid = false; this._debriefSaid = false; this._crashSaid = false; this._sumpCleanSaid = false;
    this.say('pilot', mode === 'guest'
      ? `Welcome aboard. I\u2019m your pilot out of Wheeler — first we walk her around together, then we go see the city.`
      : `Welcome to your first lesson. You\u2019ll work the walkaround, then the controls are yours — I\u2019ll talk, and my hands stay close.`,
      mode === 'guest' ? 'df-g-welcome' : 'df-l-welcome');
    const wid = WEATHERS[weather] ? weather : 'calm';
    this.say('pilot', WEATHER_TEXT[wid], WEATHER_LINES[wid]);
  }
  say(who, text, line = null) {
    const e = { t: +this.t.toFixed(1), who, text };
    if (line) e.line = line;
    this.log.push(e);
    if (line && this.voice) { this.voice.speak(text, line); this._voicedCount = this.log.length; }
  }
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
  /** Speak the walkaround as it happens: stations as they are worked,
   *  findings as they surface, remedies as they land. Watched off the
   *  sim's own state, so it narrates identically whoever works — the
   *  pilot in guest mode, the student in the lesson. */
  _watchPreflight() {
    const w = this.walk;
    for (const st of STATIONS) {
      if (!w.done.has(st.id)) continue;
      if (st.id === 'sump' && this._remedySaid.has('water') && !this._sumpCleanSaid) {
        this._sumpCleanSaid = true;
        this.say('pilot', 'Second drain runs clean — that\u2019s how water leaves an aeroplane: patiently, before flight.', 'df-st-sump-clean');
        continue;
      }
      if (this._stSaid.has(st.id)) continue;
      this._stSaid.add(st.id);
      this.say('pilot', STATION_LINES[st.id], 'df-st-' + st.id);
    }
    for (const st of STATIONS) {
      if (!st.finding || !w.found.has(st.finding) || this._findSaid.has(st.finding)) continue;
      this._findSaid.add(st.finding);
      this.say('pilot', st.findingText, 'df-find-' + st.finding);
    }
    for (const st of STATIONS) {
      if (!st.finding || !w.cleared.has(st.finding) || this._remedySaid.has(st.finding)) continue;
      this._remedySaid.add(st.finding);
      this.say('pilot', REMEDY_LINES[st.finding], 'df-remedy-' + st.finding);
    }
    if (this.preflightDone && !this._preflightSaid) {
      this._preflightSaid = true;
      this.say('pilot', 'That\u2019s the walkaround — every station worked, every finding handled. She\u2019s ready. So are we.', 'df-both-preflight-done');
    }
  }
  /** Start the flight. Refuses until the walkaround is honestly done —
   *  findings handled, every station worked. */
  startFlight() {
    if (!this.preflightDone) {
      this.say('pilot', 'Not yet — she doesn\u2019t fly on a skipped inspection. Finish the walkaround, and then we\u2019ll go see the city.', 'df-both-refused');
      return { ok: false, note: 'The walkaround is not done — stations open or findings unhandled. She does not fly on a skipped inspection.' };
    }
    const dep = this.walk.depart();
    if (!dep.ok) return { ok: false, note: dep.note };
    this.phase = 'flight';
    if (this.mode === 'guest') {
      const wp = DISCOVERY_ROUTE[0];
      this.jet.setAutopilot({ mode: 'nav', to: { x: wp.x, z: wp.z }, alt: wp.alt, spd: this.jet.ac.vcruise * 0.62 });
      this.say('pilot', 'Runup\u2019s clean. Wheeler Tower, Discovery One is ready — and away we go.', 'df-g-runup');
    } else {
      this.say('pilot', 'Runup\u2019s clean. Your controls: full power, ease her off at fifty-five, climb for three hundred metres. I\u2019ll be right here.', 'df-l-runup');
    }
    this.say('pilot', 'First leg takes us downtown — watch the skyline stand up as we climb. This is the part where people fall for this city.', 'df-leg-downtown');
    return { ok: true };
  }
  _nextWaypoint() {
    const wp = DISCOVERY_ROUTE[this.wpIndex];
    if (!wp) return;
    this.visited.push(wp.id);
    this.say('pilot', wp.chatter, 'df-chat-' + wp.id);
    this.wpIndex++;
    const nx = DISCOVERY_ROUTE[this.wpIndex];
    if (this.mode === 'guest' || this.instructorFlying) {
      if (nx) this.jet.setAutopilot({ mode: 'nav', to: { x: nx.x, z: nx.z }, alt: nx.alt, spd: this.jet.ac.vcruise * 0.62 });
      else this.jet.setAutopilot({ mode: 'land', rwy: { x: RWY.x, z: RWY.z, heading: RWY.heading, length: RWY.length } });
    } else if (!nx) {
      this.say('pilot', 'That\u2019s the circuit. Bring her home — line up for runway 01 at Wheeler, flaps as you need them, aim for sixty-five on final. I\u2019ve got the tolerances; you\u2019ve got the aeroplane.', 'df-l-final');
    }
    if (nx) {
      this.say('pilot', `Next: ${nx.name}.`, 'df-next-' + nx.id);
      if (nx.id === 'truth-ave') this.say('pilot', 'Now the long leg east and south — settle in. The stadiums behind us, Truth Ave ahead, and the whole East Side spread out like a map of where we\u2019re from.', 'df-leg-eastside');
    } else if (this.mode === 'guest') {
      this.say('pilot', 'That\u2019s the circuit — turning for home now. Wheeler\u2019s runway is waiting, and I\u2019ll bring her down the way we came up: gently.', 'df-g-final');
    }
  }
  _instructor(dt, input) {
    const j = this.jet;
    if (this.instructorFlying || j.onGround) return;
    const onFinal = this.wpIndex >= DISCOVERY_ROUTE.length;
    // gentle cues first: drift from the route or the cruise band
    const wp = DISCOVERY_ROUTE[this.wpIndex];
    if (wp && this.t % 6 < dt) {
      const d = Math.hypot(j.pos.x - wp.x, j.pos.z - wp.z);
      if (d > 2600) { this.cues++; this.say('pilot', `Easy — ${wp.name} is the other way. Roll gently toward it and let her come around.`, 'df-l-cue-drift-' + wp.id); }
      else if (Math.abs(j.pos.y - wp.alt) > 110) { this.cues++; this.say('pilot', j.pos.y < wp.alt ? 'She wants to climb a touch — a little more power, nose easy.' : 'Ease her down toward the cruise band — no hurry, small hands.', j.pos.y < wp.alt ? 'df-l-cue-climb' : 'df-l-cue-descend'); }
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
      this.say('pilot', 'I have the controls — my aeroplane. Watch the hands, feel how she settles. The landing is mine this time; the next one is yours.', 'df-l-takeover');
    }
  }
  /** Shutdown, then the debrief read aloud off the real report card —
   *  each decision's verdict line chosen by how the flight actually went. */
  _debrief() {
    if (this._debriefSaid) return;
    this._debriefSaid = true;
    this.say('pilot', 'Engine\u2019s off, mixture lean, mags cold. The aeroplane rests — and Kansas City keeps the memory.', 'df-both-shutdown');
    this.say('pilot', this.mode === 'guest'
      ? 'Now the debrief — the part where a flight becomes a lesson you keep. Here\u2019s how it reads.'
      : 'Now the debrief — honest and kind, the way instruction should be. Here\u2019s how your first lesson reads.',
      this.mode === 'guest' ? 'df-db-intro-guest' : 'df-db-intro-lesson');
    const card = this.reportCard();
    const verdicts = [
      ['First, the walkaround: every station worked by hand, and every finding handled before the prop ever turned. That\u2019s where safe flights are born.',
       'First, the walkaround: it wasn\u2019t complete — and everything after it inherits that. We walk her fully next time.'],
      ['The circuit: flown in order — downtown, the riverfront, the stadiums, Truth Ave — the whole tour, no shortcuts.',
       'The circuit: not completed in order. Some of the city went unseen this time; the route keeps.'],
      ['Home again: down at Wheeler, on the strip, at a kindness of a descent rate. Textbook enough for the logbook.',
       'The arrival: down, but not on the mark — firm, or off the strip. It\u2019s in the log honestly, and it\u2019s the first thing we polish.'],
    ];
    card.decisions.forEach((d, i) => {
      if (i < 3) this.say('pilot', d.ok ? verdicts[i][0] : verdicts[i][1], `df-db-d${i + 1}-${d.ok ? 'ok' : 'no'}`);
      else this.say('pilot', this.mode === 'guest'
        ? 'And the ride itself: the city from above, a pilot who loves it, and a guest who\u2019ll never see Kansas City quite the same way.'
        : 'And the lesson: real time at the controls, cues when you drifted, help when you needed it — that\u2019s how pilots are made.',
        this.mode === 'guest' ? 'df-db-d4-guest' : 'df-db-d4-lesson');
    });
    const s = card.score;
    this.say('pilot', s >= 85
      ? 'The score: strong — the kind of flight that makes a pilot, or reminds one why they fly.'
      : s >= 60
        ? 'The score: a fair middle — real flying, honestly graded, with clear things to polish.'
        : 'The score is low, and it stays in the log — because the next flight is where it gets answered.',
      s >= 85 ? 'df-db-score-high' : s >= 60 ? 'df-db-score-mid' : 'df-db-score-low');
    this.say('pilot', this.mode === 'guest'
      ? 'Thank you for flying with the Chamber. Wheeler will be here when the sky calls again — and it will.'
      : 'Same time next lesson — the controls will be waiting, and so will I. Good flying, student.',
      this.mode === 'guest' ? 'df-db-close-guest' : 'df-db-close-lesson');
  }
  step(dt, input = {}) {
    this.t += dt;
    if (this.phase === 'preflight') {
      if (this.mode === 'guest') this._pilotPreflight(dt); else this.walk.step(dt, input);
      this._watchPreflight();
      this.hash = fnv(this.hash, `pre,${this.walk.hash}`);
      return this;
    }
    if (this.phase !== 'flight') return this;
    const j = this.jet, wasGround = j.onGround;
    if (this.mode === 'lesson' && !this.instructorFlying) this._instructor(dt, input);
    j.step(dt, this.mode === 'guest' || this.instructorFlying ? {} : input);
    if (wasGround && j.onGround && !this._rollingSaid && j.gs > 3) {
      this._rollingSaid = true;
      this.say('pilot', 'Rolling — power\u2019s in, runway\u2019s ours.', 'df-both-rolling');
    }
    if (wasGround && !j.onGround && this.liftoffKt === null) { this.liftoffKt = +(j.gs * KT).toFixed(1); this.say('pilot', this.mode === 'guest' ? 'And we\u2019re flying. Feel her lighten — that\u2019s Wheeler falling away.' : 'You\u2019re flying her. That moment never gets old — climb on, gentle hands.', this.mode === 'guest' ? 'df-g-liftoff' : 'df-l-liftoff'); }
    this.maxAgl = Math.max(this.maxAgl, j.agl);
    const wp = DISCOVERY_ROUTE[this.wpIndex];
    if (wp && !j.onGround) {
      const d = Math.hypot(j.pos.x - wp.x, j.pos.z - wp.z);
      if (d < 800 && Math.abs(j.pos.y - wp.alt) < 160) this._nextWaypoint();
    }
    if (j.touchdown && !this.touchdown) {
      this.touchdown = { ...j.touchdown, onStrip: onStrip(j.pos) };
      this.say('pilot', this.touchdown.ok ? 'Welcome home. That\u2019s a discovery flight in the logbook.' : 'We\u2019re down — firmly. The debrief will be honest, and kind.', this.touchdown.ok ? 'df-both-td-ok' : 'df-both-td-firm');
    }
    if (j.crashed) {
      this.phase = 'crashed';
      if (!this._crashSaid) { this._crashSaid = true; this.say('pilot', 'We\u2019re down — down hard. Sit still a moment. The debrief will be honest, and we\u2019ll fly again.', 'df-both-crash'); }
    }
    else if (this.touchdown && j.onGround && j.gs < 1) { this.phase = 'done'; this._debrief(); }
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
