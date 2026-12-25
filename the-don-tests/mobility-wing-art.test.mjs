import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const find=id=>FLEET.find(c=>c.id===id);
const bounds=root=>new Box3().setFromObject(root);
const size=root=>bounds(root).getSize(new Vector3());
const models={
 petal:{parts:['petal-hull','petal-seat','petal-left-wing','petal-right-wing','petal-left-tip','petal-right-tip'],standard:[204,4]},
 veil:{parts:['veil-hull','veil-canopy','veil-left-wing','veil-right-wing','veil-left-tail','veil-right-tail'],standard:[204,4]},
 drift:{parts:['drift-keel','drift-seat','drift-left-spar','drift-right-spar','drift-left-wing','drift-right-wing'],standard:[228,6]}
};

test('three winged personal craft retain distinct original volumetric art at both LODs and in the locker',()=>{
 const roots={};
 for(const [id,{parts,standard}] of Object.entries(models)){
  const craft=find(id), art=createVehicleLOD(craft), {high,low,budgets}=art.userData;
  roots[id]={high,low};
  const base=vehicleModelBudget(aircraft(craft));
  assert.deepEqual([base.triangles,base.meshes],standard,id+' legacy Garden');
  assert.ok(budgets.detailed.triangles<=3000 && budgets.reduced.triangles<=350,id+' budgets');
  assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.4,id+' LOD reduction');
  const preview=createDisplayModel(id);
  for(const [reduced,tier] of [[false,high],[true,low]]){
   for(const name of parts){
    const node=tier.getObjectByName(name);assert.ok(node,id+' missing '+name);
    const vol=size(node);assert.ok([vol.x,vol.y,vol.z].every(n=>Number.isFinite(n)&&n>0),name+' volume');
   }
   tier.traverse(node=>{if(node.isMesh)assert.ok(node.material.isMeshStandardMaterial,id+' PBR');});
   const a=bounds(tier.getObjectByName(id+'-left-wing')),b=bounds(tier.getObjectByName(id+'-right-wing'));
   assert.ok(Math.abs(a.min.x+b.max.x)<1e-6&&Math.abs(a.max.x+b.min.x)<1e-6,id+' mirror');
   assert.ok(a.max.x<0&&b.min.x>0,id+' distinct attached wing parts');
   preview.pose(.2,reduced);
   assert.deepEqual(preview.budget(reduced),vehicleModelBudget(tier));
   const displayed=reduced?preview.root.userData.low:preview.root.userData.high;
   for(const name of parts)assert.ok(displayed.getObjectByName(name),name+' in locker');
   assert.equal(setVehicleLOD(art,reduced?'reduced':'detailed',0),reduced?'reduced':'detailed');
   animateVehicleLOD(art,.2,1.5);assert.equal(tier.visible,true);
  }
  preview.dispose();
 }
 for(const tier of ['high','low']){
  const p=roots.petal[tier],v=roots.veil[tier],d=roots.drift[tier];
  assert.ok(size(v).x>size(p).x*1.3,'wide glider vs petal');
  assert.ok(size(d).y>size(p).y*1.3,'raised canopy vs petal');
  assert.ok(size(v.getObjectByName('veil-left-wing')).z<size(p.getObjectByName('petal-left-wing')).z,'glider wings are slender');
  assert.ok(bounds(d.getObjectByName('drift-left-wing')).min.y>bounds(d.getObjectByName('drift-seat')).max.y,'canopy raised above seat');
 }
});
