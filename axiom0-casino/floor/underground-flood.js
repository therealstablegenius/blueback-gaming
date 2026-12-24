// Flooded pocket and swimming controller for THE UNDERGROUND's sump segment. Rules: oxygen and swim speed in underground-core.js.
import * as THREE from './three.module.js';

export function createFloodedCavePocket(scene) {
  const pocketGroup = new THREE.Group();

  // 1. Tunnel Path That Dips Below Water Level (Y = 0)
  const tunnelPoints = [
    new THREE.Vector3(0, 1.5, 0),     // Dry entry ledge
    new THREE.Vector3(0, -1.8, -10),  // Sloping down into water
    new THREE.Vector3(2, -3.2, -20),  // Deepest submerged pocket
    new THREE.Vector3(-1, -2.2, -30), // Rising back toward surface
    new THREE.Vector3(0, 1.5, -40)    // Dry exit ledge
  ];
  const dipCurve = new THREE.CatmullRomCurve3(tunnelPoints);

  const tunnelRadius = 3.2;
  const tubeGeo = new THREE.TubeGeometry(dipCurve, 72, tunnelRadius, 16, false);

  // Displace vertices for craggy wet stone walls
  const posAttr = tubeGeo.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    vertex.fromBufferAttribute(posAttr, i);
    const crag = Math.sin(vertex.x * 1.4) * Math.cos(vertex.z * 1.4) * 0.35;
    vertex.x += crag;
    vertex.y += crag * 0.8;
    posAttr.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  tubeGeo.computeVertexNormals();

  const wetRockMat = new THREE.MeshStandardMaterial({
    color: 0x1b262c,
    roughness: 0.35, // Lower roughness gives a wet sheen
    metalness: 0.15,
    side: THREE.BackSide
  });
  const tunnelMesh = new THREE.Mesh(tubeGeo, wetRockMat);
  pocketGroup.add(tunnelMesh);

  // 2. Translucent Water Surface Plane at Y = 0
  const waterLevelY = 0.0;
  const waterGeo = new THREE.PlaneGeometry(14, 34, 24, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0a6c74,
    emissive: 0x032b30,
    roughness: 0.15,
    metalness: 0.3,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide
  });
  const waterSurface = new THREE.Mesh(waterGeo, waterMat);
  waterSurface.position.set(0, waterLevelY, -20);
  pocketGroup.add(waterSurface);

  // Underwater Bioluminescent Guide Light
  const aquaLight = new THREE.PointLight(0x00d4ff, 2.5, 18);
  aquaLight.position.set(1, -2.5, -20);
  pocketGroup.add(aquaLight);

  scene.add(pocketGroup);

  // 3. Swimming & Oxygen State
  const state = {
    isUnderwater: false,
    oxygen: 100, // 0 to 100
    maxOxygen: 100,
    oxygenDrainRate: 14.0, // Units per second while submerged
    oxygenRecoverRate: 30.0,
    swimVelocity: new THREE.Vector3(),
    time: 0
  };

  // Store original scene fog so we can swap to murky blue-green underwater
  const dryFogColor = scene.fog ? scene.fog.color.clone() : new THREE.Color(0x0a0c10);
  const dryFogDensity = scene.fog ? scene.fog.density : 0.04;
  const underwaterFogColor = new THREE.Color(0x042930);

  function update(deltaTime, playerMesh, camera, input = { forward: 0, right: 0, swimUp: false, swimDown: false }) {
    state.time += deltaTime;

    // Gentle water surface ripple animation
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      wPos.setY(i, Math.sin(wx * 1.5 + state.time * 2.5) * 0.06 + Math.cos(wz * 1.2 + state.time * 2.0) * 0.06);
    }
    wPos.needsUpdate = true;

    // Check if player's head is below the waterline inside the pocket
    const inPocketZ = playerMesh.position.z < -4 && playerMesh.position.z > -36;
    const headY = playerMesh.position.y + 1.2;
    state.isUnderwater = inPocketZ && headY < waterLevelY;

    // Swap camera fog and manage oxygen meter
    if (state.isUnderwater) {
      if (scene.fog) {
        scene.fog.color.lerp(underwaterFogColor, 8.0 * deltaTime);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.085, 8.0 * deltaTime);
      }
      state.oxygen = Math.max(0, state.oxygen - state.oxygenDrainRate * deltaTime);
    } else {
      if (scene.fog) {
        scene.fog.color.lerp(dryFogColor, 8.0 * deltaTime);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, dryFogDensity, 8.0 * deltaTime);
      }
      state.oxygen = Math.min(state.maxOxygen, state.oxygen + state.oxygenRecoverRate * deltaTime);
    }

    // Apply 3D Swimming Buoyancy & Stroke Physics when in water
    if (inPocketZ && playerMesh.position.y < waterLevelY) {
      const swimSpeed = 5.5;
      state.swimVelocity.z = -input.forward * swimSpeed;
      state.swimVelocity.x = input.right * swimSpeed;

      // Vertical swim strokes vs. gentle upward buoyancy
      if (input.swimUp) {
        state.swimVelocity.y = 4.2;
      } else if (input.swimDown) {
        state.swimVelocity.y = -4.2;
      } else {
        // Gentle upward buoyancy drift
        state.swimVelocity.y = THREE.MathUtils.lerp(state.swimVelocity.y, 0.65, 4.0 * deltaTime);
      }

      playerMesh.position.addScaledVector(state.swimVelocity, deltaTime);

      // Keep player inside the submerged tunnel bounds
      const t = THREE.MathUtils.clamp(-playerMesh.position.z / 40, 0, 1);
      const centerPt = dipCurve.getPointAt(t);
      const minFloorY = centerPt.y - tunnelRadius + 0.6;
      const maxCeilingY = centerPt.y + tunnelRadius - 1.2;
      playerMesh.position.y = THREE.MathUtils.clamp(playerMesh.position.y, minFloorY, maxCeilingY);
    }

    return {
      isUnderwater: state.isUnderwater,
      oxygen: Math.round(state.oxygen),
      isDrowning: state.oxygen <= 0
    };
  }

  return {
    mesh: pocketGroup,
    dipCurve,
    state,
    update
  };
}
