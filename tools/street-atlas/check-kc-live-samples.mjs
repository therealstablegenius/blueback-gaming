#!/usr/bin/env node
// Read-only production sample: public source coordinates only, never device GPS.
import { readFile } from 'node:fs/promises';
const moduleFrom = async (path) => import('data:text/javascript;base64,' + Buffer.from(await readFile(new URL(path, import.meta.url))).toString('base64'));
const { GRID, tileAt, decodeTile, nearestOnStreets } = await moduleFrom('../../axiom0-casino/floor/kc-grid.js');
const { makeGeodesic } = await moduleFrom('../../axiom0-casino/floor/truth-ave-core.js');

function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  const head = rows.shift(); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}

const rows = parseCsv(await readFile(new URL('../../docs/street-atlas/v14-kc-additions.csv', import.meta.url), 'utf8'));
const chosen = new Map();
for (const row of rows) {
  const lat = +row.latitude, lon = +row.longitude;
  const north = Math.max(0, Math.min(3, Math.floor((lat - GRID.lat0) / (GRID.rows * GRID.dLat) * 4)));
  const east = Math.max(0, Math.min(3, Math.floor((lon - GRID.lon0) / (GRID.cols * GRID.dLon) * 4)));
  const key = `${north},${east}`; if (!chosen.has(key)) chosen.set(key, row);
}
const samples = [...chosen.values()].slice(0, 12), geo = makeGeodesic(), results = [];
for (const row of samples) {
  const lat = +row.latitude, lon = +row.longitude, { c, r } = tileAt(lat, lon);
  const res = await fetch(`https://bluebackgaming.com/api/kc/tile/${c}/${r}`, { headers: { 'User-Agent': 'BluebackStreetAudit/1.0' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) { results.push({ street: row.street, c, r, status: res.status, ok: false }); continue; }
  const raw = await res.json(), tile = decodeTile(raw, (a, b) => geo.toMeters(a, b)), p = geo.toMeters(lat, lon);
  const exact = tile.streets.filter((s) => s.name === row.street), near = nearestOnStreets(exact, p.x, p.z);
  results.push({ street: row.street, latitude: lat, longitude: lon, c, r, sourceMissing: raw.missing, exactSegments: exact.length, offsetM: near ? +near.d.toFixed(3) : null, ok: !!near && near.d < 35 && !raw.missing.includes('streets') });
}
const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ build: await (await fetch('https://bluebackgaming.com/build.json')).json().then((b) => b.id), samples: results.length, failed: failed.length, results }, null, 2));
if (failed.length) process.exitCode = 1;
