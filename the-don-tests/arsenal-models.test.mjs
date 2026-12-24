import test from 'node:test';import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
// Source checkout uses npm's pinned Three.js; isolated browser build supplies its deployed path.
const deployed=new URL('../public/casino-floor/three.module.js',import.meta.url);
const hook=registerHooks({resolve(specifier,context,nextResolve){
 if(specifier==='../casino-floor/three.module.js' && !existsSync(deployed))return nextResolve('three',context);
 return nextResolve(specifier,context);
}});
const {MODEL_IDS,createAssetModel,animateAsset,disposeAsset,modelTriangleBudget}=await import('../public/the-don/arsenal-models.js');
hook.deregister();
import {UTILITY} from '../public/the-don/arsenal.js';
test('original PBR models have near/far geometry with finite vertex data and lower far-level triangle budgets',()=>{
 assert.equal(MODEL_IDS.length,19);
 for(const a of UTILITY)assert.ok(MODEL_IDS.includes(a.id));
 for(const id of MODEL_IDS){
   const m=createAssetModel(id),counts=modelTriangleBudget(m);
   assert.ok(m.isLOD&&m.levels.length===2,id);
   assert.ok(counts.far.triangles<counts.near.triangles,id+JSON.stringify(counts));
   assert.ok(counts.near.triangles<=3000&&counts.near.meshes<=25,id+JSON.stringify(counts));
   m.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);assert.ok(Number.isFinite(o.material.roughness));assert.ok(Number.isFinite(o.material.metalness));assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});
   if(id==='wren'){animateAsset(m,1);assert.equal(m.userData.near.userData.rotor.rotation.y,7);assert.equal(m.userData.far.userData.rotor.rotation.y,7)}
   if(id==='glyph'){animateAsset(m,2);assert.equal(m.userData.near.userData.glyphDial.rotation.y,3.6);assert.equal(m.userData.far.userData.glyphDial.rotation.y,3.6)}
   if(id==='supply'){animateAsset(m,.4);const near=m.userData.near.userData.supplySeal,far=m.userData.far.userData.supplySeal;assert.equal(near.position.y,far.position.y);assert.ok(near.position.y>1.145);assert.equal(near.rotation.y,.8);assert.equal(far.rotation.y,.8)}
   disposeAsset(m);
   console.log(id,JSON.stringify(counts));
 }
 assert.equal(createAssetModel('not-in-catalog'),null);
});

test('five support concepts use bounded detailed and reduced PBR meshes, with matching decorative animation poses',()=>{
 const expected={
  'veil-vest':[268,172],'dune-mask':[672,176],medsling:[200,116],float:[1224,320],'relay-tower':[420,240]
 };
 for(const [id,[detailed,reduced]] of Object.entries(expected)){
  const model=createAssetModel(id),{near,far}=modelTriangleBudget(model);
  assert.equal(near.triangles,detailed,id);assert.equal(far.triangles,reduced,id);
  assert.ok(near.meshes<=18&&far.meshes<=9,id);
  for(const level of [model.userData.near,model.userData.far]){
   level.traverse(o=>{
    if(o.isMesh){o.geometry.computeBoundingBox();assert.ok(!o.geometry.boundingBox.isEmpty(),id);
     assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite),id);
     assert.ok(o.material.roughness>=0&&o.material.roughness<=1,id);
     assert.ok(o.material.metalness>=0&&o.material.metalness<=1,id);
    }
   });
  }
  for(const angle of [0,.4,1.9,3.2]){
   animateAsset(model,angle);
   const key=id==='float'?'floatBeacon':id==='relay-tower'?'relayCrown':null;
   if(key){
    const a=model.userData.near.userData[key],b=model.userData.far.userData[key];
    assert.deepEqual(a.position.toArray(),b.position.toArray(),id);
    assert.deepEqual(a.rotation.toArray(),b.rotation.toArray(),id);
    assert.equal(a.rotation.y,angle*(id==='float'?1.2:1.4),id);
   }
  }
  disposeAsset(model);
 }
});
