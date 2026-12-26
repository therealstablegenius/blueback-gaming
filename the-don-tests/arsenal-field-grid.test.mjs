import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,utilityAvailability,useUtility,utilityStatus,utilityGuide,writeLoadout,readLoadout,catalogMatches} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,triggerShield} from '../public/the-don/game-core.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';

test('Field Grid is an emergency reserve, valid for both modes in every episode but never stacks with a live field',()=>{
 const item=itemFor('field-grid');
 assert.deepEqual([item.ready,item.effect,item.charges,item.cooldown],['utility','reserve',2,24]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,17);
 assert.ok(catalogMatches(item,'utility','field grid','Logistics'));
 assert.equal(catalogMatches(item,'concept','field grid'),false);
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=createRun(ep,role,'runner','field-grid');
  const reject=code=>{const before=JSON.stringify(s),ready=utilityAvailability(s);assert.equal(ready.code,code);assert.equal(ready.available,false);assert.deepEqual(useUtility(s),{ok:false,reason:ready.reason});assert.equal(JSON.stringify(s),before)};
  assert.equal(s.inventory.id,'field-grid');reject('reserve-high');
  s.shield=25.01;reject('reserve-high');
  s.shield=25;s.shieldActive=.01;reject('field-active');
  s.shieldActive=0;
  const other=()=>JSON.stringify({player:s.player,ally:s.ally,progress:s.progress,score:s.score,objects:s.objects,beacon:s.beacon,extraction:s.extraction,shieldActive:s.shieldActive});
  const untouched=other();assert.match(utilityAvailability(s).hint,/55/);
  assert.ok(useUtility(s).ok);assert.equal(s.shield,80);assert.equal(other(),untouched);
  assert.equal(s.inventory.charges,1);assert.equal(utilityStatus(s).cooldown,24);assert.equal(utilityStatus(s).effect,null);assert.equal(utilityGuide(s),'');
  s.shield=0;reject('cooldown');
  s.status='paused';const frozen=utilityStatus(s);step(s,.04);assert.deepEqual(utilityStatus(s),frozen);reject('inactive');
  s.status='playing';s.time=23.99;reject('cooldown');
  s.time=24;assert.ok(useUtility(s).ok);assert.equal(s.shield,55);assert.equal(s.inventory.charges,0);assert.equal(other(),untouched);
  s.time=48;s.shield=0;reject('empty');
  s.status='complete';reject('inactive');
  assert.equal(createRun(ep,role,'runner','field-grid').inventory.charges,2);
 }
});

test('reserve and ordinary relay remain distinct and use the original animated PBR model',()=>{
 const s=createRun(EPISODES[0],'don','runner','whisper');
 s.shield=70;assert.ok(useUtility(s).ok);assert.equal(s.shield,100);assert.equal(s.inventory.charges,2);
 const grid=createRun(EPISODES[0],'ally','runner','field-grid');
 for(let i=0;i<3;i++)assert.ok(triggerShield(grid));
 assert.equal(grid.shield,10);assert.equal(utilityAvailability(grid).code,'field-active');
 for(let i=0;i<70&&grid.shieldActive>0;i++)step(grid,.06,{});
 assert.equal(grid.shieldActive,0);assert.ok(grid.shield<=25);
 const before=grid.shield;assert.ok(useUtility(grid).ok);assert.equal(grid.shield,before+55);
 const storageData={};const storage={getItem:k=>storageData[k],setItem:(k,v)=>storageData[k]=v};
 assert.ok(writeLoadout(storage,{don:'field-grid',ally:'whisper'}));assert.deepEqual(readLoadout(storage),{don:'field-grid',ally:'whisper'});
 const model=createAssetModel('field-grid'),{near,far}=modelTriangleBudget(model);
 assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],[348,17,132,10]);
 for(const t of [0,.3,1.5,0]){
  animateAsset(model,t);const a=model.userData.near.userData.fieldCore,b=model.userData.far.userData.fieldCore;
  assert.deepEqual(a.position.toArray(),b.position.toArray());assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());assert.equal(a.rotation.y,t*1.5);
 }
 disposeAsset(model);
});

