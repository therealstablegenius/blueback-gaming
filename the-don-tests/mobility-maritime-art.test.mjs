import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET,createMobility,begin,stepMobility,useAux,supportStatus} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const cases={
 silt:{parts:['silt-hull','silt-open-deck','silt-console','silt-windscreen','silt-rescue-float','silt-rescue-bench','silt-left-rail','silt-right-rail'],standard:[492,5],survey:[]},
 puffer:{parts:['puffer-left-hull','puffer-right-hull','puffer-bridge','puffer-sensor-base','puffer-sensor-lens','puffer-left-stripe','puffer-right-stripe'],standard:[372,5],survey:['puffer-survey-head']},
 albatross:{parts:['albatross-hull','albatross-waterline','albatross-bridge','albatross-windscreen','albatross-clinic','albatross-cargo-pad','albatross-left-aid-stripe','albatross-right-aid-stripe','albatross-relief-emblem'],standard:[228,6],survey:[]}
};
const size=object=>new Box3().setFromObject(object).getSize(new Vector3());
const release=root=>{
 const resources=new Set();
 root.traverse(n=>{if(n.isMesh){resources.add(n.geometry);resources.add(n.material)}});
 for(const resource of resources)resource.dispose();
};

test('three maritime relief vessels retain their own named PBR silhouettes in both operation and locker LODs',()=>{
 const models={};
 try{
  for(const [id,cfg] of Object.entries(cases)){
   const craft=FLEET.find(v=>v.id===id),legacy=aircraft(craft),model=createVehicleLOD(craft),preview=createDisplayModel(id);
   models[id]=model;
   try{
    const standard=vehicleModelBudget(legacy);
    assert.deepEqual([standard.triangles,standard.meshes],cfg.standard,id+' standard Garden art');
    assert.equal(legacy.getObjectByName(cfg.parts[0]),undefined);
    const {high,low,budgets}=model.userData;
    assert.ok(budgets.detailed.triangles<=2200,id);
    assert.ok(budgets.reduced.triangles<=350&&budgets.reduced.triangles<budgets.detailed.triangles*.3,id);
    assert.ok(budgets.reduced.meshes<budgets.detailed.meshes,id);
    for(const [reduced,tier] of [[false,high],[true,low]]){
     for(const name of cfg.parts){
      const mesh=tier.getObjectByName(name);
      assert.ok(mesh?.isMesh,id+' missing '+name);
      assert.ok(mesh.material.isMeshStandardMaterial,name);
      assert.ok(size(mesh).toArray().every(v=>Number.isFinite(v)&&v>0),name);
     }
     assert.deepEqual(tier.userData.survey.map(n=>n.name),cfg.survey);
     preview.pose(.6,reduced);
     const display=reduced?preview.root.userData.low:preview.root.userData.high;
     for(const name of [...cfg.parts,...cfg.survey])assert.ok(display.getObjectByName(name),name+' locker reuse');
     assert.deepEqual(preview.budget(reduced),vehicleModelBudget(tier));
    }
    for(const time of [0,.4,1.8,.4,0]){
     animateVehicleLOD(model,time,time*10);
     for(let i=0;i<cfg.survey.length;i++){
      const a=high.userData.survey[i],b=low.userData.survey[i];
      assert.deepEqual(a.position.toArray(),b.position.toArray());
      assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
      assert.equal(a.rotation.y,Math.sin(time*1.4)*.55);
     }
     for(const tier of ['detailed','reduced']){
      assert.equal(setVehicleLOD(model,tier,0),tier);
      assert.equal(high.visible,tier==='detailed');assert.equal(low.visible,tier==='reduced');
     }
    }
   }finally{release(legacy);preview.dispose();}
  }
  for(const tier of ['high','low']){
   const s=models.silt.userData[tier],p=models.puffer.userData[tier],a=models.albatross.userData[tier];
   assert.ok(s.getObjectByName('silt-rescue-float').position.z>0,'aft rescue float');
   assert.ok(s.getObjectByName('silt-windscreen').position.z<0,'forward screen');
   assert.ok(p.getObjectByName('puffer-left-hull').position.x<0);
   assert.ok(p.getObjectByName('puffer-right-hull').position.x>0);
   assert.ok(size(p).x>size(s).x,'broad catamaran');
   assert.ok(size(a).z>size(s).z*1.5,'long relief ship');
   assert.ok(a.getObjectByName('albatross-bridge').position.z<0);
   assert.ok(a.getObjectByName('albatross-cargo-pad').position.z>0);
   assert.ok(a.getObjectByName('albatross-clinic').position.y>a.getObjectByName('albatross-hull').position.y);
  }
 }finally{for(const model of Object.values(models))release(model);}
});

test('maritime relief art preserves all 54 episode/role operation starts and the existing abstract support loop',()=>{
 for(const id of Object.keys(cases))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const state=begin(createMobility(id,role,episode));
  assert.equal(state.craft.id,id);assert.equal(state.role,role);assert.equal(state.episode,episode);
  assert.equal(state.gates.length,5);assert.equal(supportStatus(state).phase,'approach');
  const original={...state.player};
  assert.ok(useAux(state));assert.equal(useAux(state),false);
  stepMobility(state,.05,{x:.7,y:.6,power:.4});
  assert.ok(state.player.z<original.z&&state.player.x>original.x);assert.equal(state.player.y,original.y);
  assert.equal(state.auxUses,1);
 }
});
