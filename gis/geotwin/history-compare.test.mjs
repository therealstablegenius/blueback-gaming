import test from 'node:test';
import assert from 'node:assert/strict';
import {compareToyParkSnapshots} from './history-compare.mjs';
import {toyParkSnapshot} from './history-fixture.mjs';

function runHistoryCases(test, A, compare, fixture) {
  const pick = (startYear = 2022, endYear = 2025) => ({startYear, endYear});
  const normal = () => [fixture(2022, [10,20,30]), fixture(2023,[20,"withheld",40]),fixture(2025,[25,35,40])];
  test("complete endpoints, explicit gap and withheld intermediate", () => {
    const r=compare(normal(),pick());
    A.deepEqual(r.timeline.map(x=>x.total),[60,null,null,100]);
    A.equal(r.timeline[1].coverage.withheld,1);
    A.equal(r.timeline[2].status,"snapshot-missing");
    A.equal(r.comparison.delta,40); A.equal(r.comparison.percentChange,66.67);
    A.equal(r.provenance.playability,"not-mapped-or-verified");
  });
  test("selection is exact, never interpolated", () => {
    const r=compare([fixture(2022,[10,20,30]),fixture(2024,[20,20,20])],pick(2022,2024));
    A.equal(r.timeline[1].total,null);
    const gap=compare([fixture(2022,[1,2,3])],pick(2022,2023));
    A.equal(gap.comparison.status,"missing-or-incomplete-endpoint"); A.equal(gap.comparison.delta,null);
  });
  test("withheld endpoint prevents subtotal, delta and percentage", () => {
    const r=compare([fixture(2022,[1,2,3]),fixture(2023,[500,"withheld",600])],pick(2022,2023));
    A.equal(r.timeline[1].total,null); A.equal(r.comparison.delta,null);
    A.equal(r.comparison.percentChange,null); A.equal(r.timeline[1].coverage.withheld,1);
  });
  test("omitted cell and explicit unavailable are unknown", () => {
    const r=compare([fixture(2022,[10,20]),fixture(2023,[10,null,30])],pick(2022,2023));
    A.deepEqual(r.timeline.map(x=>x.coverage),[{reported:2,unavailable:1,withheld:0},{reported:2,unavailable:1,withheld:0}]);
    A.equal(r.comparison.delta,null);
  });
  test("reported zero is not missing; percentage from zero undefined", () => {
    const r=compare([fixture(2022,[0,0,0]),fixture(2023,[10,0,0])],pick(2022,2023));
    A.equal(r.timeline[0].total,0); A.equal(r.comparison.delta,10);
    A.equal(r.comparison.percentChange,null);
  });
  test("negative change and percent preserved", () => {
    const r=compare([fixture(2022,[100,100,100]),fixture(2023,[75,75,75])],pick(2022,2023));
    A.equal(r.comparison.delta,-75); A.equal(r.comparison.percentChange,-25);
  });
  test("boundary revision mismatch holds comparison", () => {
    const data=normal(); data[2].provenance.boundaryRevision="toy-boundary-2";
    const r=compare(data,pick()); A.equal(r.comparison.status,"boundary-revision-mismatch"); A.equal(r.comparison.delta,null);
  });
  test("release revision mismatch holds comparison", () => {
    const data=normal(); data[2].provenance.releaseRevision="toy-release-2";
    const r=compare(data,pick()); A.equal(r.comparison.status,"release-revision-mismatch"); A.equal(r.comparison.delta,null);
  });
  test("matching alternate fixture revisions may compare", () => {
    const data=normal(); for (const s of data) { s.provenance.boundaryRevision="toy-boundary-2"; s.provenance.releaseRevision="toy-release-2"; }
    A.equal(compare(data,pick()).comparison.delta,40);
  });
  test("duplicate or out-of-range years rejected", () => {
    A.throws(()=>compare([fixture(2022,[1,2,3]),fixture(2022,[4,5,6])],pick()));
    A.throws(()=>compare([fixture(2021,[1,2,3])],pick()));
  });
  test("window is strictly ascending, bounded and integer", () => {
    for (const p of [pick(2023,2023),pick(2024,2022),pick(2000,2025),pick(2022.5,2025),pick(2022,2026)])
      A.throws(()=>compare([],p));
  });
  test("dates and chronology cannot be fabricated by formatting", () => {
    for(const overrides of [{snapshotDate:"2022-12-30"},{releaseDate:"2022-12-30"},{releaseDate:"2023-02-30"},{releaseDate:"2027-01-01"},{releaseDate:"2023-1-15"}])
      A.throws(()=>compare([fixture(2022,[1,2,3],overrides)],pick()));
  });
  test("real, unknown, static, simulated and live provenance rejected", () => {
    for (const authority of ["official-static","historical-real","live-sensor","simulation","unreviewed"]) {
      const s=fixture(2022,[1,2,3]); s.provenance.authority=authority;
      A.throws(()=>compare([s],pick()));
    }
    for (const [key,value] of [["license","unknown"],["metric","emergency-incidents"],["unit","square-metre"],["scale","GPS"],["releaseRevision","real"],["reportingRule","unknown"]]) {
      const s=fixture(2022,[1,2,3]); s.provenance[key]=value;
      A.throws(()=>compare([s],pick()));
    }
  });
  test("no coordinates, actual identities, geometry or unknown keys accepted", () => {
    for (const key of ["latitude","longitude","patient","responder","geometry","address","personId"]) {
      const s=fixture(2022,[1,2,3]); s.cells[0][key]=0; A.throws(()=>compare([s],pick()));
    }
    const s=fixture(2022,[1,2,3]); s.cells[0].area="real-district"; A.throws(()=>compare([s],pick()));
  });
  test("suppressed row may not include a hidden value", () => {
    for (const state of ["unavailable","withheld"]) {
      const s=fixture(2022,[1,2,3]); s.cells[0].state=state;
      A.throws(()=>compare([s],pick()));
    }
  });
  test("invalid amounts and duplicate cells rejected", () => {
    for (const value of [-1,1001,0.1,NaN,Infinity,"7",null]) {
      const s=fixture(2022,[1,2,3]); s.cells[0].value=value;
      A.throws(()=>compare([s],pick()));
    }
    const s=fixture(2022,[1,2,3]); s.cells[1].area=s.cells[0].area; A.throws(()=>compare([s],pick()));
  });
  test("array bounds and unexpected own keys enforced", () => {
    A.throws(()=>compare(Array(13).fill(fixture(2022,[1,2,3])),pick()));
    A.throws(()=>compare([fixture(2022,[1,2,3,4])],pick()));
    A.throws(()=>compare([], {...pick(),coordinates:[]}));
    const s=fixture(2022,[1,2,3]); s[Symbol("hidden")]=1; A.throws(()=>compare([s],pick()));
  });
  test("empty input yields all missing periods and no fabricated known values", () => {
    const r=compare([],pick()); A.deepEqual(r.timeline.map(x=>x.status),Array(4).fill("snapshot-missing")); A.equal(r.comparison.delta,null);
  });
  test("order-invariant and output detached from inputs", () => {
    const data=normal(), before=JSON.stringify(data), result=compare(data,pick());
    A.equal(JSON.stringify(data),before);
    const reversed=data.map(s=>({...s,cells:[...s.cells].reverse()})).reverse();
    A.deepEqual(compare(reversed,pick()),result);
    data[0].cells[0].value=999;
    A.equal(result.timeline[0].total,60);
  });
  test("seeded independent sum/delta oracle for 200 paired fixtures", () => {
    let seed=0x23cdec28;
    const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
    for(let n=0;n<200;n++){
      const a=[rnd()%1001,rnd()%1001,rnd()%1001],b=[rnd()%1001,rnd()%1001,rnd()%1001];
      const s1=a[0]+a[1]+a[2],s2=b[0]+b[1]+b[2];
      const r=compare([fixture(2022,a),fixture(2023,b)],pick(2022,2023));
      A.equal(r.timeline[0].total,s1);A.equal(r.timeline[1].total,s2);A.equal(r.comparison.delta,s2-s1);
    }
  });
}

runHistoryCases(test, assert, compareToyParkSnapshots, toyParkSnapshot);
