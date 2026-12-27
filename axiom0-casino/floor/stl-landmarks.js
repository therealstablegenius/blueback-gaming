/**
 * The River Ledger (St. Louis) — set pieces. Built before the city streams in, so OpenStreetMap buildings and the
 * offline block grid leave their ground clear (atlas._box registers colliders + keep-clear rects).
 *  - Gateway Arch: the real weighted-catenary centroid curve (NPS: y = 693.8597 − 68.7672·cosh(0.0100333·x) ft),
 *    equilateral-triangle section tapering 16.5 m → 5.2 m, stainless steel, legs solid. It ignores scene fog and
 *    fades by distance instead, and stays on the horizon from anywhere on the map. Floodlit at night.
 *  - Old Courthouse, Busch Stadium bowl, City Hall, Union Station (headhouse + clock tower + train shed).
 *  - Food spots with parody names (Black Castle sliders, Golden Wok St. Paul sandwich, Provel Pie Co., …):
 *    St. Louis flavour without copying anyone's brand.
 */
import * as THREE from './three.module.js';
import { labelSprite } from './truth-ave-atlas.js';
import { worldPBR, landmark, kitOn } from './kc-kit.js';
import { buildLondon } from './london-landmarks.js';

const FT = 0.3048, XMAX_FT = 299.2239;
const archY = (xFt) => (693.8597 - 68.7672 * Math.cosh(0.0100333 * xFt)) * FT;

