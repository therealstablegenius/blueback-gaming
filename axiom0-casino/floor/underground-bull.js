// The Brazen Bull: a bronze prop for THE UNDERGROUND's Tower Room (fiction; only the prop is drawn, the mannequin stand-in stays off screen behind the hatch).
import * as THREE from './three.module.js';

export function createBrazenBull(scene) {
  const bullGroup = new THREE.Group();

  // 1. Bronze Material with Dynamic Heat Glow
  const bronzeMaterial = new THREE.MeshStandardMaterial({
    color: 0x8c5828,
    metalness: 0.85,
    roughness: 0.35,
    emissive: 0xff3300,
    emissiveIntensity: 0.0 // Increases as the fire heats the bull
  });

  // 2. Main Hollow Body (Cylinder)
  const bodyGeo = new THREE.CylinderGeometry(1.1, 1.1, 2.8, 16);
  bodyGeo.rotateZ(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, bronzeMaterial);
  body.position.y = 1.6;
  bullGroup.add(body);

  // 3. Head, Snout & Horns
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), bronzeMaterial);
  head.position.set(1.6, 1.9, 0);
  bullGroup.add(head);

  const hornGeo = new THREE.ConeGeometry(0.15, 0.9, 8);
  const leftHorn = new THREE.Mesh(hornGeo, bronzeMaterial);
  leftHorn.position.set(1.7, 2.4, -0.55);
  leftHorn.rotation.set(-0.5, 0, -0.3);
  bullGroup.add(leftHorn);

  const rightHorn = new THREE.Mesh(hornGeo, bronzeMaterial);
  rightHorn.position.set(1.7, 2.4, 0.55);
  rightHorn.rotation.set(0.5, 0, -0.3);
  bullGroup.add(rightHorn);

  // 4. Four Bronze Legs
  const legGeo = new THREE.CylinderGeometry(0.22, 0.18, 1.2, 8);
  const legOffsets = [
    [-1.0, 0.6, -0.6],
    [-1.0, 0.6, 0.6],
    [1.0, 0.6, -0.6],
    [1.0, 0.6, 0.6]
  ];
  legOffsets.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, bronzeMaterial);
    leg.position.set(x, y, z);
    bullGroup.add(leg);
  });

  // 5. Hinged Side Hatch Door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0, 2.1, 1.05); // Hinge placed at top edge of side
  const doorGeo = new THREE.BoxGeometry(1.4, 0.9, 0.1);
  const doorMesh = new THREE.Mesh(doorGeo, bronzeMaterial);
  doorMesh.position.set(0, -0.45, 0); // Offset downward from hinge
  doorPivot.add(doorMesh);
  bullGroup.add(doorPivot);

  // 6. Fire Bed Underneath
  const fireLight = new THREE.PointLight(0xff4500, 0, 8);
  fireLight.position.set(0, 0.4, 0);
  bullGroup.add(fireLight);

  const emberGeo = new THREE.BoxGeometry(2.2, 0.2, 1.2);
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff2200 });
  const embers = new THREE.Mesh(emberGeo, emberMat);
  embers.position.set(0, 0.1, 0);
  bullGroup.add(embers);

  // 7. Nostril Smoke Particles
  const smokeParticles = [];
  const smokeGeo = new THREE.SphereGeometry(0.12, 6, 6);
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xcccccc,
    transparent: true,
    opacity: 0.6
  });

  for (let i = 0; i < 15; i++) {
    const p = new THREE.Mesh(smokeGeo, smokeMat.clone());
    p.visible = false;
    bullGroup.add(p);
    smokeParticles.push({ mesh: p, life: Math.random() });
  }

  scene.add(bullGroup);

  // State & Update Loop Controller
  const state = {
    isOpen: false,
    isLit: false,
    heat: 0 // 0.0 to 1.0
  };

  function update(deltaTime) {
    // Animate hatch door opening/closing
    const targetRotation = state.isOpen ? Math.PI * 0.65 : 0;
    doorPivot.rotation.x += (targetRotation - doorPivot.rotation.x) * 5 * deltaTime;

    // Update heat level and bronze glow
    if (state.isLit) {
      state.heat = Math.min(1.0, state.heat + deltaTime * 0.25);
    } else {
      state.heat = Math.max(0.0, state.heat - deltaTime * 0.15);
    }

    bronzeMaterial.emissiveIntensity = state.heat * 0.85;
    fireLight.intensity = state.isLit ? 3.5 + Math.sin(performance.now() * 0.01) * 0.8 : 0;
    embers.visible = state.isLit;

    // Emit steam/smoke from nostrils when heated
    smokeParticles.forEach((p) => {
      if (state.heat > 0.3) {
        p.mesh.visible = true;
        p.life += deltaTime * 0.8;
        if (p.life >= 1.0) {
          p.life = 0;
          const side = Math.random() > 0.5 ? 0.25 : -0.25;
          p.mesh.position.set(2.1, 1.75, side);
          p.mesh.scale.setScalar(0.5);
        }
        p.mesh.position.x += deltaTime * 1.2;
        p.mesh.position.y += deltaTime * 0.9;
        p.mesh.scale.addScalar(deltaTime * 1.5);
        p.mesh.material.opacity = (1.0 - p.life) * 0.5 * state.heat;
      } else {
        p.mesh.visible = false;
      }
    });
  }

  return {
    mesh: bullGroup,
    state,
    update,
    toggleDoor: () => { state.isOpen = !state.isOpen; },
    ignite: (active = true) => { state.isLit = active; }
  };
}
