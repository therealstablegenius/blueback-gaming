/**
 * corridor-cab.js — Ezmerelda in the 18-wheeler dev-kit cab, riding
 * the I-70 corridor between Kansas City and St. Louis.
 *
 * The cab adapter feeds SimKit rig state in; she answers with
 * telemetry callouts and corridor companionship. Callouts are PURE
 * functions of state + edge triggers — the same state sequence always
 * produces the same callouts (the sims' determinism rule), with
 * per-alert cooldowns so she informs instead of nagging.
 *
 * Channel: 3 (crew band; the cab has no tower). Producer: the host
 * core's arbitrated path where isolation holds (cabinet / local
 * play); the cab's own audio path is the fallback everywhere else.
 * She is a voice in the cab, never a hand on the controls: this
 * module reads state and speaks. It issues no vehicle commands.
 */

import { createEzmereldaHost, EZ_PRIORITY } from './ezmerelda-host-core.js';
import { makeRotation } from './ezmerelda-stack.js';
import { DUO_PRIORITY } from './ziggy-voice.js';

/** Who speaks in the cab (chart amendment §B4): Ezmerelda rides as
 *  the cab's voice (telemetry + companionship); Ziggy guides — he
 *  narrates the corridor's landmarks and towns as they come up, the
 *  written parts of the road. */
export const VOICES = Object.freeze({
  ezmerelda: { channel: 3, tier: 'engine under isolation (cabinet/local); cab audio path otherwise', fallback: 'cab adapter audio path' },
  ziggy: { channel: 4, tier: 'guide narration on his package DNA; recorded/fallback tier off-engine', fallback: 'cab adapter audio path' }
});

/** Ziggy's landmark narration, keyed by landmark id from the
 *  corridor dataset; an unlisted landmark gets the generic line. */
export const LANDMARK_NARRATION = Object.freeze({
  'boonville-bridge': 'The Boonville bridge — the Missouri showing off. Railroad below, river wide, and two hundred fifty miles of road deciding which city it loves more. Neither. It loves the crossing.',
  'columbia': 'Columbia. College town, halfway heart of the corridor. The Columns stand on the quad like they\u2019ve got nowhere to be for two hundred years.',
  'gateway-arch': 'There she is. Six hundred thirty feet of stainless patience. St. Louis doesn\u2019t introduce itself any quieter than that.',
  'kc-union-station': 'Union Station behind us now — Kansas City\u2019s front hall. Everything east starts here.'
});
export const LANDMARK_GENERIC = 'Another mile, another Missouri town with a water tower and an opinion. The corridor is the story; the towns are its chapters.';

export const COMPANION_LINES = Object.freeze([
  'Boonville bridge is a pretty crossing in any light. Mind your following distance and enjoy it.',
  'Columbia coming up — halfway house of this whole run. Coffee towns are a gift; use one if you need it.',
  'Long road, good company. You drive, I\u2019ll keep the miles honest.',
  'St. Louis end of the line has the Arch waiting. Kansas City end has home. Either way, this corridor takes care of its own.'
]);

const DEFAULTS = Object.freeze({
  overspeedMarginMph: 5,
  overspeedCooldownSteps: 1800,   // 30 s at 60 steps/s
  brakeCooldownSteps: 3600,
  articulationDeg: 35,            // yard jackknife onset bracket
  articulationCooldownSteps: 1800,
  companionEverySteps: 216000     // ~1 h of steps between companion lines
});

export function createCabCompanion(deps = {}) {
  const { thresholds = {}, ...hostDeps } = deps;
  const cfg = { ...DEFAULTS, ...thresholds };
  const host = createEzmereldaHost({ surface: 'i70-corridor-cab', channel: 3, ...hostDeps });
  const nextCompanion = makeRotation(COMPANION_LINES);
  let stepCount = 0;
  let last = { overspeed: -Infinity, brake: -Infinity, articulation: -Infinity, companion: 0 };
  let wasOverspeed = false;
  let lastLandmark = null;

  function cooled(kind) { return stepCount - last[kind] >= cfg[kind + 'CooldownSteps']; }

  return {
    host,
    ziggy: host.ziggy,
    voices: VOICES,
    get available() { return host.available; },
    get stepCount() { return stepCount; },

    /**
     * Feed one fixed-step rig state. Returns the callouts fired this
     * step: [{ kind, priority, text, via }]. Deterministic: replaying
     * the same state sequence replays the same callouts.
     * state: { speedMph, speedLimitMph, brakeLinePsi, brakeLineMinPsi,
     *          articulationDeg, townName? }
     */
    step(state) {
      stepCount++;
      const fired = [];
      const fire = (kind, priority, text) => {
        const via = host.say(text, { priority, kind });
        fired.push({ kind, priority, text, via });
      };

      const overspeed = state.speedMph > state.speedLimitMph + cfg.overspeedMarginMph;
      if (overspeed && (!wasOverspeed || cooled('overspeed'))) {
        last.overspeed = stepCount;
        fire('overspeed', EZ_PRIORITY.SAFETY,
          `Easy now — ${Math.round(state.speedMph)} in a ${Math.round(state.speedLimitMph)}. Bring her down gentle.`);
      }
      wasOverspeed = overspeed;

      if (state.brakeLinePsi != null && state.brakeLineMinPsi != null &&
          state.brakeLinePsi < state.brakeLineMinPsi && cooled('brake')) {
        last.brake = stepCount;
        fire('brake', EZ_PRIORITY.SAFETY,
          'Brake line pressure is below the floor. That\u2019s a stop-and-check, friend — no debate from me.');
      }

      if (state.articulationDeg != null && Math.abs(state.articulationDeg) >= cfg.articulationDeg && cooled('articulation')) {
        last.articulation = stepCount;
        fire('articulation', EZ_PRIORITY.HOST,
          'Watch your articulation — she\u2019s folding past the comfortable bracket. Counter-steer won\u2019t save it; the brakes will.');
      }

      if (stepCount - last.companion >= cfg.companionEverySteps) {
        last.companion = stepCount;
        fire('companion', EZ_PRIORITY.CHATTER, nextCompanion());
      }

      // Ziggy guides: a new landmark in state is a narration edge —
      // fires once per landmark, at GUIDE class, through his narrator
      // (fallback-bound while his DNA sits at the swap point).
      if (state.landmark && state.landmark !== lastLandmark) {
        lastLandmark = state.landmark;
        const text = LANDMARK_NARRATION[state.landmark] || LANDMARK_GENERIC;
        const via = host.ziggy.narrate(text, { priority: DUO_PRIORITY.GUIDE, kind: 'landmark' });
        fired.push({ kind: 'landmark', priority: DUO_PRIORITY.GUIDE, text, via, voice: 'ziggy' });
      }
      return fired;
    },

    /** Arrival / departure host lines for the corridor endpoints. */
    arrive(townName) {
      return host.say(`That\u2019s ${townName}, friend. Ezmerelda riding along, as promised.`, { kind: 'arrival' });
    },
    ask(question) { return host.ask(question); }
  };
}
