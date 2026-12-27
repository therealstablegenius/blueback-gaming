/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Local-first Three.js cable & articulated runner rig (vendored import only).
 */

import * as THREE from './vendor/three.module.js';

export function createCableSplineRig(scene, {
  anchor = new THREE.Vector3(0, 5.8, 1.2),
  segments = 24,
} = {}) {
  const cableMat = new THREE.LineBasicMaterial({ color: 0x8ea4ad });
  const points = Array.from({ length: segments + 1 }, () => anchor.clone());
  const cableGeo = new THREE.BufferGeometry().setFromPoints(points);
  const cableLine = new THREE.Line(cableGeo, cableMat);
  scene.add(cableLine);

  // Strapping 17yo runner proxy (shoulders/hips/harness rig)
  const runnerGroup = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x9fa6a3, roughness: 0.75 });
  const harnessMat = new THREE.MeshStandardMaterial({ color: 0x2c1d14, roughness: 0.55 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.34), suitMat);
  torso.position.y = 1.38;
  runnerGroup.add(torso);

  const harness = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.38), harnessMat);
  harness.position.y = 1.48;
  runnerGroup.add(harness);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), suitMat);
  head.position.y = 2.06;
  runnerGroup.add(head);

  scene.add(runnerGroup);

  const harnessAttach = new THREE.Vector3();

  function update(state) {
    runnerGroup.position.set(state.runnerPos.x, state.runnerPos.y, state.runnerPos.z);
    torso.rotation.x = state.pose.torsoLean;
    harness.rotation.x = state.pose.torsoLean;
    runnerGroup.rotation.y = state.pose.armSwing * 0.25;

    harness.getWorldPosition(harnessAttach);

    // Catenary sag drops as tension falls; snaps straight as tension approaches 1
    const sag = (1 - state.cableTension) * 1.45;
    const curvePoints = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = new THREE.Vector3().lerpVectors(anchor, harnessAttach, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      curvePoints.push(p);
    }

    const curve = new THREE.CatmullRomCurve3(curvePoints);
    cableGeo.setFromPoints(curve.getPoints(segments));

    cableMat.color.setHex(
      state.phase === 'SNAP_RECOIL' ? 0xff6b8b : state.phase === 'TAUT_DRAG' ? 0xf5b95b : 0x6ef3c5
    );
  }

  function dispose() {
    cableGeo.dispose();
    cableMat.dispose();
    torso.geometry.dispose();
    harness.geometry.dispose();
    head.geometry.dispose();
    suitMat.dispose();
    harnessMat.dispose();
  }

  return { runnerGroup, cableLine, update, dispose };
}
