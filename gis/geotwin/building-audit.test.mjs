import test from 'node:test';
import assert from 'node:assert/strict';
import {auditLegacyTile,GRID} from './building-audit.mjs';
import {referenceFixture} from './reference.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const sq=[10,20,30,20,30,40,10,40];
const tile=(b=[],other={})=>({v:1,c:45,r:64,b,missing:[],...other});
const inspect=(b,other={})=>auditLegacyTile(tile(b,other),{inputClass:'synthetic-fixture'});
test('actual pinned encoder/decoder + address-fill fixture, no fetch or map changes',async()=>{
  const {report,raw,decoded}=await referenceFixture();
  assert.ok(raw.b.length>0);
  assert.equal(report.layer.counts.encodedEntries,raw.b.length);
  assert.equal(report.layer.counts.validOutlineEntries,raw.b.length);
  assert.ok(report.layer.counts.validEntriesWithReportedHeight>0);
  assert.ok(report.layer.counts.validEntriesWithoutReportedHeight>0);
  assert.ok(report.projection.simulatedAddressFillEntries>0);
  assert.equal(report.projection.entries,decoded.buildings.length);
  assert.equal(report.projection.countConsistent,true);
  assert.equal(report.surveyGate.eligible,false);
  assert.equal(report.tile.playable,null);
});
test('valid positive height is NOT survey, elevation or accuracy certification',()=>{
  const r=inspect([[45,1,sq]]);
  assert.equal(r.layer.reportedHeightFraction,1);
  assert.equal(r.evidence.horizontalAccuracyM,null);
  assert.equal(r.evidence.verticalAccuracyM,null);
  assert.equal(r.evidence.groundElevationM,null);
  assert.equal(r.evidence.roofElevationM,null);
  assert.equal(r.evidence.verticalDatum,null);
  assert.equal(r.evidence.sourceCoverageDenominator,null);
  assert.equal(r.evidence.acquisitionDate,null);
  assert.equal(r.evidence.retrievalDate,null);
  assert.equal(r.evidence.exactDistributionLicense,null);
  assert.equal(r.surveyGate.eligible,false);
});
test('height sentinel and invalid inputs have separate denominators',()=>{
  const r=inspect([[0,1,sq],[-1,1,sq],['5',1,sq],[25,1,sq],[10,1,[1,2,3]]]);
  assert.equal(r.layer.counts.validEntriesWithoutReportedHeight,1);
  assert.equal(r.layer.counts.validEntriesWithInvalidHeight,2);
  assert.equal(r.layer.counts.validEntriesWithReportedHeight,1);
  assert.equal(r.layer.reportedHeightFraction,.25);
  assert.equal(r.layer.counts.invalidOutlineEntries,1);
});
test('exact duplicate ring identified across winding and vertex start, conflicts reported',()=>{
  const b=[30,20,30,40,10,40,10,20],c=[30,40,30,20,10,20,10,40,30,40];
  const r=inspect([[15,1,sq],[15,1,b],[20,2,c]]);
  assert.equal(r.layer.counts.uniqueValidOutlines,1);
  assert.equal(r.layer.counts.exactDuplicateOutlineEntries,2);
  assert.equal(r.layer.counts.duplicateHeightOrKindConflicts,1);
});
test('nearby different footprints not deduplicated',()=>{
  assert.equal(inspect([[12,1,sq],[12,1,sq.map((n,i)=>n+(i%2?0:1))]]).layer.counts.uniqueValidOutlines,2);
});
test('invalid rings incl self-crossing, duplicate vertices, backtrack, fractional, overflow',()=>{
  const rings=[[0,0,20,20,0,20,20,0],[0,0,20,0,20,20,20,0,0,20],
    [0,0,20,0,10,0,20,20,0,20],[0,0,20,0,40,0],
    [0,0,20.5,0,20,20],[0,0,2000000,20,20,20],sq.slice(0,7)];
  const r=inspect(rings.map(a=>[10,1,a]));
  assert.equal(r.layer.counts.invalidOutlineEntries,rings.length);
  assert.equal(r.layer.reportedHeightFraction,null);
});
test('concave simple and cross-tile offsets can remain valid',()=>{
  const r=inspect([[10,1,[-20,0,20,0,20,10,5,10,5,20,-20,20]]]);
  assert.equal(r.layer.counts.validOutlineEntries,1);
});
test('missing, contradictory and empty source layers do not imply no buildings',()=>{
  assert.equal(inspect([],{missing:['buildings']}).layer.sourceStatus,'missing-layer');
  const inconsistent=inspect([[15,1,sq]],{missing:['buildings']});
  assert.equal(inconsistent.layer.sourceStatus,'contradictory-missing-layer');
  assert.equal(inconsistent.layer.reportedHeightFraction,null);
  assert.equal(inspect([]).layer.sourceStatus,'empty-response-not-proof-of-no-buildings');
  assert.equal(inspect([]).layer.reportedHeightFraction,null);
});
test('grid coverage is not playability, including the handbuilt mission core',()=>{
  assert.equal(inspect([]).tile.coverage,'stream-grid-catalog-not-verified');
  assert.equal(inspect([],{c:44,r:67}).tile.coverage,'handbuilt-mission-core-not-verified');
  assert.equal(inspect([],{c:44,r:67}).tile.playable,null);
  for(const opts of [{v:2},{c:GRID.cols},{r:-1},{c:1.5},{missing:['x']},{missing:['buildings','buildings']}])assert.throws(()=>inspect([],opts));
  assert.throws(()=>auditLegacyTile(tile(),{inputClass:'official-survey'}));
});
test('projection checks counts and fails closed for missing addresses or geometry',()=>{
  for(const missing of [['addresses'],['buildings']]) {
    const r=auditLegacyTile(tile([[10,1,sq]],{missing}),{projectedBuildings:[{}, {made:true}]});
    assert.equal(r.projection.countConsistent,false);
  }
  assert.equal(auditLegacyTile(tile([[10,1,sq]]),{projectedBuildings:[{made:'true'}]}).projection.countConsistent,false);
  assert.equal(auditLegacyTile(tile([[10,1,sq]]),{projectedBuildings:[]}).projection.countConsistent,false);
  assert.equal(auditLegacyTile(tile([[10,1,sq]]),{projectedBuildings:[{}, {made:true}]}).projection.countConsistent,true);
  assert.equal(inspect([]).projection,null);
});
test('only aggregate output; source attributes, coordinates and address data never emitted',()=>{
  const t=tile([[10,1,[12345,23456,12346,23456,12346,23457]]],{a:[['PRIVATE-ADDRESS']],n:['PRIVATE-STREET'],source:'SECRET',secret:'SECRET'});
  const before=JSON.stringify(t);
  const r=JSON.stringify(auditLegacyTile(t,{projectedBuildings:[{made:true,secret:'SECRET',coords:[12345,23456]}]}));
  assert.equal(JSON.stringify(t),before);
  for(const token of ['PRIVATE-ADDRESS','PRIVATE-STREET','SECRET','12345','23456'])assert.ok(!r.includes(token));
  assert.ok(!r.includes('pts'));
});
test('size and record-schema bounds',()=>{
  assert.throws(()=>auditLegacyTile(tile(Array(10001).fill([1,1,sq]))));
  assert.throws(()=>auditLegacyTile(tile(Array(20).fill([1,1,Array(1024).fill(0)]))),/work budget/);
  assert.equal(inspect([null,[1,1,sq,'extra'],[1,9,sq]]).layer.counts.invalidOutlineEntries,2);
  assert.equal(inspect([[1,9,sq]]).layer.counts.invalidKindEntries,1);
});

test('offline CLI emits aggregate only and refuses malformed or oversized input',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'geotwin-cli-'));
  try {
    const path=join(dir,'local.json'), cli=fileURLToPath(new URL('./audit-file.mjs',import.meta.url));
    await writeFile(path,JSON.stringify(tile([[10,1,sq]],{a:['PRIVATE']})));
    const run=()=>spawnSync(process.execPath,[cli,path],{encoding:'utf8'});
    let r=run(); assert.equal(r.status,0,r.stderr);
    assert.equal(JSON.parse(r.stdout).inputClass,'legacy-unverified');
    assert.ok(!r.stdout.includes('PRIVATE'));
    await writeFile(path,'{'); r=run(); assert.equal(r.status,1);
    assert.equal(r.stdout,'');
    await writeFile(path,' '.repeat(8_000_001)); r=run(); assert.equal(r.status,1);
    assert.equal(r.stdout,'');
  } finally {await rm(dir,{recursive:true,force:true});}
});
