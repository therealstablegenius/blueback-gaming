// DISCOVERY FLIGHT — FULL NARRATION (Howard, 2026-12-26: "this should be
// fully narrated"). Every written line of the Wheeler discovery flight has
// a recording, and the flight is narrated end to end in both modes —
// welcome, weather, walkaround, runup, the roll, every circuit leg, the
// approach, shutdown, and the debrief read aloud. No silent gaps.
//
// THE WIRING IS THE HOUSE WIRING, not a new invention:
//   - TRIGGER: the flight's say() calls voice.speak(text) — the SimKit
//     AudioEngine path (simkit-core.js), the framework's own voice call.
//   - PLAYER: the casino floor's Narrator (narrator.js) — the queue that
//     already serves the floor's recorded lines. It swaps the robot voice
//     for the recording of the exact words; words with no recording are
//     left to the AudioEngine robot, exactly as the floor narrator leaves
//     them. Clips are named by the narrator's own name(text) hash and
//     live in discovery-voice/ beside this module — the same sibling-
//     folder convention as said-voice/ and sexchun8-voice/.
//   - CLIPS: rendered by the house TTS pipeline (the one that produced
//     the KC3D full narration): /opt/hatch/bin/tts speak in Ziggy's
//     narration voice (avocado_v2:vdc_12430), ffmpeg-normalized to mono
//     64 kbps MP3. The generation manifest keeps the KC3D shape
//     {key, cat, text, speed, out}.
// The one extension, in the same shape: DISCOVERY_SCRIPT below is the
// authoring table (line id, mode, beat, text). The runtime keys on text
// like the rest of the floor; the ids exist so the script, the clips and
// the flight log can be audited against each other line by line.
import { Narrator, name } from './narrator.js';
import { AudioEngine } from './simkit-core.js';
import { FLIGHT_DISCLAIMER } from './chamber-flight.js';

