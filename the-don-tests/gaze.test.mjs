import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
if(!existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url))){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}});
}
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:4,z:-6,heading:0,hp:100});
test('both fictional hero roles track a check-in to either side with bounded iris/pupil geometry and neutral listener',()=>{
 for(const don of [true,false])for(const side of [-1,1]){
  const speaker=buildCharacterRig(don),listener=buildCharacterRig(!don);
  updateCharacterRig(speaker,actor,.02,true);updateCharacterRig(listener,actor,.02,true);
  const heading=side*1.4,eyes=speaker.userData.eyes;
  assert.ok(eyes.every(e=>e.gaze.position.x===0&&e.gaze.children.length===2));
  let peak=0;
  for(let i=1;i<=65;i++){
   updateCharacterRig(speaker,actor,.02,false,{heading,elapsed:i*.02},'checkin');
   updateCharacterRig(listener,actor,.02);
   const x=speaker.userData.gazeX;
   peak=Math.max(peak,side*x);
   assert.ok(Math.abs(x)<=.022&&Number.isFinite(x));
   // Iris and pupil move together; both are inside the unchanged sclera width.
   for(const eye of eyes){
    assert.equal(eye.gaze.position.x,x);
    assert.ok(Math.abs(x)+eye.gaze.children[0].scale.x<.059);
    assert.ok(eye.gaze.position.z<=0&&eye.gaze.position.z>-.002);
   }
   assert.equal(rigSnapshot(listener).gazeX,0);
  }
  assert.ok(peak>.012,'detectable anticipatory eye tracking');
  assert.ok(Math.abs(speaker.rotation.y-heading)<.01,'existing body heading still converges');
  for(let i=0;i<45;i++)updateCharacterRig(speaker,actor,.02);
  assert.ok(Math.abs(rigSnapshot(speaker).gazeX)<.0001);
  assert.deepEqual(speaker.position.toArray(),[4,0,-6]);
  assert.deepEqual(actor,{x:4,z:-6,heading:0,hp:100});
 }
});
test('injury, walking and civilian budget suppress gaze; paired heroes blink out of phase',()=>{
 const d=buildCharacterRig(true),p=buildCharacterRig(false),c=buildCharacterRig(false,true);
 for(const rig of [d,p,c])updateCharacterRig(rig,actor,.02,true);
 for(let i=1;i<=3;i++)updateCharacterRig(d,actor,.02,false,{heading:-1.4,elapsed:i*.02});
 assert.ok(Math.abs(rigSnapshot(d).gazeX)>.01);
 for(let i=0;i<25;i++)updateCharacterRig(d,{...actor,hp:20},.02,false,{heading:-1.4,elapsed:.4});
 assert.ok(Math.abs(rigSnapshot(d).gazeX)<.0001);
 for(let i=1;i<=60;i++){
  updateCharacterRig(p,{...actor,x:4+i*.14},.02,false,{heading:-1.4,elapsed:.4});
  updateCharacterRig(c,actor,.02,false,{heading:-1.4,elapsed:.4});
 }
 assert.ok(rigSnapshot(p).pace>.99);
 assert.ok(Math.abs(rigSnapshot(p).gazeX)<.0001);
 assert.equal(rigSnapshot(c).gazeX,0);
 // Rebuild synchronized actors and sample two complete blink cycles.
 const a=buildCharacterRig(true),b=buildCharacterRig(false);
 let aMin=1,bMin=1,simultaneous=0;
 for(let i=0;i<420;i++){
  updateCharacterRig(a,actor,.02);updateCharacterRig(b,actor,.02);
  const x=rigSnapshot(a).blink,y=rigSnapshot(b).blink;
  aMin=Math.min(aMin,x);bMin=Math.min(bMin,y);
  if(x<.2&&y<.2)simultaneous++;
 }
 assert.ok(aMin<.15&&bMin<.15);
 assert.equal(simultaneous,0);
});
