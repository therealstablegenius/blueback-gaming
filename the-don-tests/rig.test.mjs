import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
// The static build copies Three from node_modules; support both built and clean npm worktrees.
if(!existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url))) {
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}});
}
const {buildCharacterRig,updateCharacterRig,rigSnapshot,dialogueMood}=await import('../public/the-don/character-rig.js');
const p={x:0,z:0,heading:Math.PI,hp:100};
test('original Don and partner share independent articulated pivots and PBR surfaces',()=>{
 for(const don of [false,true]){
  const rig=buildCharacterRig(don),u=rig.userData;
  assert.equal(rigSnapshot(rig).don,don);
  assert.equal(u.head.parent,u.chest);assert.equal(u.jaw.parent,u.head);
  for(const l of u.legs){assert.equal(l.knee.parent,l.hip);assert.equal(l.ankle.parent,l.knee)}
  for(const a of u.arms){assert.equal(a.elbow.parent,a.shoulder);assert.equal(a.wrist.parent,a.elbow)}
  let meshes=0;rig.traverse(o=>{if(o.isMesh){meshes++;assert.equal(o.material.isMeshStandardMaterial,true);assert.ok(o.geometry.attributes.normal.count>0)}});
  assert.ok(meshes>=40&&meshes<=100,`mesh budget ${meshes}`);
 }
});
test('movement produces smoothed articulated gait, then settles without a snap',()=>{
 const rig=buildCharacterRig(true);updateCharacterRig(rig,p,.016,true);
 let knee=0, elbow=0;
 for(let i=1;i<=80;i++){updateCharacterRig(rig,{...p,x:i*.14},.02);const q=rigSnapshot(rig);knee=Math.max(knee,...q.knees);elbow=Math.min(elbow,...q.elbows)}
 assert.ok(knee>.5&&elbow<-.4);assert.ok(rigSnapshot(rig).pace>.9);
 updateCharacterRig(rig,{...p,x:80*.14},.02);assert.ok(rigSnapshot(rig).pace>.5);
 for(let i=0;i<100;i++)updateCharacterRig(rig,{...p,x:80*.14},.02);
 assert.ok(rigSnapshot(rig).pace<.01);
});
test('blink, injury expression, angle wrap and role-specific rig state remain finite',()=>{
 const rig=buildCharacterRig(true);updateCharacterRig(rig,{...p,heading:Math.PI-.01},.016,true);
 updateCharacterRig(rig,{...p,heading:-Math.PI+.01,hp:15},.02);
 assert.ok(Math.abs(rig.rotation.y-Math.PI)<.03);
 let blink=1;for(let i=0;i<220;i++){updateCharacterRig(rig,{...p,hp:15},.02);blink=Math.min(blink,rigSnapshot(rig).blink)}
 assert.ok(blink<.15);assert.ok(rigSnapshot(rig).hurt>.95);
 for(let i=0;i<100;i++)updateCharacterRig(rig,p,.02);
 assert.ok(rigSnapshot(rig).hurt<.01);
 assert.ok(rigSnapshot(buildCharacterRig(false)).pace===0);
});

test('check-in blends toward the listener, nods, and returns to idle in both roles',()=>{
 for(const don of [false,true]){
  const rig=buildCharacterRig(don);
  const actor=Object.freeze({...p,heading:0});
  const target=-Math.PI/2;
  updateCharacterRig(rig,actor,.02,true);
  updateCharacterRig(rig,actor,.02,false,{heading:target,elapsed:0});
  assert.ok(rig.rotation.y<0&&rig.rotation.y>target);
  let maxPitch=0;
  for(let i=1;i<=70;i++){
   updateCharacterRig(rig,actor,.02,false,{heading:target,elapsed:i*.02});
   maxPitch=Math.max(maxPitch,rigSnapshot(rig).headPitch);
  }
  assert.ok(maxPitch>.14);
  assert.ok(Math.abs(rig.rotation.y-target)<.01);
  assert.ok(Math.abs(rigSnapshot(rig).headPitch)<.03);
  assert.equal(rigSnapshot(rig).checkIn,true);
  assert.equal(actor.heading,0);
  for(let i=0;i<30;i++)updateCharacterRig(rig,actor,.02);
  assert.equal(rigSnapshot(rig).checkIn,false);
  assert.ok(Math.abs(rig.rotation.y)<.01);
 }
});

