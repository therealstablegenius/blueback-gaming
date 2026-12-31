// THE LESSON — walk, meet the instructor, a preflight taught by
// story, a full circuit of the home field, and a logbook that
// remembers. [BUILD-COMPLETED — Ziggy, 2026-12-28, under Howard's
// orders of 2026-12-28 14:26 CST (the core lesson spec), 14:29 CST
// (classes fly from the hangar; each city its own hangar and its
// own circuit), and 14:30 CST (instructor bench; progression
// tiers). Howard's authored material is untouched: the lesson
// chassis is his Discovery Flight + FlightSchool wiring; what is
// new here is the teaching layer, the circuit grading, and the
// bench — marked as build completions in this header.]
//
// THE FLOW (Howard, 2026-12-28 14:26 CST):
//   1. WALK + MEET — the student walks to the school aircraft on
//      the home hangar's apron and meets the instructor there.
//   2. PREFLIGHT, TAUGHT BY STORY — every item carries the story
//      of why the rule exists, told by the instructor. The stories
//      are the general teaching tradition of flight instruction —
//      fictionalized, no real named victims, no identifiable real
//      accident retold as reenactment. Each item is hands-on: the
//      student works the station (the walkaround sim verifies it),
//      and a skipped item is caught — the flight refuses to start
//      on a skipped inspection, and the runup runs rough on an
//      unhandled finding. Those refusals are the sim's own.
//   3. THE CIRCUIT — a full traffic pattern at the home field:
//      upwind, crosswind, downwind, base, final, landing, with the
//      radio calls at the right points and the instructor's cues
//      when a standard busts. Each leg is graded to ONE standard
//      (the bench below all grade alike): TO STANDARD or NEEDS
//      WORK. No rubber-stamp pass: a takeover, a busted leg, or an
//      incomplete preflight signs nothing.
//   4. THE LOGBOOK — the debrief writes the lesson into the
//      student's one book (flight-school-logbook.js): items, legs,
//      minutes, sign-off or needs-work, at whichever city's hangar
//      the lesson flew.
//
// VOICE (Rule A0): the instructor's lines are spoken through the
// host's voice adapter — Ziggy's recorded narration library is the
// instructor voice where a recorded line exists (the FlightSchool
// expansion wiring), and the radio calls + story lines authored
// here ride the same adapter. Ezmerelda hosts the desk; she does
// not instruct.
//
// HONEST GEOMETRY NOTE: the pattern standard below is each field's
// own — its real runway bearing and length, its pattern altitude
// (field elevation + 1,000 ft, the game's stated value). The
// Discovery sim field under the jet is KMKC's; lessons at the
// other three fields fly their own pattern standard and their own
// instructor over that field until per-city flight fields land
// (the staged build's named gap, carried — see the report).

import { FlightSchool, subPhaseOf } from './flight-school.js';
import { STATIONS } from './kmkc-action.js';
import { AEROSPACE_AIRPORTS, airportByCity } from './howard-rice-aerospace.js';
import { MARK } from './flight-school-logbook.js';
import { FINDING_SQUAWKS } from './flight-school-aircraft.js';

