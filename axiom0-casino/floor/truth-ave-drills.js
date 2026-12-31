// TRUTH AVE DRILLS — short SimKit side-missions between episodes.
// Built on the Blueback SimKit runtime (simkit-core.js) per institute/SIMKIT.md:
// opt-in import, the game keeps its own streets, saves and loop. A drill is a
// ScenarioEngine deck: focus() walks the steps, submit() checks the call.
// Telemetry is local and bounded only — no personal data, nothing leaves the page.
// Drills register alongside STREET_JOBS without touching prospect-core.js:
// resolveJob() checks the episode index first, then the drill index, so
// Episodes 1–26 (ep001–ep026) resolve exactly as before.
import { STREET_JOBS, jobById } from './prospect-core.js';
import { ScenarioEngine, EventBus, Telemetry, downloadLog } from './simkit-core.js';

const S = (id, name, role, lesson, question, choices, answer = 0, fault = false) => ({ id, name, role, lesson, question, choices, answer, fault });

export const DRILL_JOBS = Object.freeze([
  Object.freeze({
    id: 'drill-pedestrian', name: 'THE CROSSWALK DRILL', rank: 0, time: 180, pay: 40, rep: 20, drill: true,
    brief: 'Pedestrian drills on the crew\'s own streets: Troost & 33rd, Prospect & 31st, Linwood, and the Vine. Read the corner before the corner reads you.',
    scenario: Object.freeze([
      S('pd-approach', 'The approach — Troost & E 33rd St', 'driver', 'A crosswalk is a decision made half a block early. Scan the curbs, the parked cars and the bus stop before you reach the paint.', 'A kid at the 33rd St bus stop is chasing a ball toward the curb. Your light is green.', ['Slow early and cover the brake.', 'Hold your speed; the light is yours.'], 0, true),
      S('pd-yield', 'Yielding — Prospect & E 31st St', 'driver', 'A pedestrian in the crosswalk with the signal has the right of way, whether or not they have seen you.', 'A woman is mid-crosswalk on Prospect, looking at her phone, walking with the signal.', ['Stop and let her clear the lane.', 'Edge around behind her; she is almost across.'], 0, true),
      S('pd-blind', 'The blind corner — Prospect & E 31st St', 'spotter', 'A parked box truck eats the whole sightline. The corner is not clear just because you cannot see anyone.', 'You cannot see the crosswalk behind the truck. A gap in traffic opens.', ['Creep forward until you can actually see the crosswalk.', 'Take the gap; no one visible means no one there.'], 0, true),
      S('pd-night', 'Night work — Linwood Blvd', 'driver', 'At night a pedestrian in dark clothes is a shadow until your headlights land. Slow down enough to out-see your lights.', 'Rain on Linwood, a figure in black stepping off the median, no crosswalk.', ['Ease off and be ready to stop; expect a second figure.', 'Flash the high beams and keep rolling.'], 0, true),
      S('pd-school', 'The guard — 18th & Vine', 'driver', 'A crossing guard\'s sign outranks your schedule and your light. When the guard is out, the block belongs to the kids.', 'The guard at the Vine raises the stop paddle as your light turns green.', ['Stop. The paddle is the light now.', 'Go on the green; the guard sees you.'], 0, true),
    ]),
  }),
  Object.freeze({
    id: 'drill-lowbridge', name: 'THE LOW BRIDGE DRILL', rank: 0, time: 180, pay: 40, rep: 20, drill: true,
    brief: 'Height drills for the crew van and the box truck: the Independence Ave rail underpass and the low span on the east side. Know your height before the bridge tells you.',
    scenario: Object.freeze([
      S('lb-height', 'Know your height', 'driver', 'The drill starts at the yard, not at the bridge. Your vehicle height is a number you carry, not a guess you make at the portal.', 'You are handed the keys to the tall crew van. Its height is not on your sheet.', ['Find the posted height on the van and write it on the route card.', 'Guess from the last van; they are all about the same.'], 0, false),
      S('lb-sign', 'Read the portal — Independence Ave underpass', 'driver', 'The clearance sign is the bridge\'s one warning, posted before the point of no return. Read it while you still have somewhere to go.', 'The portal sign reads 11 ft 6 in. Your route card says the van is 11 ft 9 in.', ['Take the signed alternate while you still can.', 'Creep up and eyeball it; signs run conservative.'], 0, true),
      S('lb-plan', 'Plan the out', 'spotter', 'A good route names the miss before it happens: the street you turn off on if the span is too low, chosen while the map is open.', 'Your delivery sits one block past the low span on the east side.', ['Route around by Troost and come in from the far side.', 'Run straight at it and decide at the portal.'], 0, false),
      S('lb-misjudge', 'The misjudge', 'driver', 'If you get it wrong, the bridge always wins the argument. Stopping early is a story; striking the span is a record.', 'Half a block out you realise the load sits higher than the card — the portal is right there.', ['Stop in the lane, hazards on, and back out with your spotter walking.', 'Squeeze under slow; the suspension will settle.'], 0, true),
      S('lb-report', 'After the drill', 'spotter', 'A near miss you report is a route fixed for the next driver. A near miss you hide is the next driver\'s strike.', 'You turned off in time, but the route card had the wrong height on it.', ['Correct the card and log the near miss for the crew.', 'Say nothing; you made it, that is what counts.'], 0, false),
    ]),
  }),
]);

export function drillJobById(id) { return DRILL_JOBS.find((j) => j.id === id) || null; }
export function allStreetJobs() { return [...STREET_JOBS, ...DRILL_JOBS]; }
export function resolveJob(id) { return jobById(id) || drillJobById(id); }

/** Start a drill: a ScenarioEngine on the job's deck, with local SimKit telemetry. */
export function startDrill(id) {
  const job = drillJobById(id); if (!job) return null;
  const bus = new EventBus();
  const telemetry = new Telemetry(bus);
  const engine = new ScenarioEngine(job.scenario, bus);
  return { job, engine, bus, telemetry, log: (meta = {}) => telemetry.json({ game: 'truth-ave-drills', drill: id, ...meta }) };
}

/**
 * The player's own practice log for a drill session: the run's decisions and
 * dwell, as a downloaded JSON or CSV file (schema blueback-simkit-1). Local
 * only — the log is written by the browser to the player's machine; nothing
 * is uploaded and it holds no personal data.
 */
export function downloadDrillLog(session, format = 'json') {
  if (!session?.telemetry) return false;
  const meta = { game: 'truth-ave-drills', drill: session.job.id };
  downloadLog(format === 'csv' ? session.telemetry.csv(meta) : session.telemetry.json(meta), format, 'truth-ave-drill-log');
  return true;
}
