/**
 * Set pieces for the Missouri extension of the KC-3D living map (Howard, 2026-12-27):
 * real 3D models at verified coordinates (i70-corridor/corridor-landmarks.js, checked
 * 2026-12-27), standing on the same streamed TIGER/FEMA city the tiles build.
 *  - Gateway Arch: the true NPS weighted-catenary geometry (stl-landmarks.js archGeometry).
 *  - Old Courthouse: cruciform limestone mass, drum and dome (proportions after the
 *    River Ledger set piece in stl-landmarks.js, rebuilt for this scene's materials).
 *  - Busch Stadium: brick ring wall, seating bowl, field, light towers.
 *  - Union Station: headhouse, clock tower, train shed.
 *  - Stan Musial Veterans Memorial Bridge: deck, twin pylons, cable stays, over the river.
 *  - Mississippi riverfront: a water surface at the DEM water level by the Arch grounds.
 *  - Columbia: the Mizzou Columns on Francis Quadrangle.
 * Everything else in the new country — every street, house, shop and tower block in
 * St. Louis and the corridor towns — is the tile pipeline's own work: real Census streets
 * and real FEMA/ORNL building footprints at real heights, exactly as in Kansas City.
 * Placement coordinates are public reference coordinates (confidence 'reference' in the
 * source dataset), not surveyed points.
 */
import * as THREE from './three.module.js';
import { archGeometry } from './stl-landmarks.js';

export const WORLD_SETS = Object.freeze([
  { id: 'stl-arch', name: 'Gateway Arch', lat: 38.6247, lon: -90.1850 },
  { id: 'stl-old-courthouse', name: 'Old Courthouse', lat: 38.6259, lon: -90.1893 },
  { id: 'stl-busch-stadium', name: 'Busch Stadium', lat: 38.6226, lon: -90.1939 },
  { id: 'stl-union-station', name: 'St. Louis Union Station', lat: 38.6296, lon: -90.2075 },
  { id: 'stl-stan-musial-bridge', name: 'Stan Musial Veterans Memorial Bridge', lat: 38.6435, lon: -90.1789 },
  { id: 'como-mizzou-columns', name: 'Mizzou Columns · Columbia', lat: 38.9468, lon: -92.3288 },
]);

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

/**
 * Build the set pieces into `scene`. Positions are world metres from `geo`; heights wait
 * for the ground under each piece: call seat() until it returns true (tiles stream in).
 * Returns { group, colliders, seat } — colliders are world-space boxes for Drive/walk.
 */
