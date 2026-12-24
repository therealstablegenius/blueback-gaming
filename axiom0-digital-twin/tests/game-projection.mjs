// Test copy of the map's flat projection (makeGeodesic in axiom0-casino/floor/truth-ave-core.js), so this folder stands
// alone. test-digital-twin.mjs in the main repository checks that the two agree.
const A = 6378137, E2 = 0.00669437999014, R = Math.PI / 180;
export function makeGeodesic(o) {
  const s = Math.sin(o.lat * R), d = Math.sqrt(1 - E2 * s * s), N = A / d, M = A * (1 - E2) / d ** 3, c = Math.cos(o.lat * R);
  return { N, M, toMeters: (lat, lon) => ({ x: (lon - o.lon) * R * N * c, z: -(lat - o.lat) * R * M }), toLatLon: (x, z) => ({ lat: o.lat - z / M / R, lon: o.lon + x / (N * c) / R }) };
}
