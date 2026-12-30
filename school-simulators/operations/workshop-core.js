// Fictional workshop: integer 60 Hz ticks, one shared carriage, two work bays.
export const HZ=60,TRAVEL=45,REPAIR=60,WORK=Object.freeze({A:120,B:160,C:100});
const IDS=Object.keys(WORK);
export function create(fault=true){return {tick:0,selected:null,paused:false,inject:fault,spare:'available',faultSeen:false,repairCount:0,repairBay:null,crane:[0,0],transfer:null,bays:[{phase:'idle',job:null},{phase:'idle',job:null}],jobs:Object.fromEntries(IDS.map(id=>[id,{phase:'queued',remaining:WORK[id]}])),events:[],dropped:0}}
function log(s,action,detail=null){if(s.events.length===64){s.events.shift();s.dropped++;}s.events.push({tick:s.tick,action,detail})}
export function eligible(s,id){return IDS.includes(id)&&s.jobs[id].phase==='queued'&&(id!=='C'||['A','B'].every(x=>s.jobs[x].phase==='done'))}
export const finished=s=>IDS.every(id=>s.jobs[id].phase==='done');
export const active=s=>!!s.transfer||s.bays.some(b=>['work','readyOut'].includes(b.phase));
export function canDispatch(s,bay){return !s.paused&&!finished(s)&&Number.isInteger(bay)&&bay>=0&&bay<2&&!s.transfer&&s.bays[bay].phase==='idle'&&eligible(s,s.selected)}
export const canRecover=s=>!s.paused&&!s.transfer&&s.spare==='available'&&s.bays.some(b=>b.phase==='fault');
export function select(s,id){if(s.paused||!eligible(s,id))return false;s.selected=id;log(s,'select',id);return true}
function startTransfer(s,kind,bay,id,duration){s.transfer={kind,bay,id,elapsed:0,duration,origin:s.crane.slice()};s.bays[bay].phase=kind;log(s,kind,id)}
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
  const endpoint=t.kind==='outbound'?done(t.id):t.kind==='repair'?toolAt(t.bay):bay(t.bay);
  s.crane=[endpoint[0],endpoint[2]];s.transfer=null;
 }
 if(!s.transfer){const bay=s.bays.findIndex(b=>b.phase==='readyOut');if(bay!==-1){const id=s.bays[bay].job;s.jobs[id].phase='outbound';startTransfer(s,'outbound',bay,id,TRAVEL);}}
 return true;
}
export function tools(s){const faulted=s.bays.filter(b=>['fault','repair'].includes(b.phase)).length;return {online:2-faulted,faulted,spare:s.spare==='available'?1:0,reserved:s.spare==='reserved'?1:0,quarantined:s.spare==='used'?1:0}}
export const positions=Object.freeze({A:-2.4,B:0,C:2.4,bays:[-1.35,1.35]});
const stage=id=>[positions[id],1.40,1.22],bay=i=>[positions.bays[i],1.40,-.08],done=id=>[positions[id],1.40,-1.38];
// Authored classroom Cartesian gantry: local +Y up, X trolley, Z bridge.
// No real crane capacity, speeds, force, swing, collision solver or operating rules.
export const GANTRY=Object.freeze({hookRest:3.18,hoistY:3.48,lift:0.95,palletTop:.5725,toolTop:.4575});
// Original cartridge base is at its root. Installed tools rest on the deck
// (1.295 + .15/2); reserve and quarantine rest on their pads (1.385 + .03/2).
// These are authored scene units from workshop.js, not physical dimensions.
const DECK_TOP=1.37,PAD_TOP=1.40;
export const QUARANTINE=Object.freeze([-3.25,PAD_TOP,-.02]),RESERVE=Object.freeze([3.25,PAD_TOP,-.02]);
export const toolAt=i=>[positions.bays[i]+.70,DECK_TOP,-.35];
const mix=(a,b,t)=>a+(b-a)*t;
const point=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const hover=(x,z)=>[x,GANTRY.hookRest,z];
// One path for load and hook: traverse unloaded at height, descend, lift,
// traverse while attached, lower, retract. Endpoint-continuous for any origin.
export function travelPose(origin,a,b,p,top){
 p=Math.min(1,Math.max(0,p));
 const ah=[a[0],a[1]+top,a[2]],bh=[b[0],b[1]+top,b[2]];
 const al=[a[0],a[1]+GANTRY.lift,a[2]],bl=[b[0],b[1]+GANTRY.lift,b[2]];
 if(p<=.15)return {load:a.slice(),hook:point(hover(...origin),hover(a[0],a[2]),p/.15),engaged:false};
 if(p<=.25)return {load:a.slice(),hook:point(hover(a[0],a[2]),ah,(p-.15)/.10),engaged:false};
 if(p>=.8)return {load:b.slice(),hook:point(bh,hover(b[0],b[2]),(p-.8)/.20),engaged:false};
 const load=p<=.4?point(a,al,(p-.25)/.15):p<=.65?point(al,bl,(p-.4)/.25):point(bl,b,(p-.65)/.15);
 return {load,hook:[load[0],load[1]+top,load[2]],engaged:true};
}
function activePose(s){
 const t=s.transfer;
 if(!t)return null;
 const p=t.elapsed/t.duration;
 if(t.kind==='inbound')return travelPose(t.origin,stage(t.id),bay(t.bay),p,GANTRY.palletTop);
 if(t.kind==='outbound')return travelPose(t.origin,bay(t.bay),done(t.id),p,GANTRY.palletTop);
 if(p<.5)return travelPose(t.origin,toolAt(t.bay),QUARANTINE,p*2,GANTRY.toolTop);
 return travelPose([QUARANTINE[0],QUARANTINE[2]],RESERVE,toolAt(t.bay),(p-.5)*2,GANTRY.toolTop);
}
export function cranePose(s){
 const q=activePose(s);
 return q?{hook:q.hook,engaged:q.engaged}:{hook:hover(...s.crane),engaged:false};
}
export function palletPosition(s,id){
 const t=s.transfer;
 if(t?.id===id&&(t.kind==='inbound'||t.kind==='outbound'))return activePose(s).load;
 if(s.jobs[id].phase==='queued')return stage(id);if(s.jobs[id].phase==='done')return done(id);
 return bay(s.bays.findIndex(b=>b.job===id));
}
export function cartridgePositions(s){
 const p=[toolAt(0),toolAt(1),RESERVE.slice()];
 if(s.spare==='reserved'){
  const t=s.transfer;
  if(t.elapsed/t.duration<.5)p[s.repairBay]=activePose(s).load;
  else {p[s.repairBay]=QUARANTINE.slice();p[2]=activePose(s).load;}
 }else if(s.spare==='used'){p[s.repairBay]=QUARANTINE.slice();p[2]=toolAt(s.repairBay);}
 return p;
}
export function outcome(s){if(!finished(s))return null;return {schema:'blueback-fictional-operations-v1',ticks:s.tick,completed:IDS.slice(),faultInjected:s.faultSeen,recoveries:s.repairCount,toolInventory:tools(s),events:s.events.map(({tick,action,detail})=>({tick,action,detail})),dropped:s.dropped}}
