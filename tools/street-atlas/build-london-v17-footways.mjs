#!/usr/bin/env node
/**
 * Bundle the conservative v17 subset of the v15 London walking identities.
 *
 * Input is one dated, bounded Overpass response containing named footways and
 * cycleways in the unchanged London gameplay box. Only already-counted v15
 * identities are eligible. Surface, outdoor, non-private ways are clipped to
 * the box and rendered at an explicit 3.2 m modeling width. Seven names that
 * collided with retained scenery in the local probe remain identification-only.
 */
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const APPLY = process.argv.includes('--apply');
const VERIFIED = process.argv.includes('--verified');
const sourceFlag = process.argv.indexOf('--source');
const SOURCE = sourceFlag >= 0 ? process.argv[sourceFlag + 1]
  : new URL('.cache/street-atlas/london-footways-2026-12-23.json', ROOT);
const SOURCE_DATE = '2026-12-23T12:10:49Z';
const BOX = [-0.1300, 51.4985, -0.0725, 51.5145];
const WIDTH = 3.2;
const MARKER = '  // v17 reviewed public London footways and cycleways from the v15 identity batch.\n';
const END = '];\nconst londonWayIds = new Set';
const PREVIOUS = new Set([
  'Brick Court', 'Doby Court', 'French Ordinary Court', "King's Bench Walk",
  'New Palace Yard', 'Peabody Square', 'Rochester Walk', "Vintner's Court", 'Webber Row Estate',
]);
const COLLISION_HOLDS = new Set([
  "Fisherman's Hall Wharf", 'Oystergate Walk', "Paul's Walk", 'Steelyard Passage',
  'Three Barrels Walk', 'Three Cranes Walk', 'Walbrook Wharf',
]);

const norm = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const csv = (v) => /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v);

function parseCsv(text) {
  const all = []; let row = [], cell = '', quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quote = false; else cell += c;
    } else if (c === '"') quote = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); if (row.some(Boolean)) all.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); all.push(row); }
  const head = all.shift() || [];
  return { head, rows: all.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || '']))) };
}

const render = (head, rows) => `${head.join(',')}\n${rows.map((row) => head.map((h) => csv(row[h] || '')).join(',')).join('\n')}\n`;

function clipLine(line, [west, south, east, north]) {
  const out = []; let current = [];
  for (let i = 1; i < line.length; i++) {
    const [x1, y1] = line[i - 1], [x2, y2] = line[i], dx = x2 - x1, dy = y2 - y1;
    let low = 0, high = 1, ok = true;
    for (const [p, q] of [[-dx, x1 - west], [dx, east - x1], [-dy, y1 - south], [dy, north - y1]]) {
      if (p === 0) { if (q < 0) ok = false; }
      else { const t = q / p; if (p < 0) low = Math.max(low, t); else high = Math.min(high, t); }
    }
    if (!ok || low >= high) { if (current.length > 1) out.push(current); current = []; continue; }
    const a = [x1 + dx * low, y1 + dy * low], b = [x1 + dx * high, y1 + dy * high];
    if (!current.length || low > 0) { if (current.length > 1) out.push(current); current = [a]; }
    current.push(b); if (high < 1) { out.push(current); current = []; }
  }
  if (current.length > 1) out.push(current);
  return out;
}

function publicWalkingSurface(tags = {}) {
  return ['footway', 'cycleway'].includes(tags.highway)
    && !['private', 'no', 'customers'].includes(tags.access)
    && tags.area !== 'yes' && tags.indoor !== 'yes' && !tags.tunnel && tags.covered !== 'yes'
    && !tags.bridge && !(Number(tags.layer) || 0);
}

