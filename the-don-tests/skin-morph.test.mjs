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
const actor=Object.freeze({x:2,z:-3,heading:0,hp:100});
const allVertices=mesh=>Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new T.Vector3()));
const maxDistance=(a,b)=>Math.max(...a.map((v,i)=>v.distanceTo(b[i])));
const poseNames=['warm','concern','resolve','attention'];

test('both hero heads have bounded, localized position AND normal morphs; civilian remains without hero morphs',()=>{
 for(const don of [false,true]){
  const rig=buildCharacterRig(don),skin=rig.userData.headSkin,g=skin.geometry;
  const base=allVertices(skin);
  assert.equal(base.length,don?2925:1617);
  assert.deepEqual(Object.keys(skin.morphTargetDictionary),poseNames);
  assert.equal(g.morphAttributes.normal.length,4);
  const initialNormals=Array.from(g.attributes.normal.array);
  for(const [i,context] of ['humor','wounded','opening','checkin'].entries()){
   updateCharacterRig(rig,actor,.02,true,null,context);
   const moved=allVertices(skin);
   const max=maxDistance(base,moved);
   assert.ok(max>.008&&max<.03,`local facial deformation: ${max}`);
   assert.ok(base.some((v,j)=>v.z>.16&&v.distanceTo(moved[j])>.006));
   // Back, neck and rear silhouette cannot be warped by an expression.
   for(let j=0;j<base.length;j++)if(base[j].z<=.075)assert.ok(base[j].distanceTo(moved[j])<1e-8);
   const normal=g.morphAttributes.normal[i];
   assert.equal(normal.count,base.length);
   assert.ok(Array.from(normal.array).every(Number.isFinite));
   assert.ok(Array.from(normal.array).some((n,j)=>Math.abs(n-initialNormals[j])>.01));
   assert.equal(skin.morphTargetInfluences[i],1);
   assert.deepEqual(rig.position.toArray(),[2,0,-3]);
  }
  assert.deepEqual(Array.from(g.attributes.normal.array),initialNormals);
  updateCharacterRig(rig,actor,.02,true);
  assert.ok(maxDistance(base,allVertices(skin))<1e-8);
 }
 const civilian=buildCharacterRig(false,true).userData.headSkin;
 assert.equal(civilian.geometry.attributes.position.count,1373);
 assert.equal(civilian.morphTargetInfluences,undefined);
});

test('hero skin deform weights blend smoothly, injury wins, and neutral settles without moving the listener',()=>{
 const speaker=buildCharacterRig(true),listener=buildCharacterRig(false);
 const neutral=allVertices(speaker.userData.headSkin),listenerNeutral=allVertices(listener.userData.headSkin);
 updateCharacterRig(speaker,actor,.02,true);
 updateCharacterRig(speaker,actor,.02,false,null,'humor');
 const start=rigSnapshot(speaker).skinPose.warm;
 assert.ok(start>0&&start<.25);
 for(let i=0;i<70;i++)updateCharacterRig(speaker,actor,.02,false,null,'humor');
 const warm=allVertices(speaker.userData.headSkin);
 assert.ok(rigSnapshot(speaker).skinPose.warm>.99);
 assert.ok(maxDistance(neutral,warm)>.018);
 updateCharacterRig(speaker,{...actor,hp:20},.02,false,null,'humor');
 const transition=rigSnapshot(speaker).skinPose;
 assert.ok(transition.warm>.7&&transition.concern>0);
 for(let i=0;i<70;i++)updateCharacterRig(speaker,{...actor,hp:20},.02,false,null,'humor');
 assert.ok(rigSnapshot(speaker).skinPose.concern>.99);
 for(let i=0;i<90;i++)updateCharacterRig(speaker,actor,.02);
 assert.ok(maxDistance(neutral,allVertices(speaker.userData.headSkin))<1e-7);
 assert.equal(maxDistance(listenerNeutral,allVertices(listener.userData.headSkin)),0);
 assert.deepEqual(actor,{x:2,z:-3,heading:0,hp:100});
});
