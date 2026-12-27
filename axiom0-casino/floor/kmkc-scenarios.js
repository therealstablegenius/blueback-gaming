// KMKC SCENARIOS — the SimKit aviation layer for Kansas City in 3D's airport.
// Per institute/SIMKIT.md the shared runtime is opt-in and the host game keeps
// its own assets, camera and loop: this layer only adds ScenarioEngine decks
// (simkit-aviation.js: the fictional walkaround and the fictional tower
// frequency) beside the existing AirportTrafficView simulation. Telemetry is
// local and bounded only — no personal data, nothing leaves the page.
// DISCLAIMER (carried from the kit): these are fictional classroom scenarios
// for the game airport. No real aircraft procedures, clearances, frequencies
// or operating limits are used or implied.
import { ScenarioEngine, EventBus, Telemetry, AudioEngine } from './simkit-core.js';
import { FLIGHT_STEPS, ATC_STEPS, ATC_FRAMES } from './simkit-aviation.js';

export const KMKC_DISCLAIMER = 'Fictional classroom scenarios for the game airport. Not real aircraft procedures, clearances or operating limits.';

export class KmkcScenarioLayer {
  constructor() {
    this.bus = new EventBus();
    this.telemetry = new Telemetry(this.bus);
    this.audio = new AudioEngine(); // the layer's one audio path: SimKit's engine, not ad-hoc tones
    this.walkaround = new ScenarioEngine(FLIGHT_STEPS, this.bus);
    this.atc = new ScenarioEngine(ATC_STEPS, this.bus);
  }
  /** The tower scene frame (runway state + traffic items) paired with the current ATC step. */
  get atcFrame() { return ATC_FRAMES[this.atc.index] || ATC_FRAMES[0]; }
  focusAtc(i) { const step = this.atc.focus(i); return { step, frame: this.atcFrame }; }
  answerAtc(choice) { const ok = this.atc.submit(choice); this.audio.beep(ok ? 660 : 220, 0.07); return ok; }
  focusWalkaround(i) { return this.walkaround.focus(i); }
  answerWalkaround(choice) { const ok = this.walkaround.submit(choice); this.audio.beep(ok ? 660 : 220, 0.07); return ok; }
  get score() { return { walkaround: this.walkaround.score, atc: this.atc.score }; }
  get complete() { return this.walkaround.complete && this.atc.complete; }
  log(meta = {}) { return this.telemetry.json({ game: 'kc-3d-kmkc', ...meta }); }
}
