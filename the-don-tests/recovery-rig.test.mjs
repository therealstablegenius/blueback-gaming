import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&/\/the-don\/(character-rig|render)\.js$/.test(context.parentURL??''))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const {WorldRenderer}=await import('../public/the-don/render.js');
const {EPISODES}=await import('../public/the-don/campaign.js');
const {createRun,step,COMPANION_RECOVERY_RANGE,COMPANION_RECOVERY_TARGET}=await import('../public/the-don/game-core.js');

function bounds(rig){
 // The renderer normally updates the complete scene matrix before drawing.
 // Do that here before evaluating the CPU-skinned vertex bounds.
 rig.updateMatrixWorld(true);
 return new T.Box3().setFromObject(rig,true);
}
const actor=Object.freeze({x:5,z:-3,heading:1.4,hp:100});
test('both hero rigs visibly lower into a supported recovery pose and stand again without penetrating the arena floor',()=>{
 for(const don of [true,false]){
  const rig=buildCharacterRig(don),down=Object.freeze({...actor,hp:0}),up=Object.freeze({...actor,hp:40});
  updateCharacterRig(rig,actor,.02,true,null,null,true);
  const standing=bounds(rig).max.y;
  assert.equal(rigSnapshot(rig).recoveryBlend,0);
  updateCharacterRig(rig,down,.02,false,null,'humor',true);
  const initial=rigSnapshot(rig).recoveryBlend;
  assert.ok(initial>0&&initial<.25);
  for(let i=0;i<79;i++){
   updateCharacterRig(rig,down,.02,false,null,'humor',true);
   const b=bounds(rig);
   assert.ok(b.min.y>=-.005,'the downed rig must remain above the arena floor');
  }
  const kneeling=bounds(rig),pose=rigSnapshot(rig);
  assert.ok(pose.recoveryBlend>.99&&pose.bodyY<-.40);
  assert.ok(standing-kneeling.max.y>.48);
  assert.ok(pose.knees[0]>.80&&pose.knees[1]>1.60);
  assert.equal(pose.mood,'concern');
  assert.deepEqual(rig.position.toArray(),[actor.x,0,actor.z]);
  updateCharacterRig(rig,up,.02,false,null,null,true);
  assert.ok(rigSnapshot(rig).recoveryBlend>0&&rigSnapshot(rig).recoveryBlend<1);
  for(let i=0;i<99;i++){
   updateCharacterRig(rig,up,.02,false,null,null,true);
   assert.ok(bounds(rig).min.y>=-.005,'the standing transition must remain above the arena floor');
  }
  const recovered=rigSnapshot(rig);
  assert.equal(recovered.recoveryBlend,0);
  assert.ok(Math.abs(bounds(rig).max.y-standing)<.03);
  assert.deepEqual(recovered.knees,[0,0]);
  assert.deepEqual(rig.position.toArray(),[actor.x,0,actor.z]);
  assert.deepEqual(down,{...actor,hp:0});
 }
});

test('the new recovery animation is confined to the designated companion, never a player or civilian',()=>{
 for(const [don,civilian,companion] of [[true,false,false],[false,false,false],[false,true,true]]){
  const rig=buildCharacterRig(don,civilian);
  updateCharacterRig(rig,{...actor,hp:0},.02,true,null,null,companion);
  for(let i=0;i<80;i++)updateCharacterRig(rig,{...actor,hp:0},.02,false,null,null,companion);
  const snapshot=rigSnapshot(rig);
  assert.equal(snapshot.recoveryBlend,0);
  assert.ok(Math.abs(snapshot.bodyY)<.015);
  assert.deepEqual(snapshot.knees,[0,0]);
 }
});

function fixture(width,height,mode){
 const r=Object.create(WorldRenderer.prototype);
 Object.assign(r,{world:new T.Group(),scene:new T.Scene(),objects:new Map(),pulseMeshes:[],low:width<height,
  camera:new T.PerspectiveCamera(48,width/height,.1,240),inspectionCamera:new T.PerspectiveCamera(38,width/height,.1,150),
  camTarget:new T.Vector3(),gameplayView:'close',
  // Actual scene, camera, meshes and CPU skinning; no WebGL context or fake pixel rendering.
  renderer:{render(scene){scene.updateMatrixWorld(true)},domElement:{getBoundingClientRect:()=>({width,height})}}});
 r.scene.add(r.world);
 const s=createRun(EPISODES[0],mode);
 s.drones=[];s.spawnCd=1e9;
 Object.assign(s.player,{x:0,z:0,heading:0});
 Object.assign(s.ally,{x:2,z:0,heading:0});
 // The original procedural terrain texture needs only a 2D canvas at setup.
 const original=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{r.setup(EPISODES[0],s)}finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
 return {r,s};
}

test('actual world update keeps a downed companion and a range-accurate recovery ring visible in both roles and both viewport projections',()=>{
 for(const mode of ['ally','don'])for(const [width,height] of [[1366,768],[390,844]]){
  const {r,s}=fixture(width,height,mode),ring=r.recoveryRing;
  assert.equal(r.ally.visible,true);
  assert.equal(ring.visible,false);
  assert.equal(ring.geometry.parameters.outerRadius,COMPANION_RECOVERY_RANGE);
  assert.equal(ring.material.color.getHex(),0xff9977);
  s.ally.hp=0;
  const before=JSON.stringify(s);
  r.update(s,.02);
  assert.equal(JSON.stringify(s),before);
  assert.equal(r.ally.visible,true);
  assert.equal(ring.visible,true);
  assert.deepEqual(ring.position.toArray(),[s.ally.x,-.06+.03,s.ally.z]);
  assert.equal(r.characterSnapshot().player.recoveryBlend,0);
  for(let i=0;i<80;i++){step(s,.02);r.update(s,.02)}
  assert.equal(s.ally.hp,0);
  assert.ok(r.characterSnapshot().ally.recoveryBlend>.99);
  assert.equal(r.cameraSnapshot().player.onScreen,true);
  assert.equal(r.cameraSnapshot().ally.onScreen,true);
  s.player.x=6;
  const amount=s.ally.reviveProgress;
  for(let i=0;i<20;i++)step(s,.02);
  r.update(s,.02);
  assert.equal(s.ally.reviveProgress,amount);
  assert.equal(ring.visible,true);
  assert.deepEqual(ring.position.toArray(),[s.ally.x,-.06+.03,s.ally.z]);
  s.player.x=0;
  for(let i=0;i<102;i++)step(s,.02);
  assert.equal(s.ally.hp,COMPANION_RECOVERY_TARGET);
  r.update(s,.02);
  assert.equal(ring.visible,false);
  assert.equal(r.ally.visible,true);
  assert.ok(r.characterSnapshot().ally.recoveryBlend<1);
  assert.equal(r.world.children.filter(o=>o===ring).length,1);
  let disposed=false;
  ring.geometry.addEventListener('dispose',()=>disposed=true);
  r.disposeGroup(r.world);
  assert.equal(disposed,true);
 }
});
