import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { SHIPS, createRun, step, exportRun } from './maritime-duo/maritime-duo-core.js';

// Compile the actual scene's pure vessel factory with the same pinned Three,
// intentionally without creating a browser renderer or altering the app.
const source=readFileSync(new URL('./maritime-duo/maritime-duo.js',import.meta.url),'utf8');
const start=source.indexOf('const mat='),end=source.indexOf('function build(){');
assert(start>=0 && end>start);
const vessel=new Function('THREE','SHIPS',source.slice(start,end)+'\nreturn vessel;')(THREE,SHIPS);
const aabb=m=>new THREE.Box3().setFromObject(m,true);
const pairs=[[2,1],[25,2],[48,25],[71,48],[72,48]];
const tol=1e-7;
const approx=(a,b,e=tol)=>assert(Math.abs(a-b)<=e,`${a} versus ${b}`);
const overlap=(a,b,axis)=>Math.max(0,Math.min(a.max[axis],b.max[axis])-Math.max(a.min[axis],b.min[axis]));

test('actual original cruise mesh vertical supports contact over translated and rotated poses',()=>{
 const g=vessel('cruise');assert.equal(g.children.length,76);assert.equal(THREE.REVISION,'170');
 let worst=0,detached=0,n=0;
 for(let i=0;i<=100;i++){
  g.rotation.y=-Math.PI+i*2*Math.PI/100;g.position.set(-6+(i%3),0,12-i*.21);g.updateMatrixWorld(true);
  for(const [upper,lower] of pairs){const a=aabb(g.children[upper]),b=aabb(g.children[lower]);const gap=a.min.y-b.max.y;worst=Math.max(worst,Math.abs(gap));if(Math.abs(gap)>tol)detached++;n++;}
 }
 console.log(JSON.stringify({testedSupportPosePairs:n,detached,maxAbsVerticalResidual:worst}));
 assert.equal(detached,0);assert(worst<=tol);
});
test('support footprints remain original, including the intentionally overhanging glass',()=>{
 const g=vessel('cruise');g.updateMatrixWorld(true);
 const coverage=pairs.map(([u,l])=>{const a=aabb(g.children[u]),b=aabb(g.children[l]);return overlap(a,b,'x')*overlap(a,b,'z')/((a.max.x-a.min.x)*(a.max.z-a.min.z));});
 [1,1,1,23/24,1].forEach((n,i)=>approx(coverage[i],n,1e-6));
 const a=aabb(g.children[2]),ray=new THREE.Raycaster();
 let supported=0;
 for(const x of [a.min.x,a.max.x])for(const z of [a.min.z,a.max.z]){
  ray.set(new THREE.Vector3(x,3,z),new THREE.Vector3(0,-1,0));
  if(ray.intersectObject(g.children[1],false).length)supported++;
 }
 assert.equal(supported,4);
 const glass=aabb(g.children[71]),stack=aabb(g.children[72]);assert(glass.max.z<stack.min.z);
 console.log(JSON.stringify({supportFootprintCoverage:coverage,deckCornerRays:supported}));
});
test('all 66 original window bands and mullions remain at their profile-local offset and sizes',()=>{
 const g=vessel('cruise');
 for(let tier=0;tier<3;tier++){
  const base=2+tier*23,w=SHIPS.cruise.beam*(.8-tier*.1),d=SHIPS.cruise.length*(.65-tier*.11),p=g.children[base].position;
  for(let side=0;side<2;side++){
   const sign=side===0?-1:1,off=base+1+side*11,band=g.children[off];
   approx(band.position.y-p.y,.04);approx(band.position.x,sign*w*.501);approx(band.position.z,p.z);
   approx(band.geometry.parameters.height,.15);approx(band.geometry.parameters.depth,d*.87);
   for(let k=0;k<10;k++){const m=g.children[off+1+k];approx(m.position.y-p.y,.04);approx(m.position.x,sign*w*.505);approx(m.position.z,p.z-d*.39+k*d*.086);approx(m.geometry.parameters.height,.16);}
  }
 }
});
test('the unchanged model hull/outline and cargo remain original and deterministic run is finite',()=>{
 const cruise=vessel('cruise');assert.equal(cruise.children[0].position.y,-.10);assert.equal(cruise.children[1].position.y,.56);assert.equal(cruise.children[75].type,'LineSegments');
 const cargo=vessel('cargo');assert.equal(cargo.children[2].position.y,.97);assert.equal(cargo.children[3].position.y,1.56);assert.equal(cargo.children[4].position.y,1.79);
 const replay=()=>{const r=createRun();for(let i=0;i<3600;i++)step(r,{thrust:i%300<90?1:-.15,steer:i%240<100?.3:-.3,brake:i%360>=300});return exportRun(r);};
 assert.deepEqual(replay(),replay());
});
