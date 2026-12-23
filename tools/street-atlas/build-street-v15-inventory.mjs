#!/usr/bin/env node
/**
 * Build the v15 London-first street identity batch.
 *
 * London input is a dated, cached Overpass JSON response. Missouri input is
 * queried in bulk from the Census TIGERweb road layers. All matching is
 * limited to the existing truth-ave-city.js profile boxes. This script never
 * requests or reads a player/device location.
 */
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const APPLY = process.argv.includes('--apply');
const sourceFlag = process.argv.indexOf('--london-source');
const LONDON_SOURCE = sourceFlag >= 0
  ? process.argv[sourceFlag + 1]
  : new URL('.cache/street-atlas/london-2026-12-22.json', ROOT);
const LONDON_DATE = '2026-12-22T18:11:06Z';
const TIGER_DATE = '2026-12-22T20:14:40Z';
const TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer';
const LAYERS = [2, 6, 8];
const ROAD = new Set(['S1100', 'S1200', 'S1400', 'S1630', 'S1640', 'S1730', 'S1740', 'S1780']);

const PROFILES = {
  ldn: { municipality: 'London', file: 'ldn.csv', box: [-0.1300, 51.4985, -0.0725, 51.5145], anchor: [51.5074, -0.1278], spaces: 'Kansas City Werewolf in London' },
  stl: { municipality: 'St. Louis', file: 'stl.csv', box: [-90.2150, 38.6185, -90.1822, 38.6445], anchor: [38.6311, -90.1965], spaces: 'St. Louis | The River Ledger' },
  como: { municipality: 'Columbia', file: 'como.csv', box: [-92.3420, 38.9405, -92.3170, 38.9600], anchor: [38.9515, -92.3270], spaces: 'Columbia | The Ash Ledger' },
  jc: { municipality: 'Jefferson City', file: 'jc.csv', box: [-92.1870, 38.5650, -92.1550, 38.5812], anchor: [38.5772, -92.1710], spaces: 'Jefferson City | The Walls Ledger' },
};

// Names accepted only after the full fresh source-name review. These are
// outdoor, named street-like routes/places. Access and driving are not inferred.
const LONDON_ACCEPT = [
  'Albert Embankment', "Andrew's Crosse", 'Bow Churchyard', 'Brick Court', 'Brinton Walk',
  'Bucklersbury Passage', 'Bush House Arcade', 'Charlie Chaplin Walk', 'Christine Schwarzman Square',
  'Clive Steps', 'Cloister Walk', 'Crosby Square', 'Custom House Walkway', 'Doby Court',
  'Empire Square South', 'Falcon Court', 'Falcon Point Piazza', "Fellmonger's Path", 'Festival Terrace',
  'Fish Wharf', "Fisherman's Hall Wharf", 'Floral Court', 'French Ordinary Court',
  'Fruiterers Passage', 'Garden Court', 'Glade Path', 'Globe View Walkway', 'Golden Jubilee Bridges',
  "Grant's Quay Wharf", 'Guy’s Courtyard', 'Hamilton Square', 'Hare Place', "Hay's Gap",
  "Herbert's Passage", 'Horsleydown Old Stairs', "King's Bench Walk", "Maggie Blake's Cause",
  'Maidstone Buildings Mews', 'McCoid Way', 'Middle Yard', 'Millennium Bridge', 'Millennium Courtyard',
  'Mitre Square', 'Mulvaney Way', 'New Palace Yard', 'Odhams Walk', 'Old Billingsgate Walk',
  'Old Union Yard Arches', "Old Watermen's Walk", 'Outer Temple', 'Oystergate Walk',
  "Paul's Walk", 'Peabody Square', 'Popes Head Alley', 'Rochester Walk', 'Rotherham Walk',
  'Southbank Centre Square', "St Martin's Courtyard",
  'St Olaf Stairs', 'St. Bride Street', 'Steelyard Passage', 'Sugar Quay Walk', 'The Arches',
  'Three Barrels Walk', 'Three Cranes Walk', 'Tower Bridge Piazza', 'Tower Vaults',
  "Vintner's Court", 'Walbrook Wharf', 'Watergate Walk', 'Webber Row Estate', 'Wheeler Way',
];
const LONDON_SOURCE_NAMES = new Map([
  ['Golden Jubilee Bridges', ['Golden Jubilee Bridge', 'Golden Jubilee Bridges']],
]);

