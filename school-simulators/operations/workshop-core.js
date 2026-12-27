// Fictional workshop: integer 60 Hz ticks, one shared carriage, two work bays.
export const HZ=60,TRAVEL=45,REPAIR=60,WORK=Object.freeze({A:120,B:160,C:100});
const IDS=Object.keys(WORK);
export function create(fault=true){return {tick:0,selected:null,paused:false,inject:fault,spare:'available',faultSeen:false,repairCount:0,repairBay:null,transfer:null,bays:[{phase:'idle',job:null},{phase:'idle',job:null}],jobs:Object.fromEntries(IDS.map(id=>[id,{phase:'queued',remaining:WORK[id]}])),events:[],dropped:0}}
function log(s,action,detail=null){if(s.events.length===64){s.events.shift();s.dropped++;}s.events.push({tick:s.tick,action,detail})}
export function eligible(s,id){return IDS.includes(id)&&s.jobs[id].phase==='queued'&&(id!=='C'||['A','B'].every(x=>s.jobs[x].phase==='done'))}
export const finished=s=>IDS.every(id=>s.jobs[id].phase==='done');
export const active=s=>!!s.transfer||s.bays.some(b=>['work','readyOut'].includes(b.phase));
export function canDispatch(s,bay){return !finished(s)&&Number.isInteger(bay)&&bay>=0&&bay<2&&!s.transfer&&s.bays[bay].phase==='idle'&&eligible(s,s.selected)}
export const canRecover=s=>!s.transfer&&s.spare==='available'&&s.bays.some(b=>b.phase==='fault');
export function select(s,id){if(!eligible(s,id))return false;s.selected=id;log(s,'select',id);return true}
function startTransfer(s,kind,bay,id,duration){s.transfer={kind,bay,id,elapsed:0,duration};s.bays[bay].phase=kind;log(s,kind,id)}
export function dispatch(s,bay){if(!canDispatch(s,bay))return false;const id=s.selected;s.selected=null;s.bays[bay].job=id;s.jobs[id].phase='inbound';startTransfer(s,'inbound',bay,id,TRAVEL);return true}
export function recover(s){if(!canRecover(s))return false;const bay=s.bays.findIndex(b=>b.phase==='fault');s.spare='reserved';s.repairBay=bay;startTransfer(s,'repair',bay,s.bays[bay].job,REPAIR);return true}
export function pause(s){if(s.paused||!active(s))return false;s.paused=true;log(s,'pause');return true}
export function resume(s){if(!s.paused)return false;s.paused=false;log(s,'resume');return true}
export function tick(s){
 if(s.paused||!active(s))return false;s.tick++;
 for(const b of s.bays)if(b.phase==='work'){
  const j=s.jobs[b.job];j.remaining--;
  if(s.inject&&b.job==='B'&&!s.faultSeen&&j.remaining===WORK.B-45){s.faultSeen=true;b.phase='fault';j.phase='fault';log(s,'fault','B');}
  else if(j.remaining===0){b.phase='readyOut';j.phase='readyOut';log(s,'work-complete',b.job);}
 }
 const t=s.transfer;
 if(t&&++t.elapsed===t.duration){const b=s.bays[t.bay],j=s.jobs[t.id];
  if(t.kind==='inbound'){b.phase='work';j.phase='work';log(s,'dock',t.id);}
  if(t.kind==='outbound'){b.phase='idle';b.job=null;j.phase='done';log(s,'delivered',t.id);}
  if(t.kind==='repair'){b.phase='work';j.phase='work';s.spare='used';s.repairCount++;log(s,'recovered',t.id);}
  s.transfer=null;
 }
 if(!s.transfer){const bay=s.bays.findIndex(b=>b.phase==='readyOut');if(bay!==-1){const id=s.bays[bay].job;s.jobs[id].phase='outbound';startTransfer(s,'outbound',bay,id,TRAVEL);}}
 return true;
}
export function tools(s){const faulted=s.bays.filter(b=>['fault','repair'].includes(b.phase)).length;return {online:2-faulted,faulted,spare:s.spare==='available'?1:0,reserved:s.spare==='reserved'?1:0,quarantined:s.spare==='used'?1:0}}
export const positions=Object.freeze({A:-2.4,B:0,C:2.4,bays:[-1.35,1.35]});
const stage=id=>[positions[id],1.40,1.22],bay=i=>[positions.bays[i],1.40,-.08],done=id=>[positions[id],1.40,-1.38];
// Lift, translate, lower. One transfer at a time; authored kinematics, not collision physics.
function raised(a,b,p){if(p<=.25)return[a[0],a[1]+.95*p/.25,a[2]];if(p>=.75)return[b[0],b[1]+.95*(1-p)/.25,b[2]];const k=(p-.25)/.5;return[a[0]+(b[0]-a[0])*k,a[1]+.95,a[2]+(b[2]-a[2])*k]}
export function palletPosition(s,id){
 const t=s.transfer;if(t?.id===id&&t.kind==='inbound')return raised(stage(id),bay(t.bay),t.elapsed/t.duration);
 if(t?.id===id&&t.kind==='outbound')return raised(bay(t.bay),done(id),t.elapsed/t.duration);
 if(s.jobs[id].phase==='queued')return stage(id);if(s.jobs[id].phase==='done')return done(id);
 return bay(s.bays.findIndex(b=>b.job===id));
}
export function outcome(s){if(!finished(s))return null;return {schema:'blueback-fictional-operations-v1',ticks:s.tick,completed:IDS.slice(),faultInjected:s.faultSeen,recoveries:s.repairCount,toolInventory:tools(s),events:s.events.map(({tick,action,detail})=>({tick,action,detail})),dropped:s.dropped}}
