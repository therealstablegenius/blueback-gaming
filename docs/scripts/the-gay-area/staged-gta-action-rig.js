/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Module: GTA-style action & precision rigging controller for the 17yo runner.
 */

import { getLevelConfig } from './kc_levels_9.js';

export function createGtaActionRig({ runner, initialLevel = 1 } = {}) {
  let levelCfg = getLevelConfig(initialLevel);
  let vx = 0;
  let vz = 0;
  let yaw = 0;
  let dodgeCooldown = 0;
  let dodgeTimer = 0;
  let aimAccuracy = 0.78; // 0..1 effective dispersion control
  let coverActive = false;
  let rigBlend = {
    spinePitch: 0,
    pelvisYaw: 0,
    aimIkWeight: 0,
    cableLoadWeight: 0.2,
  };

  function setLevel(levelNumber) {
    levelCfg = getLevelConfig(levelNumber);
    return levelCfg;
  }

  function triggerDodge(dirX = 0, dirZ = -1) {
    if (dodgeCooldown > 0 || dodgeTimer > 0) return false;
    const len = Math.hypot(dirX, dirZ) || 1;
    const imp = levelCfg.actionProfile.dodgeImpulse;
    vx = (dirX / len) * imp;
    vz = (dirZ / len) * imp;
    dodgeTimer = 0.28;
    dodgeCooldown = 0.75;
    return true;
  }

  function computeShotSpread({ moving = false, aiming = false, meltdownIndex = 0.5 } = {}) {
    const baseSpread = aiming ? 0.014 : 0.055;
    const movePenalty = moving ? 0.045 : 0.0;
    const cortexPenalty = meltdownIndex * 0.05 * (1 - levelCfg.actionProfile.recoilDamping * 0.5);
    const coneRad = (levelCfg.actionProfile.aimAssistConeDeg * Math.PI) / 180;
    return {
      spreadRad: Math.min(0.28, baseSpread + movePenalty + cortexPenalty),
      aimAssistConeRad: coneRad,
      accuracyScore: Math.max(0.15, Math.min(0.99, aimAccuracy - movePenalty - cortexPenalty * 0.6)),
    };
  }

  function step(dtSec, input = {}, meltdownIndex = 0.5) {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    dodgeCooldown = Math.max(0, dodgeCooldown - dt);
    dodgeTimer = Math.max(0, dodgeTimer - dt);

    const moveX = input.moveX ?? 0;
    const moveZ = input.moveZ ?? 0;
    const sprint = Boolean(input.sprint);
    const aiming = Boolean(input.aiming);
    coverActive = Boolean(input.cover);

    if (input.dodgePressed) {
      triggerDodge(moveX || 0, moveZ || -1);
    }

    const prof = levelCfg.actionProfile;
    const maxSpd = prof.maxSprintSpeed * (sprint ? 1.18 : 0.72) * (coverActive ? 0.45 : 1.0);
    const grip = levelCfg.surfaceGrip;

    if (dodgeTimer <= 0) {
      const targetVx = moveX * maxSpd;
      const targetVz = moveZ * maxSpd;
      const accel = (sprint ? 11.5 : 8.0) * grip;
      vx += (targetVx - vx) * Math.min(1, dt * accel);
      vz += (targetVz - vz) * Math.min(1, dt * accel);
    }

    const speed = Math.hypot(vx, vz);
    const surgeInput = Math.min(1.35, speed / Math.max(1, prof.maxSprintSpeed));

    if (speed > 0.25 && !aiming) {
      const targetYaw = Math.atan2(vx, vz);
      yaw += (targetYaw - yaw) * Math.min(1, dt * 12);
    } else if (typeof input.cameraYaw === 'number') {
      yaw += (input.cameraYaw - yaw) * Math.min(1, dt * 16);
    }

    const runnerState = runner.step(dt, {
      inputSurge: surgeInput,
      meltdownIndex,
      releaseGateOpen: false, // Staged lock preserved
    });

    // High-level rigging blend weights for IK / constraint solvers
    const targetAimIk = aiming ? 1.0 : 0.15;
    rigBlend.aimIkWeight += (targetAimIk - rigBlend.aimIkWeight) * Math.min(1, dt * 14);
    rigBlend.cableLoadWeight = runnerState.cableTension;
    rigBlend.spinePitch = runnerState.pose.torsoLean + (coverActive ? 0.22 : 0);
    rigBlend.pelvisYaw = yaw;

    // Accuracy settles faster on higher-damping levels; fractures under tertiary meltdown
    const targetAcc = (aiming ? 0.94 : 0.68) * (0.75 + 0.25 * prof.recoilDamping);
    aimAccuracy += (targetAcc - aimAccuracy) * Math.min(1, dt * 6);

    const shot = computeShotSpread({
      moving: speed > 1.2,
      aiming,
      meltdownIndex,
    });

    return {
      level: levelCfg,
      velocity: { x: vx, z: vz, speed },
      yaw,
      dodgeActive: dodgeTimer > 0,
      coverActive,
      rigBlend,
      shot,
      runnerState,
    };
  }

  return { setLevel, triggerDodge, step, getLevel: () => levelCfg };
}
