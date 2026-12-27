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
