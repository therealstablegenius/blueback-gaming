import test from 'node:test';
import assert from 'node:assert/strict';
import {itemFor,utilityChapterFit,utilityAvailability,utilityStatus,utilityGuide,useUtility,utilityDebrief,createLoadoutSession} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,interact,step} from '../public/the-don/game-core.js';
import {createAssetModel,disposeAsset,modelTriangleBudget} from '../public/the-don/arsenal-models.js';

test('Trace Gloves inspects already secured fictional modules without changing mission state in all 18 role/chapter contexts',()=>{
 const item=itemFor('trace-gloves');
 assert.deepEqual([item.ready,item.domain,item.charges,item.cooldown,item.effect],['utility','Protection',2,10,'module-check']);
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=createRun(ep,role,'runner','trace-gloves'),fit=utilityChapterFit(item,ep);
  const deny=code=>{const before=JSON.stringify(s),r=utilityAvailability(s);assert.equal(r.code,code);assert.deepEqual(useUtility(s),{ok:false,reason:r.reason});assert.equal(JSON.stringify(s),before);};
  assert.equal(fit.compatible,ep.mode==='collect');assert.equal(fit.capacity,fit.compatible?2:0);
  assert.equal(s.inventory.charges,2);
  if(!fit.compatible){
   deny('collection-only');assert.match(utilityGuide(s),/Collection chapters only/);
   s.status='complete';assert.equal(utilityDebrief(s).compatible,false);continue;
  }
  deny('no-module');
  const [a,b,c]=s.objects;
  Object.assign(s.player,{x:a.x,z:a.z});assert.ok(interact(s));assert.equal(a.state,'secured');
  Object.assign(s.player,{x:a.x+4.01,z:a.z});deny('module-range');assert.match(utilityGuide(s),/Secured module/);
  s.player.x=a.x+4;assert.equal(utilityStatus(s).inspection.inRange,true);
  s.player.hp=0;deny('player-down');s.player.hp=100;
  const objectiveState=()=>JSON.stringify({objects:s.objects,player:s.player,ally:s.ally,beacon:s.beacon,boss:s.boss,progress:s.progress,shield:s.shield,extraction:s.extraction,drones:s.drones});
  const before=objectiveState(),points=s.score;
  assert.ok(useUtility(s).ok);assert.equal(objectiveState(),before);assert.equal(s.score,points+45);
  assert.equal(s.inventory.activatedAt,0);assert.equal(s.inventory.charges,1);assert.equal(utilityStatus(s).cooldown,10);
  assert.equal(utilityStatus(s).inspection.checked,1);deny('cooldown');
  s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);deny('inactive');
  s.status='playing';s.time=10;deny('no-module');
  Object.assign(s.player,{x:b.x,z:b.z});assert.ok(interact(s));
  // Another secured object farther away must not displace the nearby marker.
  Object.assign(s.player,{x:c.x,z:c.z});assert.ok(interact(s));
  Object.assign(s.player,{x:b.x,z:b.z});
  let status=utilityStatus(s);assert.equal(status.inspection.target,b.id);status.inspection.checked=99;
  assert.equal(utilityStatus(s).inspection.checked,1);
  const beforeSecond=objectiveState(),second=s.score;
  assert.ok(useUtility(s).ok);assert.equal(objectiveState(),beforeSecond);assert.equal(s.score,second+45);
  assert.equal(s.inventory.charges,0);assert.deepEqual(s.inventory.moduleChecks,[a.id,b.id]);
  s.time=20;deny('empty');assert.match(utilityGuide(s),/2\/2 · Complete/);
  s.status='complete';assert.match(utilityDebrief(s).detail,/Fictional module inspections: 2.*Optional utility points: \+90/);deny('inactive');
  const retry=createRun(ep,role,'runner','trace-gloves');assert.deepEqual(retry.inventory.moduleChecks,[]);assert.equal(retry.inventory.charges,2);
 }
});

test('Trace Gloves retains original PBR/LOD budget and the role-scoped local save stores only the item id',()=>{
 const model=createAssetModel('trace-gloves'),{near,far}=modelTriangleBudget(model);
 try{
  assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],[336,22,216,12]);
  for(const tier of [model.userData.near,model.userData.far])tier.traverse(o=>{if(o.isMesh)assert.ok(o.material.isMeshStandardMaterial)});
 }finally{disposeAsset(model)}
 const memory={};const disk={getItem:key=>memory[key],setItem:(key,val)=>memory[key]=val};
 const locker=createLoadoutSession(disk);assert.ok(locker.equipEpisode('don',3,'trace-gloves'));
 const reloaded=createLoadoutSession(disk);
 assert.equal(reloaded.selection('don',3),'trace-gloves');assert.equal(reloaded.selection('don',5),'harbor');assert.equal(reloaded.selection('ally',3),'mender');
 assert.deepEqual(JSON.parse(Object.values(memory)[0]).episodeOverrides,{don:{3:'trace-gloves'}});
});
