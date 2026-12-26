import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,createLoadoutSession,catalogMatches,utilityAvailability,useUtility,utilityGuide,utilityStatus} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,interact,step,EXIT} from '../public/the-don/game-core.js';
import {createAssetModel,modelTriangleBudget,animateAsset,setAssetLOD,disposeAsset,MODEL_IDS} from '../public/the-don/arsenal-models.js';

const run=(ep,role)=>createRun(ep,role,'runner','float');
const reject=(s,code)=>{
 const before=JSON.stringify(s),a=utilityAvailability(s);
 assert.equal(a.code,code);assert.equal(a.available,false);
 assert.deepEqual(useUtility(s),{ok:false,reason:a.reason});
 assert.equal(JSON.stringify(s),before,'rejected interaction is non-mutating');
};
const contact=(s,object)=>{
 Object.assign(s.player,{x:object.x,z:object.z});
 assert.equal(interact(s),true);
 assert.equal(object.state,'following');
};
// Ignore inventory bookkeeping while checking whether the utility alters
// any actual game actor, objective, score, shield or other simulation rule.
const mission=s=>JSON.stringify({...s,inventory:undefined});

test('Float Petal promotes one existing original Rescue identity, not a new asset or vehicle',()=>{
 const item=itemFor('float');
 assert.deepEqual([item.ready,item.domain,item.effect,item.charges,item.cooldown],['utility','Rescue','escort-beacon',2,16]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,18);
 assert.ok(catalogMatches(item,'utility','float rescue','Rescue',MODEL_IDS));
 assert.equal(catalogMatches(item,'prototype','float','Rescue',MODEL_IDS),false);
 assert.ok(MODEL_IDS.includes('float'));
 const store={};const loadout=createLoadoutSession({getItem:k=>store[k],setItem:(k,v)=>{store[k]=v}});
 assert.ok(loadout.equip('don','float'));assert.equal(loadout.selection('ally'),'mender');
 assert.ok(loadout.equip('ally','float'));assert.equal(loadout.selection('don'),'float');
});
test('all eighteen chapter/role contexts are supported or explicitly gated, with no free objective mutation',()=>{
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=run(ep,role);assert.equal(s.inventory.id,'float');assert.equal(s.inventory.charges,2);
  if(!['rescue','escort'].includes(ep.mode)){reject(s,'escort-only');continue}
  reject(s,'no-escort');
  const person=s.objects[0];contact(s,person);
  s.player.hp=0;reject(s,'player-down');s.player.hp=100;
  for(const status of ['paused','failed','complete']){s.status=status;reject(s,'inactive')}
  s.status='playing';
  const before=mission(s);assert.equal(utilityAvailability(s).code,'ready');
  assert.ok(useUtility(s).ok);assert.equal(mission(s),before);
  assert.deepEqual(s.inventory.effect,{kind:'escort-beacon',until:s.time+8});
  assert.equal(s.inventory.charges,1);assert.equal(utilityStatus(s).cooldown,16);
  assert.match(utilityGuide(s),/Escort 1 · Group together/);
  // Separation is strictly over six fictional arena units.
  Object.assign(person,{x:s.player.x+6,z:s.player.z});
  assert.match(utilityGuide(s),/Group together/);
  person.x+=.01;assert.match(utilityGuide(s),/1 separated/);
  const beforeRead=JSON.stringify(s);utilityGuide(s);utilityAvailability(s);
  assert.equal(JSON.stringify(s),beforeRead);
  reject(s,'cooldown');
  s.drones=[];s.spawnCd=999; // Let real game AI bring the group together.
  s.status='paused';const paused=utilityStatus(s);const guide=utilityGuide(s);
  step(s,.08);assert.deepEqual(utilityStatus(s),paused);assert.equal(utilityGuide(s),guide);
  s.status='playing';
  for(let t=0;t<20;t++)step(s,.08);
  assert.match(utilityGuide(s),/Group together/);
  s.time=8;assert.equal(utilityGuide(s),'');assert.equal(utilityStatus(s).effect,null);
  reject(s,'cooldown');
  s.time=16;assert.ok(useUtility(s).ok);assert.equal(s.inventory.charges,0);
  s.time=32;reject(s,'empty');
  assert.equal(run(ep,role).inventory.charges,2);
 }
});
test('live group status follows existing escort and evacuation events, never includes waiting NPC locations',()=>{
 const s=run(EPISODES[0],'don');s.drones=[];s.spawnCd=999;
 contact(s,s.objects[0]);contact(s,s.objects[1]);
 const [a,b,c]=s.objects;
 Object.assign(a,{x:s.player.x+9,z:s.player.z});
 Object.assign(b,{x:s.player.x+2,z:s.player.z});
 assert.ok(useUtility(s).ok);
 assert.equal(utilityGuide(s),'Escort 2 · 1 separated · 0/3 safe');
 Object.assign(a,EXIT);step(s,.04);
 assert.equal(a.state,'secured');assert.equal(s.progress,1);assert.equal(c.state,'waiting');
 assert.equal(utilityGuide(s),'Escort 1 · Group together · 1/3 safe');
 Object.assign(b,EXIT);step(s,.04);
 assert.equal(utilityGuide(s),'Escort 0 · No active escort · 2/3 safe');
 contact(s,c);Object.assign(c,EXIT);step(s,.04);
 assert.equal(utilityGuide(s),'Float Petal · All 3 safe');
 s.time=16;reject(s,'escort-complete');
});
test('reused Float Petal original PBR shape and animation remain identical in both bounded detail tiers',()=>{
 const model=createAssetModel('float'),budget=modelTriangleBudget(model);
 try{
  assert.deepEqual([budget.near.triangles,budget.far.triangles],[1224,320]);
  model.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))}});
  for(const t of [0,.4,1.2,4]){
   animateAsset(model,t);
   const hi=model.userData.near.userData.floatBeacon,lo=model.userData.far.userData.floatBeacon;
   assert.equal(hi.rotation.y,t*1.2);assert.equal(hi.rotation.y,lo.rotation.y);
   assert.deepEqual(hi.position.toArray(),lo.position.toArray());
  }
  setAssetLOD(model,true);assert.equal(model.userData.near.visible,false);assert.equal(model.userData.far.visible,true);
 } finally{disposeAsset(model)}
});
