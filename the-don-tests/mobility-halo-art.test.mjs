import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const find=id=>FLEET.find(c=>c.id===id);
const bounds=root=>new Box3().setFromObject(root);
const extent=root=>bounds(root).getSize(new Vector3());
const cases={
 arc:{parts:['arc-capsule','arc-canopy','arc-halo','arc-halo-insert','arc-left-brace','arc-right-brace'],spins:['arc-halo-insert'],axis:'z',standard:[960,8]},
 mistral:{parts:['mistral-deck','mistral-seat','mistral-left-ring','mistral-right-ring','mistral-left-insert','mistral-right-insert','mistral-left-bridge','mistral-right-bridge'],spins:['mistral-left-insert','mistral-right-insert'],axis:'y',standard:[960,8]},
 lumen:{parts:['lumen-ring','lumen-keel','lumen-seat','lumen-lantern','lumen-insert'],spins:['lumen-insert'],axis:'y',standard:[648,5]}
};

test('three halo and lift flyers preserve original distinct PBR identities in operation and catalog, with Garden standard unchanged',()=>{
 const roots={};
 for(const [id,{parts,standard}] of Object.entries(cases)){
  const c=find(id),model=createVehicleLOD(c),{high,low,budgets}=model.userData,preview=createDisplayModel(id);
  roots[id]={high,low};
  const old=vehicleModelBudget(aircraft(c));
  assert.deepEqual([old.triangles,old.meshes],standard,id+' standard Garden');
  for(const [tier,lower] of [[high,false],[low,true]]){
   for(const name of parts){
    const node=tier.getObjectByName(name);assert.ok(node,id+' missing '+name);
    const s=extent(node);assert.ok([s.x,s.y,s.z].every(n=>Number.isFinite(n)&&n>0),name+' volumetric');
   }
   tier.traverse(node=>{if(node.isMesh)assert.ok(node.material.isMeshStandardMaterial,id+' PBR');});
   preview.pose(.31,lower);
   const displayed=lower?preview.root.userData.low:preview.root.userData.high;
   for(const name of parts)assert.ok(displayed.getObjectByName(name),name+' catalog identity');
   assert.deepEqual(preview.budget(lower),vehicleModelBudget(tier));
   assert.equal(setVehicleLOD(model,lower?'reduced':'detailed',0),lower?'reduced':'detailed');
   assert.equal(tier.visible,true);
  }
  assert.ok(budgets.detailed.triangles<=3000 && budgets.reduced.triangles<=350,id);
  assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.4,id+' LOD reduction');
  assert.ok(budgets.reduced.meshes<budgets.detailed.meshes,id+' mesh reduction');
  preview.dispose();
 }
 for(const tier of ['high','low']){
  const arc=roots.arc[tier],mistral=roots.mistral[tier],lumen=roots.lumen[tier];
  const halo=extent(arc.getObjectByName('arc-halo')),ring=extent(lumen.getObjectByName('lumen-ring'));
  assert.ok(halo.y>halo.z*3,'Arc upright halo');
  assert.ok(ring.z>ring.y*3,'Lumen horizontal annulus');
  const left=bounds(mistral.getObjectByName('mistral-left-ring')),right=bounds(mistral.getObjectByName('mistral-right-ring'));
  assert.ok(left.max.x<0 && right.min.x>0,'separate paired lift-ring silhouettes');
  assert.ok(Math.abs(left.min.x+right.max.x)<1e-6&&Math.abs(left.max.x+right.min.x)<1e-6,'mirrored rings');
  assert.ok(extent(mistral).x>extent(arc).x*1.7,'Mistral broader than pod');
  assert.ok(extent(arc).y>extent(lumen).y*1.30,'Arc taller than ring deck');
 }
});

test('decorative halo inserts use shared game-clock animation and both LODs reset identically',()=>{
 for(const [id,{axis,spins}] of Object.entries(cases)){
  const model=createVehicleLOD(find(id));
  for(const tier of [model.userData.high,model.userData.low]){
   assert.deepEqual(tier.userData.spin.map(n=>n.name),spins,id+' original art pivots');
   assert.ok(tier.userData.spin.every(n=>(n.userData.spinAxis||'y')===axis));
  }
  for(const time of [0,.17,1.2,.17,0]){
   animateVehicleLOD(model,time,0);
   for(const tier of [model.userData.high,model.userData.low])for(const node of tier.userData.spin){
    assert.equal(node.rotation[axis],time*9,id);
    for(const other of ['x','y','z'].filter(k=>k!==axis))assert.equal(node.rotation[other],0,id);
   }
  }
 }
});
