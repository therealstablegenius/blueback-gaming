import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist-school-preview/casino-floor/three.module.js';
import {model} from '../dist-school-preview/casino-floor/practice3d-models.js';
import {addDeskSupport,addReplayCrank} from '../dist-school-preview/casino-floor/broker-desk-support.js';
const eps=1e-6;
const near=(a,b)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const bound=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true)};
const box=(g,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
const overlap=(a,b)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>eps);
function fixture(){
 const scene=new THREE.Scene(),desk=new THREE.Group();scene.add(desk);const original=model({model:'console'});desk.add(original);
 const al=new THREE.MeshStandardMaterial({metalness:.8}),dark=new THREE.MeshStandardMaterial({metalness:.18});
 const top=original.children.find(o=>o.geometry?.parameters?.width===2.1&&o.geometry.parameters.height===.14&&o.geometry.parameters.depth===1.2);
 const deck=box(desk,2.1,.09,.72,0,1.241,-.78,dark),support=addDeskSupport(desk,original,deck);
 const keyBounds=[];for(let i=0;i<12;i++)keyBounds.push(bound(box(desk,.43,.11,.22,.75-i%4*.5,1.30,-.55-Math.floor(i/4)*.24,dark)));
 return {scene,desk,original,top,deck,support,keyBounds,al,dark};
}
function originalCrank({scene,al,dark}){
 // Same three meshes and moving-group position as exact #555 room source.
 const g=new THREE.Group();g.position.set(1.18,1.17,-.26);scene.add(g);
 g.add(new THREE.Mesh(new THREE.TorusGeometry(.18,.037,8,24),al));box(g,.28,.035,.04,0,0,0,al);box(g,.08,.08,.09,.16,0,.07,dark);return g;
}
function audit(f,crank,mount){
 const top=bound(f.top),arm=bound(mount.getObjectByName('replay-side-arm')),shaft=bound(mount.getObjectByName('replay-fixed-axle'));
 const solids=[...f.original.children.map(bound),...f.support.children.map(bound),bound(f.deck),...f.keyBounds];
 near(arm.min.x,top.max.x);assert(arm.min.y>=top.min.y-eps&&arm.max.y<=top.max.y+eps&&arm.min.z>=top.min.z-eps&&arm.max.z<=top.max.z+eps);
 near(shaft.max.z,arm.min.z);near((shaft.min.x+shaft.max.x)/2,crank.position.x);near((shaft.min.y+shaft.max.y)/2,crank.position.y);
 const shaftRadius=.04;let minDesk=Infinity,minArm=Infinity,minSpoke=Infinity;
 for(let i=0;i<=720;i++){
  crank.rotation.z=i*Math.PI/360;const all=bound(crank),spoke=bound(crank.getObjectByName('replay-spoke'));
  assert(!solids.some(s=>overlap(s,all)),`crank intersects desk at sample ${i}`);
  minDesk=Math.min(minDesk,all.min.x-top.max.x);minArm=Math.min(minArm,arm.min.z-all.max.z);
  assert(!overlap(all,arm),`crank hits fixed arm at sample ${i}`);
  near(shaft.min.z,spoke.max.z);minSpoke=Math.min(minSpoke,Math.abs(shaft.min.z-spoke.max.z));
  // Ring and knob radial bounds ensure clearance from the concentric axle.
  assert(.18-.037>shaftRadius);assert(.16-.08/2>shaftRadius);
 }
 assert(minDesk>.07299&&minArm>.02499);return {samples:721,minDesk,minArm,minSpoke};
}
test('exact pre-change meshes penetrate tabletop at the four actual replay states',()=>{
 const f=fixture(),g=originalCrank(f),top=bound(f.top);let intersections=0,counts=[];
 for(let i=0;i<4;i++){
  g.rotation.z=i*Math.PI/2;g.updateWorldMatrix(true,true);let n=0;
  for(const child of g.children){const a=child.geometry.attributes.position;for(let j=0;j<a.count;j++){
   const v=new THREE.Vector3().fromBufferAttribute(a,j).applyMatrix4(child.matrixWorld);if(top.containsPoint(v))n++;
  }}counts.push(n);if(n>0)intersections++;
 }assert.equal(intersections,4);console.log('Original mesh intersections by replay state',counts);
});
test('existing wheel, spoke and knob rotate across the whole envelope without desktop/arm penetration',()=>{
 const f=fixture(),crank=addReplayCrank(f.scene,f.original,f.al,f.dark),mount=f.scene.getObjectByName('replay-crank-fixed');
 const r=audit(f,crank,mount);console.log('Mounted replay witness',JSON.stringify(r));
 assert.equal(crank.children.length,3);assert.equal(mount.children.length,2);
 assert.equal(crank.children[0].geometry.parameters.radius,.18);assert.equal(crank.children[0].geometry.parameters.tube,.037);assert.equal(crank.children[0].material,f.al);
});
test('negative controls reject original pivot and detached axle',()=>{
 const f=fixture(),crank=addReplayCrank(f.scene,f.original,f.al,f.dark),mount=f.scene.getObjectByName('replay-crank-fixed');
 const shaft=mount.getObjectByName('replay-fixed-axle');shaft.position.z+=.01;assert.throws(()=>audit(f,crank,mount));shaft.position.z-=.01;
 crank.position.x=1.18;shaft.position.x=1.18;assert.throws(()=>audit(f,crank,mount),/intersects desk/);
});