const MISSOURI_ACCEPT = {
  stl: new Map([
    ['Poplar St Brg', 'Poplar Street Bridge'],
    ['Stan Musial Veterans Memorial Brg', 'Stan Musial Veterans Memorial Bridge'],
  ]),
  como: new Map([
    ['Providence Walkway', 'Providence Walkway'], ['Moore Walkway', 'Moore Walkway'],
    ['Allen Walkway', 'Allen Walkway'], ['Bryant Walkway', 'Bryant Walkway'],
    ['Fisher Walkway', 'Fisher Walkway'],
  ]),
  jc: new Map([
    ['Short St', 'Short St'], ['Taylor Dr', 'Taylor Dr'], ['Stadium Blvd', 'Stadium Blvd'],
  ]),
};

const SUFFIX = new Map(Object.entries({
  street: 'st', avenue: 'ave', boulevard: 'blvd', road: 'rd', drive: 'dr', place: 'pl', court: 'ct',
  terrace: 'ter', lane: 'ln', parkway: 'pkwy', trafficway: 'trfy', circle: 'cir', highway: 'hwy',
  trail: 'trl', bridge: 'brg', north: 'n', south: 's', east: 'e', west: 'w', northeast: 'ne',
  northwest: 'nw', southeast: 'se', southwest: 'sw', saint: 'st',
}));
const norm = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()
  .split(/\s+/).filter(Boolean).map((x) => SUFFIX.get(x) || x).join(' ');
const slug = (s) => norm(s).replaceAll(' ', '_');
const csv = (v) => /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v);

function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() || [];
  return { head, rows: rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || '']))) };
}

const renderRows = (head, rows) => `${head.join(',')}\n${rows.map((row) => head.map((h) => csv(row[h] || '')).join(',')).join('\n')}\n`;

