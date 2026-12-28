// Procedural cave tunnel, crystals and falling-stalactite props for THE UNDERGROUND. Rules for the falling stalactites live in StalactiteHazard in underground-core.js.
import * as THREE from '../vendor/three.module.js';

export function createProceduralCave(scene, hazardCount = 8) {
  const caveGroup = new THREE.Group();

  // 1. Atmospheric Cave Fog & Ambient Darkness
  scene.fog = new THREE.FogExp2(0x0a0c10, 0.045);
  const ambientLight = new THREE.AmbientLight(0x1a2233, 0.4);
  caveGroup.add(ambientLight);

  // 2. Winding Cave Tunnel Path (Catmull-Rom Spline)
  const pathPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(6, -1, -18),
    new THREE.Vector3(-4, -2, -36),
    new THREE.Vector3(8, 0, -54),
    new THREE.Vector3(0, 1, -72)
  ];
  const cavePath = new THREE.CatmullRomCurve3(pathPoints);

  // 3. Procedural Jagged Rock Walls (Inverted TubeGeometry)
  const tunnelRadius = 5.5;
  const tubeGeo = new THREE.TubeGeometry(cavePath, 64, tunnelRadius, 16, false);

  // Displace vertices to create craggy, organic cavern walls
  const posAttr = tubeGeo.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    vertex.fromBufferAttribute(posAttr, i);
    const noise =
      Math.sin(vertex.x * 0.9) * Math.cos(vertex.z * 0.9) * 0.85 +
      (Math.random() - 0.5) * 0.35;
    vertex.x += noise;
    vertex.y += noise * 0.7;
    posAttr.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  tubeGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x2c2a29,
    roughness: 0.92,
    metalness: 0.05,
    side: THREE.BackSide // Render interior walls of the tunnel
  });
  const tunnelMesh = new THREE.Mesh(tubeGeo, rockMat);
  caveGroup.add(tunnelMesh);

  // 4. Flat Walkable Cavern Floor & Glowing Crystal Clusters
  const floorGeo = new THREE.PlaneGeometry(18, 85, 16, 32);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e1d1c, roughness: 0.95 });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(2, -3.2, -36);
  caveGroup.add(floorMesh);

  // Bioluminescent / Oracle Crystals for natural cave lighting
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x00ffcc,
    emissive: 0x00aa88,
    emissiveIntensity: 0.8,
    roughness: 0.2
  });
  const crystalGeo = new THREE.ConeGeometry(0.25, 1.1, 5);

  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const pt = cavePath.getPointAt(t);
    const sideOffset = i % 2 === 0 ? 3.2 : -3.2;

    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.set(pt.x + sideOffset, -2.8, pt.z);
    crystal.rotation.z = sideOffset > 0 ? 0.3 : -0.3;
    caveGroup.add(crystal);

    const crystalLight = new THREE.PointLight(0x00ffcc, 2.2, 12);
    crystalLight.position.set(pt.x + sideOffset * 0.8, -2.0, pt.z);
    caveGroup.add(crystalLight);
  }

  // 5. Dynamic Falling Stalactite Hazards
  const stalactites = [];
  const stalactiteGeo = new THREE.ConeGeometry(0.45, 2.4, 7);
  stalactiteGeo.rotateX(Math.PI); // Point downward
  const stalactiteMat = new THREE.MeshStandardMaterial({ color: 0x46423f, roughness: 0.85 });

  for (let i = 0; i < hazardCount; i++) {
    const t = 0.12 + (i / hazardCount) * 0.78;
    const pt = cavePath.getPointAt(t);
    const offsetX = (Math.random() - 0.5) * 4.5;

    const mesh = new THREE.Mesh(stalactiteGeo, stalactiteMat);
    const ceilingY = pt.y + tunnelRadius - 1.2;
    mesh.position.set(pt.x + offsetX, ceilingY, pt.z);
    caveGroup.add(mesh);

    // Ground dust warning ring
    const shadowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.8, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    shadowRing.rotation.x = -Math.PI / 2;
    shadowRing.position.set(pt.x + offsetX, -3.18, pt.z);
    caveGroup.add(shadowRing);

    stalactites.push({
      mesh,
      shadowRing,
      ceilingY,
      state: 'idle', // 'idle' | 'shaking' | 'falling' | 'shattered'
      timer: 0,
      velocityY: 0
    });
  }

  scene.add(caveGroup);

  // 6. Frame Update & Proximity Trigger Logic
  function update(deltaTime, playerPos) {
    stalactites.forEach((s) => {
      const horizDist = Math.hypot(playerPos.x - s.mesh.position.x, playerPos.z - s.mesh.position.z);

      // Trigger tremor when player approaches within 6 units
      if (s.state === 'idle' && horizDist < 6.0) {
        s.state = 'shaking';
        s.timer = 0.85; // Warning tremor duration before drop
        s.shadowRing.material.opacity = 0.45;
      }

      if (s.state === 'shaking') {
        s.timer -= deltaTime;
        s.mesh.position.x += (Math.random() - 0.5) * 0.08;
        if (s.timer <= 0) {
          s.state = 'falling';
          s.velocityY = 0;
        }
      } else if (s.state === 'falling') {
        s.velocityY += 24.0 * deltaTime; // Gravity acceleration
        s.mesh.position.y -= s.velocityY * deltaTime;

        // Impact cavern floor
        if (s.mesh.position.y <= -2.2) {
          s.state = 'shattered';
          s.mesh.visible = false;
          s.shadowRing.material.opacity = 0;
          s.timer = 5.0; // Respawn cooldown
        }
      } else if (s.state === 'shattered') {
        s.timer -= deltaTime;
        if (s.timer <= 0) {
          s.state = 'idle';
          s.mesh.position.y = s.ceilingY;
          s.mesh.visible = true;
        }
      }
    });
  }

  return {
    mesh: caveGroup,
    cavePath,
    stalactites,
    update
  };
}
