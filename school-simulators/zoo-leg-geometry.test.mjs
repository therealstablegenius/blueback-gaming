import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {LEG,legPose,trajectory,M} from './zoo/zoo-core.js';
const room=readFileSync(new URL('./zoo/zoo-room.js',import.meta.url),'utf8');
// Evaluate exact shipped primitive/cylinder and orientation functions using
// actual pinned Three 0.170.0, not a stub or separate reimplementation.
const extract=(prefix)=>room.split('\n').find(s=>s.startsWith(prefix));
const {cylinder,connect}=new Function('THREE',extract('function cylinder')+'\n'+extract('const up=')+'\n'+extract('function connect')+'\nreturn {cylinder,connect};')(THREE);
test('actual Three cylinder endpoints match visual joints without scale mutations',()=>{
 assert(room.includes('cylinder(animal,.115,LEG.upper,legMat),lower=cylinder(animal,.087,LEG.lower,legMat)'));
 assert(room.includes('legPose(s.travel/animal.scale.x,l.i,'));
 const root=new THREE.Group();root.scale.setScalar(.55);const mat=new THREE.MeshStandardMaterial();
 const upper=cylinder(root,.115,LEG.upper,mat),lower=cylinder(root,.087,LEG.lower,mat);
 for(const profile of ['left','right','rest'])for(let j=0;j<=720;j++){
  const t=j/120,r=trajectory(profile,t);
  root.position.set(r.x,M.groundY,M.animalZ);root.rotation.y=profile==='left'?Math.PI/2:profile==='right'?-Math.PI/2:0;
  for(let i=0;i<4;i++){
   const p=legPose(r.travel/.55,i,r.velocity),x=i<2?-.45:.45,z=i%2===0?-.65:.68;
   const hip=new THREE.Vector3(x,LEG.hipY,z),knee=new THREE.Vector3(x,p.kneeY,z+p.kneeZ),foot=new THREE.Vector3(x,p.footY,z+p.footZ);
   connect(upper,hip,knee);connect(lower,knee,foot);root.updateMatrixWorld(true);
   for(const [m,a,b,len] of [[upper,hip,knee,LEG.upper],[lower,knee,foot,LEG.lower]]){
    assert.equal(m.scale.y,1);assert.equal(m.geometry.parameters.height,len);
    const aActual=m.localToWorld(new THREE.Vector3(0,-len/2,0)),bActual=m.localToWorld(new THREE.Vector3(0,len/2,0));
    assert(aActual.distanceTo(root.localToWorld(a.clone()))<1e-12);
    assert(bActual.distanceTo(root.localToWorld(b.clone()))<1e-12);
   }
  }
 }
 upper.geometry.dispose();lower.geometry.dispose();mat.dispose();
});
