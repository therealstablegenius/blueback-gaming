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
const actor=Object.freeze({x:4,z:-6,heading:0,hp:100});
function ray(u,x,y,mesh){
 const r=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
 const hit=r.intersectObject(mesh,false)[0];
 return hit&&u.head.worldToLocal(hit.point.clone()).z;
}
function headPoint(u,brow,x,y,z){
 return u.head.worldToLocal(brow.localToWorld(new T.Vector3(x,y,z)));
}
function sample(u,brow){
 let visible=0,separated=0,maxLift=0,profileHoles=0;
 for(let i=-19;i<=19;i++)for(let j=-5;j<=5;j++){
  const q=new T.Vector3(i*.004,j*.004,0).applyQuaternion(brow.quaternion).add(brow.position),skin=ray(u,q.x,q.y,u.headSkin),hair=ray(u,q.x,q.y,brow);
  if(skin===undefined){profileHoles++;continue;}
  const lift=hair===undefined?0:hair-skin;
  if(lift>.0005)visible++;
  if(lift>.015)separated++;
  maxLift=Math.max(maxLift,lift);
 }
 return {visible,separated,maxLift,profileHoles};
}
test('neutral Don brows are visible tapered facial relief rather than raised capsules',t=>{
 const root=buildCharacterRig(true),u=root.userData;
 updateCharacterRig(root,actor,.02,true);root.updateMatrixWorld(true);
 const metrics=u.brows.map(b=>sample(u,b));t.diagnostic(JSON.stringify(metrics));
 for(const m of metrics){
  assert.equal(m.profileHoles,0,'skin profile remains closed');
  assert.ok(m.visible>=60,'hair remains visibly present');
  assert.equal(m.separated,0,'no raised detached-looking samples above .015 head-local units');
  assert.ok(m.maxLift>.004&&m.maxLift<.010,'visible but shallow brow relief');
 }
 for(const b of u.brows){
  assert.equal(b.geometry.attributes.position.count,85);
  assert.equal(b.geometry.index.count,384);
  assert.ok(b.material.isMeshStandardMaterial);
 }
});
test('actual head-surface depth tracks expression edges and relief during both roles, including injury blending',t=>{
 let attached=0,minEdge=Infinity,maxEdge=-Infinity,minCenter=Infinity,maxCenter=-Infinity,poses=0;
 function verify(root){
  root.updateMatrixWorld(true);const u=root.userData;
  for(const b of u.brows){
   const {position,normal}=b.geometry.attributes;
   assert.equal(position.count,85,'bounded five-row brow surface');
   assert.ok(Array.from(normal.array).every(Number.isFinite));
   for(const row of [0,2,4])for(const i of [2,5,8,11,14]){
    const k=row*17+i,local=new T.Vector3().fromBufferAttribute(position,k),q=headPoint(u,b,local.x,local.y,local.z);
    const z=ray(u,q.x,q.y,u.headSkin);assert.ok(Number.isFinite(z),'brow sample meets actual morphed skin');
    const lift=q.z-z;
    if(row===2){
     minCenter=Math.min(minCenter,lift);maxCenter=Math.max(maxCenter,lift);
     assert.ok(lift>.002&&lift<.009,`shallow visible center: ${lift}`);
    }else{
     minEdge=Math.min(minEdge,lift);maxEdge=Math.max(maxEdge,lift);
     assert.ok(lift<-.0005&&lift>-.004,`tucked surface edge: ${lift}`);
    }
    attached++;
   }
  }
  poses++;
  assert.deepEqual(root.position.toArray(),[actor.x,0,actor.z]);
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
 for(const rig of [buildCharacterRig(false),buildCharacterRig(false,true)])for(const b of rig.userData.brows){
  assert.equal(b.geometry.type,'SphereGeometry');assert.equal(b.geometry.attributes.position.count,221);
 }
 t.diagnostic(JSON.stringify({poses,attached,minEdge,maxEdge,minCenter,maxCenter}));
});