/** Arch geometry in its own plane: local x along the span (metres), y up, z through the section. */
export function archGeometry(segments = 180) {
  // dense polyline, then resample by arc length so the steep legs get as many rings as the crown
  const dense = [];
  for (let i = 0; i <= 3000; i++) { const xf = -XMAX_FT + (2 * XMAX_FT * i) / 3000; dense.push(new THREE.Vector3(xf * FT, archY(xf), 0)); }
  const curve = new THREE.CatmullRomCurve3(dense, false, 'centripetal');
  const pts = curve.getSpacedPoints(segments), top = archY(0);
  const pos = [], idx = [];
  for (let i = 0; i <= segments; i++) {
    const c = pts[i], t = curve.getTangentAt(i / segments).normalize();
    let n = new THREE.Vector3(-t.y, t.x, 0); // in-plane normal
    if (n.y > 0 || (Math.abs(n.y) < 1e-3 && n.x * c.x > 0)) n.negate(); // point toward the inside of the arch
    const side = THREE.MathUtils.lerp(16.46, 5.18, THREE.MathUtils.clamp(c.y / top, 0, 1)), R = side / Math.sqrt(3);
    const b = new THREE.Vector3(0, 0, 1);
    pos.push(...c.clone().addScaledVector(n, R).toArray());
    pos.push(...c.clone().addScaledVector(n, -R / 2).addScaledVector(b, side / 2).toArray());
    pos.push(...c.clone().addScaledVector(n, -R / 2).addScaledVector(b, -side / 2).toArray());
  }
  for (let i = 0; i < segments; i++) for (let k = 0; k < 3; k++) {
    const a = i * 3 + k, b2 = i * 3 + ((k + 1) % 3), c2 = a + 3, d = b2 + 3;
    idx.push(a, c2, b2, b2, c2, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const flat = geo.toNonIndexed(); flat.computeVertexNormals(); // crisp faceted steel faces
  return { geometry: flat, span: XMAX_FT * FT * 2, height: top + 16.46 / Math.sqrt(3) };
}

export function shop(atlas, p, f) {
  const STYLE = {
    castle: { body: 0x16161a, trim: 0xf4f4f0, sign: '#f4f4f0', w: 13, h: 5.2, d: 11 },
    wok: { body: 0x8b1a1a, trim: 0xf5b942, sign: '#f5b942', w: 12, h: 5, d: 12 },
    pizza: { body: 0x7a3b28, trim: 0xd9483b, sign: '#ffd27a', w: 12, h: 5.5, d: 14 },
    custard: { body: 0xeeeae2, trim: 0xd62e2e, sign: '#ff3b3b', w: 10, h: 4.6, d: 9 },
    bbq: { body: 0x3b2418, trim: 0xb8642a, sign: '#ff9a3c', w: 14, h: 5, d: 12 },
    cake: { body: 0xf2d3c4, trim: 0x8a5a44, sign: '#ffb3c7', w: 11, h: 5, d: 10 },
    gas: { body: 0xe8e4da, trim: 0x1f6f8b, sign: '#7fd6ff', w: 10, h: 4.4, d: 9 },
    corner: { body: 0x6b5a44, trim: 0x2f8a4e, sign: '#7dff9c', w: 9, h: 4.6, d: 10 },
    liquor: { body: 0x2b2440, trim: 0xb33a6a, sign: '#ff6fb0', w: 10, h: 4.8, d: 10 },
    liquorlaw: { body: 0x5a3a2a, trim: 0xb33a6a, sign: '#ff6fb0', w: 11, h: 8.6, d: 11 },
    clinic: { body: 0xeef4f4, trim: 0x2a9d8f, sign: '#5ef2d6', w: 12, h: 4.8, d: 11 },
    donut: { body: 0xf6c6d8, trim: 0x8a4b2d, sign: '#ff9ac2', w: 10, h: 4.6, d: 10 },
  }[f.kind] || { body: 0x555555, trim: 0xffffff, sign: '#ffffff', w: 12, h: 5, d: 12 };
  const body = new THREE.MeshStandardMaterial({ color: STYLE.body, roughness: 0.75 });
  const trim = new THREE.MeshStandardMaterial({ color: STYLE.trim, roughness: 0.5, emissive: STYLE.trim, emissiveIntensity: 0.08 });
  atlas._box(p.x, 0, p.z, STYLE.w, STYLE.h, STYLE.d, body, true, 'STL_FOOD:' + f.name);
  const W = atlas.worldGroup, add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(p.x + x, y, p.z + z); W.add(m); return m; };
  add(new THREE.BoxGeometry(STYLE.w + 0.4, 0.5, STYLE.d + 0.4), trim, 0, STYLE.h + 0.25, 0); // parapet cap
  if (f.kind === 'castle') { // crenellations + corner turrets
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.2, 1.2, 0.6), trim, i * 2.6, STYLE.h + 1.1, s * STYLE.d / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(1, 1, STYLE.h + 2.4, 10), body, sx * STYLE.w / 2, (STYLE.h + 2.4) / 2, sz * STYLE.d / 2);
  } else if (f.kind === 'gas') { // canopy over the pumps out front
    add(new THREE.BoxGeometry(STYLE.w + 4, 0.6, 7), new THREE.MeshStandardMaterial({ color: STYLE.trim, emissive: 0xffffff, emissiveIntensity: 0.12 }), 0, 5.4, STYLE.d / 2 + 5);
    // Original fictional Howard's Gas & Go: two seated islands and readable two-sided
    // dispenser cabinets. Keep the authored canopy, coordinates and decorative collision policy.
    const z = STYLE.d / 2 + 5, unit = new THREE.BoxGeometry(1, 1, 1), node = new THREE.Object3D();
    const concrete = new THREE.MeshStandardMaterial({ color: 0x96918a, roughness: 0.94, metalness: 0 });
    const enamel = new THREE.MeshStandardMaterial({ color: 0xd62e2e, roughness: 0.38, metalness: 0.12 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x43494b, roughness: 0.48, metalness: 0.65 });
    const panel = new THREE.MeshStandardMaterial({ color: 0x17252c, roughness: 0.32, metalness: 0.1 });
    const display = new THREE.MeshStandardMaterial({ color: 0x94c2c0, emissive: 0x335c59, emissiveIntensity: 0.18, roughness: 0.24 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.84, metalness: 0 });
    const parts = { island: [], cabinet: [], steel: [], panel: [], display: [] };
    for (const sx of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.22, 0.22, 5.2, 8), body, sx * (STYLE.w / 2), 2.6, z);
      const x = sx * 2.6;
      parts.island.push([x, 0.06, z, 1.8, 0.16, 1.45]); // 20 mm grade embed; top at 0.14 m
      parts.cabinet.push([x, 0.94, z, 0.8, 1.6, 0.6]); // original cabinet dimensions; bottom seated at 0.14 m
      parts.steel.push([x, 0.19, z, 0.86, 0.14, 0.66]); // skirt overlaps island and cabinet
      for (const side of [-1, 1]) {
        parts.panel.push([x, 1.40, z + side * 0.303, 0.68, 0.52, 0.046]); // panel embeds 20 mm into enamel
        parts.display.push([x, 1.50, z + side * 0.329, 0.44, 0.22, 0.022]); // 8 mm overlap into panel
      }
      // A parked hose/nozzle, not an interactive fuel system. Both tube ends enter solid housings.
      const side = sx, gripX = x + side * 0.44;
      parts.steel.push([gripX, 1.20, z, 0.12, 0.24, 0.14]);
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x + side * 0.35, 1.30, -0.12), new THREE.Vector3(x + side * 0.61, 1.10, -0.12),
        new THREE.Vector3(x + side * 0.69, 0.40, 0), new THREE.Vector3(x + side * 0.59, 0.43, 0.12),
        new THREE.Vector3(gripX, 1.13, 0.02),
      ]);
      const hose = add(new THREE.TubeGeometry(path, 16, 0.027, 6, false), rubber, 0, 0, z);
      hose.name = 'gas-go-hose';
    }
    for (const [name, mat] of Object.entries({ island: concrete, cabinet: enamel, steel, panel, display })) {
      const rows = parts[name], mesh = new THREE.InstancedMesh(unit, mat, rows.length);
      mesh.name = 'gas-go-' + name;
      rows.forEach(([x, y, dz, w, h, d], i) => {
        node.position.set(p.x + x, y, p.z + dz); node.scale.set(w, h, d); node.updateMatrix(); mesh.setMatrixAt(i, node.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); W.add(mesh);
    }
  } else if (f.kind === 'liquorlaw') { // second floor: the lawyer's windows over the shop
    add(new THREE.BoxGeometry(STYLE.w + 0.2, 0.3, STYLE.d + 0.2), trim, 0, 4.4, 0); add(new THREE.BoxGeometry(STYLE.w - 1, 0.4, 2), trim, 0, 3.2, STYLE.d / 2 + 1);
    for (const i of [-1, 0, 1]) add(new THREE.BoxGeometry(2, 2.2, 0.1), new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffd27a, emissiveIntensity: 0.35 }), i * 3.2, 6.4, STYLE.d / 2 + 0.06);
    const law = labelSprite(f.upstairs || 'DIVORCE LAW · 2ND FLOOR', '#e8edf5', 34, 0.85); law.position.set(p.x, 7.9, p.z + STYLE.d / 2 + 0.3); W.add(law);
  } else if (f.kind === 'donut') { add(new THREE.TorusGeometry(2.2, 0.9, 12, 24), new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.6 }), 0, STYLE.h + 2.6, 0); add(new THREE.BoxGeometry(STYLE.w - 1, 0.4, 2), trim, 0, 3.2, STYLE.d / 2 + 1); }
  else if (f.kind === 'wok') add(new THREE.ConeGeometry(STYLE.w * 0.78, 3.2, 4), trim, 0, STYLE.h + 2, 0).rotation.y = Math.PI / 4;
  else if (f.kind === 'bbq') add(new THREE.CylinderGeometry(0.6, 0.7, 6, 10), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.5 }), STYLE.w / 2 - 1.5, STYLE.h + 3, -STYLE.d / 2 + 1.5);
  else if (f.kind === 'custard') for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(STYLE.w / 5 - 0.1, 0.9, 1.6), i % 2 ? trim : body, i * STYLE.w / 5, 3.1, STYLE.d / 2 + 0.8);
  else add(new THREE.BoxGeometry(STYLE.w - 1, 0.4, 2), trim, 0, 3.2, STYLE.d / 2 + 1); // awning
  const sign = labelSprite(f.name, STYLE.sign, 64, 1.25); sign.position.set(p.x, STYLE.h + (f.kind === 'castle' ? 4.4 : 3.2), p.z); W.add(sign);
  const sub = labelSprite(f.sub, '#e8edf5', 36, 0.9); sub.position.set(p.x, STYLE.h + (f.kind === 'castle' ? 3.1 : 1.9), p.z); W.add(sub);
}

