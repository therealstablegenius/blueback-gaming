// HOWARD RICE AEROSPACE FLIGHT SCHOOL — pilot lessons at the company
// airports, built on the chassis the world already carries:
//
//   - The LESSON is the Discovery Flight's first-lesson mode
//     (discovery-flight.js): the student works the walkaround by hand
//     (kmkc-action.js stations and findings), flies the circuit with
//     the instructor talking, cues and takeovers counted, approach
//     tolerances enforced, touchdown graded, debrief read off the real
//     report card. Hands on the controls the whole way — an action
//     sim, never a quiz. This module does not duplicate any of it.
//   - THE 1,000-VOICE SETUP, WIRED AT LAST. R8-C authored and recorded
//     the 937-line expansion and the machinery to serve it —
//     SituationRotation (seeded decks, no repeats until the deck is
//     spent) and DiscoveryConversation (one voice at a time, priority
//     arbitration, per-phase silence budgets, recorded originals
//     primary) — but no flight code ever called them: the expansion
//     had zero live triggers. This module is that wiring. During a
//     lesson it derives the coaching sub-phase from the jet's own
//     state and offers the matching recorded coaching beats
//     (lesson-brief, preflight-teach, rotate-teach, cue-* …) through
//     the conversation engine, so the instructor's voice stays fluid
//     and situational across the whole 1,000-clip library.
//   - VOICE DISCIPLINE (Rule A0): the instructor's recorded lines are
//     Ziggy's narration (the whole Discovery library is the house
//     narration voice); Ezmerelda hosts the school desk — her host
//     lines route through the same voice adapter when a host sink is
//     attached. Recorded clips are primary; a robot-voice adapter is
//     the fallback the floor already uses, never the plan.
//
// Clip resolution: originals live in discovery-voice/, the expansion
// in discovery-voice-expanded/ — clipUrlFor() is the one place that
// knows. Play credits only; booking is a Chamber catalog surface and
// sales stay gated — nothing in this module prices anything.
import { DiscoveryFlight } from './discovery-flight.js';
import { SituationRotation } from './discovery-rotation.js';
import { DiscoveryConversation, DF_PRIORITY } from './discovery-conversation.js';
import { lineById as originalLine, DISCOVERY_CLIPS } from './discovery-narration.js';
import { EXPANDED_INDEX, DISCOVERY_CLIPS_EXPANDED } from './discovery-narration-expanded.js';
import { AEROSPACE_COMPANY, airportByCity } from './howard-rice-aerospace.js';

/** The recorded clip for any line in the 1,000-voice library — the
 *  floor's own clip maps (hash-named files, the narrator convention). */
export function clipUrlFor(id) {
  if (originalLine(id)) return DISCOVERY_CLIPS[id] || null;
  if (EXPANDED_INDEX.has(id)) return DISCOVERY_CLIPS_EXPANDED[id] || null;
  return null;
}

/** Coaching beats offered on entering each derived sub-phase. All are
 *  situation slugs in the recorded expansion library (verified against
 *  EXPANDED_SITUATIONS by the school battery). */
export const LESSON_BEATS = Object.freeze({
  briefing: 'lesson-brief',
  preflight: 'preflight-teach',
  start: 'start-teach',
  taxi: 'taxi-teach',
  runup: 'runup-teach',
  takeoff: 'rotate-teach',
  climb: 'climb-teach',
  cruise: 'cruise-student',
  descent: 'descent-student',
  approach: 'approach-student',
  landing: 'cue-flare-coach',
  shutdown: 'after-landing',
  debrief: 'lesson-standards',
});
/** Periodic in-flight coaching cues per sub-phase (the cue-* library). */
export const LESSON_CUES = Object.freeze({
  climb: ['cue-climb-coach', 'cue-airspeed', 'cue-scan'],
  cruise: ['cue-trim', 'cue-heading', 'cue-scan', 'cue-nav-coach'],
  descent: ['cue-descent-coach', 'cue-airspeed'],
  approach: ['cue-pattern-coach', 'cue-airspeed', 'cue-crosswind-coach'],
  taxi: ['cue-taxi-coach'],
  runup: ['cue-runup-coach'],
});

/** Derive the coaching sub-phase from the flight + jet state. Pure —
 *  exported so the battery (and any HUD) reads the same truth. */
export function subPhaseOf(flight) {
  if (flight.phase === 'preflight') return flight.walk?.working || flight.walk?.done?.size ? 'preflight' : 'briefing';
  if (flight.phase === 'done') return 'debrief';
  if (flight.phase === 'crashed') return 'shutdown';
  if (flight.phase !== 'flight') return 'briefing';
  const j = flight.jet;
  if (!j.onGround) {
    if (flight.touchdown) return 'landing';
    if (j.agl < 90 && j.vy < -1.5) return 'approach';
    if (j.vy < -1) return 'descent';
    if (j.agl < 260 && j.vy > 1) return 'climb';
    if (j.vy > 1) return 'climb';
    return 'cruise';
  }
  if (flight.touchdown) return 'shutdown';
  if (j.gs > 12) return 'takeoff';
  if (j.gs > 0.5) return 'taxi';
  return flight.liftoffKt === null && flight.t > 20 ? 'runup' : 'start';
}

