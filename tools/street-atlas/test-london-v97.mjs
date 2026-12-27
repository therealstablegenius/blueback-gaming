import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../..'),d=resolve(root,'docs/street-atlas/sources');
const load=n=>JSON.parse(readFileSync(resolve(d,'london-v97-'+n+'.json')));
test('New Globe Walk preserves current Emerson Street name seam and excludes permit-only continuation',()=>{
 const source=load('selected-source'),controls=load('controls'),ogr=load('ogr-ways'),w=source.ways[0];
 const g=id=>ogr.features.find(f=>f.properties.osm_id===String(id)).geometry.coordinates;
 assert.equal(w.source_id,60908712);assert.deepEqual(w.coordinates,g(60908712));assert.deepEqual(w.coordinates[0],g(4253886).at(-1));assert.deepEqual(w.coordinates.at(-1),g(507871336)[0]);
 assert.equal(controls.nodes['4972970387'].tags.highway,'give_way');
 assert.equal(controls.ways.find(x=>x.id===507871336).tags.motor_vehicle,'permit');
 const code=readFileSync(resolve(root,'axiom0-casino/floor/truth-ave-atlas.js'),'utf8');
 assert.ok(!/\[507871336,/.test(code),'permit-only way not bundled');
 const actual=JSON.parse(execFileSync(process.execPath,[resolve(root,'tools/street-atlas/replay-london-v92.mjs'),root,resolve(d,'london-v97-selected-probes.jsonl')],{encoding:'utf8'}));
 assert.equal(actual.exactSourceMappedSamples,5);assert.equal(actual.sourceMappedNameMatches,5);assert.ok(actual.maxSourceMappedMidpointOffsetM<.001);assert.ok(actual.maxGPSRoundingErrorM<.1);
});
