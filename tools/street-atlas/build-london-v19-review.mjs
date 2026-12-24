#!/usr/bin/env node
/**
 * Reproduce the v19 review of the final 26 v15 London geometry holds.
 *
 * This is an evidence/inventory correction only. It does not flatten stairs,
 * tunnels, covered passages, elevated ways or area polygons into road lines.
 */
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const APPLY = process.argv.includes('--apply');
const SOURCE = new URL('docs/street-atlas/sources/london-v19-ways-2026-12-23.json', ROOT);
const PRIOR = ['v16-london-geometry.csv', 'v17-london-footways.csv', 'v18-london-footbridges.csv'];
const COLLISION_HOLDS = new Set([
  'ldn-fishermans_hall_wharf', 'ldn-oystergate_walk', 'ldn-pauls_walk', 'ldn-steelyard_passage',
  'ldn-three_barrels_walk', 'ldn-three_cranes_walk', 'ldn-walbrook_wharf',
]);

const csv = (value) => /[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value);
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

function identityReview(key, ways) {
  if (COLLISION_HOLDS.has(key)) return {
    reason: 'scene_collision_hold',
    mapping: 'Identified only; current OSM surface footways remain collision-held; layered/step companions are not flattened',
  };
  if (ways.some((way) => way.tags.area === 'yes')) return {
    reason: 'pedestrian_area_polygon',
    mapping: 'Identified only; current OSM pedestrian area polygon; centerline renderer is inapplicable',
  };
  if (ways.every((way) => way.tags.highway === 'steps')) return {
    reason: 'steps_require_elevation_model',
    mapping: 'Identified only; current OSM steps; elevation-aware stair geometry is not integrated',
  };
  if (ways.some((way) => way.tags.tunnel === 'building_passage')) return {
    reason: 'covered_or_building_passage',
    mapping: 'Identified only; current OSM covered/building-passage geometry; independent levels are not integrated',
  };
  if (ways.some((way) => way.tags.tunnel || Number(way.tags.layer) || way.tags.covered === 'yes')) return {
    reason: 'grade_separated_or_covered_way',
    mapping: 'Identified only; current OSM covered or grade-separated geometry; independent levels are not integrated',
  };
  throw new Error(`Unclassified v19 identity ${key}`);
}

async function main() {
  const source = JSON.parse(await readFile(SOURCE, 'utf8'));
  if (source.license !== 'ODbL-1.0' || source.attribution !== 'OpenStreetMap contributors')
    throw new Error('Unexpected source licence/attribution');
  if (!Array.isArray(source.ways) || source.ways.length !== 59) throw new Error(`Unexpected way count ${source.ways?.length}`);
  const used = new Set();
  for (const name of PRIOR) {
    const parsed = parseCsv(await readFile(new URL(`docs/street-atlas/${name}`, ROOT), 'utf8'));
    for (const row of parsed.rows) used.add(row.street_key);
  }
  const additions = parseCsv(await readFile(new URL('docs/street-atlas/v15-additions.csv', ROOT), 'utf8')).rows;
  const held = additions.filter((row) => row.municipality === 'London' && !used.has(row.street_key));
  if (held.length !== 26) throw new Error(`Unexpected held identity count ${held.length}`);
  const byKey = new Map(held.map((row) => [row.street_key, []]));
  for (const way of source.ways) {
    if (!byKey.has(way.street_key)) throw new Error(`Unexpected source identity ${way.street_key}`);
    if (!Array.isArray(way.geometry) || way.geometry.length < 2) throw new Error(`Incomplete geometry ${way.source_way_id}`);
    byKey.get(way.street_key).push(way);
  }
  if ([...byKey.values()].some((ways) => !ways.length)) throw new Error('A held identity lacks source geometry');
  const reviews = new Map([...byKey].map(([key, ways]) => [key, identityReview(key, ways)]));
  const head = ['street_key','street','source_way_id','source_url','source_timestamp','source_version','highway','surface',
    'area','covered','bridge','tunnel','layer','access','latitude','longitude','point_count','hold_reason','mapping','verification'];
  const rows = source.ways.map((way) => {
    const review = reviews.get(way.street_key), first = way.geometry[0];
    return { street_key: way.street_key, street: way.street, source_way_id: way.source_way_id, source_url: way.source_url,
      source_timestamp: way.source_timestamp, source_version: way.version, highway: way.tags.highway || '',
      surface: way.tags.surface || '', area: way.tags.area || '', covered: way.tags.covered || '', bridge: way.tags.bridge || '',
      tunnel: way.tags.tunnel || '', layer: way.tags.layer || '', access: way.tags.access || '',
      latitude: Number(first.lat).toFixed(7), longitude: Number(first.lon).toFixed(7), point_count: way.geometry.length,
      hold_reason: review.reason, mapping: review.mapping,
      verification: 'Current OSM source metadata and geometry reviewed 2026-12-23; gameplay geometry, access, elevation and field survey unverified' };
  }).sort((a, b) => a.street.localeCompare(b.street) || a.source_way_id - b.source_way_id);
  await writeFile(new URL('docs/street-atlas/v19-london-holds.csv', ROOT), render(head, rows));

  if (APPLY) {
    const inventoryUrl = new URL('docs/street-atlas/ldn.csv', ROOT);
    const inventory = parseCsv(await readFile(inventoryUrl, 'utf8'));
    for (const row of inventory.rows) {
      const review = reviews.get(row.street_key);
      if (!review) continue;
      row.mapping = review.mapping;
      row.verification = 'Positive-length source overlap inside unchanged playable London box; current OSM source metadata and geometry reviewed 2026-12-23; gameplay geometry, access, elevation and field survey unverified';
    }
    await writeFile(inventoryUrl, render(inventory.head, inventory.rows));
  }
  const reasons = {};
  for (const review of reviews.values()) reasons[review.reason] = (reasons[review.reason] || 0) + 1;
  console.log(JSON.stringify({ identities: reviews.size, ways: rows.length, reasons, apply: APPLY }, null, 2));
}

await main();
