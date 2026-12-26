// Roadrunner is an original fictional observation asset, never a real-world
// surveillance or reconnaissance system. Native CPU tests, no GPU assertion.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {FLEET,CAVES,createMobility,begin,stepMobility,useAux,supportStatus,toggleMobilityPause,mobilitySnapshot,auxiliaryName,reliefInfo,mobilityDebrief,replayMobility} from '../public/the-don/mobility-core.js';
import {ARSENAL,itemFor,validUtility,catalogMatches,vehicleOperationHref} from '../public/the-don/arsenal.js';
import {createVehicleLOD,animateVehicleLOD,setVehicleLOD,MobilityRenderer} from '../public/the-don/mobility-render.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';
import {orderedFleet} from '../public/the-don/mobility-hangar.js';
import {recordMobility,readGarden} from '../public/the-don/garden-profile.js';

test('Roadrunner promotes exactly one original Land entry to an environmental support course, accessible in every role and episode',()=>{
 const id='roadrunner',item=itemFor(id),craft=FLEET.find(c=>c.id===id);
 assert.deepEqual([item.ready,item.domain,item.name],['vehicle','Land','Roadrunner Survey Rover']);
 assert.deepEqual([craft.kind,craft.station],['ground','driver station']);
 assert.equal(FLEET.length,33);assert.equal(CAVES.length,9);assert.equal(ARSENAL.length,58);
 assert.equal(ARSENAL.filter(a=>a.id===id).length,1);
 assert.equal(validUtility(id),false);assert.ok(catalogMatches(item,'vehicle','roadrunner','Land'));
 assert.equal(catalogMatches(item,'prototype','','Land'),false);
 for(const kind of ['ground','relief'])assert.equal(orderedFleet({kind}).filter(c=>c.id===id).length,1);
 assert.equal(orderedFleet({embedded:true}).some(c=>c.id===id),false);
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(id,role,episode));
  assert.equal(vehicleOperationHref(id,role,episode),'./mobility.html?vehicle=roadrunner&role='+role+'&episode='+episode);
  assert.deepEqual([s.role,s.episode,s.cave,auxiliaryName(s),reliefInfo(id)[2]],[role,episode,null,'Survey signal','Environment reports']);
  const y=s.player.y;
  toggleMobilityPause(s);const paused=mobilitySnapshot(s);
  assert.equal(useAux(s),false);stepMobility(s,.06,{x:1,y:1,power:1,aux:true});assert.deepEqual(mobilitySnapshot(s),paused);
  toggleMobilityPause(s);
  for(let n=0;n<5000&&s.status==='playing';n++){
   const gate=s.gates[s.gate];
   if(supportStatus(s).phase==='ready')assert.ok(useAux(s));
   stepMobility(s,.06,{x:Math.max(-1,Math.min(1,(gate.x-s.player.x)/5)),y:1,power:1});
   assert.equal(s.player.y,y);
  }
  assert.equal(s.status,'complete');assert.equal(s.cleared,5);assert.equal(s.support.completed,5);assert.equal(s.auxUses,5);
  assert.equal(mobilityDebrief(s).rows.filter(r=>r.support==='Support credited').length,5);
  const bag=new Map(),storage={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
  recordMobility(storage,id,s.cleared,s.support.completed);assert.equal(readGarden(storage).support[id],5);
  const replay=replayMobility(s);assert.deepEqual([replay.state.craft.id,replay.state.role,replay.state.episode,replay.state.support.completed],[id,role,episode,0]);
 }
});

