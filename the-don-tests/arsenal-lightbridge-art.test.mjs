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
const {Box3,Vector3,Raycaster}=existsSync(deployed)?await import(deployed.href):await import('three');
const {itemFor,ARSENAL,UTILITY}=await import('../public/the-don/arsenal.js');

test('Lightbridge is original inspection-only art with sculpted panels and visible luminous identity at both detail tiers',()=>{
 const item=itemFor('lightbridge');assert.equal(item.ready,'concept');assert.equal(item.effect,undefined);assert.equal(item.charges,undefined);assert.equal(item.cooldown,undefined);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,18);assert.equal(ARSENAL.filter(x=>x.ready==='concept').length,5);
 const model=createAssetModel(item.id);
 try{
  const {near,far}=modelTriangleBudget(model);
  assert.ok(near.triangles<=850&&near.meshes<=25);
  assert.ok(far.triangles<=350&&far.meshes<=18&&far.triangles<near.triangles*.8);
  const ray=new Raycaster(),sizes=[];
  for(const tier of ['near','far']){
   const root=model.userData[tier];root.updateMatrixWorld(true);
   for(let i=0;i<3;i++){
    for(const name of ['lightbridge-shell-','lightbridge-inset-','lightbridge-leaf-']){
     const part=root.getObjectByName(name+i);assert.ok(part?.isMesh,name+i+' '+tier);
     assert.equal(part.material.isMeshStandardMaterial,true);
    }
    // Verify each leaf symbol is actually exposed on top of the inset, not hidden by the shell.
    ray.set(new Vector3(0,3,(i-1)*.76),new Vector3(0,-1,0));
    const visible=ray.intersectObject(root,true)[0];
    assert.equal(visible?.object.name,'lightbridge-leaf-'+i);
    assert.ok(visible.object.material.emissiveIntensity>0);
   }
   for(const name of ['lightbridge-port','lightbridge-starboard','lightbridge-status'])assert.ok(root.getObjectByName(name),tier+' '+name);
   root.traverse(node=>{if(node.isMesh){assert.ok(node.material.isMeshStandardMaterial);assert.equal(node.material.map,null);assert.equal(node.material.normalMap,null);}});
   sizes.push(new Box3().setFromObject(root).getSize(new Vector3()));
   assert.ok(sizes.at(-1).z>sizes.at(-1).x*1.8&&sizes.at(-1).x>sizes.at(-1).y*1.4);
  }
  for(const axis of ['x','y','z'])assert.ok(Math.abs(sizes[0][axis]-sizes[1][axis])/sizes[0][axis]<.12,axis);
  for(const time of [0,.4,1.9,3.2,0]){
   animateAsset(model,time);
   const [a,b]=['near','far'].map(t=>model.userData[t].userData.lightbridgePulse);
   assert.deepEqual(a.position.toArray(),b.position.toArray());
   assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
   assert.equal(a.position.z,.48*Math.sin(time*1.4));
   assert.equal(a.rotation.y,time*1.1);
  }
 }finally{disposeAsset(model);}
});

test('Lightbridge uses the unchanged locker adapter and actual fitted camera at eight angles for both tiers',()=>{
 const model=createDisplayModel('lightbridge');
 try{
  for(let turn=0;turn<8;turn++){
   const angle=turn*Math.PI/4,camera=frameDisplayModel(model,angle);
   for(const low of [false,true]){
    model.pose(angle,low);model.root.updateMatrixWorld(true);let count=0;
    model.root.traverseVisible(node=>{
     if(!node.isMesh)return;
     for(let i=0;i<node.geometry.attributes.position.count;i++){
      const v=new Vector3().fromBufferAttribute(node.geometry.attributes.position,i).applyMatrix4(node.matrixWorld).project(camera);
      assert.ok(v.toArray().every(x=>Number.isFinite(x)&&Math.abs(x)<=1),'turn '+turn+' low '+low);count++;
     }
    });assert.ok(count>0);
   }
  }
 }finally{model.dispose();}
});
