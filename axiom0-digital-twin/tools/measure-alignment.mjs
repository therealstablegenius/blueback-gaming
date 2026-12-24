// Prints how far the game map's flat projection is from WGS84 local east/south coordinates across the map area.
import { LocalFrame, gameFrame } from '../src/index.mjs';
import { makeGeodesic } from '../tests/game-projection.mjs';
const A = { lat: 39.1068, lon: -94.5558 }, G = { lat0: 38.82, lon0: -94.784, dLat: 0.004, dLon: 0.005, rows: 145, cols: 88 }, N = -32.535;
const geo = makeGeodesic(A), c = gameFrame(geo, new LocalFrame([A.lon, A.lat, 225 + N]), { geoidUndulation: N }), rows = [];
for (let r = 0; r <= G.rows; r++) for (let q = 0; q <= G.cols; q++) { const lat = G.lat0 + r * G.dLat, lon = G.lon0 + q * G.dLon, p = geo.toMeters(lat, lon), k = c.gameToKernel({ x: p.x, y: 0, z: p.z }); rows.push({ lat, lon, km: Math.hypot(p.x, p.z) / 1000, dx: k.x - p.x, dz: k.z - p.z, d: Math.hypot(k.x - p.x, k.z - p.z), drop: k.y }); }
const f = (r) => `${r.lat.toFixed(3)}, ${r.lon.toFixed(3)}: ${r.km.toFixed(1)} km out, horizontal ${r.d.toFixed(2)} m (x ${r.dx.toFixed(2)}, z ${r.dz.toFixed(2)}), kernel y at map y=0: ${r.drop.toFixed(2)} m`;
console.log(`${rows.length} points across the map grid`); console.log('Largest: ' + f(rows.reduce((a, b) => b.d > a.d ? b : a)));
for (const km of [1, 2, 5, 10, 20, 40]) { const s = rows.filter((r) => r.km <= km); if (s.length) console.log(`Within ${km} km: ${s.length} points, largest horizontal difference ${Math.max(...s.map((r) => r.d)).toFixed(3)} m, largest vertical drop ${Math.max(...s.map((r) => -r.drop)).toFixed(3)} m`); }