async function main() {
  const payload = JSON.parse(await readFile(SOURCE, 'utf8'));
  if (payload?.osm3s?.timestamp_osm_base !== SOURCE_DATE) throw Error(`Unexpected source date ${payload?.osm3s?.timestamp_osm_base}`);
  const additions = parseCsv(await readFile(new URL('docs/street-atlas/v15-additions.csv', ROOT), 'utf8')).rows
    .filter((row) => row.municipality === 'London');
  const byId = new Map();
  for (const row of additions) for (const id of row.all_source_ids.split(/\s*\|\s*/)) byId.set(Number(id), row);
  const ways = [];
  for (const element of payload.elements || []) {
    const inventory = byId.get(Number(element.id));
    if (!inventory || PREVIOUS.has(inventory.street) || COLLISION_HOLDS.has(inventory.street)
      || !Array.isArray(element.geometry) || !publicWalkingSurface(element.tags)) continue;
    for (const points of clipLine(element.geometry.map((p) => [p.lon, p.lat]), BOX)) {
      if (points.length > 1) ways.push({ id: Number(element.id), canonical: inventory.street, key: inventory.street_key,
        highway: element.tags.highway, surface: element.tags.surface || '', points });
    }
  }
  ways.sort((a, b) => a.canonical.localeCompare(b.canonical) || a.id - b.id);
  const present = new Set(ways.map((way) => way.canonical));
  if (present.size !== 35 || ways.length !== 52 || ways.reduce((n, way) => n + way.points.length, 0) !== 203)
    throw Error(`Unexpected reviewed batch: ${present.size} names, ${ways.length} ways, ${ways.reduce((n, way) => n + way.points.length, 0)} points`);
  if (new Set(ways.map((way) => way.id)).size !== ways.length) throw Error('A source way crosses the box more than once');

  const block = MARKER + ways.map((way) =>
    `  [${way.id},${JSON.stringify(way.canonical.toUpperCase())},${JSON.stringify(way.points)},${WIDTH}],`).join('\n') + '\n';
  const evidenceHead = ['street_key','street','source_way_id','source_url','source_date','highway','surface','latitude','longitude','point_count','model_width_m','mapping','verification'];
  const evidence = ways.map((way) => ({
    street_key: way.key, street: way.canonical, source_way_id: way.id,
    source_url: `https://www.openstreetmap.org/way/${way.id}`, source_date: SOURCE_DATE,
    highway: way.highway, surface: way.surface, latitude: way.points[0][1].toFixed(7), longitude: way.points[0][0].toFixed(7),
    point_count: way.points.length, model_width_m: WIDTH,
    mapping: 'Bundled OSM public walking/cycling centerline',
    verification: VERIFIED ? 'Desktop and touch simulated-WGS84 gameplay probe passed; access, exact width, whole route and field survey unverified'
      : 'Pending local desktop and touch gameplay regression',
  }));
  await writeFile(new URL('docs/street-atlas/v17-london-footways.csv', ROOT), render(evidenceHead, evidence));

  if (APPLY) {
    const atlasUrl = new URL('axiom0-casino/floor/truth-ave-atlas.js', ROOT);
    let atlas = await readFile(atlasUrl, 'utf8');
    if (atlas.includes(MARKER)) atlas = atlas.split(MARKER)[0] + END + atlas.split(END)[1];
    const endAt = atlas.indexOf(END);
    if (endAt < 0) throw Error('London array end marker missing');
    atlas = atlas.slice(0, endAt) + block + atlas.slice(endAt);
    await writeFile(atlasUrl, atlas);

    const inventoryUrl = new URL('docs/street-atlas/ldn.csv', ROOT), parsed = parseCsv(await readFile(inventoryUrl, 'utf8'));
    for (const row of parsed.rows) if (present.has(row.street)) {
      row.mapping = 'Bundled OSM public walking/cycling centerline';
      row.verification = 'Positive-length source overlap inside unchanged playable London box; ' +
        (VERIFIED ? 'desktop and touch simulated-WGS84 gameplay probe passed; access, exact width, whole route and field survey unverified'
          : 'local desktop and touch gameplay regression pending; access, exact width, whole route and field survey unverified');
    }
    await writeFile(inventoryUrl, render(parsed.head, parsed.rows));
  }
  console.log(JSON.stringify({ identities: present.size, ways: ways.length, points: ways.reduce((n, w) => n + w.points.length, 0),
    collisionHolds: [...COLLISION_HOLDS], apply: APPLY, verified: VERIFIED }, null, 2));
}

await main();
