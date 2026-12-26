import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET,CAVES,begin,createMobility,stepMobility,toggleMobilityPause} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const cases={
 dustkart:{parts:['chassis','nose','seat-base','seat-back','nose-lantern','left-rail','right-rail'],standard:[220,9],parent:[784,20,204,13],detailed:[628,25],reduced:[236,15]},
 shieldkart:{parts:['chassis','canopy','windshield','rear-relief-panel','roof-lantern','left-guard','right-guard'],standard:[232,10],parent:[796,21,216,14],detailed:[632,25],reduced:[240,15]}
};
const size=o=>new Box3().setFromObject(o).getSize(new Vector3());
const counts=({triangles,meshes})=>[triangles,meshes];
function dispose(root){
 const resources=new Set();root.traverse(n=>{if(n.isMesh){resources.add(n.geometry);resources.add(n.material)}});
 for(const resource of resources)resource.dispose();
}
test('cave transport silhouettes keep both role-specific PBR tiers in one locker/operation model factory',()=>{
 const heights={};
 for(const [id,cfg] of Object.entries(cases)){
  const craft=FLEET.find(c=>c.id===id),legacy=aircraft(craft),root=createVehicleLOD(craft),display=createDisplayModel(id);
  try{
   assert.deepEqual(counts(vehicleModelBudget(legacy)),cfg.standard,id+' unchanged standard');
   assert.equal(legacy.getObjectByName(id+'-chassis'),undefined);
   const {high,low,budgets}=root.userData;
   assert.deepEqual(counts(budgets.detailed),cfg.detailed,id);
   assert.deepEqual(counts(budgets.reduced),cfg.reduced,id);
   assert.ok(budgets.detailed.triangles<cfg.parent[0]&&budgets.reduced.triangles<350&&budgets.reduced.meshes<=18,id);
   assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.4,id);
   heights[id]=[];
   for(const [reduced,tier] of [[false,high],[true,low]]){
    heights[id].push(size(tier).y);
    for(const suffix of cfg.parts){
     const n=tier.getObjectByName(id+'-'+suffix);
     assert.ok(n?.isMesh&&n.material.isMeshStandardMaterial,id+' '+suffix);
     assert.ok(size(n).toArray().every(x=>Number.isFinite(x)&&x>0),id+' valid volume');
    }
    assert.equal(!!tier.getObjectByName(id+'-canopy'),id==='shieldkart');
    assert.equal(!!tier.getObjectByName(id+'-seat-back'),id==='dustkart');
    if(id==='dustkart')for(const side of ['left','right']){
     const rail=tier.getObjectByName(id+'-'+side+'-rail'),chassis=tier.getObjectByName(id+'-chassis');
     assert.ok(new Box3().setFromObject(rail).intersectsBox(new Box3().setFromObject(chassis)),side+' rail meets chassis');
    }
    assert.equal(tier.userData.wheels.length,4);
    for(const side of ['left','right'])for(const end of ['front','rear']){
     const name=id+'-'+side+'-'+end,w=tier.getObjectByName(name+'-wheel'),t=w.getObjectByName(name+'-tire'),mark=w.getObjectByName(name+'-inlay');
     assert.ok(tier.userData.wheels.includes(w)&&t?.isMesh&&mark?.isMesh);
     const sign=side==='left'?-1:1;
     assert.ok(w.position.x*sign>0&&w.position.z*(end==='front'?-1:1)>0);
     assert.ok(mark.position.x*sign>.16&&mark.position.y>0,'visible outboard mark');
     assert.equal(w.children.length,reduced?2:3);
     const face=reduced?t:w.getObjectByName(name+'-hub');
     assert.ok(new Box3().setFromObject(mark).intersectsBox(new Box3().setFromObject(face)),name+' mark contacts wheel face');
    }
    display.pose(.7,reduced);
    const shown=reduced?display.root.userData.low:display.root.userData.high;
    assert.deepEqual(display.budget(reduced),vehicleModelBudget(tier));
    for(const suffix of cfg.parts)assert.ok(shown.getObjectByName(id+'-'+suffix),id+' shared preview');
    setVehicleLOD(root,reduced?'reduced':'detailed',0);assert.ok(tier.visible);
   }
   for(const [time,distance] of [[0,0],[.2,2],[1.1,18],[.2,2],[0,0]]){
    animateVehicleLOD(root,time,distance);
    for(let i=0;i<4;i++){
     const a=high.userData.wheels[i],b=low.userData.wheels[i];
     assert.deepEqual(a.position.toArray(),b.position.toArray());
     assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
     assert.equal(a.rotation.x,-distance*2.2);
    }
   }
  }finally{dispose(legacy);dispose(root);display.dispose();}
 }
 for(let i=0;i<2;i++)assert.ok(heights.shieldkart[i]>heights.dustkart[i]*1.15,'protected silhouette is taller');
});
test('both cave transports preserve all nine original chapter contexts, both roles, auxiliary and pause',()=>{
 for(const id of Object.keys(cases))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(id,role,episode)),origin={...s.player};
  assert.equal(s.craft.id,id);assert.equal(s.role,role);assert.equal(s.episode,episode);assert.equal(s.cave,CAVES[episode-1]);assert.equal(s.gates.length,5);
  stepMobility(s,.05,{x:.4,y:.2,power:.3,aux:true});
  assert.ok(s.player.x>origin.x&&s.player.z<origin.z);assert.equal(s.player.y,origin.y);
  assert.equal(s.auxUses,1);assert.ok(s.auxCooldown>0);
  const before=[s.time,s.auxCooldown,s.gate,s.player.z];
  toggleMobilityPause(s);stepMobility(s,.05,{x:1,y:1,aux:true});assert.deepEqual([s.time,s.auxCooldown,s.gate,s.player.z],before);
 }
});
