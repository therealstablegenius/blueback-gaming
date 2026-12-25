import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// BB_MODULES: directory containing the matching built floor modules and exact
// before-world.js and estate-world.js candidate copies.
const dir=resolve(process.env.BB_MODULES);
globalThis.location={search:'?quality=medium&photo=off',href:'http://localhost/estates.html',origin:'http://localhost'};
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
globalThis.window=globalThis;
const imp=f=>import(pathToFileURL(resolve(dir,f)));
const T=await imp('three.module.js'), W=await imp('estate-world.js');
const beforeModule=await readFile(resolve(dir,'before-world.js'),'utf8');
const oldConstruction=beforeModule.match(/const sock = new THREE\.Mesh\(new THREE\.ConeGeometry[^\n]+/)[0];
const makeBefore=Function('THREE','local','rz',oldConstruction+';return sock;');
const old=makeBefore(T,new T.Group(),0);
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const point=(p,i)=>new T.Vector3().fromBufferAttribute(p,i);
function rings(o){
  const {sides,spans,fabric}=o.userData.windCone, p=fabric.geometry.attributes.position;
  return Array.from({length:spans+1},(_,i)=>{
    const points=Array.from({length:sides},(_,j)=>point(p,i*sides+j)),center=points.reduce((a,v)=>a.add(v),new T.Vector3()).divideScalar(sides);
    const radius=points.reduce((a,v)=>a+v.distanceTo(center),0)/sides;
    return {center,radius};
  });
}
test('baseline reversed cone: collapsed tip is on mast side, full width at distal side',()=>{
  const g=old.geometry, p=g.attributes.position;
  let left=[],right=[], v=new T.Vector3();old.updateMatrixWorld(true);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(old.matrixWorld);if(v.x<60.2)left.push(v.clone());if(v.x>63.4)right.push(v.clone());}
  assert.ok(left.length>0&&right.length>0);
  const radius=a=>Math.max(...a.map(v=>Math.hypot(v.y-6.6,v.z-36)));
  near(radius(left),0);near(radius(right),.55);
  console.log('baseline cone', {throatRadius:radius(left),tailRadius:radius(right),triangles:g.index.count/3});
});
test('all tiers open at both ends, full extension and FAA referenced 0.90 m throat',()=>{
  for(const [name,opts,sides,spans] of [['mobile',{low:true},10,5],['medium',{},14,6],['high',{high:true},20,8]]){
    const o=W.buildEstateWindCone(opts);
    W.poseEstateWindCone(o,{dir:3*Math.PI/2,kt:15},0,true);
    const {fabric}=o.userData.windCone,g=fabric.geometry,rr=rings(o);
    near(rr[0].center.x,.28);near(rr[0].radius,.45);near(rr.at(-1).radius,.13);
    near(rr.at(-1).center.x-rr[0].center.x,3.75);near(rr.at(-1).center.y,0);
    const edges=new Map(), idx=g.index.array;
    for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){const a=idx[i+j],b=idx[i+(j+1)%3],key=[Math.min(a,b),Math.max(a,b)].join('-');edges.set(key,(edges.get(key)||0)+1);}
    const border=[...edges].filter(([,n])=>n===1);
    assert.equal(border.length,sides*2);
    assert.ok(border.every(([key])=>{const [a,b]=key.split('-').map(Number);return Math.floor(a/sides)===Math.floor(b/sides)&&[0,spans].includes(Math.floor(a/sides));}));
    assert.ok([...edges.values()].every(n=>n===1||n===2));
    assert.equal(g.attributes.position.count,(spans+1)*sides); assert.equal(g.index.count/3,2*sides*spans);
    assert.equal(fabric.material.roughness,.86);assert.equal(fabric.material.metalness,0);
    const count=o.children.reduce((a,m)=>a+m.geometry.index.count/3,0);
    console.log(name,{throat:rr[0].radius*2,tail:rr.at(-1).radius*2,length:rr.at(-1).center.x-rr[0].center.x,vertices:g.attributes.position.count,boundaryEdges:border.length,clothTriangles:g.index.count/3,totalTriangles:count,draws:o.children.length});
  }
});
test('downwind for all four headings, monotone droop, segment lengths fixed and throat anchored',()=>{
  const o=W.buildEstateWindCone();
  for(const dir of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    W.poseEstateWindCone(o,{dir,kt:10},0,true);
    const q=new T.Vector3(1,0,0).applyQuaternion(o.quaternion);
    near(q.x,-Math.sin(dir));near(q.z,Math.cos(dir));
  }
  let last=-Infinity;
  for(const kt of [0,3,8,12,15,30,75]){
    W.poseEstateWindCone(o,{dir:0,kt},0,true);const rr=rings(o);
    let length=0;for(let i=1;i<rr.length;i++)length+=rr[i].center.distanceTo(rr[i-1].center);
    near(length,3.75);near(rr[0].center.y,0);near(rr[0].radius,.45);
    assert.ok(rr.at(-1).center.y>=last-1e-8);last=rr.at(-1).center.y;
    console.log('wind kt',kt,'tail y',last,'length',length);
  }
});
test('swivel metal attachment, conservative bound, normals finite, reduced-motion update is skipped',()=>{
  const o=W.buildEstateWindCone({high:true}),u=o.userData.windCone,g=u.fabric.geometry;
  const ring=o.getObjectByName('wind-cone-throat-ring'),stay=o.getObjectByName('wind-cone-stay');
  assert.ok(ring&&stay);near(ring.position.x,.28);near(stay.position.x+stay.geometry.parameters.height/2,ring.position.x);near(stay.position.y,-ring.geometry.parameters.radius);
  W.poseEstateWindCone(o,{dir:0,kt:8},0,true);const v=g.attributes.position.version, copy=g.attributes.position.array.slice();
  W.poseEstateWindCone(o,{dir:0,kt:8},10,true);assert.equal(g.attributes.position.version,v);assert.deepEqual(g.attributes.position.array,copy);
  W.poseEstateWindCone(o,{dir:0,kt:8},.7,false);assert.ok(g.attributes.position.version>v);assert.notDeepEqual(g.attributes.position.array,copy);
  for(const kt of [0,8,15,75,NaN])for(const t of [0,.25,2,6]){
    W.poseEstateWindCone(o,{dir:0,kt},t);for(let i=0;i<g.attributes.position.count;i++){
      const v=point(g.attributes.position,i),n=point(g.attributes.normal,i);assert.ok(v.toArray().every(Number.isFinite)&&n.toArray().every(Number.isFinite));
      assert.ok(g.boundingSphere.containsPoint(v));near(n.length(),1,1e-5);
    }
  }
  // Non-finite input falls back to finite illustrative breeze.
  W.poseEstateWindCone(o,{dir:NaN,kt:NaN},NaN,true);assert.ok(o.rotation.y===-2*Math.PI);
});
