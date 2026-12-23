#!/usr/bin/env node
/**
 * Cache the small v19 London review cohort from the OSM read-only API.
 *
 * The cohort is derived from already-counted v15 identities that have not yet
 * been bundled and whose source ways were outside the earlier footway extract.
 * Requests are deliberately serialized and delayed to stay gentle on OSM.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const OUT = new URL('docs/street-atlas/sources/london-v19-ways-2026-12-23.json', ROOT);
const PRIOR = ['v16-london-geometry.csv', 'v17-london-footways.csv', 'v18-london-footbridges.csv'];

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
  return all.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const used = new Set();
  for (const name of PRIOR) {
    const rows = parseCsv(await readFile(new URL(`docs/street-atlas/${name}`, ROOT), 'utf8'));
    for (const row of rows) used.add(row.street_key);
  }
  const additions = parseCsv(await readFile(new URL('docs/street-atlas/v15-additions.csv', ROOT), 'utf8'));
  const cohort = [];
  for (const row of additions) {
    if (row.municipality !== 'London' || used.has(row.street_key)) continue;
    for (const sourceId of row.all_source_ids.split(/\s*\|\s*/)) {
      if (!sourceId) continue;
      cohort.push({ street_key: row.street_key, street: row.street, source_way_id: Number(sourceId) });
    }
  }
  if (cohort.length !== 59 || new Set(cohort.map((row) => row.source_way_id)).size !== 59)
    throw new Error(`Unexpected v19 source cohort: ${cohort.length}`);

  const ways = [];
  for (const [index, row] of cohort.entries()) {
    if (index) await sleep(750);
    const url = `https://api.openstreetmap.org/api/0.6/way/${row.source_way_id}/full.json`;
    let response;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(url, { headers: { 'User-Agent': 'BluebackGamingStreetAtlas/1.0 (https://bluebackgaming.com)' } });
        if (response.ok) break;
        if (response.status < 500 && response.status !== 429) throw new Error(`${url}: HTTP ${response.status}`);
      } catch (error) {
        if (attempt === 3) throw error;
      }
      await sleep(attempt * 1500);
    }
    if (!response?.ok) throw new Error(`${url}: HTTP ${response?.status || 'unavailable'}`);
    const payload = await response.json();
    const way = (payload.elements || []).find((element) => element.type === 'way' && element.id === row.source_way_id);
    const nodes = new Map((payload.elements || []).filter((element) => element.type === 'node').map((node) => [node.id, node]));
    if (!way || !Array.isArray(way.nodes)) throw new Error(`${url}: missing way`);
    const geometry = way.nodes.map((id) => nodes.get(id)).filter(Boolean).map(({ lat, lon }) => ({ lat, lon }));
    if (geometry.length !== way.nodes.length) throw new Error(`${url}: incomplete node geometry`);
    ways.push({ ...row, source_url: `https://www.openstreetmap.org/way/${row.source_way_id}`,
      source_timestamp: way.timestamp, version: way.version, tags: way.tags || {}, geometry });
    if ((index + 1) % 10 === 0 || index + 1 === cohort.length) console.log(`Fetched ${index + 1}/${cohort.length}`);
  }
  await mkdir(new URL('docs/street-atlas/sources/', ROOT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ license: 'ODbL-1.0', attribution: 'OpenStreetMap contributors',
    fetched_at: new Date().toISOString(), ways }, null, 2) + '\n');
  console.log(JSON.stringify({ output: OUT.pathname, ways: ways.length,
    identities: new Set(ways.map((way) => way.street_key)).size }, null, 2));
}

await main();
