// Exact-parent geometry comparison, only local checked-out repository bytes.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as THREE from '../../public/no-one-can-hear-you-scream/vendor/three.module.js';
import * as candidate from '../../public/no-one-can-hear-you-scream/src/world.js';
const BASE='a5f7d533f463c7d5369b0a731778f9340c81fb5c', PATH='public/no-one-can-hear-you-scream/src/world.js', BLOB='5a252d1835245de1e043e5eaee934cf7782cbdf8';
const old=execFileSync('git',['show',BASE+':'+PATH],{encoding:'utf8'});
const current=readFileSync(PATH,'utf8');
assert.equal(execFileSync('git',['hash-object','--stdin'],{input:old,encoding:'utf8'}).trim(),BLOB);
const threeURL=pathToFileURL(resolve('public/no-one-can-hear-you-scream/vendor/three.module.js')).href;
const fromBytes=async text=>import('data:text/javascript;base64,'+Buffer.from(text.replace('../vendor/three.module.js',threeURL)).toString('base64'));
assert.equal(old.slice(old.indexOf('export function makeWorld')),current.slice(current.indexOf('export function makeWorld')),'world construction/disposal must stay byte-identical');
const baseline=await fromBytes(old);
const compare=function strideComparison(THREE,before,after) {
 let checks=0;const assert=(condition,msg)=>{checks++;if(!condition)throw Error(msg);};
 const near=(a,b,t=1e-6)=>Math.abs(a-b)<=t;
 const vector=new THREE.Vector3();
 const sole=(o,rootY)=>{
   const attr=o.geometry.getAttribute("position");let low=Infinity,high=-Infinity;
   o.geometry.computeBoundingBox();
   const ymin=o.geometry.boundingBox.min.y;let soleTop=-Infinity;
   for(let i=0;i<attr.count;i++){
     vector.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
     low=Math.min(low,vector.y-rootY);high=Math.max(high,vector.y-rootY);
     if(near(attr.getY(i),ymin))soleTop=Math.max(soleTop,vector.y-rootY);
   }
   return {low,high,tilt:soleTop-low};
 };
 const describe=actor=>{
   const arr=[];actor.group.traverse(o=>{if(o.isMesh)arr.push({type:o.geometry.type,vertices:o.geometry.getAttribute("position").count,tri:o.geometry.index?o.geometry.index.count/3:o.geometry.getAttribute("position").count/3,scale:o.scale.toArray(),material:o.material.type,color:o.material.color.getHex(),roughness:o.material.roughness??null,metalness:o.material.metalness??null});});
   return arr;
 };
 const report={pairs:0,checks:0,variantMetrics:[],baseline:{contact:0,penetration:0,airGap:0,maxPenetration:0,maxGap:0,maxSoleTilt:0},candidate:{contact:0,penetration:0,airGap:0,maxPenetration:0,maxGap:0,maxSoleTilt:0,maxLift:0,maxKneeBend:0,maxPelvisDrop:0,maxError:0,zeroLiftMoving:0}};
 const metric=(r,min,tilt)=>{if(min < -1e-6){r.penetration++;r.maxPenetration=Math.max(r.maxPenetration,-min);}else if(min>1e-6){r.airGap++;r.maxGap=Math.max(r.maxGap,min);}else r.contact++;r.maxSoleTilt=Math.max(r.maxSoleTilt,tilt);};
 for(const [label,options] of [["player",{}],["shadow",{enemy:true}],["rescue",{rescue:true}]]){
   const a=before.makeActor(options),b=after.makeActor(options);
   const oldSignature=describe(a),newSignature=describe(b);
   assert(JSON.stringify(oldSignature)===JSON.stringify(newSignature),label+" altered render mesh/material");
   report.variantMetrics.push({label,meshes:oldSignature.length,triangles:oldSignature.reduce((sum,o)=>sum+o.tri,0)});
   const bootsBefore=a.legs.map(x=>x.children[2]),bootsAfter=b.ankles.map(x=>x.children[0]);
   assert(bootsBefore.every(x=>x.geometry.type==="BoxGeometry")&&bootsAfter.every(x=>x.geometry.type==="BoxGeometry"),"wrong boot");
   b.group.updateMatrixWorld(true);
   assert(bootsAfter.every(o=>near(sole(o,0).low,0)),"initial unanimated spawn not grounded");
   for(const p of ["stand","crouch","strike"])for(const speed of [0,.5,1.3,2.1,3.3,4.8,8])for(const yaw of [0,.63,1.8,Math.PI])for(let n=0;n<48;n++){
     const time=n/48*2*Math.PI/9,rootY=(n%3===0?1.17:0),x=10.1,z=-9.2;
     for(const [rig,mod] of [[a,before],[b,after]]){rig.group.position.set(x,rootY,z);rig.group.rotation.y=yaw;mod.animateActor(rig,time,speed,p);rig.group.updateMatrixWorld(true);}
     const pre=bootsBefore.map(o=>sole(o,rootY)),post=bootsAfter.map(o=>sole(o,rootY));
     const oldMin=Math.min(...pre.map(o=>o.low)),newMin=Math.min(...post.map(o=>o.low)),maxTilt=Math.max(...post.map(o=>o.tilt));
     metric(report.baseline,oldMin,Math.max(...pre.map(o=>o.tilt)));metric(report.candidate,newMin,maxTilt);report.pairs++;
     assert(near(newMin,0)&&near(maxTilt,0),"candidate sole contact/tilt");
     assert(b.group.position.x===x&&b.group.position.y===rootY&&b.group.position.z===z&&near(b.group.rotation.y,yaw),"root ownership changed");
     assert(near(a.group.scale.y,b.group.scale.y)&&near(a.torso.rotation.y,b.torso.rotation.y)&&a.arms.every((arm,i)=>near(arm.rotation.x,b.arms[i].rotation.x)),"pose/arm behavior changed");
     assert(b.knees.every((k,i)=>near(k.position.length(),.38)&&near(b.ankles[i].position.length(),.37)&&k.rotation.x>=-1e-8&&k.rotation.x<=Math.PI),"invalid limb length or bend");
     const amount=Math.min(1,speed/3),expected=.14*amount*Math.cos(time*9)**2*b.group.scale.y;
     const max=Math.max(...post.map(o=>o.low));
     assert(near(max,expected),"swing arc not realized");
     for(let i=0;i<2;i++){
       const center=new THREE.Vector3().setFromMatrixPosition(bootsAfter[i].matrixWorld);
       b.group.worldToLocal(center);
       const sign=i===0?1:-1,forward=-sign*.32*amount*Math.sin(time*9);
       assert(near(center.x,i===0?-.13:.13)&&near(center.z,forward+.05),"sagittal target or width changed");
     }
     const targetSign=Math.cos(time*9)<0?0:1; // swing index for the authored half-cycle
     if(expected>1e-6)assert(near(post[targetSign].low,expected)&&near(post[1-targetSign].low,0),"wrong swing leg");
     const e=Math.max(Math.abs(newMin),maxTilt,Math.abs(max-expected));
     report.candidate.maxError=Math.max(report.candidate.maxError,e);
     report.candidate.maxLift=Math.max(report.candidate.maxLift,max);
     report.candidate.maxKneeBend=Math.max(report.candidate.maxKneeBend,...b.knees.map(k=>k.rotation.x));
     report.candidate.maxPelvisDrop=Math.max(report.candidate.maxPelvisDrop,-b.rig.position.y);
     if(speed>0&&max<1e-6)report.candidate.zeroLiftMoving++;
   }
 }
 report.checks=checks;return report;
};
const mutants=[
  [
    "no-pelvis-offset",
    "actor.rig.position.y=down+sole-.83;",
    "actor.rig.position.y=0;"
  ],
  [
    "no-swing-lift",
    "depth=down-.14*amount*swing*swing",
    "depth=down"
  ],
  [
    "no-knee-bend",
    "actor.knees[i].rotation.x=bend;",
    "actor.knees[i].rotation.x=0;"
  ],
  [
    "no-ankle-counter-pitch",
    "actor.ankles[i].rotation.x=-hip-bend;",
    "actor.ankles[i].rotation.x=0;"
  ],
  [
    "wrong-stride-sign",
    "forward=-sign*stride",
    "forward=sign*stride"
  ]
];
test('all three original actor meshes, nominal contact, knee/ankle targets, root and poses',()=>{
 const report=compare(THREE,baseline,candidate);
 assert.equal(report.pairs,12096);
 assert.equal(report.candidate.contact,report.pairs);
 assert.equal(report.baseline.contact,0);
 console.log(JSON.stringify(report));
});
test('five independent negative controls reject geometry/phase regressions',async()=>{
 for(const [label,a,b] of mutants){
   assert.ok(current.includes(a),label);
   const mutant=await fromBytes(current.replace(a,b));
   assert.throws(()=>compare(THREE,baseline,mutant),undefined,label);
 }
});
