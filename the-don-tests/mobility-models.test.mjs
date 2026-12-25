import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,setVehicleLOD,mobilityQuality,vehicleModelBudget,animateVehicleLOD} from '../public/the-don/mobility-render.js';

test('all 30 fictional vehicles have finite PBR geometry at both tiers and fewer reduced triangles/meshes',()=>{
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


test('cave-kart running gear and marine rotary housings animate at both tiers without changing the Garden display',()=>{
 const cases={dustkart:['wheels',4,'x'],shieldkart:['wheels',4,'x'],tideglide:['spin',2,'z'],deepwatch:['spin',1,'z']};
 for(const [id,[key,count,axis]] of Object.entries(cases)){
  const craft=FLEET.find(c=>c.id===id),model=createVehicleLOD(craft),{high,low,budgets}=model.userData;
  const standard=aircraft(craft);
  assert.equal(standard.userData[key].length,0,id+' standard Garden display');
  const originalBudget=vehicleModelBudget(standard);
  const expectedStandard={dustkart:[220,9],shieldkart:[232,10],tideglide:[792,7],deepwatch:[840,8]};
  // The original Garden mode remains independent of these operation meshes.
  // Assert its budget below against the captured parent geometry.
  assert.deepEqual([originalBudget.triangles,originalBudget.meshes],expectedStandard[id]);
  for(const tier of [high,low]){
   assert.equal(tier.userData[key].length,count,id);
   for(const part of tier.userData[key])assert.ok(part.children.length>=2,id+' visible rotor/hub');
  }
  assert.ok(budgets.reduced.triangles<=350,id);
  for(const [time,distance] of [[0,0],[.3,2],[1.1,8],[.3,2],[0,0]]){
   animateVehicleLOD(model,time,distance);
   for(let i=0;i<count;i++){
    const a=high.userData[key][i],b=low.userData[key][i];
    const wanted=key==='wheels'?-distance*2.2:time*9;
    assert.equal(a.rotation[axis],wanted,id);assert.equal(b.rotation[axis],wanted,id);
    for(const other of ['x','y','z'].filter(k=>k!==axis))assert.equal(a.rotation[other],0,id);
   }
   setVehicleLOD(model,'reduced',0);assert.equal(low.visible,true);
   setVehicleLOD(model,'detailed',0);assert.equal(high.visible,true);
  }
 }
});