/** Builds every St. Louis set piece. Returns { arch, tick(camera, fogColor, night) }. */
export function buildStLouis(atlas, set) {
  const M = (ll) => atlas.latLonToMeters(ll.lat, ll.lon), W = atlas.worldGroup, mats = atlas.mats;
  const stone = mats.limestoneBuilding || mats.limestone, brick = mats.brickBuilding;

  // --- Gateway Arch (plane runs north–south: you see the full curve looking east from the Old Courthouse)
  const a = M(set.arch), { geometry, span } = archGeometry(LOWSEG());
  const steel = new THREE.MeshStandardMaterial({ color: 0xdfe5ec, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.25, fog: false });
  const arch = new THREE.Mesh(geometry, steel); arch.name = 'GATEWAY_ARCH'; arch.rotation.y = Math.PI / 2;
  const archGroup = new THREE.Group(); archGroup.add(arch); W.add(archGroup);
  for (const s of [-1, 1]) { // legs: solid, 16.5 m triangles at the ground
    const z = a.z + s * span / 2;
    atlas.addCollider({ minX: a.x - 9, maxX: a.x + 9, minZ: z - 9, maxZ: z + 9, maxY: 60, tag: 'GATEWAY_ARCH' });
    atlas.keepClear.push({ minX: a.x - 40, maxX: a.x + 40, minZ: z - 30, maxZ: z + 30 });
  }
  atlas.keepClear.push({ minX: a.x - 60, maxX: a.x + 60, minZ: a.z - span / 2 - 20, maxZ: a.z + span / 2 + 20 }); // the Arch grounds lawn
  const plaque = labelSprite('GATEWAY ARCH · 630 FT', '#e8edf5', 56, 1.4); plaque.position.set(a.x - 22, 4, a.z); W.add(plaque);

  // --- Old Courthouse: cruciform limestone, drum and dome
  { const c = M(set.oldCourthouse);
    atlas._box(c.x, 0, c.z, 58, 20, 26, stone, true, 'OLD_COURTHOUSE');
    atlas._box(c.x, 0, c.z, 26, 20, 58, stone, true, 'OLD_COURTHOUSE');
    for (const s of [-1, 1]) { // west and east porticos
      for (let i = -2; i <= 2; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 14, 12), stone); col.position.set(c.x + s * 31, 7, c.z + i * 3.2); W.add(col); }
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 9, 3.2, 3), stone); ped.rotation.set(0, s > 0 ? 0 : Math.PI, Math.PI / 2); ped.position.set(c.x + s * 31, 15.6, c.z); W.add(ped);
    }
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10, 16, 32), stone); drum.position.set(c.x, 28, c.z); W.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(9.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4f6b62, metalness: 0.5, roughness: 0.45 }));
    dome.scale.y = 1.35; dome.position.set(c.x, 36, c.z); W.add(dome);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 5, 12), stone); lantern.position.set(c.x, 51.5, c.z); W.add(lantern);
    const sign = labelSprite('OLD COURTHOUSE', '#f5b942', 48, 1.1); sign.position.set(c.x, 24, c.z - 31); W.add(sign);
  }

  // --- Busch Stadium: brick outer wall, red seating bowl, field, light towers (solid footprint)
  { const b = M(set.busch), RX = 96, RZ = 84;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 26, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.8, side: THREE.DoubleSide }));
    wall.scale.set(RX, 1, RZ); wall.position.set(b.x, 13, b.z); W.add(wall);
    const seats = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.72, 24, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0xb3121f, roughness: 0.7, side: THREE.DoubleSide }));
    seats.scale.set(RX, 1, RZ); seats.position.set(b.x, 14, b.z); W.add(seats);
    const field = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x2f7a32, roughness: 0.9 }));
    field.scale.set(RX * 0.72, RZ * 0.72, 1); field.rotation.x = -Math.PI / 2; field.position.set(b.x, 2.2, b.z); W.add(field);
    for (const [sx, sz] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 48, 1.2), mats.metal || stone); tower.position.set(b.x + sx * RX, 24, b.z + sz * RZ); W.add(tower);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 0.6 })); bank.position.set(b.x + sx * RX, 48, b.z + sz * RZ); W.add(bank);
    }
    atlas.addCollider({ minX: b.x - RX, maxX: b.x + RX, minZ: b.z - RZ, maxZ: b.z + RZ, maxY: 26, tag: 'BUSCH_STADIUM' });
    atlas.keepClear.push({ minX: b.x - RX - 4, maxX: b.x + RX + 4, minZ: b.z - RZ - 4, maxZ: b.z + RZ + 4 });
    const sign = labelSprite('BALLPARK VILLAGE · BUSCH STADIUM', '#ff3b5c', 56, 1.3); sign.position.set(b.x, 32, b.z - RZ - 2); W.add(sign);
  }

  // --- City Hall: French Renaissance block, red roofs, central tower
  { const h = M(set.cityHall), roof = new THREE.MeshStandardMaterial({ color: 0x8c2f24, roughness: 0.6 });
    atlas._box(h.x, 0, h.z, 80, 20, 50, stone, true, 'STL_CITY_HALL');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const r = new THREE.Mesh(new THREE.ConeGeometry(9, 9, 4), roof); r.rotation.y = Math.PI / 4; r.position.set(h.x + sx * 32, 24.5, h.z + sz * 18); W.add(r); }
    atlas._box(h.x, 0, h.z - 18, 14, 44, 14, stone, true, 'STL_CITY_HALL');
    const spire = new THREE.Mesh(new THREE.ConeGeometry(9.5, 14, 4), roof); spire.rotation.y = Math.PI / 4; spire.position.set(h.x, 51, h.z - 18); W.add(spire);
    const sign = labelSprite('CITY HALL', '#f5b942', 48, 1.1); sign.position.set(h.x, 24, h.z - 27); W.add(sign);
  }

  // --- Union Station: headhouse, clock tower, train shed to the south
  { const u = M(set.unionStation), roof = new THREE.MeshStandardMaterial({ color: 0x3e3a36, roughness: 0.6 });
    atlas._box(u.x, 0, u.z, 150, 22, 24, stone, true, 'UNION_STATION');
    atlas._box(u.x - 50, 0, u.z - 4, 12, 60, 12, stone, true, 'UNION_STATION');
    const cap = new THREE.Mesh(new THREE.ConeGeometry(9, 16, 4), roof); cap.rotation.y = Math.PI / 4; cap.position.set(u.x - 50, 68, u.z - 4); W.add(cap);
    for (const s of [-1, 1]) { const clock = new THREE.Mesh(new THREE.CircleGeometry(3, 24), new THREE.MeshStandardMaterial({ color: 0xf4efe2, emissive: 0xffe6a8, emissiveIntensity: 0.5 })); clock.position.set(u.x - 50, 50, u.z - 4 + s * 6.05); if (s < 0) clock.rotation.y = Math.PI; W.add(clock); }
    atlas._box(u.x, 0, u.z + 72, 190, 13, 110, new THREE.MeshStandardMaterial({ color: 0x4a4f56, metalness: 0.5, roughness: 0.55 }), true, 'UNION_STATION_SHED');
    const sign = labelSprite('UNION STATION', '#f5b942', 56, 1.2); sign.position.set(u.x, 27, u.z - 13); W.add(sign);
  }

  const food = set.food.map((f) => { const p = M(f); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; }); const shops = (set.shops || []).map((f) => { const p = M(f); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; });

  // --- The Mississippi: hard east boundary, levee cobbles, Eads Bridge, a docked riverboat
  const rv = set.river, bank = M({ lat: set.arch.lat, lon: rv.bankLon }).x;
  const zN = M({ lat: 38.6460, lon: rv.bankLon }).z, zS = M({ lat: 38.6170, lon: rv.bankLon }).z, zMid = (zN + zS) / 2, zLen = zS - zN;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(rv.widthM, zLen + 400), new THREE.MeshStandardMaterial({ color: 0x3b4a48, roughness: 0.12, metalness: 0.15, envMapIntensity: 1.2 }));
  water.rotation.x = -Math.PI / 2; water.position.set(bank + rv.widthM / 2, 0.05, zMid); W.add(water);
  const levee = new THREE.MeshStandardMaterial({ color: 0x8a8078, roughness: 0.9 });
  const leveeMesh = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, zLen), levee); leveeMesh.position.set(bank - 11, -0.28, zMid); W.add(leveeMesh);
  if (kitOn('pbr')) worldPBR(levee, 'limestone', { tile: 0.7, tint: 0x9a8f84, normal: 1.4 }); // cobblestone levee
  atlas.addCollider({ minX: bank - 0.3, maxX: bank + rv.widthM, minZ: zN - 200, maxZ: zS + 200, maxY: 8, tag: 'MISSISSIPPI_RIVER' }); // you can't swim it
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.1, zLen), new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.7, roughness: 0.4 })); rail.position.set(bank - 0.2, 0.55, zMid); W.add(rail);
  for (let z = zN + 20; z < zS; z += 38) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.9, 10), rail.material); b.position.set(bank - 1.2, 0.45, z); W.add(b); }
  atlas.keepClear.push({ minX: bank - 24, maxX: bank + rv.widthM, minZ: zN - 200, maxZ: zS + 200 });
  const riverSign = labelSprite('MISSISSIPPI RIVER', '#9fe8ff', 64, 1.6); riverSign.position.set(bank + 30, 6, zMid); W.add(riverSign);
  // Eads Bridge (1874): three steel arch spans on limestone piers, Washington Ave's road across the river
  const eads = new THREE.Group(), ez = M({ lat: rv.eads.lat, lon: rv.bankLon }).z, steelM = new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.75, roughness: 0.45 });
  const piers = [bank + 4, bank + 160, bank + 318, bank + 476, bank + rv.widthM - 4];
  for (const px of piers) { const p2 = new THREE.Mesh(new THREE.BoxGeometry(14, 22, 20), stone); p2.position.set(px, 9, ez); eads.add(p2); }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(piers[4] - piers[0] + 20, 1.6, 18), new THREE.MeshStandardMaterial({ color: 0x2f3237, roughness: 0.7 })); deck.position.set((piers[0] + piers[4]) / 2, 18, ez); eads.add(deck);
  for (let i = 0; i < 4; i++) {
    const x0 = piers[i] + 7, x1 = piers[i + 1] - 7, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
    const pts = []; for (let k = 0; k <= 24; k++) { const t = -1 + (2 * k) / 24; pts.push(new THREE.Vector3(mid + t * half, 4 + 13 * (1 - t * t), 0)); }
    for (const dz of [-7, -2.5, 2.5, 7]) { const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.55, 6, false), steelM); tube.position.z = ez + dz; eads.add(tube); }
  }
  for (const px of piers) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc27a, emissiveIntensity: 1.2 })); lamp.position.set(px, 21.5, ez - 9); eads.add(lamp); }
  W.add(eads);
  if (kitOn('pbr')) worldPBR(steelM, 'dark_metal', { tile: 3, metalness: 0.8 });
  const eadsSign = labelSprite('EADS BRIDGE · 1874', '#f5b942', 56, 1.3); eadsSign.position.set(bank + 40, 26, ez); W.add(eadsSign);
  // Riverboat docked at the levee below the Arch
  { const bz = M({ lat: rv.boat.lat, lon: rv.bankLon }).z, bx = bank + 14, boat = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6 }), red = new THREE.MeshStandardMaterial({ color: 0x9e1b1b, roughness: 0.5 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 62), white); hull.position.y = 0.9; boat.add(hull);
    for (let d = 0; d < 3; d++) { const deckB = new THREE.Mesh(new THREE.BoxGeometry(12 - d * 2, 2.6, 48 - d * 10), white); deckB.position.y = 3.7 + d * 2.7; boat.add(deckB); }
    for (const sz of [-6, 6]) { const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 10, 12), new THREE.MeshStandardMaterial({ color: 0x15171a })); stack.position.set(0, 15, sz - 10); boat.add(stack); }
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 11, 16, 1, true), red); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 3.2, 33); boat.add(wheel);
    for (let k = 0; k < 4; k++) { const win = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.6, 46 - k * 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc27a, emissiveIntensity: 0.5 })); win.position.y = 4 + k * 2.7; if (k < 3) boat.add(win); }
    boat.position.set(bx, 0, bz); W.add(boat);
    const bs = labelSprite('RIVERBOAT · CALLIOPE NIGHTS', '#ffd27a', 48, 1.1); bs.position.set(bx, 19, bz); W.add(bs);
  }

  // --- Small areas: Laclede's Landing cobbles + gas lamps, Kiener Plaza fountain + trees
  const cobble = new THREE.MeshStandardMaterial({ color: 0x7a6f66, roughness: 0.92 });
  if (kitOn('pbr')) worldPBR(cobble, 'limestone', { tile: 0.6, tint: 0x8a7d70, normal: 1.6 });
  { const l = M(set.landing);
    for (const [dx, dz, w, d] of [[-60, -40, 26, 40], [40, -40, 26, 40], [-60, 40, 26, 40], [40, 40, 26, 40]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), cobble); c.position.set(l.x + dx, 0.03, l.z + dz); W.add(c);
    }
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb050, emissiveIntensity: 1.1 }), poleMat = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.6, roughness: 0.5 });
    for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8), poleMat); pole.position.set(l.x + i * 24, 1.8, l.z + s * 12.5); W.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.5), lampMat); lamp.position.set(l.x + i * 24, 3.9, l.z + s * 12.5); W.add(lamp);
    }
  }
  { const k = M(set.kiener), leaf = new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.9 }), trunk = new THREE.MeshStandardMaterial({ color: 0x3a2a1c });
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(34, 40), new THREE.MeshStandardMaterial({ color: 0x3f6b35, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(k.x, 0.02, k.z); W.add(lawn);
    for (let i = 0; i < 10; i++) { const a2 = (i / 10) * Math.PI * 2, r = 24 + (i % 3) * 3, x = k.x + Math.cos(a2) * r, z = k.z + Math.sin(a2) * r;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 8), trunk); t.position.set(x, 1.5, z); W.add(t);
      const c = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), leaf); c.position.set(x, 4.6, z); c.scale.y = 1.2; W.add(c); }
    if (kitOn('fountain')) landmark('paseo_fountain').then((m) => { // the v2 kit fountain in the plaza basin
      if (!m) return; const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3());
      m.scale.setScalar(11.6 / Math.max(sz.x, sz.z)); m.position.set(k.x, 0.1, k.z); m.traverse((o) => { if (o.isMesh) o.matrixAutoUpdate = true; }); W.add(m);
    });
    const ks = labelSprite('KIENER PLAZA', '#9fe8ff', 48, 1); ks.position.set(k.x, 9, k.z - 30); W.add(ks);
  }

  // The Arch: fog-free, hazed by distance, held on the horizon past 1.3 km, floodlit at night.
  const at = new THREE.Vector3(a.x, 0, a.z), MAXD = 1300;
  function tick(camera, fogColor, night = 0) {
    const dx = at.x - camera.position.x, dz = at.z - camera.position.z, d = Math.hypot(dx, dz) || 1, k = d > MAXD ? MAXD / d : 1;
    archGroup.position.set(camera.position.x + dx * k, camera.position.y * (1 - k), camera.position.z + dz * k);
    archGroup.scale.setScalar(k);
    const h = Math.min(0.55, d / 5200);
    steel.emissive.setRGB(0, 0, 0);
    if (fogColor) steel.emissive.copy(fogColor).multiplyScalar(h);
    steel.emissive.r += 0.16 * night; steel.emissive.g += 0.15 * night; steel.emissive.b += 0.13 * night; // floodlights
    steel.color.setScalar(1 - h * 0.6);
  }
  tick({ position: new THREE.Vector3(0, 1.7, 0) }, null, 0);
  return { arch, archGroup, tick, food, shops, bank };
}
function LOWSEG() { return 180; }

