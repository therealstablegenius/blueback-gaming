import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../axiom0-casino/floor/three.module.js';
import {buildInspectionRig,articulateInspectionRig,disposeInspectionRig} from '../axiom0-casino/floor/cdl-rig-view.js';
import {createYard,footprint,stepYard,GATE_Z,GATE_HALF_OPENING,clearanceToCircle} from '../axiom0-casino/floor/yard-clearance-core.js';
import {sweepGateFootprint} from '../axiom0-casino/floor/yard-sweep-core.js';
const EPS=1e-7;
function withRig(fn){
 const rig=buildInspectionRig('triples','blue'),parts=articulateInspectionRig(rig);
 try{return fn(rig,parts);}finally{disposeInspectionRig(rig);}
}
function localVertices(rig,parts){
 rig.updateMatrixWorld(true);
 return parts.map(part=>{
  const inverse=part.matrixWorld.clone().invert(),v=new THREE.Vector3(),vertices=[];
  part.traverseVisible(mesh=>{
   if(!mesh.isMesh)return;
   const a=mesh.geometry.attributes.position;
   const m=inverse.clone().multiply(mesh.matrixWorld);
   for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);vertices.push(v.clone());}
  });
  return vertices;
 });
}
test('all visible source-mesh vertices fit their own six-part closed-model footprint in two poses',()=>withRig((rig,parts)=>{
 const state=createYard();
 assert.equal(parts.length,6);
 for(const rotate of [false,true]){
  if(rotate)parts.forEach((p,i)=>{p.position.set(3-i*.8,0,6-i*2);p.rotation.y=(i-2.5)*.36;});
  const vertices=localVertices(rig,parts);
  assert.deepEqual(vertices.map(v=>v.length),[14628,7115,1771,7115,1771,6864]);
  let outside=0,maxGap=0;
  vertices.forEach((vs,i)=>{
   const f=footprint(state.rig.parts[i]);
   for(const v of vs){
    const d=Math.max(Math.abs(v.x)-f.halfWidth,-v.z-f.back,v.z-f.front);
    if(d>EPS){outside++;maxGap=Math.max(maxGap,d);}
   }
  });
  assert.equal(outside,0,'visible vertices outside teaching envelope; max gap '+maxGap);
 }
}));
test('actual outer tractor lug cannot be credited through gate edge or a local circle witness',()=>withRig((rig,parts)=>{
 const [vertices]=localVertices(rig,parts),v=vertices.reduce((a,b)=>b.x>a.x?b:a);
 const tractor=createYard().rig.parts[0];
 // The source lug vertex is outside the nominal gate while the old 1.30 m footprint fits.
 const f=footprint({...tractor,x:4.5,z:GATE_Z-v.z,yaw:0});
 assert(f.x+v.x>GATE_HALF_OPENING);
 const h=sweepGateFootprint(f,f,GATE_Z,GATE_HALF_OPENING);
 assert.equal(h.state,'GATE_MISS');
 assert(clearanceToCircle(f,{x:f.x+v.x,z:GATE_Z,r:.01}).contact);
}));
test('straight action cannot complete with the actual last trailer behind the gate',()=>withRig((rig,parts)=>{
 const tail=localVertices(rig,parts).at(-1);
 const rear=Math.min(...tail.map(v=>v.z));
 const r=createYard();r.status='RUNNING';
 while(r.ticks<880&&r.status==='RUNNING')stepYard(r,{throttle:1});
 assert.equal(r.ticks,880);assert(r.rig.parts.at(-1).z+rear<GATE_Z);
 assert.equal(r.status,'RUNNING','old nominal envelope awarded premature CLEAR');
 while(r.status==='RUNNING'&&r.ticks<1000)stepYard(r,{throttle:1});
 assert.equal(r.status,'CLEAR');assert.equal(r.ticks,884);
 assert(r.rig.parts.at(-1).z+rear>GATE_Z);
}));
