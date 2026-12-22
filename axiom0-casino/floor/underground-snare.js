// Spring-pole net snare prop for THE UNDERGROUND. Pairs with NetSnareTrap in underground-core.js.
import * as THREE from './three.module.js';

export function createSavannaSnareTrap(scene) {
  const snareGroup = new THREE.Group();

  // 1. Dry Savanna Dirt & Tall Grass Camouflage
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x9e7b4f, roughness: 0.95 });
  const dirtPatch = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.06, 16), dirtMat);
  dirtPatch.position.y = 0.03;
  snareGroup.add(dirtPatch);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0xc2a853, roughness: 0.8 });
  const bladeGeo = new THREE.ConeGeometry(0.06, 0.8, 4);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const radius = 0.9 + Math.random() * 0.4;
    const blade = new THREE.Mesh(bladeGeo, grassMat);
    blade.position.set(Math.cos(angle) * radius, 0.4, Math.sin(angle) * radius);
    blade.rotation.set((Math.random() - 0.5) * 0.4, angle, (Math.random() - 0.5) * 0.4);
    snareGroup.add(blade);
  }

  // 2. Ground Rope Loop (Torus)
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8b6914, roughness: 0.9 });
  const groundLoop = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 8, 24), ropeMat);
  groundLoop.rotation.x = Math.PI / 2;
  groundLoop.position.y = 0.07;
  snareGroup.add(groundLoop);

  // 3. Bent Acacia Spring-Pole Pivot
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e3524, roughness: 0.85 });
  const polePivot = new THREE.Group();
  polePivot.position.set(-2.2, 0.1, 0);
  snareGroup.add(polePivot);

  const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 4.8, 8), woodMat);
  poleMesh.position.set(0, 2.4, 0);
  polePivot.add(poleMesh);

  // 4. Hoist Rope & Suspension Anchor (Follows tip of the pole)
  const tetherLine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 6), ropeMat);
  tetherLine.position.set(0, 3.6, 0);
  polePivot.add(tetherLine);

  const captureAnchor = new THREE.Object3D();
  captureAnchor.position.set(0, 2.4, 0); // Attach player's position here when caught
  polePivot.add(captureAnchor);

  scene.add(snareGroup);

  // Trap State
  const state = {
    triggered: false,
    breakFreeProgress: 0, // 0.0 to 1.0 (mash claw attack to fill)
    springAngle: Math.PI * 0.38 // Bent down toward the snare loop
  };

  polePivot.rotation.z = -state.springAngle;

  function trigger() {
    if (!state.triggered) {
      state.triggered = true;
      state.breakFreeProgress = 0;
      groundLoop.visible = false;
    }
  }

  // Call this each time the player presses the Claw Attack button while trapped
  function slashRope(amount = 0.25) {
    if (!state.triggered) return false;
    state.breakFreeProgress += amount;
    if (state.breakFreeProgress >= 1.0) {
      state.triggered = false;
      tetherLine.visible = false; // Rope is severed
      return true; // Player is free
    }
    return false;
  }

  function update(deltaTime) {
    // Snap pole upright when triggered
    const targetRotation = state.triggered ? -0.15 : -state.springAngle;
    polePivot.rotation.z += (targetRotation - polePivot.rotation.z) * 14 * deltaTime;
  }

  // Helper to get world coordinates where the suspended player should hang
  function getCaptureWorldPosition(targetVec3) {
    return captureAnchor.getWorldPosition(targetVec3);
  }

  return {
    mesh: snareGroup,
    state,
    trigger,
    slashRope,
    update,
    getCaptureWorldPosition
  };
}
