// PRE-SAIL CHECKLIST — River Run's ScenarioEngine deck, in the pattern the
// SimKit classroom modules proved: a short deck of decisions, focus() walks
// the stations, submit() checks the call. Built on the shared SimKit runtime
// (simkit-core.js) per institute/SIMKIT.md: opt-in, the game keeps its own
// boat, plates and loop. The stations walk the boat rig's own stations
// (simkit-rig.js: bow, helm, tank, stern). Telemetry is local and bounded
// only — no personal data, nothing leaves the page. River seamanship as the
// game teaches it; not a substitute for real boating instruction or the law
// of the river.
import { ScenarioEngine, EventBus, Telemetry, downloadLog } from './simkit-core.js';
import { RIG_REGISTRY } from './simkit-rig.js';

const S = (id, name, role, lesson, question, choices, answer = 0, fault = false) => ({ id, name, role, lesson, question, choices, answer, fault });

export const PRESAIL_STEPS = Object.freeze([
  S('ps-fuel', 'Fuel — the tank station', 'tank', 'Speed is a budget decision: 1.2 gallons a mile at cruise, 3.8 at full send. The run is 365 river miles and the tank is 120. You do the arithmetic at the dock, not at mile 200.', 'The gauge reads three quarters. Kansas City to Lexington is 50 miles, and the next fuel dock is there.', ['Top her off here; fuel at the Home Slip is the cheapest on the run.', 'Run it; three quarters is plenty and time is wasting.'], 0, false),
  S('ps-chart', 'Chart and channel — the helm', 'helm', 'The light water between the buoys is the channel. The chartplotter shows it; the sounder tells the truth about what is under you right now. Both, every leg.', 'Fog is sitting on the water below the bridge and the GPS chart is a season old.', ['Trust the sounder over the chart, slow down, and stay mid-channel.', 'Trust the chart; it was right yesterday.'], 0, true),
  S('ps-lines', 'Lines and fenders — bow and stern', 'bow', 'A boat is only tied up as well as her worst line. Check bow and stern lines and the fenders before you cast off, and coil what you cast.', 'The stern line is chafed halfway through where it crosses the cleat.', ['Swap it for the spare line before casting off.', 'It held last night; it will hold today.'], 0, false),
  S('ps-hazards', 'Hazards — what the river hides', 'helm', 'Wing dikes reach out under the surface, snags ride low after rain, and sandbars move. The chart shows most of them. Most is not all.', 'Rain upriver last night; the gauge is up a foot and the water is carrying timber.', ['Expect snags and floating timber; keep a lookout forward and a hand near the throttle.', 'High water means deep water everywhere; run the fast line.'], 0, true),
  S('ps-barges', 'Barges — the right of weight', 'helm', 'A loaded tow is slow, huge, and always right — not by rule but by physics. It cannot stop and it cannot turn for you. Give it the channel and take the slack water.', 'A tow is coming up around the bend, pushing into the channel you are running.', ['Slow early, move to the slack side, and let the tow have the channel.', 'Hold your line; you are smaller and quicker, it will see you.'], 0, true),
  S('ps-patrol', 'The patrol — Howard’s water', 'stern', 'No-wake zones, speed past the marinas, and your paperwork in order. Howard fines $125–$300, and three unpaid strikes impound the boat. Clean water is cheap insurance.', 'You are running late past a marina with a no-wake buoy line and nobody in sight.', ['Ease off to no wake through the zone; late is cheaper than the fine.', 'Open her up; there is nobody here to fine you.'], 0, true),
  S('ps-weather', 'Weather and light — the day’s plan', 'bow', 'Fog banks at dawn, weather by afternoon, and the plates go dark at night whether you are ready or not. A run is planned in legs between houseboats, not in one pull.', 'Dawn fog, a 90-mile leg to Boonville, and your fatigue already up from yesterday’s run.', ['Run the short leg to Lexington, rest at the houseboat, then decide.', 'Push the full 90; you can sleep when you tie up.'], 0, false),
  S('ps-castoff', 'Cast off — the decision', 'helm', 'The checklist is not a ritual; it is the moment the run is still free to cancel. Everything unresolved gets resolved here, or it gets resolved by the river at river prices.', 'One item is still open: the spare line is aboard but not rigged, and the sounder flickered once at the dock.', ['Fix both before casting off; the river will not wait for you to be ready.', 'Cast off; you can rig the line underway and watch the sounder.'], 0, true),
]);

/** Start the checklist: a ScenarioEngine on the deck, walking the rig's stations, with local SimKit telemetry. */
export function createPreSail() {
  const rig = RIG_REGISTRY.get('river-run-boat');
  const bus = new EventBus();
  const telemetry = new Telemetry(bus);
  const engine = new ScenarioEngine(PRESAIL_STEPS, bus);
  return {
    rig, engine, bus, telemetry,
    stations: rig.stations(),
    log: (meta = {}) => telemetry.json({ game: 'river-run-presail', rig: rig.id, ...meta }),
    exportLog(format = 'json') {
      const meta = { game: 'river-run-presail', rig: rig.id };
      downloadLog(format === 'csv' ? telemetry.csv(meta) : telemetry.json(meta), format, 'river-run-presail-log');
    },
  };
}
