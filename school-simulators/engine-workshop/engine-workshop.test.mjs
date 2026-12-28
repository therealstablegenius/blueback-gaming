import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {initialState,step,setFault,reading,angles,comparison,dialAngles} from './engine-workshop-core.js';
import {engineWorkshopView} from './engine-workshop-model.js';
test('24 fixed indexing steps close each independent shaft',()=>{let s=initialState();for(let i=0;i<24;i++)s=step(s,'fan',1);assert.equal(s.fan,0);assert.equal(s.core,0);assert.equal(s.actions,24);s=step(s,'core',-1);assert.equal(s.core,23);assert.equal(step(s,'core',1).core,0);});
test('reversal, independent state and invalid controls',()=>{const s=initialState(),a=step(s,'fan',1);assert.deepEqual(s,initialState());assert.equal(a.core,0);assert.equal(step(a,'fan',-1).fan,0);assert.throws(()=>step(s,'bad',1));assert.throws(()=>step(s,'fan',2));});
test('synthetic offset wraps without affecting physical shaft state',()=>{const s=step(initialState(),'core',-1),f=setFault(s,true);assert.deepEqual(reading(s),{fanDegree:0,coreDegree:345,coreIndicatorDegree:345});assert.deepEqual(reading(f),{fanDegree:0,coreDegree:345,coreIndicatorDegree:15});assert.deepEqual(angles(f),angles(s));assert.deepEqual(setFault(f,false),s);assert.throws(()=>setFault(s,1));});
for(const low of [false,true])test('real Three geometry: independent rotation, fixed references and disposal '+low,()=>{const m=engineWorkshopView(THREE,{low});const fixed=m.fanZero.getWorldPosition(new THREE.Vector3()),coreFixed=m.coreZero.getWorldPosition(new THREE.Vector3());const blade=m.fan.children.find(o=>o.isInstancedMesh);assert.equal(blade.count,low?12:20);const mark=m.fan.children.at(-1);const before=mark.getWorldPosition(new THREE.Vector3());assert(m.setAngles(Math.PI/2,Math.PI,Math.PI));const after=mark.getWorldPosition(new THREE.Vector3());assert(before.distanceTo(after)>.5);assert.equal(m.fan.rotation.x,Math.PI/2);assert.equal(m.core.rotation.x,Math.PI);assert.equal(m.fanZero.getWorldPosition(new THREE.Vector3()).distanceTo(fixed),0);assert.equal(m.coreZero.getWorldPosition(new THREE.Vector3()).distanceTo(coreFixed),0);assert.equal(m.setAngles(NaN,0,0),false);m.dispose();m.dispose();assert.equal(m.root.children.length,0);assert.equal(m.setAngles(0,0,0),false);});

test('all 1152 paired indexed positions and fault states agree with independent circular reference',()=>{
 for(let fan=0;fan<24;fan++)for(let core=0;core<24;core++)for(const fault of [false,true]){
  const s={fan,core,fault,actions:0},r=comparison(s),a=dialAngles(s),raw=((core+(fault?2:0))%24)*15;
  assert.equal(r.coreDegree,core*15);assert.equal(r.coreIndicatorDegree,raw);
  assert.equal(r.errorDegree,fault?30:0);assert.equal(r.aligned,!fault);
  assert.equal(a.fan,fan*Math.PI/12);assert.equal(a.core,core*Math.PI/12);
  assert(Math.abs(a.indicator-raw*Math.PI/180)<1e-12);
 }
});
test('wrap, reverse, fault clear and reset keep core pose independent',()=>{
 let s=step(initialState(),'core',-1);let f=setFault(s,true);
 assert.equal(comparison(f).errorDegree,30);assert.equal(comparison(f).coreIndicatorDegree,15);
 assert.equal(dialAngles(f).core,dialAngles(s).core);
 f=step(f,'core',1);assert.equal(comparison(f).coreIndicatorDegree,30);
 assert.equal(comparison(setFault(f,false)).errorDegree,0);
 assert.deepEqual(comparison(initialState()),{fanDegree:0,coreDegree:0,coreIndicatorDegree:0,errorDegree:0,aligned:true});
});
for(const low of [false,true])test('actual Three dial: separate concentric needles, fixed housing, 24 marks and atomic pose '+low,()=>{
 const m=engineWorkshopView(THREE,{low}),v=()=>new THREE.Vector3();
 const fixed=m.gauge.getWorldPosition(v());assert.equal(m.ticks.count,24);
 assert.equal(m.coreDial.parent,m.gauge);assert.equal(m.indicatorDial.parent,m.gauge);
 const local=(needle)=>m.gauge.worldToLocal(needle.getWorldPosition(v()));
 for(let k=0;k<24;k++){
  const state={fan:7,core:k,fault:false,actions:0};
  const a=dialAngles(state);assert(m.setAngles(a.fan,a.core,a.indicator));
  const o=local(m.outer),i=local(m.inner);
  assert(Math.abs(Math.hypot(o.x,o.y)-.201)<1e-9);assert(Math.abs(Math.hypot(i.x,i.y)-.105)<1e-9);
  assert(Math.abs(o.x/.201-i.x/.105)<1e-9);assert(Math.abs(o.y/.201-i.y/.105)<1e-9);
  const b=dialAngles(setFault(state,true));assert(m.setAngles(b.fan,b.core,b.indicator));
  const j=local(m.inner),p=local(m.outer);assert(p.distanceTo(o)<1e-9);
  assert(Math.abs((p.x*j.x+p.y*j.y)/(.201*.105)-Math.cos(Math.PI/6))<1e-9);
  assert(Math.abs((p.y*j.x-p.x*j.y)/(.201*.105)-.5)<1e-9);
  assert.equal(m.core.rotation.x,a.core);assert.equal(m.fan.rotation.x,a.fan);
 }
 const before=[m.fan.rotation.x,m.core.rotation.x,m.coreDial.rotation.z,m.indicatorDial.rotation.z];
 assert.equal(m.setAngles(0,0,NaN),false);assert.deepEqual([m.fan.rotation.x,m.core.rotation.x,m.coreDial.rotation.z,m.indicatorDial.rotation.z],before);
 assert.equal(m.gauge.getWorldPosition(v()).distanceTo(fixed),0);
 m.dispose();assert.equal(m.setAngles(0,0,0),false);
});
