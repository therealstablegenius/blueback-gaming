import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {ARSENAL,UTILITY,utilityChapterFit} from '../public/the-don/arsenal.js';
import {utilityComparison} from '../public/the-don/arsenal-compare.js';
test('all distinct utility pairs across nine chapters use canonical fit, capacity and recharge without mutation',()=>{
 let combinations=0;
 for(const chapter of EPISODES)for(const equipped of UTILITY)for(const candidate of UTILITY){
  const view=utilityComparison(equipped.id,candidate.id,chapter);
  if(equipped===candidate){assert.equal(view,null);continue;}
  for(const [entry,item] of [[view.equipped,equipped],[view.candidate,candidate]]){
   const fit=utilityChapterFit(item,chapter);
   assert.equal(entry.compatible,fit.compatible);
   assert.equal(entry.capacity,fit.capacity);assert.equal(entry.description,item.description);
   assert.equal(entry.recharge,fit.compatible?item.cooldown+'s':'Not applicable');
   assert.equal(entry.allowance,fit.capacity+' '+(item.effect==='care-checkin'?'check-in':'charge')+(fit.capacity===1?'':'s'));
  }
  combinations++;
 }
 assert.equal(combinations,9*UTILITY.length*(UTILITY.length-1));
});
test('non-utility IDs, duplicate IDs and unknown IDs do not create misleading comparison slots',()=>{
 const chapter=EPISODES[0];
 for(const bad of [null,'missing',...ARSENAL.filter(i=>i.ready!=='utility').map(i=>i.id)]){
  assert.equal(utilityComparison('iris',bad,chapter),null);
  assert.equal(utilityComparison(bad,'iris',chapter),null);
 }
 assert.equal(utilityComparison('iris','iris',chapter),null);
});

import {campaignLoadoutPlan} from '../public/the-don/arsenal-compare.js';
import {createLoadoutSession,STORE_KEY} from '../public/the-don/arsenal.js';
test('campaign plan reports actual pinned/default utility, chapter-fit and capacity for every utility/role/chapter without writing or refreshing',()=>{
 let reads=0,writes=0,raw=null;
 const locker=createLoadoutSession({getItem:key=>{assert.equal(key,STORE_KEY);reads++;return raw},setItem:(key,value)=>{assert.equal(key,STORE_KEY);writes++;raw=value}});
 for(const role of ['don','ally'])for(const item of UTILITY){
  assert.ok(locker.equip(role,item.id));
  for(const ep of EPISODES)assert.ok(locker.equipEpisode(role,ep.id,item.id));
  const before=[reads,writes,raw];
  const rows=campaignLoadoutPlan(locker,role,EPISODES);
  assert.equal(rows.length,9);
  for(const [i,entry] of rows.entries()){
   const chapter=EPISODES[i],fit=utilityChapterFit(item,chapter);
   assert.equal(entry.episode,chapter.id);assert.equal(entry.chapter,chapter.name);
   assert.equal(entry.id,item.id);assert.equal(entry.pinned,true);
   assert.equal(entry.compatible,fit.compatible);assert.equal(entry.capacity,fit.capacity);
   assert.equal(entry.recharge,fit.compatible?item.cooldown+'s':'Not applicable');
  }
  assert.deepEqual([reads,writes,raw],before);
  for(const ep of EPISODES)assert.ok(locker.clearEpisode(role,ep.id));
  assert.ok(campaignLoadoutPlan(locker,role,EPISODES).every(entry=>!entry.pinned&&entry.id===item.id));
 }
});
