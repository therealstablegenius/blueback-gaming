import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const actor={x:4,z:-6,heading:0,hp:100};
function ray(u,x,y,meshes){
 const r=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
 const hit=r.intersectObjects(meshes,false)[0];
 return hit?{z:u.head.worldToLocal(hit.point.clone()).z,object:hit.object}:null;
}
const features=u=>[u.upperLip,u.lowerLip,u.mouth,...u.corners].filter(o=>o.isMesh);
function sample(u){
 let visible=0,raised=0,peak=0,holes=0,lip=0,seam=0;
 for(let i=-20;i<=20;i++)for(let j=-10;j<=10;j++){
  const x=i*.004,y=-.145+j*.004,a=ray(u,x,y,[u.headSkin]),b=ray(u,x,y,features(u));
  if(!a){holes++;continue;}
  const d=b?b.z-a.z:0;
  if(d>.0005){visible++;if(b.object===u.mouth)seam++;else lip++;}
  if(d>.015)raised++;
  peak=Math.max(peak,d);
 }
 return {visible,raised,peak,holes,lip,seam};
}
test('Don mouth retains a visible seam and continuous shallow lip relief against real skin',t=>{
 const root=buildCharacterRig(true),u=root.userData;
 updateCharacterRig(root,actor,0,true);root.updateMatrixWorld(true);
 const m=sample(u);t.diagnostic(JSON.stringify(m));
 assert.equal(m.holes,0);
 assert.ok(m.lip>=60&&m.seam>=15,'both lip color and mouth seam are visible');
 assert.equal(m.raised,0,'no raised capsule-like geometry beyond .015');
 assert.ok(m.peak>.003&&m.peak<.012);
 assert.equal(features(u).length,3,'only two lips and seam, no separate corner blobs');
});
test('Don lip surface follows actual facial morphs through both roles, blends and injury; others unchanged',t=>{
 let poses=0,edges=0,centers=0,minEdge=Infinity,maxEdge=-Infinity,minCenter=Infinity,maxCenter=-Infinity;
 function verify(root){
  root.updateMatrixWorld(true);const u=root.userData;
  for(const part of [u.upperLip,u.lowerLip]){
   const {position,normal}=part.geometry.attributes;
   assert.equal(position.count,125);assert.ok(part.material.isMeshStandardMaterial);
   assert.ok(Array.from(normal.array).every(Number.isFinite));
   for(const row of [0,2,4])for(const col of [3,7,12,17,21]){
    const v=u.head.worldToLocal(part.localToWorld(new T.Vector3().fromBufferAttribute(position,row*25+col)));
    const h=ray(u,v.x,v.y,[u.headSkin]);assert.ok(h,'skin under lip');
    const lift=v.z-h.z;
    if(row===0||row===4){
     minEdge=Math.min(minEdge,lift);maxEdge=Math.max(maxEdge,lift);edges++;
     assert.ok(lift>-.004&&lift<.003, `lip edge meets skin or seam: ${lift}`);
    }else{
     minCenter=Math.min(minCenter,lift);maxCenter=Math.max(maxCenter,lift);centers++;
     assert.ok(lift>.002&&lift<.011,`rounded lip relief: ${lift}`);
    }
   }
  }
  assert.deepEqual(root.position.toArray(),[actor.x,0,actor.z]);poses++;
 }
 for(const companion of [false,true]){
  const root=buildCharacterRig(true);
  for(const context of [null,'humor','wounded','opening','checkin']){
   updateCharacterRig(root,actor,0,true,null,context,companion);verify(root);
  }
  for(const [hp,context] of [[20,'humor'],[100,'opening'],[100,null]]){
   for(let i=0;i<30;i++){
    updateCharacterRig(root,{...actor,hp},.04,false,null,context,companion);
    if(i%5===0||i===29)verify(root);
   }
  }
  assert.equal(rigSnapshot(root).mood,'neutral');
 }
 for(const r of [buildCharacterRig(false),buildCharacterRig(false,true)]){
  assert.equal(features(r.userData).length,5);
  assert.ok(features(r.userData).every(o=>o.geometry.type==='SphereGeometry'));
 }
 t.diagnostic(JSON.stringify({poses,edges,centers,minEdge,maxEdge,minCenter,maxCenter}));
});
