// Bluehaven prototype promotion: inspect, operation, bridge camera and
// fictional support-course records share the established fleet contracts.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {FLEET,CAVES,createMobility,begin,useAux,stepMobility,supportStatus,toggleMobilityPause,mobilitySnapshot,auxiliaryName,reliefInfo} from '../public/the-don/mobility-core.js';
import {ARSENAL,itemFor,validUtility,catalogMatches,vehicleOperationHref} from '../public/the-don/arsenal.js';
import {createAssetModel,modelTriangleBudget,disposeAsset} from '../public/the-don/arsenal-models.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';
import {createVehicleLOD,animateVehicleLOD,setVehicleLOD,MobilityRenderer} from '../public/the-don/mobility-render.js';
import {orderedFleet} from '../public/the-don/mobility-hangar.js';
import {recordMobility,readGarden} from '../public/the-don/garden-profile.js';

test('Bluehaven is a genuine original maritime relief operation, not a second catalog item or equippable infantry utility',()=>{
 const item=itemFor('bluehaven'),craft=FLEET.find(c=>c.id==='bluehaven');
 assert.deepEqual([item.ready,item.domain,item.name],['vehicle','Sea','Bluehaven Offshore Support']);
 assert.deepEqual([craft.kind,craft.style,craft.station],['surface','offshore','bridge']);
 assert.equal(FLEET.length,30);assert.equal(CAVES.length,9);assert.equal(ARSENAL.length,58);
 assert.ok(catalogMatches(item,'vehicle','bluehaven','Sea'));assert.equal(validUtility(item.id),false);
 assert.equal(catalogMatches(item,'prototype','','Sea'),false);
 for (const group of ['surface','relief'])assert.equal(orderedFleet({kind:group}).filter(c=>c.id===item.id).length,1);
 assert.equal(orderedFleet({kind:'relief',embedded:true}).some(c=>c.id===item.id),false);
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(item.id,role,episode));const y=s.player.y;
  assert.equal(vehicleOperationHref(item.id,role,episode),'./mobility.html?vehicle=bluehaven&role='+role+'&episode='+episode);
  assert.deepEqual([s.role,s.episode,s.cave,auxiliaryName(s)],[role,episode,null,'Support signal']);
  assert.equal(reliefInfo(item.id)[2],'Offshore check-ins');
  // Pause is a true state freeze and signal use is rejected when paused.
  toggleMobilityPause(s);const frozen=mobilitySnapshot(s);
  assert.equal(useAux(s),false);stepMobility(s,.06,{x:1,y:1,aux:true});assert.deepEqual(mobilitySnapshot(s),frozen);
  toggleMobilityPause(s);
  for(let step=0;step<5000&&s.status==='playing';step++){
   const g=s.gates[s.gate];
   if(supportStatus(s).phase==='ready')assert.ok(useAux(s));
   stepMobility(s,.06,{x:Math.max(-1,Math.min(1,(g.x-s.player.x)/5)),y:1,power:1});
   assert.equal(s.player.y,y);
  }
  assert.equal(s.status,'complete');assert.equal(s.cleared,5);assert.equal(s.support.completed,5);assert.equal(s.auxUses,5);
  const storageMap=new Map(),storage={getItem:key=>storageMap.get(key),setItem:(key,value)=>storageMap.set(key,value)};
  recordMobility(storage,item.id,s.cleared,s.support.completed);assert.equal(readGarden(storage).support[item.id],5);
 }
});

test('original offshore art reuses the archive model, points forward, preserves both silhouettes and disposes preview assets exactly once',()=>{
 const craft=FLEET.find(c=>c.id==='bluehaven');assert.ok(craft);
 const preview=createDisplayModel(craft.id),operation=createVehicleLOD(craft),source=createAssetModel(craft.id);
 const expected={detailed:{triangles:448,meshes:25},reduced:{triangles:116,meshes:9}};
 assert.deepEqual(operation.userData.budgets,expected);
 assert.deepEqual(modelTriangleBudget(source),{near:expected.detailed,far:expected.reduced});
 for(const [root,sourceTier,key] of [[operation.userData.high,source.userData.near,'detailed'],[operation.userData.low,source.userData.far,'reduced']]){
  root.updateMatrixWorld(true);sourceTier.updateMatrixWorld(true);
  const z=name=>root.getObjectByName(name).getWorldPosition(new T.Vector3()).z;
  for(const name of ['bluehaven-hull','bluehaven-bridge','bluehaven-work-deck','bluehaven-forward-glass','bluehaven-relief-case','bluehaven-survey-pennant']){
   assert.ok(root.getObjectByName(name),key+' '+name);
   assert.ok(sourceTier.getObjectByName(name),key+' source '+name);
  }
  assert.ok(z('bluehaven-forward-glass')<z('bluehaven-bridge'));
  assert.ok(z('bluehaven-bridge')<0&&z('bluehaven-work-deck')>0);
  const hull=new T.Box3().setFromObject(root.getObjectByName('bluehaven-hull'));
  assert.ok(hull.min.z< -3&&hull.max.z>2.8&&hull.min.y<-.45);
  assert.equal(root.userData.survey[0],root.getObjectByName('bluehaven-survey-pennant'));
  root.traverse(mesh=>{if(mesh.isMesh){assert.ok(mesh.material.isMeshStandardMaterial);assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));}});
  assert.deepEqual(preview.budget(key==='reduced'),expected[key]);
 }
 assert.ok(expected.reduced.triangles<expected.detailed.triangles*.3);
 for(const time of [0,.4,2.1,0]){
  animateVehicleLOD(operation,time);preview.pose(time,true);
  const [a,b]=['high','low'].map(t=>operation.userData[t].userData.havenFlag.rotation.y);
  assert.equal(a,b);assert.equal(a,Math.sin(time*1.4)*.55);
  assert.equal(preview.root.userData.low.userData.havenFlag.rotation.y,a);
  setVehicleLOD(operation,'reduced',0);assert.equal(operation.userData.high.visible,false);
 }
 const resources=new Set();preview.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
 let disposed=0;for(const asset of resources)asset.addEventListener('dispose',()=>disposed++);
 preview.dispose();preview.dispose();assert.equal(disposed,resources.size);
 disposeAsset(source);
});

test('actual Bluehaven renderer sets an elevated bridge and switches to matching chase LOD without changing simulation state',()=>{
 const r=Object.create(MobilityRenderer.prototype);
 r.quality={preference:'reduced',tier:'reduced',pixelRatio:1};r.scene=new T.Scene();r.root=new T.Group();
 r.camera=new T.PerspectiveCamera(66,1,.1,1100);r.station=new T.Group();r.scene.add(r.root,r.camera);r.camera.add(r.station);
 r.graphics={ready:()=>true};let draws=0;r.renderer={render(){draws++},getPixelRatio:()=>1,info:{render:{calls:0,triangles:0}}};
 const state=begin(createMobility('bluehaven','ally',9));r.setup(state);
 assert.equal(r.telemetry().station.profile,'bridge');assert.equal(r.telemetry().station.visible,true);
 assert.equal(r.camera.position.y,state.player.y+2.6);
 assert.equal(r.player.visible,false);state.view='chase';const before=mobilitySnapshot(state);r.render(state);
 assert.deepEqual(mobilitySnapshot(state),before);assert.equal(r.telemetry().station.visible,false);
 assert.deepEqual(r.telemetry().player,{level:'reduced',visible:true,triangles:116,meshes:9});
 assert.ok(draws>=2);
});
