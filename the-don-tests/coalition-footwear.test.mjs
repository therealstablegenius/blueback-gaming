import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built)registerHooks({resolve(specifier,context,next){
 if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))
  return {url:import.meta.resolve('three'),shortCircuit:true};
 return next(specifier,context);
}});
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig}=await import('../public/the-don/character-rig.js');

const meshOf=l=>l.ankle.children.find(o=>o.isMesh);
const actor={x:0,z:0,heading:0,hp:100};
function measure(l){
 const m=meshOf(l),g=m.geometry,a=g.attributes.position,ix=g.index;
 const pts=Array.from({length:a.count},(_,i)=>new T.Vector3().fromBufferAttribute(a,i).multiply(m.scale).add(m.position));
 const bounds=new T.Box3().setFromPoints(pts),edges=new Map();
 let soleArea=0,volume=0,minTriangleArea=Infinity;
 for(let i=0;i<ix.count;i+=3){
  const ids=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],p=ids.map(j=>pts[j]);
  const area=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).length()/2;
  minTriangleArea=Math.min(minTriangleArea,area);
  if(p.every(v=>Math.abs(v.y-bounds.min.y)<1e-6))soleArea+=area;
  volume+=p[0].dot(p[1].clone().cross(p[2]))/6;
  for(let j=0;j<3;j++){const key=[ids[j],ids[(j+1)%3]].sort((a,b)=>a-b).join(':');edges.set(key,(edges.get(key)||0)+1);}
 }
 return {name:m.name,vertices:a.count,triangles:ix.count/3,min:bounds.min.toArray(),max:bounds.max.toArray(),
  soleArea,volume,minTriangleArea,openEdges:[...edges.values()].filter(v=>v!==2).length,supportPoints:(l.shoeSupport?.length??0)/2};
}

test('coalition and civilian shoes have distinct closed planar soles, cuff contact and no extra mesh or triangle cost',t=>{
 const rows=[false,true].map(civilian=>{
  const feet=buildCharacterRig(false,civilian).userData.legs;
  return {civilian,feet,metrics:feet.map(measure)};
 });
 t.diagnostic(JSON.stringify(rows.map(({civilian,metrics})=>({civilian,metrics}))));
 for(const {civilian,feet,metrics} of rows){
  for(const [i,l] of feet.entries()){
   const m=meshOf(l),r=metrics[i],len=r.max[2]-r.min[2];
   assert.equal(l.ankle.children.filter(o=>o.isMesh).length,1);
   assert.ok(r.soleArea>.045,'planar load-bearing sole');
   assert.ok(r.openEdges===0&&r.volume>0&&r.minTriangleArea>1e-7,'closed outward, no degenerate triangles');
   assert.ok(r.triangles<=352&&r.vertices<=221,'no cost increase over former sphere');
   assert.ok(Math.abs(r.min[1]+.14)<1e-6&&r.max[1]>.02,'keep ground datum; cuff intersects existing ankle');
   assert.ok(civilian?len>.35&&len<.42:len>.42&&len<.46,'distinct authored footwear proportions');
   assert.ok(m.material.isMeshStandardMaterial&&m.material.vertexColors);
   assert.ok(m.geometry.attributes.color.array.every(Number.isFinite)&&m.geometry.attributes.normal.array.every(Number.isFinite));
   assert.ok(r.supportPoints>=4&&r.supportPoints<=18,'small convex support profile');
  }
  assert.ok(Math.abs(metrics[0].soleArea-metrics[1].soleArea)<1e-7);
  assert.ok(Math.abs(metrics[0].min[0]+metrics[1].max[0])<1e-7,'mirrored left/right');
 }
});

test('actual footwear vertex support and contact persist through gait, injury/recovery and stop',t=>{
 const rows=[];
 for(const civilian of [false,true]){
  const rig=buildCharacterRig(false,civilian);
  let error=0;
  for(const l of rig.userData.legs){
   const m=meshOf(l),p=m.geometry.attributes.position,h=l.shoeSupport;
   assert.ok(h,'support profile exists');
   for(let k=0;k<=480;k++){
    const angle=-2.4+k*.01,c=Math.cos(angle),s=Math.sin(angle);
    let exact=Infinity,fast=Infinity;
    for(let j=0;j<p.count;j++)exact=Math.min(exact,p.getY(j)*c-p.getZ(j)*s);
    for(let j=0;j<h.length;j+=2)fast=Math.min(fast,h[j]*c-h[j+1]*s);
    error=Math.max(error,Math.abs(exact-fast));
   }
  }
  assert.ok(error<1e-7);
  for(const dt of [1/60,.04,.08]){
   const r=buildCharacterRig(false,civilian),p={...actor};let min=Infinity,walkMax=-Infinity,stanceMax=-Infinity;
   updateCharacterRig(r,p,0,true,null,null,!civilian);
   for(let i=0;i<Math.ceil(8/dt);i++){
    const time=i*dt;
    if(time>=1&&time<4){p.z+=dt*7;p.heading=0;}
    p.hp=!civilian&&time>=5&&time<6.5?0:100;
    updateCharacterRig(r,p,dt,false,null,null,!civilian);
    r.updateMatrixWorld(true);
    const soles=r.userData.legs.map(l=>new T.Box3().setFromObject(meshOf(l),true).min.y);
    min=Math.min(min,...soles);
    if(time<1)stanceMax=Math.max(stanceMax,Math.min(...soles));
    if(time>=1.5&&time<4)walkMax=Math.max(walkMax,Math.min(...soles));
    assert.deepEqual(r.position.toArray(),[p.x,0,p.z]);
   }
   rows.push({civilian,dt,projectionAngles:481,maxProjectionError:error,minY:min,stanceMax,walkMax});
   assert.ok(min>=-.002&&walkMax<=.018&&stanceMax<=.025,'preserve actual foot contact');
  }
 }
 t.diagnostic(JSON.stringify(rows));
});
