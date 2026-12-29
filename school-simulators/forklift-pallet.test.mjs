import test from 'node:test';
import assert from 'node:assert/strict';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun,moveObject} from '../axiom0-casino/floor/practice3d-core.js';
import {FORK,makeLiftExercise,moveLift,performLift} from '../axiom0-casino/floor/practice3d-forklift.js';
import {PARTS,LOAD,LIFT_REACH,PALLET_DIM,TINE_DIM,liftAttachment,attachedLoadPart,attachedPalletPose,sweepDetachedPallet} from '../axiom0-casino/floor/forklift-sweep-core.js';
const spec=makeLiftExercise(LABS.forklift);
const start=()=>{const r=createRun(spec);r.selected='vehicle';r.objects.vehicle.forkHeight=FORK.floor;return r;};
function act(r,d,n,amount=.54){for(let i=0;i<n;i++)assert(moveLift(r,d,amount,spec).ok,d+':'+i);}
const pose=(x,z,heading=0,height=0)=>({x,z,heading,height});
const snapshot=r=>JSON.parse(JSON.stringify({objects:r.objects,distance:r.distance,step:r.step,cargo:r.cargo}));
test('detached pallet chassis collision prevents the formerly accepted ordinary 22nd forward action',()=>{
 const r=start();act(r,'forward',21);
 const before=snapshot(r);assert(!moveLift(r,'forward',.54,spec).ok);
 assert.equal(r.clearance.state,'CONTACT');assert.equal(r.clearance.part,'chassis');assert.equal(r.clearance.fixture,'pallet');
 assert.deepEqual(snapshot(r),before);assert.equal(r.collisions,1);
 assert(moveLift(r,'back',.54,spec).ok);assert.equal(r.clearance,null);
});
test('unattached load is exact at engagement and supported by two geometric model channels',()=>{
 const r=start();act(r,'forward',21);const initial={...r.objects.pallet};
 assert(performLift(r,spec).ok);assert.deepEqual(r.objects.pallet,initial);
 const a=r.liftAttachment,part=attachedLoadPart(a);
 assert(Math.abs(a.z+1.66)<1e-12);assert(part.z+part.hz<PARTS[0].z-PARTS[0].hz);
 assert.equal(PALLET_DIM.deckY,TINE_DIM.y+TINE_DIM.hy);
 act(r,'up',3);assert(Math.abs(r.objects.pallet.y-(r.objects.vehicle.forkHeight-FORK.floor))<1e-12);
 assert(Math.abs(r.objects.pallet.z-initial.z)<1e-12);
});
test('run through unchanged canonical controls, deposit has no snap and detached reverse is clear',()=>{
 const r=start();act(r,'forward',21);assert(performLift(r,spec).ok);act(r,'up',3);act(r,'back',6);act(r,'rightTurn',10);act(r,'forward',22);
 act(r,'leftTurn',10);act(r,'forward',7);act(r,'down',3);
 const p={...r.objects.pallet};assert(performLift(r,spec).ok);assert.equal(r.cargo,null);
 assert.deepEqual(r.objects.pallet,{...p,y:0});assert.equal(r.liftAttachment,undefined);
 const before=snapshot(r);assert(!moveLift(r,'forward',.54,spec).ok);assert.equal(r.clearance.fixture,'pallet');assert.deepEqual(snapshot(r),before);
 act(r,'back',19);assert(performLift(r,spec).ok);assert(r.completed);assert.deepEqual(r.objects.pallet,{...p,y:0});
});
test('runner channels refuse lateral misalignment, excess yaw, and too-short separation',()=>{
 const r=start();act(r,'forward',21);const v=r.objects.vehicle,p=r.objects.pallet;
 for(const q of [{...p,x:p.x+.20},{...p,heading:.2},{...p,z:v.z-1.4},{...p,y:.1}])assert.equal(liftAttachment(v,q),null);
 const q={...p,z:v.z-1.70,heading:Math.PI};assert(liftAttachment(v,q)); // symmetric physical underside
});
test('repeated keyboard-style smaller movement reaches valid engagement without requiring exact anchor',()=>{
 const r=start();act(r,'forward',32,.35);const p={...r.objects.pallet};
 assert(performLift(r,spec).ok);assert.deepEqual(r.objects.pallet,p);assert(Math.abs(r.liftAttachment.z+1.8)<1e-12);
});
test('old floor tolerance cannot award midair engagement or deposit',()=>{
 const r=start();act(r,'forward',21);
 r.objects.vehicle.forkHeight=FORK.floor+.01;
 assert(!performLift(r,spec).ok);assert.equal(r.step,0);assert.equal(r.cargo,null);
});
test('rotated detached pallet local OBB preserves forward rejection and reverse clearance',()=>{
 for(const h of [0,.2,Math.PI/4,-Math.PI/4,Math.PI/2,Math.PI,2.5]){
  const p={id:'pallet',label:'Training load',x:2-Math.sin(h)*LIFT_REACH,z:3-Math.cos(h)*LIFT_REACH,y:0,heading:h};
  const from=pose(2,3,h),fwd=pose(2-Math.sin(h)*.54,3-Math.cos(h)*.54,h),back=pose(2+Math.sin(h)*.54,3+Math.cos(h)*.54,h);
  assert.equal(sweepDetachedPallet(from,from,p).state,'CLEAR');
  const r=sweepDetachedPallet(from,fwd,p);
  assert.equal(r.state,'CONTACT');assert.equal(r.fixture,'pallet');assert(Math.abs(r.obstacle.x-p.x)<1e-12);assert(Math.abs(r.obstacle.heading-h)<1e-12);
  assert.equal(sweepDetachedPallet(from,back,p).state,'CLEAR');assert(r.visits<=127);
 }
});
test('pose and conservative envelope stay coherent for a fixed relative offset over arbitrary headings',()=>{
 const a={x:.025,z:-1.73,heading:.02};
 const part=attachedLoadPart(a);
 for(let i=0;i<1001;i++){
  const v={x:Math.cos(i),z:Math.sin(i),heading:-3.5+7*i/1000},p=attachedPalletPose(v,a,.53);
  for(const x of [-LOAD.hx,LOAD.hx])for(const z of [-LOAD.hz,LOAD.hz]){
   const wx=p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,wz=p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z;
   const dx=wx-v.x,dz=wz-v.z,lx=Math.cos(v.heading)*dx-Math.sin(v.heading)*dz,lz=Math.sin(v.heading)*dx+Math.cos(v.heading)*dz;
   assert(Math.abs(lx-part.x)<=part.hx+1e-12);assert(Math.abs(lz-part.z)<=part.hz+1e-12);
  }assert.equal(p.y,.53);
 }
});
test('invalid detached and missing attached pose fail closed',()=>{
 assert.equal(sweepDetachedPallet(pose(0,0),pose(1,0),{x:NaN,y:0,z:0,heading:0}).state,'POTENTIAL');
 const r=start();r.cargo='pallet';r.objects.vehicle.forkHeight=.7;const before=snapshot(r);
 assert(!moveLift(r,'back',.54,spec).ok);assert.deepEqual(snapshot(r),before);
});
test('legacy default forklift keeps original geometry flags and ordinary movement API',()=>{
 const ordinary=createRun(LABS.forklift);assert.equal(ordinary.objects.vehicle.liftMast,undefined);assert.equal(ordinary.objects.pallet.liftPallet,undefined);
 ordinary.selected='vehicle';assert(moveObject(ordinary,'vehicle','forward',.54,LABS.forklift).ok);assert.equal(ordinary.objects.vehicle.z,7.46);
 assert.equal(spec.objects.find(o=>o.id==='pallet').liftPallet,true);
});
test('actual original lift-only mesh extents and deck/tine dimensions (requires installed Three module)',async()=>{
 const THREE=await import('../axiom0-casino/floor/three.module.js');
 const {model}=await import('../axiom0-casino/floor/practice3d-models.js');
 const pallet=model({model:'crate',liftPallet:true}),p=new THREE.Box3().setFromObject(pallet);
 const v=model({model:'forklift',liftMast:true}),c=v.userData.forkCarriage;
 const tines=c.children.filter(m=>m.geometry?.parameters?.depth===TINE_DIM.hz*2);
 assert.equal(tines.length,2);assert(Math.abs(p.min.y)<1e-6);assert(Math.abs(p.max.x-PALLET_DIM.hx)<1e-6);
 assert(Math.abs(p.min.z+PALLET_DIM.hz)<1e-6);assert(Math.abs(p.max.y-LOAD.y1)<1e-6);
 for(const t of tines){const b=new THREE.Box3().setFromObject(t);assert(Math.abs(b.max.y-PALLET_DIM.deckY)<1e-6);}
});
