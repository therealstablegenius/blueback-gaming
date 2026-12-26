import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,catalogMatches,createInventory,useUtility,utilityAvailability,utilityStatus,readLoadout,writeLoadout} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step} from '../public/the-don/game-core.js';
import {createAssetModel,disposeAsset,modelTriangleBudget,animateAsset,MODEL_IDS} from '../public/the-don/arsenal-models.js';

test('MedSling recovery is an optional, bounded inventory choice in all nine chapters and both roles',()=>{
 const item=itemFor('medsling');
 assert.deepEqual([item.ready,item.domain,item.effect,item.charges,item.cooldown],['utility','Rescue','companion-recovery',2,24]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,17);
 assert.ok(catalogMatches(item,'utility','medsling','Rescue',MODEL_IDS));
 assert.equal(catalogMatches(item,'prototype','medsling','Rescue',MODEL_IDS),false);
 for(const episode of EPISODES)for(const role of ['don','ally']){
  const s=createRun(episode,role,'runner','medsling');
  assert.equal(s.inventory.id,'medsling');assert.equal(s.inventory.charges,2);
  const unaffected=()=>JSON.stringify({player:s.player,position:[s.ally.x,s.ally.z],progress:s.progress,score:s.score,extraction:s.extraction,shield:s.shield,shieldActive:s.shieldActive,objects:s.objects,beacon:s.beacon,boss:s.boss,drones:s.drones});
  const deny=code=>{
   const before=JSON.stringify(s);
   const ready=utilityAvailability(s);assert.equal(ready.code,code);
   assert.deepEqual(useUtility(s),{ok:false,reason:ready.reason});
   assert.equal(JSON.stringify(s),before);
  };
  deny('companion-standing');
  s.ally.hp=1;deny('companion-standing');
  s.ally.hp=0;Object.assign(s.ally,{x:s.player.x+5.01,z:s.player.z});
  deny('companion-range');assert.match(utilityAvailability(s).hint,/Companion down · E · 6 arena units/);
  s.ally.x=s.player.x+5;s.player.hp=0;deny('player-down');s.player.hp=61;
  // A newer campaign state may have accumulated ordinary recovery progress.
  // Reset it only if present; the feature must not rely on that field.
  if(episode.id%2===0)s.ally.reviveProgress=12;
  const tracksRecovery=Object.hasOwn(s.ally,'reviveProgress');
  const baseline=unaffected();
  assert.match(utilityAvailability(s).hint,/Recover companion to 20 game health/);
  assert.equal(useUtility(s).ok,true);assert.equal(s.ally.hp,20);
  assert.equal(unaffected(),baseline);
  assert.equal(Object.hasOwn(s.ally,'reviveProgress'),tracksRecovery);
  if(tracksRecovery)assert.equal(s.ally.reviveProgress,0);
  assert.equal(s.inventory.activatedAt,0);assert.equal(s.inventory.charges,1);assert.equal(utilityStatus(s).cooldown,24);
  s.ally.hp=0;deny('cooldown');
  s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);deny('inactive');
  s.status='playing';s.time=24;assert.ok(useUtility(s).ok);assert.equal(s.ally.hp,20);assert.equal(s.inventory.charges,0);
  s.ally.hp=0;s.time=48;deny('empty');
  for(const status of ['failed','complete']){s.status=status;deny('inactive')}
  assert.equal(unaffected(),baseline);
  assert.equal(createRun(episode,role,'runner','medsling').inventory.charges,2);
 }
});

test('MedSling keeps ordinary recovery, Mender and Triage separate and persists only a role selection',()=>{
 const ep=EPISODES[0];
 const ordinary=createRun(ep,'don','runner','iris');
 ordinary.ally.hp=0;Object.assign(ordinary.ally,{x:ordinary.player.x+1,z:ordinary.player.z});ordinary.drones=[];ordinary.spawnCd=100;
 step(ordinary,.06);assert.ok((ordinary.ally.reviveProgress??ordinary.ally.hp)>0&&(ordinary.ally.reviveProgress??ordinary.ally.hp)<20);
 for(const id of ['mender','triage']){
  const s=createRun(ep,'don','runner',id);s.ally.hp=0;
  assert.equal(utilityAvailability(s).code,'no-injury');assert.equal(useUtility(s).ok,false);assert.equal(s.ally.hp,0);
 }
 const store={};const storage={getItem:key=>store[key],setItem:(key,value)=>store[key]=value};
 assert.ok(writeLoadout(storage,{don:'medsling',ally:'mender'}));
 assert.deepEqual(readLoadout(storage),{don:'medsling',ally:'mender'});
 assert.equal(createInventory('don','medsling').id,'medsling');
 assert.equal(createInventory('ally',readLoadout(storage).ally).id,'mender');
});

test('MedSling reuses the original two-tier PBR cradle and animated registration tab without extra geometry',()=>{
 const model=createAssetModel('medsling'),{near,far}=modelTriangleBudget(model);
 assert.deepEqual([near.triangles,far.triangles],[200,116]);
 assert.ok(near.meshes>far.meshes);assert.ok(near.meshes<=18&&far.meshes<=9);
 for(const level of [model.userData.near,model.userData.far]){
  const tab=level.userData.medslingTab;
  assert.equal(tab.name,'medsling-registration');assert.ok(tab.material.isMeshStandardMaterial);
  assert.ok(tab.material.emissive.getHex()>0);
 }
 for(const time of [0,.2,.5,1.3]){
  animateAsset(model,time);
  const a=model.userData.near.userData.medslingTab,b=model.userData.far.userData.medslingTab;
  assert.deepEqual(a.scale.toArray(),b.scale.toArray());
  assert.ok(Math.abs(a.scale.x-(1+.10*Math.sin(time*3)))<1e-10);
 }
 disposeAsset(model);
});

