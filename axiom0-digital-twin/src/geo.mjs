// WGS84 geodesy and a local tangent frame. X is east, Y is up, Z is south, in metres.
// Heights are ellipsoidal metres. A height that was not supplied stays null; it is never replaced with 0.
const A = 6378137, F = 1 / 298.257223563, B = A * (1 - F), E2 = F * (2 - F), RAD = Math.PI / 180;
export const WGS84 = Object.freeze({ a: A, f: F, b: B, e2: E2 });

const known = (v) => v !== null && v !== undefined;
function checkLonLat(lon, lat) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) throw new RangeError('Position must be [longitude, latitude] in degrees');
}

export function geodeticToECEF([lon, lat, h]) {
  checkLonLat(lon, lat);
  if (!Number.isFinite(h)) throw new RangeError('ECEF needs a known ellipsoidal height');
  const s = Math.sin(lat * RAD), c = Math.cos(lat * RAD), n = A / Math.sqrt(1 - E2 * s * s);
  return [(n + h) * c * Math.cos(lon * RAD), (n + h) * c * Math.sin(lon * RAD), (n * (1 - E2) + h) * s];
}

export function ecefToGeodetic([x, y, z]) {
  if (![x, y, z].every(Number.isFinite)) throw new RangeError('ECEF coordinates must be finite');
  const p = Math.hypot(x, y); let lat = Math.atan2(z, p * (1 - E2)), h = 0;
  for (let i = 0; i < 12; i++) {
    const s = Math.sin(lat), n = A / Math.sqrt(1 - E2 * s * s);
    h = p * Math.cos(lat) + z * s - A * Math.sqrt(1 - E2 * s * s);
    const next = Math.atan2(z, p * (1 - E2 * n / (n + h)));
    const done = Math.abs(next - lat) < 1e-15; lat = next; if (done) break;
  }
  return [Math.atan2(y, x) / RAD, lat / RAD, h];
}

export class LocalFrame {
  /** @param origin [longitude, latitude, ellipsoidal height in metres]. All three are required. */
  constructor(origin) {
    if (!Array.isArray(origin) || origin.length !== 3) throw new TypeError('LocalFrame needs [longitude, latitude, ellipsoidalHeightMetres]');
    this.originECEF = geodeticToECEF(origin); this.origin = Object.freeze([...origin]);
    const [lon, lat] = origin, sl = Math.sin(lon * RAD), cl = Math.cos(lon * RAD), sp = Math.sin(lat * RAD), cp = Math.cos(lat * RAD);
    this.east = [-sl, cl, 0]; this.up = [cp * cl, cp * sl, sp]; this.south = [sp * cl, sp * sl, -cp];
    Object.freeze(this);
  }
  /**
   * Geodetic to local. Without a height, x and z are worked out at the origin's height and y is null.
   * (100 m of height error moves x or z by under 1 m at 60 km from the origin.)
   */
  toLocal([lon, lat, h]) {
    const has = known(h), p = geodeticToECEF([lon, lat, has ? h : this.origin[2]]), d = p.map((v, i) => v - this.originECEF[i]);
    const dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    return { x: dot(this.east), y: has ? dot(this.up) : null, z: dot(this.south) };
  }
  /** Local to geodetic. All three coordinates must be known. */
  toGeodetic({ x, y, z }) {
    if (![x, y, z].every(Number.isFinite)) throw new RangeError('A local position needs known x, y and z');
    return ecefToGeodetic(this.originECEF.map((o, i) => o + this.east[i] * x + this.up[i] * y + this.south[i] * z));
  }
}

/**
 * Regular terrain grid. values run west to east, then north to south. Heights must already be local
 * ENU metres; vertical datum conversion happens before the data gets here.
 * sample() returns null outside the grid or when any corner it needs is missing.
 */
export function terrainGrid({ units, originX, originZ, spacing, columns, rows, values, noData = null } = {}) {
  if (units !== 'LOCAL_ENU_METERS') throw new TypeError("Terrain units must be 'LOCAL_ENU_METERS'");
  if (![originX, originZ, spacing].every(Number.isFinite) || spacing <= 0) throw new RangeError('Terrain origin and spacing must be finite, with spacing above 0');
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 2 || rows < 2) throw new RangeError('Terrain needs at least 2 columns and 2 rows');
  if (!values || values.length !== columns * rows) throw new RangeError('Terrain values must have columns x rows entries');
  const v = Array.from(values, (n) => (Number.isFinite(n) && n !== noData ? n : null));
  return Object.freeze({
    units,
    sample(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
      const u = (x - originX) / spacing, w = (z - originZ) / spacing;
      if (u < 0 || w < 0 || u > columns - 1 || w > rows - 1) return null;
      const i = Math.min(columns - 2, Math.floor(u)), j = Math.min(rows - 2, Math.floor(w)), a = u - i, b = w - j;
      let sum = 0;
      for (const [di, dj, k] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) {
        if (k === 0) continue; const q = v[(j + dj) * columns + i + di]; if (q === null) return null; sum += q * k;
      }
      return sum;
    },
  });
}
