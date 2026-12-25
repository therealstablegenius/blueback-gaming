// Cuts a night's streets out of maps/streets/<file>.json, for the end of its file. Every vertex is the map's own.
//   node reserve/werewolf/ways.mjs reserve/werewolf/werewolf-ldn-night-02.js
// The night names its map, its box and its main roads (arterials). The engine paves each main road as one straight, wide road, so the
// stretch of the real one underneath it is left out here instead of being paved twice.
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL, fileURLToPath} from 'node:url';
export const WIDTH = {trunk: 14, primary: 14, secondary: 11, tertiary: 10, residential: 9, unclassified: 8, pedestrian: 6};
/** A street's name in English where the map has one: the signs and the banner are in English. */
export const named = (w) => w.en || w.name;
const across = (a) => 111320 * Math.cos(a.lat1 * Math.PI / 180); // metres in a degree of longitude, there
export const under = (a, [lon, lat]) => a.lat1 === a.lat2 ? Math.abs(lat - a.lat1) * 110990 < 14 && lon >= Math.min(a.lon1, a.lon2) && lon <= Math.max(a.lon1, a.lon2) : Math.abs(lon - a.lon1) * across(a) < 14 && lat >= Math.min(a.lat1, a.lat2) && lat <= Math.max(a.lat1, a.lat2);
export function ways(map, night) {
  const [s, w, n, e] = night.offline, inside = ([lon, lat]) => lat >= s && lat <= n && lon >= w && lon <= e, out = [];
  for (const q of map.ways) { if (!q.name || !WIDTH[q.kind]) continue; const main = night.arterials.filter((a) => a.way === named(q)); let run = [];
    const cut = () => { if (run.length > 1) out.push([q.id.slice(0, 8), named(q).toUpperCase(), run, WIDTH[q.kind]]); run = []; };
    q.line.forEach((p, i) => { const was = q.line[i - 1]; if (!inside(p)) { cut(); return; } if (was && main.some((a) => under(a, was) && under(a, p))) cut(); run.push(p); }); cut(); }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = process.argv[2], mark = '\n/* streets: written by ways.mjs */\n', src = readFileSync(f, 'utf8').split(mark)[0].trimEnd() + '\n'; writeFileSync(f, src + mark + 'export const WAYS = [];\nNIGHT.ways = WAYS;\n');
  const {NIGHT} = await import(pathToFileURL(f)), list = ways(JSON.parse(readFileSync(new URL('../../' + NIGHT.map, import.meta.url), 'utf8')), NIGHT);
  writeFileSync(f, src + mark + 'export const WAYS = [\n' + list.map((x) => ' ' + JSON.stringify(x)).join(',\n') + '\n];\nNIGHT.ways = WAYS;\n'); console.log(list.length, 'ways', list.reduce((k, x) => k + x[2].length - 1, 0), 'segments');
}
