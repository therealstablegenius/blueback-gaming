/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Module: Sandboxed high-level escape-cable run state machine.
 * Subject profile: 17-year-old athletic runner (high initial burst, faster recovery,
 * sharp cable-snap recoil when slack runs out).
 */

export const RUNNER_PROFILE_17Y = Object.freeze({
  ageYears: 17,
  build: 'STRAPPING_ATHLETIC',
  maxCableLengthM: 9.5,
  baseStrideHz: 2.35,
  burstMultiplier: 1.38,
  staminaDrainPerSec: 0.055,
  staminaRecoverPerSec: 0.09,
});

export function createEscapeCableRunner({
  profile = RUNNER_PROFILE_17Y,
  anchorPos = { x: 0, y: 5.8, z: 1.2 },
} = {}) {
  let distanceM = 1.2;
  let velocityMps = 0;
  let stamina = 1.0;
  let cableTension = 0.15; // 0 = slack, 1 = taut/recoil
  let phase = 'LOCKED'; // LOCKED | SURGE | TAUT_DRAG | SNAP_RECOIL | BREACH_TEST
  let elapsedSec = 0;

  function step(dtSec, { inputSurge = 0, meltdownIndex = 0.5, releaseGateOpen = false } = {}) {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    elapsedSec += dt;

    const surging = inputSurge > 0.25 && stamina > 0.05;
    const targetSpeed = surging
      ? profile.baseStrideHz * 2.1 * profile.burstMultiplier * inputSurge
      : 0.35 * (1 - meltdownIndex * 0.5);

    // Stamina curve for a 17-year-old athletic frame
    if (surging) {
      stamina = Math.max(0, stamina - profile.staminaDrainPerSec * dt * (1 + meltdownIndex * 0.6));
    } else {
      stamina = Math.min(1, stamina + profile.staminaRecoverPerSec * dt);
    }

    velocityMps += (targetSpeed - velocityMps) * Math.min(1, dt * 7.5);
    distanceM = Math.max(0, distanceM + velocityMps * dt);

    // Cable slack vs. taut snap-back
    const slackRatio = distanceM / profile.maxCableLengthM;
    if (slackRatio > 1.0) {
      const overstretch = slackRatio - 1.0;
      cableTension = Math.min(1.0, 0.78 + overstretch * 1.6);
      velocityMps -= overstretch * 14.0 * dt;
      distanceM = profile.maxCableLengthM + Math.min(0.45, overstretch * 0.4);
      phase = 'SNAP_RECOIL';
    } else if (slackRatio > 0.75) {
      cableTension = (slackRatio - 0.75) * 3.1;
      phase = 'TAUT_DRAG';
    } else if (surging) {
      cableTension = Math.max(0.08, slackRatio * 0.4);
      phase = 'SURGE';
    } else {
      cableTension = Math.max(0.05, cableTension - dt * 0.6);
      phase = 'LOCKED';
    }

    const runnerPos = {
      x: Math.sin(elapsedSec * 1.4) * 1.2,
      y: 0,
      z: anchorPos.z - distanceM,
    };

    const strideCycle = (elapsedSec * profile.baseStrideHz * (0.6 + velocityMps * 0.25)) % 1;
    const armSwing = Math.sin(strideCycle * Math.PI * 2) * (0.35 + velocityMps * 0.12);
    const torsoLean = Math.min(0.48, velocityMps * 0.085 + cableTension * 0.15);

    return {
      elapsedSec,
      phase,
      distanceM,
      velocityMps,
      stamina,
      cableTension,
      runnerPos,
      pose: { strideCycle, armSwing, torsoLean },
      // Deliberately staged: never auto-registers or ships a live route
      routeState: releaseGateOpen ? 'GATED_READY_FOR_REVIEW' : 'STAGED_UNREGISTERED',
    };
  }

  return { step, profile };
}
