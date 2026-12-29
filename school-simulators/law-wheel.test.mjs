import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {M,createRun,dock,take,drive,pause,step,review,storePacket,record,report} from './law/law-core.js';
import {WHEEL,wheelRollAngle,makeCartWheel,rollCartWheels,makeDockMarker} from './law/law-cart-view.js';
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const material=new THREE.MeshStandardMaterial();
const wheel=(x=.39,z=.38)=>makeCartWheel(THREE,material,material,x,z);
test('signed positive-X rotation follows signed Z and exact endpoint',()=>{
 close(wheelRollAngle(M.archiveZ),0);
 close(wheelRollAngle(M.reviewZ),-5/.13);
 for(const z of [2,1.9999999,0,-2.99,-3])close(WHEEL.radius*wheelRollAngle(z),z-2);
});
test('full two-packet replay in both orders: unchanged report, zero signed slip, pause and final clamp',()=>{
 for(const order of [['A','B'],['B','A']]){
 const s=createRun(),ws=[wheel(-.39,-.38),wheel(.39,.38)];let previous=wheelRollAngle(s.z),slip=0,oldSlip=0;
 for(const id of order){assert.ok(take(s,id));for(const target of ['review','archive']){
  assert.ok(drive(s,target));let n=0;while(s.direction){const z=s.z,d=s.distance;assert.ok(step(s));rollCartWheels(ws,s.z);const angle=ws[0].rotation.x;close(ws[1].rotation.x,angle);
  const dz=s.z-z;assert.equal(Math.sign(angle-previous),Math.sign(dz));
  slip+=Math.abs(dz-WHEEL.radius*(angle-previous));oldSlip+=Math.abs(dz-(s.distance-d));previous=angle;
  if(++n===40){assert.ok(pause(s));const snap=ws.map(w=>w.rotation.x);assert.equal(step(s),false);rollCartWheels(ws,s.z);assert.deepEqual(ws.map(w=>w.rotation.x),snap);assert.ok(drive(s,target));}}
  assert.equal(dock(s),target);assert.ok(target==='review'?review(s):storePacket(s));
  if(target==='archive')close(previous,0);
 }}assert.ok(record(s));close(s.distance,20);assert.equal(s.ticks,668);close(report(s).modelSeconds,668/60);assert.deepEqual(report(s).packets,{A:'returned',B:'returned'});close(previous,0);assert.ok(slip<1e-11);close(oldSlip,20);
 console.log('signed rolling residual (model m)',slip,'parent',oldSlip);
 }
});
test('reset snaps to neutral and wheel view does not mutate model',()=>{
 const s=createRun();take(s,'A');drive(s,'review');step(s);const snap=JSON.stringify(s),w=wheel();rollCartWheels([w],s.z);assert.equal(JSON.stringify(s),snap);assert.notEqual(w.rotation.x,0);rollCartWheels([w],createRun().z);close(w.rotation.x,0);
});
test('actual Three axle lies on X at every sampled pose; both witnesses outboard',()=>{
 for(const side of [-1,1]){const w=wheel(side*.39,0),[tire,stripe]=w.children;assert.equal(tire.geometry.type,'CylinderGeometry');
 assert.equal(tire.geometry.parameters.radialSegments,32);close(tire.geometry.parameters.radiusTop,.13);close(tire.geometry.parameters.height,.09);
 for(const z of [2,1.7,.13,-1,-3]){
 rollCartWheels([w],z);w.updateMatrixWorld(true);const axis=new THREE.Vector3(0,1,0).transformDirection(tire.matrixWorld);
 close(axis.x,-1);close(axis.y,0);close(axis.z,0);
 const local=new THREE.Vector3().setFromMatrixPosition(stripe.matrixWorld).sub(w.position);
 close(local.x,side*.0475);close(local.y,.075*Math.cos(w.rotation.x));close(local.z,.075*Math.sin(w.rotation.x));
 assert.ok(side*local.x>WHEEL.width/2);
 }}
});
test('actual tessellated tire supports on floor with bounded facet clearance, not floating or penetrating',()=>{
 const w=wheel(),tire=w.children[0];let min=Infinity,max=-Infinity;
 for(let i=0;i<512;i++){w.rotation.x=i*2*Math.PI/512;w.updateMatrixWorld(true);
 const y=new THREE.Box3().setFromObject(tire,true).min.y;min=Math.min(min,y);max=Math.max(max,y);
 assert.ok(y>=-1e-8);assert.ok(y<=.13*(1-Math.cos(Math.PI/32))+1e-8);}
 close(min,0,1e-8);assert.ok(max>.0006&&max<.000627);console.log('actual geometry gap sample min/max model m',min,max);
});
test('dock is horizontal planar visual marker, preserves visual dimensions and no raised support',()=>{
 for(const z of [M.archiveZ,M.reviewZ]){const m=makeDockMarker(THREE,material,z);m.updateMatrixWorld(true);
 assert.equal(m.geometry.type,'PlaneGeometry');const box=new THREE.Box3().setFromObject(m,true);close(box.min.y,.001,1e-8);close(box.max.y,.001,1e-8);close(box.max.x-box.min.x,1.45,1e-6);close(box.max.z-box.min.z,1.35,1e-6);
 const n=new THREE.Vector3(0,0,1).transformDirection(m.matrixWorld);close(n.y,1);close(m.position.z,z);
 }
});
test('original floor remains support and actual room/build call exact tested helpers',()=>{
 const source=readFileSync(new URL('./law/law-room.js',import.meta.url),'utf8');
 const builder=readFileSync(new URL('./build.mjs',import.meta.url),'utf8');
 const court=readFileSync(new URL('../axiom0-casino/floor/simkit-court-view.js',import.meta.url),'utf8');
 assert.match(court,/B\(26,\.12,32,'carpet',0,-\.06,0\)/);
 assert.match(source,/rollCartWheels\(wheels,s\.z\)/);
 assert.match(source,/makeCartWheel\(THREE,rubber,gold,x,z\)/);
 assert.match(source,/makeDockMarker\(THREE,m,z\)/);
 assert.doesNotMatch(source,/rotation\.x=s\.distance/);assert.match(builder,/'law-cart-view\.js'/);
});
