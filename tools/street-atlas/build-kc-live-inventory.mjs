#!/usr/bin/env node
/**
 * Build the Kansas City live-street inventory from the same Census TIGERweb
 * road layers and fixed grid used by kc-tiles.ts. The incorporated-place
 * polygon keeps Kansas City, Kansas and surrounding municipalities out.
 *
 * Inventory only: this never reads a player's or device's location.
 */
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const SOURCE_DATE = '2026-12-22T18:50:00Z';
const TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer';
const PLACE = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer/11';
const PLACE_GEOID = '2938000';
const LAYERS = [2, 6, 8];
const ROAD = new Set(['S1100', 'S1200', 'S1400', 'S1630', 'S1640', 'S1730', 'S1740', 'S1780']);
const GRID = [-94.784, 38.82, -94.344, 39.4];
const DISTRICTS = [
  ['18th-vine', '18th & Vine', 39.091232, -94.563359], ['27th-prospect', '27th & Prospect', 39.077094, -94.55248],
  ['ivanhoe', 'Ivanhoe', 39.0585, -94.559], ['oak-park', 'Oak Park', 39.055, -94.543], ['blue-hills', 'Blue Hills', 39.029, -94.556],
  ['northeast', 'Historic Northeast', 39.111, -94.54], ['city-hall', 'Downtown · City Hall', 39.0998, -94.5783], ['river-market', 'River Market', 39.109, -94.582],
  ['westport', 'Westport', 39.054, -94.594], ['plaza', 'Country Club Plaza', 39.042, -94.593], ['crossroads', 'Crossroads', 39.0912, -94.5815],
  ['west-bottoms', 'West Bottoms', 39.0965, -94.6025], ['hyde-park', 'Hyde Park', 39.0668, -94.5782], ['volker', 'Volker · W 39th', 39.0575, -94.5935],
  ['pendleton', 'Pendleton Heights', 39.1082, -94.552], ['brookside', 'Brookside', 39.0225, -94.588],
].map(([id, name, lat, lon]) => ({ id, name, box: [lon - .0125, lat - .01, lon + .0125, lat + .01] }));

const csv = (v) => /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v);
const SUFFIX = new Map(Object.entries({street:'st',avenue:'ave',boulevard:'blvd',road:'rd',drive:'dr',place:'pl',court:'ct',terrace:'ter',lane:'ln',parkway:'pkwy',trafficway:'trfy',circle:'cir',highway:'hwy',trail:'trl',north:'n',south:'s',east:'e',west:'w',northeast:'ne',northwest:'nw',southeast:'se',southwest:'sw'}));
const norm = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).map((x) => SUFFIX.get(x) || x).join(' ');
const slug = (s) => norm(s).replaceAll(' ', '_');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALIASES = new Map([['broadway', 'kc-broadway_blvd'], ['paseo', 'kc-the_paseo'], ['i 70', 'i70-interstate_70']]);
const HOLD = new Set(['i 29','i 35','i 670','state hwy 9','us hwy 169','us hwy 24','us hwy 40','us hwy 56','us hwy 71','bridge ramp','broadway fwy','midtown freeway on ramp','ward pkwy median xing'].map(norm));

function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() || [];
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}

function clipLine(line, [w, s, e, n]) {
  const out = []; let cur = [];
  for (let i = 1; i < line.length; i++) {
    const [x1, y1] = line[i - 1], [x2, y2] = line[i], dx = x2 - x1, dy = y2 - y1; let a = 0, b = 1, ok = true;
    for (const [p, q] of [[-dx, x1 - w], [dx, e - x1], [-dy, y1 - s], [dy, n - y1]]) {
      if (p === 0) { if (q < 0) ok = false; } else { const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t); }
    }
    if (!ok || a >= b) { if (cur.length > 1) out.push(cur); cur = []; continue; }
    const A = [x1 + dx * a, y1 + dy * a], B = [x1 + dx * b, y1 + dy * b];
    if (!cur.length || a > 0) { if (cur.length > 1) out.push(cur); cur = [A]; }
    cur.push(B); if (b < 1) { out.push(cur); cur = []; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

function insidePolygon(x, y, rings) {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function reviewed(line, rings) {
  let length = 0, ref = null; const districts = new Set();
  for (const piece of clipLine(line, GRID)) for (let i = 1; i < piece.length; i++) {
    const [x1, y1] = piece[i - 1], [x2, y2] = piece[i], dx = x2 - x1, dy = y2 - y1;
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .0005));
    for (let k = 0; k < parts; k++) {
      const a = (k + .5) / parts, x = x1 + dx * a, y = y1 + dy * a;
      if (!insidePolygon(x, y, rings)) continue;
      length += Math.hypot(dx, dy) / parts; if (!ref) ref = [x, y];
      for (const d of DISTRICTS) if (x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3]) districts.add(d.name);
    }
  }
  return { length, ref, districts };
}

async function request(url, body) {
  for (let attempt = 0; attempt < 4; attempt++) try {
    const res = await fetch(url, { method: 'POST', body: new URLSearchParams(body), headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(120000) });
    if (!res.ok) throw Error(`HTTP ${res.status}`); const data = await res.json();
    if (data.error || !Array.isArray(data.features) || data.exceededTransferLimit) throw Error('incomplete TIGERweb response');
    return data.features;
  } catch (error) { if (attempt === 3) throw error; await sleep(750 * (attempt + 1)); }
}

