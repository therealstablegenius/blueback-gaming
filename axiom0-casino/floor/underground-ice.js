// Cracking ice sheet prop for THE UNDERGROUND's ice rooms. Pairs with IceSheetTrap in underground-core.js.
import * as THREE from './three.module.js';

export function createAlaskanIceSheet(scene, size = 5.0) {
  const iceGroup = new THREE.Group();

  // 1. Freezing Arctic Water Underneath
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x092436,
    roughness: 0.2,
    metalness: 0.6
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(size + 0.4, size + 0.4), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = -0.15;
  iceGroup.add(waterPlane);

  // 2. Main Ice Slab Pivot (For shaking and sinking)
  const slabPivot = new THREE.Group();
  iceGroup.add(slabPivot);

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xcceeff,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9
  });

  // Divide slab into 4 fracture quadrants so they can tilt and sink independently
  const half = size / 2;
  const shards = [];
  const shardOffsets = [
    [-half / 2, -half / 2],
    [half / 2, -half / 2],
    [-half / 2, half / 2],
    [half / 2, half / 2]
  ];

  shardOffsets.forEach(([x, z]) => {
    const shard = new THREE.Mesh(new THREE.BoxGeometry(half - 0.04, 0.35, half - 0.04), iceMat);
    shard.position.set(x, 0, z);
    slabPivot.add(shard);
    shards.push({
      mesh: shard,
      baseX: x,
      baseZ: z,
      tiltAxis: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(),
      sinkSpeed: 0.8 + Math.random() * 0.5
    });
  });

  // 3. Glowing Fracture Lines (Appear as ice stresses)
  const crackMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0
  });
  const crackPoints = [
    new THREE.Vector3(-half, 0.19, 0),
    new THREE.Vector3(half, 0.19, 0),
    new THREE.Vector3(0, 0.19, -half),
    new THREE.Vector3(0, 0.19, half),
    new THREE.Vector3(-half * 0.7, 0.19, -half * 0.7),
    new THREE.Vector3(half * 0.7, 0.19, half * 0.7)
  ];
  const crackGeo = new THREE.BufferGeometry().setFromPoints(crackPoints);
  const crackLines = new THREE.LineSegments(crackGeo, crackMat);
  slabPivot.add(crackLines);

  scene.add(iceGroup);

  // Ice Hazard State
  const state = {
    status: 'intact', // 'intact' | 'cracking' | 'broken'
    stressTimer: 0,
    breakThreshold: 1.6, // Seconds of weight before shattering
    refreezeTimer: 0,
    refreezeDelay: 6.0, // Seconds until ice freezes over again
    halfSize: half
  };

  // Call every frame with player's world X/Z position and whether they are grounded
  function checkPlayerWeight(playerPos, isGrounded) {
    const localPos = iceGroup.worldToLocal(playerPos.clone());
    const onSheet =
      isGrounded &&
      Math.abs(localPos.x) <= state.halfSize &&
      Math.abs(localPos.z) <= state.halfSize;

    if (onSheet && state.status === 'intact') {
      state.status = 'cracking';
    }

    // Returns true if the ice has given way beneath the player
    return onSheet && state.status === 'broken';
  }

  function update(deltaTime) {
    if (state.status === 'cracking') {
      state.stressTimer += deltaTime;
      const stressRatio = Math.min(1.0, state.stressTimer / state.breakThreshold);

      // Reveal fracture lines and vibrate the ice slab
      crackMat.opacity = stressRatio * 0.95;
      slabPivot.position.x = (Math.random() - 0.5) * 0.08 * stressRatio;
      slabPivot.position.z = (Math.random() - 0.5) * 0.08 * stressRatio;

      if (state.stressTimer >= state.breakThreshold) {
        state.status = 'broken';
        state.refreezeTimer = state.refreezeDelay;
        slabPivot.position.set(0, 0, 0);
        crackMat.opacity = 0;
      }
    } else if (state.status === 'broken') {
      // Sink and tilt individual ice shards into the freezing water
      shards.forEach((s) => {
        s.mesh.position.y -= s.sinkSpeed * deltaTime;
        s.mesh.rotateOnAxis(s.tiltAxis, 1.2 * deltaTime);
      });

      // Refreeze after delay so the route isn't permanently soft-locked
      state.refreezeTimer -= deltaTime;
      if (state.refreezeTimer <= 0) {
        state.status = 'intact';
        state.stressTimer = 0;
        shards.forEach((s) => {
          s.mesh.position.set(s.baseX, 0, s.baseZ);
          s.mesh.rotation.set(0, 0, 0);
        });
      }
    }
  }

  return {
    mesh: iceGroup,
    state,
    checkPlayerWeight,
    update
  };
}