function clipLine(line, [w, s, e, n]) {
  const out = []; let cur = [];
  for (let i = 1; i < line.length; i++) {
    const [x1, y1] = line[i - 1], [x2, y2] = line[i], dx = x2 - x1, dy = y2 - y1;
    let a = 0, b = 1, ok = true;
    for (const [p, q] of [[-dx, x1 - w], [dx, e - x1], [-dy, y1 - s], [dy, n - y1]]) {
      if (p === 0) { if (q < 0) ok = false; }
      else { const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t); }
    }
    if (!ok || a >= b) { if (cur.length > 1) out.push(cur); cur = []; continue; }
    const A = [x1 + dx * a, y1 + dy * a], B = [x1 + dx * b, y1 + dy * b];
    if (!cur.length || a > 0) { if (cur.length > 1) out.push(cur); cur = [A]; }
    cur.push(B); if (b < 1) { out.push(cur); cur = []; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

function measure(lines, box) {
  let degreeLength = 0, metres = 0, ref = null;
  for (const line of lines) for (const piece of clipLine(line, box)) {
    if (!ref) ref = piece[0];
    for (let i = 1; i < piece.length; i++) {
      const [x1, y1] = piece[i - 1], [x2, y2] = piece[i], lat = (y1 + y2) / 2;
      degreeLength += Math.hypot(x2 - x1, y2 - y1);
      metres += Math.hypot((y2 - y1) * 111320, (x2 - x1) * 111320 * Math.cos(lat * Math.PI / 180));
    }
  }
  return { degreeLength, metres, ref };
}

function game(lat, lon, [anchorLat, anchorLon]) {
  const A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F), rad = Math.PI / 180;
  const sin = Math.sin(anchorLat * rad), den = Math.sqrt(1 - E2 * sin * sin), N = A / den;
  const M = A * (1 - E2) / den ** 3;
  return { x: (lon - anchorLon) * rad * N * Math.cos(anchorLat * rad), z: -(lat - anchorLat) * rad * M };
}

function oldNames(rows) {
  const names = new Set();
  for (const row of rows) {
    names.add(norm(row.street));
    for (const spelling of (row.source_spellings || '').split('|')) if (spelling.trim()) names.add(norm(spelling));
  }
  return names;
}

function inventoryRow(keyPrefix, profile, canonical, sourceName, sourceId, sourceUrl, sourceDate, allIds, ref, mapping, verification) {
  const g = game(ref[1], ref[0], profile.anchor);
  return {
    street_key: `${keyPrefix}-${slug(canonical)}`, municipality: profile.municipality, street: canonical,
    game_spaces: profile.spaces, source_id: sourceId, source_url: sourceUrl, source_date: sourceDate,
    all_source_ids: allIds, source_spellings: sourceName, latitude: ref[1].toFixed(7), longitude: ref[0].toFixed(7),
    game_x_m: g.x.toFixed(3), game_z_m: g.z.toFixed(3), frame: keyPrefix, mapping, verification, added: 'v15',
  };
}

async function londonRows(review) {
  const text = await readFile(new URL('docs/street-atlas/ldn.csv', ROOT), 'utf8');
  const parsed = parseCsv(text);
  const base = parsed.rows.filter((row) => row.added !== 'v15');
  const rawBase = text.trimEnd().split('\n').filter((line, index) => index === 0 || !line.endsWith(',v15')).join('\n');
  const established = oldNames(base);
  const payload = JSON.parse(await readFile(LONDON_SOURCE, 'utf8'));
  if (payload?.osm3s?.timestamp_osm_base !== LONDON_DATE) throw Error(`Unexpected London snapshot ${payload?.osm3s?.timestamp_osm_base}`);
  const byName = new Map();
  for (const element of payload.elements || []) {
    const sourceName = String(element.tags?.name || '').trim();
    if (!sourceName || !Array.isArray(element.geometry) || element.geometry.length < 2) continue;
    const item = byName.get(sourceName) || { elements: [], tags: [] };
    item.elements.push(element); item.tags.push(element.tags || {}); byName.set(sourceName, item);
  }
  const accepted = [];
  for (const canonical of LONDON_ACCEPT) {
    const sourceNames = LONDON_SOURCE_NAMES.get(canonical) || [canonical];
    const elements = sourceNames.flatMap((name) => byName.get(name)?.elements || []);
    if (!elements.length) throw Error(`Accepted London name missing from source: ${canonical}`);
    if (established.has(norm(canonical))) throw Error(`Accepted London name already established: ${canonical}`);
    const hit = measure(elements.map((e) => e.geometry.map((p) => [p.lon, p.lat])), PROFILES.ldn.box);
    if (!hit.ref || hit.degreeLength < 0.00012) throw Error(`London candidate below retained length threshold: ${canonical}`);
    const ids = elements.map((e) => String(e.id)).sort((a, b) => Number(a) - Number(b));
    accepted.push(inventoryRow('ldn', PROFILES.ldn, canonical, sourceNames.join(' | '), ids[0],
      `https://www.openstreetmap.org/way/${ids[0]}`, LONDON_DATE, ids.join(' | '), hit.ref,
      'Identified only; current OSM street-like centerline inside playable boundary',
      'Positive-length source overlap inside unchanged playable London box; access, local gameplay, whole-street geometry and routing unverified'));
  }
  const acceptedNorm = new Map(LONDON_ACCEPT.map((name) => [norm(name), name]));
  for (const [canonical, aliases] of LONDON_SOURCE_NAMES) for (const alias of aliases) acceptedNorm.set(norm(alias), canonical);
  for (const [sourceName, item] of [...byName].sort(([a], [b]) => a.localeCompare(b))) {
    const elements = item.elements, hit = measure(elements.map((e) => e.geometry.map((p) => [p.lon, p.lat])), PROFILES.ldn.box);
    const tags = item.tags, indoor = tags.some((t) => t.indoor === 'yes' || t.highway === 'corridor');
    const restricted = tags.every((t) => ['private', 'no', 'customers'].includes(t.access));
    const known = established.has(norm(sourceName)), canonical = acceptedNorm.get(norm(sourceName));
    let status = known ? 'Existing identity' : canonical ? `New counted identity: ${canonical}` : 'Hold: not counted';
    let reason = known ? 'Normalized name or retained source spelling already present' : canonical
      ? 'Reviewed outdoor street-like identity with positive-length overlap'
      : indoor ? 'Indoor corridor/room, not a public real-world street'
      : restricted ? 'All source ways are access-restricted; identity not independently corroborated'
      : hit.degreeLength < 0.00012 ? 'Below retained aggregate line-length threshold'
      : 'Unresolved alias, private/site name, generic facility, or non-street public-space label';
    const ref = hit.ref || [Number(elements[0].geometry[0].lon), Number(elements[0].geometry[0].lat)];
    review.push({ municipality: 'London', source_name: sourceName, canonical_name: canonical || '', source_ids: elements.map((e) => e.id).join(' | '),
      source_url: `https://www.openstreetmap.org/way/${elements[0].id}`, source_date: LONDON_DATE,
      latitude: ref[1].toFixed(7), longitude: ref[0].toFixed(7), overlap_m: hit.metres.toFixed(2), game_spaces: PROFILES.ldn.spaces,
      count_status: status, reason });
  }
  return { parsed, base, rawBase, accepted };
}

async function tigerFeatures(profile) {
  const [xmin, ymin, xmax, ymax] = profile.box;
  const envelope = { xmin, ymin, xmax, ymax, spatialReference: { wkid: 4326 } };
  const features = [];
  for (const layer of LAYERS) {
    const body = new URLSearchParams({ where: '1=1', geometry: JSON.stringify(envelope), geometryType: 'esriGeometryEnvelope', inSR: '4326',
      spatialRel: 'esriSpatialRelIntersects', outSR: '4326', outFields: 'NAME,MTFCC,OID', returnGeometry: 'true', geometryPrecision: '6',
      resultRecordCount: '100000', f: 'json' });
    let data;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const response = await fetch(`${TIGER}/${layer}/query`, { method: 'POST', body, signal: AbortSignal.timeout(120000) });
        if (!response.ok) throw Error(`HTTP ${response.status}`); data = await response.json();
        if (data.error || data.exceededTransferLimit || !Array.isArray(data.features)) throw Error('Incomplete TIGERweb response');
        break;
      } catch (error) { if (attempt === 3) throw error; await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1))); }
    }
    for (const feature of data.features) {
      const name = String(feature.attributes?.NAME || '').trim(), mtfcc = feature.attributes?.MTFCC;
      if (!name || !ROAD.has(mtfcc) || !feature.geometry?.paths) continue;
      const hit = measure(feature.geometry.paths, profile.box);
      if (hit.ref && hit.degreeLength > 0) features.push({ name, mtfcc, oid: String(feature.attributes.OID), layer, hit, paths: feature.geometry.paths });
    }
  }
  return features;
}

