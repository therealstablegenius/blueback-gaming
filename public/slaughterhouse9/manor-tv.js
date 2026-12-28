// Each receiver can use its own preset or follow a daily Kansas City lineup.
// Only an explicitly packaged house film can load alongside the camera feeds.
import {lineup} from './manor-lineup.js';
export const channels=[
  ['house','Mansion cam'],['horses','Stable cam'],['cattle','Cattle cam'],
  ['yard','Goat & hen cam'],['guide','Blueback guide'],['film','House film'],['off','Screen off']
];
export const periods=['6 am – noon','Noon – 6 pm','6 pm – midnight','Midnight – 6 am'];
export const tvKey='sh9.mansion-tv.v1';
export const defaults=['horses','cattle','house','guide'];
const valid=id=>channels.some(([key])=>key===id);
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'2-digit',hourCycle:'h23'});
export const slot=(date=new Date())=>Math.floor(((Number(clock.format(date))+18)%24)/6);
export function programming(store,room){
  let all={};
  try{all=JSON.parse(store.getItem(tvKey)||'{}')||{};}catch{}
  const s=all[room];
  return {
    mode:valid(s?.mode)?s.mode:'auto',
    plan:defaults.map((id,i)=>valid(s?.plan?.[i])?s.plan[i]:(valid(lineup[room]?.[i])?lineup[room][i]:id))
  };
}
export function saveProgram(store,room,mode,plan){
  if(!['cedar','lantern','crown'].includes(room)||(!valid(mode)&&mode!=='auto')||
     !Array.isArray(plan)||plan.length!==4||!plan.every(valid))throw Error('Invalid program');
  const all=JSON.parse(store.getItem(tvKey)??'{}');
  if(!all||typeof all!=='object'||Array.isArray(all))throw Error('Invalid TV data');
  all[room]={mode,plan};store.setItem(tvKey,JSON.stringify(all));
}
export const onAir=(config,date)=>config.mode==='auto'?config.plan[slot(date)]:config.mode;

// Only enumerated station IDs are exported. No file paths, save data or video.
export function exportLineup(store){
  const plans=Object.fromEntries(['cedar','lantern','crown'].map(room=>[room,programming(store,room).plan]));
  const film=Object.values(plans).some(plan=>plan.includes('film'));
  return 'export const houseFilm='+film+';\nexport const lineup='+JSON.stringify(plans,null,2)+';\n';
}
