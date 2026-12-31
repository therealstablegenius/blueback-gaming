import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {makeWorld,disposeWorld} from '../src/world.js';
import {LEVELS} from '../src/levels.js';
import {objectivePositions} from '../src/systems/Adventure.js';

globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
const eps=2e-6;
const close=(a,b)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const bounds=o=>new THREE.Box3().setFromObject(o);
const dims=(o,w,h,d)=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===w&&o.geometry.parameters.height===h&&o.geometry.parameters.depth===d;
const overlaps=(a,b)=>a.min.x>=b.min.x-eps&&a.max.x<=b.max.x+eps&&a.min.z>=b.min.z-eps&&a.max.z<=b.max.z+eps;
const world=i=>makeWorld(LEVELS[i],objectivePositions(i));
const seats=w=>w.group.children.filter(o=>dims(o,2,.45,.7));
const supports=w=>w.group.getObjectByName('church-pew-end-supports');
const instanceBounds=(o,i)=>{
 const matrix=new THREE.Matrix4();o.getMatrixAt(i,matrix);o.geometry.computeBoundingBox();
 return o.geometry.boundingBox.clone().applyMatrix4(matrix);
};
const triangles=o=>(o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3)*(o.isInstancedMesh?o.count:1);
test('original twelve pew positions, back geometry, collision envelopes and markers unchanged',()=>{
 const w=world(6);
 const expected=[];
 for(let z=-12;z<15;z+=5)for(const x of [-4,4])expected.push({x,z,w:2,d:.7,h:.47+.45/2});
 assert.deepEqual(w.obstacles.filter(o=>o.w===2&&o.d===.7),expected);
 assert.equal(seats(w).length,12);
 assert.equal(w.group.children.filter(o=>dims(o,2,.85,.15)).length,12);
 for(const s of seats(w)){
  close(bounds(s).min.y,.245);
  close(bounds(s).max.y,.695);
  close(s.position.x,Math.sign(s.position.x)*4);
  assert.ok(expected.some(o=>o.x===s.position.x&&o.z===s.position.z));
 }
 assert.deepEqual(w.markers.map(m=>({x:m.position.x,z:m.position.z})),objectivePositions(6));
 disposeWorld(w);
});
test('two actual supports on the floor under each of twelve seats without footprint overhang',()=>{
 const w=world(6),inst=supports(w);
 assert.ok(inst?.isInstancedMesh,'one actual instanced timber support batch required');
 assert.equal(inst.count,24);
 assert.ok(inst.boundingBox&&inst.boundingSphere,'batch culling bounds must be computed');
 const boxes=Array.from({length:inst.count},(_,i)=>instanceBounds(inst,i));
 const floor=w.group.children.find(o=>dims(o,24,.22,40));
 assert.ok(floor);const floorTop=bounds(floor).max.y;
 close(floorTop,0);
 for(const s of seats(w)){
  const b=bounds(s),feet=boxes.filter(f=>overlaps(f,b)).sort((a,c)=>a.min.x-c.min.x);
  assert.equal(feet.length,2);
  for(let i=0;i<feet.length;i++){
   const f=feet[i];close(f.min.y,floorTop);close(f.max.y,b.min.y);
   close(f.max.x-f.min.x,.18);close(f.max.z-f.min.z,.60);
   close((f.min.x+f.max.x)/2,s.position.x+(i===0?-.78:.78));
  }
 }
 disposeWorld(w);
});
test('support instances use the original timber material, 288 triangles and release batch resources',()=>{
 const w=world(6),inst=supports(w);assert.ok(inst);
 assert.equal(inst.material,seats(w)[0].material);
 assert.equal(inst.material.roughness,.84);assert.equal(inst.material.metalness,.12);
 assert.equal(triangles(inst),288);let disposed=0;
 inst.addEventListener('dispose',()=>disposed++);disposeWorld(w);
 assert.equal(disposed,1);
});
test('all nine worlds retain obstacle/marker data; only the church has support instances',()=>{
 for(let i=0;i<9;i++){
  const w=world(i);let meshObjects=0,tris=0;
  w.group.traverse(o=>{if(o.isMesh){meshObjects++;tris+=triangles(o)}});
  if(i!==6)assert.equal(supports(w),undefined);
  let metric={chapter:i+1,obstacles:w.obstacles,markers:w.markers.map(m=>m.position.toArray()),meshObjects,triangles:tris};
  if(i===6){
   const ins=supports(w),ss=seats(w).map(bounds),feet=ins?Array.from({length:ins.count},(_,i)=>instanceBounds(ins,i)):[];
   metric={...metric,seats:ss.length,unsupported:ss.filter(s=>feet.filter(f=>overlaps(f,s)&&Math.abs(f.min.y)<eps&&Math.abs(f.max.y-s.min.y)<eps).length!==2).length,supports:feet.length,baselineGap:0.245};
  }
  console.log('PEW_METRICS '+JSON.stringify(metric));disposeWorld(w);
 }
});