export class FlightSchool {
  /**
   * @param {object} o
   * @param {string} o.cityId  'kcmo' | 'stl' | 'chicago' | 'okc'
   * @param {number|string} o.seed  session seed — the rotation is
   *   seeded, so a lesson replays clip-for-clip.
   * @param {object} [o.voice]  floor voice adapter { speak(text, id) } —
   *   the recorded-clip path; receives every line the school speaks,
   *   originals through the flight itself, expansion lines through
   *   the conversation engine.
   * @param {string} [o.weather]
   * @param {Function} [o.now]  injected clock for the conversation
   *   engine (ms); defaults to the lesson's own elapsed time.
   */
  constructor({ cityId = 'kcmo', seed = 1, voice = null, weather = 'calm', now = null } = {}) {
    const airport = airportByCity(cityId);
    if (!airport) throw new Error('no Howard Rice Aerospace airport for city: ' + cityId);
    this.airport = airport;
    this.company = AEROSPACE_COMPANY;
    // The instructor on duty: the airport's first roster citizen. At
    // KMKC that is the Discovery pilot the floor already carries.
    this.instructor = airport.instructors[0];
    this.flight = new DiscoveryFlight({ mode: 'lesson', weather, pilot: this.instructor, voice });
    this.rotation = new SituationRotation({ seed: `${seed}:${airport.field.id}` });
    this.spoken = []; // every expansion line actually dispatched, in order
    this.conversation = new DiscoveryConversation({
      now: now || (() => this.flight.t * 1000),
      sink: (item) => {
        const line = item.line || item;
        this.spoken.push(line.id);
        if (voice) voice.speak(line.text, line.id);
        this.flight.log.push({ t: +this.flight.t.toFixed(1), who: 'instructor', text: line.text, line: line.id, via: 'expansion' });
        return true;
      },
    });
    this._sub = null; this._lastCueAt = -Infinity; this._briefed = false;
    this.conversation.setPhase('briefing');
  }

  /** Offer one recorded coaching line for the current sub-phase. */
  _offer(beat, priority = DF_PRIORITY.COLOR) {
    if (!beat || !this.rotation.poolSize(beat)) return null;
    const line = this.rotation.next(beat);
    if (!line) return null;
    const r = this.conversation.say(line, { priority });
    return r === 'dropped' ? null : line.id;
  }

  /** Advance the lesson. Input is the student's own control input —
   *  the same shape DiscoveryFlight/JetCore take. The student flies;
   *  the instructor talks, cues, and (inside the flight) takes over
   *  only when the approach leaves tolerances, as briefed. */
  step(dt, input = {}) {
    this.flight.step(dt, input);
    const sub = subPhaseOf(this.flight);
    if (sub !== this._sub) {
      this._sub = sub;
      this.conversation.setPhase(sub === 'briefing' ? 'briefing' : sub);
      this._offer(LESSON_BEATS[sub], sub === 'approach' || sub === 'landing' ? DF_PRIORITY.RESPONSE : DF_PRIORITY.COLOR);
      this._lastCueAt = this.flight.t;
    } else if (this.flight.phase === 'flight' && this.flight.t - this._lastCueAt > 25) {
      const cues = LESSON_CUES[sub];
      if (cues && cues.length) { this._offer(cues[Math.floor(this.flight.t / 25) % cues.length]); this._lastCueAt = this.flight.t; }
    }
    this.conversation.tick();
    return this;
  }

  /** The student works the walkaround by hand (delegates to the sim). */
  work() { return this.flight.work(); }
  remedy() { return this.flight.remedy(); }
  /** Start the flight — the flight itself refuses until the
   *  walkaround is honestly done (stations worked, findings handled). */
  startFlight() { return this.flight.startFlight(); }
  /** Mark the currently-playing clip finished (the audio adapter's
   *  onended) so the conversation engine dispatches the next line. */
  utteranceDone() { return this.conversation.utteranceDone(); }

  /** The lesson report: the flight's own graded report card, under
   *  the company's letterhead, with the expansion-voice accounting. */
  reportCard() {
    const card = this.flight.reportCard();
    return {
      ...card,
      company: this.company.name,
      school: `${this.company.name} Flight School — ${this.airport.field.id} ${this.airport.field.name}`,
      city: this.airport.city,
      instructor: this.instructor,
      expansionLinesSpoken: [...this.spoken],
      expansionDraws: this.rotation.draws.length,
      rotationHash: this.rotation.sequenceHash ? this.rotation.sequenceHash() : null,
      voiceLibrary: { originals: 63, expansion: 937, total: 1000 },
    };
  }
  flightLog() {
    return {
      ...this.flight.flightLog(),
      schema: 'blueback-afrosphere-flight-school-1',
      experience: `Pilot Lesson — ${this.company.name}, ${this.airport.field.id}`,
      field: `${this.airport.field.id} — ${this.airport.field.name}`,
      instructor: this.instructor,
    };
  }
}
