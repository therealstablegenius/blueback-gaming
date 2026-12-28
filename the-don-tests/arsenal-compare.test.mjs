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

import {comparisonEquipImpact} from '../public/the-don/arsenal-compare.js';
test('comparison impact forecasts only the exact edited scope for every distinct utility, role and chapter',()=>{
 let raw=null,reads=0,writes=0,cases=0;
 const locker=createLoadoutSession({getItem:()=>{reads++;return raw},setItem:(_,value)=>{writes++;raw=value}});
 // Include pinned-but-identical defaults: a pin is a scope, not a value comparison.
 for(const role of ['don','ally'])for(const original of UTILITY){
  locker.equip(role,original.id);
  for(const chapter of EPISODES){
   if(chapter.id%3===0)locker.equipEpisode(role,chapter.id,original.id);
   else if(locker.hasOverride(role,chapter.id))locker.clearEpisode(role,chapter.id);
  }
  for(const episode of EPISODES)for(const candidate of UTILITY){
   if(candidate===original)continue;
   const before=[raw,reads,writes];
   const impact=comparisonEquipImpact(locker,role,episode.id,candidate.id,EPISODES);
   const pinned=locker.hasOverride(role,episode.id);
   const affected=EPISODES.filter(ep=>pinned?ep.id===episode.id:!locker.hasOverride(role,ep.id));
   const expected=affected.map(ep=>({
    episode:ep.id,
    before:utilityChapterFit(original,ep).compatible,
    after:utilityChapterFit(candidate,ep).compatible
   }));
   assert.equal(impact.pinned,pinned);
   assert.deepEqual(impact.affected,expected);
   assert.deepEqual(impact.unavailable,expected.filter(row=>!row.after).map(row=>row.episode));
   assert.deepEqual(impact.newlyUnavailable,expected.filter(row=>row.before&&!row.after).map(row=>row.episode));
   assert.deepEqual(impact.newlyAvailable,expected.filter(row=>!row.before&&row.after).map(row=>row.episode));
   assert.deepEqual([raw,reads,writes],before,'preview does not access storage');
   cases++;
  }
 }
 assert.equal(cases,2*UTILITY.length*(UTILITY.length-1)*EPISODES.length);
 assert.equal(comparisonEquipImpact(locker,'don',0,'iris',EPISODES),null);
 assert.equal(comparisonEquipImpact(locker,'don',1,'missing',EPISODES),null);
 assert.equal(comparisonEquipImpact(locker,'invalid',1,'iris',EPISODES),null);
});

test('impact follows session-only preferences and leaves the other role and pins untouched',()=>{
 const locker=createLoadoutSession({getItem:()=>null,setItem:()=>{throw Error('blocked')}});
 locker.equip('don','float');
 locker.equipEpisode('don',3,'trace-gloves');
 locker.equipEpisode('ally',2,'glyph');
 const preview=comparisonEquipImpact(locker,'don',1,'sable-kit',EPISODES);
 assert.equal(preview.pinned,false);
 assert.ok(!preview.affected.some(row=>row.episode===3));
 assert.ok(preview.newlyUnavailable.includes(1));
 assert.ok(preview.newlyAvailable.includes(2));
 assert.equal(locker.selection('don',1),'float');
 assert.equal(locker.selection('don',3),'trace-gloves');
 assert.equal(locker.selection('ally',2),'glyph');
 assert.equal(locker.saved(),false);
 assert.equal(comparisonEquipImpact(locker,'don',1,'float',EPISODES),null);
 const pinned=comparisonEquipImpact(locker,'don',3,'float',EPISODES);
 assert.deepEqual(pinned.unavailable,[3]);
 assert.deepEqual(pinned.newlyUnavailable,[3]);
 assert.equal(pinned.pinned,true);
});
