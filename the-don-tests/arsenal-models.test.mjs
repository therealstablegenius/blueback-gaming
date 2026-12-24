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
 assert.equal(MODEL_IDS.length,14);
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
