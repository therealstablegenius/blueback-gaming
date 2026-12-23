import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
// These dependency-free browser ES modules sit inside a CommonJS package.
const floor = new URL('../../axiom0-casino/floor/', import.meta.url);
const load = (name) => import('data:text/javascript;base64,' +
  readFileSync(new URL(name, floor)).toString('base64'));
const { tourCities } = await load('werewolf-tour.js');
const { makeGeodesic } = await load('truth-ave-core.js');
const city = tourCities(config => ({ ...config, transit: [{}, {}] }), () => []).anc;
const [south, west, north, east] = city.osmBbox.split(',').map(Number);
const bounds = [west, south, east, north];
const geo = makeGeodesic(city.anchor);
const directory = new URL('../../docs/street-atlas/', import.meta.url);
const sourceFile = new URL('sources/anchorage-tiger2026.geojson', directory);
const inventoryFile = new URL('anc.csv', directory);
const source = 'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_02020_roads.zip';
const sourceDate = '2026-10-14'; // Census release date
const holds = new Map([
  ['Bridge', 'Generic bridge label, distinct street identity unconfirmed'],
  ['AK Rte 1', 'Route designation shares E 6th Ave geometry. Other named extents are unverified'],
  ['Small Boat Launch Rd', 'Service road at the north boundary, playable access unverified'],
]);
const mapped = new Set(['11050888938', '11050888940']);
const suffixes = { street: 'st', avenue: 'ave', road: 'rd', drive: 'dr', court: 'ct', place: 'pl' };
const directionals = { north: 'n', south: 's', east: 'e', west: 'w' };
function key(name) {
  const words = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  if (words.length > 2) words[0] = directionals[words[0]] ?? words[0];
  words[words.length - 1] = suffixes[words.at(-1)] ?? words.at(-1);
  return 'anc-' + words.join('_');
}
function csv(value) {
  const text = String(value);
  return /[",\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}
function lines(geometry) {
  if (geometry.type === 'LineString') return [geometry.coordinates];
  if (geometry.type === 'MultiLineString') return geometry.coordinates;
  throw Error('Unexpected clipped road geometry: ' + geometry.type);
}
function interiorReference(geometry) {
  let best = null;
  for (const line of lines(geometry)) {
    for (const [lon, lat] of line) {
      assert.ok(lon >= west - 1e-10 && lon <= east + 1e-10 && lat >= south - 1e-10 && lat <= north + 1e-10);
    }
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const lon = (a[0] + b[0]) / 2, lat = (a[1] + b[1]) / 2;
      if (lon <= west || lon >= east || lat <= south || lat >= north) continue;
      const p = geo.toMeters(a[1], a[0]), q = geo.toMeters(b[1], b[0]);
      const length = Math.hypot(p.x - q.x, p.z - q.z);
      if (length >= 1 && (!best || length > best.length)) best = { lon, lat, length };
    }
  }
  return best;
}
function extract(zip) {
  const output = execFileSync('ogr2ogr', [
    '-f', 'GeoJSON', '/vsistdout/', '/vsizip/' + resolve(zip),
    '-t_srs', 'EPSG:4326', '-spat', ...bounds.map(String), '-spat_srs', 'EPSG:4326',
    '-clipdst', ...bounds.map(String),
    '-select', 'LINEARID,FULLNAME,MTFCC',
  ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  const features = JSON.parse(output).features
    .filter(({ properties }) => properties.FULLNAME)
    .sort((a, b) => a.properties.LINEARID.localeCompare(b.properties.LINEARID, 'en'));
  return { type: 'FeatureCollection', source, sourceDate, license: 'U.S. government public domain',
    playableBoundsWgs84: bounds, features };
}
function render(layer) {
  assert.deepEqual(layer.playableBoundsWgs84, bounds);
  assert.equal(layer.source, source);
  assert.equal(layer.sourceDate, sourceDate);
  const byId = new Map(layer.features.map(f => [f.properties.LINEARID, f]));
  assert.equal(byId.size, layer.features.length, 'LINEARIDs must be unique');
  // TIGER retains a second name on exactly the same West Whitney centerline.
  assert.deepEqual(byId.get('11050894907').geometry, byId.get('11050894909').geometry);
  assert.deepEqual(byId.get('11039093952133').geometry, byId.get('11050888908').geometry);
  const groups = new Map();
  for (const f of layer.features) {
    const { FULLNAME, MTFCC, LINEARID } = f.properties;
    const name = LINEARID === '11050894907' ? 'W Whitney Rd' : FULLNAME;
    const ref = interiorReference(f.geometry);
    const id = key(name);
    const row = groups.get(id) || { name, ids: [], spellings: new Set(), ref: null, hold: holds.get(name) };
    row.ids.push(LINEARID);
    row.spellings.add(FULLNAME);
    if (!row.hold && !['S1400', 'S1200'].includes(MTFCC)) row.hold = 'Road class needs review';
    if (ref && (!row.ref || ref.length > row.ref.length)) row.ref = { ...ref, id: LINEARID };
    groups.set(id, row);
  }
  const header = 'street_key,municipality,street,game_spaces,source_id,source_url,source_date,all_source_ids,source_spellings,latitude,longitude,game_x_m,game_z_m,frame,mapping,verification,added';
  const rows = [header];
  let counted = 0;
  for (const [id, row] of [...groups].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    const hold = row.hold || (!row.ref && 'No positive interior road segment');
    if (!hold) counted++;
    const ref = row.ref;
    const point = ref && geo.toMeters(ref.lat, ref.lon);
    const bundled = !hold && row.ids.every(id => mapped.has(id));
    rows.push([id, 'Anchorage', row.name, 'Kansas City Werewolf in Anchorage',
      ref?.id ?? row.ids[0], source, sourceDate, row.ids.join('|'), [...row.spellings].sort().join('|'),
      ref?.lat.toFixed(7) ?? '', ref?.lon.toFixed(7) ?? '',
      point?.x.toFixed(2) ?? '', point?.z.toFixed(2) ?? '', 'anc',
      hold ? 'Identity hold' : bundled ? 'Local TIGER/Line 2026 surface ways' : 'Identified only',
      hold || (bundled ? 'v22 desktop/touch offline centerline and directional name samples; widths and traffic access unverified'
        : 'TIGER/Line overlaps playable bounds. Rendering, lanes, connectivity and gameplay unverified'), 'v21'
    ].map(csv).join(','));
  }
  return { csvText: rows.join('\n') + '\n', counted, held: groups.size - counted };
}

const zip = process.argv[2];
const layer = zip ? extract(zip) : JSON.parse(readFileSync(sourceFile, 'utf8'));
const result = render(layer);
if (zip) {
  const features = layer.features.map(f => JSON.stringify(f)).join(',\n');
  const { features: _, ...metadata } = layer;
  writeFileSync(sourceFile, JSON.stringify(metadata).slice(0, -1) + ',"features":[\n' + features + '\n]}\n');
  writeFileSync(inventoryFile, result.csvText);
} else {
  assert.equal(readFileSync(inventoryFile, 'utf8'), result.csvText);
}
console.log(`Anchorage: ${result.counted} identities, ${result.held} held, ${layer.features.length} source features`);
