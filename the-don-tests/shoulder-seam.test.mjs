import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:2,z:3,heading:0,hp:100});
const N=16;
// The unchanged main jacket ellipsoid is convex, so a wholly enclosed cap
// (all cap vertices within it) cannot expose its triangulated end face.
const jacketValue=v=>(v.x/.39)**2+((v.y-.39)/.51)**2+(v.z/.245)**2;
const ring=(root,mesh,row)=>Array.from({length:N},(_,i)=>{
 const p=mesh.getVertexPosition(row*N+i,new T.Vector3());
 return root.userData.chest.worldToLocal(mesh.localToWorld(p));
});
test('the Don sleeve caps stay buried in the jacket and their next rings bridge its surface in both roles and poses',t=>{
 let maxCap=0,minBridgeInside=N,maxBridgeInside=0,capVertices=0,exposed=0,frames=0;
 for(const role of ['ally','don'])for(const dt of [1/60,1/25,1/12.5]){
  const root=buildCharacterRig(true),u=root.userData,companion=role==='ally';
  const measure=()=>{
   root.updateMatrixWorld(true);frames++;
   for(const mesh of [u.garments[1],u.garments[3]]){
    const values=ring(root,mesh,0).map(jacketValue);
    maxCap=Math.max(maxCap,...values);capVertices+=N;
    exposed+=values.filter(x=>x>1).length;
    const next=ring(root,mesh,1).map(jacketValue);
    const inside=next.filter(x=>x<1).length;
    minBridgeInside=Math.min(minBridgeInside,inside);maxBridgeInside=Math.max(maxBridgeInside,inside);
   }
  };
  updateCharacterRig(root,actor,dt,true);measure();
  // Preserve the actual player/companion gait, dialogue acknowledgement and
  // companion-only supported recovery pose, including their transitions.
  let x=actor.x;
  for(const phase of ['walk','settle','checkin','hurt','recover']){
   for(let i=0;i<Math.ceil(1.6/dt);i++){
    if(phase==='walk')x+=7*dt;
    const hp=phase==='hurt'?(companion?0:20):100;
    const checkIn=phase==='checkin'&&companion?{heading:.5,elapsed:i*dt}:null;
    updateCharacterRig(root,{...actor,x,hp,heading:.25},dt,false,checkIn,phase==='checkin'?'checkin':null,companion);
    measure();
   }
  }
 }
 t.diagnostic(JSON.stringify({frames,capVertices,exposed,maxCap,minBridgeInside,maxBridgeInside}));
 assert.equal(exposed,0,'no exposed proximal sleeve cap vertex');
 assert.ok(maxCap<.97,'cap lies inside the convex jacket; maximum implicit ellipsoid value '+maxCap);
 assert.ok(minBridgeInside>=3&&maxBridgeInside<=13,'partially exposed next ring supplies a continuous shoulder transition');
});
test('shoulder tailoring retains limb topology, elbow and cuff geometry, weighting, and original simulation transforms',()=>{
 const donor=buildCharacterRig(true),partner=buildCharacterRig(false),civilian=buildCharacterRig(false,true);
 const a=donor.userData,b=partner.userData;
 for(const index of [1,3]){
  const d=a.garments[index],p=b.garments[index],dp=d.geometry.attributes.position,pp=p.geometry.attributes.position;
  assert.equal(dp.count,208);assert.deepEqual(d.geometry.index.array,p.geometry.index.array);
  assert.deepEqual(d.geometry.attributes.skinIndex.array,p.geometry.attributes.skinIndex.array);
  assert.deepEqual(d.geometry.attributes.skinWeight.array,p.geometry.attributes.skinWeight.array);
  // Only the three proximal rings are tailored; forearm/cuff and all
  // weighting, materials, skeleton attachment and index layout are unchanged.
  for(let i=3*N;i<dp.count;i++)assert.ok(new T.Vector3().fromBufferAttribute(dp,i).distanceTo(new T.Vector3().fromBufferAttribute(pp,i))<1e-8);
  assert.ok([...d.geometry.attributes.normal.array].every(Number.isFinite));
  assert.equal(d.skeleton.bones.length,2);
 }
 assert.equal(rigSnapshot(civilian).garmentMeshes,0);
 assert.equal(rigSnapshot(donor).garmentVertices,768);
 for(let i=0;i<80;i++){
  const p={...actor,x:actor.x+i*.14,hp:i>=40?20:100};
  for(const rig of [donor,partner])updateCharacterRig(rig,p,.02,i===0);
  assert.deepEqual(donor.position.toArray(),partner.position.toArray());
  assert.deepEqual(a.arms.map(x=>x.shoulder.rotation.toArray()),b.arms.map(x=>x.shoulder.rotation.toArray()));
  assert.equal(a.recoveryBlend,b.recoveryBlend);
 }
});
