// Original Breakwater harbor relief course: game-only interaction, no real
// vessel procedures or facilities. Tests use native CPU geometry and a draw sink.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {FLEET,CAVES,createMobility,begin,stepMobility,useAux,supportStatus,auxiliaryControl,toggleMobilityPause,mobilitySnapshot,reliefInfo,mobilityDebrief,replayMobility} from '../public/the-don/mobility-core.js';
import {ARSENAL,itemFor,validUtility,catalogMatches,vehicleOperationHref} from '../public/the-don/arsenal.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';
import {createVehicleLOD,animateVehicleLOD,setVehicleLOD,MobilityRenderer} from '../public/the-don/mobility-render.js';
import {orderedFleet,fleetSelection} from '../public/the-don/mobility-hangar.js';
import {recordMobility,readGarden} from '../public/the-don/garden-profile.js';

const id='breakwater';
test('Breakwater offers the existing original Sea asset as one playable harbor support course for every chapter and both roles',()=>{
 const item=itemFor(id),craft=FLEET.find(c=>c.id===id);
 assert.deepEqual([item.name,item.domain,item.ready],['Breakwater Harbor Relief','Sea','vehicle']);
 assert.deepEqual([craft.kind,craft.style,craft.station],['surface','harbor-relief','bridge']);
 assert.equal(FLEET.length,32);assert.equal(CAVES.length,9);assert.equal(ARSENAL.length,58);
 assert.equal(ARSENAL.filter(a=>a.id===id).length,1);
 assert.equal(validUtility(id),false);assert.ok(catalogMatches(item,'vehicle','breakwater harbor','Sea'));
 assert.equal(catalogMatches(item,'prototype','','Sea'),false);
 for(const kind of ['surface','relief'])assert.equal(orderedFleet({kind}).filter(c=>c.id===id).length,1);
 assert.equal(orderedFleet({embedded:true}).some(c=>c.id===id),false);
 assert.equal(reliefInfo(id)[2],'Harbor check-ins');
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(id,role,episode)),waterY=s.player.y;
  assert.equal(waterY,.2);assert.equal(s.cave,null);
  assert.equal(vehicleOperationHref(id,role,episode),'./mobility.html?vehicle=breakwater&role='+role+'&episode='+episode);
  assert.equal(auxiliaryControl(s).label,'Harbor lantern');
  const pause=()=>{toggleMobilityPause(s);const frozen=mobilitySnapshot(s);
   assert.equal(useAux(s),false);stepMobility(s,.06,{x:1,y:1,aux:true});assert.deepEqual(mobilitySnapshot(s),frozen);toggleMobilityPause(s)};
  pause();
  for(let n=0;n<5000&&s.status==='playing';n++){
   const gate=s.gates[s.gate],ready=supportStatus(s).phase==='ready';
   if(ready&&role==='don')assert.equal(useAux(s),true);
   const previous=s.auxUses;
   stepMobility(s,.06,{x:Math.max(-1,Math.min(1,(gate.x-s.player.x)/5)),y:1,power:1,aux:ready&&role==='ally'});
   if(ready&&role==='ally')assert.equal(s.auxUses,previous+1);
   assert.equal(s.player.y,waterY);
   if(ready&&s.support.marked===s.gate)assert.equal(useAux(s),false);
  }
  assert.equal(s.status,'complete');assert.equal(s.cleared,5);assert.equal(s.support.completed,5);assert.equal(s.auxUses,5);
  assert.equal(mobilityDebrief(s).rows.filter(row=>row.support==='Support credited').length,5);
  assert.equal(useAux(s),false);
  const bag=new Map(),storage={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
  recordMobility(storage,id,s.cleared,s.support.completed);
  assert.equal(readGarden(storage).support[id],5);
  assert.match(fleetSelection(craft,readGarden(storage)).record,/5\/5 rings · 5\/5 support/);
  const replay=replayMobility(s);assert.deepEqual([replay.state.craft.id,replay.state.episode,replay.state.role,replay.state.support.completed],[id,episode,role,0]);
 }
});

