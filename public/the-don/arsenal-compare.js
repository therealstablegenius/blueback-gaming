// Read-only briefing comparison using the canonical inventory and chapter rules.
// No equipment duplication, persistence, live state or external specifications.
import {itemFor,utilityChapterFit} from './arsenal.js';
function summary(id,chapter){
 const item=itemFor(id);
 if(item?.ready!=='utility')return null;
 const fit=utilityChapterFit(item,chapter);
 const noun=item.effect==='care-checkin'?'check-in':'charge';
 return {
  id:item.id,name:item.name,domain:item.domain,description:item.description,
  compatible:fit.compatible,capacity:fit.capacity,
  allowance:fit.capacity+' '+noun+(fit.capacity===1?'':'s'),
  recharge:fit.compatible?item.cooldown+'s':'Not applicable',
  note:fit.note||'Activation still depends on mission conditions.'
 };
}
export function utilityComparison(equippedId,candidateId,chapter){
 if(equippedId===candidateId)return null;
 const equipped=summary(equippedId,chapter),candidate=summary(candidateId,chapter);
 if(!equipped||!candidate)return null;
 return {equipped,candidate};
}

// Read-only campaign plan. Use the same briefing snapshot and compatibility
// contract as the actual equipped utility. Never refresh or persist from here.
export function campaignLoadoutPlan(loadout,role,chapters){
 return chapters.map(chapter=>{
  const entry=summary(loadout.selection(role,chapter.id),chapter);
  return {...entry,episode:chapter.id,chapter:chapter.name,pinned:loadout.hasOverride(role,chapter.id)};
 });
}

// Forecast the existing Equip action, not the episode-only Pin action.
// Read only the current briefing session: pending unsaved edits and pins
// count, but neither storage nor the other role is refreshed or written.
export function comparisonEquipImpact(loadout,role,episode,candidateId,chapters){
 if(!['don','ally'].includes(role)||!chapters.some(chapter=>chapter.id===episode))return null;
 const candidate=itemFor(candidateId);
 if(candidate?.ready!=='utility'||loadout.selection(role,episode)===candidateId)return null;
 const pinned=loadout.hasOverride(role,episode);
 const affected=chapters.filter(chapter=>pinned?chapter.id===episode:!loadout.hasOverride(role,chapter.id)).map(chapter=>({
  episode:chapter.id,
  before:utilityChapterFit(itemFor(loadout.selection(role,chapter.id)),chapter).compatible,
  after:utilityChapterFit(candidate,chapter).compatible
 }));
 return {pinned,affected,
  unavailable:affected.filter(row=>!row.after).map(row=>row.episode),
  newlyUnavailable:affected.filter(row=>row.before&&!row.after).map(row=>row.episode),
  newlyAvailable:affected.filter(row=>!row.before&&row.after).map(row=>row.episode)
 };
}
