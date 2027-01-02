import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig,clearRecordedArticulation,rigSnapshot} from '../public/the-don/character-rig.js';
const p={x:0,z:0,heading:0,hp:100};
const cases=[[100,null],[100,'humor'],[20,'wounded'],[100,'opening'],[100,'checkin'],[100,null]];
const features=u=>[u.upperLip,u.lowerLip,u.mouth,...u.corners].filter(o=>o.isMesh);
function ray(u,x,y,objects){
 const r=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
 const hit=r.intersectObjects(objects,false)[0];return hit&&{z:u.head.worldToLocal(hit.point.clone()).z,object:hit.object};
}
function walk(root,cb){
 for(const [hp,ctx] of cases){
  for(let i=0;i<24;i++)updateCharacterRig(root,{...p,hp},.05,false,null,ctx,false);
  root.updateMatrixWorld(true);cb(hp,ctx);
 }
}
test('civilian mouth retains two visible shallow lips and seam instead of protruding capsules',t=>{
 const root=buildCharacterRig(false,true,3),u=root.userData,meshes=features(u),poses=[];
 walk(root,(hp,ctx)=>{
  let m={hp,ctx,raised:0,lip:0,seam:0,holes:0,maxLift:0};
  for(let i=-23;i<=23;i++)for(let j=-10;j<=10;j++){
   const x=i*.004,y=-.145+j*.004,s=ray(u,x,y,[u.headSkin]),h=ray(u,x,y,meshes);
   if(!s){m.holes++;continue;}if(!h)continue;
   const lift=h.z-s.z;if(lift>.015)m.raised++;
   if(lift>.0005){if(h.object===u.mouth)m.seam++;else m.lip++;}
   m.maxLift=Math.max(m.maxLift,lift);
  }
  poses.push(m);
 });
 const budget={meshes:meshes.length,vertices:meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0),triangles:meshes.reduce((n,m)=>n+m.geometry.index.count/3,0)};
 t.diagnostic(JSON.stringify({budget,poses,raised:poses.reduce((n,m)=>n+m.raised,0)}));
 assert.deepEqual(budget,{meshes:3,vertices:325,triangles:480});
 assert.ok(poses.every(m=>m.holes===0&&m.raised===0&&m.lip>=55&&m.seam>=10&&m.maxLift>.003&&m.maxLift<.012));
});
test('civilian lip edges and crests meet the exact skin across six silent expression states',t=>{
 const root=buildCharacterRig(false,true,3),u=root.userData;
 let n=0,minEdge=Infinity,maxEdge=-Infinity,minCenter=Infinity,maxCenter=-Infinity;
 walk(root,()=>{
  assert.equal(u.donMouth,null);assert.ok(u.civilianMouth);
  assert.equal(clearRecordedArticulation(root),false);
  for(const part of [u.upperLip,u.lowerLip]){
   const {position,normal}=part.geometry.attributes;
   assert.equal(position.count,125);
   assert.ok(part.material.isMeshStandardMaterial&&part.material.metalness===0);
   assert.ok(Array.from(normal.array).every(Number.isFinite));
   for(const row of [0,2,4])for(const col of [3,7,12,17,21]){
    const q=u.head.worldToLocal(part.localToWorld(new T.Vector3().fromBufferAttribute(position,row*25+col)));
    const hit=ray(u,q.x,q.y,[u.headSkin]);assert.ok(hit);
    const lift=q.z-hit.z;
    if(row===2){minCenter=Math.min(minCenter,lift);maxCenter=Math.max(maxCenter,lift);}
    else{minEdge=Math.min(minEdge,lift);maxEdge=Math.max(maxEdge,lift);}
    n++;
   }
  }
 });
 t.diagnostic(JSON.stringify({n,minEdge,maxEdge,minCenter,maxCenter}));
 assert.equal(n,180);assert.ok(minEdge>-.004&&maxEdge<.003);assert.ok(minCenter>.002&&maxCenter<.011);
});
test('civilian does not accept recorded companion articulation; existing partner primitive is unchanged',()=>{
 const a=buildCharacterRig(false,true,3),b=buildCharacterRig(false,true,3);
 for(let i=0;i<60;i++){
  updateCharacterRig(a,p,.05,false,null,'opening',true,0);
  updateCharacterRig(b,p,.05,false,null,'opening',true,1);
 }
 assert.deepEqual(rigSnapshot(a),rigSnapshot(b));
 assert.deepEqual(Array.from(a.userData.mouth.geometry.attributes.position.array),Array.from(b.userData.mouth.geometry.attributes.position.array));
 assert.equal(clearRecordedArticulation(a),false);assert.equal(clearRecordedArticulation(b),false);
 assert.equal(features(buildCharacterRig(false).userData).length,5);
});
