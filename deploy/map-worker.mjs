// The map worker. Each run fetches real streets for the next few places in maps/places.json and saves one file a place in maps/streets/.
// When every place has been fetched it goes back and refreshes the oldest. Runs in GitHub Actions (.github/workflows/map-worker.yml).
//   node deploy/map-worker.mjs [how many]      ONLY=stl-soulard,eu-paris node deploy/map-worker.mjs
// Source: OpenStreetMap, as packed each month by the Overture Maps Foundation (pip install overturemaps). If that can't be had, the public
// Overpass servers, which are run by volunteers and often busy: one small request at a time, with rests between.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {tmpdir} from 'node:os';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const root = new URL('../maps/', import.meta.url), dir = new URL('streets/', root);
export const CREDIT = '\u00a9 OpenStreetMap contributors', LICENSE = 'https://www.openstreetmap.org/copyright', HALF = 900, MOST = 1500;
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const KINDS = 'motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian';
export const places = () => JSON.parse(readFileSync(new URL('places.json', root), 'utf8')).map(([id, name, city, lat, lon]) => ({id, name, city, lat, lon}));
export const box = (p) => { const a = HALF / 110990, b = HALF / (111320 * Math.cos(p.lat * Math.PI / 180)); return [p.lat - a, p.lon - b, p.lat + a, p.lon + b].map((v) => +v.toFixed(6)); };
export const query = (p) => `[out:json][timeout:60];way["highway"~"^(${KINDS})$"]["name"](${box(p).join(',')});out tags geom;`;
/** Overture's roads, put the way Overpass answers. Only the ones that came from OpenStreetMap, so one credit covers them all. */
export function fromOverture(geo) { const kinds = new Set(KINDS.split('|')), osm = (q) => { const l = typeof q === 'string' ? JSON.parse(q) : q; return l?.length && l.every((x) => x.dataset === 'OpenStreetMap'); }; return {elements: geo.features.filter((f) => f.geometry?.type === 'LineString' && f.properties.subtype === 'road' && kinds.has(f.properties.class) && f.properties.names?.primary && osm(f.properties.sources)).map(({id, geometry, properties: q}) => { const c = q.names.common, en = Array.isArray(c) ? c.find((x) => (x.key ?? x[0]) === 'en') : c?.en; return {type: 'way', id: id || q.id, tags: {name: q.names.primary, 'name:en': Array.isArray(c) ? en?.value ?? en?.[1] : en, highway: q.class, bridge: q.road_flags?.some((x) => x.values?.includes('is_bridge')) ? 'yes' : undefined}, geometry: geometry.coordinates.map(([lon, lat]) => ({lon, lat}))}; })}; }
/** Overpass's answer to our file, or an error. Nothing is made up: a street without a name or a shape is left out. */
export function shape(p, answer, date) {
  if (answer.remark) throw Error(`the server stopped early: ${answer.remark}`); const kx = 111320 * Math.cos(p.lat * Math.PI / 180), near = (w) => Math.min(...w.geometry.map((g) => Math.hypot((g.lon - p.lon) * kx, (g.lat - p.lat) * 110990)));
  const ways = (answer.elements || []).filter((w) => w.type === 'way' && w.tags?.name && w.geometry?.length > 1 && w.geometry.every((g) => g && Math.abs(g.lat - p.lat) < 0.5 && Math.abs(g.lon - p.lon) < 1)).sort((a, b) => near(a) - near(b)).slice(0, MOST);
  if (ways.length < 12) throw Error(`only ${ways.length} named streets came back`);
  return {id: p.id, name: p.name, city: p.city, center: [p.lon, p.lat], half: HALF, source: 'OpenStreetMap, by way of the Overture Maps Foundation or Overpass', credit: CREDIT, license: `ODbL 1.0, ${LICENSE}`, fetched: date, ways: ways.map((w) => ({id: w.id, name: w.tags.name, ...(w.tags['name:en'] && w.tags['name:en'] !== w.tags.name ? {en: w.tags['name:en']} : {}), kind: w.tags.highway, ...(w.tags.bridge && w.tags.bridge !== 'no' ? {bridge: true} : {}), line: w.geometry.map((g) => [+g.lon.toFixed(6), +g.lat.toFixed(6)])}))};
}
export const have = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => { const m = JSON.parse(readFileSync(new URL(f, dir), 'utf8')); return {id: m.id, fetched: m.fetched, streets: new Set(m.ways.map((w) => w.name)).size}; }) : []);
/** New places in the order they're listed, then the ones fetched longest ago (at least 30 days). */
export function due(all, got, n, today) { const old = new Map(got.map((g) => [g.id, g.fetched])), fresh = all.filter((p) => !old.has(p.id)); return [...fresh, ...all.filter((p) => old.has(p.id) && (Date.parse(today) - Date.parse(old.get(p.id))) / 864e5 >= 30).sort((a, b) => (old.get(a.id) < old.get(b.id) ? -1 : 1))].slice(0, n); }
const rest = (s) => new Promise((r) => setTimeout(r, s * 1000));
const today = () => new Date().toISOString().slice(0, 10);
async function overture(p) { const [a, b, c, d] = box(p), out = `${tmpdir()}/${p.id}.geojson`; await promisify(execFile)('overturemaps', ['download', `--bbox=${[b, a, d, c].join(',')}`, '-f', 'geojson', '--type=segment', '-o', out], {timeout: 240000}); return shape(p, fromOverture(JSON.parse(readFileSync(out, 'utf8'))), today()); }
async function overpass(p, s) { const r = await fetch(s, {method: 'POST', body: new URLSearchParams({data: query(p)}), headers: {'user-agent': 'BluebackGaming-map-worker/1.0 (+https://github.com/therealstablegenius/blueback-gaming)', accept: 'application/json'}, signal: AbortSignal.timeout(60000)}); if (!r.ok) throw Error(`${new URL(s).host} said ${r.status}`); return shape(p, await r.json(), today()); }
async function fetchPlace(p) { let why; for (const go of [overture, ...SERVERS.map((s) => (q) => overpass(q, s))]) try { return await go(p); } catch (e) { why = e; console.log(`  ${p.id}: ${String(e.stderr || e.message).trim().split('\n').at(-1).slice(0, 200)}`); await rest(8); } throw why; }
export function index() { const got = have(), all = new Map(places().map((p) => [p.id, p])), rows = got.map((g) => ({...g, ...all.get(g.id)})); writeFileSync(new URL('README.md', root), `# Real streets, everywhere\n\n${rows.length} of ${all.size} places mapped. The map worker (\`.github/workflows/map-worker.yml\`) adds more every night, then keeps them up to date. To add a place, add a line to \`places.json\`.\n\nStreet data ${CREDIT}, available under the [Open Database License](${LICENSE}). The files in \`streets/\` are a selection of it and are under the same license. Any game that uses one must show that credit where players can see it.\n\n| Place | City | Named streets | Fetched |\n|---|---|---|---|\n${rows.sort((a, b) => (a.city < b.city ? -1 : 1)).map((r) => `| ${r.name} (\`${r.id}\`) | ${r.city} | ${r.streets} | ${r.fetched} |`).join('\n')}\n`); return rows.length; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(dir, {recursive: true}); const all = places(), only = process.env.ONLY?.split(',').filter(Boolean), list = only?.length ? all.filter((p) => only.includes(p.id)) : due(all, have(), Math.min(12, +(process.argv[2] || 8) || 8), new Date().toISOString().slice(0, 10)); let ok = 0; console.log('Fetching:', list.map((p) => p.id).join(', ') || 'nothing is due');
  for (const p of list) { try { const m = await fetchPlace(p); writeFileSync(new URL(p.id + '.json', dir), JSON.stringify(m).replace(/\{"id":(?=[^{]*"line")/g, '\n{"id":') + '\n'); ok++; console.log(`  ${p.id}: ${m.ways.length} pieces of street`); } catch (e) { console.log(`::warning::${p.id} was not fetched: ${e.message}`); } await rest(2); }
  console.log(`${index()} places mapped`); if (list.length && !ok) { console.error('::error::No place could be fetched. The map servers may be busy; the next run tries again.'); process.exit(1); }
}
