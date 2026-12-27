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
import { flightStart, flightStep } from './simkit-dynamics.js';
import { fixedStepper } from './simkit-core.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createHelm() {
  const st = flightStart();
  st.throttle = 0; // a boat at the dock starts at rest, not at cruise power
  const input = { power: 0, roll: 0, rudder: 0, pitch: 0 };
  const advance = fixedStepper((dt) => {
    st.y = 130; st.x = 0; st.z = 0; // local frame: pin the practice envelope
    flightStep(st, input, dt);
    if (st.stopped) st.stopped = false; // the envelope stop does not apply on the water
  });
  return {
    state: st,
    /** lever: target throttle 0..1 · steer: rudder -1..1 → { throttle, steer } smoothed axes */
    update(dt, lever, steer) {
      input.power = clamp((lever - st.throttle) * 4, -1, 1);
      input.roll = clamp(steer, -1, 1);
      input.rudder = clamp(steer, -1, 1);
      advance(dt);
      return { throttle: st.throttle, steer: st.roll / 0.8 };
    },
    /** Cut the axis throttle now (a stop, a docking, a grounding, an empty tank). */
    cut() { st.throttle = 0; st.roll = 0; },
  };
}
