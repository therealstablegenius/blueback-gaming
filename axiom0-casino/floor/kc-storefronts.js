/**
 * Truth Ave v2 kit — Kansas City storefronts on the real arterials.
 * The 18th & Vine row (Gem Theater, American Jazz Museum, Arthur Bryant's, Ruby Jean's) and the Northeast
 * markets on Independence Ave (Hilaal Halal, El Mercado Fresco, United Market). Brand use approved by Howard.
 *
 * reserveStorefronts(atlas) runs BEFORE the city is built: each lot goes into atlas.keepClear so OpenStreetMap or
 * the offline block grid leaves it empty. placeStorefronts(atlas, scene, addCollider) runs after: a lot that a
 * landmark collider or a local street ended up crossing is skipped, the rest load their GLB, face the street and
 * get a solid collider for the building body (the awning over the sidewalk stays walkable). If a model can't load,
 * its lot simply stays an empty lot — no invisible walls.
 */
import { landmark } from './kc-kit.js';
import { HowardShift } from './howard-shift.js';
import { ARTERIALS } from './truth-ave-atlas.js';

const ROAD = (name) => ARTERIALS.find((r) => r.name.startsWith(name));
// file, arterial, lon along the road, side ('N' | 'S'), footprint [width along road, depth, front edge z, height]
export const STOREFRONTS = Object.freeze([
  { file: 'gem_theatre', road: 'E 18TH ST', lon: -94.5628, side: 'N', size: [17.7, 12.6, 7.0, 8] },
  { file: 'jazz_museum_district', road: 'E 18TH ST', lon: -94.5628, side: 'S', size: [17.7, 12.6, 7.0, 8] },
  { file: 'ruby_jeans_juicery', road: 'E 18TH ST', lon: -94.5603, side: 'S', size: [14.7, 13.4, 8.3, 4.7] },
  { file: 'arthur_bryants', road: 'E 18TH ST', lon: -94.5579, side: 'N', size: [17.7, 11.6, 6.5, 4.7] },
  { file: 'hilaal_halal_market', road: 'INDEPENDENCE AVE', lon: -94.5602, side: 'N', size: [13.7, 11.6, 6.5, 4.7] },
  { file: 'mercado_fresco', road: 'INDEPENDENCE AVE', lon: -94.5640, side: 'S', size: [17.7, 13.6, 7.5, 4.7] },
  { file: 'united_market', road: 'INDEPENDENCE AVE', lon: -94.5505, side: 'N', size: [23.7, 14.6, 8.0, 4.7] },
]);
const SIDEWALK = 3.6, AWNING = 1.5;

function lotFor(atlas, s) {
  const road = ROAD(s.road); if (!road) return null;
  const c = atlas.latLonToMeters(road.lat1, s.lon);
  const lane = atlas.kcMap?.lanes.find(l => l.name === s.road);
  if (lane) c.z = lane.sample(c.x, 0).z;
  const n = s.side === 'N' ? -1 : 1;            // outward normal in z (north is -z)
  const [w, d, front] = s.size, near = road.width / 2 + SIDEWALK;
  const z0 = c.z + n * near, z1 = c.z + n * (near + d + 1);
  return {
    s, x: c.x, roadZ: c.z, n, near,
    rect: { minX: c.x - w / 2 - 1, maxX: c.x + w / 2 + 1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) },
    body: { minX: c.x - w / 2, maxX: c.x + w / 2, minZ: Math.min(c.z + n * (near + AWNING), c.z + n * (near + d)), maxZ: Math.max(c.z + n * (near + AWNING), c.z + n * (near + d)), maxY: s.size[3], tag: 'KC_STOREFRONT:' + s.file },
    originZ: c.z + n * (near + front), rotY: s.side === 'N' ? 0 : Math.PI,
  };
}

export function reserveStorefronts(atlas) {
  const lots = [];
  for (const s of STOREFRONTS) { const lot = lotFor(atlas, s); if (lot) { atlas.keepClear.push(lot.rect); lots.push(lot); } }
  return lots;
}