async function source() {
  const places = await request(`${PLACE}/query`, { where: `STATE='29' AND GEOID='${PLACE_GEOID}'`, outFields: 'GEOID,NAME', returnGeometry: 'true', outSR: '4326', geometryPrecision: '6', f: 'json' });
  if (places.length !== 1 || !places[0].geometry?.rings) throw Error('Kansas City incorporated-place polygon unavailable');
  const geometry = places[0].geometry, all = [];
  for (const layer of LAYERS) {
    const features = await request(`${TIGER}/${layer}/query`, { where: '1=1', geometry: JSON.stringify(geometry), geometryType: 'esriGeometryPolygon', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outSR: '4326', outFields: 'NAME,MTFCC,OID', returnGeometry: 'true', geometryPrecision: '6', resultRecordCount: '100000', f: 'json' });
    for (const feature of features) {
      const a = feature.attributes || {}, name = String(a.NAME || '').trim(); if (!name || !ROAD.has(a.MTFCC) || !feature.geometry?.paths) continue;
      for (const path of feature.geometry.paths) { const hit = reviewed(path, geometry.rings); if (hit.length > 0 && hit.ref) all.push({ name, layer, oid: String(a.OID), mtfcc: a.MTFCC, ...hit }); }
    }
  }
  return all;
}

const anchor = { lat: 39.1068, lon: -94.5558 }, A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F), rad = Math.PI / 180;
const sin = Math.sin(anchor.lat * rad), den = Math.sqrt(1 - E2 * sin * sin), N = A / den, M = A * (1 - E2) / den ** 3;
const game = (lat, lon) => ({ x: (lon - anchor.lon) * rad * N * Math.cos(anchor.lat * rad), z: -(lat - anchor.lat) * rad * M });

async function main() {
  const target = new URL('docs/street-atlas/kc.csv', ROOT), oldText = await readFile(target, 'utf8');
  const cleanRows = parseCsv(oldText).filter((r) => r.added !== 'v14');
  const oldNames = new Set(); for (const r of cleanRows) { oldNames.add(norm(r.street)); for (const spelling of (r.source_spellings || '').split('|')) if (spelling.trim()) oldNames.add(norm(spelling)); }
  const all = await source(), byName = new Map();
  for (const row of all) {
    const key = norm(row.name), item = byName.get(key) || { name: row.name, ids: new Set(), layers: new Set(), classes: new Set(), districts: new Set(), refs: [], length: 0 };
    item.ids.add(`${row.layer}:${row.oid}`); item.layers.add(row.layer); item.classes.add(row.mtfcc); for (const d of row.districts) item.districts.add(d); item.refs.push(row.ref); item.length += row.length; byName.set(key, item);
  }
  const records = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  const status = (r) => ALIASES.has(norm(r.name)) ? `Alias evidence for ${ALIASES.get(norm(r.name))}` : HOLD.has(norm(r.name)) ? 'Hold: route designation or generic control; not counted' : oldNames.has(norm(r.name)) ? 'Existing identity' : 'New counted identity';
  const additions = records.filter((r) => status(r) === 'New counted identity');
  const inventoryHead = ['street_key','street','source_layers','source_ids','source_url','source_date','latitude','longitude','game_spaces','mtfcc','count_status','mapping','verification'];
  const inventory = [inventoryHead.join(','), ...records.map((r) => { const [lon, lat] = r.refs[0]; return [
    `kc-${slug(r.name)}`, r.name, [...r.layers].sort().join(' | '), [...r.ids].sort().join(' | '), `${TIGER}/${Math.min(...r.layers)}`, SOURCE_DATE, lat.toFixed(6), lon.toFixed(6),
    ['Kansas City 3D / Full fixed grid', ...[...r.districts].sort().map((d) => `Kansas City 3D / ${d}`)].join(' | '), [...r.classes].sort().join(' | '), status(r), 'Live TIGERweb tile centerline',
    'Positive-length source overlap inside Census Kansas City city boundary and fixed playable grid; local gameplay unverified',
  ].map(csv).join(','); })].join('\n') + '\n';
  const head = oldText.split('\n')[0], newRows = additions.map((r) => { const [lon, lat] = r.refs[0], g = game(lat, lon), ids = [...r.ids].sort(); return [
    `kc-${slug(r.name)}`, 'Kansas City', r.name, ['Kansas City 3D', 'Truth Ave expanded city', 'Full fixed grid', ...[...r.districts].sort()].join(' | '), `TIGERweb ${ids[0]}`, `${TIGER}/${Math.min(...r.layers)}`, SOURCE_DATE, ids.map((id) => `TIGERweb ${id}`).join(' | '), r.name,
    lat.toFixed(6), lon.toFixed(6), g.x.toFixed(3), g.z.toFixed(3), 'kc-live', 'Live TIGERweb tile centerline', 'Positive-length source overlap inside Census Kansas City city boundary and fixed playable grid; provider-dependent runtime mapping; local gameplay and whole street unverified', 'v14',
  ].map(csv).join(','); });
  await writeFile(new URL('docs/street-atlas/v14-kc-live.csv', ROOT), inventory);
  await writeFile(new URL('docs/street-atlas/v14-kc-additions.csv', ROOT), head + '\n' + newRows.join('\n') + '\n');
  if (process.argv.includes('--apply')) {
    const base = cleanRows.map((r) => Object.values(r).map(csv).join(',')).join('\n');
    await writeFile(target, head + '\n' + base + (base ? '\n' : '') + newRows.join('\n') + '\n');
  }
  console.log(JSON.stringify({ municipality: PLACE_GEOID, boundary: PLACE, sourceRecords: all.length, distinctNames: records.length,
    existingSourceNames: records.filter((r) => status(r) === 'Existing identity').length, aliases: records.filter((r) => status(r).startsWith('Alias')).length,
    holds: records.filter((r) => status(r).startsWith('Hold:')).length, additions: additions.length }, null, 2));
}

await main();
