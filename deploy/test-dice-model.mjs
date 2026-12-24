import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {createDieGeometry} from '../graphics/dice-model.js';

for(const detail of [false,true])for(let value=1;value<=6;value++)test(`true recessed faces, proper cube topology and main result ${value} (${detail?'high':'compact'})`,()=>{
 const size=.97,g=createDieGeometry(value,{detail,size}),{faceValues}=g.userData;
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}));
 assert.equal(g.groups.length,0,'all pips and bevels share one draw');
 assert.equal(faceValues.find(f=>f.normal[2]===1).value,value);
 assert.deepEqual(faceValues.map(f=>f.value).sort(),[1,2,3,4,5,6]);
 for(const f of faceValues){
  const n=new T.Vector3(...f.normal);
  const opposite=faceValues.find(x=>n.dot(new T.Vector3(...x.normal))===-1);
  assert.equal(f.value+opposite.value,7);
  // Actual ray intersections, not just metadata: each face has exactly
  // its number of recessed wells and the remaining sites are solid.
  const u=new T.Vector3(n.y?1:0,0,n.x?1:0);
  if(!u.length())u.set(1,0,0);
  const v=new T.Vector3().crossVectors(n,u);
  let count=0;
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
   const ray=new T.Raycaster(n.clone().multiplyScalar(2).addScaledVector(u,x*.264*size).addScaledVector(v,y*.264*size),n.clone().negate());
   const hit=ray.intersectObject(mesh)[0];assert.ok(hit,'face surface is closed');
   const z=hit.point.dot(n),expected=size*.5;
   if(Math.abs(z-(expected-.019*size))<1e-5)count++;
   else assert.ok(Math.abs(z-expected)<1e-5,'non-pip site at face plane');
  }
  assert.equal(count,f.value,'physical recess count per face');
 }
 const {min,max}=g.boundingBox;
 for(const k of ['x','y','z'])assert.ok(Math.abs(max[k]-min[k]-size)<1e-6,'equal sides');
 for(const a of Object.values(g.attributes))for(const x of a.array)assert.ok(Number.isFinite(x));
 assert.equal(g.index.count/3,detail?2022:990);
 assert.ok(g.attributes.position.count<g.index.count*.5,'indexed vertex reuse');
 // Positional welding only for this invariant: vertex normals/colors can
 // legitimately split at the rim. Every geometric edge must meet twice.
 const edges=new Map(),p=g.attributes.position,ids=g.index.array;
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(',');
 for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
  const k=[key(ids[i+j]),key(ids[i+(j+1)%3])].sort().join('|');edges.set(k,(edges.get(k)||0)+1);
 }
 assert.ok([...edges.values()].every(n=>n===2),'closed manifold die surface');
 mesh.material.dispose();g.dispose();
});
test('reject non-die input instead of silently inventing a result',()=>{
 for(const n of [0,7,null,NaN,'3'])assert.throws(()=>createDieGeometry(n),RangeError);
});
