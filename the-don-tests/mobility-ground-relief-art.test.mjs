import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET,begin,createMobility,stepMobility,supportStatus,useAux} from '../public/the-don/mobility-core.js';
import {aircraft,animateVehicleLOD,createVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const cases={
 cairn:{wheels:6,parts:['chassis','driver-cab','windscreen','escort-module','escort-roof','escort-emblem','escort-rear-band'],standard:[336,14],survey:[]},
 bastion:{wheels:4,parts:['chassis','driver-cab','cargo-deck','left-cargo-bay','right-cargo-bay','left-cargo-end','right-cargo-end','left-running-skirt','right-running-skirt'],standard:[280,14],survey:[]},
 apricot:{wheels:4,parts:['chassis','clinic-cabin','driver-cab','left-aid-stripe','right-aid-stripe','aid-crown','aid-door','aid-door-inlay'],standard:[268,13],survey:[]},
 stoneback:{wheels:4,parts:['chassis','engineer-cab','arm-upright','arm-reach','inspection-lamp','rear-tool-pod','left-running-skirt','right-running-skirt'],standard:[280,14],survey:['inspection-arm']},
 mosaic:{wheels:6,parts:['chassis','survey-deck','sensor-pivot','sensor-face','survey-stripe'],standard:[340,12],survey:['survey-head']}
};
const size=o=>new Box3().setFromObject(o).getSize(new Vector3());
function release(root){
 const resources=new Set();
 root.traverse(n=>{if(n.isMesh){resources.add(n.geometry);resources.add(n.material)}});
 for(const resource of resources)resource.dispose();
}

test('all five ground relief roles have distinct named PBR pieces in both shared operation and locker LODs',()=>{
 const models={};
 try{
  for(const [id,cfg] of Object.entries(cases)){
   const craft=FLEET.find(c=>c.id===id),legacy=aircraft(craft),model=createVehicleLOD(craft),display=createDisplayModel(id);
   models[id]=model;
   try{
    const original=vehicleModelBudget(legacy);
    assert.deepEqual([original.triangles,original.meshes],cfg.standard,id+' unchanged standard Garden art');
    assert.equal(legacy.getObjectByName(id+'-chassis'),undefined);
    const {high,low,budgets}=model.userData;
    assert.ok(budgets.detailed.triangles<=1500&&budgets.detailed.meshes<=32,id);
    assert.ok(budgets.reduced.triangles<=350&&budgets.reduced.meshes<=18&&budgets.reduced.triangles<budgets.detailed.triangles*.30,id);
    for(const [reduced,tier] of [[false,high],[true,low]]){
     for(const part of cfg.parts){
      const node=tier.getObjectByName(id+'-'+part);
      assert.ok(node?.isMesh&&node.material.isMeshStandardMaterial,id+' '+part);
      assert.ok(size(node).toArray().every(x=>Number.isFinite(x)&&x>0),part);
     }
     assert.equal(tier.userData.wheels.length,cfg.wheels);
     assert.deepEqual(tier.userData.survey.map(n=>n.name),cfg.survey.map(n=>id+'-'+n));
     display.pose(.4,reduced);
     const locker=reduced?display.root.userData.low:display.root.userData.high;
     for(const part of [...cfg.parts,...cfg.survey])assert.ok(locker.getObjectByName(id+'-'+part),id+' locker '+part);
     assert.deepEqual(display.budget(reduced),vehicleModelBudget(tier));
    }
    // Visible low-tier asymmetric inlays must remain in the tire's original
    // single draw: a finite vertex-color attribute, without a second mesh.
    for(let i=0;i<cfg.wheels;i++){
     const w=low.userData.wheels[i],tire=w.getObjectByName(id+'-tire-'+i);
     assert.equal(w.children.length,1,id+' single reduced wheel draw');
     assert.ok(tire.material.vertexColors);
     const color=tire.geometry.attributes.color;
     assert.equal(color.count,tire.geometry.attributes.position.count);
     assert.ok(color.array.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
     const unique=new Set(Array.from({length:color.count},(_,i)=>[color.getX(i),color.getY(i),color.getZ(i)].join(',')));
     assert.ok(unique.size>=2,id+' visible inlay');
    }
    // Track carrier/engineering skirts cannot occlude the outboard wheel
    // inlay. Preserve a visible strip on each side of the reduced tire.
    if(cfg.parts.includes('left-running-skirt')){
     low.updateMatrixWorld(true);
     for(const wheel of low.userData.wheels){
      const side=wheel.position.x<0?'left':'right',sign=Math.sign(wheel.position.x);
      const skirt=low.getObjectByName(id+'-'+side+'-running-skirt');
      const tire=wheel.children[0],wheelBounds=new Box3().setFromObject(tire),skirtBounds=new Box3().setFromObject(skirt);
      assert.ok(sign<0?wheelBounds.min.x<skirtBounds.min.x:wheelBounds.max.x>skirtBounds.max.x,id+' exposed wheel face');
     }
    }
    for(const [time,distance] of [[0,0],[.4,3],[1.9,11],[0,0]]){
     animateVehicleLOD(model,time,distance);
     for(let i=0;i<cfg.wheels;i++){
      const a=high.userData.wheels[i],b=low.userData.wheels[i];
      assert.deepEqual(a.position.toArray(),b.position.toArray());
      assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
      assert.equal(a.rotation.x,-distance*2.2);
     }
     for(let i=0;i<cfg.survey.length;i++){
      const a=high.userData.survey[i],b=low.userData.survey[i];
      assert.deepEqual(a.position.toArray(),b.position.toArray());
      assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
      assert.equal(id==='stoneback'?a.rotation.x:a.rotation.y,id==='stoneback'?Math.sin(time*1.2)*.12:Math.sin(time*1.4)*.55);
     }
     for(const [mode,active] of [['detailed',high],['reduced',low]]){assert.equal(setVehicleLOD(model,mode,0),mode);assert.ok(active.visible);}
    }
   }finally{release(legacy);display.dispose();}
  }
  for(const tier of ['high','low']){
   const cairn=models.cairn.userData[tier],bastion=models.bastion.userData[tier],apricot=models.apricot.userData[tier],stoneback=models.stoneback.userData[tier],mosaic=models.mosaic.userData[tier];
   assert.ok(size(mosaic).z<size(cairn).z*.8,'compact uncrewed crawler');
   assert.ok(size(apricot).y>size(cairn).y,'raised clinic silhouette');
   assert.ok(bastion.getObjectByName('bastion-left-cargo-bay').position.x<0);
   assert.ok(bastion.getObjectByName('bastion-right-cargo-bay').position.x>0);
   assert.ok(apricot.getObjectByName('apricot-aid-door').position.z>0);
   assert.ok(stoneback.getObjectByName('stoneback-inspection-arm').position.z<0);
  }
 }finally{for(const model of Object.values(models))release(model);}
});

test('ground relief art leaves all 90 chapter and role course starts and abstract support mechanics intact',()=>{
 for(const id of Object.keys(cases))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const state=begin(createMobility(id,role,episode));
  assert.equal(state.craft.id,id);assert.equal(state.role,role);assert.equal(state.episode,episode);assert.equal(state.gates.length,5);
  assert.equal(supportStatus(state).phase,'approach');
  const original={...state.player};
  assert.ok(useAux(state));assert.equal(useAux(state),false);
  stepMobility(state,.05,{x:.7,y:.6,power:.4});
  assert.ok(state.player.z<original.z&&state.player.x>original.x);assert.equal(state.player.y,original.y);
  assert.equal(state.auxUses,1);
 }
});