/* ---------------------------------------------------------------- Columbia & Jefferson City set pieces */
const col = (W, mat, x, z, h, r = 0.75) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 16), mat); c.position.set(x, h / 2, z); W.add(c); return c; };
const roofCone = (W, mat, x, y, z, r, h) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), mat); c.rotation.y = Math.PI / 4; c.position.set(x, y, z); W.add(c); return c; };
function dome(W, mat, x, y, z, r, sy = 1.3) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat); d.scale.y = sy; d.position.set(x, y, z); W.add(d); return d; }

export function buildColumbia(atlas, set) {
  const M = (ll) => atlas.latLonToMeters(ll.lat, ll.lon), W = atlas.worldGroup, mats = atlas.mats;
  const stone = mats.limestoneBuilding || mats.limestone, brick = mats.brickBuilding;
  // The Columns: six Ionic limestone columns, 13 m (43 ft), all that stood after Academic Hall burned in 1892
  { const c = M(set.columns), lime = new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 0.7 });
    if (kitOn('pbr')) worldPBR(lime, 'limestone', { tile: 1.6, tint: 0xe6dfd2 });
    for (let i = 0; i < 6; i++) { const x = c.x - 15 + i * 6; col(W, lime, x, c.z, 13, 0.85); const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 2.4), lime); cap.position.set(x, 13.35, c.z); W.add(cap);
      atlas.addCollider({ minX: x - 1, maxX: x + 1, minZ: c.z - 1, maxZ: c.z + 1, maxY: 13.7, tag: 'THE_COLUMNS' }); }
    atlas.keepClear.push({ minX: c.x - 40, maxX: c.x + 40, minZ: c.z - 50, maxZ: c.z + 20 });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(90, 120), new THREE.MeshStandardMaterial({ color: 0x3e6b34, roughness: 0.95 })); quad.rotation.x = -Math.PI / 2; quad.position.set(c.x, 0.02, c.z - 20); W.add(quad);
    const sign = labelSprite('THE COLUMNS · 1892', '#f5b942', 52, 1.2); sign.position.set(c.x, 17, c.z); W.add(sign);
  }
  // Jesse Hall: red brick with its white dome, on the south end of the Quad
  { const j = M(set.jesse), white = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.5 });
    atlas._box(j.x, 0, j.z, 70, 18, 22, brick, true, 'JESSE_HALL');
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 8, 24), white); drum.position.set(j.x, 22, j.z); W.add(drum);
    dome(W, white, j.x, 26, j.z, 6.2, 1.4); col(W, white, j.x, j.z, 40, 0.6).position.y = 34;
    const sign = labelSprite('JESSE HALL', '#f5b942', 44, 1); sign.position.set(j.x, 22, j.z - 13); W.add(sign);
  }
  const food = set.food.map((f) => { const p = M(f); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; }); const shops = (set.shops || []).map((f) => { const p = M(f); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; });
  return { food, shops, tick() {} };
}

