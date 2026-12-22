// Laser security grid prop for THE UNDERGROUND's vault approach. Pairs with LaserGrid in underground-core.js.
import * as THREE from './three.module.js';

export function createJapaneseLaserGrid(scene, width = 6.0) {
  const gridGroup = new THREE.Group();

  // 1. Industrial Rooftop Emitter Pillars (Left & Right)
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x1e2229,
    metalness: 0.8,
    roughness: 0.3
  });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });

  const halfWidth = width / 2;
  const pillarOffsets = [-halfWidth, halfWidth];

  pillarOffsets.forEach((xPos) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 0.35), housingMat);
    pillar.position.set(xPos, 1.3, 0);
    gridGroup.add(pillar);

    // Top warning beacon
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 12), lensMat);
    beacon.position.set(xPos, 2.68, 0);
    gridGroup.add(beacon);
  });

  // 2. Sweeping Laser Beams (3 Horizontal Tiers)
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xff0033,
    transparent: true,
    opacity: 0.85
  });

  const beamHeights = [0.45, 1.15, 1.85];
  const beams = [];

  beamHeights.forEach((baseY, index) => {
    const beamGeo = new THREE.CylinderGeometry(0.025, 0.025, width - 0.3, 8);
    beamGeo.rotateZ(Math.PI / 2); // Align horizontally across pillars

    const beamMesh = new THREE.Mesh(beamGeo, laserMat.clone());
    beamMesh.position.set(0, baseY, 0);
    gridGroup.add(beamMesh);

    beams.push({
      mesh: beamMesh,
      baseY,
      phaseOffset: index * 1.4
    });
  });

  // 3. Alarm Point Light (Flashes when tripped)
  const alarmLight = new THREE.PointLight(0xff0022, 0, 10);
  alarmLight.position.set(0, 2.8, 0);
  gridGroup.add(alarmLight);

  scene.add(gridGroup);

  // Security Grid State
  const state = {
    active: true,
    tripped: false,
    sweepSpeed: 2.0,
    sweepAmplitude: 0.25,
    time: 0,
    alarmTimer: 0
  };

  // Call this when an EMP gadget hits the grid
  function disableWithEMP(duration = 5.0) {
    state.active = false;
    state.tripped = false;
    beams.forEach((b) => { b.mesh.visible = false; });
    setTimeout(() => {
      state.active = true;
      beams.forEach((b) => { b.mesh.visible = true; });
    }, duration * 1000);
  }

  // Check if player's bounding box intersects any active laser beam
  function checkPlayerCollision(playerBox3, isCloaked = false) {
    if (!state.active || isCloaked) return false;

    const beamBox = new THREE.Box3();
    for (const b of beams) {
      beamBox.setFromObject(b.mesh);
      if (beamBox.intersectsBox(playerBox3)) {
        state.tripped = true;
        state.alarmTimer = 4.0;
        return true;
      }
    }
    return false;
  }

  function update(deltaTime) {
    state.time += deltaTime;

    if (state.active) {
      beams.forEach((b) => {
        // Oscillate beams vertically to create timing gaps
        b.mesh.position.y =
          b.baseY + Math.sin(state.time * state.sweepSpeed + b.phaseOffset) * state.sweepAmplitude;

        // Subtle high-frequency laser flicker
        b.mesh.material.opacity = 0.75 + Math.sin(state.time * 30 + b.phaseOffset) * 0.2;
      });
    }

    // Strobe alarm light if tripped
    if (state.tripped) {
      state.alarmTimer -= deltaTime;
      alarmLight.intensity = Math.sin(state.time * 20) > 0 ? 5.0 : 0.2;
      if (state.alarmTimer <= 0) {
        state.tripped = false;
        alarmLight.intensity = 0;
      }
    }
  }

  return {
    mesh: gridGroup,
    state,
    disableWithEMP,
    checkPlayerCollision,
    update
  };
}
