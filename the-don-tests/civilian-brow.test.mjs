import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from '../public/the-don/character-rig.js';
const p={x:0,z:0,heading:0,hp:100};
const cases=[[100,null],[100,'humor'],[20,'wounded'],[100,'opening'],[100,'checkin'],[100,null]];
function ray(u,x,y,m){
 const r=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
 const hit=r.intersectObject(m,false)[0];return hit&&u.head.worldToLocal(hit.point.clone()).z;
}
function walk(u,cb){
 for(const [hp,ctx] of cases){
  for(let i=0;i<24;i++)updateCharacterRig(u,{...p,hp},.05,false,null,ctx,false);
  u.updateMatrixWorld(true);cb(hp,ctx);
 }
}
test('civilian eyebrows retain a visible, low-profile contact surface under expressions and injury',t=>{
 const root=buildCharacterRig(false,true,3),u=root.userData;
 let total={visible:0,separated:0,miss:0,maxLift:0},poses=[];
 walk(root,(hp,ctx)=>{
  let m={visible:0,separated:0,miss:0,maxLift:0};
  for(const b of u.brows)for(let i=-19;i<=19;i++)for(let j=-5;j<=5;j++){
   const q=new T.Vector3(i*.004,j*.004,0).applyQuaternion(b.quaternion).add(b.position);
   const s=ray(u,q.x,q.y,u.headSkin),h=ray(u,q.x,q.y,b);
   if(s===undefined){m.miss++;continue;}if(h===undefined)continue;
   const lift=h-s;if(lift>.0005)m.visible++;if(lift>.015)m.separated++;
   m.maxLift=Math.max(m.maxLift,lift);
  }
  for(const k of ['visible','separated','miss'])total[k]+=m[k];
  total.maxLift=Math.max(total.maxLift,m.maxLift);poses.push({hp,ctx,...m});
 });
 const budget={meshes:u.brows.length,vertices:u.brows.reduce((n,b)=>n+b.geometry.attributes.position.count,0),triangles:u.brows.reduce((n,b)=>n+b.geometry.index.count/3,0)};
 t.diagnostic(JSON.stringify({budget,total,poses}));
 assert.equal(total.separated,0);assert.equal(total.miss,0);
 assert.ok(poses.every(m=>m.visible>=180&&m.maxLift>.004&&m.maxLift<.010));
 assert.deepEqual(budget,{meshes:2,vertices:170,triangles:256});
});
test('civilian brow edges tuck into indexed scalp and central crest remains visible throughout six poses',t=>{
 const root=buildCharacterRig(false,true,3),u=root.userData;
 let minEdge=Infinity,maxEdge=-Infinity,minCenter=Infinity,maxCenter=-Infinity,checked=0;
 walk(root,()=>{
  for(const b of u.brows){
   const pos=b.geometry.attributes.position,n=b.geometry.attributes.normal;
   assert.equal(pos.count,85);assert.ok(Array.from(n.array).every(Number.isFinite));
   assert.ok(b.material.isMeshStandardMaterial);assert.equal(b.material.metalness,0);assert.equal(b.material.roughness,.88);
   for(const row of [0,2,4])for(const i of [2,5,8,11,14]){
    const q=u.head.worldToLocal(b.localToWorld(new T.Vector3().fromBufferAttribute(pos,row*17+i)));
    const s=ray(u,q.x,q.y,u.headSkin);assert.ok(Number.isFinite(s));const lift=q.z-s;
    if(row===2){minCenter=Math.min(minCenter,lift);maxCenter=Math.max(maxCenter,lift);}
    else {minEdge=Math.min(minEdge,lift);maxEdge=Math.max(maxEdge,lift);}
    checked++;
   }
  }
 });
 t.diagnostic(JSON.stringify({checked,minEdge,maxEdge,minCenter,maxCenter}));
 assert.equal(checked,180);assert.ok(minEdge>-.003&&maxEdge<-.001);assert.ok(minCenter>.002&&maxCenter<.006);
});
