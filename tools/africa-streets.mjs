// Cuts the real street maps in maps/streets down to what the Africa game draws: kind, name and metres from the middle.
// Run after adding a streets id in public/africa/js/places.js:  node tools/africa-streets.mjs
// Street data © OpenStreetMap contributors, Open Database License: https://www.openstreetmap.org/copyright (shown in the game).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { COUNTRIES, LANDMARKS } from '../public/africa/js/places.js';
const OUT = new URL('../public/africa/js/streets/', import.meta.url), KINDS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian'];
mkdirSync(OUT, { recursive: true }); let n = 0, size = 0;
for (const p of [...COUNTRIES, ...LANDMARKS].filter((q) => q.streets)) {
  const d = JSON.parse(readFileSync(new URL(`../maps/streets/${p.streets}.json`, import.meta.url), 'utf8')), mLat = 111132.92, mLon = 111412.84 * Math.cos(p.lat * Math.PI / 180);
  const ways = d.ways.filter((w) => KINDS.includes(w.kind) && w.line.length > 1).map((w) => [KINDS.indexOf(w.kind), w.name || '', w.line.flatMap(([lon, lat]) => [Math.round((lon - p.lon) * mLon * 10) / 10, Math.round(-(lat - p.lat) * mLat * 10) / 10])]);
  const s = JSON.stringify({ credit: d.credit, license: d.license, fetched: d.fetched, kinds: KINDS, ways }); writeFileSync(new URL(p.streets + '.json', OUT), s); n++; size += s.length;
}
console.log(`${n} street maps, ${Math.round(size / 1024)} KB`);
