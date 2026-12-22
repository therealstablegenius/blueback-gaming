// HOWARD'S CAR GADGETS — 007-style spy kit for any car mesh (fiction, play credits only).
// 1 grille guns · 2 oil slick · 3 wheel-hub slashers · 4 chroma-stealth cloak.
import * as THREE from './three.module.js';

export function createHowardCarGadgets(scene, carMesh) {
  const gadgetGroup = new THREE.Group();
  carMesh.add(gadgetGroup);

  const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25 });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const guns = [];
  [-0.65, 0.65].forEach((xOffset) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 8), gunMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(xOffset, 0.55, 2.15); gadgetGroup.add(barrel);
    const flash = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), flashMat);
    flash.rotation.x = Math.PI / 2; flash.position.set(xOffset, 0.55, 2.55); flash.visible = false; gadgetGroup.add(flash);
    guns.push({ barrel, flash });
  });
  const tracers = [];
  const tracerGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6);
  tracerGeo.rotateX(Math.PI / 2);
  const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffd700 });

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 8), gunMat);
  nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, 0.35, -2.2); gadgetGroup.add(nozzle);
  const oilSlicks = [];
  const slickGeo = new THREE.CircleGeometry(1.65, 20);
  slickGeo.rotateX(-Math.PI / 2);
  const slickMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.05, metalness: 0.85, transparent: true, opacity: 0.92 });

  const slasherMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 });
  const slashers = [];
  [[-1.05, 0.38, 1.35], [1.05, 0.38, 1.35], [-1.05, 0.38, -1.35], [1.05, 0.38, -1.35]].forEach(([wx, wy, wz]) => {
    const spikePivot = new THREE.Group();
    spikePivot.position.set(wx, wy, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 10), slasherMat);
    hub.rotation.z = Math.PI / 2; spikePivot.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 4), slasherMat);
      blade.rotation.z = wx < 0 ? Math.PI / 2 : -Math.PI / 2;
      blade.rotation.x = (b / 3) * Math.PI * 2;
      blade.position.x = wx < 0 ? -0.22 : 0.22;
      spikePivot.add(blade);
    }
    spikePivot.scale.setScalar(0.01);
    gadgetGroup.add(spikePivot);
    slashers.push({ pivot: spikePivot, side: wx < 0 ? -1 : 1 });
  });

  const state = { gunsFiring: false, fireCooldown: 0, oilCooldown: 0, slashersExtended: false, cloakActive: false, cloakEnergy: 100 };
  const fireMachineGuns = (active = true) => { state.gunsFiring = active; };

  function deployOilSlick() {
    if (state.oilCooldown > 0) return false;
    state.oilCooldown = 3.0;
    carMesh.updateMatrixWorld(true);
    const dropPos = new THREE.Vector3(0, 0.03, -2.8).applyMatrix4(carMesh.matrixWorld);
    dropPos.y = 0.03;
    const slickMesh = new THREE.Mesh(slickGeo, slickMat.clone());
    slickMesh.position.copy(dropPos);
    scene.add(slickMesh);
    oilSlicks.push({ mesh: slickMesh, life: 12.0 });
    return true;
  }
  function toggleTireSlashers() { state.slashersExtended = !state.slashersExtended; return state.slashersExtended; }
  function applyCarOpacity(alpha) {
    carMesh.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      for (let p = child.parent; p; p = p.parent) if (p === gadgetGroup) return; // skip the gadget kit itself
      if (child.parent === gadgetGroup) return;
      child.material.transparent = alpha < 1.0;
      child.material.opacity = alpha;
    });
  }
  function toggleChromaCloak() {
    if (!state.cloakActive && state.cloakEnergy < 20) return false;
    state.cloakActive = !state.cloakActive;
    applyCarOpacity(state.cloakActive ? 0.22 : 1.0);
    return state.cloakActive;
  }

  function update(dt, enemyVehicles = []) {
    if (state.fireCooldown > 0) state.fireCooldown -= dt;
    if (state.oilCooldown > 0) state.oilCooldown -= dt;
    guns.forEach((g) => { g.flash.visible = state.gunsFiring && Math.random() > 0.35; });
    if (state.gunsFiring && state.fireCooldown <= 0) {
      state.fireCooldown = 0.09;
      carMesh.updateMatrixWorld(true);
      const q = carMesh.getWorldQuaternion(new THREE.Quaternion());
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize();
      guns.forEach((g) => {
        const muzzle = new THREE.Vector3(); g.flash.getWorldPosition(muzzle);
        const bullet = new THREE.Mesh(tracerGeo, tracerMat);
        bullet.position.copy(muzzle); bullet.quaternion.copy(q);
        scene.add(bullet);
        tracers.push({ mesh: bullet, vel: fwd.clone().multiplyScalar(65), life: 1.2 });
      });
    }
    for (let i = tracers.length - 1; i >= 0; i--) {
      const t = tracers[i];
      t.life -= dt; t.mesh.position.addScaledVector(t.vel, dt);
      enemyVehicles.forEach((e) => {
        if (t.life > 0 && t.mesh.position.distanceTo(e.position) < 2.2) { e.userData.health = (e.userData.health ?? 100) - 12; t.life = 0; }
      });
      if (t.life <= 0) { scene.remove(t.mesh); tracers.splice(i, 1); }
    }
    for (let i = oilSlicks.length - 1; i >= 0; i--) {
      const s = oilSlicks[i];
      s.life -= dt;
      if (s.life < 2.0) s.mesh.material.opacity = Math.max(0, s.life * 0.45);
      enemyVehicles.forEach((e) => {
        if (e.position.distanceTo(s.mesh.position) < 1.8) { e.rotation.y += 6.5 * dt; e.userData.spunOut = true; }
      });
      if (s.life <= 0) { scene.remove(s.mesh); s.mesh.material.dispose(); oilSlicks.splice(i, 1); }
    }
    const target = state.slashersExtended ? 1.0 : 0.01;
    slashers.forEach((s) => {
      s.pivot.scale.setScalar(THREE.MathUtils.lerp(s.pivot.scale.x, target, Math.min(1, 12 * dt)));
      if (state.slashersExtended) s.pivot.rotation.x += 22.0 * dt;
    });
    if (state.slashersExtended) {
      const cp = carMesh.getWorldPosition(new THREE.Vector3());
      enemyVehicles.forEach((e) => {
        if (cp.distanceTo(e.position) < 2.7) { e.userData.tireBlown = true; e.userData.speedMultiplier = 0.45; }
      });
    }
    if (state.cloakActive) {
      state.cloakEnergy = Math.max(0, state.cloakEnergy - 14.0 * dt);
      if (state.cloakEnergy <= 0) { state.cloakActive = false; applyCarOpacity(1.0); }
    } else state.cloakEnergy = Math.min(100, state.cloakEnergy + 7.0 * dt);
    return { cloakActive: state.cloakActive, cloakEnergy: Math.round(state.cloakEnergy), slashersExtended: state.slashersExtended, oilReady: state.oilCooldown <= 0 };
  }
  return { group: gadgetGroup, state, fireMachineGuns, deployOilSlick, toggleTireSlashers, toggleChromaCloak, update };
}
