// HELM AXIS ADAPTER — River Run (Helm View).
// Per institute/SIMKIT.md the shared runtime is opt-in and the host game keeps
// its own assets, camera and loop. This adapter borrows the SimKit flight
// control-axis model (simkit-dynamics.js: throttled axis lag, smoothed
// roll/rudder axes) as a surface helm: the lever position is the target, and
// the axis model returns the smoothed throttle and rudder actually applied,
// so the boat spools up and answers her helm instead of snapping to the lever.
// The flight state is stepped in a local frame — its altitude/range practice
// envelope is pinned before every step, because a riverboat does not leave
// the water; only the axis handling is used. Classroom handling model only:
// not calibrated to any real vessel, aircraft or vehicle.
//
// The helm's rig resolves through the shared RigRegistry (simkit-rig.js):
// 'river-run-boat' is The Blueback Runner's manifest — stations and spec in
// one place for every host that needs them. Helm events flow on a SimKit
// EventBus (a cut, and any real change of throttle or steer), and the local
// Telemetry turns them into the player's own practice log — bounded, on this
// machine only, no personal data, nothing sent anywhere.
import { flightStart, flightStep } from './simkit-dynamics.js';
import { fixedStepper, EventBus, Telemetry, downloadLog } from './simkit-core.js';
import { RIG_REGISTRY } from './simkit-rig.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const HELM_RIG_ID = 'river-run-boat';

export function createHelm() {
  const rig = RIG_REGISTRY.get(HELM_RIG_ID);
  const bus = new EventBus();
  const telemetry = new Telemetry(bus);
  const st = flightStart();
  st.throttle = 0; // a boat at the dock starts at rest, not at cruise power
  const input = { power: 0, roll: 0, rudder: 0, pitch: 0 };
  const advance = fixedStepper((dt) => {
    st.y = 130; st.x = 0; st.z = 0; // local frame: pin the practice envelope
    flightStep(st, input, dt);
    if (st.stopped) st.stopped = false; // the envelope stop does not apply on the water
  });
  let lastSent = { throttle: 0, steer: 0 };
  const publish = (throttle, steer, why) => {
    // The log records the helm's story, not its frame rate: an event lands
    // when the cut is thrown, or when an axis has genuinely moved.
    if (why === 'cut' || Math.abs(throttle - lastSent.throttle) >= 0.05 || Math.abs(steer - lastSent.steer) >= 0.05) {
      lastSent = { throttle, steer };
      bus.emit('helm', { why, throttle: +throttle.toFixed(3), steer: +steer.toFixed(3), rig: rig.id });
    }
  };
  return {
    state: st,
    rig,
    bus,
    telemetry,
    /** lever: target throttle 0..1 · steer: rudder -1..1 → { throttle, steer } smoothed axes */
    update(dt, lever, steer) {
      input.power = clamp((lever - st.throttle) * 4, -1, 1);
      input.roll = clamp(steer, -1, 1);
      input.rudder = clamp(steer, -1, 1);
      advance(dt);
      const out = { throttle: st.throttle, steer: st.roll / 0.8 };
      publish(out.throttle, out.steer, 'axes');
      return out;
    },
    /** Cut the axis throttle now (a stop, a docking, a grounding, an empty tank). */
    cut() { st.throttle = 0; st.roll = 0; publish(0, 0, 'cut'); },
    /** The practice log as JSON text (schema blueback-simkit-1). */
    log(meta = {}) { return telemetry.json({ game: 'river-run-helm', rig: rig.id, ...meta }); },
    /** Player-facing download of the practice log — local file, nothing uploaded. */
    exportLog(format = 'json', meta = {}) {
      const full = { game: 'river-run-helm', rig: rig.id, ...meta };
      downloadLog(format === 'csv' ? telemetry.csv(full) : telemetry.json(full), format, 'river-run-practice-log');
    },
  };
}