// ---------------------------------------------------------------------------
// THE SCRIPT. `src: 'sim'` lines are the experience's own words, verbatim
// (discovery-flight.js, kmkc-action.js, chamber-flight.js) — never
// rewritten. `src: 'connective'` lines were written for the silent
// stretches, in the pilot's register. mode: guest | lesson | both.
// ---------------------------------------------------------------------------
export const DISCOVERY_SCRIPT = Object.freeze([
  // -- booking / briefing -------------------------------------------------
  { id: 'df-both-disclaimer', mode: 'both', beat: 'session start (on attach, before the welcome)', src: 'sim', text: FLIGHT_DISCLAIMER },
  // -- welcome + weather --------------------------------------------------
  { id: 'df-g-welcome', mode: 'guest', beat: 'constructor — welcome aboard', src: 'sim', text: 'Welcome aboard. I\u2019m your pilot out of Wheeler — first we walk her around together, then we go see the city.' },
  { id: 'df-l-welcome', mode: 'lesson', beat: 'constructor — welcome aboard', src: 'sim', text: 'Welcome to your first lesson. You\u2019ll work the walkaround, then the controls are yours — I\u2019ll talk, and my hands stay close.' },
  { id: 'df-both-weather-calm', mode: 'both', beat: 'constructor — weather brief', src: 'connective', text: 'Weather\u2019s a gift this morning — calm air, clear sky. Kansas City will sit still for her portrait.' },
  { id: 'df-both-weather-crosswind', mode: 'both', beat: 'constructor — weather brief', src: 'connective', text: 'Weather note: a crosswind, twelve knots off the west. Nothing to fear — she\u2019ll crab a little, and so will we.' },
  { id: 'df-both-weather-gusty', mode: 'both', beat: 'constructor — weather brief', src: 'connective', text: 'Weather note: a gusty front, sixteen knots and restless. We\u2019ll fly her firmly and keep the circuit snug.' },
  // -- the walkaround, station by station ---------------------------------
  { id: 'df-st-prop', mode: 'both', beat: 'walkaround — prop & spinner worked', src: 'connective', text: 'Prop\u2019s honest — smooth through the arc, spinner tight. Good hands make good flights.' },
  { id: 'df-st-cowl', mode: 'both', beat: 'walkaround — cowl opened', src: 'connective', text: 'Cowl\u2019s open — that\u2019s where you look before the engine ever has to prove itself.' },
  { id: 'df-find-nest', mode: 'both', beat: 'walkaround — finding at the cowl', src: 'sim', text: 'A bird\u2019s nest packed against the baffling.' },
  { id: 'df-remedy-nest', mode: 'both', beat: 'walkaround — nest cleared', src: 'connective', text: 'Nest\u2019s out, baffling clear. Birds build fast at Wheeler — we check every time.' },
  { id: 'df-st-wing-l', mode: 'both', beat: 'walkaround — left wing walked', src: 'connective', text: 'Left wing walked — surfaces free, hinges honest, nothing hanging that shouldn\u2019t.' },
  { id: 'df-st-tire', mode: 'both', beat: 'walkaround — at the left tire', src: 'connective', text: 'Down at the tire — your thumb tells you more than the gauge sometimes.' },
  { id: 'df-find-soft-tire', mode: 'both', beat: 'walkaround — finding at the tire', src: 'sim', text: 'The left tire is soft — she\u2019d pull on the roll.' },
  { id: 'df-remedy-soft-tire', mode: 'both', beat: 'walkaround — tire pumped', src: 'connective', text: 'Tire\u2019s pumped to pressure — she\u2019ll roll straight now.' },
  { id: 'df-st-sump', mode: 'both', beat: 'walkaround — sump drained', src: 'connective', text: 'Sump drained and read — fuel tells the truth in a clear cup.' },
  { id: 'df-find-water', mode: 'both', beat: 'walkaround — finding at the sump', src: 'sim', text: 'Water beads in the sample. Drain her again.' },
  { id: 'df-remedy-water', mode: 'both', beat: 'walkaround — sump drained again', src: 'connective', text: 'Drained her again — now work the sump once more and read what comes out.' },
  { id: 'df-st-sump-clean', mode: 'both', beat: 'walkaround — sump re-worked clean', src: 'connective', text: 'Second drain runs clean — that\u2019s how water leaves an aeroplane: patiently, before flight.' },
  { id: 'df-st-tail', mode: 'both', beat: 'walkaround — tail & rudder worked', src: 'connective', text: 'Tail worked — rudder free stop to stop. She\u2019ll steer where you point her.' },
  { id: 'df-both-preflight-done', mode: 'both', beat: 'walkaround complete', src: 'connective', text: 'That\u2019s the walkaround — every station worked, every finding handled. She\u2019s ready. So are we.' },
  { id: 'df-both-refused', mode: 'both', beat: 'start refused — walkaround incomplete', src: 'connective', text: 'Not yet — she doesn\u2019t fly on a skipped inspection. Finish the walkaround, and then we\u2019ll go see the city.' },
  // -- runup, roll, liftoff ------------------------------------------------
  { id: 'df-g-runup', mode: 'guest', beat: 'startFlight — runup clean', src: 'sim', text: 'Runup\u2019s clean. Wheeler Tower, Discovery One is ready — and away we go.' },
  { id: 'df-l-runup', mode: 'lesson', beat: 'startFlight — runup clean, controls handed over', src: 'sim', text: 'Runup\u2019s clean. Your controls: full power, ease her off at fifty-five, climb for three hundred metres. I\u2019ll be right here.' },
  { id: 'df-leg-downtown', mode: 'both', beat: 'departure — first leg', src: 'connective', text: 'First leg takes us downtown — watch the skyline stand up as we climb. This is the part where people fall for this city.' },
  { id: 'df-both-rolling', mode: 'both', beat: 'takeoff roll begins', src: 'connective', text: 'Rolling — power\u2019s in, runway\u2019s ours.' },
  { id: 'df-g-liftoff', mode: 'guest', beat: 'liftoff', src: 'sim', text: 'And we\u2019re flying. Feel her lighten — that\u2019s Wheeler falling away.' },
  { id: 'df-l-liftoff', mode: 'lesson', beat: 'liftoff — the student flew it', src: 'sim', text: 'You\u2019re flying her. That moment never gets old — climb on, gentle hands.' },
  // -- the circuit ----------------------------------------------------------
  { id: 'df-chat-downtown', mode: 'both', beat: 'waypoint — Downtown Kansas City', src: 'sim', text: 'Downtown off the left wing — the Power & Light roof, the library\u2019s bookshelf, City Hall where the tower cab gives us our clearances.' },
  { id: 'df-next-riverfront', mode: 'both', beat: 'waypoint call — next', src: 'sim', text: 'Next: The Riverfront.' },
  { id: 'df-chat-riverfront', mode: 'both', beat: 'waypoint — The Riverfront', src: 'sim', text: 'The Missouri riverfront — the river that named the town twice. Wheeler sits on its bank; we\u2019ll be home over it.' },
  { id: 'df-next-stadiums', mode: 'both', beat: 'waypoint call — next', src: 'sim', text: 'Next: The Stadiums District.' },
  { id: 'df-chat-stadiums', mode: 'both', beat: 'waypoint — The Stadiums District', src: 'sim', text: 'East side now — the stadiums district. On a game night this whole bowl of parking lots glows.' },
  { id: 'df-next-truth-ave', mode: 'both', beat: 'waypoint call — next', src: 'sim', text: 'Next: The Truth Ave Corridor.' },
  { id: 'df-leg-eastside', mode: 'both', beat: 'the long leg — stadiums to Truth Ave', src: 'connective', text: 'Now the long leg east and south — settle in. The stadiums behind us, Truth Ave ahead, and the whole East Side spread out like a map of where we\u2019re from.' },
  { id: 'df-chat-truth-ave', mode: 'both', beat: 'waypoint — The Truth Ave Corridor', src: 'sim', text: 'Troost Avenue running south under us — the Truth Ave corridor, straight as a ruled line through the East Side.' },
  // -- first-lesson instruction ----------------------------------------------
  { id: 'df-l-cue-drift-downtown', mode: 'lesson', beat: 'instructor cue — drifted from the route', src: 'sim', text: 'Easy — Downtown Kansas City is the other way. Roll gently toward it and let her come around.' },
  { id: 'df-l-cue-drift-riverfront', mode: 'lesson', beat: 'instructor cue — drifted from the route', src: 'sim', text: 'Easy — The Riverfront is the other way. Roll gently toward it and let her come around.' },
  { id: 'df-l-cue-drift-stadiums', mode: 'lesson', beat: 'instructor cue — drifted from the route', src: 'sim', text: 'Easy — The Stadiums District is the other way. Roll gently toward it and let her come around.' },
  { id: 'df-l-cue-drift-truth-ave', mode: 'lesson', beat: 'instructor cue — drifted from the route', src: 'sim', text: 'Easy — The Truth Ave Corridor is the other way. Roll gently toward it and let her come around.' },
  { id: 'df-l-cue-climb', mode: 'lesson', beat: 'instructor cue — below the cruise band', src: 'sim', text: 'She wants to climb a touch — a little more power, nose easy.' },
  { id: 'df-l-cue-descend', mode: 'lesson', beat: 'instructor cue — above the cruise band', src: 'sim', text: 'Ease her down toward the cruise band — no hurry, small hands.' },
  // -- home: final, touchdown, shutdown ---------------------------------------
  { id: 'df-g-final', mode: 'guest', beat: 'circuit complete — turning home (pilot flies the approach)', src: 'connective', text: 'That\u2019s the circuit — turning for home now. Wheeler\u2019s runway is waiting, and I\u2019ll bring her down the way we came up: gently.' },
  { id: 'df-l-final', mode: 'lesson', beat: 'circuit complete — the student brings her home', src: 'sim', text: 'That\u2019s the circuit. Bring her home — line up for runway 01 at Wheeler, flaps as you need them, aim for sixty-five on final. I\u2019ve got the tolerances; you\u2019ve got the aeroplane.' },
  { id: 'df-l-takeover', mode: 'lesson', beat: 'approach left the tolerances — the pilot takes the landing', src: 'sim', text: 'I have the controls — my aeroplane. Watch the hands, feel how she settles. The landing is mine this time; the next one is yours.' },
  { id: 'df-both-td-ok', mode: 'both', beat: 'touchdown — a good one', src: 'sim', text: 'Welcome home. That\u2019s a discovery flight in the logbook.' },
  { id: 'df-both-td-firm', mode: 'both', beat: 'touchdown — a firm one', src: 'sim', text: 'We\u2019re down — firmly. The debrief will be honest, and kind.' },
  { id: 'df-both-crash', mode: 'both', beat: 'the flight ends the hard way', src: 'connective', text: 'We\u2019re down — down hard. Sit still a moment. The debrief will be honest, and we\u2019ll fly again.' },
  { id: 'df-both-shutdown', mode: 'both', beat: 'stopped on the strip — shutdown', src: 'connective', text: 'Engine\u2019s off, mixture lean, mags cold. The aeroplane rests — and Kansas City keeps the memory.' },
  // -- the debrief, read aloud --------------------------------------------------
  { id: 'df-db-intro-guest', mode: 'guest', beat: 'debrief — opening', src: 'connective', text: 'Now the debrief — the part where a flight becomes a lesson you keep. Here\u2019s how it reads.' },
  { id: 'df-db-intro-lesson', mode: 'lesson', beat: 'debrief — opening', src: 'connective', text: 'Now the debrief — honest and kind, the way instruction should be. Here\u2019s how your first lesson reads.' },
  { id: 'df-db-d1-ok', mode: 'both', beat: 'debrief — walkaround verdict, good', src: 'connective', text: 'First, the walkaround: every station worked by hand, and every finding handled before the prop ever turned. That\u2019s where safe flights are born.' },
  { id: 'df-db-d1-no', mode: 'both', beat: 'debrief — walkaround verdict, lacking', src: 'connective', text: 'First, the walkaround: it wasn\u2019t complete — and everything after it inherits that. We walk her fully next time.' },
  { id: 'df-db-d2-ok', mode: 'both', beat: 'debrief — circuit verdict, good', src: 'connective', text: 'The circuit: flown in order — downtown, the riverfront, the stadiums, Truth Ave — the whole tour, no shortcuts.' },
  { id: 'df-db-d2-no', mode: 'both', beat: 'debrief — circuit verdict, lacking', src: 'connective', text: 'The circuit: not completed in order. Some of the city went unseen this time; the route keeps.' },
  { id: 'df-db-d3-ok', mode: 'both', beat: 'debrief — arrival verdict, good', src: 'connective', text: 'Home again: down at Wheeler, on the strip, at a kindness of a descent rate. Textbook enough for the logbook.' },
  { id: 'df-db-d3-no', mode: 'both', beat: 'debrief — arrival verdict, lacking', src: 'connective', text: 'The arrival: down, but not on the mark — firm, or off the strip. It\u2019s in the log honestly, and it\u2019s the first thing we polish.' },
  { id: 'df-db-d4-guest', mode: 'guest', beat: 'debrief — the ride verdict', src: 'connective', text: 'And the ride itself: the city from above, a pilot who loves it, and a guest who\u2019ll never see Kansas City quite the same way.' },
  { id: 'df-db-d4-lesson', mode: 'lesson', beat: 'debrief — the lesson verdict', src: 'connective', text: 'And the lesson: real time at the controls, cues when you drifted, help when you needed it — that\u2019s how pilots are made.' },
  { id: 'df-db-score-high', mode: 'both', beat: 'debrief — score, strong band', src: 'connective', text: 'The score: strong — the kind of flight that makes a pilot, or reminds one why they fly.' },
  { id: 'df-db-score-mid', mode: 'both', beat: 'debrief — score, middle band', src: 'connective', text: 'The score: a fair middle — real flying, honestly graded, with clear things to polish.' },
  { id: 'df-db-score-low', mode: 'both', beat: 'debrief — score, low band', src: 'connective', text: 'The score is low, and it stays in the log — because the next flight is where it gets answered.' },
  { id: 'df-db-close-guest', mode: 'guest', beat: 'debrief — closing', src: 'connective', text: 'Thank you for flying with the Chamber. Wheeler will be here when the sky calls again — and it will.' },
  { id: 'df-db-close-lesson', mode: 'lesson', beat: 'debrief — closing', src: 'connective', text: 'Same time next lesson — the controls will be waiting, and so will I. Good flying, student.' },
]);

