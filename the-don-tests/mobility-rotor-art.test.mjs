import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET,createMobility,begin,stepMobility} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const cases={
 wren:{parts:['wren-cabin','wren-canopy','wren-tail','wren-fin','wren-left-runner','wren-right-runner','wren-left-rescue-stripe','wren-right-rescue-stripe'],rotors:['wren-lift-emblem'],standard:[408,8],detail:[1500,23],reduced:[236,11]},
 orchid:{parts:['orchid-cargo-cabin','orchid-canopy','orchid-aft-loading-panel','orchid-front-crown','orchid-aft-crown','orchid-left-sponson','orchid-right-sponson','orchid-left-cargo-stripe','orchid-right-cargo-stripe'],rotors:['orchid-front-lift-emblem','orchid-aft-lift-emblem'],standard:[420,9],detail:[1524,25],reduced:[260,13]}
};
const bounds=root=>new Box3().setFromObject(root);
const size=root=>bounds(root).getSize(new Vector3());
const budgetArray=({triangles,meshes})=>[triangles,meshes];
const dispose=root=>{
 const geometries=new Set(),materials=new Set();
 root.traverse(node=>{if(node.isMesh){geometries.add(node.geometry);materials.add(node.material)}});
 for(const geometry of geometries)geometry.dispose();
 for(const material of materials)material.dispose();
};

test('Wren rescue and Orchid cargo keep distinct original relief silhouettes in both tiers and canonical locker models',()=>{
 const models={};
 try{
  for(const [id,cfg] of Object.entries(cases)){
   const craft=FLEET.find(c=>c.id===id),model=createVehicleLOD(craft),legacy=aircraft(craft),preview=createDisplayModel(id);
   models[id]=model;
   try{
    assert.deepEqual(budgetArray(vehicleModelBudget(legacy)),cfg.standard,id+' unchanged Garden budget');
    assert.equal(legacy.getObjectByName(cfg.parts[0]),undefined,id+' original standard art untouched');
    const {high,low,budgets}=model.userData;
    assert.deepEqual(budgetArray(budgets.detailed),cfg.detail,id);
    assert.deepEqual(budgetArray(budgets.reduced),cfg.reduced,id);
    assert.ok(budgets.reduced.triangles<=350&&budgets.reduced.triangles<budgets.detailed.triangles*.4,id);
    for(const [reduced,tier] of [[false,high],[true,low]]){
     for(const name of cfg.parts){
      const node=tier.getObjectByName(name);
      assert.ok(node?.isMesh,id+' missing '+name);
      assert.ok(size(node).toArray().every(v=>Number.isFinite(v)&&v>0),name+' volume');
      assert.ok(node.material.isMeshStandardMaterial,name+' PBR');
     }
     const canopy=tier.getObjectByName(id+'-canopy');
     assert.ok(canopy.position.z<0,id+' forward canopy');
     assert.deepEqual(tier.userData.spin.map(n=>n.name),cfg.rotors);
     for(const rotor of tier.userData.spin)assert.ok(rotor.children.length===2,rotor.name);
     preview.pose(.5,reduced);
     const display=reduced?preview.root.userData.low:preview.root.userData.high;
     for(const name of [...cfg.parts,...cfg.rotors])assert.ok(display.getObjectByName(name),name+' canonical locker art');
     assert.deepEqual(preview.budget(reduced),vehicleModelBudget(tier));
    }
    for(const t of [0,.1,1.2,.3,0]){
     animateVehicleLOD(model,t,t*16);
     for(let i=0;i<high.userData.spin.length;i++){
      const a=high.userData.spin[i],b=low.userData.spin[i];
      assert.deepEqual(a.position.toArray(),b.position.toArray(),id);
      assert.deepEqual(a.rotation.toArray(),b.rotation.toArray(),id);
      assert.equal(a.rotation.y,t*9,id);
     }
     for(const quality of ['detailed','reduced']){
      assert.equal(setVehicleLOD(model,quality,0),quality);
      assert.equal(high.visible,quality==='detailed');
      assert.equal(low.visible,quality==='reduced');
     }
    }
   }finally{dispose(legacy);preview.dispose();}
  }
  for(const tier of ['high','low']){
   const w=models.wren.userData[tier],o=models.orchid.userData[tier];
   assert.ok(size(o).z>size(w).z*1.3,'long tandem delivery silhouette');
   assert.ok(size(o.getObjectByName('orchid-cargo-cabin')).x>size(w.getObjectByName('wren-cabin')).x*1.2,'broad cargo cabin');
   assert.ok(o.getObjectByName('orchid-front-lift-emblem').position.z<0);
   assert.ok(o.getObjectByName('orchid-aft-lift-emblem').position.z>0);
  }
 }finally{for(const model of Object.values(models))dispose(model);}
});

test('both relief aircraft enter all 9 episode contexts in both protagonist modes without changing the arcade operation',()=>{
 for(const id of Object.keys(cases))for(const role of ['ally','don'])for(let chapter=1;chapter<=9;chapter++){
  const state=begin(createMobility(id,role,chapter));
  assert.equal(state.role,role);assert.equal(state.episode,chapter);assert.equal(state.craft.id,id);
  const original={...state.player};
  stepMobility(state,.05,{x:.5,y:.2,power:.3,aux:true});
  assert.ok(state.player.z<original.z&&state.player.x>original.x&&state.player.y>original.y,id);
  assert.equal(state.auxUses,1);assert.equal(state.gates.length,5);
 }
});