// ---------------------------------------------------------------------------
// THE INSTRUCTOR BENCH (Howard, 2026-12-28 14:30 CST, item 3).
// One named instructor per city, each bound to the staged roster's
// own first instructor id, each with a distinct teaching character.
// The names and characters are [BUILD-COMPLETED] — the staged
// roster carried citizen ids without names. Characters change how
// a lesson is TOLD, never how it is GRADED: one standard, below.
// ---------------------------------------------------------------------------
export const INSTRUCTORS = Object.freeze({
  kcmo: Object.freeze({ rosterId: 'citizen:kmkc-discovery-pilot', name: 'Della Ward', title: 'Chief Instructor, KMKC', character: 'storyteller',
    greeting: 'You must be my student. I\u2019m Della Ward — I\u2019ll be the voice in your ear and the hands that stay close. Every rule I teach you has a story, and I tell them all, because a rule with a story sticks.' }),
  stl: Object.freeze({ rosterId: 'citizen:kcps-cfi-1', name: 'Ray Okafor', title: 'Instructor, KCPS', character: 'patient',
    greeting: 'Ray Okafor. We go at your pace here — there is no clock on learning, only a standard, and we\u2019ll reach it together, one honest item at a time.' }),
  chicago: Object.freeze({ rosterId: 'citizen:kpwk-cfi-1', name: 'June Kowalski', title: 'Instructor, KPWK', character: 'terse',
    greeting: 'Kowalski. We walk, we check, we fly. Short words, long standards. Keep up and you\u2019ll be fine.' }),
  okc: Object.freeze({ rosterId: 'citizen:kpwa-cfi-1', name: 'Sam Delgado', title: 'Instructor, KPWA', character: 'patient',
    greeting: 'Sam Delgado, Oklahoma City. Glad you\u2019re here. We\u2019ll do this properly and kindly — ask me anything, twice if you need to.' }),
});
export const instructorFor = (cityId) => INSTRUCTORS[cityId] || null;

// ---------------------------------------------------------------------------
// PREFLIGHT, TAUGHT BY STORY. One entry per walkaround station
// (kmkc-action.js's own ids) plus the runup items, verified at the
// runup — the sim's depart() is their examiner. `check` is what the
// student's hands do; `story` is why the rule exists, in the
// teaching tradition; `short` is the terse bench version.
// ---------------------------------------------------------------------------
export const PREFLIGHT_TEACHING = Object.freeze([
  Object.freeze({ id: 'prop', station: 'prop', check: 'Work the prop through its arc by hand — smooth, no nicks, spinner tight.',
    story: 'A propeller lives a harder life than any other part on her — every blade takes the full pull of the engine, thousands of times a minute, and a stone nick is a crack with a head start. Old hands run a palm along the blade the way you\u2019d read a letter from a friend: slowly, feeling for the one word that\u2019s wrong. The rule exists because a blade that lets go does not give warnings on the day — it gives them here, on the ground, to hands that bother to look.',
    short: 'Prop: smooth arc, no nicks, spinner tight. A nick is a crack with a head start.' }),
  Object.freeze({ id: 'cowl', station: 'cowl', check: 'Open the cowl. Look at the baffling, the hoses, the whole crowded heart of her.',
    story: 'Birds love a warm engine the way we love a porch, and they build fast — a nest against the baffling can choke her cooling or worse, and it has grounded more aeroplanes than any mechanical failure you\u2019ll ever meet. But the cowl opens for a bigger reason: everything that can kill an engine whispers before it shouts. A chafed hose, a weeping fitting, a loose clamp — on the ground they\u2019re a story you get to finish. In the air they finish it themselves.',
    short: 'Cowl open. Nests, chafing, weeps — on the ground they\u2019re stories. In the air they\u2019re endings.' }),
  Object.freeze({ id: 'wing-l', station: 'wing-l', check: 'Walk the left wing: surfaces free, hinges honest, nothing hanging that shouldn\u2019t.',
    story: 'Control surfaces are a promise the aeroplane makes to your hands, and this is where you check she can keep it. Hinges wear a hair at a time; a pin backs out a hair at a time; fabric and skin tell you with a wrinkle or a stain before they tell you with a failure. Pilots who walk the wing slowly are not being fussy — they are reading the only honest document on the field.',
    short: 'Wing: surfaces free, hinges honest. Read the wing like a document.' }),
  Object.freeze({ id: 'tire', station: 'tire', check: 'Crouch at the left tire. Thumb it. Look at the tread and the strut.',
    story: 'Your thumb tells you more than the gauge sometimes — a soft tire doesn\u2019t announce itself in the cockpit; it announces itself at sixty knots, pulling her sideways on the roll, when your hands are busiest and the runway is narrowest. More than one good pilot has been embarrassed by a tire that was only a little soft and a crosswind that was only a little strong. Crouch. It takes four seconds. The rule is four seconds long because the lesson was expensive.',
    short: 'Tire: thumb it. Soft shows at sixty knots, not in the cockpit.' }),
  Object.freeze({ id: 'sump', station: 'sump', check: 'Drain the fuel sump. Read the sample in the light — clear and bright, smelling of fuel and nothing else.',
    story: 'Water is heavier than fuel and patient as sin — it settles to the lowest point and waits, and the lowest point is exactly where the engine drinks. Aeroplanes sit out in the rain; tanks breathe with the weather; a cap seal ages. So we drain the sump and hold the cup to the light, because water in the sample on the ground is a story — and water in the fuel line at three hundred feet is a silence. Every pilot who ever landed in a field they didn\u2019t choose wishes they\u2019d looked at the cup one more time.',
    short: 'Sump: drain, read the cup in the light. Water waits at the bottom, where the engine drinks.' }),
  Object.freeze({ id: 'tail', station: 'tail', check: 'Work the rudder stop to stop. Hinges, cables, the whole steering of her.',
    story: 'The tail is small and far away and easy to skip, which is exactly why the rule walks you back there. The rudder is your steering in the air and your dignity in a crosswind, and it lives where nobody looks — where a hinge can fret, a cable can fray, a wasp can build. Stop to stop, with your own hand: if she can\u2019t steer on the ground, she will not learn how in the sky.',
    short: 'Tail: rudder stop to stop. If she can\u2019t steer here, she won\u2019t learn it up there.' }),
  Object.freeze({ id: 'runup-mags', station: null, check: 'At the runup: mag check, each magneto alone — a small drop is health; roughness is a message.',
    story: 'Two magnetos, two sets of plugs, because one spark is a hope and two are a system. The mag check is the engine confessing before witnesses: run her on each mag alone and listen. A small, even drop says both systems carry their share. Roughness says one of them is lying — fouled plugs, a tired mag — and the rule is absolute because the confession only happens here, at full voice, on the ground. Pilots who flew on a rough mag anyway have all told the same story afterward, from the ground, about the field they didn\u2019t reach.',
    short: 'Mags: each alone. Small drop is health. Rough is a message — you don\u2019t argue, you taxi back.' }),
  Object.freeze({ id: 'controls-free', station: null, check: 'Controls free and correct: full travel, the right surfaces answering the right way.',
    story: 'Free AND correct — two words because they are two different accidents. Free is the control that moves; correct is the control that moves the surface the way your hand believes. Aeroplanes have come out of maintenance with cables crossed and flown exactly once. The check takes ten seconds, in a parked aeroplane, with your eyes on the surfaces — the cheapest insurance ever sold, bought by people who learned what the other kind costs.',
    short: 'Controls: free AND correct. Ten seconds, eyes on the surfaces.' }),
]);
export const teachingFor = (stationId) => PREFLIGHT_TEACHING.find((t) => t.station === stationId) || null;

