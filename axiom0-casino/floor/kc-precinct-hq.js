/**
 * kc-precinct-hq.js — KCPD Headquarters in the living city
 * (Howard's approved rollout step 2, 2026-12-28: one precinct HQ in each
 * major city, calls leave from the HQ, Howard is Chief of Police in all
 * jurisdictions and all calls, complaints and reviews route to him).
 *
 * [BUILD-COMPLETED integration — Ziggy] The building is assembled from
 * Howard's own kits, the same way the Branch Howidian Church seats his
 * sanctuary module: the PBR developer kit's five facade GLBs (curtain,
 * stone, entrance, rainscreen, louver — 4 m bays, 3.4 m floors, +Z
 * outward) compose a 40 x 20 m, 3-floor headquarters following the SDK
 * campus builder's bay rules; the audited optimized precinct kit
 * supplies the ground props (helipad, bollards, parking stalls, patrol
 * cruisers, the precinct sign) through the floor's own GLB loader
 * pattern (kc-kit.js landmark(): dynamic import of ./gltf.js, assets
 * under kc3d/); and the sign + blue light-strip language is Howard's
 * procedural ModernPoliceHQBuilder's — his emissive blue strip, his
 * steel bay doors, his bollard rhythm — carried into this composition.
 *
 * Placement: the lot's anchor (39.099418, -94.577068) is the open parcel
 * on the south-east corner of Locust St & E 12th St, tile 41/69 —
 * across Locust from City Hall (39.099814, -94.578317), on the block
 * where the real KCPD headquarters stands. Verified against the game's
 * own tile data (live /api/kc/tile for tiles 40-42 x 68-70, decoded
 * with kc-grid.js decodeTile + fillAddresses, i.e. FEMA footprints AND
 * the made houses the live city adds): the whole composition —
 * building, front apron, sally drive — takes ZERO footprint hits and
 * ZERO street-margin hits; the nearest FEMA footprint edge stands
 * 23.1 m clear of the lot (the church's lot was 17.5 m). Locust St
 * bounds the lot ~5 m west of its west edge, E 12th St ~5 m north.
 *
 * The front faces WEST onto Locust Street: the root is turned
 * rotation.y = -PI/2, so a local offset (lx, lz) lands at world offset
 * (-lz, +lx) — the same turn the church uses onto Prospect. Local
 * frame: building x -20..20 (its long axis, running north-south in the
 * world), front face z = +6, back z = -14, the sally-port end wall at
 * x = +20 (facing world south, drive apron beyond it).
 *
 * ON THE BEAT hook: DISPATCH_ORIGIN sits on the sally-port apron —
 * patrol calls leave from there. CHIEF_OFFICE marks the top-floor,
 * front, above-the-entrance office: the Chief's window, lit warm. The
 * layout notes live in the integration package (INTEGRATION-NOTES.md).
 *
 * Loading contract (mirrors buildHowidianChurch): the call is
 * synchronous and the colliders are valid immediately — the procedural
 * skeleton (slabs, roof, sally face, sign, strips, ground) and a
 * placeholder bay per facade slot stand from the first frame; the GLB
 * prototypes stream in behind them and swap into their slots as they
 * arrive, and a bay whose GLB never arrives keeps its placeholder. The
 * building can never have a hole in it.
 */
import * as THREE from './three.module.js';

export const PRECINCT_HQ = {
  id: 'kcpd-headquarters',
  name: 'KCPD Headquarters',
  lat: 39.099418, lon: -94.577068, // Locust St & E 12th St, SE corner lot — across Locust from City Hall
};

const ASSET_BASE = 'kc3d/precinct/';
const FLOORS = 3, FLOOR_H = 3.4, BAYS = 10, DEPTH_BAYS = 5, ENTRY_BAY = 4;
const FRONT_Z = 6, BACK_Z = -14, MID_Z = -4; // building z span in the local frame
const FACADE_Y0 = 0; // bay prototype base offset; the SDK campus builder seats bays at f*3.4 with base 0 — see integration notes, visual check #1

