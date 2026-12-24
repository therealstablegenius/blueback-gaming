#!/usr/bin/env node
/**
 * Reproduce the reviewed v18 London pedestrian-bridge batch.
 *
 * The input is the dated, bounded Overpass response retained outside Git. The
 * script validates provenance, tags and every integrated vertex. It does not
 * download data or mutate the atlas.
 */
import { readFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);
const sourceFlag = process.argv.indexOf('--source');
const SOURCE = sourceFlag >= 0 ? process.argv[sourceFlag + 1]
  : new URL('.cache/street-atlas/london-footways-2026-12-23.json', ROOT);
const SOURCE_DATE = '2026-12-23T12:10:49Z';
const WIDTH = 3.2;
const EXPECTED = new Map([
  [4254120, 'GOLDEN JUBILEE BRIDGES'], [4254123, 'GOLDEN JUBILEE BRIDGES'],
  [186931859, 'GOLDEN JUBILEE BRIDGES'], [3713268, 'MILLENNIUM BRIDGE'],
  [7225356, 'MILLENNIUM BRIDGE'], [7225360, 'MILLENNIUM BRIDGE'],
  [7225364, 'MILLENNIUM BRIDGE'], [7225371, 'MILLENNIUM BRIDGE'],
]);

const payload = JSON.parse(await readFile(SOURCE, 'utf8'));
const crossings = await readFile(new URL('axiom0-casino/floor/london-crossings.js', ROOT), 'utf8');
const bridgeBlock = crossings.split('export const sourceLondonFootbridges = [', 2)[1].split('];', 1)[0];
const sourceLondonFootbridges = JSON.parse(`[${bridgeBlock.replace(/,\s*$/, '')}]`);
if (payload?.osm3s?.timestamp_osm_base !== SOURCE_DATE) {
  throw Error(`Unexpected source date ${payload?.osm3s?.timestamp_osm_base}`);
}
const sourceWays = new Map((payload.elements || [])
  .filter((element) => element.type === 'way').map((element) => [Number(element.id), element]));
if (sourceLondonFootbridges.length !== EXPECTED.size) throw Error('Unexpected integrated way count');

let points = 0, renderedSegments = 0, lengthM = 0;
for (const [id, name, width, geometry] of sourceLondonFootbridges) {
  if (EXPECTED.get(id) !== name || width !== WIDTH) throw Error(`Unexpected integrated row ${id}`);
  const source = sourceWays.get(id);
  if (!source) throw Error(`Source way ${id} missing`);
  const tags = source.tags || {};
  if (tags.highway !== 'footway' || tags.bridge !== 'yes' || !Number(tags.layer)) {
    throw Error(`Way ${id} is not an elevated footway bridge`);
  }
  const expectedGeometry = source.geometry.map(({ lon, lat }) => [lon, lat]);
  if (JSON.stringify(geometry) !== JSON.stringify(expectedGeometry)) throw Error(`Geometry drift ${id}`);
  points += geometry.length;
  for (let index = 1; index < geometry.length; index++) {
    const [lonA, latA] = geometry[index - 1], [lonB, latB] = geometry[index];
    const metres = Math.hypot((lonB - lonA) * 111320 * Math.cos((latA + latB) * Math.PI / 360),
      (latB - latA) * 111320);
    lengthM += metres;
    if (metres >= 1) renderedSegments++;
  }
}
if (points !== 22 || renderedSegments !== 14) {
  throw Error(`Unexpected reviewed geometry: ${points} points, ${renderedSegments} rendered segments`);
}

console.log(JSON.stringify({ sourceDate: SOURCE_DATE, identities: 2, ways: EXPECTED.size,
  points, renderedSegments, sourceLengthM: Number(lengthM.toFixed(1)), modelWidthM: WIDTH,
  drivingPermissionInferred: false }, null, 2));
