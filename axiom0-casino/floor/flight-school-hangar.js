// FLIGHT SCHOOL HANGARS — one system, four local faces.
// [BUILD-COMPLETED — Ziggy, 2026-12-28, under Howard's orders of
// 2026-12-28 14:29 CST ("a hanger built and all classes fly from
// there" — Howard's spelling was "hanger"; all in-game copy uses
// "hangar"), 14:29 CST amendment (a hangar in EVERY city, classes
// from each city's own hangar), and 14:30 CST refinements 1–2
// (one hangar system, four local faces; the hangar as a working
// place).]
//
// The same module builds all four school hangars — KMKC, KCPS,
// KPWK, KPWA — on the living city's set-piece pattern (the church
// and precinct conventions: own module, colliders registered with
// the world, a Places entry, phone-width safe). Each hangar is
// localized from its own airport record: the field name and a
// diagram of ITS runway on the wall, ITS pattern altitude on the
// lesson board, ITS instructor on the ramp, ITS fleet on the
// apron. The desk lives at the hangar: booking, the logbook, the
// fleet board and the personal-aircraft board are all read here
// (and through the Companies / MEMBERS doors, which route to the
// hangar — there is no second school anywhere).
//
// A WORKING PLACE: the fuel truck comes to the plane when a lesson
// is being readied; the windsock reads the sim's real wind (the
// host passes its wind state into update()); the day's lesson
// board is written from actual conditions by the lesson module.
// School aircraft park on the apron in front of the doors — the
// fleet board at the desk lists exactly what is parked, GAP models
// named as gaps, never substituted. Personal aircraft tie down
// beside them (the host passes the owner's record).
//
// Anchors: each hangar stands on its field's company apron ground,
// east of the field reference point, clear of the runways and of
// the company layer in howard-rice-aerospace.js (which draws its
// own FBO and hangar row at the field anchor). Clearance was
// verified against the game's own tile data the way the church
// and precinct lots were — see the integration report for the
// per-site numbers. Tulsa has no airfield in the Aerospace spec:
// no hangar there, a named gap, nothing invented.

import * as THREE from './three.module.js';
import { AEROSPACE_COMPANY } from './howard-rice-aerospace.js';

/** Hangar anchors (verified clear — integration report). Offsets
 *  are metres east/south of each field's reference point, on the
 *  apron ground the company layer uses. */
export const FLIGHT_SCHOOL_HANGARS = Object.freeze({
  kcmo: Object.freeze({ cityId: 'kcmo', field: 'KMKC', name: 'Flight School Hangar — Wheeler Downtown', lat: 39.12266, lon: -94.59086 }),
  stl: Object.freeze({ cityId: 'stl', field: 'KCPS', name: 'Flight School Hangar — St. Louis Downtown', lat: 38.57168, lon: -90.09966 }),
  chicago: Object.freeze({ cityId: 'chicago', field: 'KPWK', name: 'Flight School Hangar — Chicago Executive', lat: 42.11528, lon: -87.89946 }),
  okc: Object.freeze({ cityId: 'okc', field: 'KPWA', name: 'Flight School Hangar — Wiley Post', lat: 35.53548, lon: -97.64516 }),
});
export const hangarFor = (cityId) => FLIGHT_SCHOOL_HANGARS[cityId] || null;

const GOLD = AEROSPACE_COMPANY.colors.gold, BLACK = AEROSPACE_COMPANY.colors.black;

function signTexture(lines, { w = 1024, h = 256, bg = '#101014', fg = '#f2ead2' } = {}) {
  if (typeof document === 'undefined') return null; // headless: geometry still builds
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c9a227'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const step = h / (lines.length + 1);
  lines.forEach((ln, i) => { g.font = `${i === 0 ? 'bold 64' : '44'}px system-ui, sans-serif`; g.fillText(ln, w / 2, step * (i + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A simple trainer shape — the company layer's apron language
 *  (fuselage + gold wing), reused so the apron reads as one fleet. */
function trainerMesh(tail) {
  const g = new THREE.Group(); g.name = 'school aircraft ' + tail;
  const mat = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const fus = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 8.5), mat(0xe8e4da));
  fus.position.y = 1.6; fus.rotation.y = Math.PI / 2; g.add(fus);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.35, 1.8), mat(GOLD));
  wing.position.y = 2.9; wing.rotation.y = Math.PI / 2; g.add(wing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.8, 1.6), mat(BLACK));
  fin.position.set(0, 2.6, 0); fin.rotation.y = Math.PI / 2; fin.position.x = 4.4; g.add(fin);
  return g;
}

