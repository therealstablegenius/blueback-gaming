import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRun} from '../../public/genine/core.js';
import {allRoutes} from '../../public/genine/routes.js';
import {ROAD_Y,GRADE_Y,WALK_Y,ROAD_EDGE,WALK_EDGE,CURB_BATTER,WALK_TILE,roadExtent,sidewalkProfile,surfaceData,parkingOffset} from '../../public/genine/road-surface.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
test('metric sidewalk profile meets road and grade, with mirrored 150 mm curb and 4:1 batter',()=>{
 for(const width of [1.8,1.86,2.1])close(parkingOffset(width)-width/2-WALK_EDGE,.30);
 close(WALK_Y-ROAD_Y,.15);close((WALK_Y-ROAD_Y)/CURB_BATTER,4);
 for(const side of [-1,1]){
  const profile=sidewalkProfile(side);
  const outer=side===1?profile.at(-1):profile[0],inner=side===1?profile[0]:profile.at(-1);
  assert.deepEqual(outer,[side*WALK_EDGE,GRADE_Y]);assert.deepEqual(inner,[side*ROAD_EDGE,ROAD_Y]);
  close(Math.abs(outer[0]-inner[0]),1.5);
 }
});
test('both sidewalk batches follow every actual source route; all seams meet, UVs are metric, budget bounded',()=>{
 for(const choice of allRoutes()){
  const r=makeRun(choice.chapterId,choice.routeNumber),[from,to]=roadExtent(r.route,r.length);
  const road=surfaceData(r.route,from,to,[[-ROAD_EDGE,ROAD_Y],[ROAD_EDGE,ROAD_Y]],2*ROAD_EDGE,20);
  const n=road.positions.length/6;
  const expected=2*(n-1);
  for(const side of [-1,1]){
   const d=surfaceData(r.route,from,to,sidewalkProfile(side),WALK_TILE,WALK_TILE);
   assert.equal(d.positions.length,road.positions.length*3);assert.equal(d.indices.length/3,3*expected);
   assert.ok(d.positions.every(Number.isFinite));assert.ok(d.uv.every(Number.isFinite));assert.ok(d.indices.every(i=>i>=0&&i<d.positions.length/3));
   // Same cross-section edge vertices as roadway, no gap at every station.
   for(let i=0;i<n;i++){
    let p=side===1?i*6:(2*n+i)*6+3,q=i*6+(side===1?3:0);
    assert.deepEqual(d.positions.slice(p,p+3),road.positions.slice(q,q+3));
   }
   // Adjacent bands share all positions along their boundary, without welding normals.
   for(let band=0;band<2;band++)for(let i=0;i<n;i++){
    const p=(band*n+i)*6+3,q=((band+1)*n+i)*6;
    assert.deepEqual(d.positions.slice(p,p+3),d.positions.slice(q,q+3));
   }
   close(d.uv[4]-d.uv[0],0);close(d.uv[5]-d.uv[1],4/WALK_TILE);
  }
  assert.ok(n<=Math.ceil((r.length+47)/4)+1);
 }
});
