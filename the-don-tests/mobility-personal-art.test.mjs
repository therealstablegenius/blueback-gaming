import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const find=id=>FLEET.find(c=>c.id===id);
const parts={
 spark:['spark-spine','spark-saddle','spark-grip','spark-left-fairing','spark-right-fairing'],
 humming:['humming-deck','humming-left-ring','humming-right-ring','humming-left-insert','humming-right-insert'],
 lark:['lark-seat','lark-front-pod','lark-left-pod','lark-right-pod'],
 comet:['comet-shell','comet-canopy','comet-left-skid','comet-right-skid']
};
const standard={spark:[540,6],humming:[552,7],lark:[708,7],comet:[540,6]};
const size=root=>new Box3().setFromObject(root).getSize(new Vector3());

test('four personal flyers have unique original silhouettes in both operation tiers and the locker',()=>{
 const roots=new Map();
 for(const [id,names] of Object.entries(parts)){
  const c=find(id),root=createVehicleLOD(c),{high,low,budgets}=root.userData;
  roots.set(id,{high,low});
  const st=vehicleModelBudget(aircraft(c));assert.deepEqual([st.triangles,st.meshes],standard[id],id+' original Garden display');
  for(const tier of [high,low]){
   for(const name of names){
    const node=tier.getObjectByName(name);
    assert.ok(node,id+' missing '+name);
    const extent=size(node);assert.ok(extent.x>0&&extent.y>0&&extent.z>0,name+' has volume');
   }
   for(const other of Object.keys(parts).filter(x=>x!==id))for(const name of parts[other])assert.equal(tier.getObjectByName(name),undefined);
  }
  assert.ok(budgets.detailed.triangles<=3000&&budgets.reduced.triangles<=350,id);
  assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.4,id);
  const preview=createDisplayModel(id);assert.ok(preview);
  for(const [lower,tier] of [[false,high],[true,low]]){
   preview.pose(.25,lower);
   assert.deepEqual(preview.budget(lower),vehicleModelBudget(tier));
   const displayed=lower?preview.root.userData.low:preview.root.userData.high;
   for(const name of names)assert.ok(displayed.getObjectByName(name));
  }
  preview.dispose();
 }
 for(const tier of ['high','low']){
  const spark=roots.get('spark')[tier],comet=roots.get('comet')[tier],board=roots.get('humming')[tier],lark=roots.get('lark')[tier];
  assert.ok(size(spark).y>size(comet).y*1.35,'upright bike vs low sled');
  assert.ok(size(comet).z>size(spark).z*1.1,'long sled silhouette');
  assert.ok(size(board).x>size(spark).x*1.35,'wide board ring silhouette');
  assert.ok(lark.getObjectByName('lark-front-pod').position.z<lark.getObjectByName('lark-left-pod').position.z);
  assert.equal(lark.getObjectByName('lark-left-pod').position.x,-lark.getObjectByName('lark-right-pod').position.x);
 }
});
test('Humming decorative inserts animate deterministically in both tiers without affecting Garden or other craft',()=>{
 const c=find('humming'),root=createVehicleLOD(c),{high,low}=root.userData;
 assert.equal(aircraft(c).userData.spin.length,0);
 for(const id of ['spark','comet','lark'])assert.equal(createVehicleLOD(find(id)).userData.high.userData.spin.length,0);
 for(const tier of [high,low]){
  assert.equal(tier.userData.spin.length,2);
  assert.deepEqual(tier.userData.spin.map(x=>x.name),['humming-left-insert','humming-right-insert']);
 }
 for(const time of [0,.17,1.3,.17,0]){
  animateVehicleLOD(root,time,0);
  for(const tier of [high,low])for(const rotor of tier.userData.spin){
   assert.equal(rotor.rotation.y,time*9);assert.equal(rotor.rotation.x,0);assert.equal(rotor.rotation.z,0);
  }
  assert.equal(setVehicleLOD(root,'reduced',0),'reduced');
  assert.equal(setVehicleLOD(root,'detailed',0),'detailed');
 }
});
