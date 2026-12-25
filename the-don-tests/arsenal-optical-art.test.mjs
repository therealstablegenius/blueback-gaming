import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';

const deployed=new URL('../public/casino-floor/three.module.js',import.meta.url);
const hook=registerHooks({resolve(specifier,context,nextResolve){
 if(specifier==='../casino-floor/three.module.js'&&!existsSync(deployed))return nextResolve('three',context);
 return nextResolve(specifier,context);
}});
const {createAssetModel,animateAsset,disposeAsset,modelTriangleBudget}=await import('../public/the-don/arsenal-models.js');
const {createDisplayModel}=await import('../public/the-don/arsenal-display-model.js');
const {frameDisplayModel}=await import('../public/the-don/arsenal-preview-frame.js');
hook.deregister();
const {Box3,Vector3}=existsSync(deployed)?await import(deployed.href):await import('three');
const {itemFor}=await import('../public/the-don/arsenal.js');

const designs={
 iris:{parts:['iris-cradle','iris-prism','iris-pointer'],key:'irisPointer',axis:'y',rate:1.35,charges:3,cooldown:8,shape:size=>size.y>size.x&&size.y>size.z},
 harbor:{parts:['harbor-frame','harbor-facet','harbor-emblem'],key:'harborEmblem',axis:'z',rate:.8,charges:2,cooldown:24,shape:size=>size.y>size.z*1.5&&size.x>size.z*1.5},
 glimpse:{parts:['glimpse-shell','glimpse-optic','glimpse-glyph'],key:'glimpseGlyph',axis:'z',rate:1.1,charges:3,cooldown:12,shape:size=>size.x>size.y*1.25}
};

test('original optical utilities keep distinctive volumetric PBR silhouettes and detail reduction',()=>{
 for(const [id,d] of Object.entries(designs)){
  const item=itemFor(id);assert.equal(item.ready,'utility');assert.equal(item.charges,d.charges);assert.equal(item.cooldown,d.cooldown);
  const model=createAssetModel(id),budget=modelTriangleBudget(model);
  assert.ok(budget.near.triangles<=1000&&budget.near.meshes<=20,id);
  assert.ok(budget.far.triangles<=300&&budget.far.triangles<budget.near.triangles&&budget.far.meshes<=12,id);
  for(const tier of ['near','far']){
   const root=model.userData[tier];
   for(const part of d.parts){
    const mesh=root.getObjectByName(part);assert.ok(mesh?.isMesh,id+' '+tier+' '+part);
    assert.ok(mesh.material.isMeshStandardMaterial);
    mesh.geometry.computeBoundingBox();
    const size=mesh.geometry.boundingBox.getSize(new Vector3());
    assert.ok(size.x>0&&size.y>0&&size.z>0,id+' volumetric '+part);
   }
   const size=new Box3().setFromObject(root).getSize(new Vector3());
   assert.ok(d.shape(size),id+' '+tier+' silhouette '+size.toArray());
  }
  for(const time of [0,.4,2.2,0]){
   animateAsset(model,time);
   const high=model.userData.near.userData[d.key],low=model.userData.far.userData[d.key];
   assert.ok(high&&low,id+' animation');
   assert.deepEqual(high.rotation.toArray(),low.rotation.toArray(),id);
   assert.deepEqual(high.position.toArray(),low.position.toArray(),id);
   assert.equal(high.rotation[d.axis],time*d.rate,id);
  }
  disposeAsset(model);
 }
});

test('all three optical utilities in the real locker adapter fit both detail tiers through eight turns',()=>{
 for(const id of Object.keys(designs)){
  const model=createDisplayModel(id);
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4,camera=frameDisplayModel(model,angle);
   for(const low of [false,true]){
    model.pose(angle,low);model.root.updateMatrixWorld(true);
    let count=0;
    model.root.traverseVisible(o=>{
     if(!o.isMesh)return;
     const positions=o.geometry.attributes.position,v=new Vector3();
     for(let j=0;j<positions.count;j++){
      v.fromBufferAttribute(positions,j).applyMatrix4(o.matrixWorld).project(camera);
      assert.ok(v.toArray().every(x=>Number.isFinite(x)&&Math.abs(x)<=1),id+' '+i+' '+low);count++;
     }
    });
    assert.ok(count>0,id);
   }
  }
  model.dispose();
 }
});
