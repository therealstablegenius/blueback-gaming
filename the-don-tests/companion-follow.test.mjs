import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,distance,isBlocked} from '../public/the-don/game-core.js';
import {createCharacterSession,nextCharacterLine} from '../public/the-don/character-runtime.js';

// Match the application's pinned shared Three.js build in either a built or clean checkout.
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&/\/the-don\/(character-rig|render)\.js$/.test(context.parentURL??''))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {WorldRenderer}=await import('../public/the-don/render.js');

function quiet(ep,mode){
 const s=createRun(ep,mode);
 s.drones=[];s.spawnCd=1e9;
 if(s.boss)s.boss.cool=1e9;
 return s;
}
test('all nine episodes and both roles retain a conversational follow distance during six seconds of continuous travel',()=>{
 for(const ep of EPISODES)for(const mode of ['ally','don'])for(const dt of [1/60,.04,.08]){
  const s=quiet(ep,mode);
  let peak=distance(s.player,s.ally);
  for(let i=0;i<Math.round(6/dt);i++){
   step(s,dt,{z:-1});
   peak=Math.max(peak,distance(s.player,s.ally));
  }
  assert.ok(Math.abs(s.player.z+29)<.001,'existing player travel unchanged');
  assert.ok(peak<5,`episode ${ep.id}, ${mode}, dt=${dt}: gap ${peak.toFixed(3)} exceeds talk radius`);
  const character=createCharacterSession(ep,mode,{version:1,episodes:{}});
  const line=nextCharacterLine(character,s,{manual:true});
  assert.ok(line?.startsWith((mode==='ally'?'THE DON':'COALITION PARTNER')+': '));
  assert.ok(line.endsWith('[fictional dialogue]'));
  for(let i=0;i<Math.ceil(1/dt);i++)step(s,dt);
  assert.ok(distance(s.player,s.ally)>=2.949&&distance(s.player,s.ally)<=3.000001);
  const settled={x:s.ally.x,z:s.ally.z};
  for(let i=0;i<10;i++)step(s,dt);
  assert.deepEqual({x:s.ally.x,z:s.ally.z},settled,'stationary companion must not jitter');
 }
});
test('catch-up is bounded, preserves collision checks and cannot move an incapacitated character',()=>{
 for(const mode of ['ally','don']){
  const s=quiet(EPISODES[0],mode);
  Object.assign(s.player,{x:0,z:0});
  Object.assign(s.ally,{x:0,z:15});
  const beginning={...s.ally};
  step(s,.08);
  assert.ok(distance(beginning,s.ally)<=12*.08+1e-9);
  assert.ok(distance(s.player,s.ally)<15);
  s.obstacles=[{x:0,z:8,w:8,d:2}];
  for(let i=0;i<100;i++){
   step(s,.04);
   assert.equal(isBlocked(s,s.ally.x,s.ally.z),false);
  }
  assert.ok(s.ally.z>9.7-1e-9,'must not pass through the obstacle');
  s.ally.hp=0;const down={x:s.ally.x,z:s.ally.z};
  for(let i=0;i<50;i++)step(s,.04);
  assert.deepEqual({x:s.ally.x,z:s.ally.z},down);
  assert.equal(s.ally.hp,0);
  assert.equal(s.ally.reviveProgress,0);
 }
});
function rendererFixture(width,height,s){
 const r=Object.create(WorldRenderer.prototype);
 Object.assign(r,{world:new T.Group(),scene:new T.Scene(),objects:new Map(),pulseMeshes:[],low:width<height,
  camera:new T.PerspectiveCamera(48,width/height,.1,240),inspectionCamera:new T.PerspectiveCamera(38,width/height,.1,150),
  camTarget:new T.Vector3(),gameplayView:'close',
  renderer:{render(scene){scene.updateMatrixWorld(true)},domElement:{getBoundingClientRect:()=>({width,height})}}});
 r.scene.add(r.world);
 const original=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{r.setup(s.episode,s)}finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
 return r;
}
test('actual rig, close-camera projection and simulated heading preserve both characters in desktop and portrait travel fixtures',()=>{
 for(const mode of ['ally','don'])for(const [width,height] of [[1366,768],[390,844]]){
  const s=quiet(EPISODES[0],mode),r=rendererFixture(width,height,s);
  try{
   for(let i=0;i<150;i++){step(s,.04,{z:-1});r.update(s,.04)}
   const snap=r.characterSnapshot(),camera=r.cameraSnapshot();
   assert.equal(snap.ally.don,mode==='ally');
   assert.ok(snap.ally.pace>.9);
   assert.ok(snap.ally.knees.every(Number.isFinite));
   assert.deepEqual(r.ally.position.toArray(),[s.ally.x,-.06,s.ally.z]);
   assert.equal(camera.player.onScreen,true);
   assert.equal(camera.ally.onScreen,true,`companion outside ${width}x${height} close view`);
   assert.ok(camera.ally.height>50);
   for(let i=0;i<65;i++){step(s,.04);r.update(s,.04)}
   assert.ok(r.characterSnapshot().ally.pace<.01);
   assert.ok(r.characterSnapshot().ally.knees.every(k=>Math.abs(k)<.01));
  }finally{r.disposeGroup(r.world)}
 }
});
