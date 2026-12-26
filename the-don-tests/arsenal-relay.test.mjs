import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,utilityStatus,utilityGuide,utilityAvailability,useUtility,readLoadout,writeLoadout,catalogMatches} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step} from '../public/the-don/game-core.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';

test('Relay Crown is selectable in every episode and role and only reports the fictional companion state',()=>{
 const item=itemFor('relay-tower');
 assert.deepEqual([item.ready,item.effect,item.charges,item.cooldown],['utility','rendezvous',3,14]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,17);
 assert.ok(catalogMatches(item,'utility','relay crown','Communications'));
 assert.equal(catalogMatches(item,'concept','relay crown'),false);
 for(const episode of EPISODES)for(const role of ['don','ally']){
  const s=createRun(episode,role,'runner','relay-tower'),inv=s.inventory;
  assert.equal(inv.id,item.id);
  const deny=code=>{
   const before=JSON.stringify(s),a=utilityAvailability(s);
   assert.equal(a.available,false);assert.equal(a.code,code);
   assert.deepEqual(useUtility(s),{ok:false,reason:a.reason});assert.equal(JSON.stringify(s),before);
  };
  const untouched=()=>JSON.stringify({player:s.player,ally:s.ally,progress:s.progress,score:s.score,shield:s.shield,shieldActive:s.shieldActive,extraction:s.extraction,beacon:s.beacon,objects:s.objects});
  Object.assign(s.ally,{x:s.player.x,z:s.player.z});deny('companion-near');
  assert.match(utilityAvailability(s).hint,/already nearby/);
  s.ally.x=s.player.x+3;assert.equal(utilityAvailability(s).available,true);
  s.ally.x=s.player.x+12;const before=untouched();
  assert.ok(useUtility(s).ok);assert.equal(untouched(),before);
  assert.deepEqual([inv.charges,utilityStatus(s).effect,utilityStatus(s).effectRemaining,utilityStatus(s).cooldown],[2,'rendezvous',10,14]);
  assert.match(utilityGuide(s),/Companion · E · 12 arena units/);
  s.ally.x=s.player.x;s.ally.z=s.player.z-8;s.ally.hp=0;
  assert.match(utilityGuide(s),/Companion down · N · 8 arena units/);
  s.ally.z=s.player.z;assert.match(utilityGuide(s),/Companion down · Nearby · Stay close to assist/);
  deny('cooldown');s.status='paused';const frozen=utilityStatus(s);step(s,.06);assert.deepEqual(utilityStatus(s),frozen);
  deny('inactive');s.status='playing';s.time=10;assert.equal(utilityGuide(s),'');assert.equal(utilityStatus(s).effect,null);deny('cooldown');
  s.time=14;assert.ok(useUtility(s).ok);assert.equal(inv.charges,1);assert.equal(s.ally.hp,0);
  s.time=28;s.ally.hp=70;s.ally.x=s.player.x-4;assert.ok(useUtility(s).ok);
  assert.match(utilityGuide(s),/Companion · W · 4 arena units/);assert.equal(inv.charges,0);
  s.time=50;deny('empty');s.status='complete';deny('inactive');
  assert.equal(createRun(episode,role,'runner','relay-tower').inventory.charges,3);
 }
});

test('Relay Crown retains its original animated two-tier PBR model and saves separately per role',()=>{
 const record={};const storage={getItem:k=>record[k],setItem:(k,v)=>record[k]=v};
 assert.ok(writeLoadout(storage,{don:'relay-tower',ally:'triage'}));
 assert.deepEqual(readLoadout(storage),{don:'relay-tower',ally:'triage'});
 const model=createAssetModel('relay-tower'),{near,far}=modelTriangleBudget(model);
 assert.deepEqual([near.triangles,far.triangles],[420,240]);
 for(const time of [0,.3,1.4,0]){
  animateAsset(model,time);
  assert.equal(model.userData.near.userData.relayCrown.rotation.y,time*1.4);
  assert.deepEqual(model.userData.near.userData.relayCrown.rotation.toArray(),model.userData.far.userData.relayCrown.rotation.toArray());
 }
 disposeAsset(model);
});

