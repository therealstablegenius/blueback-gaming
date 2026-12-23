/* Shared vehicle models for the Blueback road games (Paseo, She Devil): coupe, fastback, suv, bike, semi, bus,
 * pickup, boat, plane, all from the motor pool (motor-pool.js), plus the space-program garage (aero-vehicles.js) by model name. Each returns a THREE.Group facing +z with userData { L, W, seat, driver, lights, kind }. */
import { dress } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { buildAero, aeroModel } from './aero-vehicles.js';
import { POOL_KINDS, solo } from './motor-pool.js';
let skins = 0; // buses and trailers take turns with the campaign banners
/** kind -> [shape, where the driver sits, where the passenger sits]. Heights put a head just under the roof. */
const SEATS = { coupe: [-0.38, 0.2, -0.2], fastback: [-0.36, 0.2, -0.2], suv: [-0.45, 0.72, 0.35], pickup: [-0.45, 0.74, 0.35], sedan: [-0.4, 0.36, 0], boat: [-0.32, 0.92, -0.98], plane: [-0.25, 1.28, 0.7], semi: [-0.5, 2.05, 6.05], bus: [-0.7, 1.2, 5.1], bike: [0, 0.7, -0.22] };
const SHAPE = { suv: 'bigsuv', semi: 'semishort', bike: 'roadster' };
/** Sit a person down: call after animateHuman. The driver reaches for the wheel, or the bars on a motorcycle. */
export function seated(human, { driving = false, bike = false } = {}) {
  const r = human.userData.rig; if (!r) return human;
  for (const L of r.legs) { L.hip.rotation.x = bike ? -1.05 : -1.4; L.knee.rotation.x = bike ? 1.5 : 1.0; L.hip.rotation.z = bike ? (L.side ?? (r.legs.indexOf(L) ? 1 : -1)) * 0.28 : 0; }
  for (const A of r.arms) { A.sh.rotation.x = driving ? -1.05 : -0.45; A.elbow.rotation.x = driving ? -0.35 : -0.9; } return human;
}
/** open: windows down, so you can see who's inside. */
export function makeVehicle(kind, color = 0x888888, trim = 0xd4a54a, { open = false, detail = true } = {}) {
  if (aeroModel(kind)) return buildAero(kind, color === 0x888888 ? undefined : color);
  const base = SHAPE[kind] || kind, g = solo(open && POOL_KINDS.includes(base + '-open') ? base + '-open' : base, color, { detail }), [x, y, z] = SEATS[kind] || SEATS.sedan, two = kind !== 'bike';
  if (kind === 'semi') dress(g, { w: 9.6, half: 1.285, y: 2.7, z: -2.6, k: skins++ }); if (kind === 'bus') dress(g, { w: 2.9, half: 1.28, y: 0.86, k: skins++ });
  Object.assign(g.userData, { kind, seat: two ? new THREE.Vector3(-x, y, z) : new THREE.Vector3(0, 0.78, -0.6), driver: new THREE.Vector3(x, y, z) });
  return g;
}