test('Breakwater shared slate/cyan PBR geometry keeps the original broad deck and forward bridge at both detail tiers, with a matching animated lantern',()=>{
 const craft=FLEET.find(c=>c.id===id);assert.ok(craft);
 const fleet=createVehicleLOD(craft),locker=createDisplayModel(id),source=createAssetModel(id);
 const expected={detailed:{triangles:456,meshes:25},reduced:{triangles:116,meshes:9}};
 assert.deepEqual(fleet.userData.budgets,expected);
 assert.deepEqual(modelTriangleBudget(source),{near:expected.detailed,far:expected.reduced});
 for(const [key,op,archive] of [['detailed',fleet.userData.high,source.userData.near],['reduced',fleet.userData.low,source.userData.far]]){
  op.updateMatrixWorld(true);archive.updateMatrixWorld(true);
  for(const name of ['breakwater-hull','breakwater-deck','breakwater-bridge','breakwater-forward-glass','breakwater-work-deck','breakwater-cargo-bay','breakwater-harbor-lantern']){
   assert.ok(op.getObjectByName(name),name);assert.ok(archive.getObjectByName(name),name);
  }
  const z=name=>op.getObjectByName(name).getWorldPosition(new T.Vector3()).z;
  assert.ok(z('breakwater-forward-glass')<z('breakwater-bridge')&&z('breakwater-bridge')<0&&z('breakwater-work-deck')>0);
  const hull=new T.Box3().setFromObject(op.getObjectByName('breakwater-hull'));
  assert.ok(hull.min.z<-3.5&&hull.max.z>3&&hull.min.y<-.45&&hull.max.y>.45);
  assert.ok(hull.max.x-hull.min.x>3.4);
  assert.equal(op.userData.survey.length,1);
  assert.equal(op.userData.survey[0].name,'breakwater-harbor-lantern');
  assert.deepEqual(op.userData.survey[0].position.toArray(),archive.userData.survey[0].position.toArray());
  op.traverse(mesh=>{if(mesh.isMesh){
   assert.ok(mesh.material.isMeshStandardMaterial);
   assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
   assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  }});
  assert.deepEqual(locker.budget(key==='reduced'),expected[key]);
 }
 assert.ok(expected.reduced.triangles<expected.detailed.triangles*.3);
 for(const time of [0,.4,2.1,0]){
  animateVehicleLOD(fleet,time,time);locker.pose(time,true);animateAsset(source,time);
  for(const [operation,preview,archive] of [[fleet.userData.high,locker.root.userData.high,source.userData.near],[fleet.userData.low,locker.root.userData.low,source.userData.far]]){
   for(const tier of [operation,preview,archive])assert.equal(tier.userData.survey[0].rotation.y,Math.sin(time*1.4)*.55);
  }
  setVehicleLOD(fleet,'reduced',0);assert.equal(fleet.userData.high.visible,false);
 }
 const resources=new Set();locker.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
 let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++);
 locker.dispose();locker.dispose();assert.equal(disposed,resources.size);
 disposeAsset(source);
});

test('Breakwater uses the elevated bridge station and the same chase mesh in both actual renderer paths without changing the game state',()=>{
 for(const tier of ['detailed','reduced']){
  const r=Object.create(MobilityRenderer.prototype);r.quality={preference:tier,tier,pixelRatio:1};
  r.scene=new T.Scene();r.root=new T.Group();r.camera=new T.PerspectiveCamera(66,1,.1,1100);r.station=new T.Group();r.scene.add(r.root,r.camera);r.camera.add(r.station);
  r.graphics={ready:()=>true};let draws=0;r.renderer={render(){draws++},getPixelRatio:()=>1,info:{render:{calls:0,triangles:0}}};
  const s=begin(createMobility(id,'ally',9));r.setup(s);
  assert.equal(r.telemetry().station.profile,'bridge');assert.equal(r.telemetry().station.visible,true);
  assert.equal(r.camera.position.y,s.player.y+2.6);assert.equal(r.player.visible,false);
  s.view='chase';const before=mobilitySnapshot(s);r.render(s);
  assert.deepEqual(mobilitySnapshot(s),before);assert.equal(r.telemetry().station.visible,false);
  const expected=tier==='detailed'?{triangles:456,meshes:25}:{triangles:116,meshes:9};
  assert.deepEqual(r.telemetry().player,{level:tier,visible:true,...expected});
  assert.ok(draws>=2);
 }
});
