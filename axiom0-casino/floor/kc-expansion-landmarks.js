/**
 * Set pieces for the Chicago and Oklahoma extensions of the KC-3D living map
 * (Howard, 2026-12-27, after the Missouri extension): real 3D models at public
 * reference coordinates, standing on the same streamed TIGER/FEMA city the tiles
 * build, with the same { group, colliders, seat } contract as kc-stl-landmarks.js.
 *  - Chicago: Willis Tower as its true bundled-tube massing (nine square tubes
 *    stepping down from 442 m, antennas to 527 m); 875 N Michigan (the Hancock)
 *    as a tapered shaft with its X-bracing; Aon Center; Trump Tower with spire;
 *    the three undulating stems of St. Regis; Cloud Gate as a polished bean;
 *    Navy Pier reaching into Lake Michigan, wheel at its head; Wrigley Field and
 *    Soldier Field as open bowls; the lake itself as a water surface.
 *  - Oklahoma City: Devon Energy Center (257 m, tapered glass), BancFirst Tower,
 *    the Skirvin, Paycom Center, the Myriad Gardens Crystal Bridge, and the
 *    National Memorial's two gates and reflecting pool, kept plain.
 *  - Tulsa: BOK Center, the Boston Avenue Methodist tower, the Golden Driller
 *    (a stylised silhouette at true height), the ORU Prayer Tower.
 *  - Wichita: the Keeper of the Plains on its pedestal at the river fork, with
 *    its ring of fire bowls, and Arkansas River water at the confluence.
 * Everything else in the new country — every street, house, shop and tower block
 * in Chicago, Wichita, Oklahoma City and Tulsa — is the tile pipeline's own work:
 * real Census streets and real FEMA/ORNL building footprints at real heights,
 * exactly as in Kansas City. Placement coordinates are public reference
 * coordinates, not surveyed points; heights are the buildings' published heights.
 */
import * as THREE from './three.module.js';

export const EXPANSION_SETS = Object.freeze([
  { id: 'chi-willis-tower', name: 'Willis Tower', lat: 41.8788, lon: -87.6359 },
  { id: 'chi-hancock', name: '875 N Michigan (Hancock)', lat: 41.8988, lon: -87.6231 },
  { id: 'chi-aon-center', name: 'Aon Center', lat: 41.8850, lon: -87.6216 },
  { id: 'chi-trump-tower', name: 'Trump Tower Chicago', lat: 41.8889, lon: -87.6264 },
  { id: 'chi-st-regis', name: 'St. Regis Chicago', lat: 41.8873, lon: -87.6179 },
  { id: 'chi-cloud-gate', name: 'Cloud Gate', lat: 41.8826, lon: -87.6233 },
  { id: 'chi-navy-pier', name: 'Navy Pier', lat: 41.8917, lon: -87.6063 },
  { id: 'chi-wrigley-field', name: 'Wrigley Field', lat: 41.9484, lon: -87.6553 },
  { id: 'chi-soldier-field', name: 'Soldier Field', lat: 41.8623, lon: -87.6167 },
  { id: 'okc-devon-tower', name: 'Devon Energy Center', lat: 35.4676, lon: -97.5153 },
  { id: 'okc-bancfirst-tower', name: 'BancFirst Tower', lat: 35.4689, lon: -97.5147 },
  { id: 'okc-skirvin', name: 'Skirvin Hilton', lat: 35.4683, lon: -97.5133 },
  { id: 'okc-paycom-center', name: 'Paycom Center', lat: 35.4634, lon: -97.5151 },
  { id: 'okc-crystal-bridge', name: 'Crystal Bridge · Myriad Gardens', lat: 35.4649, lon: -97.5183 },
  { id: 'okc-memorial', name: 'Oklahoma City National Memorial', lat: 35.4730, lon: -97.5170 },
  { id: 'tulsa-bok-center', name: 'BOK Center', lat: 36.1531, lon: -95.9912 },
  { id: 'tulsa-boston-avenue', name: 'Boston Avenue Methodist Church', lat: 36.1444, lon: -95.9848 },
  { id: 'tulsa-golden-driller', name: 'Golden Driller', lat: 36.0825, lon: -95.9320 },
  { id: 'tulsa-prayer-tower', name: 'ORU Prayer Tower', lat: 36.0504, lon: -95.9548 },
  { id: 'wichita-keeper', name: 'Keeper of the Plains', lat: 37.6914, lon: -97.3493 },
]);

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
/** A square frustum (tapered tower shaft): a 4-sided cylinder turned 45 degrees. */
const taper = (wBot, wTop, h, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(wTop * Math.SQRT2, wBot * Math.SQRT2, h, 4, 1), mat); m.rotation.y = Math.PI / 4; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

