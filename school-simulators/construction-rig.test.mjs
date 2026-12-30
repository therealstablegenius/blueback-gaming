import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {M,DT,createRun,command,insertBarrier,step,gap,eligible,record} from './construction/construction-core.js';
import {makeTrolley,makeTrack,SENSOR_LAYOUT,TRACK_LAYOUT} from './construction/construction-rig.js';
const near=(a,b,t=2e-7)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const rig=()=>{const material=new THREE.MeshStandardMaterial();return makeTrolley(THREE,{black:material,deck:material,rail:material,orange:material});};
const bounds=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true);};
function pose(r,s){r.cart.position.x=s.x;for(const wheel of r.wheels)wheel.rotation.z=-s.travel/M.wheelR;}
test('exact original solid trolley envelope includes flush lens but excludes the symbolic signal',()=>{
 const r=rig(),b=bounds(r.solid);near(b.min.x,-M.halfLength);near(b.max.x,M.halfLength);
 near(SENSOR_LAYOUT.lensX+.022/2,M.halfLength,1e-12);
 assert.equal(r.sensorBeam.parent,r.cart);assert.ok(bounds(r.cart).max.x>M.halfLength);assert.equal(r.solid.children.includes(r.sensorBeam),false);
 assert.equal(r.wheels.length,4);
});
test('solid longitudinal bounds stay synchronized while wheels roll in both directions',()=>{
 const r=rig();for(let i=-100;i<=100;i++){const s={x:i/40,travel:i*.137};pose(r,s);const b=bounds(r.solid);near(b.min.x,s.x-M.halfLength);near(b.max.x,s.x+M.halfLength);}
});
test('each original wheel outer cylinder is tangent to the rail at its authored resting orientation',()=>{
 const r=rig();for(const wheel of r.wheels){const b=bounds(wheel.children[0]);near(b.min.y,.23-M.wheelR);near(b.min.y,.09);}
});
test('actual solid geometry preserves model clearance in both exact-rate barrier approach cases',()=>{
 for(const dt of [DT,DT/2,.013]){const s=createRun(),r=rig();assert.ok(insertBarrier(s));assert.ok(command(s,1));
  for(let i=0;i<1000&&! (s.interlock&&s.v===0);i++){assert.ok(step(s,dt));pose(r,s);const modelClearance=M.barrierX-M.barrierHalf-bounds(r.solid).max.x;near(modelClearance,gap(s));assert.ok(modelClearance>=M.margin-2e-7);}
  assert.ok(s.interlock);assert.equal(s.contact,false);assert.equal(s.v,0);assert.ok(!eligible(s));}
});
test('existing park-and-record dynamics remain unchanged after rig extraction',()=>{
 const s=createRun(),r=rig();command(s,1);while(s.x<1.65)assert.ok(step(s));command(s,0);while(s.v!==0)assert.ok(step(s));pose(r,s);
 near(bounds(r.solid).max.x,s.x+M.halfLength);assert.ok(eligible(s));assert.ok(record(s));assert.equal(step(s),false);
});

test('all 36 original sleepers seat on deck and under rails with no open gap or penetration',()=>{
 const scene=new THREE.Scene(),material=new THREE.MeshStandardMaterial();
 const deck=new THREE.Mesh(new THREE.BoxGeometry(8,.22,4.8),material);deck.position.y=-.11;scene.add(deck);
 const {rails,sleepers}=makeTrack(THREE,scene,{rail:material,black:material});
 assert.equal(rails.length,2);assert.equal(sleepers.length,36);
 const db=bounds(deck);
 for(const tie of sleepers){
  const tb=bounds(tie),rail=rails.find(r=>r.position.z===tie.position.z),rb=bounds(rail);
  near(tb.min.y,db.max.y,1e-7);near(tb.max.y,rb.min.y,1e-7);
  near(rb.max.y,.09,1e-7);assert.ok(tb.min.x>=rb.min.x&&tb.max.x<=rb.max.x);
  assert.ok(tb.min.z<=rb.min.z&&tb.max.z>=rb.max.z);
 }
});
test('actual rolling tread mesh stays within analytic polygon sagitta over full rotation',()=>{
 const r=rig(),mat=new THREE.MeshStandardMaterial(),scene=new THREE.Scene();
 const {rails}=makeTrack(THREE,scene,{rail:mat,black:mat});
 const railTop=bounds(rails[0]).max.y;
 const sagitta=M.wheelR*(1-Math.cos(Math.PI/TRACK_LAYOUT.wheelSegments));
 assert.ok(sagitta<.00017);
 const angles=[...Array.from({length:721},(_,i)=>2*Math.PI*i/720),Math.PI/TRACK_LAYOUT.wheelSegments];
 let maxGap=0;
 for(const a of angles)for(const wheel of r.wheels){
  wheel.rotation.z=a;
  const b=bounds(wheel.children[0]),g=b.min.y-railTop;
  assert.ok(g>=-1e-7&&g<=sagitta+1e-7,`angle ${a}: gap ${g}`);
  maxGap=Math.max(maxGap,g);
 }
 near(maxGap,sagitta,1e-7);
 for(const wheel of r.wheels){
  assert.equal(wheel.children[0].geometry.parameters.radialSegments,64);
  assert.equal(wheel.children[1].geometry.parameters.radialSegments,20);
 }
});
