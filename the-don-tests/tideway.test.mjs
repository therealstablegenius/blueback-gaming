// One original craft, shared PBR mesh, local arcade relief only.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {FLEET,CAVES,createMobility,begin,stepMobility,useAux,supportStatus,auxiliaryControl,toggleMobilityPause,mobilitySnapshot,reliefInfo,mobilityDebrief,replayMobility,resolveMobilityEntry} from '../public/the-don/mobility-core.js';
import {ARSENAL,UTILITY,itemFor,validUtility,catalogMatches,vehicleOperationHref} from '../public/the-don/arsenal.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';
import {createVehicleLOD,animateVehicleLOD,setVehicleLOD,MobilityRenderer} from '../public/the-don/mobility-render.js';
import {orderedFleet,fleetComparison,fleetSelection} from '../public/the-don/mobility-hangar.js';
import {recordMobility,readGarden} from '../public/the-don/garden-profile.js';

const id='tideway',craft=FLEET.find(c=>c.id===id);
const budgets={detailed:{triangles:356,meshes:25},reduced:{triangles:106,meshes:11}};
const dispose=root=>{
 const resources=new Set();
 root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
 for(const asset of resources)asset.dispose();
};

test('Tideway is one promoted Sea asset, supported by the catalog, searchable hangar, comparison and role-specific entry',()=>{
 const item=itemFor(id);
 assert.deepEqual([item.name,item.domain,item.ready],['Tideway Shoreline Carrier','Sea','vehicle']);
 assert.match(item.description,/surface-water course only; no land\/water transitions/);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,17);assert.equal(FLEET.length,33);assert.equal(CAVES.length,9);
 assert.equal(ARSENAL.filter(a=>a.id===id).length,1);assert.equal(validUtility(id),false);
 assert.deepEqual([craft.kind,craft.station],['surface','bridge']);
 assert.equal(catalogMatches(item,'prototype',''),false);assert.equal(catalogMatches(item,'vehicle','tideway','Sea'),true);
 for(const kind of ['surface','relief'])assert.deepEqual(orderedFleet({kind,query:'shoreline'}).map(c=>c.id),[id]);
 assert.deepEqual(orderedFleet({kind:'relief',query:id,embedded:true}),[]);
 assert.equal(fleetComparison(id,'puffer',{embedded:true}),null);
 const profile={courses:{tideway:0},support:{tideway:0}};
 const view=fleetComparison(id,'puffer',{profile});
 assert.deepEqual(view.rows.find(r=>r[0]==='Course activity'),['Course activity','Shoreline relief relays','Water surveys']);
 assert.deepEqual(view.rows.find(r=>r[0]==='Best support'),['Best support','0/5','Not recorded']);
 for(const role of ['don','ally'])for(let ep=1;ep<=9;ep++){
  const href=vehicleOperationHref(id,role,ep),query=new URL(href,'https://example.invalid/the-don/').searchParams;
  assert.deepEqual(resolveMobilityEntry(query,{embedded:false}),{vehicle:id,role,episode:ep});
  assert.deepEqual(resolveMobilityEntry(query,{embedded:true}),{vehicle:'dustkart',role,episode:ep});
 }
});

test('Tideway supports all eighteen fictional role/chapter courses, cooldowns, pause, local records and clean replay',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(id,role,episode)),y=s.player.y;
  assert.deepEqual([s.role,s.episode,s.cave,s.craft.kind],[role,episode,null,'surface']);
  assert.equal(reliefInfo(id)[2],'Shoreline relief relays');assert.equal(auxiliaryControl(s).label,'Shoreline beacon');
  assert.equal(supportStatus(s).phase,'approach');
  toggleMobilityPause(s);const frozen=mobilitySnapshot(s);
  assert.equal(useAux(s),false);stepMobility(s,.06,{x:1,y:1,aux:true});assert.deepEqual(mobilitySnapshot(s),frozen);
  toggleMobilityPause(s);
  for(let i=0;i<5000&&s.status==='playing';i++){
   const g=s.gates[s.gate];
   if(supportStatus(s).phase==='ready'){assert.ok(useAux(s));assert.equal(useAux(s),false);}
   stepMobility(s,.06,{x:Math.max(-1,Math.min(1,(g.x-s.player.x)/5)),y:1,power:1});
   assert.equal(s.player.y,y);
  }
  assert.equal(s.status,'complete');assert.equal(s.cleared,5);assert.equal(s.support.completed,5);assert.equal(s.auxUses,5);
  assert.ok(mobilityDebrief(s).rows.every(row=>row.support==='Support credited'));
  assert.equal(useAux(s),false);
  recordMobility(storage,id,s.cleared,s.support.completed);
  assert.match(fleetSelection(craft,readGarden(storage)).record,/5\/5 rings · 5\/5 support/);
  const replay=replayMobility(s).state;
  assert.deepEqual([replay.craft.id,replay.role,replay.episode,replay.support.completed],[id,role,episode,0]);
 }
 assert.deepEqual(readGarden(storage).support,{tideway:5});
});