/**
 * Build the set pieces into `scene`. Positions are world metres from `geo`; heights wait
 * for the ground under each piece: call seat() until it returns true (tiles stream in).
 * Returns { group, colliders, seat } — colliders are world-space boxes for Drive/walk.
 */
export function buildExpansionSets(scene, geo, { shadows = false } = {}) {
  const group = new THREE.Group(); group.name = 'EXPANSION_WORLD_SETS'; scene.add(group);
  const colliders = [], seats = [];
  const P = (lat, lon) => geo.toMeters(lat, lon);
  const put = (obj, x, z, dy = 0) => { obj.position.x = x; obj.position.z = z; obj.position.y = 0; group.add(obj); seats.push({ obj, x, z, dy }); return obj; };
  const collide = (x, z, hx, hz, maxY) => colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: 0, maxY });

  /* ---- Willis Tower: nine bundled tubes, the two tallest at 442 m ---- */
  {
    const a = P(41.8788, -87.6359), dark = M(0x23262b, { roughness: 0.55, metalness: 0.35 });
    const g = new THREE.Group(), H = [[320, 380, 290], [380, 442, 380], [290, 380, 442]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const h = H[j][i]; g.add(box(21.5, h, 21.5, dark, (i - 1) * 22.4, h / 2, (j - 1) * 22.4)); }
    g.add(cyl(0.5, 0.9, 85, M(0x3a3f46, { metalness: 0.6 }), -11, 484, -11, 8), cyl(0.5, 0.9, 85, M(0x3a3f46, { metalness: 0.6 }), 11, 484, 11, 8)); // antennas reach 527 m
    put(g, a.x, a.z); collide(a.x, a.z, 35, 35, 442);
  }
  /* ---- 875 N Michigan (Hancock): tapered shaft, X-braced, 344 m ---- */
  {
    const a = P(41.8988, -87.6231), dark = M(0x1f2226, { roughness: 0.6, metalness: 0.3 });
    const g = new THREE.Group();
    g.add(taper(25, 16.5, 344, dark, 0, 172, 0));
    const braceMat = new THREE.LineBasicMaterial({ color: 0x9aa2ac });
    const pts = [], facePoint = (nx, nz, u, y, w) => nz !== 0 ? new THREE.Vector3(u, y, nz * w) : new THREE.Vector3(nx * w, y, u);
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (let b = 0; b < 5; b++) { // five X bays up each face
      const y0 = b * 68.8, y1 = y0 + 68.8, w0 = 25 - (25 - 16.5) * (y0 / 344), w1 = 25 - (25 - 16.5) * (y1 / 344);
      pts.push(facePoint(nx, nz, -w0, y0, w0), facePoint(nx, nz, w1, y1, w1), facePoint(nx, nz, w0, y0, w0), facePoint(nx, nz, -w1, y1, w1));
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), braceMat));
    put(g, a.x, a.z); collide(a.x, a.z, 26, 26, 344);
  }
  /* ---- Aon Center: white trapezoidal prism, 346 m ---- */
  {
    const a = P(41.8850, -87.6216), g = new THREE.Group();
    g.add(taper(21, 18.5, 346, M(0xd9d5cc, { roughness: 0.7 }), 0, 173, 0));
    put(g, a.x, a.z); collide(a.x, a.z, 22, 22, 346);
  }
  /* ---- Trump Tower Chicago: stepped shaft and spire, 423 m ---- */
  {
    const a = P(41.8889, -87.6264), glass = M(0x5d7484, { roughness: 0.3, metalness: 0.5 });
    const g = new THREE.Group();
    g.add(box(34, 300, 26, glass, 0, 150, 0), box(26, 57, 20, glass, 0, 328, 0), cyl(0.4, 1.6, 66, M(0x8b98a2, { metalness: 0.6 }), 0, 390, 0, 10));
    put(g, a.x, a.z); collide(a.x, a.z, 18, 14, 357);
  }
  /* ---- St. Regis: three stems rising together, the tallest 363 m ---- */
  {
    const a = P(41.8873, -87.6179), glass = M(0x476b74, { roughness: 0.35, metalness: 0.45 });
    const g = new THREE.Group();
    g.add(box(13, 191, 13, glass, -15, 95, 0), box(13, 251, 13, glass, 0, 125, 3), box(13, 363, 13, glass, 15, 181, 0));
    put(g, a.x, a.z); collide(a.x, a.z, 23, 10, 363);
  }
  /* ---- Cloud Gate: the bean, polished ---- */
  {
    const a = P(41.8826, -87.6233);
    const bean = new THREE.Mesh(new THREE.SphereGeometry(10, 28, 18), new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.08 }));
    bean.scale.set(1, 0.62, 0.72); bean.position.y = 5.4; bean.castShadow = shadows;
    const g = new THREE.Group(); g.add(bean);
    put(g, a.x, a.z); collide(a.x, a.z, 10, 8, 12);
  }
  /* ---- Navy Pier: a deck reaching east into the lake, wheel at the head ---- */
  {
    const a = P(41.8917, -87.6063), deck = M(0x8a8378, { roughness: 0.9 }), hall = M(0xb9ac96, { roughness: 0.85 });
    const g = new THREE.Group();
    g.add(box(880, 10, 74, deck, 470, 2, 0)); // the pier runs ~900 m east from the shore anchor
    g.add(box(120, 18, 60, hall, 60, 12, 0));
    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(26, 1.1, 8, 40), M(0xd8dde2, { metalness: 0.5, roughness: 0.4 })); rim.castShadow = shadows; wheel.add(rim);
    for (let i = 0; i < 4; i++) { const s = box(1.2, 52, 1.2, M(0xb9c0c8, { metalness: 0.5 }), 0, 0, 0); s.rotation.z = i * Math.PI / 4; wheel.add(s); }
    const hub = cyl(2.4, 2.4, 5, M(0x6b7280, { metalness: 0.5 }), 0, 0, 0, 12); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    wheel.position.set(880, 32, 0); g.add(wheel);
    g.add(box(6, 30, 6, M(0x6b7280), 880, 8, -6), box(6, 30, 6, M(0x6b7280), 880, 8, 6));
    put(g, a.x, a.z, 3); collide(a.x + 60, a.z, 62, 32, 24); collide(a.x + 880, a.z, 10, 10, 60);
  }
  /* ---- Wrigley Field: a smaller green bowl ---- */
  {
    const a = P(41.9484, -87.6553), brick = M(0x74504a), green = M(0x3d6b35, { roughness: 1 });
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 11, 36, 1, true), brick); wall.position.y = 5.5; wall.castShadow = shadows; g.add(wall);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(55, 40, 9, 36, 1, true), M(0x2e5d33, { side: THREE.DoubleSide })); bowl.position.y = 5; g.add(bowl);
    const field = new THREE.Mesh(new THREE.CircleGeometry(42, 32), green); field.rotation.x = -Math.PI / 2; field.position.y = 1.2; g.add(field);
    for (const [x, z] of [[-44, -44], [44, -44], [-44, 44], [44, 44]]) { g.add(cyl(0.4, 0.6, 22, M(0x3d434b, { metalness: 0.6 }), x, 11, z, 8)); g.add(box(5, 1.6, 1, M(0xfff1d6, { emissive: 0x554411 }), x, 22.5, z)); }
    put(g, a.x, a.z); collide(a.x, a.z, 58, 58, 14);
  }
  /* ---- Soldier Field: the oval bowl and its colonnade ---- */
  {
    const a = P(41.8623, -87.6167), stone = M(0xb5a98f, { roughness: 0.9 });
    const g = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(70, 62, 18, 40, 1, true), M(0x707a84, { side: THREE.DoubleSide })); bowl.scale.z = 1.35; bowl.position.y = 9; bowl.castShadow = shadows; g.add(bowl);
    const field = new THREE.Mesh(new THREE.CircleGeometry(58, 36), M(0x3d6b35, { roughness: 1 })); field.scale.z = 1.35; field.rotation.x = -Math.PI / 2; field.position.y = 1.4; g.add(field);
    for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; g.add(cyl(1.1, 1.3, 13, stone, Math.cos(t) * 71, 24, Math.sin(t) * 71 * 1.35, 8)); }
    put(g, a.x, a.z); collide(a.x, a.z, 72, 96, 20);
  }
  /* ---- Lake Michigan, at the shore's own level ---- */
  {
    const w = P(41.8300, -87.5200);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(3200, 11500), new THREE.MeshStandardMaterial({ color: 0x2e4d66, roughness: 0.16, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.name = 'LAKE_MICHIGAN';
    put(water, w.x, w.z, 0.4);
  }
  /* ---- Devon Energy Center: Oklahoma City's tapered glass tower, 257 m ---- */
  {
    const a = P(35.4676, -97.5153), glass = M(0x6d8896, { roughness: 0.3, metalness: 0.45 });
    const g = new THREE.Group();
    g.add(taper(19, 9.5, 244, glass, 0, 122, 0));
    const cap = box(11, 14, 11, glass, 0, 250, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
    put(g, a.x, a.z); collide(a.x, a.z, 20, 20, 257);
  }
  /* ---- BancFirst Tower, 152 m ---- */
  {
    const a = P(35.4689, -97.5147), g = new THREE.Group();
    g.add(box(27, 152, 27, M(0x2e3138, { roughness: 0.5, metalness: 0.3 }), 0, 76, 0));
    put(g, a.x, a.z); collide(a.x, a.z, 14, 14, 152);
  }
  /* ---- The Skirvin: a low brick landmark among the towers ---- */
  {
    const a = P(35.4683, -97.5133), g = new THREE.Group();
    g.add(box(36, 24, 20, M(0x8a5a44, { roughness: 0.9 }), 0, 12, 0), box(38, 2, 22, M(0xd8cfbc), 0, 25, 0));
    put(g, a.x, a.z); collide(a.x, a.z, 19, 11, 26);
  }
  /* ---- Paycom Center: the arena bowl ---- */
  {
    const a = P(35.4634, -97.5151), g = new THREE.Group();
    const bowl = cyl(62, 64, 24, M(0x9aa0a8, { roughness: 0.5, metalness: 0.35 }), 0, 12, 0, 36); g.add(bowl);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(58, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), M(0xc8ccd2, { roughness: 0.4, metalness: 0.4 })); roof.scale.y = 0.32; roof.position.y = 23; g.add(roof);
    put(g, a.x, a.z); collide(a.x, a.z, 64, 64, 30);
  }
  /* ---- Crystal Bridge: a glass tube over the Myriad Gardens pond ---- */
  {
    const a = P(35.4649, -97.5183), g = new THREE.Group();
    const tube = cyl(7, 7, 70, M(0xa8c8bc, { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.75 }), 0, 8, 0, 18); tube.rotation.z = Math.PI / 2; g.add(tube);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(30, 28), new THREE.MeshStandardMaterial({ color: 0x39586e, roughness: 0.2 })); pond.rotation.x = -Math.PI / 2; pond.position.y = 0.5; g.add(pond);
    put(g, a.x, a.z); collide(a.x, a.z, 36, 9, 16);
  }
  /* ---- The National Memorial: two gates and the reflecting pool, kept plain ---- */
  {
    const a = P(35.4730, -97.5170), stone = M(0xcfc7b4, { roughness: 0.9 });
    const g = new THREE.Group();
    g.add(box(1.4, 9, 12, stone, -38, 4.5, 0), box(1.4, 9, 12, stone, 38, 4.5, 0));
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(62, 14), new THREE.MeshStandardMaterial({ color: 0x2c3844, roughness: 0.12 })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.4; g.add(pool);
    put(g, a.x, a.z); collide(a.x - 38, a.z, 2, 7, 9); collide(a.x + 38, a.z, 2, 7, 9);
  }
  /* ---- BOK Center, Tulsa: the steel drum ---- */
  {
    const a = P(36.1531, -95.9912), steel = M(0xb9bfc6, { roughness: 0.35, metalness: 0.6 });
    const g = new THREE.Group();
    g.add(cyl(66, 68, 30, steel, 0, 15, 0, 40));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(67.5, 67.5, 4, 40, 1, true), M(0x8f979f, { metalness: 0.6, roughness: 0.3 })); band.position.y = 27; band.rotation.x = 0.05; g.add(band);
    put(g, a.x, a.z); collide(a.x, a.z, 68, 68, 32);
  }
  /* ---- Boston Avenue Methodist: the art-deco tower, 85 m ---- */
  {
    const a = P(36.1444, -95.9848), stone = M(0xd8cfbc, { roughness: 0.85 });
    const g = new THREE.Group();
    g.add(box(17, 38, 17, stone, 0, 19, 0), box(12.5, 28, 12.5, stone, 0, 52, 0), box(8, 14, 8, stone, 0, 73, 0), cyl(0.3, 1.1, 6, stone, 0, 83, 0, 8));
    g.add(box(30, 12, 14, stone, 0, 6, 16)); // the sanctuary wing
    put(g, a.x, a.z); collide(a.x, a.z, 10, 24, 86);
  }
  /* ---- The Golden Driller: a 23 m silhouette, derrick hand at rest ---- */
  {
    const a = P(36.0825, -95.9320), gold = M(0xa87f2e, { roughness: 0.6, metalness: 0.35 });
    const g = new THREE.Group();
    g.add(box(1.6, 9, 1.8, gold, -1.6, 4.5, 0), box(1.6, 9, 1.8, gold, 1.6, 4.5, 0)); // legs
    g.add(box(4.6, 7.5, 2.4, gold, 0, 12.5, 0)); // torso
    g.add(box(7.5, 1.5, 1.6, gold, 2.2, 15.5, 0)); // the resting arm
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), gold); head.position.y = 17.8; head.castShadow = shadows; g.add(head);
    g.add(box(10, 1.2, 3, M(0x6b5a33), 6.5, 8.5, 0)); // the derrick beam his hand rests on
    put(g, a.x, a.z); collide(a.x, a.z, 6, 3, 23);
  }
  /* ---- ORU Prayer Tower: a needle and its disc, 61 m ---- */
  {
    const a = P(36.0504, -95.9548), white = M(0xe4e6e2, { roughness: 0.5 });
    const g = new THREE.Group();
    g.add(cyl(1.1, 2.6, 52, white, 0, 26, 0, 10), cyl(9, 9, 3, white, 0, 46, 0, 20), cyl(0.2, 0.9, 10, white, 0, 56, 0, 8));
    put(g, a.x, a.z); collide(a.x, a.z, 9, 9, 61);
  }
  /* ---- Keeper of the Plains, Wichita: the figure over the fork of the rivers ---- */
  {
    const a = P(37.6914, -97.3493), rock = M(0x7a6a58, { roughness: 1 }), bronze = M(0x3a3230, { roughness: 0.55, metalness: 0.5 });
    const g = new THREE.Group();
    g.add(box(9, 9, 9, rock, 0, 4.5, 0)); // the pedestal rock
    g.add(box(2.2, 6.5, 1.6, bronze, 0, 12.2, 0)); // body
    g.add(box(8.6, 1.3, 1.3, bronze, 0.8, 16.4, 0)); // raised arms
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), bronze); head.position.y = 16.6; head.castShadow = shadows; g.add(head);
    for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; g.add(cyl(1.1, 0.8, 1.4, M(0x4a4038), Math.cos(t) * 15, 0.7, Math.sin(t) * 15, 10)); } // the ring of fire bowls
    put(g, a.x, a.z); collide(a.x, a.z, 6, 6, 22);
  }
  /* ---- Arkansas River water at the Wichita confluence ---- */
  {
    const w = P(37.6880, -97.3470);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(460, 900), new THREE.MeshStandardMaterial({ color: 0x39586e, roughness: 0.18, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.name = 'ARKANSAS_RIVER_WICHITA';
    put(water, w.x, w.z, 0.4);
  }

  let seated = false;
  /** Set every piece on the real ground under it. True once all pieces have ground. */
  function seat(ground) {
    if (seated) return true;
    let all = true;
    for (const s of seats) { const y = ground(s.x, s.z); if (y === null || y === undefined) { all = false; continue; } s.obj.position.y = y + s.dy; }
    seated = all; return all;
  }
  return { group, colliders, seat, sets: EXPANSION_SETS };
}
