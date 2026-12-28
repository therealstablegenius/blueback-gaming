// HOWARD RICE AEROSPACE — the aerospace company of the living map.
// Howard's order, 2026-12-27: an aerospace company with an airport in
// every major city, where people can take pilot lessons on the
// 1,000-voice flight-training setup. Company named by Howard
// 2026-12-27: "Howard Rice Aerospace."
//
// One company, four fields. Kansas City's field is the one the world
// already carries — KMKC Wheeler Downtown, with its FAA-sourced runway
// scenery in kmkc-airport.js (REUSED, not duplicated) and the Discovery
// Flight school already based there. The other three fields are real
// general-aviation airports in their cities, recorded here from their
// published public records (AirNav/FAA data as commonly published;
// source precision is not a survey verification — the same honesty
// label kmkc-airport.js carries). Chicago and Oklahoma City placements
// land with those cities' map builds; St. Louis places against the
// live STL conventions now.
//
// Branding: black-and-gold, the house palette of the Truth fleet.
// Instructors are citizens of each city (semi-soul process: statistical
// citizens, named ones wake on talk — never claimed as sentience).
// Play credits only; lesson booking surfaces through the Chamber /
// SimKit catalog conventions with sales gated (no pricing anywhere
// in this module, by design).
import * as THREE from './three.module.js';
import { KMKC, RUNWAYS as KMKC_RUNWAYS } from './kmkc-airport.js';

export const AEROSPACE_COMPANY = Object.freeze({
  id: 'howard-rice-aerospace',
  name: 'Howard Rice Aerospace',
  tagline: 'Learn to fly where you live.',
  founded: 'in-world, 2026',
  colors: Object.freeze({ black: 0x0b0b0d, gold: 0xc9a227, cream: 0xf2ead2 }),
  hq: 'KMKC — Wheeler Downtown Airport, Kansas City',
  note: 'Fictional in-world company. Its flight school is a simulator; no real flight instruction is given or implied.',
});

/**
 * THE FLEET — Howard's spec, 2026-12-27: "10 of every Cessna and 10
 * of every Cirrus" at his airports. Scoped honestly to the company's
 * training/rental lineup below (the full historical Cessna and
 * Cirrus catalogues run to hundreds of types and are NOT claimed):
 * five Cessna models and four Cirrus models, ten airframes each —
 * 90 airframes — distributed KC 3 / STL 2 / CHI 3 / OKC 2 per model.
 * `rig` names the JetCore flight model that flies the type in the
 * sim today, or GAP where no flight-model asset exists yet — a gap
 * is named, never silently substituted.
 */
export const FLEET_MODELS = Object.freeze([
  Object.freeze({ make: 'Cessna', model: '152', role: 'primary trainer', rig: 'GAP — no 152 flight model in inventory (Skylark 172 is the nearest rig; not substituted)' }),
  Object.freeze({ make: 'Cessna', model: '172 Skyhawk', role: 'primary trainer', rig: 'skylark (JetCore SKYLARK 172 — the Discovery Flight trainer)' }),
  Object.freeze({ make: 'Cessna', model: '182 Skylane', role: 'advanced trainer / rental', rig: 'GAP — no 182 flight model in inventory' }),
  Object.freeze({ make: 'Cessna', model: '206 Stationair', role: 'utility / rental', rig: 'GAP — no 206 flight model in inventory' }),
  Object.freeze({ make: 'Cessna', model: '208 Caravan', role: 'turboprop utility', rig: 'PARTIAL — JetCore MULE 100 is the same class (turboprop utility) under a house name; not a Caravan model' }),
  Object.freeze({ make: 'Cirrus', model: 'SR20', role: 'advanced trainer', rig: 'GAP — no SR20 flight model in inventory' }),
  Object.freeze({ make: 'Cirrus', model: 'SR22', role: 'advanced trainer / rental', rig: 'GAP — no SR22 flight model in inventory' }),
  Object.freeze({ make: 'Cirrus', model: 'SR22T', role: 'turbo rental', rig: 'GAP — no SR22T flight model in inventory' }),
  Object.freeze({ make: 'Cirrus', model: 'Vision Jet SF50', role: 'personal jet', rig: 'sj50 (JetCore STRATUS SJ50 — single-engine personal jet with CAPS, the SF50-class rig)' }),
]);
export const FLEET_DISTRIBUTION = Object.freeze({ kcmo: 3, stl: 2, chicago: 3, okc: 2 }); // per model — sums to Howard's 10
/** Full airframe roster: 9 models × 10 = 90 airframes, serials 1–10
 *  per model in distribution order (KC 1–3, STL 4–5, CHI 6–8, OKC 9–10). */
export const FLEET_ROSTER = Object.freeze(FLEET_MODELS.flatMap((m, mi) => {
  let serial = 0;
  return Object.entries(FLEET_DISTRIBUTION).flatMap(([cityId, n]) =>
    Array.from({ length: n }, () => Object.freeze({
      tail: `N${mi + 1}${String(++serial).padStart(2, '0')}HR`,
      make: m.make, model: m.model, home: cityId, rig: m.rig,
    })));
}));
export const fleetAt = (cityId) => FLEET_ROSTER.filter(f => f.home === cityId);

