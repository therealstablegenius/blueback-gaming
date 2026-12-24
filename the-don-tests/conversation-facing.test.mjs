import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';
import {createCharacterSession,nextCharacterLine} from '../public/the-don/character-runtime.js';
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
const error=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
function fixture(ep,mode,width=1366,height=768){
 const s=createRun(ep,mode);s.drones=[];s.spawnCd=1e9;s.time=12;
 if(s.boss)s.boss.cool=1e9;
 // Deliberately face away from a nearby listener, within ordinary talk range.
 Object.assign(s.player,{x:1.5,z:20,heading:0});
 Object.assign(s.ally,{x:-1.4,z:20,heading:-1.25});
 const r=Object.create(WorldRenderer.prototype);
 Object.assign(r,{world:new T.Group(),scene:new T.Scene(),objects:new Map(),pulseMeshes:[],low:width<height,
  camera:new T.PerspectiveCamera(48,width/height,.1,240),inspectionCamera:new T.PerspectiveCamera(38,width/height,.1,150),
  camTarget:new T.Vector3(),gameplayView:'close',
  renderer:{render(scene){scene.updateMatrixWorld(true)},domElement:{getBoundingClientRect:()=>({width,height})}}});
 r.scene.add(r.world);
 const original=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{r.setup(ep,s)}finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
 return {s,r};
}
function speak(s,r){
 const c=createCharacterSession(s.episode,s.mode,{version:1,episodes:{}});
 const line=nextCharacterLine(c,s);
 assert.ok(line?.endsWith('[fictional dialogue]'));
 r.setDialogueContext(c.lastContext);
 return c.lastContext;
}
test('automatic fictional dialogue turns the nearby stationary speaking character toward the listener in both roles and viewports',t=>{
 for(const mode of ['ally','don'])for(const [width,height] of [[1366,768],[390,844]]){
  const {s,r}=fixture(EPISODES[0],mode,width,height);
  try{
   const before=JSON.stringify(s.ally),target=Math.atan2(s.player.x-s.ally.x,s.player.z-s.ally.z);
   const initialError=error(r.ally.rotation.y,target);
   assert.ok(initialError>2.5);
   speak(s,r);
   let peakGaze=0,largestTurn=0;
   for(let i=0;i<75;i++){
    const heading=r.ally.rotation.y;r.update(s,.02);
    peakGaze=Math.max(peakGaze,Math.abs(r.characterSnapshot().ally.gazeX));
    largestTurn=Math.max(largestTurn,error(heading,r.ally.rotation.y));
   }
   const snap=r.characterSnapshot(),camera=r.cameraSnapshot();
   const finalError=error(r.ally.rotation.y,target);
   t.diagnostic(JSON.stringify({mode,width,height,initialError,finalError,peakGaze,largestTurn,context:snap.ally.mood}));
   assert.ok(finalError<.04,`automatic speech looks away: ${finalError}`);
   assert.ok(peakGaze>.01&&largestTurn<.5);
   assert.equal(snap.ally.checkIn,false,'no fabricated manual interaction');
   assert.ok(snap.ally.hands[0].gesture===0&&snap.player.hands[0].gesture===0);
   assert.equal(snap.player.gazeX,0);assert.equal(snap.player.heading,0);
   assert.equal(snap.ally.don,mode==='ally');
   assert.ok(camera.player.onScreen&&camera.ally.onScreen);
   assert.equal(JSON.stringify(s.ally),before,'presentation must not modify simulation heading or coordinates');
   r.setDialogueContext(null);for(let i=0;i<55;i++)r.update(s,.02);
   assert.ok(error(r.ally.rotation.y,s.ally.heading)<.01);
   assert.ok(Math.abs(r.characterSnapshot().ally.gazeX)<.0001);
   // The established explicit check-in retains its manual-only nod and hand.
   r.setDialogueContext('checkin');r.beginCheckIn(s);
   let gesture=0;
   for(let i=0;i<30;i++){s.time+=.02;r.update(s,.02);gesture=Math.max(gesture,r.characterSnapshot().ally.hands[0].gesture)}
   assert.ok(r.characterSnapshot().ally.checkIn&&gesture>.5);
  }finally{r.disposeGroup(r.world)}
 }
});
test('movement, injury, distance, proximity ambiguity, outcome and neutral captions suppress automatic facing across all chapters',()=>{
 for(const ep of EPISODES)for(const mode of ['ally','don']){
  const {s,r}=fixture(ep,mode);
  try{
   speak(s,r);
   const settle=()=>{for(let i=0;i<30;i++)r.update(s,.04);};
   settle();assert.ok(error(r.ally.rotation.y,Math.PI/2)<.01);
   // The actual simulation state can change independently of presentation.
   s.ally.hp=20;settle();assert.ok(error(r.ally.rotation.y,s.ally.heading)<.01);
   s.ally.hp=100;s.player.x=20;settle();assert.ok(error(r.ally.rotation.y,s.ally.heading)<.01);
   s.player.x=s.ally.x;s.player.z=s.ally.z;settle();assert.ok(error(r.ally.rotation.y,s.ally.heading)<.01);
   s.player.x=s.ally.x+2.9;s.status='failed';settle();assert.ok(error(r.ally.rotation.y,s.ally.heading)<.01);
   s.status='playing';r.setDialogueContext(null);settle();assert.ok(error(r.ally.rotation.y,s.ally.heading)<.01);
   // Moving companion continues to face the simulation's path, not the speaking target.
   r.setDialogueContext('chapter');
   for(let i=0;i<30;i++){
    s.player.z+=.24;s.ally.z+=.24;s.ally.heading=0;r.update(s,.04);
   }
   assert.ok(error(r.ally.rotation.y,0)<.01);
   assert.ok(r.characterSnapshot().ally.pace>.8);
   assert.ok(Math.abs(r.characterSnapshot().ally.gazeX)<.0001);
  }finally{r.disposeGroup(r.world)}
 }
});