export const lineById = (id) => DISCOVERY_SCRIPT.find(l => l.id === id);
export const lineText = (id) => lineById(id)?.text;
/** Clip file for a line, the narrator's own naming: name(text) in the
 *  sibling discovery-voice/ folder. */
export const clipFile = (text) => name(text) + '.mp3';
export const DISCOVERY_CLIPS = Object.freeze(Object.fromEntries(
  DISCOVERY_SCRIPT.map(l => [l.id, 'discovery-voice/' + clipFile(l.text)])));

const HERE = /^http/.test(import.meta.url) ? new URL('./', import.meta.url).href : '';

/** The recorded voice for the flight, on the house parts: a floor
 *  Narrator holding this experience's clips, with the SimKit AudioEngine
 *  as the robot fallback for any words that have no recording — the same
 *  division of labour as the floor narrator's speech takeover. */
export class DiscoveryVoice {
  constructor({ narrator, engine, makeUtterance, from } = {}) {
    this.narrator = narrator || new Narrator({
      have: new Set(DISCOVERY_SCRIPT.map(l => name(l.text))),
      from: from !== undefined ? from : HERE + 'discovery-voice/',
    });
    this.engine = engine || new AudioEngine();
    this.makeUtterance = makeUtterance || ((text) => {
      try { return globalThis.SpeechSynthesisUtterance ? new SpeechSynthesisUtterance(text) : null; }
      catch { return null; }
    });
    this.played = []; // line ids, in the order the voice took them
  }
  /** Speak one scripted line (by id) — or any text, resolved by its words. */
  speak(text, id = null) {
    const clip = this.narrator.find(text);
    if (!clip) return this.engine.speak(text); // no recording: the robot, as the floor leaves it
    const u = this.makeUtterance(text);
    if (u) this.narrator.utter(u, clip);
    else this.narrator.read(text);
    if (id) this.played.push(id);
    return true;
  }
  wake() { this.narrator.wake?.(); }
  stop() { try { this.narrator.cancel(true); } catch { /* not playing */ } this.engine.stop(); }
}

/** Attach a voice to a flight: the disclaimer first (it stands at the
 *  door of the experience), then any lines the flight already spoke
 *  before the voice arrived (the welcome, the weather), then live —
 *  flight.say() speaks each new line as it is logged. Returns the voice. */
export function attachDiscoveryVoice(flight, voice = new DiscoveryVoice()) {
  flight.voice = voice;
  if (!flight._disclaimerSaid) {
    flight._disclaimerSaid = true;
    voice.speak(lineText('df-both-disclaimer'), 'df-both-disclaimer');
  }
  for (let i = flight._voicedCount || 0; i < flight.log.length; i++) {
    const e = flight.log[i];
    if (e.line) voice.speak(e.text, e.line);
  }
  flight._voicedCount = flight.log.length;
  return voice;
}