const ft = (v) => v * 0.3048;
/** lat/lon helper in the kmkc-airport.js style: degrees + minutes. */
const P = (latD, latM, lonD, lonM, elevFt) => ({ lat: latD + latM / 60, lon: -(lonD + lonM / 60), altM: ft(elevFt) });

export const AEROSPACE_AIRPORTS = Object.freeze([
  Object.freeze({
    city: 'Kansas City', cityId: 'kcmo', status: 'live',
    field: Object.freeze({ ...KMKC, id: 'KMKC', name: 'Wheeler Downtown Airport', elevationFt: 757 }),
    runways: KMKC_RUNWAYS, // the live module's own record — reused verbatim
    fleet: Object.freeze(['skylark', 'skylark', 'skylark', 'mule', 'sj50', 'redtail', 'longbow']),
    instructors: Object.freeze([
      Object.freeze({ id: 'citizen:kmkc-discovery-pilot', role: 'chief pilot (citizen)', note: 'the Discovery Flight pilot the floor already carries' }),
      Object.freeze({ id: 'citizen:kmkc-cfi-2', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
      Object.freeze({ id: 'citizen:kmkc-cfi-3', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
    ]),
  }),
  Object.freeze({
    city: 'St. Louis', cityId: 'stl', status: 'live-map',
    field: Object.freeze({ id: 'KCPS', name: 'St. Louis Downtown Airport (Cahokia)', lat: 38.5706, lon: -90.1017, elevationFt: 413, elevationM: ft(413) }),
    runways: Object.freeze([
      Object.freeze({ id: '12L/30R', lengthM: ft(7003), widthM: ft(100), surface: 'asphalt', a: P(38, 34.674, 90, 6.750, 413), b: P(38, 33.798, 90, 5.454, 413) }),
      Object.freeze({ id: '12R/30L', lengthM: ft(3800), widthM: ft(75), surface: 'asphalt', a: P(38, 34.500, 90, 6.420, 413), b: P(38, 34.026, 90, 5.694, 413) }),
    ]),
    fleet: Object.freeze(['skylark', 'skylark', 'skylark', 'mule', 'sj50']),
    instructors: Object.freeze([
      Object.freeze({ id: 'citizen:kcps-cfi-1', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
      Object.freeze({ id: 'citizen:kcps-cfi-2', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
    ]),
  }),
  Object.freeze({
    city: 'Chicago', cityId: 'chicago', status: 'lands-with-city-build',
    field: Object.freeze({ id: 'KPWK', name: 'Chicago Executive Airport (Wheeling)', lat: 42.1142, lon: -87.9015, elevationFt: 647, elevationM: ft(647) }),
    runways: Object.freeze([
      Object.freeze({ id: '16/34', lengthM: ft(5001), widthM: ft(75), surface: 'asphalt', a: P(42, 7.284, 87, 54.258, 647), b: P(42, 6.420, 87, 53.922, 647) }),
      Object.freeze({ id: '12/30', lengthM: ft(4415), widthM: ft(75), surface: 'asphalt', a: P(42, 7.080, 87, 54.720, 641), b: P(42, 6.636, 87, 53.640, 647) }),
    ]),
    fleet: Object.freeze(['skylark', 'skylark', 'skylark', 'skylark', 'mule', 'sj50', 'longbow']),
    instructors: Object.freeze([
      Object.freeze({ id: 'citizen:kpwk-cfi-1', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
      Object.freeze({ id: 'citizen:kpwk-cfi-2', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
      Object.freeze({ id: 'citizen:kpwk-cfi-3', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
    ]),
  }),
  Object.freeze({
    city: 'Oklahoma City', cityId: 'okc', status: 'lands-with-city-build',
    field: Object.freeze({ id: 'KPWA', name: 'Wiley Post Airport', lat: 35.5344, lon: -97.6472, elevationFt: 1299, elevationM: ft(1299) }),
    runways: Object.freeze([
      Object.freeze({ id: '17L/35R', lengthM: ft(7198), widthM: ft(150), surface: 'concrete', a: P(35, 32.652, 97, 38.916, 1299), b: P(35, 31.476, 97, 38.748, 1299) }),
      Object.freeze({ id: '17R/35L', lengthM: ft(5002), widthM: ft(75), surface: 'asphalt', a: P(35, 32.574, 97, 38.628, 1294), b: P(35, 31.692, 97, 38.484, 1299) }),
    ]),
    fleet: Object.freeze(['skylark', 'skylark', 'skylark', 'mule', 'redtail']),
    instructors: Object.freeze([
      Object.freeze({ id: 'citizen:kpwa-cfi-1', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
      Object.freeze({ id: 'citizen:kpwa-cfi-2', role: 'flight instructor (citizen)', note: 'semi-soul roster, wakes on talk' }),
    ]),
  }),
]);

export const airportByCity = (cityId) => AEROSPACE_AIRPORTS.find(a => a.cityId === cityId) || null;
export const airportByField = (icao) => AEROSPACE_AIRPORTS.find(a => a.field.id === icao) || null;
/** Company fleet summary from Howard's roster spec (FLEET_ROSTER). */
export function companyFleet() {
  const byModel = {}, byCity = {};
  for (const f of FLEET_ROSTER) {
    const k = `${f.make} ${f.model}`;
    byModel[k] = (byModel[k] || 0) + 1;
    byCity[f.home] = (byCity[f.home] || 0) + 1;
  }
  return { total: FLEET_ROSTER.length, byModel, byCity };
}

/**
 * Build one company airport's scenery in a KC-3D-style scene, following
 * the kmkc-airport.js pattern: runway quads from published endpoint
 * elevations (terrain untouched), plus the company layer KMKC never
 * had — taxiway strip, apron, hangar row, FBO/terminal, and a
 * black-and-gold company sign. `geo` is the map's own converter
 * ({ toMeters(lat, lon) -> {x, z} }); `base` is its elevation base.
 * KMKC itself is NOT rebuilt here — kc-3d already adds kmkc-airport's
 * scenery; for KMKC this builder adds only the company layer (FBO,
 * hangars, sign, parked trainers) so nothing doubles up.
 */
export function companyAirportScenery(scene, geo, base, airport, { fullField = true } = {}) {
  const C = AEROSPACE_COMPANY.colors;
  const group = new THREE.Group();
  group.name = `${airport.field.id} — Howard Rice Aerospace (in-world scenery, not navigation)`;
  const mat = (color, rough = 0.95) => new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide });
  const surfMat = (s) => mat(s === 'concrete' ? 0x777a7b : 0x404449);
  const add = (mesh, name) => { mesh.name = name; group.add(mesh); return mesh; };

  if (fullField) {
    for (const r of airport.runways) {
      const a = geo.toMeters(r.a.lat, r.a.lon), b = geo.toMeters(r.b.lat, r.b.lon);
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const ox = -(b.z - a.z) / len * r.widthM / 2, oz = (b.x - a.x) / len * r.widthM / 2;
      const ay = r.a.altM - base + 0.25, by = r.b.altM - base + 0.25;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([
        a.x + ox, ay, a.z + oz, a.x - ox, ay, a.z - oz, b.x + ox, by, b.z + oz, b.x - ox, by, b.z - oz], 3));
      g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals();
      add(new THREE.Mesh(g, surfMat(r.surface)), 'Runway ' + r.id);
    }
  }
  // Anchor the company layer at the field reference point.
  const c = geo.toMeters(airport.field.lat, airport.field.lon);
  const cy = (airport.field.elevationM ?? airport.field.altM ?? 0) - base;
  const box = (w, h, d, x, y, z, color, name) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, 0.85));
    m.position.set(x, y, z); return add(m, name);
  };
  // Apron + taxiway connector (offset east of field centre, clear of runways' midpoint).
  box(190, 0.3, 90, c.x + 150, cy + 0.3, c.z, 0x555a5e, airport.field.id + ' apron');
  box(120, 0.3, 14, c.x + 60, cy + 0.3, c.z, 0x4a4e52, airport.field.id + ' taxiway');
  // FBO / flight-school terminal with a gold roof band.
  box(46, 9, 22, c.x + 150, cy + 4.5, c.z - 62, 0x1c1c20, airport.field.id + ' Howard Rice Aerospace FBO & Flight School');
  box(47, 1.2, 23, c.x + 150, cy + 9.4, c.z - 62, C.gold, airport.field.id + ' FBO gold band');
  // Hangar row — three hangars, black with gold doors.
  for (let i = 0; i < 3; i++) {
    const hx = c.x + 96 + i * 54;
    box(44, 10, 30, hx, cy + 5, c.z + 62, 0x17171a, `${airport.field.id} hangar ${i + 1}`);
    box(38, 7.5, 0.6, hx, cy + 3.75, c.z + 46.8, C.gold, `${airport.field.id} hangar ${i + 1} door`);
  }
  // Company sign pylon at the FBO.
  box(2, 12, 2, c.x + 118, cy + 6, c.z - 62, C.black, airport.field.id + ' sign pylon');
  box(20, 4, 1, c.x + 118, cy + 13, c.z - 62, C.gold, 'HOWARD RICE AEROSPACE — ' + airport.field.id);
  // Parked trainers on the apron: one simple low-poly trainer shape per
  // Cessna 172 on this field's Howard Rice Aerospace roster (fuselage +
  // wing, company gold stripe).
  const trainers = fleetAt(airport.cityId).filter(f => f.model === '172 Skyhawk').length;
  for (let i = 0; i < trainers; i++) {
    const px = c.x + 92 + i * 30, pz = c.z + 6;
    const fus = box(2.2, 2.2, 8.5, px, cy + 1.6, pz, 0xe8e4da, `${airport.field.id} trainer ${i + 1} fuselage`);
    fus.rotation.y = Math.PI / 2;
    const wing = box(11, 0.35, 1.8, px, cy + 2.9, pz, C.gold, `${airport.field.id} trainer ${i + 1} wing`);
    wing.rotation.y = Math.PI / 2;
  }
  scene.add(group);
  return group;
}