const overlaps = (a, b) => a.maxX > b.minX && a.minX < b.maxX && a.maxZ > b.minZ && a.minZ < b.maxZ;
function segHitsRect(r, x1, z1, x2, z2, pad) {
  const minX = r.minX - pad, maxX = r.maxX + pad, minZ = r.minZ - pad, maxZ = r.maxZ + pad;
  let t0 = 0, t1 = 1; const dx = x2 - x1, dz = z2 - z1;
  for (const [p, q] of [[-dx, x1 - minX], [dx, maxX - x1], [-dz, z1 - minZ], [dz, maxZ - z1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

/** Returns the lots that were placed (each resolves its model asynchronously). */
export function placeStorefronts(atlas, scene, lots, addCollider) {
  const placed = [];
  for (const lot of lots) {
    if (atlas.colliders.some((c) => c.tag !== lot.body.tag && overlaps(c, lot.body))) continue;
    if (atlas.roadSegments.some((r) => !r.arterial && segHitsRect(lot.body, r.x1, r.z1, r.x2, r.z2, r.width / 2))) continue;
    placed.push(lot);
    lot.ready = landmark(lot.s.file).then((m) => {
      if (!m) return false;
      m.position.set(lot.x, 0, lot.originZ); m.rotation.y = lot.rotY; m.updateMatrixWorld(true);
      m.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); o.receiveShadow = true; } });
      scene.add(m); lot.mesh = m;
      atlas.colliders.push(lot.body); addCollider(lot.body);
      return true;
    }).catch(() => false);
  }
  return placed;
}

/**
 * Howard is the only employee in every store. There is one of him, so he stands at the door of whichever store you walk
 * up to, and he is never seen changing doors. When he wakes up to hunt you, nobody is minding any of them.
 */
export class StoreClerk {
  constructor(scene, lots, { build, say }) {
    this.lots = lots; this.say = say; this.shift = new HowardShift(lots.map((l) => ({ x: l.x + Math.min(3.2, l.s.size[0] * 0.2), z: l.roadZ + l.n * (l.near + 0.7), n: l.n })), { reach: 13, far: 42 });
    this.man = build(); const h = this.man.userData.howard; if (h) { h.halo.visible = h.aura.visible = false; h.glow.intensity = 0; } this.man.visible = false; scene.add(this.man); this.met = 0; this.last = -1; this.quiet = 0;
  }
  update(dt, eye, away) {
    const S = this.shift.stations; this.quiet -= dt; if (!S.some((q) => Math.hypot(q.x - eye.x, q.z - eye.z) < 60)) { this.man.visible = false; return; }
    const o = this.shift.update(dt, eye, away), q = S[o.at]; this.man.visible = !!q && o.up > 0.98; if (!q) { const near = S.findIndex((v) => Math.hypot(v.x - eye.x, v.z - eye.z) < 5); if (away && near >= 0 && this.quiet < 0) { this.quiet = 25; this.say('The door is propped open. Nobody is minding the store. He is out looking for you.'); } return; }
    this.man.position.set(q.x, 0, q.z); this.man.rotation.y = Math.atan2(eye.x - q.x, eye.z - q.z);
    if (Math.hypot(q.x - eye.x, q.z - eye.z) < 5 && (this.last !== o.at || this.quiet < 0)) { if (this.last !== o.at) this.met++; this.last = o.at; this.quiet = 40; this.say('HOWARD: ' + CLERK[Math.min(CLERK.length - 1, this.met - 1)]); }
  }
}
export const CLERK = Object.freeze(['Come on in. I just opened.', 'Same clerk. I walk fast.', 'You were going to ask if I have a brother. No.', 'Everybody on this street comes to me for something. Now you do.', 'You keep checking the other doors. I was at the other doors.', 'Nobody else works here. Nobody else ever applied.', 'You live here now too. You just haven\u2019t picked a house.']);
