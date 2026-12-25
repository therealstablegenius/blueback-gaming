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
 echo:{parts:['echo-plinth','echo-shard','echo-orbit'],key:'echoOrbit',axis:'y',rate:1.25,charges:2,cooldown:18,effect:'decoy',shape:s=>s.y>=s.x*.85&&s.y>=s.z*.85},
 whisper:{parts:['whisper-bead','whisper-inlay','whisper-token'],key:'whisperToken',axis:'z',rate:.9,charges:3,cooldown:16,effect:'relay',shape:s=>s.x>s.y*1.35&&s.x>s.z*1.35},
 mender:{parts:['mender-shell','mender-lid','mender-leaf'],key:'menderLeaf',axis:'z',rate:1,charges:3,cooldown:20,effect:'heal',shape:s=>s.y>s.z*1.25&&s.x>s.z},
 lifeline:{parts:['lifeline-foot','lifeline-lamp','lifeline-arrow'],key:'lifelineArrow',axis:'y',rate:1.15,charges:3,cooldown:10,effect:'guide',shape:s=>s.y>s.x*1.15&&s.y>s.z*1.15}
};

test('four original support utilities retain named volumetric PBR identity in both LODs and unchanged balance',()=>{
 for(const [id,d] of Object.entries(designs)){
  const item=itemFor(id);assert.equal(item.ready,'utility');assert.equal(item.charges,d.charges);assert.equal(item.cooldown,d.cooldown);assert.equal(item.effect,d.effect);
  const model=createAssetModel(id);try{
   const {near,far}=modelTriangleBudget(model);
   assert.ok(near.triangles<=1500&&near.meshes<=20,id+JSON.stringify(near));
   assert.ok(far.triangles<=350&&far.triangles<near.triangles*.70&&far.meshes<=12&&near.meshes>=far.meshes,id+JSON.stringify(far));
   for(const tier of ['near','far']){
    const root=model.userData[tier];
    for(const part of d.parts){
     const node=root.getObjectByName(part);assert.ok(node?.isMesh,id+' '+tier+' '+part);
     assert.ok(node.material.isMeshStandardMaterial,id+' '+part);
     node.geometry.computeBoundingBox();
     const size=node.geometry.boundingBox.getSize(new Vector3());
     assert.ok(size.toArray().every(x=>Number.isFinite(x)&&x>0),id+' volumetric '+part);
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
  }finally{disposeAsset(model);}
 }
});

test('four support models fit the actual locker camera at eight angles for both detail tiers',()=>{
 for(const id of Object.keys(designs)){
  const model=createDisplayModel(id);try{
   for(let turn=0;turn<8;turn++){
    const angle=turn*Math.PI/4,camera=frameDisplayModel(model,angle);
    for(const low of [false,true]){
     model.pose(angle,low);model.root.updateMatrixWorld(true);
     let count=0;
     model.root.traverseVisible(node=>{
      if(!node.isMesh)return;
      for(let i=0;i<node.geometry.attributes.position.count;i++){
       const v=new Vector3().fromBufferAttribute(node.geometry.attributes.position,i).applyMatrix4(node.matrixWorld).project(camera);
       assert.ok(v.toArray().every(x=>Number.isFinite(x)&&Math.abs(x)<=1),id+' '+turn+' '+low);count++;
      }
     });
     assert.ok(count>0,id);
    }
   }
  }finally{model.dispose();}
 }
});
