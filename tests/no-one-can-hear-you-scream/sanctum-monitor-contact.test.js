import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {makeWorld,disposeWorld} from '../src/world.js';
import {LEVELS} from '../src/levels.js';
import {objectivePositions} from '../src/systems/Adventure.js';

globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
const eps=2e-6,close=(a,b)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const dims=(o,w,h,d)=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===w&&o.geometry.parameters.height===h&&o.geometry.parameters.depth===d;
const box=o=>new THREE.Box3().setFromObject(o);
const make=i=>makeWorld(LEVELS[i],objectivePositions(i));
const monitors=w=>w.group.children.filter(o=>dims(o,1,.65,.52));
const stands=w=>w.group.getObjectByName('sanctum-observation-stands');
const parts=ins=>{
 if(!ins)return [];
 ins.geometry.computeBoundingBox();const m=new THREE.Matrix4();
 return Array.from({length:ins.count},(_,i)=>{ins.getMatrixAt(i,m);return ins.geometry.boundingBox.clone().applyMatrix4(m);});
};
const within=(a,b)=>a.min.x>=b.min.x-eps&&a.max.x<=b.max.x+eps&&a.min.z>=b.min.z-eps&&a.max.z<=b.max.z+eps;
const tris=o=>(o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3)*(o.isInstancedMesh?o.count:1);
test('six existing monitor housings, displays, table transforms and collisions stay fixed',()=>{
 const w=make(8),ms=monitors(w),expected=[];
 for(const x of [-7,7])for(const z of [-12,1,12])expected.push({x,z,w:2.1,d:1,h:.85+.12/2});
 assert.deepEqual(w.obstacles.filter(o=>o.w===2.1&&o.d===1),expected);
 assert.equal(ms.length,6);assert.equal(w.group.children.filter(o=>dims(o,.85,.4,.05)).length,6);
 for(const m of ms){close(box(m).min.y,1.375);assert.ok(expected.some(o=>o.x===m.position.x&&Math.abs(o.z+.8-m.position.z)<eps))}
 assert.deepEqual(w.markers.map(m=>({x:m.position.x,z:m.position.z})),objectivePositions(8));
 disposeWorld(w);
});
test('six floor-to-monitor paths feature three exact contacts and stay within original housing footprint',()=>{
 const w=make(8),ins=stands(w);assert.ok(ins?.isInstancedMesh,'original monitor housings have no grounded support');
 assert.equal(ins.count,18);assert.ok(ins.boundingBox&&ins.boundingSphere);
 const floor=box(w.group.children.find(o=>dims(o,24,.22,40)));close(floor.max.y,0);
 for(const m of monitors(w)){
  const b=box(m),ps=parts(ins).filter(p=>within(p,b)).sort((a,c)=>a.min.y-c.min.y);
  assert.equal(ps.length,3);
  close(ps[0].min.y,floor.max.y);close(ps[0].max.y,ps[1].min.y);close(ps[1].max.y,ps[2].min.y);close(ps[2].max.y,b.min.y);
  assert.ok(within(ps[1],ps[0]));assert.ok(within(ps[1],ps[2]));
  for(const p of ps){close((p.min.x+p.max.x)/2,m.position.x);close((p.min.z+p.max.z)/2,m.position.z)}
  close(ps[0].max.x-ps[0].min.x,.72);close(ps[0].max.z-ps[0].min.z,.46);
  close(ps[1].max.y-ps[1].min.y,1.255);close(ps[2].max.x-ps[2].min.x,.48);
 }
 disposeWorld(w);
});
test('one cached unit-box instance batch uses existing iron PBR and is disposed exactly once',()=>{
 const w=make(8),ins=stands(w);assert.ok(ins);
 assert.equal(ins.material,w.group.children.find(o=>dims(o,2.1,.12,1)).material);
 assert.equal(ins.material.roughness,.6);assert.equal(ins.material.metalness,.55);
 assert.equal(tris(ins),216);let disposed=0;ins.addEventListener('dispose',()=>disposed++);disposeWorld(w);assert.equal(disposed,1);
});
test('all scene markers and obstacle arrays are logged; other chapters have no new stand batch',()=>{
 for(let i=0;i<9;i++){
  const w=make(i),ins=stands(w);if(i!==8)assert.equal(ins,undefined);
  let meshObjects=0,triangles=0;w.group.traverse(o=>{if(o.isMesh){meshObjects++;triangles+=tris(o)}});
  let ms=monitors(w),unsupported=ms.filter(m=>{
   const p=parts(ins).filter(v=>within(v,box(m))).sort((a,b)=>a.min.y-b.min.y);
   return p.length!==3||Math.abs(p[0].min.y)>eps||Math.abs(p[2].max.y-box(m).min.y)>eps;
  }).length;
  console.log('SANCTUM_METRICS '+JSON.stringify({chapter:i+1,obstacles:w.obstacles,markers:w.markers.map(m=>m.position.toArray()),meshObjects,triangles,monitorCount:ms.length,unsupported,standPieces:ins?.count||0}));
  disposeWorld(w);
 }
});
