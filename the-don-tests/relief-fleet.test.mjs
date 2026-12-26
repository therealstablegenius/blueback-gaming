import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,createMobility,begin,stepMobility,useAux,auxiliaryName,reliefInfo} from '../public/the-don/mobility-core.js';
import {ARSENAL,UTILITY} from '../public/the-don/arsenal.js';
import {createVehicleLOD,animateVehicleLOD,setVehicleLOD} from '../public/the-don/mobility-render.js';
const ids=['cairn','bastion','apricot','stoneback','mosaic','silt','puffer','albatross','bluehaven','roadrunner','breakwater','tideway'];
test('relief fleet work roles and catalog readiness agree; all 9 campaign cave sectors remain unchanged',()=>{
 assert.equal(ARSENAL.filter(a=>a.ready==='vehicle').length,FLEET.length);
 assert.equal(UTILITY.length,17);
 const selectable=new Set(FLEET.map(c=>c.id));
 for(const a of ARSENAL.filter(a=>a.ready==='vehicle'))assert.ok(selectable.has(a.id),a.id);
 for(const id of ids)for(let episode=1;episode<10;episode++)for(const role of ['don','ally']){
  const s=begin(createMobility(id,role,episode)),y=s.player.y;
  assert.equal(s.episode,episode);assert.equal(s.cave,null);
  assert.ok(reliefInfo(id)[1]);assert.equal(auxiliaryName(s),reliefInfo(id)[0]);
  assert.ok(useAux(s));assert.equal(useAux(s),false);assert.equal(s.energy,90);
  stepMobility(s,.06,{x:1,y:1,power:1});
  assert.equal(s.player.y,y,id);assert.ok(s.player.x>0);
  assert.ok(s.player.z<0);assert.ok(s.energy<100);
 }
});
test('wheel and inspection animations keep matching poses across both PBR geometry tiers',()=>{
 for(const id of ids){
  const model=createVehicleLOD(FLEET.find(c=>c.id===id)),{high,low,budgets}=model.userData;
  animateVehicleLOD(model,1.4,10);
  assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.3,id);
  for(const key of ['wheels','survey']){
   assert.equal(high.userData[key].length,low.userData[key].length,id);
   for(let i=0;i<high.userData[key].length;i++){
    assert.deepEqual(high.userData[key][i].rotation.toArray(),low.userData[key][i].rotation.toArray(),id);
    assert.ok(high.userData[key][i].rotation.x||high.userData[key][i].rotation.y,id);
   }
  }
  setVehicleLOD(model,'reduced',0);assert.equal(low.visible,true);
  setVehicleLOD(model,'detailed',0);assert.equal(high.visible,true);
 }
});

