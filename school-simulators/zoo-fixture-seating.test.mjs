import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {M} from './zoo/zoo-core.js';
const room=readFileSync(new URL('./zoo/zoo-room.js',import.meta.url),'utf8');
const modelSource=readFileSync(new URL('../axiom0-casino/floor/practice3d-models.js',import.meta.url),'utf8');
// Native original primitive constructors, not a mesh substitute; these three model
// branches use only Three, not the vehicle-only dependencies imported by the module.
const model=new Function('THREE',modelSource.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn model;')(THREE);
const boxSource=room.split('\n').find(s=>s.startsWith('function box('));
const begin=room.indexOf('function seatFixture('),end=room.indexOf('// Exact dimensions/materials preserved',begin);
assert(begin>=0&&end>begin);
const production=room.slice(begin,end);
const setup=new Function('THREE','M','model',boxSource+'\n'+production+'\nreturn {box,seatFixture,buildFixtures};')(THREE,M,model);
const unseated=new Function('THREE','M','model',boxSource+'\n'+production.slice(production.indexOf('function buildFixtures(')).replace(/seatFixture\([^;]+\);/g,'')+'\nreturn {box,buildFixtures};')(THREE,M,model);
const bound=o=>new THREE.Box3().setFromObject(o,true);
const mat=new THREE.MeshStandardMaterial();
function fixture(factory){
 const scene=new THREE.Scene();
 // Existing support literals must be exact in the original room draw code.
 assert(room.includes('const aisle=box(scene,6.2,.025,1.12,0,M.groundY-.0135,M.animalZ,earth)'));
 assert(room.includes('const refuge=box(scene,1.95,.018,1.18,0,M.groundY-.009,M.animalZ,mat(0x5a7353))'));
 assert(room.includes('({fixtureL,fixtureR,obstacle}=buildFixtures(scene,aisle,refuge,accent,metal))'));
 const aisle=factory.box(scene,6.2,.025,1.12,0,M.groundY-.0135,M.animalZ,mat);
 const refuge=factory.box(scene,1.95,.018,1.18,0,M.groundY-.009,M.animalZ,mat);
 const props=factory.buildFixtures(scene,aisle,refuge,mat,mat);
 const pads=scene.children.filter(o=>o.isMesh&&o.geometry.parameters.width===.79);
 assert.equal(pads.length,2);
 return {scene,props,aisle,refuge,pads};
}
const profile=(o)=>{
 let meshes=0,triangles=0;
 o.traverse(m=>{if(m.isMesh){meshes++;triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;}});
 const b=bound(o);return {origin:o.position.toArray(),scale:o.scale.toArray(),rotation:o.rotation.y,horizontal:[b.min.x,b.max.x,b.min.z,b.max.z],height:b.max.y-b.min.y,lowest:b.min.y,meshes,triangles};
};
test('existing three props contact actual supporting mesh, not model origin; x/z envelopes unchanged',()=>{
 const prior=fixture(unseated),next=fixture(setup);
 const names=['fixtureL','fixtureR','obstacle'],oldGaps=[.0125,.03725,-.031];
 const metrics=[];
 for(const [i,key] of names.entries()){
  const a=profile(prior.props[key]),b=profile(next.props[key]);
  const p=i<2?prior.pads[i]:prior.refuge,q=i<2?next.pads[i]:next.refuge;
  const gap0=a.lowest-bound(p).max.y,gap1=b.lowest-bound(q).max.y;
  assert(Math.abs(gap0-oldGaps[i])<1e-7,key+' baseline');
  assert(Math.abs(gap1)<1e-12,key+' seating');
  assert.deepEqual(a.horizontal,b.horizontal);assert.deepEqual(a.scale,b.scale);assert.equal(a.rotation,b.rotation);
  assert.equal(a.meshes,b.meshes);assert.equal(a.triangles,b.triangles);assert(Math.abs(a.height-b.height)<1e-12);
  if(i===2){
   assert(b.horizontal[0]<bound(next.refuge).max.x&&b.horizontal[1]>bound(next.refuge).min.x);
   assert(Math.abs(b.lowest-bound(next.aisle).max.y-.001)<1e-7,'highest overlapping refuge avoids clipping into mat');
  }
  metrics.push({key,beforeGap:gap0,afterGap:gap1,meshCount:b.meshes,triangles:b.triangles,horizontal:b.horizontal,originBefore:a.origin,originAfter:b.origin});
 }
 console.log('ZOO_FIXTURE_NATIVE '+JSON.stringify(metrics));
});
test('seating is idempotent and a missing horizontal support fails closed',()=>{
 const f=fixture(setup),o=f.props.obstacle,y=o.position.y;
 setup.seatFixture(o,[f.aisle,f.refuge]);assert(Math.abs(o.position.y-y)<1e-12);
 const remote=setup.box(f.scene,.1,.1,.1,99,99,99,mat);
 assert.throws(()=>setup.seatFixture(o,[remote]),/Invalid classroom fixture support/);
 assert(Math.abs(o.position.y-y)<1e-12);
});
