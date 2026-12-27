import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,UTILITY,itemFor,catalogMatches,utilityAvailability,useUtility,utilityGuide,utilityStatus,createLoadoutSession} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,interact,step,EXIT} from '../public/the-don/game-core.js';
import {createAssetModel,modelTriangleBudget,animateAsset,disposeAsset} from '../public/the-don/arsenal-models.js';

const denied=(s,code)=>{
 const before=JSON.stringify(s),a=utilityAvailability(s);
 assert.equal(a.available,false);assert.equal(a.code,code);
 assert.deepEqual(useUtility(s),{ok:false,reason:a.reason});
 assert.equal(JSON.stringify(s),before);
};
const advance=(s,target)=>{
 for(let i=0;i<1200&&s.progress<target;i++)step(s,.05);
 assert.ok(s.progress>=target);
};
function setup(s){s.drones=[];s.spawnCd=1e6;s.enemyShots=[];s.shots=[];}
function first(s){
 const ep=s.episode;
 if(ep.mode==='defend'){Object.assign(s.player,s.beacon,{hp:100});advance(s,ep.count/3);}
 else if(ep.mode==='boss'){s.boss.hp=s.boss.maxHp*2/3;step(s,.05);}
 else {Object.assign(s.player,{x:s.objects[0].x,z:s.objects[0].z});assert.ok(interact(s));}
}
function second(s){
 const ep=s.episode;
 if(ep.mode==='defend')advance(s,ep.count*2/3);
 else if(ep.mode==='boss'){s.boss.hp=0;step(s,.05);}
 else if(ep.mode==='collect'){
  for(const o of s.objects.filter(o=>o.state==='waiting')){
   Object.assign(s.player,{x:o.x,z:o.z});assert.ok(interact(s));
  }
 }else{
  Object.assign(s.objects[0],EXIT);
  Object.assign(s.player,{x:0,z:10});step(s,.05);
  assert.equal(s.objects[0].state,'secured');
 }
}
function gameplay(s){
 const {inventory,score,...rest}=s;
 return JSON.stringify(rest);
}

test('original Storybox is selectable and captures two distinct game-only milestones for each of 18 role/chapter contexts',()=>{
 const item=itemFor('storybox');
 assert.deepEqual([item.ready,item.effect,item.charges,item.cooldown],['utility','archive',2,8]);
 assert.equal(ARSENAL.length,58);assert.equal(UTILITY.length,18);
 assert.ok(catalogMatches(item,'utility','Storybox','Communications'));
 assert.equal(catalogMatches(item,'prototype','Storybox','Communications'),false);
 let checked=0;
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=createRun(ep,role,'runner','storybox');setup(s);
  denied(s,'archive-awaiting');assert.match(utilityGuide(s),/Storybox 0\/2 · Awaiting:/);
  first(s);
  assert.equal(s.status,'playing');
  assert.equal(utilityAvailability(s).available,true);assert.match(utilityGuide(s),/Ready to record:/);
  const before=gameplay(s),base=s.score,firstName=utilityStatus(s).archive.next;
  assert.ok(useUtility(s).ok);
  assert.equal(s.score,base+50);assert.equal(gameplay(s),before);
  assert.deepEqual(utilityStatus(s).archive.entries.map(x=>x.label),[firstName]);
  assert.equal(s.inventory.charges,1);assert.match(utilityGuide(s),/Recorded:/);
  denied(s,'cooldown');
  s.status='paused';const frozen=utilityStatus(s);step(s,.05);
  denied(s,'inactive');assert.deepEqual(utilityStatus(s),frozen);
  s.status='playing';s.time=s.inventory.nextAt;
  denied(s,'archive-awaiting');
  second(s);
  assert.equal(s.status,'playing');
  assert.equal(utilityAvailability(s).available,true);
  const secondName=utilityStatus(s).archive.next;assert.notEqual(secondName,firstName);
  const before2=gameplay(s),score2=s.score;
  assert.ok(useUtility(s).ok);assert.equal(s.score,score2+50);assert.equal(gameplay(s),before2);
  assert.equal(s.inventory.charges,0);assert.match(utilityGuide(s),/Archive complete/);
  const snapshot=utilityStatus(s).archive;
  assert.deepEqual(snapshot.entries.map(x=>x.label),[firstName,secondName]);
  snapshot.entries[0].label='changed';snapshot.entries.pop();
  assert.equal(utilityStatus(s).archive.entries.length,2);assert.equal(utilityStatus(s).archive.entries[0].label,firstName);
  s.time+=100;denied(s,'empty');s.status='complete';denied(s,'inactive');
  const restart=createRun(ep,role,'runner','storybox');
  assert.equal(restart.inventory.charges,2);assert.deepEqual(utilityStatus(restart).archive.entries,[]);
  checked++;
 }
 assert.equal(checked,18);
});

test('both already attained milestones may be archived once each, but inaccessible or failed missions never award bonus',()=>{
 for(const status of ['ready','paused','failed','complete']){
  const s=createRun(EPISODES[2],'don','runner','storybox');
  s.objects.forEach(o=>o.state='secured');s.status=status;denied(s,'inactive');
 }
 const s=createRun(EPISODES[2],'ally','runner','storybox');setup(s);
 s.objects.forEach(o=>o.state='secured');
 assert.ok(useUtility(s).ok);denied(s,'cooldown');assert.match(utilityGuide(s),/Unlocked, on cooldown:/);s.time=8;assert.match(utilityGuide(s),/Ready to record:/);
 assert.ok(useUtility(s).ok);assert.equal(s.score,100);
 assert.equal(new Set(utilityStatus(s).archive.entries.map(e=>e.id)).size,2);
 s.time=40;denied(s,'empty');
});

test('Storybox reuses its exact two-tier original PBR model, keeps dial animation coherent, and saves per role without new storage keys',()=>{
 const model=createAssetModel('storybox'),{near,far}=modelTriangleBudget(model);
 assert.deepEqual([near.triangles,near.meshes,far.triangles,far.meshes],[452,16,188,8]);
 for(const time of [0,.5,1.7,3]){
  animateAsset(model,time);
  const dialA=model.userData.near.userData.storyDial,dialB=model.userData.far.userData.storyDial;
  assert.equal(dialA.rotation.z,time*1.35);assert.deepEqual(dialA.rotation.toArray(),dialB.rotation.toArray());
 }
 for(const lod of [model.userData.near,model.userData.far])lod.traverse(m=>{
  if(m.isMesh){assert.ok(m.material.isMeshStandardMaterial);assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));}
 });
 disposeAsset(model);
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const locker=createLoadoutSession(storage);assert.ok(locker.equip('don','storybox'));assert.ok(locker.equip('ally','iris'));
 const opened=createLoadoutSession(storage);
 assert.equal(opened.selection('don'),'storybox');assert.equal(opened.selection('ally'),'iris');
 assert.equal(store.size,1);
});

