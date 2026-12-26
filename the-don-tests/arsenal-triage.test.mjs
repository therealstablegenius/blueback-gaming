import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,useUtility,utilityAvailability,utilityStatus,readLoadout,writeLoadout} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step} from '../public/the-don/game-core.js';
import {createAssetModel,disposeAsset,modelTriangleBudget,animateAsset} from '../public/the-don/arsenal-models.js';

test('Triage Arc promotes the existing preview to bounded team-support inventory in every episode and role',()=>{
 const item=itemFor('triage');
 assert.equal(item.ready,'utility');assert.equal(UTILITY.length,17);assert.equal(ARSENAL.length,58);
 assert.equal(item.charges,2);assert.equal(item.cooldown,24);assert.equal(item.effect,'triage');
 for(const episode of EPISODES)for(const role of ['don','ally']){
  const s=createRun(episode,role,'runner','triage');
  assert.equal(s.inventory.id,'triage');assert.equal(s.inventory.charges,2);
  const untouched=()=>JSON.stringify({progress:s.progress,score:s.score,extraction:s.extraction,shield:s.shield,beacon:s.beacon,objects:s.objects});
  const base=untouched(),blocked=code=>{
   const before=JSON.stringify(s);
   const readiness=utilityAvailability(s);assert.equal(readiness.code,code);
   assert.deepEqual(useUtility(s),{ok:false,reason:readiness.reason});assert.equal(JSON.stringify(s),before);
  };
  blocked('no-injury');
  s.ally.hp=35;s.ally.x=s.player.x+5.01;s.ally.z=s.player.z;
  blocked('no-injury');
  s.player.hp=65;s.ally.x=s.player.x+5;
  const ready=utilityAvailability(s);assert.equal(ready.available,true);assert.match(ready.hint,/You \+16.*Companion \+16/);
  assert.ok(useUtility(s).ok);assert.equal(s.player.hp,81);assert.equal(s.ally.hp,51);
  assert.equal(s.inventory.charges,1);assert.equal(s.inventory.activatedAt,0);assert.equal(utilityStatus(s).cooldown,24);
  blocked('cooldown');s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);blocked('inactive');
  s.status='playing';s.time=24;s.ally.hp=0;s.player.hp=98;
  assert.match(utilityAvailability(s).hint,/You \+2/);assert.ok(useUtility(s).ok);
  assert.equal(s.player.hp,100);assert.equal(s.ally.hp,0);assert.equal(s.inventory.charges,0);
  s.time=48;blocked('empty');s.status='complete';blocked('inactive');assert.equal(untouched(),base);
  const retry=createRun(episode,role,'runner','triage');assert.equal(retry.inventory.charges,2);
 }
});

test('Triage Arc retains distinct Mender balance, local role preference and the original animated PBR geometry',()=>{
 const mender=itemFor('mender'),triage=itemFor('triage');
 assert.equal(mender.charges,3);assert.equal(mender.cooldown,20);
 assert.equal(triage.charges,2);assert.equal(triage.cooldown,24);
 const e=EPISODES[0],a=createRun(e,'ally','runner','triage'),m=createRun(e,'ally','runner','mender');
 for(const s of [a,m]){s.player.hp=60;s.ally.hp=50;assert.ok(useUtility(s).ok)}
 assert.deepEqual([a.player.hp,a.ally.hp],[76,66]);assert.deepEqual([m.player.hp,m.ally.hp],[60,75]);
 const solo=createRun(e,'don','runner','triage');solo.ally.hp=99;assert.ok(useUtility(solo).ok);assert.equal(solo.player.hp,100);assert.equal(solo.ally.hp,100);
 const data={};const storage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};
 assert.ok(writeLoadout(storage,{don:'triage',ally:'mender'}));assert.deepEqual(readLoadout(storage),{don:'triage',ally:'mender'});
 const model=createAssetModel('triage'),{near,far}=modelTriangleBudget(model);
 assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],[368,16,104,9]);
 animateAsset(model,.8);
 assert.equal(model.userData.near.userData.triageMarker.rotation.y,.96);
 assert.deepEqual(model.userData.near.userData.triageMarker.rotation.toArray(),model.userData.far.userData.triageMarker.rotation.toArray());
 disposeAsset(model);
});

