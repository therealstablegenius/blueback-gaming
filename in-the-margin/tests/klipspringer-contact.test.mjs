import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../game/js/three.module.js';
import {MandingoWildlifeSystem} from '../game/js/range-wildlife.js';
import {MandingoTerrainField} from '../game/js/range-sim.js';
const distant = new THREE.Vector3(1e4,0,1e4);
function fixture(sample=()=>0) {
  const scene=new THREE.Scene();
  const system=new MandingoWildlifeSystem(scene,{sample});
  system.update(0,0,distant);
  return {scene,system};
}
const matrix=new THREE.Matrix4(), point=new THREE.Vector3();
function groundCorners(mesh,i) {
  mesh.getMatrixAt(i,matrix);
  const pos=mesh.geometry.attributes.position;
  let min=Infinity;
  for(let j=0;j<pos.count;j++) min=Math.min(min,point.fromBufferAttribute(pos,j).applyMatrix4(matrix).y);
  return min;
}
test('36 animals have a small metric torso and 144 separate tiny hooves instead of floating cuboids',()=>{
  const {scene,system:s}=fixture(); const torso=s.herdMesh.geometry;
  torso.computeBoundingBox();
  assert.equal(s.herd.length,36); assert.equal(s.eagleCount,24);
  assert.ok(torso.boundingBox.max.y<.82);
  assert.ok(torso.attributes.color);
  assert.equal(s.hoofMesh.count,144);
  assert.equal(s.upperLegMesh.count,144);
  assert.equal(s.lowerLegMesh.count,144);
  assert.equal(scene.children.length,5);
  s.hoofMesh.geometry.computeBoundingBox();
  assert.ok(s.hoofMesh.geometry.boundingBox.max.x-s.hoofMesh.geometry.boundingBox.min.x<=.026);
});
test('all 144 standing hoof soles touch flat ground and the sampled local sloped surface',()=>{
  for(const sample of [()=>0,(x,z)=>.28*x-.14*z+10]){
    const {system:s}=fixture(sample);
    for(let i=0;i<144;i++){
      s.hoofMesh.getMatrixAt(i,matrix);
      const p=new THREE.Vector3().setFromMatrixPosition(matrix);
      assert.ok(Math.abs(groundCorners(s.hoofMesh,i)-sample(p.x,p.z))<.0001,'hoof center ground contact '+i);
    }
  }
});
test('flee, yaw, hop phase, nerve radius and counts preserve authored behavior',()=>{
  const {system:s}=fixture();
  const k=s.herd[0], x=k.x,z=k.z,phase=k.hopPhase;
  const player=new THREE.Vector3(x-10,0,z);
  s.update(.1,1,player);
  assert.ok(Math.abs(k.x-x-.95)<1e-9);assert.equal(k.z,z);
  assert.equal(k.yaw,Math.PI/2);assert.equal(k.hopPhase,phase+1.6);
  if(s.hoofMesh) for(let i=0;i<4;i++) assert.ok(groundCorners(s.hoofMesh,i)>.70);
  k.nerve=.1; s.update(.1,1.1,player); assert.ok(Math.abs(k.vx-9.5*.88)<1e-9);
  assert.equal(s.herdMesh.count,36);assert.equal(s.eagleMesh.count,24);
  for(const mesh of [s.herdMesh,s.eagleMesh,s.hoofMesh,s.upperLegMesh,s.lowerLegMesh].filter(Boolean)){
    assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));
  }
});
test('entire herd stays within four draw batches and 44k submitted triangles',()=>{
  const {system:s}=fixture();
  const batches=s.herdBatches;
  assert.equal(batches.length,4);
  const triangles=batches.reduce((n,b)=>n + (b.geometry.index?.count??b.geometry.attributes.position.count)/3*b.count,0);
  const instanceBytes=batches.reduce((n,b)=>n+b.instanceMatrix.array.byteLength,0);
  assert.ok(triangles<=44000, String(triangles));
  assert.ok(instanceBytes<=30000,String(instanceBytes));
  assert.ok(batches.every(b=>b.material.isMeshStandardMaterial&&b.material.metalness===0));
});

test('real baked Mandingo terrain supports all hoof centers without overextended leg segments',()=>{
  const field=new MandingoTerrainField(2026); field.bake();
  const {system:s}=fixture((x,z)=>field.sample(x,z));
  const scale=new THREE.Vector3(), q=new THREE.Quaternion();
  let maxError=0,maxLeg=0,minLeg=Infinity;
  for(let i=0;i<144;i++){
    s.hoofMesh.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix);
    maxError=Math.max(maxError,Math.abs(point.y-.017-field.sample(point.x,point.z)));
    for(const mesh of [s.upperLegMesh,s.lowerLegMesh]){
      mesh.getMatrixAt(i,matrix);matrix.decompose(point,q,scale);
      minLeg=Math.min(minLeg,scale.y);maxLeg=Math.max(maxLeg,scale.y);
    }
  }
  assert.ok(maxError<.0001);
  assert.ok(minLeg>.10&&maxLeg<.27);
  console.log(JSON.stringify({maxError,minLeg,maxLeg}));
});