/* ---------------- async kit loading (floor pattern: kc-kit.js) ---------------- */
let gltfLoaderP = null;
function gltfLoader() {
  gltfLoaderP = gltfLoaderP || import('./gltf.js').then((m) => new m.GLTFLoader()).catch(() => null);
  return gltfLoaderP;
}
async function loadScene(path) {
  const L = await gltfLoader(); if (!L) return null;
  try { const g = await L.loadAsync(path); return g.scene; } catch { return null; }
}
const protoCache = new Map();
function prototype(path) {
  if (!protoCache.has(path)) protoCache.set(path, loadScene(path));
  return protoCache.get(path);
}
async function loadLOD(basePath, farPath, distance = 30) {
  const base = await loadScene(basePath); if (!base) return null;
  const far = await loadScene(farPath); if (!far) return base;
  const lod = new THREE.LOD(); lod.addLevel(base, 0); lod.addLevel(far, distance, 0.1); return lod;
}
/** SDK PBR family (basecolor sRGB; normal + ORM data) onto a material that
 *  already renders with factor colours — textures refine it when they land. */
function applyPBR(mat, family, repeat) {
  const tl = new THREE.TextureLoader();
  const load = (kind, srgb) => new Promise((res) => tl.load(ASSET_BASE + 'textures/' + family + '-' + kind + '.png',
    (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 4; res(t); },
    undefined, () => res(null)));
  Promise.all([load('basecolor', true), load('normal', false), load('orm', false)]).then(([map, normalMap, orm]) => {
    if (map) { mat.map = map; mat.color.set(0xffffff); }
    if (normalMap) { mat.normalMap = normalMap; mat.normalScale = new THREE.Vector2(0.2, 0.2); }
    if (orm) { mat.roughnessMap = orm; mat.metalnessMap = orm; mat.roughness = 1; mat.metalness = 1; }
    if (map || normalMap || orm) mat.needsUpdate = true;
  }).catch(() => {});
}

