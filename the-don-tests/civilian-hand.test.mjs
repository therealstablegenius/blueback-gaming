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
const meshes=w=>w.children.filter(o=>o.isMesh);
const rounded=v=>Math.round(v*1e6)/1e6;
test('civilian relaxed hands have mirrored five-digit anatomy with closed finite shells and wrist overlap',()=>{
 const u=buildCharacterRig(false,true).userData;
 assert.equal(u.hands.length,0,'civilian hands require no new skinning or bones');
 const data=[];
 for(const {wrist} of u.arms){
  const list=meshes(wrist);
  assert.equal(list.length,1,'palm and digit geometry uses one mesh');
  const m=list[0],g=m.geometry,pos=g.attributes.position,index=g.index;
  assert.equal(m.name,'civilian-relaxed-hand');assert.equal(!!m.isSkinnedMesh,false);
  assert.equal(pos.count,240);assert.equal(index.count/3,456);
  assert.ok(m.material.isMeshStandardMaterial);
  assert.equal(m.material.roughness,.73);
  const edges=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3();
  let minArea=Infinity;
  for(let i=0;i<index.count;i+=3){
   const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
   for(let j=0;j<3;j++){const x=ids[j],y=ids[(j+1)%3],k=[Math.min(x,y),Math.max(x,y)].join(':');edges.set(k,(edges.get(k)||0)+1);}
   a.fromBufferAttribute(pos,ids[0]);b.fromBufferAttribute(pos,ids[1]);c.fromBufferAttribute(pos,ids[2]);
   minArea=Math.min(minArea,v.subVectors(b,a).cross(c.sub(a)).length()/2);
  }
  assert.ok([...edges.values()].every(n=>n===2),'every indexed-shell edge is matched');
  assert.ok(minArea>1e-6,'no degenerate face');
  assert.ok([...pos.array,...g.attributes.normal.array].every(Number.isFinite));
  g.computeBoundingBox();const {min,max}=g.boundingBox;
  assert.ok(max.y>=.010&&min.y<-.23,'wrist overlap and palm/finger length');
  const tips=[1,2,3,4,5].map(j=>{
   const start=j*40+32;let x=0,y=0,z=0;
   for(let k=start;k<start+8;k++){x+=pos.getX(k)/8;y+=pos.getY(k)/8;z+=pos.getZ(k)/8;}
   return [rounded(x),rounded(y),rounded(z)];
  });
  assert.ok(new Set(tips.map(t=>t[1])).size===5,'five distinct digit lengths');
  data.push({tips,bounds:[min.toArray().map(rounded),max.toArray().map(rounded)],minArea});
 }
 for(let i=0;i<5;i++){
  assert.equal(data[0].tips[i][0],-data[1].tips[i][0]);assert.equal(data[0].tips[i][1],data[1].tips[i][1]);assert.equal(data[0].tips[i][2],data[1].tips[i][2]);
 }
 console.log(JSON.stringify({civilianHands:data}));
});
test('civilian hands follow the existing wrist through locomotion; both hero rigs retain articulated hands',()=>{
 const actor=buildCharacterRig(false,true,3);
 updateCharacterRig(actor,{x:0,z:0,heading:0,hp:100},0,true);actor.updateMatrixWorld(true);
 const wrists=actor.userData.arms.map(a=>a.wrist);
 const origin=wrists.map(w=>w.getWorldPosition(new T.Vector3()));
 for(let i=1;i<45;i++)updateCharacterRig(actor,{x:i*.1,z:0,heading:Math.PI/2,hp:100},1/60);
 actor.updateMatrixWorld(true);
 for(let i=0;i<2;i++){
  const w=wrists[i],m=meshes(w)[0];
  assert.equal(m.name,'civilian-relaxed-hand');assert.equal(m.parent,w);
  assert.ok(w.getWorldPosition(new T.Vector3()).distanceTo(origin[i])>3);
  assert.ok(m.getWorldPosition(new T.Vector3()).distanceTo(w.getWorldPosition(new T.Vector3()))<1e-8);
 }
 for(const don of [false,true]){
  const hero=buildCharacterRig(don);assert.equal(hero.userData.hands.length,2);
  for(const h of hero.userData.hands){assert.equal(h.digits.length,5);assert.equal(h.bones.length,11);assert.ok(h.hand.isSkinnedMesh);}
 }
});