async function missouriRows(city, review) {
  const profile = PROFILES[city], text = await readFile(new URL(`docs/street-atlas/${profile.file}`, ROOT), 'utf8'), parsed = parseCsv(text);
  const base = parsed.rows.filter((row) => row.added !== 'v15'), established = oldNames(base), features = await tigerFeatures(profile);
  const rawBase = text.trimEnd().split('\n').filter((line, index) => index === 0 || !line.endsWith(',v15')).join('\n');
  const byName = new Map();
  for (const feature of features) {
    const item = byName.get(feature.name) || [];
    item.push(feature); byName.set(feature.name, item);
  }
  const accepted = [];
  for (const [sourceName, canonical] of MISSOURI_ACCEPT[city]) {
    const items = byName.get(sourceName) || [];
    if (!items.length) throw Error(`Accepted ${city} name missing from source: ${sourceName}`);
    if (established.has(norm(canonical))) throw Error(`Accepted ${city} name already established: ${canonical}`);
    const ids = items.map((item) => `${item.layer}:${item.oid}`).sort();
    accepted.push(inventoryRow(city, profile, canonical, sourceName, `TIGERweb ${ids[0]}`, `${TIGER}/${items[0].layer}`, TIGER_DATE,
      ids.map((id) => `TIGERweb ${id}`).join(' | '), items[0].hit.ref,
      'Identified only; current TIGERweb centerline intersects existing city profile',
      'Positive-length source overlap inside unchanged playable profile; local gameplay, access, whole-street geometry and routing unverified'));
  }
  const acceptedNames = MISSOURI_ACCEPT[city];
  for (const [sourceName, items] of [...byName].sort(([a], [b]) => a.localeCompare(b))) {
    const known = established.has(norm(sourceName)), canonical = acceptedNames.get(sourceName), hit = items[0].hit;
    const route = /^(?:I-|US Hwy|State Hwy)|Expy$/i.test(sourceName);
    review.push({ municipality: profile.municipality, source_name: sourceName, canonical_name: canonical || '',
      source_ids: items.map((item) => `${item.layer}:${item.oid}`).join(' | '), source_url: `${TIGER}/${items[0].layer}`, source_date: TIGER_DATE,
      latitude: hit.ref[1].toFixed(7), longitude: hit.ref[0].toFixed(7), overlap_m: items.reduce((sum, item) => sum + item.hit.metres, 0).toFixed(2),
      game_spaces: profile.spaces, count_status: known ? 'Existing identity' : canonical ? `New counted identity: ${canonical}` : 'Hold: not counted',
      reason: known ? 'Normalized name or retained source spelling already present' : canonical ? 'Reviewed distinct street-like identity with positive-length overlap'
        : route ? 'Route designation or expressway alias; not a separate street identity' : 'Ambiguous numeric/generic name or unresolved alias' });
  }
  return { parsed, base, rawBase, accepted };
}

