/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Master Director: Unifies 9 KC Levels, GTA Action Rig, 17yo Escape-Cable Runner,
 * Tertiary Cortical Meltdown, and 1,000-Cue Dialogue Scheduler.
 * Local-first, zero-network, release-gated.
 */

import * as THREE from './vendor/three.module.js';
import { createTertiaryMeltdownKit } from './cortex_tertiary_meltdown.js';
import { buildCueBank1000 } from './kc_meltdown_cues_1000.js';
import { createCueScheduler } from './kc_cue_scheduler.js';
import { createVoiceBridge } from './kc_voice_bridge.js';
import { createEscapeCableRunner } from './escape_cable_runner.js';
import { createCableSplineRig } from './cable_spline_rig.js';
import { createCableTensionAudio } from './cable_tension_audio.js';
import { createGtaActionRig } from './gta_action_rig.js';
import { createLevelBackdropRig } from './level_backdrop_rig.js';
/* [COMPOSITION — full-stack pass, 2026-12-27] The placement-rule check from
 * the theater cue wiring. The Director draws from its own scheduler instance
 * directly; this check sits between the Director and the scheduler, exactly
 * where the wiring enforces it in the theater. The runner IS Jordan, so the
 * context of record here is "ward": the SEXY-family registers can never be
 * selected for a packet the Director surfaces. */
import { cueAllowedForSceneContext } from './staged-theater-cue-wiring.js';

