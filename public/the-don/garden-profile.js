// Local game achievements only; never account data or real-world records.
import {FLEET,reliefInfo} from './mobility-core.js';
export const GARDEN_KEY='bb-the-don-living-garden-v1';
export const GARDEN_STATIONS=Object.freeze(['globe','hangar','marine','clinic','workshop','conservatory','archive','transit','skyshield','mess','entertainment']);
export const DEFENSE_IDS=Object.freeze(['harbor','valley','district']);
const integer=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
const list=(arr,allowed)=>Array.isArray(arr)?[...new Set(arr.filter(x=>allowed.includes(x)))]:[];
const map=(value,keys,max)=>Object.fromEntries(keys.filter(k=>value&&Object.hasOwn(value,k)).map(k=>[k,integer(value[k],max)]));
export function normalizeGarden(value){
 const v=value&&typeof value==='object'?value:{};
 return {visited:list(v.visited,GARDEN_STATIONS),courses:map(v.courses,FLEET.map(c=>c.id),5),support:map(v.support,FLEET.filter(c=>reliefInfo(c.id)).map(c=>c.id),5),rescued:map(v.rescued,Array.from({length:9},(_,i)=>String(i+1)),9),defense:map(v.defense,DEFENSE_IDS,6),commendations:list(v.commendations,['cipher','garden-tour']),choices:list(v.choices,['aid','research','exploration']),meals:integer(v.meals,999),morale:integer(v.morale??75,100),lastMeal:typeof v.lastMeal==='string'&&['harvest','roast','pasta','fruit'].includes(v.lastMeal)?v.lastMeal:null};
}
export function readGarden(storage){try{return normalizeGarden(JSON.parse(storage.getItem(GARDEN_KEY)||'{}'))}catch{return normalizeGarden({})}}
export function updateGarden(storage,mutate){const p=readGarden(storage);mutate(p);const next=normalizeGarden(p);try{storage.setItem(GARDEN_KEY,JSON.stringify(next))}catch{}return next}
export const visitGarden=(storage,id)=>updateGarden(storage,p=>{p.visited.push(id);if(p.visited.length>=GARDEN_STATIONS.length&&GARDEN_STATIONS.every(s=>p.visited.includes(s)))p.commendations.push('garden-tour')});
export const recordCourse=(storage,id,cleared)=>updateGarden(storage,p=>{if(FLEET.some(c=>c.id===id))p.courses[id]=Math.max(p.courses[id]||0,integer(cleared,5))});
export function recordMobility(storage,id,cleared,supported=0){
 return updateGarden(storage,p=>{
  if(!FLEET.some(c=>c.id===id))return;
  const gates=integer(cleared,5);p.courses[id]=Math.max(p.courses[id]||0,gates);
  if(reliefInfo(id))p.support[id]=Math.max(p.support[id]||0,Math.min(gates,integer(supported,5)));
 });
}
export const recordRescue=(storage,episode,count)=>updateGarden(storage,p=>{if(Number.isInteger(episode)&&episode>=1&&episode<=9)p.rescued[episode]=Math.max(p.rescued[episode]||0,integer(count,9))});
export const recordDefense=(storage,id,safe)=>updateGarden(storage,p=>{if(DEFENSE_IDS.includes(id))p.defense[id]=Math.max(p.defense[id]||0,integer(safe,6))});
export function gardenStats(profile){const p=normalizeGarden(profile);return{visits:p.visited.length,showcase:Object.values(p.courses).filter(n=>n>=3).length,courseGates:Object.values(p.courses).reduce((n,x)=>n+x,0),rescued:Object.values(p.rescued).reduce((n,x)=>n+x,0),protected:Object.values(p.defense).reduce((n,x)=>n+x,0),commendations:p.commendations.length}}