// ---------------------------------------------------------------------------
// CIRCUITS — one per field, from the field's own record: its longest
// runway's bearing and length, pattern altitude = elevation +
// 1,000 ft (the game's stated value). Left traffic at every school
// field. Standards are the bench's ONE standard.
// ---------------------------------------------------------------------------
const toRad = (d) => d * Math.PI / 180;
function runwayFrame(airport) {
  const rwy = [...airport.runways].sort((a, b) => b.lengthM - a.lengthM)[0];
  const dx = rwy.b.lon - rwy.a.lon, dy = rwy.b.lat - rwy.a.lat;
  const headingDeg = (Math.atan2(dx * Math.cos(toRad(rwy.a.lat)), dy) * 180 / Math.PI + 360) % 360;
  return { rwy, headingDeg, heading: toRad(headingDeg), lengthM: rwy.lengthM,
    patternAltM: (airport.field.elevationFt + 1000) * 0.3048 };
}
export const CIRCUITS = Object.freeze(Object.fromEntries(AEROSPACE_AIRPORTS.map((ap) => {
  const f = runwayFrame(ap);
  return [ap.cityId, Object.freeze({
    cityId: ap.cityId, field: ap.field.id, fieldName: ap.field.name,
    runwayId: f.rwy.id, headingDeg: Math.round(f.headingDeg), lengthM: Math.round(f.lengthM),
    patternAltM: Math.round(f.patternAltM), patternAltFt: ap.field.elevationFt + 1000,
    side: 'left',
    legs: Object.freeze(['upwind', 'crosswind', 'downwind', 'base', 'final', 'landing']),
  })];
})));
export const circuitFor = (cityId) => CIRCUITS[cityId] || null;

