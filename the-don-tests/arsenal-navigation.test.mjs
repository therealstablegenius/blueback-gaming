import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,interact,EXIT} from '../public/the-don/game-core.js';
import {itemFor,useUtility,utilityAvailability,utilityGuide,utilityStatus} from '../public/the-don/arsenal.js';

const nav=s=>utilityStatus(s).navigation;
const mission=s=>JSON.stringify({player:s.player,ally:s.ally,beacon:s.beacon,boss:s.boss,objects:s.objects,progress:s.progress,extraction:s.extraction,score:s.score});
const activate=s=>{
 const before=mission(s);
 assert.ok(useUtility(s).ok);
 assert.equal(mission(s),before,'navigation cannot advance or alter a mission');
};
test('Iris and Lifeline report distinct existing arena objectives in all 36 chapter/role/item contexts',()=>{
 const irisKinds={rescue:'contact',escort:'contact',collect:'module',defend:'relay',boss:'challenge'};
 for(const ep of EPISODES)for(const role of ['don','ally'])for(const id of ['iris','lifeline']){
  const s=createRun(ep,role,'recruit',id);
  assert.equal(nav(s),null);assert.equal(utilityGuide(s),'');
  activate(s);
  const before=JSON.stringify(s),v=nav(s);
  assert.equal(v.kind,id==='iris'?irisKinds[ep.mode]:'gate');
  assert.ok(v.range>0);assert.match(v.direction,/^(N|NE|E|SE|S|SW|W|NW)$/);
  assert.deepEqual(Object.keys(v),['kind','label','direction','range','inReach']);
  assert.ok(utilityGuide(s).includes(v.label));
  assert.equal(JSON.stringify(s),before);
  assert.equal(utilityStatus(s).charges,2);
  assert.equal(utilityStatus(s).effectRemaining,id==='iris'?6:8);
  if(id==='lifeline')assert.match(v.label,ep.mode==='defend'?/Relay objective/i:/Objective pending/i);
  if(v.kind==='challenge')assert.equal(v.inReach,null);
  v.label='local copy';assert.notEqual(nav(s).label,'local copy');
 }
});
test('Iris follows real contact and escort state transitions across all survivor chapters and both roles',()=>{
 for(const ep of EPISODES.filter(e=>['rescue','escort'].includes(e.mode)))for(const role of ['don','ally']){
  const s=createRun(ep,role,'recruit','iris');
  const person=s.objects[0];
  // Walk the actual deterministic simulation; no state teleport or objective edits.
  const walk=(target,limit)=>{
   for(let i=0;i<limit&&s.status==='playing'&&Math.hypot(s.player.x-target.x,s.player.z-target.z)>=2;i++)
    step(s,.05,{x:target.x-s.player.x,z:target.z-s.player.z});
  };
  walk(person,140);assert.equal(s.status,'playing');activate(s);
  assert.equal(nav(s).kind,'contact');assert.equal(nav(s).inReach,true);
  assert.ok(interact(s));assert.equal(person.state,'following');
  assert.equal(nav(s).kind,'gate');assert.match(nav(s).label,/Escort to evacuation gate/);
  const afterContact=s.progress;assert.equal(afterContact,0);
  walk(EXIT,160);
  // The follower model must reach the gate itself, not merely the player.
  for(let i=0;i<100&&s.status==='playing'&&person.state!=='secured';i++)step(s,.05);
  assert.equal(person.state,'secured');assert.equal(s.progress,1);
  if(ep.count>1){
   while(s.status==='playing'&&s.time<s.inventory.nextAt)step(s,.05);
   assert.equal(s.status,'playing');activate(s);
   assert.equal(nav(s).kind,'contact');assert.match(nav(s).label,/Survivor contact/);
  }else assert.equal(s.status,'complete');
 }
});
test('Iris exact reach boundary matches existing contact/collection and relay rules; extraction and pending gates differ',()=>{
 for(const role of ['don','ally']){
  for(const ep of EPISODES.filter(e=>e.mode==='collect')){
   const s=createRun(ep,role,'recruit','iris'),obj=s.objects[0];
   // Boundary fixture contrasts with the real core-step cases above.
   Object.assign(s.player,{x:obj.x+4,z:obj.z});activate(s);
   assert.equal(nav(s).kind,'module');assert.equal(nav(s).inReach,false);
   assert.equal(interact(s),false);
   s.player.x-=.01;assert.equal(nav(s).inReach,true);assert.ok(interact(s));
   for(const o of s.objects.slice(1)){Object.assign(s.player,{x:o.x,z:o.z});assert.ok(interact(s));}
   step(s,.01);assert.equal(s.extraction,true);assert.equal(nav(s).kind,'gate');
  }
  const relay=createRun(EPISODES[1],role,'recruit','iris');activate(relay);
  Object.assign(relay.player,{x:relay.beacon.x+11,z:relay.beacon.z});assert.equal(nav(relay).inReach,false);
  relay.player.x-=.01;assert.equal(nav(relay).inReach,true);
  const gate=createRun(EPISODES[2],role,'recruit','lifeline');activate(gate);
  Object.assign(gate.player,{x:EXIT.x+5,z:EXIT.z});assert.equal(nav(gate).inReach,false);
  gate.player.x-=.01;assert.equal(nav(gate).inReach,true);assert.match(nav(gate).label,/Objective pending/);
  for(const o of gate.objects){Object.assign(gate.player,{x:o.x,z:o.z});assert.ok(interact(gate));}
  step(gate,.01);assert.equal(gate.extraction,true);assert.match(nav(gate).label,/Extraction gate open/);
 }
});
test('navigation is attempt-local, pauses and expires on game time, and never shows stale terminal cues',()=>{
 for(const id of ['iris','lifeline']){
  const s=createRun(EPISODES[0],'ally','runner',id),ttl=id==='iris'?6:8;
  assert.equal(itemFor(id).charges,3);
  activate(s);const before=JSON.stringify(s);
  assert.equal(useUtility(s).ok,false);assert.equal(JSON.stringify(s),before);
  s.status='paused';const frozen=utilityStatus(s);step(s,.08);
  assert.deepEqual(utilityStatus(s),frozen);assert.equal(useUtility(s).ok,false);
  s.status='playing';s.time=ttl-.01;assert.ok(nav(s));
  s.time=ttl;assert.equal(nav(s),null);assert.equal(utilityGuide(s),'');
  s.time=itemFor(id).cooldown;activate(s);
  s.status='failed';assert.equal(nav(s),null);assert.equal(utilityGuide(s),'');assert.equal(utilityAvailability(s).code,'inactive');
  const retry=createRun(EPISODES[0],'ally','runner',id);
  assert.equal(nav(retry),null);assert.equal(utilityStatus(retry).charges,3);
 }
});
