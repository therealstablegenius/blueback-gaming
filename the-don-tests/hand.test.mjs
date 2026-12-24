import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:4,z:-6,heading:.7,hp:100});
const verts=g=>Array.from({length:g.geometry.attributes.position.count},(_,i)=>g.getVertexPosition(i,new T.Vector3()));
test('both hero rigs have two original weighted hands, five digits each, with stable wrist anchors',()=>{
 for(const don of [true,false]){
  const rig=buildCharacterRig(don),u=rig.userData;
  assert.equal(u.hands.length,2);
  const rest=u.hands.map(h=>verts(h.hand));
  for(const [i,h] of u.hands.entries()){
   assert.equal(h.hand.parent,u.arms[i].wrist);
   assert.equal(h.hand.isSkinnedMesh,true);
   assert.equal(h.hand.material.isMeshStandardMaterial,true);
   assert.equal(h.digits.length,5);
   assert.equal(h.hand.skeleton.bones.length,11);
   const {position,normal,skinIndex,skinWeight}=h.hand.geometry.attributes;
   assert.equal(position.count,410);assert.ok(Array.from(normal.array).every(Number.isFinite));
   for(let j=0;j<position.count;j++){
    const a=skinWeight.getX(j),b=skinWeight.getY(j);
    assert.ok(a>=0&&b>=0&&Math.abs(a+b-1)<1e-6);
    assert.ok(skinIndex.getX(j)<11&&skinIndex.getY(j)<11);
    assert.ok(rest[i][j].distanceTo(new T.Vector3().fromBufferAttribute(position,j))<1e-6);
   }
   const edges=new Map(),ix=h.hand.geometry.index.array;
   for(let k=0;k<ix.length;k+=3)for(const [a,b] of [[ix[k],ix[k+1]],[ix[k+1],ix[k+2]],[ix[k+2],ix[k]]]){
    const key=[Math.min(a,b),Math.max(a,b)].join(':');edges.set(key,(edges.get(key)||0)+1);
   }
   assert.ok([...edges.values()].every(n=>n===2),'palm and each digit shell are closed');
  }
  updateCharacterRig(rig,actor,.02,true);rig.updateMatrixWorld(true);
  let max=0;
  for(let i=0;i<2;i++){
   const h=u.hands[i],g=h.hand,v=verts(g);
   for(let j=0;j<v.length;j++){
    assert.ok(Number.isFinite(v[j].length()));
    if(j<60)assert.ok(v[j].distanceTo(rest[i][j])<1e-6,'fixed palm');
    else max=Math.max(max,v[j].distanceTo(rest[i][j]));
   }
  }
  assert.ok(max>.045,'weighted fingertip movement');
  assert.deepEqual(rig.position.toArray(),[4,0,-6]);
 }
 assert.equal(buildCharacterRig(false,true).userData.hands.length,0);
});
test('both role rigs open the free hand while acknowledging, preserve prop-side pose, and settle after movement or injury',()=>{
 for(const don of [true,false]){
  const rig=buildCharacterRig(don),listener=buildCharacterRig(!don),u=rig.userData;
  updateCharacterRig(rig,actor,.02,true);updateCharacterRig(listener,actor,.02,true);
  const rest=rigSnapshot(rig).hands, prop=u.arms[1].wrist.children.find(o=>o.isGroup&&!o.isBone);
  assert.ok(prop,'unchanged fictional prop mount');
  const mount=prop.position.toArray();let peak=0,minCurl=1;
  for(let j=1;j<=40;j++){
   updateCharacterRig(rig,actor,.02,false,{heading:.2,elapsed:j*.02},'checkin');
   updateCharacterRig(listener,actor,.02);
   const h=rigSnapshot(rig).hands;
   peak=Math.max(peak,h[0].gesture);minCurl=Math.min(minCurl,h[0].curl);
   assert.deepEqual(h[1],rest[1]);assert.equal(rigSnapshot(listener).hands[0].gesture,0);
  }
  assert.ok(peak>.9&&minCurl<.07);
  assert.ok(u.arms[0].elbow.rotation.x<-.65);
  assert.deepEqual(prop.position.toArray(),mount);
  for(let j=0;j<30;j++)updateCharacterRig(rig,{...actor,hp:20},.02,false,{heading:.2,elapsed:.8},'checkin');
  assert.ok(rigSnapshot(rig).hands[0].gesture<.002,'injury overrides check-in');
  for(let j=1;j<=40;j++)updateCharacterRig(rig,{...actor,x:4+j*.14},.02);
  assert.ok(rigSnapshot(rig).hands[0].gesture<.001);
  assert.ok(rigSnapshot(rig).hands[0].curl>.45);
  for(let j=0;j<80;j++)updateCharacterRig(rig,{...actor,x:9.6},.02);
  assert.deepEqual(rigSnapshot(rig).hands,rest);
  assert.deepEqual(actor,{x:4,z:-6,heading:.7,hp:100});
 }
});
