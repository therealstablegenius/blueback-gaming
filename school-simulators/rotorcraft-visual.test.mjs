import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-school-preview/casino-floor/three.module.js';
import {buildRotorcraftVisual,applyRotorcraftVisualPose,lowerSupportM} from '../dist-school-preview/casino-floor/rotorcraft-visual.js';
const state=(patch={})=>({x:0,y:.05,z:0,yaw:0,pitch:.2,roll:.24,phase:0,grounded:false,...patch});
const actual=rig=>new THREE.Box3().setFromObject(rig,true).min.y;
const oldPose=(v,s)=>{v.rig.position.set(s.x,s.y,s.z);v.rig.rotation.set(s.grounded?0:-s.pitch,s.yaw,s.grounded?0:-s.roll,'YXZ');v.rotors[0].rotation.y=s.phase;v.rotors[1].rotation.x=s.phase*3;};
test('actual original rig reproduces shallow-altitude intersection; candidate keeps altitude and clears nominal plane',()=>{
 const v=buildRotorcraftVisual(),s=state(),before=JSON.stringify(s);
 oldPose(v,s);assert(actual(v.rig)<-.4);
 const f=applyRotorcraftVisualPose(v,s);assert(actual(v.rig)>=-1e-8);assert(f.fraction>0&&f.fraction<1);
 assert.equal(v.rig.position.y,s.y);assert.equal(JSON.stringify(s),before);
});
test('all geometry retained: original group, two independent pivot objects, support finite and bounded',()=>{
 const v=buildRotorcraftVisual();let meshes=0;v.rig.traverse(m=>{if(m.isMesh)meshes++});
 assert.equal(meshes,20);assert.equal(v.rotors.length,2);assert.equal(v.support.length/3,136);
 assert(v.support.every(Number.isFinite));
});
test('ground attitude remains flat and state/phase not mutated',()=>{
 const v=buildRotorcraftVisual(),s=state({grounded:true,y:0,phase:1.3,yaw:1});
 const f=applyRotorcraftVisualPose(v,s);assert.equal(f.fraction,0);assert(actual(v.rig)>=-1e-8);
 assert.equal(v.rig.rotation.y,1);assert.equal(v.rotors[0].rotation.y,1.3);
 assert.equal(v.rotors[1].rotation.x,1.3*3);assert.equal(s.pitch,.2);
});
test('full attitude kept above clearance region; reduced-motion freezes only visual phase',()=>{
 const v=buildRotorcraftVisual(),s=state({y:4,phase:1.4,yaw:2.1});
 const f=applyRotorcraftVisualPose(v,s,true);assert.equal(f.fraction,1);
 assert.equal(v.rig.rotation.x,-s.pitch);assert.equal(v.rig.rotation.z,-s.roll);
 assert.equal(v.rotors[0].rotation.y,0);assert.equal(v.rotors[1].rotation.x,0);assert.equal(s.phase,1.4);
});
test('bounded pose sweep independently checks transformed actual mesh vertices and support',()=>{
 const v=buildRotorcraftVisual();let cases=0,oldMin=Infinity,newMin=Infinity,oldHits=0,newHits=0;
 for(const y of [0,.01,.05,.15,.35,.7,1.5])for(const pitch of [-.2,-.1,0,.1,.2])for(const roll of [-.24,-.12,0,.12,.24])for(const yaw of [0,.7,2.5])for(const phase of [0,1.1,2.4]){
   const s=state({y,pitch,roll,yaw,phase});
   oldPose(v,s);let a=actual(v.rig);oldMin=Math.min(oldMin,a);if(a<-1e-8)oldHits++;
   const fitted=applyRotorcraftVisualPose(v,s);let b=actual(v.rig);newMin=Math.min(newMin,b);if(b<-1e-8)newHits++;
   assert(b+1e-7>=fitted.clearanceM,'conservative envelope exceeds true clearance');
   assert.equal(v.rig.position.y,y);assert(fitted.fraction>=0&&fitted.fraction<=1);cases++;
 }
 console.log(JSON.stringify({cases,oldHits,newHits,oldMin,newMin}));assert.equal(cases,1575);assert(oldHits>0);assert.equal(newHits,0);
});
test('local height formula agrees with Three transform for each sample at arbitrary yaw',()=>{
 const v=buildRotorcraftVisual(),pitch=.123,roll=-.17;
 let e=new THREE.Euler(-pitch,2.41,-roll,'YXZ'),min=Infinity;
 for(let i=0;i<v.support.length;i+=3){const p=new THREE.Vector3(...v.support.subarray(i,i+3)).applyEuler(e);min=Math.min(min,p.y);}
 assert(Math.abs(min-lowerSupportM(v.support,pitch,roll))<1e-12);
});
test('fit factor rises through representative shallow takeoff envelope, no pose offset',()=>{
 const v=buildRotorcraftVisual();let last=-1;
 for(let i=0;i<=100;i++){
  const s=state({y:i/100});const f=applyRotorcraftVisualPose(v,s);
  assert(f.fraction>=last);assert.equal(s.y,v.rig.position.y);last=f.fraction;
 }
 assert.equal(last,1);
});
