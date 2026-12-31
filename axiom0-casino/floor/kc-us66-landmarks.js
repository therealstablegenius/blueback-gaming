/**
 * Set pieces for Route 66 on the KC-3D living map (Howard, 2026-12-28: "Create a
 * Route 66 end to end driving experience") — real 3D models at public reference
 * coordinates, standing on the same streamed TIGER/FEMA country the tiles build,
 * with the same { group, colliders, seat } contract as kc-expansion-landmarks.js.
 * The road's eastern bookends already stand: Chicago's towers (kc-expansion-
 * landmarks.js) and the Gateway Arch (kc-stl-landmarks.js). This module builds
 * the western iconography the expansion named as its priority list:
 *  - Santa Monica: the pier reaching into the Pacific and the End of the Trail
 *    sign at its entrance — the destination, built so the arrival is real —
 *    with the ocean itself as a water surface.
 *  - Amarillo: Cadillac Ranch, ten hulks nose-down in a row along the frontage.
 *  - Tucumcari: the Blue Swallow Motel court and its tall sign (geometry only;
 *    the swallow and the lettering are the motel's own, not reproduced here).
 *  - Santa Rosa: the Blue Hole, a deep-blue spring pool in its stone ring.
 *  - Albuquerque: San Felipe de Neri church on Old Town Plaza, adobe and twin
 *    bell towers, with a low adobe row for the plaza's edge.
 *  - Holbrook: the Wigwam Motel's concrete teepees.
 *  - Flagstaff: the Santa Fe depot, a long low station on the rail side.
 *  - Kingman: the Powerhouse and the steam locomotive in Locomotive Park.
 * Everything else on the road — every street and building in Springfield MO,
 * Joplin, Tulsa's stretch, Amarillo, Albuquerque, Flagstaff, Barstow and the
 * Los Angeles basin — is the tile pipeline's own TIGER/FEMA work, exactly as in
 * Kansas City. Placement coordinates are public reference coordinates, not
 * surveyed points; sizes are the landmarks' published sizes where they exist.
 * Charted, not built this pass: Gallup's El Rancho, Winslow's La Posada and the
 * corner, Adrian's midpoint sign, Seligman's strip, Needles, the Rialto Wigwam,
 * Pasadena's stretch, and set pieces for the Kansas-segment towns.
 */
import * as THREE from './three.module.js';

export const US66_SETS = Object.freeze([
  { id: 'r66-santa-monica-pier', name: 'Santa Monica Pier — End of the Trail', lat: 34.0100, lon: -118.4960 },
  { id: 'r66-cadillac-ranch', name: 'Cadillac Ranch, Amarillo', lat: 35.1872, lon: -101.9870 },
  { id: 'r66-blue-swallow', name: 'Blue Swallow Motel, Tucumcari', lat: 35.1717, lon: -103.7337 },
  { id: 'r66-blue-hole', name: 'The Blue Hole, Santa Rosa', lat: 35.1045, lon: -104.6768 },
  { id: 'r66-san-felipe', name: 'San Felipe de Neri Church, Albuquerque Old Town', lat: 35.0963, lon: -106.6697 },
  { id: 'r66-wigwam-holbrook', name: 'Wigwam Motel, Holbrook', lat: 34.9018, lon: -110.1595 },
  { id: 'r66-flagstaff-depot', name: 'Santa Fe Depot, Flagstaff', lat: 35.1984, lon: -111.6494 },
  { id: 'r66-kingman-powerhouse', name: 'Powerhouse & Locomotive Park, Kingman', lat: 35.0214, lon: -114.0583 },
]);

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

/**
 * Build the set pieces into `scene`. Positions are world metres from `geo`; heights wait
 * for the ground under each piece: call seat() until it returns true (tiles stream in).
 * Returns { group, colliders, seat } — colliders are world-space boxes for Drive/walk.
 */
