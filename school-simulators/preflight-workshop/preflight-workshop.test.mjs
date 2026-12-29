import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../../dist-school-preview/casino-floor/three.module.js';
import {solo} from '../../dist-school-preview/casino-floor/motor-pool.js';
import {initial,step,pose,STATIONS,R,TARGET_R,HALF_TRACK,WHEEL_R,STEP,N,REFLECTOR_SIZE,BOARD_FACE_OFFSET,AIM_STEP,MAX_AIM,emitter,direction,targetFace,reflectorHit} from './preflight-workshop-core.js';
import {createWorkshop} from './preflight-workshop-model.js';
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const move=(s,action,n)=>{for(let i=0;i<n;i++)s=step(s,action);return s};
test('bounded discrete ring and reversible differential rolling',()=>{const a=step(initial(),'cw');near(a.inner,(R-HALF_TRACK)*STEP/WHEEL_R%(2*Math.PI));near(a.outer,(R+HALF_TRACK)*STEP/WHEEL_R%(2*Math.PI));const b=step(a,'ccw');assert.equal(b.index,0);near(b.inner,0);near(b.outer,0);const c=move(initial(),'cw',N);assert.equal(c.index,0);near(pose(c).z,R);assert.ok(c.inner>=0&&c.inner<2*Math.PI)});
test('mast endpoints and exact deterministic replay',()=>{let a=move(initial(),'raise',50);assert.equal(pose(a).height,2.5);assert.equal(pose(move(a,'lower',50)).height,.75);const actions=['cw','cw','raise','ccw','fault','capture'];assert.deepEqual(actions.reduce(step,initial()),actions.reduce(step,initial()));assert.deepEqual(step(a,'reset'),initial())});
test('range matches explicit geometry and bias changes instrument only',()=>{let a=step(initial(),'capture');near(a.result.truth,1.468);near(a.result.reading,1.468);let b=step(step(a,'fault'),'capture');near(b.result.truth,a.result.truth);near(b.result.reading,1.718);assert.equal(Object.keys(b.records).length,2);assert.deepEqual(pose(a),pose(b));assert.equal(step(step(b,'cw'),'capture').result.kind,'unaligned')});
test('missing and height-misaligned boards do not invent readings; records bounded',()=>{let s=move(initial(),'cw',12);assert.equal(step(s,'capture').result.kind,'height');s=move(s,'raise',3);s=step(s,'capture');assert.equal(s.result.kind,'missing');assert.equal(s.result.reading,undefined);for(let i=0;i<100;i++)s=step(s,'capture');assert.equal(Object.keys(s.records).length,1)});
test('real mesh clearance at every index; cart wheels floor contact and mast bounds',()=>{const room=createWorkshop(THREE,solo);const pb=new THREE.Box3().setFromObject(room.plane,true);assert.ok(Math.hypot(Math.max(-pb.min.x,pb.max.x),Math.max(-pb.min.z,pb.max.z))<TARGET_R-.3);let s=initial();for(let i=0;i<N;i++){room.update(s);assert.ok(!new THREE.Box3().setFromObject(room.cart,true).intersectsBox(pb));near(room.wheels[0].position.y,WHEEL_R);near(room.wheels[1].position.y,WHEEL_R);near(room.slide.position.y,pose(s).height);s=step(s,'cw')}room.update(move(initial(),'raise',99));near(room.slide.position.y,2.5);room.dispose()});
test('real mesh wheel rotations, emitter origin and beam endpoint match core',()=>{const room=createWorkshop(THREE,solo);let s=move(initial(),'cw',6);s=move(s,'raise',6);s=step(s,'capture');room.update(s);near(room.wheels[0].rotation.x,s.outer);near(room.wheels[1].rotation.x,s.inner);assert.equal(room.beam.visible,true);const pos=room.beam.geometry.attributes.position;near(pos.getX(0),9.18,1e-6);near(pos.getY(1),2.25,1e-6);near(pos.getX(1),7.712,1e-6);room.update(step(s,'cw'));assert.equal(room.beam.visible,false);const scene=new THREE.Scene();scene.add(room.root);room.dispose();assert.equal(scene.children.length,0)});

test('bounded physical aim, finite front-plate hit and misses never replace a nominal record',()=>{
 const base=step(initial(),'capture'),aimed=step(base,'aim-right');
 assert.equal(aimed.aim,1);assert.equal(aimed.result,null);const hit=step(aimed,'capture');
 near(hit.result.truth,(R-TARGET_R-BOARD_FACE_OFFSET)/Math.cos(AIM_STEP)-.32);
 assert.ok(Math.abs(hit.result.offset)<REFLECTOR_SIZE/2);assert.equal(hit.result.aim,1);
 const miss=step(step(hit,'aim-right'),'capture');assert.equal(miss.result.kind,'aim-miss');assert.strictEqual(miss.records,hit.records);
 assert.equal(move(miss,'aim-right',100).aim,MAX_AIM);assert.equal(move(miss,'aim-left',100).aim,-MAX_AIM);
 assert.deepEqual(step(miss,'reset'),initial());
});
test('analytic finite reflector across every station, mast level, aim and bias',()=>{
 for(let i=0;i<N;i++)for(let level=0;level<=7;level++)for(let aim=-MAX_AIM;aim<=MAX_AIM;aim++)for(const bias of [false,true]){
  const s={...initial(),index:i,level,aim,bias},r=step(s,'capture').result,st=STATIONS.find(x=>x.index===i);
  const expected=!st?'unaligned':Math.abs(pose(s).height-st.height)>1e-9?'height':!st.present?'missing':Math.abs(aim)>1?'aim-miss':'measured';
  assert.equal(r.kind,expected);
  if(expected==='measured'){const d=direction(s),e=emitter(s),f=targetFace(st);near(Math.hypot(d.x,d.z),1);near(r.hit.x,e.x+r.truth*d.x);near(r.hit.z,e.z+r.truth*d.z);near((r.hit.x-f.x)*Math.sin(i*STEP)+(r.hit.z-f.z)*Math.cos(i*STEP),0);near(r.reading-r.truth,bias ? .25 : 0);}
 }
});
test('actual Three gimbal face and beam follow the same off-axis ray',()=>{
 const room=createWorkshop(THREE,solo);
 let s=move(initial(),'cw',6);s=move(s,'raise',6);s=step(step(s,'aim-left'),'capture');room.update(s);
 near(room.aim.rotation.y,-AIM_STEP);const origin=room.aim.localToWorld(new THREE.Vector3(.32,0,0)),e=emitter(s);
 near(origin.x,e.x,1e-6);near(origin.y,e.y,1e-6);near(origin.z,e.z,1e-6);
 const pos=room.beam.geometry.attributes.position;near(pos.getX(1),s.result.hit.x,1e-6);near(pos.getY(1),s.result.hit.y,1e-6);near(pos.getZ(1),s.result.hit.z,1e-6);
 room.update(step(step(s,'aim-left'),'capture'));assert.equal(room.beam.visible,false);room.dispose();
});
