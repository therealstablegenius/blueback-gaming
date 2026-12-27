// KMKC AMBIENCE — the fictional tower frequency as background life for the
// airport district, distinct from the KMKC scenario deck (kmkc-scenarios.js):
// the deck is a lesson you answer; this is the airfield breathing around you —
// runway states rotating through the SimKit tower frames (simkit-aviation.js)
// and tower chatter between the same fictional BLUE callsigns, on the shared
// SimKit EventBus with the layer's own local Telemetry. Additive only: it
// renders nothing and decides nothing; the host game shows what it likes.
// DISCLAIMER (carried from the kit): all fictional. No real aircraft, callsigns,
// procedures, clearances, frequencies or operating limits are used or implied.
import { EventBus, Telemetry } from './simkit-core.js';
import { ATC_FRAMES } from './simkit-aviation.js';
import { KMKC_DISCLAIMER } from './kmkc-scenarios.js';

export const AMBIENCE_DISCLAIMER = KMKC_DISCLAIMER;

/** Tower chatter, written for the game's fictional field: calm, procedural, unhurried. */
export const AMBIENT_CHATTER = Object.freeze([
  'Tower: BLUE 21, wind calm, you are number one at the hold — sit tight, we will bring you up shortly.',
  'Ground: BLUE 34, taxi at your discretion, give way to the fuel truck crossing at the apron.',
  'Tower: BLUE 56, you are on a long final in the picture — report the river bend.',
  'Ground: maintenance one, cross the numbers when the departure is clear of the fence.',
  'Tower: all stations, the field is quiet this hour — keep calls short and readbacks shorter.',
  'BLUE 21: tower, holding short, ready when you are. — Tower: roger, BLUE 21, expect a short wait.',
  'Ground: BLUE 34, park facing the beacon, chocks in, and mind the painted line.',
  'Tower: BLUE 56, the pattern is yours alone for a while — make it a good one.',
]);

export class KmkcAmbience {
  constructor() {
    this.bus = new EventBus();
    this.telemetry = new Telemetry(this.bus);
    this.tick = 0;
  }
  /**
   * One beat of airport air: the next tower frame in rotation and the next
   * line of chatter, emitted on the bus as 'ambience' for the host to render
   * however it renders the district. Deterministic rotation — the same beat
   * number always tells the same story.
   */
  next() {
    const frame = ATC_FRAMES[this.tick % ATC_FRAMES.length];
    const line = AMBIENT_CHATTER[this.tick % AMBIENT_CHATTER.length];
    const beat = { tick: this.tick, runway: frame.runway, traffic: frame.items.map(([callsign, , , state]) => ({ callsign, state })), line };
    this.tick++;
    this.bus.emit('ambience', beat);
    return beat;
  }
  log(meta = {}) { return this.telemetry.json({ game: 'kc-3d-kmkc-ambience', ...meta }); }
}
