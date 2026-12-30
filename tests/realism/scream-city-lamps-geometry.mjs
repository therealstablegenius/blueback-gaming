import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as THREE from '../../public/no-one-can-hear-you-scream/vendor/three.module.js';
import { ROAD } from '../../public/no-one-can-hear-you-scream/src/systems/CityMotion.js';
import { createCityLamps } from '../../public/no-one-can-hear-you-scream/src/systems/CityLamps.js';
const base='1cbcbd6c2817a58a460a0a33d4856b80c5eea239';
const path='public/no-one-can-hear-you-scream/src/city.js';
const before=execFileSync('git',['show',base+':'+path],{encoding:'utf8'});
const oldline=before.split('\n').find(x=>x.startsWith('for(const x of ROAD)for(const z of ROAD)'));
function probe(THREE,build,ROAD,oldline) {
const m={post:new THREE.MeshStandardMaterial({color:0x4e5659}),roof:new THREE.MeshStandardMaterial({color:0x33383a}),window:new THREE.MeshBasicMaterial({color:0xe0ae67})};
const scene=new THREE.Scene(), oldScene=new THREE.Scene();const unit=new THREE.BoxGeometry(1,1,1);unit.computeBoundingBox();const box=(w,h,d,x,y,z,material)=>{let o=new THREE.Mesh(unit,material);o.scale.set(w,h,d);o.position.set(x,y,z);oldScene.add(o);};
new Function("ROAD","box","m",oldline)(ROAD,box,m);
const batches=build(THREE,scene,ROAD,m), matrix=new THREE.Matrix4(), bb=(mesh,j)=>{mesh.geometry.computeBoundingBox();mesh.getMatrixAt(j,matrix);return mesh.geometry.boundingBox.clone().applyMatrix4(matrix);};
const eps=1e-5;let checks=0;const assert=(a,msg)=>{checks++;if(!a)throw Error(msg)};const close=(a,b)=>Math.abs(a-b)<eps;
const meet=(a,b)=>["x","y","z"].every(k=>a.min[k]<=b.max[k]+eps&&b.min[k]<=a.max[k]+eps);
let contacts=0,connected=0,originalContacts=0;let bounds=[];
for(let j=0;j<16;j++){
 const B=batches.map(x=>bb(x,j));const [foot,mast,arm,hood,diff]=B;
 const x=ROAD[Math.floor(j/4)]+7.5,z=ROAD[j%4]+7.5;
 assert(close((foot.min.x+foot.max.x)/2,x)&&close((foot.min.z+foot.max.z)/2,z),"position");
 assert(close(foot.min.y,-.03),"ground");contacts++;
 assert(close(foot.max.y,mast.min.y)&&meet(foot,mast),"base mast");
 assert(meet(mast,arm),"mast arm");
 assert(meet(arm,hood),"arm housing");
 assert(close(hood.min.y,diff.max.y)&&meet(hood,diff),"housing diffuser"); connected+=4;
 assert(B.every(b=>b.min.x>=x-1.45-eps&&b.max.x<=x+.23+eps&&b.min.z>=z-.25-eps&&b.max.z<=z+.25+eps),"envelope");
 oldScene.children[j*2].updateMatrix();const o=unit.boundingBox.clone().applyMatrix4(oldScene.children[j*2].matrix);if(close(o.min.y,-.03))originalContacts++;
 if(j===0)bounds=B.map((b,k)=>({name:batches[k].name,min:b.min.toArray(),max:b.max.toArray()}));
}
assert(batches.length===5,"batches");
assert(batches.every(x=>x.count===16&&x.boundingBox&&x.boundingSphere),"instance bounds");
assert(scene.children.length===5&&oldScene.children.length===32,"calls");
return {checks,oldContacts:originalContacts,newContacts:contacts,partContacts:connected,oldAssetMeshes:oldScene.children.length,newAssetBatches:batches.length,oldTriangles:oldScene.children.reduce((n,x)=>n+x.geometry.index.count/3,0),newTriangles:batches.reduce((n,x)=>n+x.count*x.geometry.index.count/3,0),bounds};
}
test('only the two lamp-specific city source edits are present',()=>{
  assert.equal(readFileSync(path,'utf8'),before.replace('import {CHAPTERS}',"import {createCityLamps} from './systems/CityLamps.js';\nimport {CHAPTERS}").replace(oldline,'createCityLamps(THREE,scene,ROAD,m);'));
});
test('actual vendor geometry: 16 ground contacts, 64 component bounds, five batches',()=>{
  const result=probe(THREE,createCityLamps,ROAD,oldline);
  console.log(JSON.stringify(result,null,2));
  assert.equal(result.oldContacts,0);assert.equal(result.newContacts,16);
  assert.equal(result.partContacts,64);
  assert.equal(result.oldAssetMeshes,32);assert.equal(result.newAssetBatches,5);
  assert.equal(result.oldTriangles,384);assert.equal(result.newTriangles,1792);
});
