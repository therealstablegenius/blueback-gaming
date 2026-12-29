// Blueback original educational solar lighting adapter, no runtime game integration.
// Direction points FROM the scene point TOWARD the geometric centre of the Sun.
// Frame: +X east, +Y up, +Z south. This is a right-handed Three.js local frame.
// Longitude is degrees east; UTC milliseconds only; no refraction, EOP, terrain or penumbra.
// Use a fixed educational date or explicitly supplied UTC instant, never an implicit live clock.
import { getPosition } from './vendor/solar-position.mjs';

const RAD = Math.PI / 180;
const START = Date.UTC(2000, 0, 1);
const LIMIT = Date.UTC(2051, 0, 1);
function range(value, low, high, label) {
  if (!Number.isFinite(value) || value < low || value > high) throw new RangeError(label);
  return value;
}
function instant(ms) {
  if (!Number.isSafeInteger(ms) || ms < START || ms >= LIMIT) throw new RangeError('UTC milliseconds: 2000–2050 only');
  return new Date(ms);
}
function wrapDegrees(deg) { return ((deg % 360) + 360) % 360; }

// SunCalc 1.9.0 azimuth radians are south-origin, positive toward west.
// Convert to clockwise north-origin degrees, and retain geometric elevation.
export function localSun(utcMs, latitudeDeg, longitudeDeg) {
  const date = instant(utcMs);
  range(latitudeDeg, -90, 90, 'latitude degrees');
  range(longitudeDeg, -180, 180, 'longitude east degrees');
  const s = getPosition(date, latitudeDeg, longitudeDeg);
  const a = s.azimuth + Math.PI, h = s.altitude;
  const ch = Math.cos(h);
  return {
    x: ch * Math.sin(a),
    y: Math.sin(h),
    z: -ch * Math.cos(a),
    altitudeDeg: h / RAD,
    azimuthDeg: wrapDegrees(a / RAD),
    aboveGeometricHorizon: h > 0
  };
}

// Earth-fixed Cartesian axes: X at equator/Greenwich, Y at equator/90°E,
// Z at the north pole. Direction only, NOT an ephemeris or real navigation solution.
export function earthFixedSun(utcMs) {
  const s = localSun(utcMs, 0, 0);
  return { x: s.y, y: s.x, z: -s.z };
}

// Convert an ECEF direction to a local Three.js frame; no translation or scale.
export function fixedDirectionToLocal(direction, latitudeDeg, longitudeDeg) {
  range(latitudeDeg, -90, 90, 'latitude degrees');
  range(longitudeDeg, -180, 180, 'longitude east degrees');
  const d = unit(direction);
  const p = latitudeDeg * RAD, l = longitudeDeg * RAD;
  const cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l), sl = Math.sin(l);
  return {
    x: -sl * d.x + cl * d.y,
    y: cp * cl * d.x + cp * sl * d.y + sp * d.z,
    z: sp * cl * d.x + sp * sl * d.y - cp * d.z
  };
}

function unit(v) {
  if (!v || ![v.x, v.y, v.z].every(Number.isFinite)) throw new TypeError('finite vector required');
  const max = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
  if (max === 0) throw new RangeError('nonzero vector required');
  const x = v.x / max, y = v.y / max, z = v.z / max;
  const len = Math.hypot(x, y, z);
  return { x: x / len, y: y / len, z: z / len };
}

// Idealized direct-beam cosine factor, in [0,1]; not watts, atmosphere,
// photovoltaic output, scene shadows, eclipses or total illumination.
export function directBeamFactor(normal, sunDirection) {
  const n = unit(normal), s = unit(sunDirection);
  return Math.min(1, Math.max(0, n.x * s.x + n.y * s.y + n.z * s.z));
}

// Ground-scene convenience: the ideal unobstructed geometric horizon gates
// direct sunlight. This is intentionally separate from off-world surfaces.
export function groundBeamFactor(normal, sunDirectionLocal) {
  const s = unit(sunDirectionLocal);
  // Validate normal even when direct sunlight is blocked.
  const n = unit(normal);
  return s.y > 0 ? directBeamFactor(n, s) : 0;
}
