import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './baseline/public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from './baseline/public/the-don/character-rig.js';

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

for (const kind of [false,true]) {
 const row=buildCharacterRig(false,kind).userData.legs.map(measure);
 console.log(JSON.stringify({civilian:kind,row}));
}
