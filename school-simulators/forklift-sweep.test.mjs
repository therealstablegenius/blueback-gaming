import test from 'node:test';
import assert from 'node:assert/strict';
import {LABS} from '../axiom0-casino/floor/practice3d-specs.js';
import {createRun} from '../axiom0-casino/floor/practice3d-core.js';
import {FORK,makeLiftExercise,moveLift,performLift} from '../axiom0-casino/floor/practice3d-forklift.js';
import {PARTS,LOAD,LIFT_REACH,fixedFixtures,worldBox,separation,sweepBox,sweepLift} from '../axiom0-casino/floor/forklift-sweep-core.js';
const pose=(x,z,heading=0,height=0)=>({x,z,heading,height});
const fixture={id:'synthetic',x:0,z:-2,hx:.2,hz:.2,y0:0,y1:.55};
const cargo={id:'cargo',x:0,z:-2,hx:.6,hz:.5,y0:0,y1:1,lift:true};
const spec=makeLiftExercise(LABS.forklift);
function start(){const r=createRun(spec);r.selected='vehicle';r.objects.vehicle.forkHeight=FORK.floor;return r;}
test('translation tunneling: endpoints clear, interior sampled contact',()=>{
 const a=pose(-3,0),b=pose(3,0);
 assert(separation(worldBox(a,cargo),fixture).horizontal>0);assert(separation(worldBox(b,cargo),fixture).horizontal>0);
 const q=sweepBox(a,b,cargo,fixture);assert.equal(q.state,'CONTACT');assert.equal(q.t,.5);
});
test('rotational cargo corner strike, chassis remains clear; shortest yaw wrap',()=>{
 const a=pose(0,0,-1.4),b=pose(0,0,1.4);
 assert(separation(worldBox(a,cargo),fixture).horizontal>0);assert(separation(worldBox(b,cargo),fixture).horizontal>0);
 assert.equal(sweepBox(a,b,cargo,fixture).state,'CONTACT');
 assert.equal(sweepBox(a,b,PARTS[0],fixture).state,'CLEAR');
 assert.equal(sweepBox(pose(0,0,Math.PI-.01),pose(0,0,-Math.PI+.01),cargo,fixture).state,'CLEAR');
});
test('vertical clearance is independent of planar overlap and raising can hit overhead volume',()=>{
 assert.equal(sweepBox(pose(-3,0,0,1),pose(3,0,0,1),cargo,fixture).state,'CLEAR');
 const overhead={...fixture,y0:1.45,y1:1.65};
 assert.equal(sweepBox(pose(0,0,0,0),pose(0,0,0,1),cargo,overhead).state,'CONTACT');
});
test('touching is blocked and invalid/ambiguous/depth-budget never clear',()=>{
 assert.equal(sweepBox(pose(.8,0),pose(.8,0),cargo,fixture).state,'CONTACT');
 assert.equal(sweepBox(pose(1.5,0),pose(1.5,0,Math.PI),cargo,fixture).state,'POTENTIAL');
 assert.equal(sweepBox(pose(NaN,0),pose(1,0),cargo,fixture).state,'POTENTIAL');
 const a=pose(-3,.901),b=pose(3,.901);
 // narrow near miss with motion bound insufficient at root
 assert.equal(sweepBox(a,b,cargo,fixture,{maxDepth:0}).state,'POTENTIAL');
 assert.equal(sweepBox(a,b,cargo,fixture).state,'CLEAR');
});
test('geometric assumptions match existing source and fixture list excludes bay/own pallet',()=>{
 const f=fixedFixtures(start().objects);assert.deepEqual(f.map(x=>x.id),['rack','barrier']);
 assert.equal(f[0].hx,1.4);assert.equal(f[1].hz,.245);
 assert.deepEqual(worldBox(pose(0,0,Math.PI/2,.5),LOAD).x,-LIFT_REACH);
});
test('actual room: attached cargo front touches barrier while chassis and endpoint center stay clear; atomic hold',()=>{
 const r=start(),v=r.objects.vehicle;v.x=0;v.z=3+2.6+(LIFT_REACH-1.38);v.heading=0;v.forkHeight=.698;r.cargo='pallet';r.liftAttachment={x:0,z:-LIFT_REACH,heading:0};
 Object.assign(r.objects.pallet,{x:0,z:4.22,y:.518,heading:0});
 const before={v:{...v},p:{...r.objects.pallet},d:r.distance,s:r.step};
 const q=moveLift(r,'forward',.54,spec);
 assert.equal(q.ok,false);assert.equal(r.clearance.state,'CONTACT');assert.equal(r.clearance.part,'cargo');assert.equal(r.clearance.fixture,'barrier');
 assert.equal(r.collisions,1);assert.deepEqual(v,before.v);assert.deepEqual(r.objects.pallet,before.p);assert.equal(r.distance,before.d);assert.equal(r.step,before.s);
 assert(moveLift(r,'back',.54,spec).ok);assert.equal(r.clearance,null);assert(v.z>before.v.z);
});
test('attached cargo blocked at rack during travel and empty chassis cannot rotate through fixture',()=>{
 const r=start(),v=r.objects.vehicle;v.x=0;v.z=-7.3+(LIFT_REACH-1.38);v.heading=0;v.forkHeight=.72;r.cargo='pallet';r.liftAttachment={x:0,z:-LIFT_REACH,heading:0};
 assert(!moveLift(r,'forward',.54,spec).ok);assert.equal(r.clearance.fixture,'rack');
 const r2=start();Object.assign(r2.objects.vehicle,{x:1.71,z:3,heading:0});
 const old=r2.objects.vehicle.heading;assert(!moveLift(r2,'leftTurn',.16,spec).ok);assert.equal(r2.objects.vehicle.heading,old);
});
test('deterministic seeded dense independent sampled oracle finds no clear interval overlap',()=>{
 let seed=42,clear=0,hit=0;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const satIndependent=(b,o)=>{
  if(b.y1<o.y0-1e-9||b.y0>o.y1+1e-9)return false;
  const vertices=(x,z,hx,hz,theta)=>{
   const c=Math.cos(theta),s=Math.sin(theta);return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>[x+c*i*hx+s*j*hz,z-s*i*hx+c*j*hz]);
  };
  const a=vertices(b.x,b.z,b.hx,b.hz,b.heading),v=vertices(o.x,o.z,o.hx,o.hz,0);
  for(const p of [a,v])for(let k=0;k<2;k++){
   const e=[p[k+1][0]-p[k][0],p[k+1][1]-p[k][1]],n=Math.hypot(...e),axis=[-e[1]/n,e[0]/n];
   const projection=q=>q.map(([x,z])=>x*axis[0]+z*axis[1]),u=projection(a),w=projection(v);
   if(Math.max(...u)<Math.min(...w)-1e-9||Math.max(...w)<Math.min(...u)-1e-9)return false;
  }return true;
 };
 for(let i=0;i<1000;i++){
  const a=pose(rnd()*8-4,rnd()*8-4,rnd()*6-3,rnd()),b=pose(rnd()*8-4,rnd()*8-4,a.heading+(rnd()-.5)*2.9,rnd());
  const q=sweepBox(a,b,cargo,fixture);assert(q.visits<=127);
  if(q.state==='CLEAR'){clear++;for(let j=0;j<=128;j++){const t=j/128,p=pose(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,a.heading+(b.heading-a.heading)*t,a.height+(b.height-a.height)*t);assert(!satIndependent(worldBox(p,cargo),fixture));}}
  else if(q.state==='CONTACT'){hit++;assert(satIndependent(q.box,fixture));}
 }assert(clear>100);assert(hit>5);
});
test('declared envelopes contain actual original model vertices in local space',async()=>{
 const THREE=await import('../axiom0-casino/floor/three.module.js');
 const {model}=await import('../axiom0-casino/floor/practice3d-models.js');
 const vehicle=model({model:'forklift',liftMast:true}),carriage=vehicle.userData.forkCarriage;vehicle.remove(carriage);
 function contains(object,box){
  const b=new THREE.Box3().setFromObject(object),e=1e-6;
  for(const [k,min,max] of [['x',box.x-box.hx,box.x+box.hx],['z',box.z-box.hz,box.z+box.hz],['y',box.y0,box.y1]]){
   assert(b.min[k]>=min-e&&b.max[k]<=max+e,k+' vertices outside '+JSON.stringify({min:b.min[k],max:b.max[k],boundMin:min,boundMax:max}));
  }
 }
 contains(vehicle,PARTS[0]);contains(carriage,PARTS[1]);
 contains(model({model:'crate',liftPallet:true}),{...LOAD,z:0});
 for(const o of fixedFixtures(start().objects))contains(model({model:o.id}),{...o,x:0,z:0});
});