export function buildJeffCity(atlas, set) {
  const M = (ll) => atlas.latLonToMeters(ll.lat, ll.lon), W = atlas.worldGroup, mats = atlas.mats;
  const stone = mats.limestoneBuilding || mats.limestone, brick = mats.brickBuilding;
  const marble = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.55 });
  if (kitOn('pbr')) worldPBR(marble, 'limestone', { tile: 2.4, tint: 0xf0ece2 });
  // Missouri State Capitol: Carthage marble, columned porticos, the dome (~72 m)
  { const c = M(set.capitol);
    atlas._box(c.x, 0, c.z, 136, 26, 60, marble, true, 'MO_CAPITOL');
    for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) col(W, marble, c.x + i * 5.2, c.z + s * 33, 22, 1.1);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(17, 18, 18, 40), marble); drum.position.set(c.x, 35, c.z); W.add(drum);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; col(W, marble, c.x + Math.cos(a) * 18.6, c.z + Math.sin(a) * 18.6, 14, 0.6).position.y = 33; }
    dome(W, marble, c.x, 44, c.z, 17, 1.25);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 8, 16), marble); lantern.position.set(c.x, 69, c.z); W.add(lantern);
    const ceres = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 3.6, 10), new THREE.MeshStandardMaterial({ color: 0x8c7a4a, metalness: 0.7, roughness: 0.4 })); ceres.position.set(c.x, 75, c.z); W.add(ceres);
    atlas.keepClear.push({ minX: c.x - 80, maxX: c.x + 80, minZ: c.z - 45, maxZ: c.z + 45 });
    const sign = labelSprite('MISSOURI STATE CAPITOL', '#f5b942', 56, 1.3); sign.position.set(c.x, 30, c.z + 36); W.add(sign);
  }
  // Governor's Mansion: red brick Second Empire, mansard roof
  { const g = M(set.mansion), roof = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.6 });
    atlas._box(g.x, 0, g.z, 26, 14, 20, brick, true, 'GOVERNORS_MANSION');
    const m = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 18), roof); m.position.set(g.x, 16.5, g.z); W.add(m); roofCone(W, roof, g.x, 22, g.z - 6, 4, 6);
    const sign = labelSprite("GOVERNOR'S MANSION", '#e8edf5', 40, 0.9); sign.position.set(g.x, 24, g.z); W.add(sign);
  }
  // The Walls: Missouri State Penitentiary (1836–2004) — stone walls, guard towers, A-Hall
  { const w = M(set.walls), wallM = new THREE.MeshStandardMaterial({ color: 0x8d8579, roughness: 0.9 }), W2 = 120, D = 80, H = 8;
    if (kitOn('pbr')) worldPBR(wallM, 'limestone', { tile: 1.2, tint: 0x8d8579, normal: 1.3 });
    atlas._box(w.x, 0, w.z - D / 2, W2, H, 2.4, wallM, true, 'THE_WALLS'); atlas._box(w.x, 0, w.z + D / 2, W2, H, 2.4, wallM, true, 'THE_WALLS');
    atlas._box(w.x - W2 / 2, 0, w.z, 2.4, H, D, wallM, true, 'THE_WALLS'); atlas._box(w.x + W2 / 2, 0, w.z, 2.4, H, D, wallM, true, 'THE_WALLS');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { atlas._box(w.x + sx * W2 / 2, 0, w.z + sz * D / 2, 5, 14, 5, wallM, true, 'THE_WALLS_TOWER');
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.2, 5.4), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe3a0, emissiveIntensity: 0.6 })); lamp.position.set(w.x + sx * W2 / 2, 14.6, w.z + sz * D / 2); W.add(lamp); }
    atlas._box(w.x, 0, w.z, 70, 14, 16, stone, true, 'A_HALL');
    const sign = labelSprite('THE WALLS · MISSOURI STATE PENITENTIARY 1836–2004', '#ff3b5c', 44, 1.1); sign.position.set(w.x, 18, w.z - D / 2 - 2); W.add(sign);
  }
  // Lincoln University: Young Hall + Soldiers' Memorial (62nd & 65th U.S. Colored Infantry)
  { const l = M(set.lincoln), white = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.5 });
    atlas._box(l.x, 0, l.z, 56, 16, 20, brick, true, 'YOUNG_HALL');
    for (let i = -2; i <= 2; i++) col(W, white, l.x + i * 4, l.z - 11.5, 12, 0.6);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 7, 8), white); cup.position.set(l.x, 19.5, l.z); W.add(cup); roofCone(W, white, l.x, 25, l.z, 3, 4);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 3), stone); ped.position.set(l.x, 1.2, l.z - 30); W.add(ped);
    const fig = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 2.6, 10), new THREE.MeshStandardMaterial({ color: 0x5a4630, metalness: 0.6, roughness: 0.45 })); fig.position.set(l.x, 3.7, l.z - 30); W.add(fig);
    atlas.addCollider({ minX: l.x - 1.6, maxX: l.x + 1.6, minZ: l.z - 31.6, maxZ: l.z - 28.4, maxY: 2.4, tag: 'SOLDIERS_MEMORIAL' });
    atlas.keepClear.push({ minX: l.x - 10, maxX: l.x + 10, minZ: l.z - 40, maxZ: l.z - 20 });
    const s1 = labelSprite('LINCOLN UNIVERSITY · 1866', '#f5b942', 52, 1.2); s1.position.set(l.x, 30, l.z); W.add(s1);
    const s2 = labelSprite("SOLDIERS' MEMORIAL · 62ND & 65TH U.S. COLORED INFANTRY", '#e8edf5', 36, 0.9); s2.position.set(l.x, 6.5, l.z - 30); W.add(s2);
  }
  // The Missouri River below the bluff: hard north boundary + the bridge
  { const r = set.river, bank = M({ lat: r.bankLat, lon: set.capitol.lon }).z;
    const x0 = M({ lat: r.bankLat, lon: -92.1900 }).x, x1 = M({ lat: r.bankLat, lon: -92.1500 }).x, xm = (x0 + x1) / 2, len = x1 - x0;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(len + 400, r.widthM), new THREE.MeshStandardMaterial({ color: 0x4a4a3c, roughness: 0.14, metalness: 0.12, envMapIntensity: 1.1 }));
    water.rotation.x = -Math.PI / 2; water.position.set(xm, 0.05, bank - r.widthM / 2); W.add(water);
    atlas.addCollider({ minX: x0 - 200, maxX: x1 + 200, minZ: bank - r.widthM, maxZ: bank + 0.3, maxY: 8, tag: 'MISSOURI_RIVER' });
    atlas.keepClear.push({ minX: x0 - 200, maxX: x1 + 200, minZ: bank - r.widthM, maxZ: bank + 14 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 0.15), new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.7, roughness: 0.4 })); rail.position.set(xm, 0.55, bank + 0.2); W.add(rail);
    const bx = M({ lat: r.bankLat, lon: r.bridgeLon }).x, steelM = new THREE.MeshStandardMaterial({ color: 0x47607a, metalness: 0.7, roughness: 0.45 });
    for (let k = 0; k <= 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(16, 20, 8), stone); p.position.set(bx, 8, bank - 4 - k * (r.widthM / 4)); W.add(p); }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 1.6, r.widthM + 30), new THREE.MeshStandardMaterial({ color: 0x2f3237, roughness: 0.7 })); deck.position.set(bx, 18, bank - r.widthM / 2); W.add(deck);
    for (const dx of [-8, 8]) { const truss = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, r.widthM + 30), steelM); truss.position.set(bx + dx, 22, bank - r.widthM / 2); W.add(truss); }
    if (kitOn('pbr')) worldPBR(steelM, 'dark_metal', { tile: 3, metalness: 0.8 });
    const s = labelSprite(r.name, '#9fe8ff', 64, 1.6); s.position.set(xm, 6, bank - 30); W.add(s);
    const sb = labelSprite(r.bridgeName, '#f5b942', 48, 1.1); sb.position.set(bx, 27, bank - 20); W.add(sb);
  }
  const food = set.food.map((f) => { const p = M(f); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; }); const shops = (set.shops || []).map((f) => { const p = M(f); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; });
  return { food, shops, tick() {} };
}

/** Builds whichever city's set pieces the profile names. */
export function buildCitySet(atlas, set) {
  if (set.kind === 'stl') return buildStLouis(atlas, set);
  if (set.kind === 'como') return buildColumbia(atlas, set);
  if (set.kind === 'jc') return buildJeffCity(atlas, set);
  if (set.kind === 'ldn') return buildLondon(atlas, set);
  return null;
}
