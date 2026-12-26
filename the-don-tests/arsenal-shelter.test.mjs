import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,utilityAvailability,useUtility,utilityStatus,utilityGuide,readLoadout,writeLoadout,catalogMatches} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,triggerShield,START,EXIT} from '../public/the-don/game-core.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';

test('Shelter Arc trades mobility for bounded personal restoration at either existing arena landmark in both roles and all nine episodes',()=>{
 const item=itemFor('shelter');
 assert.deepEqual([item.ready,item.effect,item.charges,item.cooldown],['utility','shelter',2,24]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,17);
 assert.ok(catalogMatches(item,'utility','shelter arc','Engineering'));
 assert.equal(catalogMatches(item,'concept','shelter arc'),false);
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=createRun(ep,role,'runner','shelter');
  const reject=code=>{
   const before=JSON.stringify(s),ready=utilityAvailability(s);
   assert.equal(ready.code,code);assert.equal(ready.available,false);
   assert.deepEqual(useUtility(s),{ok:false,reason:ready.reason});assert.equal(JSON.stringify(s),before);
  };
  assert.equal(s.inventory.id,'shelter');reject('full-reserves');
  s.player.hp=0;s.shield=60;reject('player-down');
  s.player.hp=80;s.ally.hp=0;s.shield=60;
  Object.assign(s.player,{x:START.x+5.01,z:START.z});reject('shelter-range');
  assert.match(utilityAvailability(s).hint,/Staging pad · W · 6 arena units/);
  Object.assign(s.player,{x:START.x+5,z:START.z});
  s.shieldActive=.01;reject('field-active');s.shieldActive=0;
  const unaffected=()=>JSON.stringify({ally:s.ally,objects:s.objects,beacon:s.beacon,progress:s.progress,extraction:s.extraction,score:s.score,drones:s.drones,shieldActive:s.shieldActive});
  const before=unaffected();
  assert.match(utilityAvailability(s).hint,/Staging pad · \+18 health · \+20 shield/);
  assert.ok(useUtility(s).ok);assert.equal(s.player.hp,98);assert.equal(s.shield,80);assert.equal(unaffected(),before);
  assert.equal(s.inventory.charges,1);assert.equal(utilityStatus(s).effect,null);assert.equal(utilityGuide(s),'');
  assert.equal(utilityStatus(s).cooldown,24);reject('cooldown');
  s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);reject('inactive');
  s.status='playing';s.time=24;Object.assign(s.player,{x:EXIT.x-5.01,z:EXIT.z});reject('shelter-range');
  Object.assign(s.player,{x:EXIT.x-5,z:EXIT.z});s.shield=99;
  assert.match(utilityAvailability(s).hint,/Evacuation gate · \+2 health · \+1 shield/);
  assert.ok(useUtility(s).ok);assert.equal(s.player.hp,100);assert.equal(s.shield,100);
  assert.equal(unaffected(),before);assert.equal(s.inventory.charges,0);
  s.time=48;s.player.hp=50;reject('empty');
  s.status='complete';reject('inactive');
  assert.equal(createRun(ep,role,'runner','shelter').inventory.charges,2);
 }
});

test('Shelter permits either depleted resource, cannot stack or exceed caps, and reuses the original two-tier PBR pavilion',()=>{
 const s=createRun(EPISODES[0],'don','runner','shelter');
 s.player.hp=94;assert.ok(useUtility(s).ok);assert.equal(s.player.hp,100);assert.equal(s.shield,100);
 s.time=24;assert.ok(triggerShield(s));assert.equal(utilityAvailability(s).code,'field-active');
 s.shieldActive=0;assert.ok(useUtility(s).ok);assert.equal(s.player.hp,100);assert.equal(s.shield,90);
 const store={};const storage={getItem:k=>store[k],setItem:(k,v)=>store[k]=v};
 assert.ok(writeLoadout(storage,{don:'shelter',ally:'triage'}));assert.deepEqual(readLoadout(storage),{don:'shelter',ally:'triage'});
 const model=createAssetModel('shelter'),{near,far}=modelTriangleBudget(model);
 assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],[204,17,108,9]);
 for(const tier of [model.userData.near,model.userData.far])tier.traverse(o=>{
  if(o.isMesh)assert.ok(o.material.isMeshStandardMaterial);
 });
 animateAsset(model,.7);disposeAsset(model);
});

