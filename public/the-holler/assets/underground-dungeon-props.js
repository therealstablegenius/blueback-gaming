// DUNGEON PROPS PACK — stretching rack, iron maiden cabinet, gibbet cage, pillory. Empty period furniture
// for the Underground's Tower Room / holding cells. Stylised props only; nobody is shown in them. Fiction.
import * as THREE from '../vendor/three.module.js';

export function createDungeonPropsPack(scene) {
  const group = new THREE.Group();
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9 });
  const rustedIronMat = new THREE.MeshStandardMaterial({ color: 0x2f3237, metalness: 0.8, roughness: 0.45 });
  const spikeSteelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.25 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x9c7c54, roughness: 0.95 });

  function createRack(position = new THREE.Vector3(-4, 0, -4)) {
    const rack = new THREE.Group(); rack.position.copy(position);
    [-0.75, 0.75].forEach((x) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 3.6), darkWoodMat); r.position.set(x, 0.65, 0); rack.add(r); });
    [[-0.75, -1.5], [0.75, -1.5], [-0.75, 1.5], [0.75, 1.5]].forEach(([lx, lz]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), darkWoodMat); l.position.set(lx, 0.35, lz); rack.add(l); });
    const rollers = [];
    [-1.55, 1.55].forEach((rz) => {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 10), darkWoodMat);
      roller.rotation.z = Math.PI / 2; roller.position.set(0, 0.78, rz);
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6), rustedIronMat); spoke.position.set(0.95, 0, 0); roller.add(spoke);
      rack.add(roller); rollers.push(roller);
    });
    [-0.35, 0.35].forEach((rx) => { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.0, 6), ropeMat); rope.rotation.x = Math.PI / 2; rope.position.set(rx, 0.78, 0); rack.add(rope); });
    group.add(rack);
    return { mesh: rack, rollers };
  }

  function createIronMaiden(position = new THREE.Vector3(4, 0, -5)) {
    const maiden = new THREE.Group(); maiden.position.copy(position);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.6, 2.5, 12, 1, false, Math.PI * 0.5, Math.PI), rustedIronMat); body.position.y = 1.25; maiden.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), rustedIronMat); dome.position.y = 2.48; maiden.add(dome);
    const mk = (sx, off) => {
      const pivot = new THREE.Group(); pivot.position.set(sx, 1.25, 0.1);
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, 0.08), rustedIronMat); d.position.set(off, 0, 0); pivot.add(d);
      return pivot;
    };
    const leftDoorPivot = mk(-0.6, 0.3), rightDoorPivot = mk(0.6, -0.3);
    const spikeGeo = new THREE.ConeGeometry(0.03, 0.25, 5); spikeGeo.rotateX(-Math.PI / 2);
    for (let y = -0.8; y <= 0.8; y += 0.4) {
      const a = new THREE.Mesh(spikeGeo, spikeSteelMat); a.position.set(0.3, y, -0.14); leftDoorPivot.add(a);
      const b = new THREE.Mesh(spikeGeo, spikeSteelMat); b.position.set(-0.3, y, -0.14); rightDoorPivot.add(b);
    }
    maiden.add(leftDoorPivot, rightDoorPivot); group.add(maiden);
    return { mesh: maiden, leftDoorPivot, rightDoorPivot, isOpen: true };
  }

  function createHangingCage(position = new THREE.Vector3(0, 5.5, -8), chainLength = 2.2) {
    const anchor = new THREE.Group(); anchor.position.copy(position);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, chainLength, 6), rustedIronMat); chain.position.y = -chainLength / 2; anchor.add(chain);
    const cage = new THREE.Group(); cage.position.y = -chainLength - 0.8;
    [-0.55, 0, 0.55].forEach((ry, i) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(i === 1 ? 0.65 : 0.48, 0.035, 6, 16), rustedIronMat);
      hoop.rotation.x = Math.PI / 2; hoop.position.y = ry; cage.add(hoop);
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), rustedIronMat);
      rib.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); cage.add(rib);
    }
    anchor.add(cage); group.add(anchor);
    return { anchor, phase: Math.random() * Math.PI * 2 };
  }

  function createPillory(position = new THREE.Vector3(-3.5, 0, 2)) {
    const p = new THREE.Group(); p.position.copy(position);
    [-0.75, 0.75].forEach((px) => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.85, 0.18), darkWoodMat); post.position.set(px, 0.925, 0); p.add(post); });
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.48, 0.12), darkWoodMat); plank.position.set(0, 1.45, 0); p.add(plank);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.16), rustedIronMat); clasp.position.set(0.68, 1.45, 0); p.add(clasp);
    group.add(p);
    return { mesh: p };
  }

  const racks = [createRack(new THREE.Vector3(-4.5, 0, -4))];
  const maidens = [createIronMaiden(new THREE.Vector3(4.5, 0, -5))];
  const cages = [createHangingCage(new THREE.Vector3(-2, 5.5, -9), 2.0), createHangingCage(new THREE.Vector3(2.5, 5.5, -2), 1.8)];
  const pillories = [createPillory(new THREE.Vector3(-4.2, 0, 2.5))];
  scene.add(group);

  let elapsed = 0;
  function update(dt) {
    elapsed += dt;
    racks.forEach((r) => r.rollers.forEach((ro, i) => { ro.rotation.x = Math.sin(elapsed * 1.2 + i) * 0.35; }));
    maidens.forEach((m) => {
      const t = m.isOpen ? 1.15 : 0.05, k = Math.min(1, 4 * dt);
      m.leftDoorPivot.rotation.y = THREE.MathUtils.lerp(m.leftDoorPivot.rotation.y, -t, k);
      m.rightDoorPivot.rotation.y = THREE.MathUtils.lerp(m.rightDoorPivot.rotation.y, t, k);
    });
    cages.forEach((c) => { c.anchor.rotation.z = Math.sin(elapsed * 1.4 + c.phase) * 0.08; c.anchor.rotation.x = Math.cos(elapsed * 1.1 + c.phase) * 0.06; });
  }
  return { group, createRack, createIronMaiden, createHangingCage, createPillory, racks, maidens, cages, pillories, update };
}