/** The ONE grading standard — every instructor, every city. */
export const CIRCUIT_STANDARD = Object.freeze({
  patternAltBandM: 30,        // ±30 m of pattern altitude on downwind
  downwindOffsetM: Object.freeze([650, 1150]), // abeam distance band
  speedBandKt: Object.freeze([55, 95]),        // pattern speed band (Skylark class)
  finalCenterlineM: 60,       // within 60 m of the extended centreline on final
  maxBankDeg: 35,
});

/** Radio calls, at the right points. [BUILD-COMPLETED phraseology —
 *  the floor's voice path (the AerospaceSpeechEngine grammar's
 *  adapter) speaks them; the words are the school's own.] */
export function radioCall(circuit, leg, tail) {
  const F = circuit.field, T = tail || 'Skylark';
  const calls = {
    upwind: `${F} Tower, ${T}, departing runway ${String(circuit.runwayId).split('/')[0]}, closed traffic.`,
    crosswind: `${T}, turning crosswind.`,
    downwind: `${T}, midfield downwind, runway ${String(circuit.runwayId).split('/')[0]}.`,
    base: `${T}, turning base.`,
    final: `${T}, on final, full stop.`,
    landing: `${T}, clear of the runway.`,
  };
  return calls[leg] || null;
}

// ---------------------------------------------------------------------------
// CIRCUIT TRACKER — segments the pattern from the jet's own state
// in a runway-local frame (s = metres along the runway heading from
// the departure threshold, d = metres right of the centreline) and
// grades each leg against the one standard as the leg completes.
// Frame-agnostic: the session feeds it states in whatever frame the
// sim flies; the frame is anchored at the runway the lesson uses.
// ---------------------------------------------------------------------------
export class CircuitTracker {
  constructor(circuit) {
    this.circuit = circuit;
    this.legs = {}; this.current = null; this._samples = {};
    this._wasAirborne = false; this._touchdown = null;
  }
  /** Classify the leg from runway-local geometry: s = metres along
   *  the runway heading from the departure threshold, d = metres
   *  right of the centreline, rel = heading vs runway heading.
   *  Left traffic: upwind H, crosswind H−90, downwind H±180,
   *  base H+90, final H again with s < 0 (short of the threshold). */
  _classify(s, d, hdgDeg) {
    const rel = ((hdgDeg - this.circuit.headingDeg + 540) % 360) - 180;
    if (Math.abs(rel) <= 35) return s < -150 ? 'final' : 'upwind';
    if (rel <= -55 && rel >= -125) return 'crosswind';
    if (rel >= 55 && rel <= 125) return 'base';
    if (Math.abs(rel) >= 145) return 'downwind';
    return this.current || 'upwind';
  }
  /** Feed one jet state: {x, z, altM, headingDeg, iasKt, onGround,
   *  touchdown} — positions in the JetCore convention (x east,
   *  z south, heading clockwise from north), the runway threshold
   *  at the frame origin. */
  feed(st) {
    if (st.touchdown && !this._touchdown) this._touchdown = st.touchdown;
    if (st.onGround && !this._wasAirborne) return this.current;
    if (!st.onGround) this._wasAirborne = true;
    const H = toRad(this.circuit.headingDeg);
    const fx = Math.sin(H), fz = -Math.cos(H); // forward in (x, z-south): north is -z
    const s = st.x * fx + st.z * fz;
    const d = st.x * Math.cos(H) + st.z * Math.sin(H);
    if (st.onGround && this._touchdown) {
      if (this.current && this.current !== 'landing') this._grade(this.current);
      this.current = 'landing'; this._grade('landing');
      return this.current;
    }
    const leg = this._classify(s, d, st.headingDeg);
    if (leg !== this.current) { if (this.current) this._grade(this.current); this.current = leg; }
    const sm = this._samples[this.current] || (this._samples[this.current] = { altErr: 0, offD: [], spdOut: 0, finalD: [] });
    if (this.current === 'downwind') { sm.altErr = Math.max(sm.altErr, Math.abs(st.altM - this.circuit.patternAltM)); sm.offD.push(Math.abs(d)); if (st.iasKt < CIRCUIT_STANDARD.speedBandKt[0] || st.iasKt > CIRCUIT_STANDARD.speedBandKt[1]) sm.spdOut++; }
    if (this.current === 'final') sm.finalD.push(Math.abs(d));
    return this.current;
  }
  _grade(leg) {
    if (!leg || this.legs[leg]) return;
    const sm = this._samples[leg] || { altErr: 0, offD: [], spdOut: 0, finalD: [] };
    let ok = true; const why = [];
    if (leg === 'downwind') {
      if (sm.altErr > CIRCUIT_STANDARD.patternAltBandM) { ok = false; why.push(`pattern altitude off by ${Math.round(sm.altErr)} m (band ±${CIRCUIT_STANDARD.patternAltBandM} m)`); }
      const mid = sm.offD.length ? sm.offD[Math.floor(sm.offD.length / 2)] : 0;
      if (mid && (mid < CIRCUIT_STANDARD.downwindOffsetM[0] || mid > CIRCUIT_STANDARD.downwindOffsetM[1])) { ok = false; why.push(`downwind offset ${Math.round(mid)} m (band ${CIRCUIT_STANDARD.downwindOffsetM[0]}–${CIRCUIT_STANDARD.downwindOffsetM[1]} m)`); }
      if (sm.spdOut > 12) { ok = false; why.push('pattern speed out of band'); }
    }
    if (leg === 'final') {
      const late = sm.finalD.slice(-6);
      const worst = late.length ? Math.max(...late) : 0;
      if (worst > CIRCUIT_STANDARD.finalCenterlineM) { ok = false; why.push(`final centreline off by ${Math.round(worst)} m (limit ${CIRCUIT_STANDARD.finalCenterlineM} m)`); }
    }
    if (leg === 'landing') {
      const td = this._touchdown;
      if (!td || td.onRunway === false || td.ok === false) { ok = false; why.push('touchdown not on the strip, or not kind'); }
    }
    this.legs[leg] = { mark: ok ? MARK.STANDARD : MARK.NEEDS_WORK, why };
  }
  /** Final verdicts — every leg the circuit names, graded or
   *  marked needs-work for never being flown. */
  verdicts() {
    for (const leg of this.circuit.legs) if (!this.legs[leg]) this.legs[leg] = { mark: MARK.NEEDS_WORK, why: ['leg not flown'] };
    return this.circuit.legs.map((id) => ({ id, ...this.legs[id] }));
  }
}