test('every fictional dialogue context has a defined silent facial pose',()=>{
 const profiles={neutral:[null,'unrecognized'],warm:['humor','humor-callback','trust','progress','ready'],concern:['wounded','injured','distant','low'],resolve:['spirit','chapter','opening'],attention:['checkin','memory']};
 for(const [mood,contexts] of Object.entries(profiles))for(const context of contexts)assert.equal(dialogueMood(context),mood);
});
test('both role rigs blend actual facial transforms, injury overrides warmth, and neutral returns',()=>{
 for(const don of [false,true]){
  const rig=buildCharacterRig(don), listener=buildCharacterRig(!don);
  const actor=Object.freeze({...p,heading:0});
  updateCharacterRig(rig,actor,.02,true);
  const neutral=rigSnapshot(rig).expression;
  updateCharacterRig(listener,actor,.02,true);
  updateCharacterRig(rig,actor,.02,false,null,'humor');
  const first=rigSnapshot(rig).expression;
  assert.ok(first.mouthWidth>neutral.mouthWidth&&first.mouthWidth<.08);
  for(let i=0;i<50;i++)updateCharacterRig(rig,actor,.02,false,null,'humor');
  const happy=rigSnapshot(rig);
  assert.equal(happy.mood,'warm');
  assert.ok(happy.expression.mouthWidth>.085&&happy.expression.cornerY>-.12);
  assert.deepEqual(rigSnapshot(listener).expression,neutral);
  for(let i=0;i<60;i++)updateCharacterRig(rig,{...actor,hp:20},.02,false,null,'humor');
  const injured=rigSnapshot(rig);
  assert.equal(injured.mood,'concern');assert.ok(injured.expression.mouthWidth<.065&&injured.expression.browY>.18);
  for(let i=0;i<60;i++)updateCharacterRig(rig,actor,.02,false,null,'spirit');
  const resolve=rigSnapshot(rig);
  assert.equal(resolve.mood,'resolve');assert.ok(resolve.expression.browY<.15);
  for(let i=0;i<80;i++)updateCharacterRig(rig,actor,.02);
  assert.equal(rigSnapshot(rig).mood,'neutral');assert.deepEqual(rigSnapshot(rig).expression,neutral);
  assert.deepEqual(actor,{...p,heading:0});
 }
});


test('anatomical silhouette preserves standing scale, grounded feet and neck attachment',async()=>{
 const T=await import(existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url))
  ? '../public/casino-floor/three.module.js' : 'three');
 for(const [don,civilian] of [[true,false],[false,false],[false,true]]){
  const rig=buildCharacterRig(don,civilian),{head,chest}=rig.userData;
  const overall=new T.Box3().setFromObject(rig,true),face=new T.Box3().setFromObject(head,true);
  const height=overall.max.y-overall.min.y,headHeight=face.max.y-face.min.y;
  // Baseline measured 2.615 arena units tall; the head consumed 26.6% of that height.
  assert.ok(height>2.58&&height<2.65);
  assert.ok(headHeight/height>.15&&headHeight/height<.19);
  assert.ok(overall.min.y>=0&&overall.min.y<.025);
  const neck=don?chest.getObjectByName('don-supported-neck'):chest.children.find(o=>o.isMesh&&o.geometry.type==='CylinderGeometry'&&Math.abs(o.position.y-.92)<.001);
  assert.ok(neck,'neck mesh is required');
  const neckBounds=new T.Box3().setFromObject(neck,true);
  assert.ok(neckBounds.max.y-neckBounds.min.y<headHeight*.45,'short neck silhouette');
  assert.ok(neckBounds.max.y>face.min.y&&neckBounds.min.y<face.min.y,'head overlaps neck');
  // Moving and speech poses retain the same transform hierarchy and world-space root.
  updateCharacterRig(rig,{x:7,z:-4,heading:2,hp:100},.02,true,null,'humor');
  assert.deepEqual(rig.position.toArray(),[7,0,-4]);
  assert.equal(rigSnapshot(rig).mood,'warm');
  assert.ok(Math.abs(head.scale.y-.58)<1e-6);
 }
});
