#!/usr/bin/env node
/**
 * Bundle the conservative v16 subset of the v15 London identities.
 *
 * Input is the dated Overpass snapshot used by v15. Only reviewed names whose
 * source ways are public, outdoor, surface-level service/pedestrian/local roads
 * are emitted. Bridges, tunnels, covered ways and access-restricted ways stay
 * identification-only. No player or device location is read.
 */
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const APPLY = process.argv.includes('--apply');
const VERIFIED = process.argv.includes('--verified');
const sourceFlag = process.argv.indexOf('--source');
const SOURCE = sourceFlag >= 0 ? process.argv[sourceFlag + 1]
  : new URL('.cache/street-atlas/london-2026-12-22.json', ROOT);
const SOURCE_DATE = '2026-12-22T18:11:06Z';
const BOX = [-0.1300, 51.4985, -0.0725, 51.5145];
const MARKER = '  // v16 reviewed public surface centerlines from the v15 identity batch.\n';
const END = '];\nconst londonWayIds = new Set';
const ALLOWED = new Set(['residential', 'service', 'unclassified', 'tertiary', 'secondary', 'living_street', 'pedestrian']);
const NAMES = [
  'Doby Court', 'French Ordinary Court', "Vintner's Court", "King's Bench Walk",
  'Brick Court', 'Webber Row Estate', 'Peabody Square', 'Rochester Walk', 'New Palace Yard',
];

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

function publicSurface(tags = {}) {
  return ALLOWED.has(tags.highway)
    && !['private', 'no', 'customers'].includes(tags.access)
    && tags.area !== 'yes' && tags.indoor !== 'yes' && !tags.tunnel && tags.covered !== 'yes'
    && !tags.bridge && !(Number(tags.layer) || 0);
}

async function main() {
  const payload = JSON.parse(await readFile(SOURCE, 'utf8'));
  if (payload?.osm3s?.timestamp_osm_base !== SOURCE_DATE) throw Error(`Unexpected source date ${payload?.osm3s?.timestamp_osm_base}`);
  const wanted = new Map(NAMES.map((name) => [norm(name), name])), ways = [];
  for (const element of payload.elements || []) {
    const canonical = wanted.get(norm(element.tags?.name || ''));
    if (!canonical || !Array.isArray(element.geometry) || !publicSurface(element.tags)) continue;
    for (const points of clipLine(element.geometry.map((p) => [p.lon, p.lat]), BOX)) {
      if (points.length > 1) ways.push({ id: Number(element.id), canonical, highway: element.tags.highway, points });
    }
  }
  ways.sort((a, b) => a.canonical.localeCompare(b.canonical) || a.id - b.id);
  const present = new Set(ways.map((way) => way.canonical));
  for (const name of NAMES) if (!present.has(name)) throw Error(`Missing reviewed public surface geometry: ${name}`);
  if (new Set(ways.map((way) => way.id)).size !== ways.length) {
    const counts = new Map(); for (const way of ways) counts.set(way.id, (counts.get(way.id) || 0) + 1);
    throw Error(`Source way crosses the box more than once: ${[...counts].filter(([, n]) => n > 1).map(([id]) => id).join(', ')}`);
  }

  const block = MARKER + ways.map((way) => `  [${way.id},${JSON.stringify(way.canonical.toUpperCase())},${JSON.stringify(way.points)}],`).join('\n') + '\n';
  const evidenceHead = ['street_key','street','source_way_id','source_url','source_date','highway','latitude','longitude','point_count','mapping','verification'];
  const keyByName = new Map(parseCsv(await readFile(new URL('docs/street-atlas/ldn.csv', ROOT), 'utf8')).rows.map((r) => [norm(r.street), r.street_key]));
  const evidence = ways.map((way) => ({
    street_key: keyByName.get(norm(way.canonical)), street: way.canonical, source_way_id: way.id,
    source_url: `https://www.openstreetmap.org/way/${way.id}`, source_date: SOURCE_DATE,
    highway: way.highway, latitude: way.points[0][1].toFixed(7), longitude: way.points[0][0].toFixed(7),
    point_count: way.points.length, mapping: 'Bundled OSM public surface centerline',
    verification: VERIFIED ? 'Desktop and touch simulated-WGS84 gameplay probe passed; whole route, legal access and field survey unverified'
      : 'Pending local desktop and touch gameplay regression',
  }));
  if (evidence.some((row) => !row.street_key)) throw Error('Geometry name missing from versioned inventory');
  await writeFile(new URL('docs/street-atlas/v16-london-geometry.csv', ROOT), render(evidenceHead, evidence));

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
      row.mapping = 'Bundled OSM public surface centerline';
      row.verification = 'Positive-length source overlap inside unchanged playable London box; ' +
        (VERIFIED ? 'desktop and touch simulated-WGS84 gameplay probe passed; whole route, legal access and field survey unverified'
          : 'local desktop and touch gameplay regression pending; whole route, legal access and field survey unverified');
    }
    await writeFile(inventoryUrl, render(parsed.head, parsed.rows));
  }
  console.log(JSON.stringify({ identities: present.size, ways: ways.length, points: ways.reduce((n, w) => n + w.points.length, 0), apply: APPLY, verified: VERIFIED }, null, 2));
}

await main();
