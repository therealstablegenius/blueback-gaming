// AFRO DRAC — playable hero mesh: Shadow Mist Dash, Crimson Hypnosis Gaze, Cape Glide.
// Fiction, play credits only. Pure visuals + small ability state; no network, no LLM.
import * as THREE from './three.module.js';

export function createAfroDrac(scene) {
  const dracGroup = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.55 });
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.4, metalness: 0.2 });
  const capeInnerMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x3b0505, roughness: 0.35, side: THREE.DoubleSide });
  const afroMat = new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.95 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 12), suitMat);
  torso.position.y = 0.95; torso.castShadow = true; dracGroup.add(torso);

  const medallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  medallion.position.set(0, 1.18, 0.31); medallion.scale.set(1, 1.3, 0.4); dracGroup.add(medallion);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), skinMat);
  head.position.set(0, 1.72, 0.02); dracGroup.add(head);

  const afroGroup = new THREE.Group();
  afroGroup.position.set(0, 1.86, -0.04);
  afroGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), afroMat));
  [[-0.24, 0.12, 0.05], [0.24, 0.12, 0.05], [0, 0.24, -0.05], [-0.22, -0.06, -0.14], [0.22, -0.06, -0.14]].forEach(([px, py, pz]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), afroMat);
    puff.position.set(px, py, pz); afroGroup.add(puff);
  });
  dracGroup.add(afroGroup);

  const faceParts = [];
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1144 });
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eye.position.set(ex, 1.74, 0.24); dracGroup.add(eye); faceParts.push(eye);
  });
  const fangMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.045, 0.045].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 5), fangMat);
    fang.rotation.x = Math.PI; fang.position.set(fx, 1.62, 0.24); dracGroup.add(fang); faceParts.push(fang);
  });

  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.48, -0.22);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.42, 12, 1, true, Math.PI * 0.65, Math.PI * 1.7), capeInnerMat);
  collar.position.set(0, 0.18, 0.05); capePivot.add(collar);
  const capeGeo = new THREE.PlaneGeometry(1.35, 1.55, 6, 6);
  capeGeo.translate(0, -0.77, 0);
  const capeMesh = new THREE.Mesh(capeGeo, capeInnerMat);
  capeMesh.rotation.x = 0.18; capePivot.add(capeMesh);
  dracGroup.add(capePivot);

  const hypnoMat = new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const hypnoWave = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.65, 24), hypnoMat);
  hypnoWave.position.set(0, 1.65, 0.4); dracGroup.add(hypnoWave);

  const mistGroup = new THREE.Group();
  mistGroup.visible = false;
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x7e22ce, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 10; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + Math.random() * 0.2, 8, 8), mistMat);
    puff.position.set((Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 1.3, (Math.random() - 0.5) * 0.9);
    mistGroup.add(puff);
  }
  dracGroup.add(mistGroup);

  const bats = [];
  const batMat = new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const bat = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.12), batMat);
    dracGroup.add(bat);
    bats.push({ mesh: bat, angle: (i / 5) * Math.PI * 2 });
  }
  scene.add(dracGroup);

  const state = { isMistDashing: false, mistTimer: 0, isHypnotizing: false, hypnoTimer: 0, isGliding: false, bloodEnergy: 100, time: 0 };
  // Every solid part vanishes together; the ability ring, mist and orbiting bats are independent effects.
  // Keep direct child order intact (Prison Breakout adjusts the first torso mesh).
  const bodyParts = [torso, medallion, head, afroGroup, capePivot, ...faceParts];
  const setBody = (v) => bodyParts.forEach((m) => { m.visible = v; });

  function triggerMistDash() {
    if (state.isMistDashing || state.bloodEnergy < 20) return false;
    state.isMistDashing = true; state.mistTimer = 0.45; state.bloodEnergy -= 20;
    setBody(false); mistGroup.visible = true;
    return true;
  }
  // enemies: array of objects with .position (Vector3). Returns those caught in the gaze.
  function triggerHypnosis(enemies = []) {
    if (state.isHypnotizing || state.bloodEnergy < 25) return [];
    state.isHypnotizing = true; state.hypnoTimer = 0.75; state.bloodEnergy -= 25;
    hypnoWave.scale.setScalar(0.5); hypnoMat.opacity = 0.9;
    const wp = new THREE.Vector3(); dracGroup.getWorldPosition(wp);
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), dracGroup.parent ? dracGroup.parent.rotation.y : dracGroup.rotation.y);
    return enemies.filter((e) => {
      const to = new THREE.Vector3().subVectors(e.position, wp);
      return to.length() < 8.0 && fwd.angleTo(to.normalize()) < 0.65;
    });
  }
  function update(dt, isMoving = false, isAirborne = false) {
    state.time += dt;
    state.bloodEnergy = Math.min(100, state.bloodEnergy + 8.0 * dt);
    state.isGliding = isAirborne;
    const ang = state.isGliding ? 1.15 : (isMoving ? 0.55 : 0.18);
    capeMesh.rotation.x = THREE.MathUtils.lerp(capeMesh.rotation.x, ang, Math.min(1, 8 * dt));
    capeMesh.scale.x = THREE.MathUtils.lerp(capeMesh.scale.x, state.isGliding ? 1.55 : 1.0, Math.min(1, 8 * dt));
    if (state.isMistDashing) {
      state.mistTimer -= dt; mistGroup.rotation.y += dt * 12;
      if (state.mistTimer <= 0) { state.isMistDashing = false; setBody(true); mistGroup.visible = false; }
    }
    if (state.isHypnotizing) {
      state.hypnoTimer -= dt;
      hypnoWave.position.z += dt * 9; hypnoWave.scale.addScalar(dt * 5.5);
      hypnoMat.opacity = Math.max(0, state.hypnoTimer * 1.2);
      if (state.hypnoTimer <= 0) { state.isHypnotizing = false; hypnoWave.position.z = 0.4; hypnoMat.opacity = 0; }
    }
    bats.forEach((b, i) => {
      b.angle += dt * 3.2;
      const r = state.isMistDashing ? 1.4 : 0.85;
      b.mesh.position.set(Math.cos(b.angle) * r, 1.75 + Math.sin(state.time * 5 + i) * 0.25, Math.sin(b.angle) * r);
      b.mesh.rotation.y = -b.angle;
    });
    return { speedMultiplier: state.isMistDashing ? 2.4 : 1.0, gravityMultiplier: state.isGliding ? 0.28 : 1.0, isInvulnerable: state.isMistDashing, bloodEnergy: Math.round(state.bloodEnergy) };
  }
  return { mesh: dracGroup, state, triggerMistDash, triggerHypnosis, update };
}
