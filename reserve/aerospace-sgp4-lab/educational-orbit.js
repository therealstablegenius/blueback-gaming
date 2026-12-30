// Original Blueback reserve adapter. No tracking feeds, actual satellites, terrain, or geography.
import { json2satrec } from './vendor/satellite-js/io.js';
import { sgp4 } from './vendor/satellite-js/propagation/sgp4.js';
const TAU = 2 * Math.PI, DEG = Math.PI / 180, MU = 398600.8; // WGS-72, km^3/s^2
const EPOCH = '2026-01-01T00:00:00.000Z'; // arbitrary authored simulation clock, not observation
export const MAX_ELAPSED_SECONDS = 48 * 3600;
export const PRESETS = Object.freeze({
  low: Object.freeze({ label: 'Fictional low-orbit classroom vehicle', meanMotion: 14.7, e: .002, i: 35, node: 25, arg: 10, mean: 30 }),
  high: Object.freeze({ label: 'Fictional high-orbit classroom vehicle', meanMotion: 1.1, e: .03, i: 12, node: 70, arg: 40, mean: 20 }),
});
function preset(id) {
  if (typeof id !== 'string' || !Object.hasOwn(PRESETS, id)) throw new RangeError('Unknown fictional preset');
  return PRESETS[id];
}
function validateTime(seconds) {
  if (!Number.isFinite(seconds) || Math.abs(seconds) > MAX_ELAPSED_SECONDS) throw new RangeError('Elapsed seconds must be finite and within ±48 h');
}
function makeRecord(p) {
  return json2satrec({ NORAD_CAT_ID: '0', EPOCH, MEAN_MOTION: p.meanMotion, ECCENTRICITY: p.e,
    INCLINATION: p.i, RA_OF_ASC_NODE: p.node, ARG_OF_PERICENTER: p.arg, MEAN_ANOMALY: p.mean,
    BSTAR: 0, MEAN_MOTION_DOT: 0, MEAN_MOTION_DDOT: 0 });
}
function toSI(v) {
  if (!v || ![v.x,v.y,v.z].every(Number.isFinite)) throw new Error('Nonfinite orbital state');
  return { x: v.x * 1000, y: v.y * 1000, z: v.z * 1000 };
}
/** Closed authored catalog; no TLE/OMM ingestion API. Returned position in m, velocity in m/s, TEME inertial frame. */
export function createEducationalOrbit(id) {
  const p = preset(id), initial = Object.freeze(makeRecord(p));
  if (initial.error) throw new Error('Cannot initialize authored preset');
  return Object.freeze({
    id, periodSeconds: 86400 / p.meanMotion, method: initial.method,
    sample(seconds) {
      validateTime(seconds);
      // Upstream mutates per-call fields. A fresh scalar record prevents seek-order contamination.
      const record = { ...initial };
      const result = sgp4(record, seconds / 60);
      if (!result || record.error) throw new Error('SGP4 propagation failed');
      return { frame: 'TEME', elapsedSeconds: seconds, positionM: toSI(result.position), velocityMps: toSI(result.velocity) };
    },
  });
}
/** Original independently implemented two-body baseline: same authored mean elements, not a truth reference. */
export function twoBodyReference(id, seconds) {
  const p = preset(id); validateTime(seconds);
  const n = p.meanMotion * TAU / 86400, a = Math.cbrt(MU / (n * n));
  const M = p.mean * DEG + n * seconds;
  let E = M;
  for (let k = 0; k < 12; k++) E -= (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));
  const x = a * (Math.cos(E) - p.e), y = a * Math.sqrt(1 - p.e ** 2) * Math.sin(E);
  const O = p.node * DEG, w = p.arg * DEG, i = p.i * DEG, u = x * Math.cos(w) - y * Math.sin(w), v = x * Math.sin(w) + y * Math.cos(w);
  return { x: 1000 * (u * Math.cos(O) - v * Math.cos(i) * Math.sin(O)),
    y: 1000 * (u * Math.sin(O) + v * Math.cos(i) * Math.cos(O)), z: 1000 * v * Math.sin(i) };
}