function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1520'; g.fillRect(0, 0, 1024, 128);
  g.strokeStyle = 'rgba(64,140,255,0.95)'; g.lineWidth = 5; g.strokeRect(8, 8, 1008, 112);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#eef4ff'; g.font = '700 56px system-ui, sans-serif';
  g.fillText('KCPD HEADQUARTERS', 512, 46);
  g.fillStyle = '#7db4ff'; g.font = '600 30px system-ui, sans-serif';
  g.fillText('KANSAS CITY POLICE DEPARTMENT', 512, 94);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function sallyTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#14181d'; g.fillRect(0, 0, 512, 96);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#dfe7ef'; g.font = '700 52px system-ui, sans-serif';
  g.fillText('SALLY PORT', 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildPrecinctHQ(scene, geo, opts = {}) {
  const shadows = !!opts.shadows;
  const A = geo.toMeters(PRECINCT_HQ.lat, PRECINCT_HQ.lon);
  const root = new THREE.Group();
  root.name = 'KCPDHeadquarters';
  root.rotation.y = -Math.PI / 2; // front faces west, onto Locust St
  root.position.set(A.x, 0, A.z);
  scene.add(root);

  // ---- materials (Howard's builder palette; PBR families refine the ground) ----
  const concrete = new THREE.MeshStandardMaterial({ color: 0x5a6068, roughness: 0.85, metalness: 0.1 });
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.35, metalness: 0.85 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xb9ac97, roughness: 0.8 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.85 });
  const glassProxy = new THREE.MeshPhysicalMaterial({ color: 0x1a3b5c, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.92, reflectivity: 0.9 });
  const beaconBlue = new THREE.MeshStandardMaterial({ color: 0x0066ff, emissive: 0x0055ff, emissiveIntensity: 2.5 });
  const warmPane = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffbe78, emissiveIntensity: 1.1, roughness: 0.4 });
  applyPBR(concrete, 'concrete', [12, 12]);
  applyPBR(asphalt, 'asphalt', [10, 10]);

  const add = (mesh, x, y, z, cast = true) => { mesh.position.set(x, y, z); mesh.castShadow = cast && shadows; mesh.receiveShadow = shadows; root.add(mesh); return mesh; };
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

  // ---- ground: concrete plaza under the building + front, asphalt where wheels run ----
  add(box(46, 0.12, 32, concrete), 0, 0.01, -1, false);            // plaza: x -23..23, z -17..15
  add(box(46, 0.1, 11, asphalt), 0, 0.005, 18.5, false);           // front parking apron: z 13..24
  add(box(17, 0.1, 18, asphalt), 27.5, 0.005, -4, false);          // sally drive: x 19..36, z -13..5

  // ---- floor slabs + roof (SDK campus pattern) ----
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xaeb8be, roughness: 0.6 });
  for (let f = 0; f < FLOORS; f++) add(box(39.9, 0.18, 19.9, slabMat), 0, f * FLOOR_H - 0.09, MID_Z, false);
  add(box(40.4, 0.2, 20.4, concrete), 0, 10.3, MID_Z);             // roof deck
  for (const s of [-1, 1]) {
    add(box(40.4, 0.55, 0.18, concrete), 0, 10.65, MID_Z + s * 10.1);
    add(box(0.18, 0.55, 20.4, concrete), s * 20.1, 10.65, MID_Z);
  }

  // ---- facade bays: SDK campus composition, placeholder first, GLB swap on arrival ----
  const baySlots = [];
  function bay(type, x, y, z, rotY) {
    const slot = new THREE.Group(); slot.position.set(x, y, z); slot.rotation.y = rotY; root.add(slot);
    // Placeholder bay in Howard's builder language: curtain glass or stone
    // panel with steel mullions — replaced whole when the prototype lands.
    const ph = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.9, 3.3, 0.25), type === 'stone' || type === 'rainscreen' ? stone : glassProxy);
    panel.position.set(0, 1.65, 0); panel.castShadow = shadows; ph.add(panel);
    if (type === 'curtain' || type === 'entrance') for (const mx of [-1.3, 0, 1.3]) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.3, 0.3), steel); mull.position.set(mx, 1.65, 0); ph.add(mull);
    }
    if (type === 'louver') for (let i = 0; i < 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.16, 0.3), steel); slat.position.set(0, 0.5 + i * 0.6, 0); ph.add(slat);
    }
    slot.add(ph);
    baySlots.push({ slot, type });
  }
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FLOOR_H + FACADE_Y0;
    for (let i = 0; i < BAYS; i++) {
      const x = -20 + 2 + i * 4;
      bay(f === 0 && i === ENTRY_BAY ? 'entrance' : i === 0 || i === BAYS - 1 ? 'stone' : 'curtain', x, y, FRONT_Z, 0);
      bay(i % 4 === 0 ? 'louver' : 'curtain', x, y, BACK_Z, Math.PI);
    }
    for (let i = 0; i < DEPTH_BAYS; i++) {
      const z = -12 + i * 4;
      bay(i % 2 ? 'curtain' : 'rainscreen', -20, y, z, -Math.PI / 2);
      if (f > 0) bay(i % 2 ? 'curtain' : 'stone', 20, y, z, Math.PI / 2); // ground-floor east end is the sally-port face
    }
  }
  const protoByType = {};
  for (const type of ['curtain', 'stone', 'entrance', 'rainscreen', 'louver']) {
    prototype(ASSET_BASE + 'facades/' + type + '.glb').then((p) => { if (p) protoByType[type] = p; });
  }
  // Swap placeholders for prototypes once every requested prototype has
  // either landed or failed — failed ones keep their placeholder.
  Promise.allSettled(['curtain', 'stone', 'entrance', 'rainscreen', 'louver'].map((t) => prototype(ASSET_BASE + 'facades/' + t + '.glb'))).then(() => {
    for (const { slot, type } of baySlots) {
      const p = protoByType[type]; if (!p) continue;
      slot.clear(); const m = p.clone(true);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = shadows; o.receiveShadow = shadows; } });
      slot.add(m);
    }
  }).catch(() => {});

  // ---- sally-port face: ground floor, local +x end wall (faces world south) ----
  add(box(0.5, FLOOR_H, 20, concrete), 20.1, FLOOR_H / 2, MID_Z);
  const sallyBeacons = [];
  for (const dz of [-10.5, -4, 2.5]) {
    add(box(0.18, 2.9, 3.2, steel), 20.42, 1.45, dz);
    for (let s = 0; s < 4; s++) add(box(0.05, 0.07, 3.0, concrete), 20.53, 0.55 + s * 0.72, dz, false);
    const bc = add(box(0.14, 0.14, 0.5, beaconBlue.clone()), 20.45, 3.12, dz, false);
    sallyBeacons.push(bc);
  }
  const sallySign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.64), new THREE.MeshBasicMaterial({ map: sallyTexture(), toneMapped: false }));
  sallySign.rotation.y = Math.PI / 2; sallySign.position.set(20.38, 3.05, -4); root.add(sallySign);

  // ---- entrance dressing: porch step, copper threshold, sign, blue strips ----
  add(box(6, 0.18, 1.6, stone), -2, 0.09, 7.2);
  add(box(3.2, 0.035, 0.5, copper), -2, 0.2, 6.9, false);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.45), new THREE.MeshBasicMaterial({ map: signTexture(), toneMapped: false }));
  sign.position.set(-2, 4.35, FRONT_Z + 0.18); root.add(sign);
  const stripLow = add(box(11.6, 0.25, 0.2, beaconBlue.clone()), -2, 3.62, FRONT_Z + 0.22, false);
  const stripHigh = add(box(39.6, 0.25, 0.2, beaconBlue.clone()), 0, 9.98, FRONT_Z + 0.22, false);

  // ---- the Chief's office: top floor, front, above the entrance — lit warm ----
  add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9), warmPane), -2, 2 * FLOOR_H + 1.75, FRONT_Z - 0.08, false);

  // ---- rooftop helipad: kit prop over Howard's steel pad base ----
  add(new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.4, 32), steel), 9, 10.55, -6);
  const helipadSlot = new THREE.Group(); helipadSlot.position.set(9, 10.78, -6); root.add(helipadSlot);
  loadLOD(ASSET_BASE + 'models/helipad-8m.glb', ASSET_BASE + 'lod/helipad-8m-lod1.glb').then((p) => { if (p) { p.traverse((o) => { if (o.isMesh) o.receiveShadow = shadows; }); helipadSlot.add(p); } }).catch(() => {});

  // ---- freestanding precinct sign on the Locust sidewalk line ----
  const signSlot = new THREE.Group(); signSlot.position.set(-12, 0, 11); signSlot.rotation.y = Math.PI / 2; root.add(signSlot);
  {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), steel); post.position.y = 1.2; signSlot.add(post);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshBasicMaterial({ map: signTexture(), toneMapped: false }));
    face.position.set(0, 2.2, 0.1); signSlot.add(face);
    const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.1; signSlot.add(back);
  }
  loadScene(ASSET_BASE + 'models/precinct-sign.glb').then((p) => { if (p) { signSlot.clear(); signSlot.add(p); } }).catch(() => {});

  // ---- bollard row along the front (Howard's rhythm; kit props with LOD) ----
  const bollardFallback = [];
  for (let x = -17; x <= 17.01; x += 3.4) {
    if (x > -4.6 && x < 0.6) continue; // the entrance walk stays open
    const b = add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.1, 12), steel), x, 0.55, 8.6);
    bollardFallback.push(b);
    loadLOD(ASSET_BASE + 'models/security-bollard.glb', ASSET_BASE + 'lod/security-bollard-lod1.glb').then((lod) => {
      if (!lod) return;
      lod.position.copy(b.position); root.add(lod); root.remove(b);
    }).catch(() => {});
  }

  // ---- parking stalls + parked patrol cruisers on the front apron ----
  for (let i = 0; i < 6; i++) {
    const x = -16 + i * 6;
    const stallSlot = new THREE.Group(); stallSlot.position.set(x, 0.06, 19.5); root.add(stallSlot);
    for (const s of [-1, 1]) add(box(0.12, 0.02, 5.4, stone), x + s * 1.5, 0.06, 19.5, false);
    loadScene(ASSET_BASE + 'models/parking-stall.glb').then((p) => { if (p) { stallSlot.clear(); stallSlot.add(p); } }).catch(() => {});
    if (i % 2 === 0) {
      const carSlot = new THREE.Group(); carSlot.position.set(x, 0.05, 19.5); carSlot.rotation.y = Math.PI; root.add(carSlot);
      // Procedural cruiser in Howard's builder dimensions until the kit unit lands.
      const car = new THREE.Group();
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 4.6), steel); chassis.position.y = 0.65; chassis.castShadow = shadows; car.add(chassis);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 2.2), glassProxy); cabin.position.set(0, 1.3, -0.2); car.add(cabin);
      const barL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.25), new THREE.MeshStandardMaterial({ color: 0xff1111, emissive: 0xff0000, emissiveIntensity: 1.6 })); barL.position.set(-0.35, 1.68, -0.2); car.add(barL);
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.25), beaconBlue.clone()); barR.position.set(0.35, 1.68, -0.2); car.add(barR);
      carSlot.add(car);
      loadLOD(ASSET_BASE + 'models/patrol-cruiser.glb', ASSET_BASE + 'lod/patrol-cruiser-lod1.glb').then((lod) => {
        if (!lod) return;
        lod.traverse((o) => { if (o.isMesh) { o.castShadow = shadows; o.receiveShadow = shadows; } });
        carSlot.clear(); carSlot.add(lod);
      }).catch(() => {});
    }
  }

  // ---- world-space placement math (root turned -PI/2; see header) ----
  const toWorld = (lx, lz) => ({ x: A.x - lz, z: A.z + lx });
  const colliders = [
    // the building shell; the 2 m threshold strip in front of the doors
    // (world x A.x-8 .. A.x-6) stays outside it, so a player can step up
    // to the entrance and the dispatch desk prompt, as at the church doors
    { minX: A.x - FRONT_Z, maxX: A.x - BACK_Z, minZ: A.z - 20, maxZ: A.z + 20, minY: 0, maxY: 10.9 },
    // the parked cruiser row on the front apron
    { minX: A.x - 22.2, maxX: A.x - 16.8, minZ: A.z - 19, maxZ: A.z + 17, minY: 0, maxY: 1.8 },
    // the freestanding precinct sign
    { minX: A.x - 11.8, maxX: A.x - 10.2, minZ: A.z - 12.8, maxZ: A.z - 11.2, minY: 0, maxY: 2.8 },
  ];
  const zone = { minX: A.x - 24, maxX: A.x + 24, minZ: A.z - 23, maxZ: A.z + 38 }; // the whole composition, apron to sally drive
  const door = toWorld(-2, 8);          // the entrance threshold, on the porch
  const dispatch = toWorld(28, -4);     // ON THE BEAT: calls leave from the sally-port apron
  const chief = toWorld(-2, FRONT_Z - 0.1); // the Chief's office window, top floor front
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
    update(t) {
      const pulse = 2.2 + Math.sin(t * 2.4) * 0.5;
      stripLow.material.emissiveIntensity = pulse;
      stripHigh.material.emissiveIntensity = pulse;
      sallyBeacons.forEach((b, i) => { b.material.emissiveIntensity = 1.7 + Math.sin(t * 3 + i * 2.1) * 0.9; });
    },
    zoneAt(x, z) { return x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ; },
    doorAt(x, z) { const dx = x - door.x, dz = z - door.z; return dx * dx + dz * dz <= 16; },
    dispatchAt(x, z) { const dx = x - dispatch.x, dz = z - dispatch.z; return dx * dx + dz * dz <= 36; },
    anchor: { x: A.x, z: A.z, lat: PRECINCT_HQ.lat, lon: PRECINCT_HQ.lon },
    name: PRECINCT_HQ.name,
    frontDoor: { ...door, ...geo.toLatLon(door.x, door.z) },
    dispatchOrigin: { ...dispatch, ...geo.toLatLon(dispatch.x, dispatch.z) },
    chiefOffice: { x: chief.x, y: 2 * FLOOR_H + 1.75, z: chief.z, ...geo.toLatLon(chief.x, chief.z) },
  };
}
