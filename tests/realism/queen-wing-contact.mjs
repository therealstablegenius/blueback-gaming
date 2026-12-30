import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const floor = resolve(process.cwd(),'axiom0-casino/floor');
const T = await import(pathToFileURL(resolve(floor,'three.module.js')));
const { QueenGear } = await import(pathToFileURL(resolve(floor,'queen-gear.js')));
const group = () => new T.Group();
function setup(low) {
  const sockets = {leftHand:group(),rightHand:group(),backPack:group()};
  const gear = new QueenGear({sockets}, {low}), pivot=gear.wing.pivot;
  sockets.backPack.updateMatrixWorld(true);
  const meshes=pivot.children.filter(x=>x.isMesh), cloth=meshes[0];
  const line=pivot.children.find(x=>x.isLineSegments), a=line.geometry.attributes.position;
  return {gear,pivot,meshes,cloth,line,a,sockets};
}
function triangleCount(mesh) {return (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3;}
function inspect(low) {
 const {gear,pivot,meshes,cloth,line,a}=setup(low);
 const gaps=[], anchors=[];
 for(let i=0;i<a.count;i+=2) {
   const lower=new T.Vector3().fromBufferAttribute(a,i), end=new T.Vector3().fromBufferAttribute(a,i+1);
   anchors.push(lower.toArray());
   const origin=pivot.localToWorld(new T.Vector3(end.x,4,end.z));
   const ray=new T.Raycaster(origin,new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(cloth,false)[0]; assert.ok(hit,'ray misses canopy');
   const p=pivot.worldToLocal(hit.point.clone());
   gaps.push(p.y-end.y);
 }
 const gold=meshes.filter(m=>m.material===gear.m.trim||Array.isArray(m.material)&&m.material.includes(gear.m.trim));
 const goldZ=[],goldX=[];let goldTris=0;
 for(const m of gold) {
   const g=m.geometry, p=g.attributes.position, idx=g.index,
     groups=Array.isArray(m.material)?g.groups.filter(x=>m.material[x.materialIndex]===gear.m.trim):[{start:0,count:idx.count}];
   for(const s of groups) {
      goldTris+=s.count/3;
      for(let j=s.start;j<s.start+s.count;j++){const k=idx.getX(j);goldX.push(p.getX(k));goldZ.push(p.getZ(k));}
   }
 }
 const cp=cloth.geometry.attributes.position;
 const expected=new T.PlaneGeometry(4.6,1.35,low?20:44,6).rotateX(-Math.PI/2);
 const ep=expected.attributes.position;
 for(let i=0;i<ep.count;i++){const x=ep.getX(i),z=ep.getZ(i);ep.setY(i,2.7-(x/2.3)**2*.72+Math.cos(z/1.35*Math.PI)*.13+Math.abs(Math.sin(x*5.4))*.035);}
 assert.deepEqual(Array.from(cp.array),Array.from(ep.array),'authored base canopy shape changed');
 assert.deepEqual(Array.from(cloth.geometry.index.array),Array.from(expected.index.array),'original canopy triangle topology changed');
 return {gear,cloth,meshes,anchors,gaps,metrics:{low,attachmentGapsM:gaps,maxGapM:Math.max(...gaps.map(Math.abs)),disconnected:gaps.filter(x=>Math.abs(x)>1e-6).length,wingMeshes:meshes.length,triangles:meshes.reduce((n,m)=>n+triangleCount(m),0),clothVertices:cp.count,goldTris,goldX:[Math.min(...goldX),Math.max(...goldX)],goldZ:[Math.min(...goldZ),Math.max(...goldZ)]}};
}
for(const low of [false,true]){
 test((low?'low':'high')+' 12 suspension ends meet actual canopy, and anchors unchanged',()=>{
   const a=inspect(low);
   console.log(JSON.stringify(a.metrics));
   assert.equal(a.anchors.length,12);
   for(let i=0;i<12;i++){assert.ok(Math.abs(a.anchors[i][0]-(i<6?-0.16:0.16))<1e-7);assert.deepEqual(a.anchors[i].slice(1),[0,0]);}
   assert.ok(a.metrics.maxGapM<1e-6, 'line endpoint detached from actual triangle');
 });
 test((low?'low':'high')+' gold stripe is contiguous shared canopy faces, within original footprint',()=>{
   const a=inspect(low),g=a.cloth.geometry;
   assert.equal(a.meshes.length,1);
   assert.equal(a.cloth.material[0],a.gear.m.cloth);assert.equal(a.cloth.material[1],a.gear.m.trim);
   const count=g.index.count, edge=(low?20:44)*6;
   assert.deepEqual(g.groups,[{start:0,count:count-edge,materialIndex:0},{start:count-edge,count:edge,materialIndex:1}]);
   assert.ok(Math.abs(a.metrics.goldZ[0]-.45)<1e-6&&Math.abs(a.metrics.goldZ[1]-.675)<1e-6);
   assert.ok(a.metrics.goldX.every((x,i)=>Math.abs(x-[-2.3,2.3][i])<1e-6));
   assert.equal(a.metrics.triangles, (low?20:44)*12);
 });
 test((low?'low':'high')+' exact authored opening/rotation and hide sequence',()=>{
   const {gear,pivot}=setup(low);
   let open=0,t=0;
   for(let i=0;i<180;i++){
     const dt=1/60, glide=i>=12&&i<101,speed=i%8;t+=dt;
     open+=((glide?1:0)-open)*Math.min(1,dt*8);
     gear.update(dt,{aim:false,bow:false,glide,speed});
     assert.equal(pivot.visible,open>.02);
     assert.ok(Math.abs(pivot.scale.x-Math.max(.001,open))<1e-12);
     assert.ok(Math.abs(pivot.rotation.x-(-.08-Math.min(.18,speed*.008)))<1e-12);
     assert.ok(Math.abs(pivot.rotation.z-Math.sin(t*2.2)*.04)<1e-12);
   }
   assert.equal(pivot.visible,false);
 });
}
