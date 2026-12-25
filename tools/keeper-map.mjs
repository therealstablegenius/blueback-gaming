/**
 * The real blocks Keeper of the Rage is walked on, saved so a run starts without waiting on anybody: node tools/keeper-map.mjs
 * Nine by GPS, three squares by three, from the site's own city service (src/kc-tiles.ts: Census streets, FEMA/ORNL buildings).
 * keeper-map/N.json holds the squares; keeper-places.js holds where each walk starts, which way it goes and what street it is on.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
const SITE = process.env.SITE || 'https://bluebackgaming.com', G = { lat0: 38.82, lon0: -94.784, dLat: 0.004, dLon: 0.005 }, OUT = 'axiom0-casino/floor/';
// name, lat, lon, the street to walk, which side the camera stands on
export const WANT = [['I-70 at Prospect', 39.0963, -94.5553, /^I-? ?70|I- ?70|Interstate/i], ['Prospect Avenue and East 31st Street', 39.0706, -94.5531, /Prospect/], ['Troost Avenue near East 31st Street', 39.0712, -94.5711, /Troost/], ['Brush Creek at Cleaver II Boulevard', 39.0384, -94.5655, /Cleaver|Brush Creek|Volker|Swope/], ['East 12th Street and Oak Street', 39.0999, -94.5777, /12th/], ['The Crossroads, near 19th and Main', 39.0898, -94.5838, /19th|18th/], ['Union Station, Pershing Road', 39.0842, -94.5860, /Pershing/], ['SubTropolis, Northeast Underground Drive', 39.1597, -94.4767, /Underground/], ['City Hall, East 12th Street', 39.1002, -94.5785, /12th/]];
const places = []; mkdirSync(OUT + 'keeper-map', { recursive: true });
for (const [n, [name, lat, lon, street]] of WANT.entries()) {
  const c = Math.floor((lon - G.lon0) / G.dLon), r = Math.floor((lat - G.lat0) / G.dLat), tiles = [];
  const ring = async (c, r) => { for (let a = c - 1; a <= c + 1; a++) for (let b = r - 1; b <= r + 1; b++) if (!tiles.some((t) => t.c === a && t.r === b)) for (let k = 0; ; k++) { const q = await fetch(`${SITE}/api/kc/tile/${a}/${b}`).catch(() => null); if (q?.ok) { const t = await q.json(); if ((!t.m?.length && t.s?.length) || k > 7) { tiles.push(t); break; } } if (k > 9) throw Error(`square ${a}/${b} did not load`); await new Promise((d) => setTimeout(d, 1500)); } };
  await ring(c, r);
  const mx = 111320 * Math.cos(lat * Math.PI / 180), my = 111130; let best = null; const names = new Map();
  for (const t of tiles) for (const [nm, cls, l] of t.s) for (let i = 0; i + 3 < l.length; i += 2) { const P = (k) => [(G.lon0 + t.c * G.dLon + l[k] / 1e6 - lon) * mx, (G.lat0 + t.r * G.dLat + l[k + 1] / 1e6 - lat) * my], [x0, y0] = P(i), [x1, y1] = P(i + 2), L = Math.hypot(x1 - x0, y1 - y0); if (L < 4) continue; const u = Math.max(0, Math.min(1, -(x0 * (x1 - x0) + y0 * (y1 - y0)) / L / L)), px = x0 + u * (x1 - x0), py = y0 + u * (y1 - y0), d = Math.hypot(px, py); names.set(nm, Math.min(names.get(nm) ?? 1e9, d)); if (street.test(nm) && (!best || d < best.d - (L > 40 ? 6 : 0))) best = { d, px, py, dx: (x1 - x0) / L, dy: (y1 - y0) / L, nm, cls }; }
  if (!best) { console.log(n, name, 'NO STREET', [...names].sort((a, b) => a[1] - b[1]).slice(0, 14)); continue; }
  if (best.dx < -0.05 || (Math.abs(best.dx) <= 0.05 && best.dy < 0)) { best.dx *= -1; best.dy *= -1; } // the street can sit in the next square over, so fill in around the point he starts from
  const lat1 = lat + best.py / my, lon1 = lon + best.px / mx; await ring(Math.floor((lon1 - G.lon0) / G.dLon), Math.floor((lat1 - G.lat0) / G.dLat)); places.push({ name, lat: +(lat + best.py / my).toFixed(6), lon: +(lon + best.px / mx).toFixed(6), street: best.nm, dir: [+best.dx.toFixed(4), +best.dy.toFixed(4)] });
  writeFileSync(`${OUT}keeper-map/${n + 1}.json`, JSON.stringify(tiles)); console.log(n + 1, name, best.nm, best.d.toFixed(0) + ' m off', [...names].sort((a, b) => a[1] - b[1]).slice(0, 5).map((q) => q[0]).join(' / '), 'buildings', tiles.reduce((s, t) => s + (t.b?.length || 0), 0));
}
if (places.length === 9) writeFileSync(OUT + 'keeper-places.js', `// Made by tools/keeper-map.mjs. lat, lon: where the walk starts, on the real street. dir: which way it goes, east and north.\n// Streets: U.S. Census Bureau TIGER. Buildings: FEMA / ORNL USA Structures (CC BY 4.0). Addresses: U.S. DOT National Address Database.\nexport const PLACES = ${JSON.stringify(places, null, 1)};\n`);
