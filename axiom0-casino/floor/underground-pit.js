import * as THREE from './three.module.js';

/** Covered pit trap prop for THE UNDERGROUND: camouflaged flaps drop away, a stake-lined pit shows, and the cover resets after a delay. Pairs with PitTrap in underground-core.js. */
export function createBambooPitTrap(scene) {
  const trapGroup = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9 });
  const rimFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 3.4), rimMat); rimFrame.position.y = 0.05; trapGroup.add(rimFrame);
  const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ color: 0x120d08 })); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.y = 0.06; trapGroup.add(pitFloor);
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x8a9a5b, roughness: 0.45 });
  const stakeGeo = new THREE.ConeGeometry(0.1, 1.3, 8), stakesGroup = new THREE.Group();
  for (let x = -1.0; x <= 1.0; x += 0.5) for (let z = -1.0; z <= 1.0; z += 0.5) {
    const stake = new THREE.Mesh(stakeGeo, bambooMat);
    stake.position.set(x + (Math.random() - 0.5) * 0.15, 0.55, z + (Math.random() - 0.5) * 0.15);
    stake.rotation.set((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15); stakesGroup.add(stake);
  }
  trapGroup.add(stakesGroup);
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x5c6e38, roughness: 0.85, emissive: 0x000000 });
  const leftHinge = new THREE.Group(); leftHinge.position.set(-1.5, 0.16, 0);
  const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 3.0), coverMat); leftFlap.position.set(0.75, 0, 0); leftHinge.add(leftFlap); trapGroup.add(leftHinge);
  const rightHinge = new THREE.Group(); rightHinge.position.set(1.5, 0.16, 0);
  const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 3.0), coverMat); rightFlap.position.set(-0.75, 0, 0); rightHinge.add(rightFlap); trapGroup.add(rightHinge);
  scene.add(trapGroup);
  const state = { triggered: false, resetTimer: 0, resetDelay: 4.0 };
  function trigger() { if (!state.triggered) { state.triggered = true; state.resetTimer = state.resetDelay; } }
  /** Red lamp / wolf sense: tint the cover so the hidden pit stands out. */
  function reveal(on) { coverMat.emissive.setHex(on ? 0x551100 : 0x000000); }
  function update(deltaTime) {
    const target = state.triggered ? Math.PI * 0.45 : 0;
    leftHinge.rotation.z += (-target - leftHinge.rotation.z) * 12 * deltaTime; rightHinge.rotation.z += (target - rightHinge.rotation.z) * 12 * deltaTime;
    if (state.triggered) { state.resetTimer -= deltaTime; if (state.resetTimer <= 0) state.triggered = false; }
  }
  return { mesh: trapGroup, stakesMesh: stakesGroup, state, trigger, reveal, update };
}
