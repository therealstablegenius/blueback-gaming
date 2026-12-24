import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY} from '../public/the-don/arsenal.js';
import {FLEET} from '../public/the-don/mobility-core.js';
import {createVehicleLOD} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

test('all actual fleet display previews reuse operation geometry budgets and animated LODs, then release all resources exactly once',()=>{
 for(const c of FLEET){
  const preview=createDisplayModel(c.id),operation=createVehicleLOD(c);
  for(const [low,key] of [[false,'detailed'],[true,'reduced']]){
   assert.deepEqual(preview.budget(low),operation.userData.budgets[key],c.id);
   preview.pose(.4,low);
   assert.equal(preview.root.userData.level,key);
   assert.equal(preview.root.userData.high.visible,!low);
   assert.equal(preview.root.userData.low.visible,low);
  }
  const {high,low}=preview.root.userData;
  for(const k of ['spin','wheels','survey']){
   assert.equal(high.userData[k].length,low.userData[k].length,c.id);
   for(let i=0;i<high.userData[k].length;i++){
    assert.deepEqual(high.userData[k][i].rotation.toArray(),low.userData[k][i].rotation.toArray(),c.id);
   }
  }
  const resources=new Set();
  preview.root.traverse(n=>{if(n.geometry)resources.add(n.geometry);if(n.material)resources.add(n.material)});
  let released=0;for(const r of resources)r.addEventListener('dispose',()=>released++);
  preview.dispose();preview.dispose();
  assert.equal(released,resources.size,c.id);
  assert.equal(preview.root.children.length,0);
 }
});
test('all nine utility previews retain the prior asset model and all concepts and standard-issue equipment are previewable',()=>{
 for(const item of UTILITY){
  const preview=createDisplayModel(item.id);
  assert.ok(preview.root.isLOD,item.id);
  assert.ok(preview.budget(false).triangles>preview.budget(true).triangles,item.id);
  preview.pose(.5,true);assert.equal(preview.root.levels[1].object.visible,true);
  preview.pose(.5,false);assert.equal(preview.root.levels[0].object.visible,true);
  preview.dispose();preview.dispose();
 }
 const support=['veil-vest','dune-mask','medsling','float','relay-tower','storybox','field-grid','shelter','lightbridge','triage','trace-gloves','sable-kit','bridge-guard','caretaker','roadrunner','tideway','breakwater','bluehaven'];
 for(const a of ARSENAL.filter(x=>x.ready==='concept'||x.ready==='baseline')){
  const preview=createDisplayModel(a.id);
  if(support.includes(a.id)||['lumen-pulse','aegis-field'].includes(a.id)){
   assert.equal(a.ready,support.includes(a.id)?'concept':'baseline');assert.ok(preview.root.isLOD,a.id);
   assert.ok(preview.budget(false).triangles>preview.budget(true).triangles,a.id);
   preview.pose(.5,true);assert.equal(preview.root.levels[1].object.visible,true);
   const resources=new Set();preview.root.traverse(n=>{if(n.geometry)resources.add(n.geometry);if(n.material)resources.add(n.material)});
   let released=0;for(const r of resources)r.addEventListener('dispose',()=>released++);
   preview.dispose();preview.dispose();assert.equal(released,resources.size,a.id);
  }else assert.equal(preview,null,a.id);
 }
 assert.equal(createDisplayModel('not-a-craft'),null);
});
