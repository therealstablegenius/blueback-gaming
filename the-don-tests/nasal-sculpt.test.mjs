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
const {buildCharacterRig,updateCharacterRig}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:4,z:-6,hp:100,heading:0});
function noseParts(u){
 // The original four nasal primitives were direct children in this volume.
 return u.head.children.filter(o=>o.isMesh&&o!==u.headSkin&&Math.abs(o.position.x)<=.06&&o.position.y>=-.085&&o.position.y<=.115&&o.position.z>.23);
}
function ray(u,x,y,meshes=[u.headSkin]){
 const r=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
 const hit=r.intersectObjects(meshes,false)[0];
 return hit&&{object:hit.object,depth:u.head.worldToLocal(hit.point.clone()).z};
}
function baseFace(x,y){
 const v=(y-.02)/.34,cheek=1+.095*Math.exp(-((v+.28)**2)/.15),jaw=1-.13*Math.max(0,-v-.25);
 return .247*(1+.045*Math.max(0,-v))*Math.sqrt(Math.max(0,1-v*v-(x/(.275*cheek*jaw))**2));
}
function relief(u,x,y){return ray(u,x,y).depth-baseFace(x,y)}
function countRig(root){
 let meshes=0,vertices=0,triangles=0;
 root.traverse(o=>{if(o.isMesh){meshes++;vertices+=o.geometry.attributes.position.count;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 return {meshes,vertices,triangles};
}
test('nasal bridge, tip and wings are one indexed, continuous Don skin surface, not separate visible primitives',t=>{
 const rig=buildCharacterRig(true),u=rig.userData;
 updateCharacterRig(rig,actor,.02,true);rig.updateMatrixWorld(true);
 const parts=noseParts(u),meshes=[u.headSkin,...parts];
 let hits=0,separate=0,voids=0,peak=0,maxStep=0;
 const samples=new Map();
 for(let i=0;i<=28;i++)for(let j=0;j<=40;j++){
   const x=(i-14)*.005,y=-.095+j*.005;
   const h=ray(u,x,y,meshes);if(!h){voids++;continue;}
   hits++;if(h.object!==u.headSkin)separate++;
   peak=Math.max(peak,h.depth-baseFace(x,y));
   for(const key of [`${i-1},${j}`,`${i},${j-1}`])if(samples.has(key))maxStep=Math.max(maxStep,Math.abs(h.depth-samples.get(key)));
   samples.set(`${i},${j}`,h.depth);
 }
 const features={bridge:relief(u,0,.055),tip:relief(u,0,-.035),leftWing:relief(u,-.045,-.05),rightWing:relief(u,.045,-.05),leftRecess:relief(u,-.035,-.075),rightRecess:relief(u,.035,-.075)};
 t.diagnostic(JSON.stringify({parts:parts.length,hits,separate,voids,peak,maxStep,features,rig:countRig(rig)}));
 assert.equal(separate,0,'all visible nasal sample points belong to the deformable head skin');
 assert.equal(parts.length,0,'no stacked bridge, tip or nostril discs');
 assert.equal(voids,0);
 assert.ok(features.bridge>.025&&features.tip>.07&&features.tip<.105,'sculpted raised bridge and tip');
 assert.ok(features.leftWing>.02&&features.rightWing>.02,'two sculpted nasal wings');
 assert.ok(features.leftWing-features.leftRecess>.012&&features.rightWing-features.rightRecess>.012,'recesses are actually sculpted beneath the wings');
 assert.ok(Math.abs(features.leftWing-features.rightWing)<.003,'balanced geometry in neutral pose');
 assert.ok(maxStep<.018,'bounded adjacent profile changes at 0.005-unit spacing');
 assert.ok(u.headSkin.geometry.index.count>0&&u.headSkin.material.isMeshStandardMaterial);
});
test('integrated nasal relief remains present through all five moods in both roles; non-Don geometry and simulation coordinates are preserved',t=>{
 let minTip=Infinity,maxTip=-Infinity,minWing=Infinity,maxWing=-Infinity,poses=0;
 for(const companion of [false,true]){
  const rig=buildCharacterRig(true),u=rig.userData;
  for(const context of [null,'humor','wounded','opening','checkin']){
   updateCharacterRig(rig,actor,0,true,null,context,companion);rig.updateMatrixWorld(true);
   const tip=relief(u,0,-.035),wings=[relief(u,-.045,-.05),relief(u,.045,-.05)];
   minTip=Math.min(minTip,tip);maxTip=Math.max(maxTip,tip);minWing=Math.min(minWing,...wings);maxWing=Math.max(maxWing,...wings);poses++;
   assert.ok(tip>.065&&tip<.115&&wings.every(w=>w>.015&&w<.075));
   assert.equal(noseParts(u).length,0);
   assert.deepEqual(rig.position.toArray(),[actor.x,0,actor.z]);
   assert.ok(u.headSkin.geometry.morphAttributes.normal.every(n=>Array.from(n.array).every(Number.isFinite)));
  }
 }
 const partner=buildCharacterRig(false),civilian=buildCharacterRig(false,true);
 assert.equal(noseParts(partner.userData).length,4);assert.equal(noseParts(civilian.userData).length,0);
 assert.equal(partner.userData.headSkin.geometry.attributes.position.count,1617);
 assert.equal(civilian.userData.headSkin.geometry.attributes.position.count,1373);
 t.diagnostic(JSON.stringify({poses,minTip,maxTip,minWing,maxWing,partner:countRig(partner),civilian:countRig(civilian)}));
});
