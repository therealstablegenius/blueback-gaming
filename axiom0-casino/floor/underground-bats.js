// Cave bat swarm prop for THE UNDERGROUND's bat roosts. Rules live in BatSwarm in underground-core.js.
import * as THREE from './three.module.js';

export function createCaveBatSwarm(scene, roostPosition = new THREE.Vector3(0, 3.5, -20), batCount = 28) {
  const swarmGroup = new THREE.Group();
  swarmGroup.position.copy(roostPosition);

  // 1. Lightweight Flapping Bat Mesh Builder
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18151c, roughness: 0.8 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x26202e,
    roughness: 0.7,
    side: THREE.DoubleSide
  });

  const bodyGeo = new THREE.ConeGeometry(0.08, 0.28, 5);
  bodyGeo.rotateX(Math.PI / 2);
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.16);

  const bats = [];

  for (let i = 0; i < batCount; i++) {
    const batPivot = new THREE.Group();

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    batPivot.add(body);

    // Left & Right Articulated Wings
    const leftWingPivot = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.16, 0, 0);
    leftWingPivot.add(leftWing);
    batPivot.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.16, 0, 0);
    rightWingPivot.add(rightWing);
    batPivot.add(rightWingPivot);

    // Initial hanging roost offset
    const roostOffset = new THREE.Vector3(
      (Math.random() - 0.5) * 2.5,
      (Math.random() - 0.5) * 0.6,
      (Math.random() - 0.5) * 2.5
    );
    batPivot.position.copy(roostOffset);
    batPivot.rotation.x = Math.PI; // Hanging upside down

    swarmGroup.add(batPivot);

    bats.push({
      mesh: batPivot,
      leftWing: leftWingPivot,
      rightWing: rightWingPivot,
      roostOffset,
      orbitAngle: Math.random() * Math.PI * 2,
      orbitRadius: 0.8 + Math.random() * 1.4,
      orbitHeight: (Math.random() - 0.3) * 1.6,
      flapSpeed: 18 + Math.random() * 8,
      scatterDir: new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 0.8,
        -1 - Math.random() * 2
      ).normalize()
    });
  }

  scene.add(swarmGroup);

  // 2. Swarm & Disorientation State
  const state = {
    mode: 'roosting', // 'roosting' | 'swarming' | 'scattering'
    timer: 0,
    swarmDuration: 3.5, // Seconds bats blind/disorient the player
    isPlayerDisoriented: false,
    cameraShakeOffset: new THREE.Vector3()
  };

  // Call this when player gets too close OR uses a loud ability (Howl / Sonic Lure)
  function startle() {
    if (state.mode === 'roosting') {
      state.mode = 'swarming';
      state.timer = state.swarmDuration;
      state.isPlayerDisoriented = true;
    }
  }

  function update(deltaTime, playerPos) {
    const distToRoost = playerPos.distanceTo(roostPosition);

    // Auto-startle if player walks within 5.5 units of the roost
    if (state.mode === 'roosting' && distToRoost < 5.5) {
      startle();
    }

    if (state.mode === 'swarming') {
      state.timer -= deltaTime;

      // Move swarm center directly onto the player's head/camera area
      const targetPos = new THREE.Vector3(playerPos.x, playerPos.y + 1.4, playerPos.z);
      swarmGroup.position.lerp(targetPos, 6.0 * deltaTime);

      // Generate disorientation camera wobble vector for your camera controller
      const intensity = Math.min(1.0, state.timer / 1.0) * 0.18;
      state.cameraShakeOffset.set(
        Math.sin(performance.now() * 0.03) * intensity,
        Math.cos(performance.now() * 0.04) * intensity,
        0
      );

      // Orbit bats erratically around the player's head while flapping wings
      bats.forEach((b, idx) => {
        b.orbitAngle += deltaTime * (6.0 + (idx % 4));
        const targetX = Math.cos(b.orbitAngle) * b.orbitRadius;
        const targetZ = Math.sin(b.orbitAngle) * b.orbitRadius;
        const targetY = b.orbitHeight + Math.sin(b.orbitAngle * 2.0) * 0.35;

        b.mesh.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 8.0 * deltaTime);
        b.mesh.rotation.set(0, -b.orbitAngle, 0);

        const flap = Math.sin(performance.now() * 0.001 * b.flapSpeed) * 0.85;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      });

      if (state.timer <= 0) {
        state.mode = 'scattering';
        state.isPlayerDisoriented = false;
        state.cameraShakeOffset.set(0, 0, 0);
        state.timer = 3.0;
      }
    } else if (state.mode === 'scattering') {
      state.timer -= deltaTime;

      // Fly rapidly deeper into the cave and fade away
      bats.forEach((b) => {
        b.mesh.position.addScaledVector(b.scatterDir, 11.0 * deltaTime);
        const flap = Math.sin(performance.now() * 0.001 * b.flapSpeed) * 0.9;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      });

      if (state.timer <= 0) {
        swarmGroup.visible = false; // Swarm has dispersed
      }
    }
  }

  return {
    mesh: swarmGroup,
    state,
    startle,
    update
  };
}
