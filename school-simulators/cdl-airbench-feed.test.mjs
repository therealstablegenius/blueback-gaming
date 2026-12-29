import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-school-preview/casino-floor/three.module.js';
import {ACTUATOR, FEED, feedGeometry, feedPath, feedWitness, initial, advance} from './cdl-airbench/cdl-airbench-model.js';
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const baselinePath=x=>[[x-.63,1.93,-.75],[x-.63,2.23,-.75],[x-1.12,2.15,-.4],[x-1.12,1.15,.2],[x-.8,1.15,.53]];
function construct(x,old=false){
 const group=new THREE.Group();group.position.set(x,1.22,.68);
 const housing=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,ACTUATOR.housingLength,32));
 housing.position.x=ACTUATOR.housingCenter;housing.rotation.z=Math.PI/2;group.add(housing);
 const f=feedGeometry(THREE,x);
 const geometry=old?new THREE.TubeGeometry(new THREE.CatmullRomCurve3(baselinePath(x).map(p=>new THREE.Vector3(...p))),48,.044,10,false):f.hose;
 const hose=new THREE.Mesh(geometry),collar=new THREE.Mesh(f.collar);
 collar.position.set(...f.collarPosition);collar.rotation.z=Math.PI/2;
 return {housing,hose,collar};
}
function gap(hose,housing){
 const pos=hose.geometry.attributes.position,v=new THREE.Vector3();
 let min=Infinity;
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i);hose.localToWorld(v);housing.worldToLocal(v);
  const dy=Math.max(0,Math.abs(v.y)-housing.geometry.parameters.height/2);
  const dr=Math.max(0,Math.hypot(v.x,v.z)-housing.geometry.parameters.radiusTop);
  min=Math.min(min,Math.hypot(dy,dr));
 }
 return min;
}
test('exact previous tube path is separated from both original housings',()=>{
 for(const x of [-1.85,1.85]){
  const {hose,collar,housing}=construct(x,true);
  const w=feedWitness(THREE,hose,collar,housing);assert.equal(w.vertices,539);assert.equal(w.hoseInHousing,0);assert.equal(w.terminalInHousing,0);
  near(gap(hose,housing),.04342767);
 }
});
test('actual new terminal rings seated in the original housings in both circuits',()=>{
 for(const x of [-1.85,1.85]){
  const {hose,collar,housing}=construct(x),w=feedWitness(THREE,hose,collar,housing);
  assert.equal(w.vertices,539);assert.equal(w.terminalVertices,11);assert.equal(w.terminalInHousing,11);
  assert(w.hoseInHousing>=11&&w.hoseInCollar>0&&w.collarInHousing>0,JSON.stringify(w));near(gap(hose,housing),0);
  console.log('actual CPU vertex witness',x,JSON.stringify(w));
 }
});
test('entire fitting end cross section stays inside housing face radial envelope',()=>{
 const a=ACTUATOR;near(FEED.collarX+FEED.collarLength/2-(a.housingCenter-a.housingLength/2),.020);
 assert(Math.hypot(FEED.collarY-FEED.housingY,FEED.collarZ-FEED.housingZ)+FEED.collarRadius<.29);
 for(const x of [-1.85,1.85]){
  const {hose,collar,housing}=construct(x);const p=collar.geometry.attributes.position,v=new THREE.Vector3();let exposed=0,seated=0;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);collar.localToWorld(v);housing.worldToLocal(v);if(Math.abs(v.y)<=a.housingLength/2+1e-7&&Math.hypot(v.x,v.z)<.29)seated++;else exposed++}
  assert(seated>0&&exposed>0);assert(feedWitness(THREE,hose,collar,housing).hoseInCollar>0);
 }
});
test('hose start and first four original waypoints remain byte-equivalent',()=>{
 for(const x of [-1.85,1.85]){
  assert.deepEqual(feedPath(x).slice(0,4),baselinePath(x).slice(0,4));
  const {hose}=construct(x);const pos=hose.geometry.attributes.position;
  for(let i=0;i<11;i++){
   const v=new THREE.Vector3().fromBufferAttribute(pos,i);
   assert(Math.abs(v.y-1.92)<.07);assert(Math.hypot(v.x-(x-.63),v.z+.75)<.09);
  }
 }
});
test('same normalized state/ledger independent of authored assembly creation',()=>{
 const original=initial(),cmd={pedal:.72,supply:true,fault:1},a=advance(original,360,cmd);
 for(let i=0;i<4;i++)construct(i%2?1.85:-1.85);
 assert.deepEqual(advance(original,360,cmd),a);assert.deepEqual(original,initial());
});
test('negative control: detached earlier tube fails actual seating and displaced fitting fails contact',()=>{
 const {hose,collar,housing}=construct(-1.85);
 assert.equal(feedWitness(THREE,construct(-1.85,true).hose,collar,housing).terminalInHousing,0);
 collar.position.z+=1;
 const w=feedWitness(THREE,hose,collar,housing);
 assert.equal(w.hoseInCollar,0);assert.equal(w.collarInHousing,0);
});
