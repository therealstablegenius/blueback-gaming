// NASA orbital bay stage (separate from the cave): low gravity, mag boots, coolant vents, rotating centrifuge ring. Rules live in orbit-core.js. Note: this sets scene.background and scene.fog, so use it on its own scene.
import * as THREE from './three.module.js';

export function createNasaSpaceLevel(scene) {
  const spaceGroup = new THREE.Group();

  // 1. Deep Space Skybox & Earth Horizon Glow
  scene.background = new THREE.Color(0x03050a);
  scene.fog = new THREE.FogExp2(0x050914, 0.015);

  const sunLight = new THREE.DirectionalLight(0xffffff, 2.2);
  sunLight.position.set(20, 15, 10);
  spaceGroup.add(sunLight);

  const earthLight = new THREE.HemisphereLight(0x2b7fff, 0x111522, 0.9);
  spaceGroup.add(earthLight);

  // Starfield Particles
  const starGeo = new THREE.BufferGeometry();
  const starCoords = [];
  for (let i = 0; i < 600; i++) {
    starCoords.push(
      (Math.random() - 0.5) * 180,
      (Math.random() - 0.5) * 180,
      (Math.random() - 0.5) * 180
    );
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starCoords, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25 }));
  spaceGroup.add(stars);

  // 2. Modular NASA Orbital Bay Walkway & Airlock Bulkheads
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde6,
    metalness: 0.65,
    roughness: 0.35
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00, // NASA hazard striping accent
    metalness: 0.3,
    roughness: 0.5
  });

  // Main Catwalk Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 48), hullMat);
  deck.position.set(0, -0.2, -20);
  spaceGroup.add(deck);

  // Hazard Stripe Rails
  [-3.8, 3.8].forEach((xPos) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 48), trimMat);
    rail.position.set(xPos, 0.08, -20);
    spaceGroup.add(rail);
  });

  // 3. Rotating Centrifuge Ring Obstacle (Timed Leap Hazard)
  const centrifugePivot = new THREE.Group();
  centrifugePivot.position.set(0, 3.2, -16);
  spaceGroup.add(centrifugePivot);

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.3, 12, 32), hullMat);
  centrifugePivot.add(ringMesh);

  // Rotating Laser/Barrier Bar inside the ring
  const barMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
  const sweepBar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8.2, 12), barMat);
  centrifugePivot.add(sweepBar);

  // 4. High-Pressure Coolant Thruster Vents (Knockback Hazards)
  const vents = [];
  const ventPositions = [
    { pos: new THREE.Vector3(-3.6, 1.2, -8), dir: new THREE.Vector3(1, 0, 0) },
    { pos: new THREE.Vector3(3.6, 1.2, -26), dir: new THREE.Vector3(-1, 0, 0) }
  ];

  const jetGeo = new THREE.ConeGeometry(0.7, 5.5, 16, 1, true);
  jetGeo.rotateZ(-Math.PI / 2);
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0x88f0ff,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide
  });

  ventPositions.forEach((v, idx) => {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 12), trimMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.copy(v.pos);
    spaceGroup.add(nozzle);

    const jetCone = new THREE.Mesh(jetGeo, jetMat.clone());
    jetCone.position.copy(v.pos).addScaledVector(v.dir, 2.8);
    if (v.dir.x < 0) jetCone.rotation.y = Math.PI;
    spaceGroup.add(jetCone);

    vents.push({
      nozzle,
      jetCone,
      origin: v.pos.clone(),
      pushDir: v.dir.clone(),
      active: true,
      cycleTimer: idx * 2.0
    });
  });

  scene.add(spaceGroup);

  // 5. Low-Gravity & Magnetic Boots Physics State
  const state = {
    magBootsOn: true,
    earthGravity: -22.0,
    lunarGravity: -3.8, // ~1/6th gravity when mag-boots are off
    playerVelocity: new THREE.Vector3(),
    time: 0
  };

  function toggleMagBoots() {
    state.magBootsOn = !state.magBootsOn;
    return state.magBootsOn;
  }

  function update(deltaTime, playerMesh) {
    state.time += deltaTime;

    // Rotate centrifuge ring
    centrifugePivot.rotation.z += deltaTime * 1.1;

    // Cycle coolant vents on/off every 2.5 seconds
    vents.forEach((v) => {
      v.cycleTimer += deltaTime;
      v.active = Math.sin(v.cycleTimer * 1.4) > 0;
      v.jetCone.visible = v.active;

      // Apply lateral thruster knockback if player floats into active jet stream
      if (v.active) {
        const dz = Math.abs(playerMesh.position.z - v.origin.z);
        const dy = Math.abs(playerMesh.position.y - v.origin.y);
        if (dz < 1.2 && dy < 1.4) {
          state.playerVelocity.addScaledVector(v.pushDir, 18.0 * deltaTime);
        }
      }
    });

    // Apply Low-Gravity Physics & Momentum Drift
    const activeGravity = state.magBootsOn ? state.earthGravity : state.lunarGravity;
    state.playerVelocity.y += activeGravity * deltaTime;
    playerMesh.position.addScaledVector(state.playerVelocity, deltaTime);

    // Floor collision with the orbital deck
    if (playerMesh.position.y <= 0 && Math.abs(playerMesh.position.x) <= 4.0) {
      playerMesh.position.y = 0;
      state.playerVelocity.y = 0;
      // High friction with Mag-Boots on; icy momentum drift with Mag-Boots off
      const damping = state.magBootsOn ? 0.82 : 0.98;
      state.playerVelocity.x *= damping;
      state.playerVelocity.z *= damping;
    }
  }

  return {
    mesh: spaceGroup,
    state,
    toggleMagBoots,
    update
  };
}
