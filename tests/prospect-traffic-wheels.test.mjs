import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const BASE=resolve(process.env.PROSPECT_BASELINE||'baseline/axiom0-casino/floor');
const NEXT=resolve(process.env.PROSPECT_CANDIDATE||'candidate/axiom0-casino/floor');
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)));
const before=await load(BASE,'prospect-outside.js');
const after=await load(NEXT,'prospect-outside.js');
const THREE=await load(NEXT,'three.module.js');
let reduced=false;
globalThis.matchMedia=()=>({get matches(){return reduced;}});
const context=new Proxy({}, {get:(_t,p)=>p==='measureText'?()=>({width:0}):()=>{}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
const radius=.38,tau=2*Math.PI;
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const cars=o=>o.scene.children.filter(g=>g.isGroup&&[27.6,34.4].includes(g.position.z));
const wheels=g=>g.children.filter(m=>m.isMesh&&m.position.y===radius);
const snap=o=>cars(o).map(g=>({x:g.position.x,z:g.position.z,yaw:g.rotation.y,wheels:wheels(g).map(w=>w.position.toArray())}));
const distAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function pair(){reduced=false;return [before.buildOutside(),after.buildOutside()];}
test('40 wheels, all metric wheel centres and traffic paths remain unchanged',()=>{
 const [b,a]=pair();assert.equal(cars(b).length,10);assert.deepEqual(snap(a),snap(b));
 for(let i=0;i<1000;i++){b.update(.05);a.update(.05);assert.deepEqual(snap(a),snap(b));}
 const bw=cars(b).flatMap(wheels),aw=cars(a).flatMap(wheels);
 assert.equal(bw.length,40);assert.equal(aw.length,40);
 assert.equal(new Set(bw.map(w=>w.geometry)).size,40);
 assert.equal(new Set(bw.map(w=>w.material)).size,40);
 assert.equal(new Set(aw.map(w=>w.geometry)).size,1);
 assert.equal(new Set(aw.map(w=>w.material)).size,1);
 console.log('10 cars, 40 wheels; 1,000 exact trajectory/centres comparisons; geometry/material objects 40/40 -> 1/1');
});
test('real scene uses distance-derived rotation in both lanes, bounded and wrap-safe',()=>{
 const [b,a]=pair();const old=cars(b),next=cars(a);let baselineSlip=0,candidateSlip=0,samples=0;
 for(let j=0;j<180;j++){
  const dt=1/[30,60,120][j%3];
  let xs=next.map(c=>c.position.x),ph=next.map(c=>wheels(c)[0].rotation.z);
  b.update(dt);a.update(dt);
  for(let i=0;i<next.length;i++){
   const c=next[i],travel=c.position.x-xs[i];
   if(Math.abs(travel)>1)continue;
   for(const w of wheels(c)){
    const moved=Math.abs(travel);const dtheta=distAngle(w.rotation.z,ph[i]);
    near(dtheta,-moved/radius,1e-6);
    assert.ok(Math.abs(w.rotation.z)<tau);
    baselineSlip+=moved;candidateSlip+=Math.abs(moved+radius*dtheta);samples++;
   }
   assert.ok(wheels(old[i]).every(w=>w.rotation.z===0));
  }
 }
 assert.ok(baselineSlip>0);assert.ok(candidateSlip<1e-7);
 for(const c of next){c.position.x=c.rotation.y===0?189.9:-189.9;}
 const ph=next.map(c=>wheels(c)[0].rotation.z);
 a.update(.05);
 next.forEach((c,i)=>{assert.equal(c.position.x,c.rotation.y===0?-190:190); const v=(i%5===4?9:12)+(i%3)*2.5;near(distAngle(wheels(c)[0].rotation.z,ph[i]),-v*.05/radius);});
 console.log(JSON.stringify({samples,baselineSlipM:baselineSlip,candidateSlipM:candidateSlip,wraps:10}));
});
test('original closed metric geometry: outward winding, five spoke sectors per face, ground clearance <= 5mm',()=>{
 const g=after.trafficWheelGeometry(),p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
 assert.equal(p.count/3,240);assert.equal(p.count,n.count);assert.equal(p.count,c.count);
 near(g.boundingBox.min.z,-.15);near(g.boundingBox.max.z,.15);
 const verts=[];for(let i=0;i<p.count;i++)verts.push(new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i)));
 const welded=new Map(),edges=new Map();const id=v=>{const k=v.toArray().map(x=>Math.round(x*1e6)).join(',');if(!welded.has(k))welded.set(k,welded.size);return welded.get(k)};
 for(let i=0;i<verts.length;i+=3){
  const [a,b,d]=verts.slice(i,i+3);const normal=new THREE.Vector3().crossVectors(b.clone().sub(a),d.clone().sub(a));
  assert.ok(normal.length()>1e-8);assert.ok(normal.dot(new THREE.Vector3(n.getX(i),n.getY(i),n.getZ(i)))>0);
  const ids=[id(a),id(b),id(d)];for(let j=0;j<3;j++){const k=[ids[j],ids[(j+1)%3]].sort((a,b)=>a-b).join(',');edges.set(k,(edges.get(k)||0)+1);}
 }
 assert.ok([...edges.values()].every(v=>v===2));
 const spokes=new THREE.Color(0x666a70);let count=0;for(let i=0;i<c.count;i+=3)if(Math.abs(c.getX(i)-spokes.r)<1e-7)count++;
 assert.equal(count,20);
 let max=-Infinity,min=Infinity;
 for(let i=0;i<720;i++){const a=i*tau/720,co=Math.cos(a),si=Math.sin(a),gap=radius+Math.min(...verts.map(v=>v.x*si+v.y*co));min=Math.min(min,gap);max=Math.max(max,gap);}
 assert.ok(min>=-1e-7&&max<=.005);console.log(JSON.stringify({triangles:p.count/3,weldedBoundaryEdges:[...edges.values()].filter(v=>v!==2).length,samples:720,minGapM:min,maxGapM:max,spokeTriangles:count}));
});
test('preference suppresses extra rotation, live change resumes phase, preserves traffic and camera layout',()=>{
 const [b,a]=pair();reduced=true;a.update(.05);b.update(.05);assert.deepEqual(snap(a),snap(b));assert.ok(cars(a).flatMap(wheels).every(w=>w.rotation.z===0));
 reduced=false;a.update(.05);b.update(.05);assert.deepEqual(snap(a),snap(b));assert.ok(cars(a).flatMap(wheels).every(w=>Math.abs(w.rotation.z)>0));
 reduced=true;a.update(.05);b.update(.05);assert.ok(cars(a).flatMap(wheels).every(w=>w.rotation.z===0));assert.deepEqual(snap(a),snap(b));
 assert.deepEqual(a.cams.map(c=>[c.id,c.cam.position.toArray(),c.cam.quaternion.toArray()]),b.cams.map(c=>[c.id,c.cam.position.toArray(),c.cam.quaternion.toArray()]));
});
