import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {makeWorld,disposeWorld} from '../src/world.js';
import {LEVELS} from '../src/levels.js';
import {objectivePositions} from '../src/systems/Adventure.js';

globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
const EPS=2e-6,close=(a,b)=>assert.ok(Math.abs(a-b)<EPS,`${a} != ${b}`);
const box=o=>new THREE.Box3().setFromObject(o);
const make=i=>makeWorld(LEVELS[i],objectivePositions(i));
const named=w=>w.group.getObjectByName('industrial-side-cylinder-pedestals');
const cyl=(o,r,h)=>o.geometry?.type==='CylinderGeometry'&&!o.isInstancedMesh&&o.geometry.parameters.radiusTop===r&&o.geometry.parameters.radiusBottom===r&&o.geometry.parameters.height===h;
const original=w=>w.group.children.filter(o=>cyl(o,.3,3));
const within=(a,b)=>a.min.x>=b.min.x-EPS&&a.max.x<=b.max.x+EPS&&a.min.z>=b.min.z-EPS&&a.max.z<=b.max.z+EPS;
const knownParts=ins=>{
 if(!ins)return [];ins.geometry.computeBoundingBox();const m=new THREE.Matrix4();
 return Array.from({length:ins.count},(_,i)=>{ins.getMatrixAt(i,m);return ins.geometry.boundingBox.clone().applyMatrix4(m);});
};
const tris=o=>(o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3)*(o.isInstancedMesh?o.count:1);
const boxDims=o=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters;
for(const i of [5,7]){
 test(`Chapter ${i+1}: original six boiler bodies, moving pistons, side cylinders, obstacle and marker locations unchanged`,()=>{
  const w=make(i),cylinders=original(w),expected=[];
  for(const x of [-7.8,7.8])for(const z of [-13,-4,10])expected.push({x,z,w:2.7,d:2.7,h:3.7});
  assert.deepEqual(w.obstacles.filter(o=>o.w===2.7&&o.d===2.7),expected);
  assert.equal(cylinders.length,6);assert.equal(w.moving.length,6);
  for(let j=0;j<6;j++){const m=cylinders[j],e=expected[j],p=w.moving[j];
   close(m.position.x,e.x+1.5);close(m.position.y,2);close(m.position.z,e.z);close(box(m).min.y,.5);close(box(m).max.y,3.5);
   assert.ok(cyl(p,.56,1.2));close(p.position.x,e.x);close(p.position.y,4);close(p.position.z,e.z);
  }
  assert.deepEqual(w.markers.map(m=>({x:m.position.x,z:m.position.z})),objectivePositions(i));disposeWorld(w);
 });
 test(`Chapter ${i+1}: all six pedestals close the half-metre floor gap with four contacts`,()=>{
  const w=make(i),ins=named(w);assert.ok(ins?.isInstancedMesh,'original side cylinders lack floor pedestals');
  assert.equal(ins.count,18);assert.ok(ins.boundingBox&&ins.boundingSphere);
  const floor=box(w.group.children.find(o=>{const d=boxDims(o);return d?.width===24&&d.height===.22&&d.depth===40;}));close(floor.max.y,0);
  const pieces=knownParts(ins);
  for(const m of original(w)){
   const b=box(m),ps=pieces.filter(p=>within(p,b)).sort((a,c)=>a.min.y-c.min.y);assert.equal(ps.length,3);
   close(ps[0].min.y,floor.max.y);close(ps[0].max.y,ps[1].min.y);close(ps[1].max.y,ps[2].min.y);close(ps[2].max.y,b.min.y);
   for(const p of ps){close((p.min.x+p.max.x)/2,m.position.x);close((p.min.z+p.max.z)/2,m.position.z)}
   for(let j=0;j<3;j++){close(ps[j].max.y-ps[j].min.y,[.09,.33,.08][j]);close(ps[j].max.x-ps[j].min.x,[.58,.36,.54][j]);}
  }
  assert.equal(ins.material,w.group.children.find(o=>cyl(o,1.35,3.7)).material);
  assert.equal(ins.material.roughness,.6);assert.equal(ins.material.metalness,.55);assert.equal(ins.material.map,null);
  assert.equal(tris(ins),864);
  let instanceDisposed=0,geometryDisposed=0;ins.addEventListener('dispose',()=>instanceDisposed++);ins.geometry.addEventListener('dispose',()=>geometryDisposed++);
  disposeWorld(w);assert.equal(instanceDisposed,1);assert.equal(geometryDisposed,1);
 });
}
test('all nine chapters retain scene and gameplay geometry; only chapters 6 and 8 contain pedestal batches',()=>{
 for(let i=0;i<9;i++){
  const w=make(i),ins=named(w);if(![5,7].includes(i))assert.equal(ins,undefined);
  let meshObjects=0,triangles=0,existing=[];w.group.traverse(o=>{if(o.isMesh){meshObjects++;triangles+=tris(o);if(o!==ins){existing.push({type:o.geometry.type,parameters:o.geometry.parameters,position:o.position.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray(),triangles:tris(o),count:o.count||null,color:o.material.color?.getHex(),roughness:o.material.roughness,metalness:o.material.metalness})}}});
  const pieces=knownParts(ins),unsupported=original(w).filter(m=>{
   const p=pieces.filter(v=>within(v,box(m))).sort((a,b)=>a.min.y-b.min.y);
   return p.length!==3||Math.abs(p[0].min.y)>EPS||Math.abs(p[2].max.y-box(m).min.y)>EPS;
  }).length;
  console.log('INDUSTRIAL_METRICS '+JSON.stringify({chapter:i+1,obstacles:w.obstacles,markers:w.markers.map(m=>m.position.toArray()),moving:w.moving.map(m=>m.position.toArray()),meshObjects,triangles,originalCount:original(w).length,unsupported,standPieces:ins?.count||0,existing}));
  disposeWorld(w);
 }
});
