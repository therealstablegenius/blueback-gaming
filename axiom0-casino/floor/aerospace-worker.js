/**
 * ============================================================================
 * BLUEBACK GAMING — 240 Hz DEDICATED AEROSPACE PHYSICS WORKER · Howard Rice
 * ============================================================================
 */
import { HyperAerospaceCore } from './aerospace-core.js';
import { ReactionWheelArray, PropellantSloshModel, AerospaceSensorSuite } from './aerospace-subsystems.js';
import { BRIDGE_SLOTS } from './aerospace-bridge-slots.js';

let core = null, wheels = null, slosh = null, sensors = null, sharedView = null, syncAtomics = null, isShared = false, stepHz = 240, timerId = null;

function runPhysicsSubsteps(substeps) {
  const dt = core.dt;
  for (let s = 0; s < substeps; s++) {
    // 1. Latest GNC / manual commands
    // This worker models actuators before integration. Feed their result to
    // the core as explicit input so step() never replaces it with raw guidance.
    if (sharedView[32] > 0.5) {
      core.gnc.setTargetWaypoint(sharedView[33], sharedView[34], sharedView[35]);
      core.gnc.computeGuidance(core.state, core.mass, core.maxThrust);
      core.force.set(core.gnc.cmdForce);
    } else {
      core.force[0] = sharedView[36]; core.force[1] = sharedView[37]; core.force[2] = sharedView[38];
      core.gnc.cmdTorque.fill(0);
    }
    // 2. Propellant slosh from current linear accelerations
    slosh.step(core.force[0] / core.mass, core.force[1] / core.mass, core.force[2] / core.mass, dt);
    // 3. Reaction wheels from GNC attitude torque commands
    // Wheel momentum changes in the opposite direction to the requested body torque.
    const rwTorque = wheels.step(-core.gnc.cmdTorque[0], -core.gnc.cmdTorque[1], -core.gnc.cmdTorque[2], dt);
    // 4. Couple slosh + wheel torques into the 6-DOF solver
    core.force[0] += slosh.sloshForce[0]; core.force[2] += slosh.sloshForce[2];
    core.torque[0] = rwTorque[0] + slosh.sloshTorque[0]; core.torque[1] = rwTorque[1] + slosh.sloshTorque[1]; core.torque[2] = rwTorque[2] + slosh.sloshTorque[2];
    // 5. RK4 6-DOF step + Q32.32 deterministic ledger; 6. IMU & star tracker
    core.step(); sensors.sampleSensors(core.state);
  }
  if (isShared) Atomics.add(syncAtomics, 0, 1); // odd = write in progress
  sharedView.set(core.state, 0); sharedView.set(core.telemetry, 13); sharedView.set(core.force, 19); sharedView.set(core.torque, 22); sharedView.set(wheels.momentum, 25); sharedView.set(slosh.state, 28);
  sharedView[40] = core.simTime; sharedView[41] = Number(core.tickCount);
  if (isShared) Atomics.add(syncAtomics, 0, 1); // even = write complete
  else self.postMessage({ stateSnapshot: sharedView });
}

self.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === 'INIT') {
    stepHz = msg.hz || 240; isShared = !!msg.isShared;
    sharedView = isShared ? new Float64Array(msg.buffer) : new Float64Array(BRIDGE_SLOTS); sharedView[6] = 1.0;
    syncAtomics = isShared ? new Int32Array(msg.syncBuffer) : null;
    core = new HyperAerospaceCore(1.0 / stepHz); wheels = new ReactionWheelArray(8.0, 120.0); slosh = new PropellantSloshModel(450.0, 1.8, 0.08); sensors = new AerospaceSensorSuite(1337);
    const batchSize = 4, intervalMs = (1000.0 * batchSize) / stepHz; // 4 substeps every ~16.67 ms = 240 Hz
    if (timerId !== null) clearInterval(timerId); timerId = setInterval(() => runPhysicsSubsteps(batchSize), intervalMs);
  } else if (msg.type === 'CTRL' && !isShared) sharedView.set(msg.controls, 32);
};
