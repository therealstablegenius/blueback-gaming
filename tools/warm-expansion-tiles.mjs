// Warm the Chicago/Oklahoma extension tiles on the live site (Howard, 2026-12-27):
// every tile the three interstate centerlines pass through, plus a ring around every
// new district, corridor town and set piece, so the first visitor to the new country
// finds built tiles instead of waiting on the federal services. Read-only GETs
// against the public tile API; reports exactly how many tiles answered 200.
// (Floor files are copied to .mjs first: axiom0-casino is a CommonJS package, the
// same trick the map tests use.)
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const FLOOR = new URL('../axiom0-casino/floor/', import.meta.url);
const dir = mkdtempSync(join(tmpdir(), 'warm-'));
const load = async (n) => { const p = join(dir, n + '.mjs'); writeFileSync(p, readFileSync(new URL(n + '.js', FLOOR), 'utf8')); return import(pathToFileURL(p).href); };
const G = await load('kc-grid');
const routes = [];
for (const n of ['i55-route', 'i35-route', 'i44-route']) { const m = await load(n); routes.push(m.I55_ROUTE || m.I35_ROUTE || m.I44_ROUTE); }
// Set-piece anchors are read out of the landmarks module's EXPANSION_SETS literal
// (importing the module itself would pull the whole THREE scene graph).
const sets = [...readFileSync(new URL('kc-expansion-landmarks.js', FLOOR), 'utf8').matchAll(/lat: ([\d.]+), lon: (-[\d.]+)/g)].map((m) => ({ lat: +m[1], lon: +m[2] }));

const BASE = process.env.WARM_BASE || 'https://bluebackgaming.com';
const tiles = new Set();
const add = (lat, lon, ring = 0) => { const t = G.tileAt(lat, lon); for (let c = t.c - ring; c <= t.c + ring; c++) for (let r = t.r - ring; r <= t.r + ring; r++) if (G.onGrid(c, r)) tiles.add(c + '/' + r); };
for (const R of routes) for (const [, lon, lat] of R) add(lat, lon);
for (const d of [...G.CHI_DISTRICTS, ...G.I55_TOWNS, ...G.OKC_DISTRICTS, ...G.WICHITA_DISTRICTS, ...G.TULSA_DISTRICTS, ...G.I35_TOWNS, ...G.I44_TOWNS]) add(d.lat, d.lon, 3);
for (const s of sets) add(s.lat, s.lon, 3);

const list = [...tiles];
console.log(`warming ${list.length} tiles against ${BASE}`);
let ok = 0, failed = 0, i = 0;
const worker = async () => {
  while (i < list.length) {
    const key = list[i++];
    try {
      const res = await fetch(`${BASE}/api/kc/tile/${key}`, { signal: AbortSignal.timeout(30000) });
      if (res.status === 200) { await res.arrayBuffer(); ok++; } else failed++;
    } catch { failed++; }
    if ((ok + failed) % 500 === 0) console.log(`  ${ok + failed}/${list.length} (${ok} ok)`);
  }
};
await Promise.all(Array.from({ length: 8 }, worker));
console.log(`done: ${ok} warmed, ${failed} failed of ${list.length}`);
