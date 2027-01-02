import test from 'node:test';
import assert from 'node:assert/strict';
import {auditSyntheticZoning as audit} from './parcel-zoning-audit.mjs';
import {toyFixture} from './parcel-zoning-fixture.mjs';
const base=(args={})=>({...toyFixture(),parcels:[[0,0,10,10]],
  zones:[{code:'DEMO-A',box:[0,0,10,10]}],overlays:[],...args});
test('eight fictional parcels, conserved area, all geometry classes and rule outcomes',()=>{
  const r=audit(toyFixture());
  assert.deepEqual(r.counts,{parcels:8,overlappingParcelRecords:0,
    noBaseCoverage:1,partialBaseCoverage:1,overlappingBaseCoverage:1,
    completeSingleZone:4,completeSplitZone:1,overlayIntersection:1,
    syntheticUseEvaluated:3,syntheticUseHeld:5,
    exampleAllowed:1,exampleConditional:1,exampleNotListed:1});
  assert.equal(r.areaQA.parcelRecordArea,800);
  assert.equal(r.areaQA.gap,150);assert.equal(r.areaQA.multipleCoverage,40);
  assert.equal(r.areaQA.singleCoverage,610);assert.equal(r.areaQA.sumsMatch,true);
  assert.equal(r.realWorldEligible,false);assert.equal(r.permitDetermination,null);
});
test('touching boundary and same-code disjoint pieces are not overlapping',()=>{
  const r=audit(base({zones:[{code:'DEMO-A',box:[0,0,5,10]},
    {code:'DEMO-A',box:[5,0,10,10]},{code:'DEMO-B',box:[10,0,20,10]}],
    overlays:[[10,0,20,10]]}));
  assert.equal(r.counts.completeSingleZone,1);assert.equal(r.counts.overlayIntersection,0);
  assert.equal(r.counts.exampleAllowed,1);
});
test('even identical same-code rectangles are overlap and cannot produce an outcome',()=>{
  const r=audit(base({zones:Array(2).fill({code:'DEMO-A',box:[0,0,10,10]})}));
  assert.equal(r.areaQA.multipleCoverage,100);assert.equal(r.counts.syntheticUseHeld,1);
  assert.equal(r.counts.exampleAllowed,0);
});
test('two parcel records overlap: both held, aggregate is not unique land area',()=>{
  const r=audit(base({parcels:[[0,0,5,5],[3,3,8,8]]}));
  assert.equal(r.counts.overlappingParcelRecords,2);assert.equal(r.counts.syntheticUseHeld,2);
  assert.equal(r.holdReasons.parcelGeometryOverlap,2);assert.equal(r.areaQA.parcelRecordArea,50);
});
test('overlap and gap in same parcel are not double counted, overlap holds',()=>{
  const r=audit(base({zones:[{code:'DEMO-A',box:[0,0,4,10]},{code:'DEMO-B',box:[2,0,5,10]}]}));
  assert.equal(r.areaQA.gap,50);assert.equal(r.areaQA.multipleCoverage,20);
  assert.equal(r.areaQA.singleCoverage,30);assert.equal(r.counts.overlappingBaseCoverage,1);
});
test('split districts are unresolved even when both toy rules allow',()=>{
  const r=audit(base({zones:[{code:'DEMO-A',box:[0,0,5,10]},{code:'DEMO-B',box:[5,0,10,10]}],
    rules:{'DEMO-A':'example-allowed','DEMO-B':'example-allowed'}}));
  assert.equal(r.counts.completeSplitZone,1);assert.equal(r.counts.syntheticUseHeld,1);
});
test('unknown overlay completeness, present overlays, stale or absent dates fail closed',()=>{
  for(const args of [{overlaysComplete:false},{overlays:[[1,1,2,2]]},
    {overlayAsOf:'2026-12-26'},{overlayAsOf:null,overlaysComplete:false},
    {zoningAsOf:'2026-12-26'},{ruleThrough:'2026-12-26'},{ruleFrom:'2026-12-28'},{rules:{}}]){
    const r=audit(base(args));assert.equal(r.counts.syntheticUseHeld,1);
    assert.equal(r.counts.syntheticUseEvaluated,0);
  }
});
test('effective period endpoints inclusive and empty fixtures not coverage',()=>{
  const r=audit(base({ruleFrom:'2026-12-27',ruleThrough:'2026-12-27'}));
  assert.equal(r.counts.syntheticUseEvaluated,1);
  const q=audit(base({parcels:[],zones:[]}));
  assert.equal(q.counts.parcels,0);assert.equal(q.evidence.actualCoverageDenominator,null);
  assert.equal(q.realWorldEligible,false);
});
test('strict input: reject official CRS, unexpected personal fields, actual zone codes, dates and malformed boxes',()=>{
  for(const args of [{coordinateSpace:'EPSG:4326'},
    {parcels:[{box:[0,0,10,10],owner:'PRIVATE'}]},
    {zones:[{code:'DEMO-A',box:[0,0,10,10],address:'PRIVATE'}]},
    {zones:[{code:'R-6',box:[0,0,10,10]}]}, {rules:{'DEMO-A':'permitted'}},
    {parcelAsOf:'2026-02-30'}, {overlayAsOf:null}, {ruleFrom:'2027-01-01'},
    {parcels:[[0,0,0,10]]},{parcels:[[-1,0,5,10]]},{parcels:[[0,0,5.5,10]]},
    {parcels:[[0,0,5000,10]]},{secret:'PRIVATE'}])
    assert.throws(()=>audit(base(args)),/unsupported synthetic parcel fixture/);
});
test('geometry budgets and finite limits',()=>{
  assert.throws(()=>audit(base({parcels:Array(129).fill([0,0,1,1])})));
  assert.throws(()=>audit(base({zones:Array(65).fill({code:'DEMO-A',box:[0,0,1,1]})})));
  const zones=Array.from({length:64},(_,i)=>({code:'DEMO-A',box:[i,i,200-i,200-i]}));
  assert.throws(()=>audit(base({parcels:Array(128).fill([0,0,200,200]),zones})),/work budget/);
});
test('aggregate output is deterministic under order changes and does not mutate or export records',()=>{
  const f=toyFixture(), before=JSON.stringify(f), r=audit(f);
  assert.equal(JSON.stringify(f),before);
  assert.deepEqual(r,audit({...f,parcels:[...f.parcels].reverse(),zones:[...f.zones].reverse()}));
  const out=JSON.stringify(r);
  for(const token of ['"box"','"zones"','"rules"','DEMO-A','DEMO-B','DEMO-C','"overlays"','[0,0,10,10]'])
    assert.ok(!out.includes(token),token);
  assert.equal(r.evidence.realCRS,null);assert.equal(r.evidence.horizontalAccuracyM,null);
  assert.equal(r.evidence.playable,null);
});
test('100 seeded coverage cases agree with an independent integer-cell brute-force oracle',()=>{
  let seed=232;
  const n=limit=>{seed=(1664525*seed+1013904223)>>>0;return seed%limit;};
  for(let run=0;run<100;run++){
    const zones=Array.from({length:n(12)},()=>{
      const x=n(10),y=n(10);
      return {code:n(2)?'DEMO-A':'DEMO-B',box:[x,y,x+1+n(10-x),y+1+n(10-y)]};
    });
    let gap=0,single=0,multiple=0;
    for(let x=0;x<10;x++)for(let y=0;y<10;y++){
      const hits=zones.reduce((sum,{box:b})=>sum+Number(x>=b[0]&&x<b[2]&&y>=b[1]&&y<b[3]),0);
      if(!hits)gap++;else if(hits===1)single++;else multiple++;
    }
    const r=audit(base({zones}));
    assert.equal(r.areaQA.gap,gap);assert.equal(r.areaQA.singleCoverage,single);
    assert.equal(r.areaQA.multipleCoverage,multiple);assert.equal(r.areaQA.sumsMatch,true);
  }
});
