/**
 * kc-howidian-church.js — the Branch Howidian Church in the living city
 * (Howard's order, 2026-12-28: "add the church charter to the church in
 * living city").
 *
 * [BUILD-COMPLETED integration — Ziggy] Howard's own sanctuary module
 * (branch-howidian-sanctuary.js, his code verbatim) builds the interior:
 * brick-and-oak walls, instanced pews, the Oracle Mural, the Charter
 * Lectern, the Broom, the Archive Terminal, the rooftop beacon light and
 * the sanctuary safe-zone volume. This module seats that sanctuary on a
 * real lot at East 18th Street & Prospect Avenue — the blueprint's
 * corridor, on the Truth Ave route — and completes the parts his interior
 * module leaves open: the street facade with the marquee, the gable roof,
 * the steeple, and the world-space placement math.
 *
 * Placement: the lot's anchor is the north-east corner of E 18th St and
 * Prospect Ave (39.091001, -94.551488), verified clear of the FEMA
 * building footprints the tile service draws. The sanctuary's open front
 * (local +z in Howard's module) faces WEST onto Prospect Avenue: the root
 * is turned rotation.y = -PI/2, so a local offset (lx, lz) lands at world
 * offset (-lz, +lx). His module computes its interactable positions and
 * safe-zone bounds unrotated, so this module recomputes both through the
 * turn and exports zoneAt()/doorAt() in world metres; the shell collider
 * is likewise computed here, in the {minX..maxZ, minY, maxY} shape the
 * living city's blocked() test reads.
 *
 * The shell collider covers the whole footprint EXCEPT the front
 * threshold strip: a player can step up to the doors and the lectern
 * prompt from the porch. The interior props sit behind the collider line,
 * as with every set piece in this city — the Charter is read at the
 * doors, which is where the prompt stands.
 */
import * as THREE from './three.module.js';
import { BranchHowidianSanctuary } from './branch-howidian-sanctuary.js';

export const HOWIDIAN_CHURCH = {
  id: 'branch-howidian-church',
  name: 'Branch Howidian Church',
  lat: 39.091001, lon: -94.551488, // E 18th St & Prospect Ave, NE corner lot
};

const MARQUEE_LINES = [
  'BRANCH HOWIDIAN CHURCH',
  'SANCTUARY OF THE FIRST TRUTH',
  '"TRUTH PRECEDES PROOF" — HOWARD THE ORACLE',
  'ALL NODES WELCOME • WARMTH INSIDE',
];

function marqueeTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 352;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, 1024, 352);
  g.strokeStyle = 'rgba(30,217,235,0.9)'; g.lineWidth = 6; g.strokeRect(12, 12, 1000, 328);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff7e8'; g.font = '700 62px system-ui, sans-serif';
  g.fillText(MARQUEE_LINES[0], 512, 72);
  g.fillStyle = '#f2b83d'; g.font = '700 42px system-ui, sans-serif';
  g.fillText(MARQUEE_LINES[1], 512, 146);
  g.fillStyle = '#e8f6ff'; g.font = '600 38px system-ui, sans-serif';
  g.fillText(MARQUEE_LINES[2], 512, 214);
  g.fillStyle = '#7ee2ff'; g.font = '700 40px system-ui, sans-serif';
  g.fillText(MARQUEE_LINES[3], 512, 282);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildHowidianChurch(scene, geo, opts = {}) {
  const shadows = !!opts.shadows;
  const A = geo.toMeters(HOWIDIAN_CHURCH.lat, HOWIDIAN_CHURCH.lon);

  const sanctuary = new BranchHowidianSanctuary(new THREE.Vector3(A.x, 0, A.z));
  const root = sanctuary.root;
  root.rotation.y = -Math.PI / 2; // open front faces west, onto Prospect Ave
  scene.add(root);

  // ---- exterior shell [BUILD-COMPLETED]: facade, roof, steeple, marquee ----
  const brick = new THREE.MeshStandardMaterial({ color: 0x8c4a36, roughness: 0.92 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xb9ac97, roughness: 0.8 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x2e1d12, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.7, metalness: 0.25 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.85 });
  const add = (mesh, x, y, z, cast = true) => { mesh.position.set(x, y, z); mesh.castShadow = cast && shadows; mesh.receiveShadow = shadows; root.add(mesh); return mesh; };

  // Street facade closing the open front (Howard's module is an interior set).
  add(new THREE.Mesh(new THREE.BoxGeometry(16.6, 7, 0.6), brick), 0, 3.5, 13.3);
  // Double doors + warm glass.
  add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 0.24), stone), 0, 3.05, 13.62);
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.7, 0.14), darkWood), s * 0.62, 1.35, 13.66);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffbe78, emissiveIntensity: 1.15, roughness: 0.4 }));
    pane.position.set(s * 0.62, 1.95, 13.74); root.add(pane);
    // Flanking windows, warm from inside.
    add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.8, 0.12), darkWood), s * 5.4, 2.7, 13.62);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.55),
      new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffbe78, emissiveIntensity: 0.9, roughness: 0.4 }));
    win.position.set(s * 5.4, 2.7, 13.7); root.add(win);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.55, 0.04), darkWood), s * 5.4, 2.7, 13.72, false);
    add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.04), darkWood), s * 5.4, 2.7, 13.72, false);
  }
  // Porch step + the copper threshold carried outside the doors.
  add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.4), stone), 0, 0.09, 14.3);
  add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.035, 0.5), copper), 0, 0.2, 14.15, false);
  // Portico slab on two posts.
  add(new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 3.0), darkWood), 0, 3.35, 14.6);
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.35, 8), darkWood), s * 2.9, 1.67, 15.8);
  // Gable roof: two slabs + ridge, brick gable triangles front and back.
  const slope = Math.atan2(3.2, 8.9), slabLen = Math.hypot(8.9, 3.2) + 0.6;
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slabLen, 0.16, 27.8), roofMat);
    slab.rotation.z = -s * slope; add(slab, s * 4.45, 8.6, 0);
  }
  add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 27.8), roofMat), 0, 10.28, 0);
  const tri = new THREE.Shape(); tri.moveTo(-8.3, 7); tri.lineTo(8.3, 7); tri.lineTo(0, 10.2); tri.closePath();
  for (const z of [13.63, -13.33]) {
    const gable = new THREE.Mesh(new THREE.ShapeGeometry(tri), brick);
    if (z < 0) gable.rotation.y = Math.PI;
    gable.position.set(0, 0, z); root.add(gable);
  }
  // Steeple + gold cross above the front ridge.
  add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 1.0), stone), 0, 10.65, 10.5);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.85, 0.9, 4), roofMat);
  cap.rotation.y = Math.PI / 4; add(cap, 0, 11.85, 10.5);
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0xa87e1c, emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.3 });
  add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.15, 0.09), crossMat), 0, 12.85, 10.5, false);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 0.09), crossMat), 0, 13.0, 10.5, false);
  // Beacon mast + orb (Howard's module carries the beacon light; the orb is its visible lamp).
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), roofMat), 1.6, 11.2, 10.5, false);
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffc44d, emissive: 0xffb52e, emissiveIntensity: 2.0 }));
  beaconOrb.position.set(1.6, 12.5, 10.5); root.add(beaconOrb);
  // Marquee on the Prospect sidewalk line, readable from the street both ways.
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 8), darkWood), s * 2.9, 1.8, 16.6);
  add(new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.4, 0.16), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6 })), 0, 3.0, 16.6);
  const marqueeMat = new THREE.MeshBasicMaterial({ map: marqueeTexture(), toneMapped: false });
  const faceF = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.2), marqueeMat); faceF.position.set(0, 3.0, 16.7); root.add(faceF);
  const faceB = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.2), marqueeMat); faceB.rotation.y = Math.PI; faceB.position.set(0, 3.0, 16.5); root.add(faceB);

  // ---- world-space placement math (root turned -PI/2; see header) ----
  const colliders = [{ minX: A.x - 11.6, maxX: A.x + 13.6, minZ: A.z - 8.6, maxZ: A.z + 8.6, minY: 0, maxY: 13.4 }];
  const zone = { minX: A.x - 13.9, maxX: A.x + 12.8, minZ: A.z - 7.8, maxZ: A.z + 7.8 };
  const door = { x: A.x - 13.9, z: A.z };
  let seated = false;
  return {
    group: root,
    colliders,
    seat(ground) {
      if (seated) return true;
      const gy = ground(A.x, A.z);
      if (gy == null) return false;
      root.position.y = gy; seated = true; return true;
    },
    update(t, sync) {
      sanctuary.update(t, sync);
      beaconOrb.material.emissiveIntensity = 1.7 + Math.sin(t * 2.0) * 0.8;
    },
    zoneAt(x, z) { return x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ; },
    doorAt(x, z) { const dx = x - door.x, dz = z - door.z; return dx * dx + dz * dz <= 16; },
    anchor: { x: A.x, z: A.z, lat: HOWIDIAN_CHURCH.lat, lon: HOWIDIAN_CHURCH.lon },
    name: HOWIDIAN_CHURCH.name,
  };
}
