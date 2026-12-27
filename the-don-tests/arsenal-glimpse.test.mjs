import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,interact,step,EXIT} from '../public/the-don/game-core.js';
import {itemFor,useUtility,utilityGuide,utilityStatus,utilityAvailability} from '../public/the-don/arsenal.js';

const missionState=s=>JSON.stringify({objects:s.objects,progress:s.progress,score:s.score,extraction:s.extraction,shield:s.shield,player:s.player,ally:s.ally,beacon:s.beacon,boss:s.boss});
const report=(s,expected)=>{
  const before=JSON.stringify(s);
  assert.equal(utilityGuide(s),expected);
  assert.equal(JSON.stringify(s),before,'reading the fictional scene cannot change it');
};
test('Glimpse reports the actual chapter objective in all 18 role/episode contexts and tracks changes read-only',()=>{
 for(const chapter of EPISODES)for(const role of ['don','ally']){
  const s=createRun(chapter,role,'runner','glimpse');
  assert.equal(utilityGuide(s),'');
  const before=missionState(s);
  assert.ok(useUtility(s).ok);
  assert.equal(missionState(s),before);
  assert.equal(utilityStatus(s).effect,'survey');
  assert.equal(utilityStatus(s).effectRemaining,8);
  const count=s.objects.length,mode=chapter.mode;
  if(mode==='rescue'||mode==='escort'){
   report(s,'Survivors: '+count+' waiting · 0 following · 0/'+count+' safe');
   // Position the test player at a preexisting fictional objective; its
   // contact and safe arrival still use the actual campaign interactions.
   Object.assign(s.player,{x:s.objects[0].x,z:s.objects[0].z});
   assert.ok(interact(s));
   report(s,'Survivors: '+(count-1)+' waiting · 1 following · 0/'+count+' safe');
   Object.assign(s.player,EXIT);Object.assign(s.objects[0],EXIT);
   step(s,.01);
   report(s,'Survivors: '+(count-1)+' waiting · 0 following · 1/'+count+' safe');
  }else if(mode==='collect'){
   report(s,'Modules: 0/'+count+' secured · '+count+' remaining');
   Object.assign(s.player,{x:s.objects[0].x,z:s.objects[0].z});
   assert.ok(interact(s));
   report(s,'Modules: 1/'+count+' secured · '+(count-1)+' remaining');
   for(const object of s.objects.slice(1)){Object.assign(s.player,{x:object.x,z:object.z});assert.ok(interact(s));}
   report(s,'Modules: '+count+'/'+count+' secured · 0 remaining');
  }else if(mode==='defend'){
   report(s,'Relay: 0/'+chapter.count+'s · Beacon 100%');
   // Unit fixture: partial relay progress and a fractional beacon value.
   s.progress=4.9;s.beacon.hp=66.4;
   report(s,'Relay: 4/'+chapter.count+'s · Beacon 66%');
  }else{
   report(s,'Automaton active · Integrity 100%');
   s.boss.hp=1;
   report(s,'Automaton active · Integrity 1%');
   s.boss.hp=0;
   report(s,'Automaton disabled · Extraction');
  }
  assert.equal(utilityStatus(s).charges,2);
  assert.equal(utilityAvailability(s).code,s.status==='playing'?'cooldown':'inactive');
 }
});
test('Glimpse is finite: no refresh by reading or reusing, 8-second scan and 12-second cooldown, pause and retry safe',()=>{
 const s=createRun(EPISODES[0],'don','runner','glimpse');
 assert.equal(itemFor('glimpse').charges,3);
 assert.equal(itemFor('glimpse').cooldown,12);
 assert.match(itemFor('glimpse').description,/No real camera access/);
 for(let index=0;index<3;index++){
  s.time=index*12;
  assert.ok(useUtility(s).ok);assert.equal(s.inventory.charges,2-index);
  const snapshot=JSON.stringify(s);
  assert.ok(utilityGuide(s));
  assert.equal(useUtility(s).ok,false);
  assert.equal(JSON.stringify(s),snapshot);
  s.status='paused';step(s,.08);
  assert.equal(s.time,index*12);
  assert.equal(utilityStatus(s).effectRemaining,8);
  s.status='playing';s.time=index*12+7.999;
  assert.ok(utilityGuide(s));
  s.time=index*12+8;
  report(s,'');
  assert.equal(utilityStatus(s).effect,null);
  assert.equal(useUtility(s).ok,false);
 }
 s.time=36;assert.equal(utilityAvailability(s).code,'empty');assert.equal(useUtility(s).ok,false);
 assert.equal(createRun(EPISODES[0],'don','runner','glimpse').inventory.charges,3);
});