async function main() {
  const review = [], results = { ldn: await londonRows(review) };
  for (const city of ['stl', 'como', 'jc']) results[city] = await missouriRows(city, review);
  const additions = Object.values(results).flatMap((result) => result.accepted);
  const keys = new Set();
  for (const row of additions) {
    if (keys.has(row.street_key)) throw Error(`Duplicate v15 key ${row.street_key}`);
    keys.add(row.street_key);
  }
  const reviewHead = ['municipality','source_name','canonical_name','source_ids','source_url','source_date','latitude','longitude','overlap_m','game_spaces','count_status','reason'];
  await writeFile(new URL('docs/street-atlas/v15-source-review.csv', ROOT), renderRows(reviewHead, review));
  await writeFile(new URL('docs/street-atlas/v15-additions.csv', ROOT), renderRows(results.ldn.parsed.head, additions));
  if (APPLY) {
    for (const [city, result] of Object.entries(results)) {
      const additions = result.accepted.map((row) => result.parsed.head.map((h) => csv(row[h] || '')).join(',')).join('\n');
      await writeFile(new URL(`docs/street-atlas/${PROFILES[city].file}`, ROOT), `${result.rawBase}\n${additions}\n`);
    }
    const overlapUrl = new URL('docs/street-atlas/overlaps.csv', ROOT), overlaps = parseCsv(await readFile(overlapUrl, 'utf8'));
    const overlapBase = overlaps.rows.filter((row) => row.kind !== 'v15-positive-length-source-overlap');
    const overlapNew = additions.map((row) => ({ street_key: row.street_key, source_id: row.source_id, source_name: row.source_spellings,
      space: row.game_spaces, kind: 'v15-positive-length-source-overlap', lat: row.latitude, lon: row.longitude,
      game_x: row.game_x_m, game_z: row.game_z_m }));
    await writeFile(overlapUrl, renderRows(overlaps.head, [...overlapBase, ...overlapNew]));
  }
  console.log(JSON.stringify({ sourceReview: review.length, additions: additions.length,
    byCity: Object.fromEntries(Object.entries(results).map(([city, result]) => [city, result.accepted.length])),
    countedAfter: 5482 + additions.length, gapTo6000: 6000 - (5482 + additions.length), apply: APPLY }, null, 2));
}

await main();
