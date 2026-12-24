// Full underwater cave kit (oxygen HUD, air bubbles, current jets, cave eels) for THE UNDERGROUND's sump. HUD is built with DOM calls (no inline style attributes, no innerHTML) to pass the floor CSP. Rules live in underground-core.js.
import * as THREE from './three.module.js';

export function createFullUnderwaterCaveKit(scene, playerMesh) {
  const kitGroup = new THREE.Group();

  // ==========================================
  // 1. FLOODED TUNNEL & WATER SURFACE
  // ==========================================
  const tunnelPoints = [
    new THREE.Vector3(0, 1.5, 0),
    new THREE.Vector3(0, -1.8, -12),
    new THREE.Vector3(2.2, -3.5, -24),
    new THREE.Vector3(-1.5, -2.5, -36),
    new THREE.Vector3(0, 1.5, -48)
  ];
  const dipCurve = new THREE.CatmullRomCurve3(tunnelPoints);
  const tunnelRadius = 3.6;

  const tubeGeo = new THREE.TubeGeometry(dipCurve, 84, tunnelRadius, 16, false);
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

  const tunnelMesh = new THREE.Mesh(
    tubeGeo,
    new THREE.MeshStandardMaterial({
      color: 0x18242b,
      roughness: 0.35,
      metalness: 0.15,
      side: THREE.BackSide
    })
  );
  kitGroup.add(tunnelMesh);

  const waterLevelY = 0.0;
  const waterGeo = new THREE.PlaneGeometry(16, 42, 24, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterSurface = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      color: 0x0a6c74,
      emissive: 0x032b30,
      roughness: 0.15,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide
    })
  );
  waterSurface.position.set(0, waterLevelY, -24);
  kitGroup.add(waterSurface);

  // ==========================================
  // 2. HUD OXYGEN BAR & RISING AIR BUBBLES
  // ==========================================
  const hudContainer = document.createElement('div');
  hudContainer.style.cssText = `
    position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%);
    width: 240px; padding: 6px 10px; border-radius: 8px;
    background: rgba(6, 22, 30, 0.85); border: 1px solid #00e5ff;
    font-family: sans-serif; color: #ccf7ff; font-size: 12px;
    display: none; flex-direction: column; gap: 4px; z-index: 999;
  `;
  const row = document.createElement('div'); row.style.cssText = 'display:flex; justify-content:space-between;';
  const lbl = document.createElement('span'); lbl.textContent = 'OXYGEN'; const txt = document.createElement('span'); txt.id = 'o2-text'; txt.textContent = '100%'; row.append(lbl, txt);
  const track = document.createElement('div'); track.style.cssText = 'width:100%; height:8px; background:#0b3542; border-radius:4px; overflow:hidden;';
  const fill = document.createElement('div'); fill.id = 'o2-fill'; fill.style.cssText = 'width:100%; height:100%; background:#00e5ff; transition:width 0.1s;'; track.append(fill);
  hudContainer.append(row, track);
  document.body.appendChild(hudContainer);
  const o2Text = hudContainer.querySelector('#o2-text');
  const o2Fill = hudContainer.querySelector('#o2-fill');

  // Rising Bubble Particle Pool
  const bubbles = [];
  const bubbleGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xbef6ff, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 20; i++) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    b.visible = false;
    kitGroup.add(b);
    bubbles.push({ mesh: b, speed: 1.5 + Math.random() * 1.5, wobble: Math.random() * 6 });
  }

  // ==========================================
  // 3. SUBMERGED CURRENT JETS (PUSH HAZARDS)
  // ==========================================
  const currentZones = [
    { zMin: -18, zMax: -12, pushForce: new THREE.Vector3(0, 0, 4.8) }, // Pushes player backward
    { zMin: -34, zMax: -28, pushForce: new THREE.Vector3(1.5, 0, 5.2) }
  ];

  // Visual Current Streak Particles
  const streamLines = [];
  const streakGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.8, 5);
  streakGeo.rotateX(Math.PI / 2);
  const streakMat = new THREE.MeshBasicMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.4 });

  currentZones.forEach((zone) => {
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(streakGeo, streakMat);
      s.position.set(
        (Math.random() - 0.5) * 3.5,
        -1.5 - Math.random() * 2.0,
        zone.zMin + Math.random() * (zone.zMax - zone.zMin)
      );
      kitGroup.add(s);
      streamLines.push({ mesh: s, zone, speed: 6 + Math.random() * 3 });
    }
  });

  // ==========================================
  // 4. LURKING BIOLUMINESCENT CAVE EELS
  // ==========================================
  const eels = [];
  const eelSegmentsCount = 7;
  const eelMat = new THREE.MeshStandardMaterial({
    color: 0x111a24,
    emissive: 0x00ffaa,
    emissiveIntensity: 0.9,
    roughness: 0.3
  });

  const eelPatrolCenters = [
    new THREE.Vector3(0.5, -2.6, -22),
    new THREE.Vector3(-0.8, -2.2, -33)
  ];

  eelPatrolCenters.forEach((center, idx) => {
    const eelGroup = new THREE.Group();
    const segments = [];

    for (let s = 0; s < eelSegmentsCount; s++) {
      const radius = 0.22 * (1 - s / (eelSegmentsCount + 1));
      const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), eelMat.clone());
      seg.position.z = s * 0.32;
      eelGroup.add(seg);
      segments.push(seg);
    }

    const eelLight = new THREE.PointLight(0x00ffaa, 2.0, 8);
    eelGroup.add(eelLight);
    kitGroup.add(eelGroup);

    eels.push({
      group: eelGroup,
      segments,
      light: eelLight,
      center: center.clone(),
      phase: idx * Math.PI,
      stunCooldown: 0
    });
  });

  scene.add(kitGroup);

  // ==========================================
  // 5. UNIFIED UPDATE & PHYSICS LOOP
  // ==========================================
  const state = {
    isUnderwater: false,
    oxygen: 100,
    maxOxygen: 100,
    stunTimer: 0,
    swimVelocity: new THREE.Vector3(),
    time: 0
  };

  const dryFogColor = scene.fog ? scene.fog.color.clone() : new THREE.Color(0x0a0c10);
  const dryFogDensity = scene.fog ? scene.fog.density : 0.04;
  const underwaterFogColor = new THREE.Color(0x03262e);

  function update(deltaTime, input = { forward: 0, right: 0, swimUp: false, swimDown: false, sprint: false }) {
    state.time += deltaTime;

    // 1. Animate water ripples
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      wPos.setY(i, Math.sin(wPos.getX(i) * 1.5 + state.time * 2.5) * 0.06);
    }
    wPos.needsUpdate = true;

    // 2. Check submerged state
    const inPocketZ = playerMesh.position.z < -4 && playerMesh.position.z > -44;
    const headY = playerMesh.position.y + 1.2;
    state.isUnderwater = inPocketZ && headY < waterLevelY;

    // 3. Fog, Oxygen HUD & Air Bubbles
    if (state.isUnderwater) {
      hudContainer.style.display = 'flex';
      if (scene.fog) {
        scene.fog.color.lerp(underwaterFogColor, 8.0 * deltaTime);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.085, 8.0 * deltaTime);
      }
      state.oxygen = Math.max(0, state.oxygen - 12.0 * deltaTime);

      // Spawn & float air bubbles upward to surface
      bubbles.forEach((b, i) => {
        if (!b.mesh.visible && Math.random() < 0.1) {
          b.mesh.visible = true;
          b.mesh.position.set(
            playerMesh.position.x + (Math.random() - 0.5) * 0.3,
            playerMesh.position.y + 1.1,
            playerMesh.position.z - 0.4
          );
        }
        if (b.mesh.visible) {
          b.mesh.position.y += b.speed * deltaTime;
          b.mesh.position.x += Math.sin(state.time * 6 + b.wobble) * 0.015;
          if (b.mesh.position.y >= waterLevelY) b.mesh.visible = false;
        }
      });
    } else {
      state.oxygen = Math.min(state.maxOxygen, state.oxygen + 32.0 * deltaTime);
      if (state.oxygen >= 100) hudContainer.style.display = 'none';
      if (scene.fog) {
        scene.fog.color.lerp(dryFogColor, 8.0 * deltaTime);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, dryFogDensity, 8.0 * deltaTime);
      }
      bubbles.forEach((b) => { b.mesh.visible = false; });
    }

    // Update HUD Bar colors
    o2Text.textContent = `${Math.round(state.oxygen)}%`;
    o2Fill.style.width = `${state.oxygen}%`;
    o2Fill.style.background = state.oxygen < 25 ? '#ff3344' : '#00e5ff';

    // 4. Animate Current Jets & Apply Pushback Force
    const currentPush = new THREE.Vector3();
    streamLines.forEach((s) => {
      s.mesh.position.z += s.speed * deltaTime;
      if (s.mesh.position.z > s.zone.zMax) s.mesh.position.z = s.zone.zMin;
    });

    if (inPocketZ && playerMesh.position.y < waterLevelY) {
      currentZones.forEach((z) => {
        if (playerMesh.position.z >= z.zMin && playerMesh.position.z <= z.zMax) {
          currentPush.add(z.pushForce);
        }
      });
    }

    // 5. Animate Lurking Cave Eels & Electric Shock Check
    if (state.stunTimer > 0) state.stunTimer -= deltaTime;

    eels.forEach((eel) => {
      if (eel.stunCooldown > 0) eel.stunCooldown -= deltaTime;

      // Slither figure-eight patrol path
      const angle = state.time * 1.4 + eel.phase;
      eel.group.position.set(
        eel.center.x + Math.sin(angle) * 2.2,
        eel.center.y + Math.cos(angle * 2) * 0.5,
        eel.center.z + Math.cos(angle) * 1.8
      );
      eel.group.rotation.y = angle + Math.PI / 2;

      // Undulate body segments
      eel.segments.forEach((seg, idx) => {
        seg.position.x = Math.sin(state.time * 8 - idx * 0.7) * 0.14;
      });

      // Check shock proximity to player
      const dist = playerMesh.position.distanceTo(eel.group.position);
      if (dist < 1.6 && eel.stunCooldown <= 0) {
        state.stunTimer = 1.1; // Brief electric stun
        state.oxygen = Math.max(0, state.oxygen - 18); // Shock knocks wind out of player
        eel.stunCooldown = 3.0;
        eel.light.color.setHex(0xffff00); // Flash yellow on discharge
      } else if (eel.stunCooldown <= 2.5) {
        eel.light.color.setHex(0x00ffaa);
      }
    });

    // 6. Swimming Movement & Bounds Clamping
    if (inPocketZ && playerMesh.position.y < waterLevelY) {
const canMove = state.stunTimer <= 0;
const swimSpeed = canMove ? (input.sprint ? 8.8 : 5.2) : 0.8;
state.swimVelocity.z = -input.forward * swimSpeed + currentPush.z;
state.swimVelocity.x = input.right * swimSpeed + currentPush.x;
if (canMove && input.swimUp) {
state.swimVelocity.y = 4.5;
} else if (canMove && input.swimDown) {
state.swimVelocity.y = -4.5;
} else {
state.swimVelocity.y = THREE.MathUtils.lerp(state.swimVelocity.y, 0.6, 4.0 * deltaTime);
}
playerMesh.position.addScaledVector(state.swimVelocity, deltaTime);
const t = THREE.MathUtils.clamp(-playerMesh.position.z / 48, 0, 1);
const centerPt = dipCurve.getPointAt(t);
playerMesh.position.y = THREE.MathUtils.clamp(
playerMesh.position.y,
centerPt.y - tunnelRadius + 0.6,
centerPt.y + tunnelRadius - 1.1
);
}
return {
isUnderwater: state.isUnderwater,
oxygen: Math.round(state.oxygen),
isStunned: state.stunTimer > 0,
isDrowning: state.oxygen <= 0
};
}
return {
mesh: kitGroup,
state,
update
};
}
