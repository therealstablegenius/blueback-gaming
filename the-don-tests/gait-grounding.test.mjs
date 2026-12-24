import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');

function bootHeights(rig){
 // Actual boot geometry, evaluated in world space after applying the rig hierarchy.
 rig.updateMatrixWorld(true);
 return rig.userData.legs.map(l=>new T.Box3().setFromObject(l.ankle,true).min.y);
}
const actorTypes=[[true,false],[false,false],[false,true]];
test('one boot stays in near-ground contact through sustained gait, in both hero models and the rescue participant',()=>{
 for(const [don,civilian] of actorTypes)for(const dt of [1/60,.04,.08]){
  const rig=buildCharacterRig(don,civilian);
  const p={x:0,z:0,heading:0,hp:100};
  updateCharacterRig(rig,p,dt,true);
  let peak=-Infinity,minimum=Infinity,peakSwing=0,peakKnee=0;
  for(let i=0;i<Math.ceil(5/dt);i++){
   // Sustained player/companion travel, followed by multiple gait cycles.
   p.z+=dt*(civilian?8:10);
   updateCharacterRig(rig,p,dt);
   const boots=bootHeights(rig);
   assert.deepEqual(rig.position.toArray(),[p.x,0,p.z]);
   if(i*dt<.5)continue;
   peak=Math.max(peak,Math.min(...boots));
   minimum=Math.min(minimum,...boots);
   peakSwing=Math.max(peakSwing,Math.abs(boots[0]-boots[1]));
   peakKnee=Math.max(peakKnee,...rigSnapshot(rig).knees);
  }
  assert.ok(minimum>=-.002,`penetration ${minimum} ${don}/${civilian} ${dt}`);
  assert.ok(peak<=.018,`unsupported aerial gait ${peak} ${don}/${civilian} ${dt}`);
  assert.ok(peakSwing>.012&&peakKnee>.5,'preserve alternating leg motion');
 }
});
test('gait starts, turns and stops remain continuous; recovery stays grounded and coordinates are preserved',()=>{
 for(const don of [true,false])for(const dt of [1/60,.04,.08]){
  const rig=buildCharacterRig(don);
  const p={x:2,z:3,heading:Math.PI,hp:100};
  updateCharacterRig(rig,p,dt,true,null,null,true);
  let previous=rig.userData.body.position.y;
  const checks=(gait=true)=>{
   const feet=bootHeights(rig);
   assert.ok(Math.min(...feet)>=-.002,'no ground penetration');
   if(gait)assert.ok(Math.abs(rig.userData.body.position.y-previous)<=.12,'no body teleport between successive gait poses');
   previous=rig.userData.body.position.y;
   assert.deepEqual(rig.position.toArray(),[p.x,0,p.z]);
  };
  for(let i=0;i<Math.ceil(2/dt);i++){p.x+=dt*10;p.heading=Math.PI/2;updateCharacterRig(rig,p,dt,false,null,null,true);checks()}
  for(let i=0;i<Math.ceil(2/dt);i++){p.z-=dt*10;p.heading=Math.PI;updateCharacterRig(rig,p,dt,false,null,null,true);checks()}
  for(let i=0;i<Math.ceil(2/dt);i++){updateCharacterRig(rig,p,dt,false,null,null,true);checks()}
  assert.ok(rigSnapshot(rig).pace<.01);
  assert.ok(Math.abs(rig.userData.body.position.y)<.015,'preserve standing silhouette');
  p.hp=0;for(let i=0;i<Math.ceil(2/dt);i++){updateCharacterRig(rig,p,dt,false,null,null,true);checks(false)}
  assert.ok(rigSnapshot(rig).recoveryBlend>.99);
  p.hp=40;for(let i=0;i<Math.ceil(2/dt);i++){updateCharacterRig(rig,p,dt,false,null,null,true);checks(false)}
  assert.ok(rigSnapshot(rig).recoveryBlend===0);
 }
});