export function buildWorldSets(scene, geo, { shadows = false } = {}) {
  const group = new THREE.Group(); group.name = 'MO_WORLD_SETS'; scene.add(group);
  const colliders = [], seats = []; // seats: {obj, x, z, dy} — obj.position.y = ground(x,z)+dy once known
  const P = (lat, lon) => geo.toMeters(lat, lon);
  const put = (obj, x, z, dy = 0) => { obj.position.x = x; obj.position.z = z; obj.position.y = 0; group.add(obj); seats.push({ obj, x, z, dy }); return obj; };
  const collide = (x, z, hx, hz, maxY) => colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: 0, maxY });

  /* ---- Gateway Arch ---- */
  {
    const a = P(38.6247, -90.1850), { geometry, span } = archGeometry();
    const steel = new THREE.MeshStandardMaterial({ color: 0xdfe5ec, metalness: 0.92, roughness: 0.22, fog: false });
    const arch = new THREE.Mesh(geometry, steel); arch.name = 'GATEWAY_ARCH'; arch.rotation.y = Math.PI / 2; arch.castShadow = shadows;
    put(arch, a.x, a.z);
    for (const s of [-1, 1]) collide(a.x, a.z + s * span / 2, 9, 9, 60); // the legs are solid
  }
  /* ---- Old Courthouse ---- */
  {
    const c = P(38.6259, -90.1893), stone = M(0xcfc7b4, { roughness: 0.9 });
    const g = new THREE.Group();
    g.add(box(58, 20, 26, stone, 0, 10, 0), box(26, 20, 58, stone, 0, 10, 0));
    g.add(cyl(9.5, 10, 16, stone, 0, 28, 0, 28));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(9.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(0x4f6b62, { metalness: 0.5, roughness: 0.45 }));
    dome.scale.y = 1.35; dome.position.y = 36; dome.castShadow = shadows; g.add(dome);
    g.add(cyl(1.6, 1.8, 5, stone, 0, 51.5, 0, 12));
    put(g, c.x, c.z); collide(c.x, c.z, 29, 29, 54);
  }
  /* ---- Busch Stadium ---- */
  {
    const b = P(38.6226, -90.1939), brick = M(0x7a4636), green = M(0x3d6b35, { roughness: 1 });
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(92, 92, 17, 40, 1, true), brick); wall.position.y = 8.5; wall.castShadow = shadows; g.add(wall);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(88, 62, 13, 40, 1, true), M(0x9b1c1c, { side: THREE.DoubleSide })); bowl.position.y = 8; g.add(bowl);
    const field = new THREE.Mesh(new THREE.CircleGeometry(64, 36), green); field.rotation.x = -Math.PI / 2; field.position.y = 1.6; g.add(field);
    for (const [x, z] of [[-70, -70], [70, -70], [-70, 70], [70, 70]]) { g.add(cyl(0.5, 0.7, 34, M(0x3d434b, { metalness: 0.6 }), x, 17, z, 8)); g.add(box(7, 2, 1, M(0xfff1d6, { emissive: 0x554411 }), x, 34.5, z)); }
    put(g, b.x, b.z); collide(b.x, b.z, 92, 92, 20);
  }
  /* ---- Union Station ---- */
  {
    const u = P(38.6296, -90.2075), stone = M(0xb8a888, { roughness: 0.85 }), roof = M(0x4a4d52);
    const g = new THREE.Group();
    g.add(box(112, 22, 26, stone, 0, 11, 0));
    g.add(box(116, 3, 30, roof, 0, 23.5, 0));
    g.add(box(13, 44, 13, stone, 0, 22, 0)); g.add(cyl(0.2, 7, 8, roof, 0, 48, 0, 4));
    g.add(box(150, 10, 34, M(0x6b6f76, { metalness: 0.3, roughness: 0.5 }), 0, 5, -34)); // the train shed behind
    put(g, u.x, u.z); collide(u.x, u.z, 58, 32, 52);
  }
  /* ---- Stan Musial Veterans Memorial Bridge (I-70 over the Mississippi) ---- */
  let bridgeSeat = null;
  {
    const b = P(38.6435, -90.1789), steel = M(0xd8dde2, { metalness: 0.6, roughness: 0.4 });
    const g = new THREE.Group();
    g.add(box(560, 3, 24, M(0x2b2e34), 190, 0, 0)); // deck running east from the Missouri bank
    for (const px of [60, 300]) { g.add(box(6, 92, 18, steel, px, -28, 0)); } // pylons: deck sits ~18 m over the water
    const cableMat = new THREE.LineBasicMaterial({ color: 0xe8edf2 });
    const pts = [];
    for (const px of [60, 300]) for (const s of [-1, 1]) for (let i = 1; i <= 5; i++) { pts.push(new THREE.Vector3(px, 62, 0), new THREE.Vector3(px + s * i * 26, 2, s * 10)); }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), cableMat));
    put(g, b.x, b.z, 18); bridgeSeat = seats[seats.length - 1];
    collide(b.x + 60, b.z, 5, 11, 92); collide(b.x + 300, b.z, 5, 11, 92);
  }
  /* ---- Mississippi riverfront water, at the terrain's own water level ---- */
  {
    const w = P(38.6314, -90.1720);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(760, 3200), new THREE.MeshStandardMaterial({ color: 0x39586e, roughness: 0.18, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.name = 'MISSISSIPPI_RIVER';
    put(water, w.x, w.z, 0.4);
  }
  /* ---- Mizzou Columns, Columbia ---- */
  {
    const c = P(38.9468, -92.3288), stone = M(0xd6cfc0, { roughness: 0.9 });
    const g = new THREE.Group();
    g.add(box(46, 2.5, 10, stone, 0, 1.25, 0), box(40, 1.6, 8, stone, 0, 3.3, 0));
    for (let i = 0; i < 6; i++) g.add(cyl(0.9, 1.05, 13, stone, -17.5 + i * 7, 10.6, 0, 14));
    put(g, c.x, c.z); collide(c.x, c.z, 23, 6, 16);
  }

  let seated = false;
  /** Set every piece on the real ground under it. True once all pieces have ground. */
  function seat(ground) {
    if (seated) return true;
    let all = true;
    for (const s of seats) { const y = ground(s.x, s.z); if (y === null || y === undefined) { all = false; continue; } s.obj.position.y = y + s.dy; }
    if (bridgeSeat) { const y = ground(bridgeSeat.x, bridgeSeat.z); if (y !== null && y !== undefined) for (const c of colliders) if (c.maxY === 92) c.minY = y - 40; }
    seated = all; return all;
  }
  return { group, colliders, seat, sets: WORLD_SETS };
}