// ---------------------------------------------------------------------------
// THE DAY'S LESSON BOARD — written from actual sim conditions
// (Howard, 2026-12-28 14:30 CST, item 2). Weather up = the board
// says so, and the lesson changes: the class the day can sign.
// ---------------------------------------------------------------------------
export function lessonBoard(airport, circuit, instructor, weather = 'calm', wind = null) {
  const w = wind || { kt: 0, dir: 0 };
  const lines = [
    `${airport.field.id} — ${airport.field.name}`,
    `Instructor: ${instructor.name} (${instructor.character})`,
    `Circuit: runway ${circuit.runwayId}, left traffic, pattern ${circuit.patternAltFt.toLocaleString()} ft`,
    `Wind: ${w.kt ? `${Math.round(w.kt)} kt from ${String(Math.round(w.dir)).padStart(3, '0')}°` : 'calm'}`,
  ];
  let lessonClass = 'circuit', note;
  if (weather === 'gusty') { lessonClass = 'weather-circuit'; note = 'Weather is UP today — gusty. The circuit flies snug, speeds carry a margin, and a signed lesson counts toward the Weather Circuit tier.'; }
  else if (weather === 'crosswind') { lessonClass = 'weather-circuit'; note = 'A crosswind today — she will crab, and so will you. A signed lesson counts toward the Weather Circuit tier.'; }
  else note = 'A fair day. The standard is the same as every day: fly the pattern like it matters, because it does.';
  lines.push(note);
  return { lines, lessonClass, weather };
}

