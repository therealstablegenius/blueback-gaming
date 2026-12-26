import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Vector3} from '../public/casino-floor/three.module.js';
import {FLEET,begin,createMobility,stepMobility,toggleMobilityPause} from '../public/the-don/mobility-core.js';
import {aircraft,animateVehicleLOD,createVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const cases={
 zephyr:{parts:['hull','canopy','left-wing','right-wing','left-tip','right-tip','left-tail','right-tail','left-crest','right-crest'],detail:[1408,14],reduced:[240,10]},
 aster:{parts:['hull','canopy','left-wing','right-wing','left-inlay','right-inlay','left-crest','right-crest'],detail:[1416,14],reduced:[224,8]},
 solstice:{parts:['hull','canopy','left-wing','right-wing','left-inlay','right-inlay','center-crest'],detail:[1368,12],reduced:[188,7]},
 cloudline:{parts:['hull','canopy','left-wing','right-wing','left-tip','right-tip','left-tail','right-tail','left-relief-band','right-relief-band','center-crest','cargo-inlay'],detail:[1468,19],reduced:[264,12]},
 kite:{parts:['hull','left-wing','right-wing','left-inlay','right-inlay','left-tip','right-tip','survey-housing','survey-face'],detail:[828,15],reduced:[172,9]}
};
const bounds=root=>new Box3().setFromObject(root);
const size=root=>bounds(root).getSize(new Vector3());
const counts=({triangles,meshes})=>[triangles,meshes];
function dispose(root){
 const resources=new Set();
 root.traverse(n=>{if(n.isMesh){resources.add(n.geometry);resources.add(n.material)}});
 for(const r of resources)r.dispose();
}
test('five fixed-wing designs have distinct original silhouettes and named canonical PBR parts within lower LOD triangle budgets',()=>{
 const models={};
 try{
  for(const [id,cfg] of Object.entries(cases)){
   const c=FLEET.find(f=>f.id===id),model=createVehicleLOD(c),legacy=aircraft(c),preview=createDisplayModel(id);
   models[id]=model;
   try{
    assert.deepEqual(counts(vehicleModelBudget(legacy)),[744,10],id+' original Garden');
    assert.equal(legacy.getObjectByName(id+'-hull'),undefined);
    const {high,low,budgets}=model.userData;
    // All five parent detailed/reduced meshes used 2616/328 triangles.
    assert.deepEqual(counts(budgets.detailed),cfg.detail,id);
    assert.deepEqual(counts(budgets.reduced),cfg.reduced,id);
    assert.ok(budgets.detailed.triangles<2616&&budgets.reduced.triangles<328,id);
    assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.4,id);
    for(const [reduced,tier] of [[false,high],[true,low]]){
     for(const suffix of cfg.parts){
      const n=tier.getObjectByName(id+'-'+suffix);
      assert.ok(n?.isMesh&&n.material.isMeshStandardMaterial,id+' '+suffix);
      assert.ok(size(n).toArray().every(x=>Number.isFinite(x)&&x>0),id+' '+suffix+' volume');
     }
     const a=bounds(tier.getObjectByName(id+'-left-wing')),b=bounds(tier.getObjectByName(id+'-right-wing'));
     assert.ok(Math.abs(a.min.x+b.max.x)<1e-6&&Math.abs(a.max.x+b.min.x)<1e-6,id+' symmetric decorative panels');
     assert.ok(a.max.x<0&&b.min.x>0,id+' side panels');
     const hull=tier.getObjectByName(id+'-hull');
     assert.ok(a.max.x>=bounds(hull).min.x&&b.min.x<=bounds(hull).max.x,id+' panels connect to hull');
     if(id==='kite')assert.equal(tier.getObjectByName(id+'-canopy'),undefined);
     else assert.ok(tier.getObjectByName(id+'-canopy').position.z<0);
     preview.pose(.45,reduced);
     const shown=reduced?preview.root.userData.low:preview.root.userData.high;
     for(const suffix of cfg.parts)assert.ok(shown.getObjectByName(id+'-'+suffix),id+' locker '+suffix);
     assert.deepEqual(preview.budget(reduced),vehicleModelBudget(tier));
     assert.equal(setVehicleLOD(model,reduced?'reduced':'detailed',0),reduced?'reduced':'detailed');
     assert.equal(tier.visible,true);
    }
    if(id==='kite'){
     for(const tier of [high,low])assert.deepEqual(tier.userData.survey.map(n=>n.name),['kite-survey-jewel']);
     for(const t of [0,.15,.7,1.2,.45,0]){
      animateVehicleLOD(model,t,t*12);
      const expected=Math.sin(t*1.4)*.55;
      assert.equal(high.userData.survey[0].rotation.y,expected);
      assert.equal(low.userData.survey[0].rotation.y,expected);
     }
    }else assert.equal(high.userData.survey.length+low.userData.survey.length,0);
   }finally{dispose(legacy);preview.dispose();}
  }
  for(const key of ['high','low']){
   const t=id=>models[id].userData[key],part=(id,suffix)=>t(id).getObjectByName(id+'-'+suffix);
   assert.ok(size(t('cloudline')).x>size(t('aster')).x*1.3,'broad airlift silhouette');
   assert.ok(size(part('cloudline','hull')).y>size(part('zephyr','hull')).y*1.6,'high relief cargo cabin');
   assert.ok(size(t('kite')).z<size(t('zephyr')).z*.65,'compact uncrewed survey silhouette');
   assert.ok(size(part('solstice','left-wing')).z>size(part('zephyr','left-wing')).z*1.5,'distinct delta silhouette');
   assert.ok(size(part('aster','hull')).x>size(part('zephyr','hull')).x*1.25,'broad wedge hull');
  }
 }finally{for(const root of Object.values(models))dispose(root);}
});
test('all five fixed-wing arcade craft retain both roles, nine chapter contexts, steering, auxiliary and pause',()=>{
 for(const id of Object.keys(cases))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(id,role,episode)),origin={...s.player};
  assert.equal(s.craft.id,id);assert.equal(s.role,role);assert.equal(s.episode,episode);
  stepMobility(s,.05,{x:.4,y:.2,power:.3,aux:true});
  assert.ok(s.player.x>origin.x&&s.player.y>origin.y&&s.player.z<origin.z,id);
  assert.equal(s.auxUses,1);assert.ok(s.auxCooldown>0);
  const before=[s.time,s.auxCooldown,s.gate,s.player.z];
  toggleMobilityPause(s);stepMobility(s,.05,{x:1,y:1,aux:true});
  assert.deepEqual([s.time,s.auxCooldown,s.gate,s.player.z],before);
  assert.equal(s.gates.length,5);
 }
});
