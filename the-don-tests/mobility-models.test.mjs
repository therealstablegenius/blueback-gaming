import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,setVehicleLOD,mobilityQuality,vehicleModelBudget} from '../public/the-don/mobility-render.js';

test('all 29 fictional vehicles have finite PBR geometry at both tiers and fewer reduced triangles/meshes',()=>{
 for(const c of FLEET){
  const model=createVehicleLOD(c),{high,low,budgets}=model.userData;
  for(const level of [high,low]){
   let count=0;
   level.traverse(o=>{
    if(!o.isMesh)return;count++;
    assert.ok(o.material.isMeshStandardMaterial,c.id);
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),c.id);
   });
   assert.ok(count>0,c.id);
  }
  assert.ok(budgets.detailed.triangles<=3000,c.id);
  assert.ok(budgets.reduced.triangles<=350,c.id);
  assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.4,c.id);
  assert.ok(budgets.reduced.meshes<budgets.detailed.meshes,c.id);
  assert.equal(high.userData.spin.length,low.userData.spin.length,c.id);
  // Original standard model is still usable by the Garden renderer.
  assert.ok(vehicleModelBudget(aircraft(c)).triangles>0,c.id);
  console.log(c.id,JSON.stringify(budgets));
 }
});
test('auto detail uses hysteresis, explicit detail overrides it, precisely one LOD visible',()=>{
 const model=createVehicleLOD(FLEET[0]),{high,low}=model.userData;
 for(const [mode,distance,want] of [['auto',40,'detailed'],['auto',45,'reduced'],['auto',40,'reduced'],['auto',35,'detailed'],['reduced',0,'reduced'],['detailed',999,'detailed']]){
  assert.equal(setVehicleLOD(model,mode,distance),want);
  assert.equal(high.visible,want==='detailed');assert.equal(low.visible,want==='reduced');
 }
});
test('mobile auto lowers rendering cost; override is bounded and invalid preferences recover',()=>{
 assert.deepEqual(mobilityQuality('auto',true,3),{preference:'auto',tier:'reduced',pixelRatio:1});
 assert.deepEqual(mobilityQuality('auto',false,2),{preference:'auto',tier:'auto',pixelRatio:1.4});
 assert.deepEqual(mobilityQuality('detailed',true,2),{preference:'detailed',tier:'detailed',pixelRatio:1.4});
 assert.deepEqual(mobilityQuality('reduced',false,2),{preference:'reduced',tier:'reduced',pixelRatio:1});
 assert.deepEqual(mobilityQuality('invalid',false,NaN),{preference:'auto',tier:'auto',pixelRatio:1});
});