export function createOverTheMoonDirector({ container = document.body } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 160);

  // Lighting rig
  const hemi = new THREE.HemisphereLight(0x88b4c4, 0x16191c, 1.1);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.8);
  keyLight.position.set(6, 14, 8);
  scene.add(keyLight);

  // Subsystems
  const backdrop = createLevelBackdropRig(scene);
  const initialLevel = backdrop.applyLevel(1);

  /* [COMPOSITION FIX — full-stack pass, 2026-12-27] runner / actionRig /
   * cableRig are re-created by switchLevel with the new level's anchor (see
   * below), so they are `let` bindings, not consts. */
  let runner = createEscapeCableRunner({ anchorPos: initialLevel.anchorOffset });
  let actionRig = createGtaActionRig({ runner, initialLevel: 1 });
  let cableRig = createCableSplineRig(scene, {
    anchor: new THREE.Vector3(
      initialLevel.anchorOffset.x,
      initialLevel.anchorOffset.y,
      initialLevel.anchorOffset.z
    ),
  });
  const cableAudio = createCableTensionAudio({ maxGain: 0.13 });
  const meltdownKit = createTertiaryMeltdownKit({ scene, camera, renderer });

  const cueBank = buildCueBank1000();
  const cueScheduler = createCueScheduler(cueBank, { seed: 303 });
  const voiceBridge = createVoiceBridge({ maxGain: 0.28 });

  // Director state
  let currentLevel = 1;
  let meltdownTarget = 0.35;
  let meltdownCurrent = 0.35;
  let hitStopSec = 0;
  let cameraShake = 0;
  let activeCue = null;
  let cueCooldownSec = 1.5;
  let audioArmed = false;

  function switchLevel(levelNum) {
    currentLevel = Math.max(1, Math.min(9, Number(levelNum) || 1));
    const cfg = backdrop.applyLevel(currentLevel);
    /* [COMPOSITION FIX — full-stack pass, 2026-12-27] As supplied, this
     * re-dressed the backdrop and the action rig but left the runner and
     * the cable rig anchored at level 1's anchorOffset: the backdrop's
     * anchor MARKER moved while the cable's anchor did not. Both are now
     * re-anchored from the new level's config, so marker, cable, and
     * physics agree on every level, per the level table's design. */
    cableRig.dispose();
    runner = createEscapeCableRunner({ anchorPos: cfg.anchorOffset });
    actionRig = createGtaActionRig({ runner, initialLevel: currentLevel });
    cableRig = createCableSplineRig(scene, {
      anchor: new THREE.Vector3(cfg.anchorOffset.x, cfg.anchorOffset.y, cfg.anchorOffset.z),
    });
    cameraShake = 0.28;
    return cfg;
  }

  async function armAllAudio() {
    if (audioArmed) return;
    audioArmed = true;
    await Promise.allSettled([meltdownKit.armAudio(), cableAudio.arm()]);
  }

  function triggerCueNow(registerFilter = null) {
    let packet = cueScheduler.next({ meltdownIndex: meltdownCurrent, registerFilter });
    /* [COMPOSITION — full-stack pass, 2026-12-27] Placement rule, enforced
     * between the Director and its scheduler: a packet whose register the
     * ward allowlist refuses (the SEXY family) is re-drawn ward-safe. The
     * scheduler itself is never bent; the check is the wiring's own. */
    if (!cueAllowedForSceneContext(packet, 'ward')) {
      packet = cueScheduler.next({ meltdownIndex: meltdownCurrent, registerFilter: 'DEEP' });
    }
    activeCue = packet;
    cueCooldownSec = Math.max(1.8, (packet.holdMs || 2000) / 1000);
    if (audioArmed) {
      voiceBridge.playCue(packet).catch(() => {});
    }
    return packet;
  }

  function updateCamera(dt, actionState) {
    const pos = actionState.runnerState.runnerPos;
    const aiming = actionState.rigBlend.aimIkWeight > 0.5;
    const shoulderOffset = aiming ? 0.85 : 0.35;
    const followDist = aiming ? 2.6 : 4.4;
    const followHeight = aiming ? 2.15 : 2.75;

    const desiredPos = new THREE.Vector3(
      pos.x + Math.sin(actionState.yaw) * followDist + shoulderOffset,
      pos.y + followHeight,
      pos.z + Math.cos(actionState.yaw) * followDist
    );

    cameraShake = Math.max(0, cameraShake - dt * 1.6);
    if (cameraShake > 0.001) {
      desiredPos.x += (Math.random() - 0.5) * cameraShake * 0.35;
      desiredPos.y += (Math.random() - 0.5) * cameraShake * 0.35;
    }

    camera.position.lerp(desiredPos, Math.min(1, dt * 10));
    camera.lookAt(pos.x, pos.y + 1.65, pos.z - 2.2);
  }

  function step(dtSec, input = {}) {
    const rawDt = Math.min(0.05, Math.max(0.001, dtSec));

    if (hitStopSec > 0) {
      hitStopSec = Math.max(0, hitStopSec - rawDt);
      meltdownKit.update(performance.now() * 0.001, meltdownCurrent);
      return null;
    }

    if (typeof input.meltdownDelta === 'number' && input.meltdownDelta !== 0) {
      meltdownTarget = Math.max(0, Math.min(1, meltdownTarget + input.meltdownDelta * rawDt));
    }
    meltdownCurrent += (meltdownTarget - meltdownCurrent) * Math.min(1, rawDt * 3.5);

    const actionState = actionRig.step(rawDt, input, meltdownCurrent);
    if (actionState.runnerState.phase === 'SNAP_RECOIL') {
      cameraShake = Math.max(cameraShake, 0.35);
      hitStopSec = 0.025;
    }

    cableRig.update(actionState.runnerState);
    cableAudio.update(actionState.runnerState.cableTension, rawDt);
    updateCamera(rawDt, actionState);

    cueCooldownSec -= rawDt;
    if (cueCooldownSec <= 0 || input.forceCue) {
      triggerCueNow(input.registerFilter || null);
    }

    meltdownKit.update(performance.now() * 0.001, meltdownCurrent);

    return {
      level: currentLevel,
      meltdownIndex: meltdownCurrent,
      actionState,
      activeCue,
      audioArmed,
      releaseStatus: 'STAGED_UNREGISTERED_GATED',
    };
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    meltdownKit.resize(window.innerWidth, window.innerHeight);
  }

  function dispose() {
    voiceBridge.dispose();
    cableAudio.dispose();
    cableRig.dispose();
    backdrop.dispose();
    meltdownKit.dispose();
    renderer.dispose();
  }

  return {
    switchLevel,
    armAllAudio,
    triggerCueNow,
    step,
    resize,
    dispose,
    setMeltdown: (v) => { meltdownTarget = Math.max(0, Math.min(1, Number(v) || 0)); },
  };
}
