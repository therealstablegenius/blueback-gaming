// Hangar presentation only. Pace and steering use the existing arcade craft values.
import {FLEET,reliefInfo} from './mobility-core.js';

const catalogIndex=new Map(FLEET.map((craft,index)=>[craft.id,index]));
const tried=(profile,id)=>Object.hasOwn(profile?.courses??{},id);
// Use existing fictional names, course descriptions and station labels. Alias
// only broad domains so a player can find a craft without knowing its name.
const domainWords=Object.freeze({air:'air aircraft flight',personal:'air personal flyer flight',surface:'sea marine water surface',ground:'land ground relief',land:'land ground cave',sub:'sea marine water underwater submarine'});
export function orderedFleet({kind='all',order='catalog',embedded=false,profile,query=''}={}){
 const terms=String(query??'').trim().toLowerCase().split(/\s+/).filter(Boolean);
 const pool=FLEET.filter(c=>{
  if(!(embedded?c.kind==='land':kind==='relief'?Boolean(reliefInfo(c.id)):kind==='all'||c.kind===kind))return false;
  if(!terms.length)return true;
  const text=[c.id,c.name,c.kind,c.style,c.station,domainWords[c.kind],...(reliefInfo(c.id)??[])].join(' ').toLowerCase();
  return terms.every(term=>text.includes(term));
 });
 const compare={
  pace:(a,b)=>b.speed-a.speed,
  steering:(a,b)=>b.handling-a.handling,
  untried:(a,b)=>Number(tried(profile,a.id))-Number(tried(profile,b.id))
 };
 const rank=Object.hasOwn(compare,order)?compare[order]:()=>0;
 return pool.sort((a,b)=>rank(a,b)||catalogIndex.get(a.id)-catalogIndex.get(b.id));
}
export function fleetSelection(craft,profile,persistent=true){
 const checked=tried(profile,craft.id);
 const support=reliefInfo(craft.id);
 const stats='Max arcade pace '+craft.speed+' · Steering '+craft.handling.toFixed(2)+'×';
 const result=checked?(profile.courses[craft.id]+'/5 rings'):'No recorded course';
 const relief=support&&Object.hasOwn(profile?.support??{},craft.id)?' · '+profile.support[craft.id]+'/5 support': '';
 return {stats,record:(persistent?'Local best (all roles and episodes): ':'Course best (local save unavailable): ')+result+relief};
}
export function renderFleetList(host,crafts,chosen,onSelect){
 const doc=host.ownerDocument;
 host.replaceChildren();
 for(const craft of crafts){
  const button=doc.createElement('button'),name=doc.createElement('strong'),station=doc.createElement('small'),stats=doc.createElement('small');
  button.type='button';button.dataset.craft=craft.id;
  button.setAttribute('aria-pressed',String(craft.id===chosen));
  name.textContent=craft.name;station.textContent=craft.station;
  stats.textContent='Pace '+craft.speed+' · Steering '+craft.handling.toFixed(2)+'×';
  stats.className='fleet-stats';
  button.append(name,station,stats);
  const relief=reliefInfo(craft.id);
  if(relief){const support=doc.createElement('small');support.className='fleet-support';support.textContent=relief[2];button.append(support)}
  button.onclick=()=>onSelect(craft.id);
  host.append(button);
 }
}