// ---------------------------------------------------------------------------
// LESSON SESSION — the orchestration the desk and the world drive.
// ---------------------------------------------------------------------------
export class LessonSession {
  /**
   * @param {object} o
   * @param {string} o.cityId  the school flown from (its hangar)
   * @param {object} [o.voice]  host voice adapter { speak(text, id) }
   * @param {object} [o.logbook]  FlightSchoolLogbook
   * @param {object} [o.aircraft]  AircraftMemory (squawks/hours)
   * @param {string} [o.studentId]
   * @param {string} [o.tail]  the school airframe on the board
   * @param {string} [o.weather] 'calm' | 'crosswind' | 'gusty'
   * @param {boolean} [o.night]
   * @param {number|string} [o.seed]
   */
  constructor({ cityId = 'kcmo', voice = null, logbook = null, aircraft = null, studentId = 'student', tail = null, weather = 'calm', night = false, seed = 1 } = {}) {
    const airport = airportByCity(cityId);
    if (!airport) throw new Error('lesson: no school for city ' + cityId);
    this.airport = airport; this.cityId = cityId;
    this.instructor = instructorFor(cityId);
    this.school = new FlightSchool({ cityId, seed, voice, weather });
    this.voice = voice; this.logbook = logbook; this.aircraft = aircraft;
    this.studentId = studentId; this.tail = tail; this.weather = weather; this.night = !!night;
    this.circuit = circuitFor(cityId);
    this.tracker = new CircuitTracker(this.circuit);
    this.board = lessonBoard(airport, this.circuit, this.instructor, weather, this.school.flight.jet.wind ? { kt: this.school.flight.jet.wind.kt || 0, dir: this.school.flight.jet.wind.dir || 0 } : null);
    this.lessonClass = night ? 'night-circuit' : this.board.lessonClass;
    this._taught = new Set(); this._met = false; this._legCalls = new Set(); this._recorded = false;
    this._t0 = null;
  }
  _say(text, id) { if (this.voice) this.voice.speak(text, id); this.school.flight.log.push({ t: +this.school.flight.t.toFixed(1), who: 'instructor', text, line: id || null, via: 'lesson' }); }
  /** Step 1 — the meet, at the hangar apron. The host walks the
   *  student to the aircraft; this is the greeting that meets them. */
  meet() {
    if (this._met) return false;
    this._met = true;
    this._say(this.instructor.greeting, 'lesson-meet-' + this.cityId);
    const open = this.tail && this.aircraft ? this.aircraft.board(this.tail)?.openSquawks || [] : [];
    for (const s of open) this._say(`Before we walk: ${this.tail} carries a write-up — ${s.squawk}. It is on the board, and today we address it or she stays.`, 'lesson-squawk-' + s.id);
    return true;
  }
  /** Step 2 — work a walkaround station: the sim verifies the
   *  hands; the story is told the first time each station is
   *  worked; a remedy closes the squawk it addresses. */
  work() {
    const st = this.school.flight.walk.near;
    const r = this.school.work();
    if (r.ok && st && !this._taught.has(st.id)) {
      this._taught.add(st.id);
      const t = teachingFor(st.id);
      if (t) this._say(this.instructor.character === 'terse' ? t.short : t.story, 'lesson-teach-' + st.id);
    }
    return r;
  }
  remedy() {
    const st = this.school.flight.walk.near;
    const r = this.school.remedy();
    if (r.ok && r.cleared) {
      if (this.aircraft && this.tail) this.aircraft.address(this.tail, r.cleared);
      const q = FINDING_SQUAWKS[r.cleared];
      if (q) this._say(`Write-up closed: ${q.squawk}. That is how a board stays honest — found, fixed, signed.`, 'lesson-squawk-cleared-' + r.cleared);
    }
    return r;
  }
  /** The runup items are taught as the flight is started; the
   *  sim's own gate examines them (rough runup = no flight). A
   *  rough runup writes the mag squawk on the airframe's board. */
  startFlight() {
    for (const t of PREFLIGHT_TEACHING.filter((x) => !x.station)) if (!this._taught.has(t.id)) { this._taught.add(t.id); this._say(this.instructor.character === 'terse' ? t.short : t.story, 'lesson-teach-' + t.id); }
    const before = this.school.flight.phase;
    const r = this.school.startFlight();
    if (!r.ok && this.aircraft && this.tail && /runup/i.test(r.note || '')) this.aircraft.writeUp(this.tail, 'rough-mag');
    if (r.ok && before !== 'flight') this._t0 = this.school.flight.t;
    return r;
  }
  /** Step 3 — advance the lesson. Leg entries speak their radio
   *  call; the tracker grades behind the flight. */
  step(dt, input = {}) {
    this.school.step(dt, input);
    const f = this.school.flight, j = f.jet;
    if (f.phase === 'flight') {
      const leg = this.tracker.feed({
        x: j.pos.x, z: j.pos.z, altM: j.msl, headingDeg: ((j.heading * 180 / Math.PI) + 360) % 360,
        iasKt: j.ias ? j.ias * 1.94384 : (j.gs || 0) * 1.94384, onGround: j.onGround,
        touchdown: f.touchdown ? { onRunway: f.touchdown.onStrip, ok: f.touchdown.ok } : null,
      });
      if (leg && !this._legCalls.has(leg)) { this._legCalls.add(leg); const call = radioCall(this.circuit, leg, this.tail); if (call) this._say(call, 'lesson-radio-' + leg); }
    }
    if ((f.phase === 'done' || f.phase === 'crashed') && !this._recorded) this._record();
    return this;
  }
  /** Step 4 — the debrief writes the book. Sign-off rule, stated
   *  plainly: the lesson signs only when the preflight completed,
   *  every leg graded TO STANDARD, and the instructor never had to
   *  take the aeroplane. Anything less is logged honestly as
   *  needs work — the book keeps both kinds. */
  _record() {
    this._recorded = true;
    const f = this.school.flight;
    const card = f.reportCard();
    const legs = this.tracker.verdicts();
    const preflight = PREFLIGHT_TEACHING.map((t) => ({ id: t.id, mark: (t.station ? f.walk.done.has(t.station) : f.phase === 'done' || f.preflightDone) && !(t.station && f.walk.found.size) ? MARK.STANDARD : MARK.NEEDS_WORK }));
    const minutes = this._t0 !== null ? Math.max(1, Math.round((f.t - this._t0) / 60)) : 0;
    const signedOff = f.phase === 'done' && f.preflightDone && f.takeovers === 0 && legs.every((l) => l.mark === MARK.STANDARD);
    const rec = { cityId: this.cityId, field: this.airport.field.id, class: this.lessonClass, instructorId: this.instructor.rosterId, tail: this.tail, minutes, preflight, legs, signedOff,
      note: signedOff ? `Signed off by ${this.instructor.name}.` : (f.phase === 'crashed' ? 'Down hard — logged honestly; we fly again.' : 'Needs work — see the leg marks.') };
    if (this.logbook) this.logbook.recordLesson(this.studentId, rec);
    if (this.aircraft && this.tail && f.phase === 'done') this.aircraft.flown(this.tail, minutes);
    this.record = rec;
    return rec;
  }
  reportCard() {
    return { ...this.school.reportCard(), instructor: this.instructor, circuit: this.circuit, board: this.board, legs: this.tracker.verdicts(), record: this.record || null };
  }
}