test('Roadrunner original shell and two PBR tiers have correctly forward-facing art, grounded wheels and identical model/animation ownership',()=>{
 const id='roadrunner',craft=FLEET.find(c=>c.id===id);assert.ok(craft);
 const fleet=createVehicleLOD(craft),locker=createDisplayModel(id),source=createAssetModel(id);
 const expected={detailed:{triangles:760,meshes:23},reduced:{triangles:200,meshes:17}};
 assert.deepEqual(fleet.userData.budgets,expected);
 assert.deepEqual(modelTriangleBudget(source),{near:expected.detailed,far:expected.reduced});
 for(const [key,op,original] of [['detailed',fleet.userData.high,source.userData.near],['reduced',fleet.userData.low,source.userData.far]]){
  op.updateMatrixWorld(true);original.updateMatrixWorld(true);
  for(const name of ['roadrunner-chassis','roadrunner-hull','roadrunner-seat','roadrunner-forward-glass','roadrunner-front-marker','roadrunner-rollbar','roadrunner-survey-emblem']){
   assert.ok(op.getObjectByName(name),name);assert.ok(original.getObjectByName(name),name);
  }
  const z=name=>op.getObjectByName(name).getWorldPosition(new T.Vector3()).z;
  assert.ok(z('roadrunner-front-marker')<z('roadrunner-forward-glass')&&z('roadrunner-forward-glass')<z('roadrunner-seat'));
  assert.ok(z('roadrunner-seat')<z('roadrunner-rollbar'));
  assert.equal(op.userData.wheels.length,4);assert.equal(op.userData.survey.length,1);
  assert.equal(op.userData.survey[0].name,'roadrunner-survey-emblem');
  for(const wheel of op.userData.wheels){
   assert.ok(wheel.getObjectByName('roadrunner-wheel-accent'));
   const bounds=new T.Box3().setFromObject(wheel);
   assert.ok(bounds.min.y>=-0.0001&&bounds.min.y<.085,'wheels sit near ground plane');
  }
  op.traverse(mesh=>{if(mesh.isMesh){
   assert.ok(mesh.material.isMeshStandardMaterial);
   assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
   assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  }});
  assert.deepEqual(locker.budget(key==='reduced'),expected[key]);
 }
 assert.ok(expected.reduced.triangles<expected.detailed.triangles*.3);
 for(const t of [0,.4,2.1,0]){
  animateVehicleLOD(fleet,t,t);locker.pose(t,true);animateAsset(source,t);
  for(const [operation,preview,archive] of [[fleet.userData.high,locker.root.userData.high,source.userData.near],[fleet.userData.low,locker.root.userData.low,source.userData.far]]){
   for(let i=0;i<4;i++)for(const tier of [operation,preview,archive])assert.equal(tier.userData.wheels[i].rotation.x,-t*2.2);
   for(const tier of [operation,preview,archive])assert.equal(tier.userData.survey[0].rotation.y,Math.sin(t*1.4)*.55);
  }
  setVehicleLOD(fleet,'reduced',0);assert.equal(fleet.userData.high.visible,false);
 }
 const resources=new Set();locker.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
 let released=0;for(const r of resources)r.addEventListener('dispose',()=>released++);
 locker.dispose();locker.dispose();assert.equal(released,resources.size);
 disposeAsset(source);
});

test('Roadrunner actual renderer geometry uses the existing rover station and chase view in both quality tiers',()=>{
 for(const tier of ['detailed','reduced']){
  const r=Object.create(MobilityRenderer.prototype);r.quality={preference:tier,tier,pixelRatio:1};
  r.scene=new T.Scene();r.root=new T.Group();r.camera=new T.PerspectiveCamera(66,1,.1,1100);r.station=new T.Group();r.scene.add(r.root,r.camera);r.camera.add(r.station);
  r.graphics={ready:()=>true};let draws=0;r.renderer={render(){draws++},getPixelRatio:()=>1,info:{render:{calls:0,triangles:0}}};
  const s=begin(createMobility('roadrunner','ally',9));r.setup(s);
  assert.equal(r.telemetry().station.profile,'rover');assert.equal(r.telemetry().station.visible,true);
  assert.equal(r.camera.position.y,s.player.y+1.7);
  assert.equal(r.player.visible,false);
  s.view='chase';const before=mobilitySnapshot(s);r.render(s);
  assert.deepEqual(mobilitySnapshot(s),before);assert.equal(r.telemetry().station.visible,false);
  const expected=tier==='detailed'?{triangles:760,meshes:23}:{triangles:200,meshes:17};
  assert.deepEqual(r.telemetry().player,{level:tier,visible:true,...expected});
  assert.ok(draws>=2);
 }
});