export function buildUs66Sets(scene, geo, { shadows = false } = {}) {
  const group = new THREE.Group(); group.name = 'US66_WORLD_SETS'; scene.add(group);
  const colliders = [], seats = [];
  const P = (lat, lon) => geo.toMeters(lat, lon);
  const put = (obj, x, z, dy = 0) => { obj.position.x = x; obj.position.z = z; obj.position.y = 0; group.add(obj); seats.push({ obj, x, z, dy }); return obj; };
  const collide = (x, z, hx, hz, maxY) => colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: 0, maxY });

  /* ---- Santa Monica Pier: the deck reaching into the Pacific, the End of the
   * Trail sign at its entrance. The road ends here. ---- */
  {
    const shore = P(34.0100, -118.4960), end = P(34.0083, -118.5007);
    const dx = end.x - shore.x, dz = end.z - shore.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const g = new THREE.Group(), deckM = M(0x8a7a5f, { roughness: 0.95 }), pileM = M(0x5d4f3a, { roughness: 1 });
    const deck = box(len, 1.2, 21, deckM, 0, 0, 0); deck.position.set(ux * len / 2, 6, uz * len / 2); deck.rotation.y = -Math.atan2(dz, dx); g.add(deck);
    for (let d = 12; d < len; d += 30) for (const s of [-8, 8]) { const px = ux * d - uz * s, pz = uz * d + ux * s; g.add(cyl(0.55, 0.55, 7, pileM, px, 2.5, pz, 8)); }
    g.add(box(26, 9, 24, M(0xb9ac96, { roughness: 0.9 }), ux * (len - 14), 10.5, uz * (len - 14))); // the pier-end building mass
    // The sign: two posts and the great board over the entrance, a smaller board beneath.
    const sign = new THREE.Group(), postM = M(0x274b63, { roughness: 0.6, metalness: 0.3 }), boardM = M(0xf0e6cf, { roughness: 0.55 }), trimM = M(0xb3402e, { roughness: 0.6 });
    for (const s of [-5.2, 5.2]) sign.add(cyl(0.28, 0.34, 7.6, postM, s, 3.8, 0, 10));
    sign.add(box(13.4, 3.1, 0.5, boardM, 0, 6.4, 0), box(13.9, 0.35, 0.6, trimM, 0, 8.1, 0), box(13.9, 0.35, 0.6, trimM, 0, 4.7, 0), box(8.6, 1.5, 0.45, boardM, 0, 3.6, 0));
    sign.rotation.y = -Math.atan2(dz, dx);
    g.add(sign);
    put(g, shore.x, shore.z);
    collide(shore.x - uz * 5.2, shore.z + ux * 5.2, 1, 1, 8); collide(shore.x + uz * 5.2, shore.z - ux * 5.2, 1, 1, 8);
    for (let d = 24; d < len; d += 24) for (const s of [-10.5, 10.5]) collide(shore.x + ux * d - uz * s, shore.z + uz * d + ux * s, 1.2, 1.2, 7); // the deck's edges: the pier is for feet, the road ends at the sign
  }
  /* ---- The Pacific, at the shore's own level ---- */
  {
    const w = P(34.0020, -118.5350);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(7000, 11000), new THREE.MeshStandardMaterial({ color: 0x2e4d66, roughness: 0.16, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.name = 'PACIFIC_OCEAN';
    put(water, w.x, w.z, 0.4);
  }
  /* ---- Cadillac Ranch, Amarillo: ten hulks nose-down in a row, tails to the sky ---- */
  {
    const a = P(35.1872, -101.9870), g = new THREE.Group();
    const paints = [0xb8b0a0, 0x7a4a3a, 0x4a6b7a, 0xb89a3a, 0x6b7a4a, 0x9a9a92, 0x7a3a4e, 0x3a5a8a, 0xa86a3a, 0x5a5a66];
    for (let i = 0; i < 10; i++) {
      const car = new THREE.Group(), body = M(paints[i], { roughness: 0.85, metalness: 0.25 });
      car.add(box(4.5, 1.15, 1.85, body, 0, 0, 0), box(2.3, 0.95, 1.7, body, -0.3, 0.95, 0));
      car.position.set((i - 4.5) * 5.6, 1.55, 0); car.rotation.z = 0.96; // nose in the ground, tail up — the Ranch's own angle
      g.add(car);
    }
    put(g, a.x, a.z); collide(a.x, a.z, 29, 3.5, 5);
  }
  /* ---- Blue Swallow Motel, Tucumcari: the court and the tall sign ---- */
  {
    const a = P(35.1717, -103.7337), g = new THREE.Group(), stucco = M(0xe3d9c2, { roughness: 0.9 }), roofM = M(0x9a4a38, { roughness: 0.85 });
    g.add(box(34, 3.6, 7, stucco, -8, 1.8, -8), box(35, 0.5, 8, roofM, -8, 3.85, -8)); // the long wing
    g.add(box(7, 3.6, 22, stucco, 12, 1.8, 2), box(8, 0.5, 23, roofM, 12, 3.85, 2)); // the short wing, an L court
    const sign = new THREE.Group();
    sign.add(cyl(0.22, 0.28, 11, M(0x3a6ea8, { roughness: 0.5, metalness: 0.4 }), 0, 5.5, 0, 10));
    const board = cyl(2.6, 2.6, 0.5, M(0x2a5a8a, { roughness: 0.45 }), 0, 10.5, 0, 24); board.rotation.x = Math.PI / 2; sign.add(board); // the round sign, blank of lettering
    sign.position.set(-24, 0, 6); g.add(sign);
    put(g, a.x, a.z); collide(a.x - 8, a.z - 8, 18, 4.5, 4.2); collide(a.x + 12, a.z + 2, 4.5, 12, 4.2); collide(a.x - 24, a.z + 6, 1, 1, 11);
  }
  /* ---- The Blue Hole, Santa Rosa: a spring pool of impossible blue ---- */
  {
    const a = P(35.1045, -104.6768), g = new THREE.Group();
    const pool = new THREE.Mesh(new THREE.CircleGeometry(12, 28), new THREE.MeshStandardMaterial({ color: 0x14486e, roughness: 0.1, metalness: 0.15 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.25; g.add(pool);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(13.2, 13.8, 1.1, 28, 1, true), M(0x8a7a63, { roughness: 1, side: THREE.DoubleSide })); ring.position.y = 0.55; ring.castShadow = shadows; g.add(ring);
    put(g, a.x, a.z);
  }
  /* ---- San Felipe de Neri, Albuquerque Old Town: adobe, twin bell towers ---- */
  {
    const a = P(35.0963, -106.6697), g = new THREE.Group(), adobe = M(0xa87e58, { roughness: 0.95 }), adobeDark = M(0x8f6a48, { roughness: 0.95 });
    g.add(box(11, 9, 26, adobe, 0, 4.5, 0)); // the nave
    g.add(box(12.5, 1.1, 27.5, adobeDark, 0, 9.4, 0));
    for (const s of [-4.2, 4.2]) { // the twin towers of 1793's church
      g.add(box(3.6, 17, 3.6, adobe, s, 8.5, -12.5));
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.4, 4), adobeDark); cap.position.set(s, 18.7, -12.5); cap.rotation.y = Math.PI / 4; cap.castShadow = shadows; g.add(cap);
      g.add(cyl(0.09, 0.09, 2.4, adobeDark, s, 21.4, -12.5, 6));
    }
    g.add(box(30, 3.4, 6, adobe, -4, 1.7, 16), box(31, 0.5, 7, adobeDark, -4, 3.6, 16)); // a low adobe row on the plaza's edge
    put(g, a.x, a.z); collide(a.x, a.z, 7, 14, 20); collide(a.x - 4, a.z + 16, 16, 3.5, 4);
  }
  /* ---- Wigwam Motel, Holbrook: the concrete teepees ---- */
  {
    const a = P(34.9018, -110.1595), g = new THREE.Group(), conc = M(0xd8cfbc, { roughness: 0.9 }), band = M(0x9a4a38, { roughness: 0.85 });
    const spots = [[-21, -6], [-14, -8], [-7, -9], [0, -9.5], [7, -9], [14, -8], [21, -6], [-17, 7], [17, 7]];
    for (const [x, z] of spots) {
      const tee = new THREE.Mesh(new THREE.ConeGeometry(3.3, 7.6, 12), conc); tee.position.set(x, 3.8, z); tee.castShadow = shadows; g.add(tee);
      const ringM = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.7, 12, 1, true), band); ringM.position.set(x, 1.6, z); g.add(ringM);
      collide(a.x + x, a.z + z, 3.4, 3.4, 7.6);
    }
    g.add(box(12, 3.2, 6, conc, 0, 1.6, 8), box(13, 0.5, 7, band, 0, 3.4, 8)); // the office
    put(g, a.x, a.z); collide(a.x, a.z + 8, 6.5, 3.5, 3.8);
  }
  /* ---- Santa Fe Depot, Flagstaff: the long low station by the rails ---- */
  {
    const a = P(35.1984, -111.6494), g = new THREE.Group(), stone = M(0xb5a284, { roughness: 0.9 }), roofM = M(0x6e4a38, { roughness: 0.9 });
    g.add(box(58, 7.5, 11, stone, 0, 3.75, 0));
    g.add(box(62, 0.8, 14, roofM, 0, 7.9, 0));
    g.add(box(9, 12, 9, stone, 0, 6, 0), box(10.5, 0.7, 10.5, roofM, 0, 12.3, 0)); // the centre tower block
    g.add(box(70, 0.5, 5, M(0x9a938a, { roughness: 1 }), 0, 0.25, 9)); // the platform
    put(g, a.x, a.z); collide(a.x, a.z, 30, 6.5, 12.6);
  }
  /* ---- Kingman: the Powerhouse, and ATSF 3759 in Locomotive Park ---- */
  {
    const a = P(35.0214, -114.0583), g = new THREE.Group(), conc = M(0xcac0aa, { roughness: 0.9 });
    g.add(box(38, 13, 20, conc, 0, 6.5, 0), box(40, 1, 22, M(0x8a7a63), 0, 13.4, 0));
    g.add(cyl(1.8, 2.4, 21, M(0x9a8a72, { roughness: 0.9 }), -12, 10.5, -6, 14)); // the stack
    put(g, a.x, a.z); collide(a.x, a.z, 20, 11, 14);
    const loco = P(35.0219, -114.0572), lg = new THREE.Group(), iron = M(0x23262b, { roughness: 0.55, metalness: 0.5 });
    const boiler = cyl(1.7, 1.7, 11, iron, 0, 2.6, 0, 16); boiler.rotation.z = Math.PI / 2; lg.add(boiler);
    lg.add(box(3.2, 3.6, 3.4, iron, -6.4, 3.1, 0), cyl(0.5, 0.7, 2.2, iron, 4.6, 5, 0, 10), box(7, 0.5, 3, iron, 0.5, 0.7, 0));
    for (const wx of [-3.6, -0.6, 2.4]) for (const s of [-1.55, 1.55]) { const wheel = cyl(1.05, 1.05, 0.3, iron, wx, 1.05, s, 14); wheel.rotation.x = Math.PI / 2; lg.add(wheel); }
    put(lg, loco.x, loco.z); collide(loco.x, loco.z, 8, 2.6, 6);
  }

  let seated = false;
  /** Set every piece on the real ground under it. True once all pieces have ground. */
  function seat(ground) {
    if (seated) return true;
    let all = true;
    for (const s of seats) { const y = ground(s.x, s.z); if (y === null || y === undefined) { all = false; continue; } s.obj.position.y = y + s.dy; }
    seated = all; return all;
  }
  return { group, colliders, seat, sets: US66_SETS };
}