test('Tideway retains its original teal/amber sealed hull, two matching PBR tiers and animated decorative beacon; previews share the canonical mesh',()=>{
 const fleet=createVehicleLOD(craft),locker=createDisplayModel(id),archive=createAssetModel(id);
 try{
  assert.deepEqual(fleet.userData.budgets,budgets);
  assert.deepEqual(modelTriangleBudget(archive),{near:budgets.detailed,far:budgets.reduced});
  const keys=['keel','hull','cabin','forward-glass','roof','left-float','right-float','left-band','right-band','relief-deck','shoreline-beacon'];
  for(const [key,tier,src] of [['detailed',fleet.userData.high,archive.userData.near],['reduced',fleet.userData.low,archive.userData.far]]){
   tier.updateMatrixWorld(true);src.updateMatrixWorld(true);
   const get=k=>tier.getObjectByName(id+'-'+k),box=k=>new T.Box3().setFromObject(get(k));
   for(const k of keys){assert.ok(get(k),k);assert.ok(src.getObjectByName(id+'-'+k),k);}
   const z=k=>get(k).getWorldPosition(new T.Vector3()).z;
   assert.ok(z('forward-glass')<z('cabin')&&z('relief-deck')>0);
   assert.ok(box('keel').min.y<-.2&&box('keel').max.y>.3);
   assert.ok(box('keel').min.z<-2.5&&box('keel').max.z>2.2);
   assert.equal(get('hull').material.color.getHex(),0x648b91);
   assert.equal(get('left-band').material.color.getHex(),0xe4b877);
   for(const side of ['left','right']){
    const band=box(side+'-band'),float=box(side+'-float');
    // Bands lie on the outside wall; reduced planes sit 0.001 unit beyond it.
    assert.ok(band.distanceToPoint(float.clampPoint(band.getCenter(new T.Vector3()),new T.Vector3()))<.025);
   }
   assert.equal(tier.userData.survey[0],get('shoreline-beacon'));
   assert.deepEqual(tier.userData.survey[0].position.toArray(),src.userData.survey[0].position.toArray());
   tier.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);for(const a of ['position','normal'])assert.ok(o.geometry.attributes[a].array.every(Number.isFinite));}});
   assert.deepEqual(locker.budget(key==='reduced'),budgets[key]);
  }
  assert.ok(budgets.reduced.triangles<budgets.detailed.triangles*.3);
  for(const time of [0,.4,2.1,0]){
   animateVehicleLOD(fleet,time);locker.pose(time,true);animateAsset(archive,time);
   for(const tier of [fleet.userData.high,fleet.userData.low,locker.root.userData.high,locker.root.userData.low,archive.userData.near,archive.userData.far]){
    assert.equal(tier.userData.survey[0].rotation.y,Math.sin(time*1.4)*.55);
   }
   setVehicleLOD(fleet,'reduced',0);assert.equal(fleet.userData.high.visible,false);
  }
 }finally{dispose(fleet);locker.dispose();disposeAsset(archive);}
});

test('actual Tideway renderer uses the existing elevated bridge and chase mesh without state mutation; both quality paths and resource disposal work',()=>{
 for(const tier of ['detailed','reduced']){
  const r=Object.create(MobilityRenderer.prototype);
  r.quality={preference:tier,tier,pixelRatio:1};r.scene=new T.Scene();r.root=new T.Group();r.camera=new T.PerspectiveCamera(66,1,.1,1100);r.station=new T.Group();r.scene.add(r.root,r.camera);r.camera.add(r.station);
  r.graphics={ready:()=>true};let draws=0;r.renderer={render(){draws++},getPixelRatio:()=>1,info:{render:{calls:0,triangles:0}}};
  const s=begin(createMobility(id,'ally',9));r.setup(s);
  assert.equal(r.telemetry().station.profile,'bridge');assert.equal(r.telemetry().station.visible,true);
  assert.equal(r.camera.position.y,s.player.y+2.6);assert.equal(r.player.visible,false);
  s.view='chase';const before=mobilitySnapshot(s);r.render(s);
  assert.deepEqual(mobilitySnapshot(s),before);assert.equal(r.telemetry().station.visible,false);
  assert.deepEqual(r.telemetry().player,{level:tier,visible:true,...budgets[tier]});
  const assets=new Set();r.player.traverse(o=>{if(o.isMesh){assets.add(o.geometry);assets.add(o.material)}});
  const disposals=new Map();for(const a of assets)a.addEventListener('dispose',()=>disposals.set(a,(disposals.get(a)||0)+1));
  r.setup(begin(createMobility('puffer','don',1)));
  for(const a of assets)assert.equal(disposals.get(a),1);
  assert.ok(draws>=3);
 }
});
