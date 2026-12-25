import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import { BANK, createBanks } from '../../axiom0-casino/floor/i70-snowfall.js';
import { gamePointAtMile, gameTangentAtMile } from '../../axiom0-casino/floor/i70-route.js';

const PER=20, ROWS=BANK.behind+BANK.ahead+1;
const pos=(s,d,y,out)=>{
 const p=gamePointAtMile(s/55,55),t=gameTangentAtMile(s/55,55);
 return out.set(p.x-t.z*d,y,p.z+t.x*d);
};
const create=()=>createBanks({
 THREE,scene:new THREE.Scene(),pos,
 bare:s=>s<0||Math.abs(s-6000)<64
});
test('I-70 bank normals match the actual indexed mesh, not the idealized profile',()=>{
 const bank=create(),a=new THREE.Vector3(),b=new THREE.Vector3();
 let n=0,max=0,over=0,sum=0;
 const shape=createHash('sha256');
 for(const s of [0,200,1500,3000,5900,6000,9000,12500,13500])for(const dir of [1,-1]){
  bank.update(s,dir,1);
  const g=bank.mesh.geometry,ref=g.clone();
  for(const arr of [g.attributes.position.array,g.attributes.color.array,g.index.array])
   shape.update(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
  ref.computeVertexNormals();
  // The outer two rows in ref lack neighbouring triangles. Their continuity
  // is checked independently below using an overlapping window.
  for(let i=PER;i<(ROWS-1)*PER;i++){
   a.fromBufferAttribute(g.attributes.normal,i);
   b.fromBufferAttribute(ref.attributes.normal,i);
   assert.ok(a.y>=0&&Math.abs(a.length()-1)<1e-6);
   const angle=a.angleTo(b)*180/Math.PI;
   max=Math.max(max,angle);sum+=angle;n++;
   if(angle>.03)over++;
  }
  ref.dispose();
 }
 console.log(JSON.stringify({samples:n,maxAngleDegrees:max,meanAngleDegrees:sum/n,overPoint03Degrees:over,geometryColorIndexSHA256:shape.digest('hex')}));
 assert.ok(max<.03,'maximum angular mismatch '+max);
 assert.equal(over,0);
});
test('streaming edge normals are identical when a row becomes interior, when reversing and after eviction',()=>{
 const bank=create();
 function capture(s,dir){
  bank.update(s,dir,1);
  const {position,normal}=bank.mesh.geometry.attributes;
  const near=Math.round(s/BANK.step/6)*6,lo=near-(dir>0?BANK.behind:BANK.ahead);
  const rows={};
  for(let i=0;i<ROWS;i++)rows[lo+i]={
   p:Array.from(position.array.slice(i*PER*3,(i+1)*PER*3)),
   n:Array.from(normal.array.slice(i*PER*3,(i+1)*PER*3))
  };
  return rows;
 }
 const first=capture(6000,1),moved=capture(6024,1),reversed=capture(6000,-1);
 for(const other of [moved,reversed])for(const k in first)if(other[k])assert.deepEqual(other[k],first[k],k);
 capture(200,1);
 assert.deepEqual(capture(6000,1),first);
});
test('one mesh, same geometry/material budget and bridge/thaw behavior',()=>{
 const bank=create(),g=bank.mesh.geometry;
 bank.update(6000,1,.1);assert.equal(bank.mesh.visible,false);
 bank.update(6000,1,1);
 assert.equal(g.attributes.position.count,2420);
 assert.equal(g.index.count/3,3840);assert.equal(bank.info().rows,121);
 assert.equal(bank.info().cachedRows,123);
 const near=Math.round(6000/BANK.step/6)*6,lo=near-BANK.behind;
 for(let i=0;i<ROWS;i++)if(Math.abs((lo+i)*BANK.step-6000)<64)
  for(let j=0;j<PER;j++)assert.equal(g.attributes.position.getY(i*PER+j),0);
 assert.equal(bank.mesh.material.type,'MeshLambertMaterial');
 bank.update(6000,1,.6);assert.ok(Math.abs(bank.mesh.scale.y-.5)<1e-12);
 bank.update(6000,1,0);assert.equal(bank.mesh.visible,false);
});