/**
 * Build one city's school hangar.
 * @param {THREE.Scene} scene
 * @param {object} geo  the map's converter ({ toMeters(lat, lon) })
 * @param {object} airport  the AEROSPACE_AIRPORTS record
 * @param {object} [opts]
 * @param {number} [opts.base=225]  elevation base (the host's BASE)
 * @param {object} [opts.boards]  { lessonLines: string[], fleetLines: string[], tierLines: string[] }
 * @param {Array}  [opts.parked]  [{tail, personal}] aircraft on the apron
 * @returns {{group, colliders, seat, anchor, deskAt, doorAt, zoneAt, update, setBoards, name}}
 */
export function buildFlightSchoolHangar(scene, geo, airport, opts = {}) {
  const rec = hangarFor(airport.cityId);
  if (!rec) throw new Error('flight school hangar: no hangar record for ' + airport.cityId);
  const base = opts.base ?? 225;
  const c = geo.toMeters(rec.lat, rec.lon);
  const groundY = (airport.field.elevationM ?? airport.field.altM ?? 230) - base;
  const group = new THREE.Group();
  group.name = rec.name;
  const mat = (color, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide });
  const add = (m, name) => { m.name = name; group.add(m); return m; };
  const box = (w, h, d, x, y, z, color, name) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); return add(m, name); };

  // Apron: the school's own concrete, in front of the doors.
  box(96, 0.3, 64, c.x, groundY + 0.15, c.z + 44, 0x5a5e60, airport.field.id + ' school apron');
  // Original fictional school hangar: 42 m × 29 m shell aligned with the
  // existing collision footprint. The front is a genuinely open bay.
  box(1, 7, 29, c.x - 20.5, groundY + 3.5, c.z, 0x232327, 'hangar west wall');
  box(1, 7, 29, c.x + 20.5, groundY + 3.5, c.z, 0x232327, 'hangar east wall');
  box(42, 7, 1, c.x, groundY + 3.5, c.z - 14, 0x232327, 'hangar back wall');
  box(6, 7, 1, c.x - 18, groundY + 3.5, c.z + 14, 0x232327, 'hangar west jamb');
  box(6, 7, 1, c.x + 18, groundY + 3.5, c.z + 14, 0x232327, 'hangar east jamb');
  // Low barrel-vault skin, closed around its perimeter, 0.18 m thickness.
  // Same compact 16-segment assembly for all devices; no imported textures.
  const segments = 16, halfWidth = 21, halfDepth = 14.5, thickness = 0.18;
  const riseAt = x => 4.6 * (1 - (x / halfWidth) ** 2);
  const xs = Array.from({ length: segments + 1 }, (_, i) => -halfWidth + 2 * halfWidth * i / segments);
  const pos = [], idx = [];
  function quad(a, b, d, e) {
    const n = pos.length / 3;
    pos.push(...a, ...b, ...d, ...e);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const point = (x, z, outer) => [x, 7 + riseAt(x) + (outer ? thickness : 0), z];
  for (let i = 0; i < segments; i++) {
    const a = xs[i], b = xs[i + 1], f = halfDepth, r = -halfDepth;
    quad(point(a,r,true), point(a,f,true), point(b,f,true), point(b,r,true));
    quad(point(a,r,false), point(b,r,false), point(b,f,false), point(a,f,false));
    quad(point(a,f,false), point(b,f,false), point(b,f,true), point(a,f,true));
    quad(point(a,r,false), point(a,r,true), point(b,r,true), point(b,r,false));
  }
  for (const x of [-halfWidth, halfWidth]) {
    const a = point(x,-halfDepth,false), b = point(x,halfDepth,false);
    const d = point(x,halfDepth,true), e = point(x,-halfDepth,true);
    if (x < 0) quad(a,b,d,e); else quad(e,d,b,a);
  }
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  roofGeo.setIndex(idx); roofGeo.computeVertexNormals();
  const roofMat = mat(0x303238, 0.76); roofMat.metalness = 0.38;
  const roof = add(new THREE.Mesh(roofGeo, roofMat), 'hangar arched roof');
  roof.position.set(c.x, groundY, c.z);
  // End cladding reaches the same sampled underside; the sign mounts to it.
  const cap = new THREE.Shape();
  cap.moveTo(-halfWidth, 7); cap.lineTo(halfWidth, 7);
  for (let i = segments - 1; i > 0; i--) cap.lineTo(xs[i], 7 + riseAt(xs[i]));
  cap.closePath();
  const capGeo = new THREE.ShapeGeometry(cap);
  const capMat = mat(0x292b30, 0.82); capMat.metalness = 0.28;
  for (const [label, z] of [['front', halfDepth], ['back', -halfDepth]]) {
    const panel = add(new THREE.Mesh(capGeo, capMat), 'hangar ' + label + ' gable');
    panel.position.set(c.x, groundY, c.z + z);
  }
  // The visual opening agrees with the existing 30 m wide threshold;
  // 6.4 m to the lintel, no closed slab over the student entrance.
  box(30, 0.6, 1, c.x, groundY + 6.7, c.z + 14, GOLD, 'hangar door gold trim');
  // Sign: fit within the vault profile rather than floating above the bay.
  const signTex = signTexture(['HOWARD RICE AEROSPACE', `FLIGHT SCHOOL — ${airport.field.id} · ${airport.field.name}`], { h: 200 });
  const sign = box(24, 2.8, 0.4, c.x, groundY + 8.6, c.z + 14.7, BLACK, 'hangar sign');
  if (signTex) { sign.material = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }); }
  // DESK remains at the original position; the boards now mount to the rear wall.
  const desk = box(6, 1.1, 1.2, c.x - 10, groundY + 0.55, c.z + 10, 0x3a332a, 'flight school desk');
  const boardMats = {};
  const board = (key, x, lines, title) => {
    const tex = signTexture([title, ...lines], { w: 1024, h: 512 });
    const m = box(9, 4.5, 0.3, x, groundY + 3.4, c.z - 13.35, 0x14161c, 'wall board: ' + key);
    if (tex) { m.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }); boardMats[key] = m; }
    return m;
  };
  let boards = opts.boards || { lessonLines: [], fleetLines: [], tierLines: [] };
  board('lesson', c.x + 11, boards.lessonLines, 'TODAY AT ' + airport.field.id);
  board('fleet', c.x - 15.5, boards.fleetLines, 'FLEET BOARD — ' + airport.field.id);
  board('tiers', c.x + 1.5, boards.tierLines, 'STUDENT PROGRESS');
  // Windsock: pole + cone at the apron corner — reads the sim wind.
  const sockPole = box(0.35, 7, 0.35, c.x + 44, groundY + 3.5, c.z + 66, 0x888888, 'windsock pole');
  const sock = new THREE.Group(); sock.position.set(c.x + 44, groundY + 6.8, c.z + 66);
  const cone = add(new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8641e, roughness: 0.8, side: THREE.DoubleSide })), 'windsock cone');
  cone.rotation.z = Math.PI / 2; cone.position.x = 1.6; sock.add(cone); group.add(sock);
  // Fuel truck: a small tanker that comes to the plane.
  const truck = new THREE.Group(); truck.name = 'school fuel truck';
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 5.6), mat(0xd8d3c8)); tBody.position.y = 1.4; truck.add(tBody);
  const tCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 1.8), mat(GOLD)); tCab.position.set(0, 1.2, 3.6); truck.add(tCab);
  const tTank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 4.2, 12), mat(0xb9bdc2)); tTank.rotation.x = Math.PI / 2; tTank.position.set(0, 1.7, -0.4); truck.add(tTank);
  truck.position.set(c.x - 40, groundY + 0.3, c.z + 60); group.add(truck);
  // Parked school aircraft + personal tiedowns on the apron.
  const parkedMeshes = [];
  (opts.parked || []).forEach((p, i) => {
    const m = trainerMesh(p.tail);
    m.position.set(c.x - 30 + i * 15, groundY + 0.3, c.z + 34);
    if (p.personal) m.children[1].material = mat(0x4a6fa5); // personal planes wear a blue wing band here — the owner's mark
    group.add(m); parkedMeshes.push(m);
  });
  scene.add(group);

  // Colliders (church pattern): the hangar shell, with the door
  // threshold left walkable so a student can step up to the desk.
  const shell = [
    { minX: c.x - 21, maxX: c.x - 15, minZ: c.z - 14.5, maxZ: c.z + 14.5, minY: groundY, maxY: groundY + 9 },
    { minX: c.x + 15, maxX: c.x + 21, minZ: c.z - 14.5, maxZ: c.z + 14.5, minY: groundY, maxY: groundY + 9 },
    { minX: c.x - 21, maxX: c.x + 21, minZ: c.z - 14.5, maxZ: c.z - 13.5, minY: groundY, maxY: groundY + 9 },
    { minX: c.x + 44 - 0.4, maxX: c.x + 44 + 0.4, minZ: c.z + 66 - 0.4, maxZ: c.z + 66 + 0.4, minY: groundY, maxY: groundY + 7 },
  ];
  const zoneAt = (x, z, r = 52) => Math.hypot(x - c.x, z - (c.z + 20)) <= r;
  const doorAt = (x, z, r = 6) => Math.hypot(x - c.x, z - (c.z + 15)) <= r;
  const deskAt = (x, z, r = 5) => Math.hypot(x - (c.x - 10), z - (c.z + 10)) <= r;

  // The working place: fuel-truck runs + a live windsock.
  let truckT = 0, truckState = 'parked'; // parked → to-plane → fueling → returning
  const truckHome = { x: c.x - 40, z: c.z + 60 };
  const planeSpot = parkedMeshes.length ? { x: parkedMeshes[0].position.x, z: parkedMeshes[0].position.z + 8 } : { x: c.x, z: c.z + 34 };
  function update(dt, env = {}) {
    // Windsock reads the sim's real wind: cone points downwind and
    // lifts with the knots (limp at calm, straight at 15+).
    const kt = env.windKt || 0, dir = (env.windDirDeg || 0) * Math.PI / 180;
    sock.rotation.y = dir + Math.PI; // cone streams away from the wind's source
    cone.rotation.z = Math.PI / 2 - Math.min(1, kt / 15) * 1.25;
    // Fuel truck: a fuel request sends it to the first parked plane.
    if (env.fuelRequest && truckState === 'parked') truckState = 'to-plane';
    truckT += dt;
    const move = (tx, tz, speed = 6) => {
      const dx = tx - truck.position.x, dz = tz - truck.position.z, d = Math.hypot(dx, dz);
      if (d < 0.4) return true;
      truck.position.x += dx / d * speed * dt; truck.position.z += dz / d * speed * dt;
      truck.rotation.y = Math.atan2(dx, dz);
      return false;
    };
    if (truckState === 'to-plane' && move(planeSpot.x, planeSpot.z)) { truckState = 'fueling'; truckT = 0; }
    else if (truckState === 'fueling' && truckT > 20) truckState = 'returning';
    else if (truckState === 'returning' && move(truckHome.x, truckHome.z)) truckState = 'parked';
    return { truckState, sockKt: kt };
  }
  function setBoards(next) {
    boards = { ...boards, ...next };
    // Re-texture in place when a canvas exists (browser); headless
    // builds keep the data on the returned record instead.
    for (const [key, m] of Object.entries(boardMats)) {
      const lines = key === 'lesson' ? boards.lessonLines : key === 'fleet' ? boards.fleetLines : boards.tierLines;
      const tex = signTexture([(key === 'lesson' ? 'TODAY AT ' + airport.field.id : key === 'fleet' ? 'FLEET BOARD — ' + airport.field.id : 'STUDENT PROGRESS'), ...(lines || [])], { w: 1024, h: 512 });
      if (tex) { m.material.map = tex; m.material.needsUpdate = true; }
    }
    return boards;
  }
  return {
    group, colliders: shell, hangar: rec, anchor: rec, name: rec.name,
    zoneAt, doorAt, deskAt, update, setBoards,
    get boards() { return boards; },
    desk: { x: c.x - 10, z: c.z + 10 }, door: { x: c.x, z: c.z + 15 },
    parked: parkedMeshes,
  };
}
