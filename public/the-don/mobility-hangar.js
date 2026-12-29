// Hangar presentation only. Pace and steering use the existing arcade craft values.
import {FLEET,reliefInfo} from './mobility-core.js';

const catalogIndex=new Map(FLEET.map((craft,index)=>[craft.id,index]));
const tried=(profile,id)=>Object.hasOwn(profile?.courses??{},id);
// Read only the available per-craft best scores, across roles and chapters.
// A zero-ring attempt is a real record; missing relief data is not a zero.
export function fleetRecord(craft,profile){
 const id=craft.id,attempted=tried(profile,id),relief=Boolean(reliefInfo(id));
 const rings=attempted?profile.courses[id]:null;
 const support=relief&&Object.hasOwn(profile?.support??{},id)?profile.support[id]:null;
 return {attempted,rings,support,relief,
  goalsMet:attempted&&rings===5&&(!relief||support===5)};
}
export const FLEET_PROGRESS_LABELS=Object.freeze({all:'All records',untried:'No available course record',rings:'Recorded · rings remaining',support:'Recorded · support remaining',complete:'Recorded · all bests maxed'});
function matchesProgress(record,progress){
 switch(progress){
  case 'untried':return !record.attempted;
  case 'rings':return record.attempted&&record.rings<5;
  case 'support':return record.attempted&&record.relief&&record.support!==5;
  case 'complete':return record.goalsMet;
  default:return true;
 }
}
// Use existing fictional names, course descriptions and station labels. Alias
// only broad domains so a player can find a craft without knowing its name.
const domainWords=Object.freeze({air:'air aircraft flight',personal:'air personal flyer flight',surface:'sea marine water surface',ground:'land ground relief',land:'land ground cave',sub:'sea marine water underwater submarine'});
// Facet counts use the same category/search scope as the result list.
// Rings and support can overlap: each count is an independent filter.
export function browseFleet({kind='all',order='catalog',embedded=false,profile,query='',progress='all'}={}){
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
 const counts=Object.fromEntries(Object.keys(FLEET_PROGRESS_LABELS).map(key=>[key,0]));
 const available=[];
 for(const craft of pool){
  const record=fleetRecord(craft,profile);
  for(const key of Object.keys(counts))if(matchesProgress(record,key))counts[key]++;
  if(matchesProgress(record,progress))available.push(craft);
 }
 const crafts=available.sort((a,b)=>rank(a,b)||catalogIndex.get(a.id)-catalogIndex.get(b.id));
 return {crafts,counts};
}
export function orderedFleet(options){return browseFleet(options).crafts;}
export function fleetSelection(craft,profile,persistent=true){
 const checked=tried(profile,craft.id);
 const support=reliefInfo(craft.id);
 const stats='Max arcade pace '+craft.speed+' · Steering '+craft.handling.toFixed(2)+'×';
 const result=checked?(profile.courses[craft.id]+'/5 rings'):'No recorded course';
 const relief=support&&Object.hasOwn(profile?.support??{},craft.id)?' · '+profile.support[craft.id]+'/5 support': '';
 return {stats,record:(persistent?'Local best (all roles and episodes): ':'Course best (local save unavailable): ')+result+relief};
}
// A reference is a read-only view of the actual arcade fleet, not a second
// active vehicle. Validate both IDs rather than using fleetFor's fallback.
export function fleetComparison(referenceId,selectedId,{profile,persistent=true,embedded=false}={}){
 const find=id=>FLEET.find(c=>c.id===id&&(!embedded||c.kind==='land'));
 const reference=find(referenceId);
 if(!reference)return null;
 const selected=selectedId!==referenceId?find(selectedId):null;
 const fields=[
  ['Domain',c=>({air:'Air',personal:'Personal flight',surface:'Surface water',ground:'Ground relief',land:'Cave',sub:'Underwater'})[c.kind]],
  ['Station',c=>c.station],
  ['Arcade pace',c=>String(c.speed)],
  ['Arcade steering',c=>c.handling.toFixed(2)+'×'],
  ['Course activity',c=>reliefInfo(c.id)?.[2]??'Checkpoint rings'],
  ['Best rings',c=>tried(profile,c.id)?profile.courses[c.id]+'/5':'Not recorded'],
  ['Best support',c=>!reliefInfo(c.id)?'Not applicable':Object.hasOwn(profile?.support??{},c.id)?profile.support[c.id]+'/5':'Not recorded']
 ];
 return {referenceId:reference.id,selectedId:selected?.id??null,reference:reference.name,selected:selected?.name??null,
  rows:fields.map(([label,value])=>[label,value(reference),selected?value(selected):'—']),
  note:persistent?'Course bests across all roles and episodes. Fictional arcade values, not actual vehicle specifications.':'Course bests include this session; local save unavailable. Fictional arcade values, not actual vehicle specifications.'};
}
// A pinned comparison remains a mounted read-only table during record refreshes.
// Preserve row and cell identities; only change the text that actually changed.
// If rows/cells were externally replaced, reconstruct the semantic table.
const comparisonRows=new WeakMap();
export function renderFleetComparison(body,view){
 if(!view){
  if(body.children.length)body.replaceChildren();
  comparisonRows.delete(body);
  return;
 }
 const previous=comparisonRows.get(body);
 if(previous?.length===view.rows.length&&body.children.length===view.rows.length&&
  previous.every(({row,cells},i)=>row===body.children[i]&&row.children.length===cells.length&&
   cells.every((cell,j)=>cell===row.children[j])&&cells[0].getAttribute?.('scope')==='row')){
  previous.forEach(({cells},i)=>cells.forEach((cell,j)=>{
   const value=view.rows[i][j];
   if(cell.textContent!==value)cell.textContent=value;
  }));
  return;
 }
 const doc=body.ownerDocument,rows=[];
 body.replaceChildren();
 for(const [label,reference,selected] of view.rows){
  const row=doc.createElement('tr'),name=doc.createElement('th'),a=doc.createElement('td'),b=doc.createElement('td');
  name.setAttribute('scope','row');name.textContent=label;a.textContent=reference;b.textContent=selected;
  row.append(name,a,b);body.append(row);
  rows.push({row,cells:[name,a,b]});
 }
 comparisonRows.set(body,rows);
}
// Same ordered results may receive newer course records without changing their
// identity. Keep those native controls mounted (including keyboard/controller
// focus), update only changed labels, and avoid reallocating their DOM trees.
// A changed membership/order or profile-presence still rebuilds as before,
// but restores focus to a surviving craft or the caller’s safe filter.
const fleetRows=new WeakMap();
function fleetRecordLabel(craft,profile){
 const record=fleetRecord(craft,profile);
 return !record.attempted?'No available course record':
  'Best rings '+record.rings+'/5'+(record.relief?' · Support '+(record.support===null?'not recorded':record.support+'/5'):'');
}
export function renderFleetList(host,crafts,chosen,onSelect,profile,focusFallback=null){
 const previous=fleetRows.get(host),withRecords=Boolean(profile);
 if(previous&&previous.withRecords===withRecords&&previous.rows.length===crafts.length&&
  host.children.length===crafts.length&&previous.rows.every(({craft,button,children,staticText,handler},index)=>
   craft===crafts[index]&&button===host.children[index]&&button.dataset.craft===craft.id&&button.type==='button'&&
   button.onclick===handler&&button.children.length===children.length&&children.every((child,j)=>child===button.children[j])&&
   staticText.every((value,j)=>children[j].textContent===value))){
  // One mutable dispatch target for the mounted view: no new handlers on
  // record refresh, but every click uses the current selection callback.
  previous.select=onSelect;
  for(const {craft,button,label} of previous.rows){
   const pressed=String(craft.id===chosen);
   if(button.getAttribute?.('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
   if(label){
    const text=fleetRecordLabel(craft,profile);
    if(label.textContent!==text)label.textContent=text;
   }
  }
  return;
 }
 const doc=host.ownerDocument,rows=[],view={withRecords,rows,select:onSelect};
 // A storage event may reorder the untried list or remove a completed
 // craft while its native action has focus. Track only a genuinely mounted
 // row, not a stale dataset, and do not move focus from other controls.
 const active=doc.activeElement;
 const focused=previous?.rows.find(({button,craft})=>button===active&&
  button.dataset.craft===craft.id&&Array.from(host.children).includes(button));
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
  let label=null;
  if(withRecords){
   label=doc.createElement('small');label.className='fleet-record';
   label.textContent=fleetRecordLabel(craft,profile);button.append(label);
  }
  const handler=()=>view.select(craft.id);
  button.onclick=handler;
  const children=[...button.children],staticText=children.slice(0,label?-1:children.length).map(child=>child.textContent);
  host.append(button);rows.push({craft,button,label,children,staticText,handler});
 }
 fleetRows.set(host,view);
 // A synchronous blur listener may have already put focus somewhere useful;
 // respect that decision. Never activate the replacement or its fallback.
 if(focused&&(!doc.activeElement||doc.activeElement===doc.body||doc.activeElement===active)){
  const target=rows.find(({craft})=>craft===focused.craft)?.button??focusFallback;
  if(target&&!target.disabled)target.focus?.({preventScroll:true});
 }
}
