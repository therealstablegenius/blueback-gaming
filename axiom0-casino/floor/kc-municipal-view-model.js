// Shared presentation adapter. No physical GPS, real dispatch, payment, calendar or network.
import { Municipal } from './kc-municipal-core.js';
export const STORAGE_KEY = 'bb-kc-municipal-tours-v1';
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export function simLabel(n) {
  if (!Number.isSafeInteger(n) || n < 0) return 'Invalid simulation time';
  const day = Math.floor(n/1440), m=n%1440;
  return 'Day '+(day+1)+' ('+DAYS[day%7]+') '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
export function loadTours(storage) {
  try { return Municipal.restore(JSON.parse(storage.getItem(STORAGE_KEY)||'null')); }
  catch { return Municipal.empty(); }
}
export function saveTours(storage, state) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(Municipal.restore(state))); return true; }
  catch { return false; }
}
const roles = Object.freeze({
  animal:['Animal welfare officer','Animal care assistant'],
  water:['Water service technician','Public education specialist'],
  parks:['Groundskeeper','Park maintenance technician'],
  works:['Street maintenance technician','Pedestrian safety specialist'],
  waste:['Collection operator','Recycling educator'],
  fire:['Fire safety educator','Community outreach assistant'],
  police:['Community outreach officer','Pedestrian safety educator']
});
const duty = Object.freeze({'commute':'Heading to work','briefing':'Preparing equipment','field-service':'Working in the community','meal':'Meal break','return':'Wrapping up the simulated shift','off-duty':'Off duty'});
// Scene adapters must independently resolve a source-backed public location before rendering.
export function crewSnapshots(minute, city='kc') {
  if(city!=='kc') return [];
  return Municipal.catalog.map(d=>{
    const c=Municipal.crewAt(d.id,minute);
    if(!c || c.phase==='off-duty') return null;
    return {...c, department:d.id, service:d.name, members:roles[d.id].map((role,i)=>({id:c.id+'-'+i,role,name:i===0?d.guide:'Crew partner '+d.guide.split(' ')[1]})), activity:duty[c.phase], placement:'unverified', synthetic:true};
  }).filter(Boolean);
}
export function tourView(state, department, minute) {
  const d=Municipal.catalog.find(x=>x.id===department);
  const valid=Municipal.restore(state);
  return { now:simLabel(minute), civicNotice:d?Municipal.civicContext(d.id,minute):null, department:d||null, sessions:d?Municipal.sessions(d.id,minute).map(s=>({...s,label:simLabel(s.start),available:!valid.bookings.some(b=>['reserved','active'].includes(b.status)&&b.start<s.end&&s.start<b.end)})):[],
    bookings:valid.bookings.filter(b=>b.end>minute&&['reserved','active'].includes(b.status)).map(b=>({...b,label:simLabel(b.start)})),
    reminders:Municipal.reminder(valid,minute), routeStatus:'Pending source-backed meeting location and route verification. Boarding unavailable.' };
}
