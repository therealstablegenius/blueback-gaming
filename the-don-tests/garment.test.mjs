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
const actor=Object.freeze({x:3,z:-7,heading:.4,hp:100});
const radialCount=16;
const vertices=g=>Array.from({length:g.geometry.attributes.position.count},(_,i)=>g.getVertexPosition(i,new T.Vector3()));
const center=ring=>ring.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(1/ring.length);
const meshes=root=>{let count=0;root.traverse(o=>{if(o.isMesh)count++});return count};

test('both hero outfits replace rigid segments with four closed, normalized two-bone PBR surfaces',()=>{
 for(const don of [true,false]){
  const rig=buildCharacterRig(don),u=rig.userData;
  assert.equal(rigSnapshot(rig).garmentMeshes,4);
  assert.equal(rigSnapshot(rig).garmentVertices,768);
  assert.equal(meshes(rig),don?41:42); // Don's nine hair pieces are now one rooted cap (-8); garment and partner budgets unchanged.
  for(const [i,g] of u.garments.entries()){
   assert.equal(g.isSkinnedMesh,true);
   assert.equal(g.material.isMeshStandardMaterial,true);
   const {position,normal,skinIndex,skinWeight}=g.geometry.attributes;
   const leg=i%2===0,side=Math.floor(i/2);
   const pair=leg?[u.legs[side].hip,u.legs[side].knee]:[u.arms[side].shoulder,u.arms[side].elbow];
   assert.deepEqual(g.skeleton.bones,pair);
   assert.ok(pair.every(b=>b.isBone));
   assert.equal(position.count,leg?176:208);
   assert.equal(normal.count,position.count);
   assert.ok(Array.from(normal.array).every(Number.isFinite));
   let mixed=0;
   for(let j=0;j<position.count;j++){
    const a=skinWeight.getX(j),b=skinWeight.getY(j);
    assert.equal(skinIndex.getX(j),0);assert.equal(skinIndex.getY(j),1);
    assert.ok(a>=0&&b>=0&&Math.abs(a+b-1)<1e-6);
    assert.equal(skinWeight.getZ(j)+skinWeight.getW(j),0);
    if(a>0&&b>0)mixed++;
    assert.ok(verticesAtRest(g,j).distanceTo(new T.Vector3().fromBufferAttribute(position,j))<1e-6);
   }
   assert.ok(mixed>=80);
   const edgeCounts=new Map(),ids=g.geometry.index.array;
   for(let j=0;j<ids.length;j+=3)for(const [a,b] of [[ids[j],ids[j+1]],[ids[j+1],ids[j+2]],[ids[j+2],ids[j]]]){
    const key=[Math.min(a,b),Math.max(a,b)].join(':');edgeCounts.set(key,(edgeCounts.get(key)||0)+1);
   }
   assert.ok([...edgeCounts.values()].every(n=>n===2),'closed indexed garment surface');
  }
 }
 const civilian=buildCharacterRig(false,true);
 assert.equal(rigSnapshot(civilian).garmentMeshes,0);
 assert.equal(civilian.userData.legs[0].hip.isBone,undefined);
});
function verticesAtRest(g,i){return g.getVertexPosition(i,new T.Vector3())}

test('real gait poses continuously bend the weighted cloth while cuffs remain attached under world transforms',()=>{
 for(const don of [true,false]){
  const rig=buildCharacterRig(don),u=rig.userData;
  updateCharacterRig(rig,actor,.02,true);rig.updateMatrixWorld(true);
  const rest=u.garments.map(vertices),maxMixed=[0,0,0,0];
  for(let step=1;step<=80;step++){
   updateCharacterRig(rig,{...actor,x:actor.x+.14*step,heading:step/40},.02);rig.updateMatrixWorld(true);
   for(const [i,g] of u.garments.entries()){
    const vs=vertices(g),w=g.geometry.attributes.skinWeight;
    const anchor=i%2===0?u.legs[Math.floor(i/2)].ankle:u.arms[Math.floor(i/2)].wrist;
    const cuff=center(vs.slice(-radialCount)).applyMatrix4(g.matrixWorld);
    assert.ok(cuff.distanceTo(anchor.getWorldPosition(new T.Vector3()))<1e-5,'cuff must not detach from moving limb');
    for(let j=0;j<vs.length;j++){
     assert.ok(Number.isFinite(vs[j].length()));
     if(w.getY(j)>0&&w.getY(j)<1)maxMixed[i]=Math.max(maxMixed[i],vs[j].distanceTo(rest[i][j]));
    }
    for(let row=0;row<vs.length;row+=radialCount){
     const ring=vs.slice(row,row+radialCount),c=center(ring);
     for(const v of ring)assert.ok(v.distanceTo(c)>.025,'no collapsed fabric cross-section');
    }
   }
  }
  assert.ok(maxMixed.every(d=>d>.07),maxMixed.join(','));
  assert.equal(rigSnapshot(rig).garmentVertices,768);
  assert.deepEqual(rig.position.toArray(),[actor.x+80*.14,0,actor.z]);
  assert.deepEqual(actor,{x:3,z:-7,heading:.4,hp:100});
 }
});
