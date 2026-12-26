import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,catalogMatches,createInventory,useUtility,utilityAvailability,utilityStatus,utilityGuide,createLoadoutSession} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,interact,step} from '../public/the-don/game-core.js';
import {createAssetModel,disposeAsset,modelTriangleBudget,animateAsset,MODEL_IDS} from '../public/the-don/arsenal-models.js';

test('Caretaker is a bounded, proximity-based optional care check-in in all 18 chapter and role contexts',()=>{
 const item=itemFor('caretaker');
 assert.deepEqual([item.ready,item.domain,item.effect,item.charges,item.cooldown],['utility','Infantry','care-checkin',2,12]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,17);
 assert.ok(catalogMatches(item,'utility','caretaker','Infantry',MODEL_IDS));
 assert.equal(catalogMatches(item,'prototype','caretaker','Infantry',MODEL_IDS),false);
 for(const episode of EPISODES)for(const role of ['don','ally']){
  const s=createRun(episode,role,'runner','caretaker');
  const civilians=s.objects.filter(o=>o.kind==='civilian');
  const cap=civilians.length?2:1;
  s.drones=[];s.spawnCd=999;
  const unaffected=()=>JSON.stringify({player:s.player,ally:s.ally,objects:s.objects,progress:s.progress,extraction:s.extraction,shield:s.shield,shieldActive:s.shieldActive,beacon:s.beacon,boss:s.boss,drones:s.drones});
  const deny=code=>{
   const before=JSON.stringify(s),ready=utilityAvailability(s);
   assert.equal(ready.code,code,episode.id+' '+role);assert.deepEqual(useUtility(s),{ok:false,reason:ready.reason});
   assert.equal(JSON.stringify(s),before);
  };
  assert.equal(utilityStatus(s).care.limit,cap);
  // Waiting civilians and data modules are never check-in recipients.
  s.ally.hp=0;deny('care-awaiting');
  s.ally.hp=45;s.ally.x=s.player.x+4.51;s.ally.z=s.player.z;deny('care-range');
  assert.match(utilityGuide(s),/Companion · E · 5 units/);
  s.ally.x=s.player.x+4.5;
  s.player.hp=0;deny('player-down');s.player.hp=88;
  const before=unaffected();assert.match(utilityGuide(s),/Companion in reach/);
  assert.equal(useUtility(s).reason,'Care check-in +30 pts');assert.equal(unaffected(),before);
  assert.deepEqual(s.inventory.checkIns,['companion']);assert.equal(s.score,30);assert.equal(s.inventory.charges,1);
  assert.equal(utilityStatus(s).cooldown,12);assert.equal(s.inventory.activatedAt,0);
  if(cap===1){deny('care-complete');assert.match(utilityGuide(s),/Care 1\/1 · Complete/);}
  else{deny('cooldown');assert.match(utilityGuide(s),/Recharging/);}
  s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);deny('inactive');
  s.status='playing';s.time=12;
  if(civilians.length){
   // A successful ordinary interaction contacts the survivor without care credit.
   const target=civilians[0];target.x=s.player.x;target.z=s.player.z+3;
   deny('care-awaiting');assert.match(utilityGuide(s),/Contact a survivor first/);
   assert.ok(interact(s));assert.equal(target.state,'following');assert.equal(s.score,30);
   target.x=s.player.x+4.51;target.z=s.player.z;deny('care-range');
   target.x=s.player.x+4.5;
   // Snapshot is detached from the inventory, not a mutable reference.
   const snapshot=utilityStatus(s);snapshot.care.target='bad';snapshot.care.checked=999;
   assert.equal(utilityStatus(s).care.target,'civilian:'+target.id);
   const beforeSecond=unaffected();assert.match(utilityGuide(s),/Escorted survivor in reach/);
   assert.ok(useUtility(s).ok);assert.equal(unaffected(),beforeSecond);
   assert.equal(s.score,60);assert.equal(s.inventory.charges,0);
   assert.deepEqual(s.inventory.checkIns,['companion','civilian:'+target.id]);
   s.time=24;deny('care-complete');assert.match(utilityGuide(s),/Care 2\/2 · Complete/);
  }else{deny('care-complete');assert.equal(s.score,30);assert.equal(s.inventory.charges,1);}
  for(const status of ['failed','complete']){s.status=status;deny('inactive')}
  assert.deepEqual(createInventory(role,'caretaker').checkIns,[]);
 }
});

test('Caretaker cannot double-credit a contacted person; nearest eligible partner wins and secured survivors do not count',()=>{
 const s=createRun(EPISODES[0],'ally','runner','caretaker');
 const [first,second,third]=s.objects;
 Object.assign(first,{x:s.player.x+.5,z:s.player.z,state:'following'});
 Object.assign(second,{x:s.player.x+.2,z:s.player.z,state:'secured'});
 Object.assign(third,{x:s.player.x+.1,z:s.player.z,state:'waiting'});
 Object.assign(s.ally,{x:s.player.x+3,z:s.player.z});
 assert.equal(utilityStatus(s).care.target,'civilian:'+first.id);
 assert.ok(useUtility(s).ok);s.time=12;
 assert.equal(utilityStatus(s).care.target,'companion');
 assert.ok(useUtility(s).ok);assert.equal(s.score,60);
 assert.equal(useUtility(s).ok,false);
 const record={};const storage={getItem:key=>record[key],setItem:(key,value)=>record[key]=value};
 const locker=createLoadoutSession(storage);assert.ok(locker.equip('don','caretaker'));assert.ok(locker.equip('ally','iris'));
 const fresh=createLoadoutSession(storage);assert.equal(fresh.selection('don'),'caretaker');assert.equal(fresh.selection('ally'),'iris');
});

test('Caretaker reuses the original named PBR pack and animated marker in both LODs',()=>{
 const model=createAssetModel('caretaker');
 try{
  const {near,far}=modelTriangleBudget(model);
  assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],[300,13,120,9]);
  for(const level of [model.userData.near,model.userData.far]){
   for(const name of ['caretaker-shell','caretaker-status','caretaker-marker-light']){
    const part=level.getObjectByName(name);assert.ok(part?.isMesh,name);assert.ok(part.material.isMeshStandardMaterial,name);
   }
   assert.equal(level.userData.caretakerMarker.name,'caretaker-marker');
  }
  for(const time of [0,.4,1.9,3.2]){
   animateAsset(model,time);
   for(const tier of ['near','far'])assert.equal(model.userData[tier].userData.caretakerMarker.rotation.y,time*1.25);
  }
 }finally{disposeAsset(model);}
});

