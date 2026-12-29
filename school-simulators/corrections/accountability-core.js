// Fictional classroom records only. Fixed 60 Hz kinematics in model units.
export const MODEL=Object.freeze({dt:1/60,speed:1.1,span:2.2,ticksPerMove:120,positions:Object.freeze({intake:-2.2,review:0,response:2.2}),logLimit:64});
// Retain command/docking history. Pause and resume happen at the same
// fixed tick, so a whole pair can be omitted without changing the replay.
function event(s,action){
 const log=s.events;
 if(action==='pause'||action==='resume'){
  if(log.length===MODEL.logLimit){s.dropped++;return;}
 }else{
  // A saturated prefix may end on pause with the matching resume omitted.
  if(log.at(-1)?.action==='pause'){log.pop();s.dropped++;}
  if(log.length===MODEL.logLimit){
   const i=log.findLastIndex(e=>e.action==='pause');
   if(i<0||log[i+1]?.action!=='resume'||log[i].tick!==log[i+1].tick)throw Error('Unexpected desk history');
   log.splice(i,2);s.dropped+=2;
  }
 }
 log.push({tick:s.ticks,action});
}
// The hinged receipt tab belongs to the summary, never to the sealed packet.
// Its angle is a discrete visual indicator of a confirmed station action.
export function receiptAngle(s){return s.acknowledged?0:-Math.PI/2;}
export function create(scenario='missing'){
 if(!['complete','missing'].includes(scenario))throw Error('Invalid exercise');
 return {scenario,packet:'intake',summary:null,complete:scenario==='complete',review:'pending',repaired:false,acknowledged:false,recorded:false,active:null,paused:false,ticks:0,events:[],dropped:0};
}
export function allowed(s,action){
 if(!s||s.recorded)return false;
 if(s.active)return action==='pause'?!s.paused:action==='resume'?s.paused:false;
 switch(action){
 case 'toReview':return s.packet==='intake'&&s.review!=='rejected';
 case 'inspect':return s.packet==='review'&&s.review==='pending';
 case 'returnPacket':return s.packet==='review'&&s.review==='rejected';
 case 'repair':return s.packet==='intake'&&s.review==='rejected'&&!s.complete;
 case 'sendSummary':return s.packet==='review'&&s.review==='verified'&&s.summary==='review';
 case 'ack':return s.summary==='response'&&s.review==='verified'&&!s.acknowledged;
 case 'record':return s.acknowledged&&s.packet==='review'&&s.summary==='response'&&s.review==='verified';
 default:return false;
 }
}
function move(s,item,to){s.active={item,from:s[item],to,step:0};s.paused=false}
export function act(s,action){
 if(!allowed(s,action))return false;
 switch(action){
 case 'toReview':move(s,'packet','review');break;
 case 'inspect':s.review=s.complete?'verified':'rejected';if(s.complete)s.summary='review';break;
 case 'returnPacket':move(s,'packet','intake');break;
 case 'repair':s.complete=true;s.repaired=true;s.review='pending';break;
 case 'sendSummary':move(s,'summary','response');break;
 case 'ack':s.acknowledged=true;break;
 case 'record':s.recorded=true;break;
 case 'pause':s.paused=true;break;
 case 'resume':s.paused=false;break;
 }
 event(s,action);return true;
}
export function tick(s){
 if(!s.active||s.paused)return false;
 const a=s.active;s.ticks++;a.step++;
 if(a.step===MODEL.ticksPerMove){s[a.item]=a.to;s.active=null;event(s,a.item==='packet'?'packetDocked':'summaryDocked')}
 return true;
}
export function position(s,item){
 if(!s[item])return null;
 const a=s.active;
 if(a?.item===item){const f=a.step/MODEL.ticksPerMove;return MODEL.positions[a.from]+(MODEL.positions[a.to]-MODEL.positions[a.from])*f}
 return MODEL.positions[s[item]];
}
export function report(s){
 if(!s.recorded)return null;
 return {trainingOnly:true,synthetic:true,exercise:'service-accountability',scenario:s.scenario,review:'verified',summaryAcknowledged:true,repaired:s.repaired,privateRecordRemainedAtReview:s.packet==='review',fixedTicks:s.ticks,droppedEvents:s.dropped,events:s.events.map(({tick,action})=>({tick,action}))};
}

// Ephemeral 3D input gate: a primary press/release must own the same enabled
// station AND action. CSS-pixel travel is a classroom UX threshold, not physics.
// Coordinates are never stored in exercise state, reports, or telemetry.
export const STATION_PRESS_RADIUS_PX=10;
export function createStationPress(){
 let held=null;
 const coords=e=>Number.isFinite(e?.clientX)&&Number.isFinite(e?.clientY);
 const primary=e=>e?.isPrimary===true&&Number.isSafeInteger(e.pointerId)&&e.pointerId>=0;
 const within=e=>coords(e)&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<=STATION_PRESS_RADIUS_PX;
 function cancel(){held=null}
 return Object.freeze({
  get station(){return held?.station??null},
  begin(e,station,action){
   if(held){cancel();return false}
   if(!primary(e)||e.button!==0||!coords(e)||typeof station!=='string'||!station||typeof action!=='string'||!action)return false;
   held={id:e.pointerId,station,action,x:e.clientX,y:e.clientY};return true;
  },
  move(e,station){
   if(!held||e?.pointerId!==held.id)return false;
   if(!primary(e)||station!==held.station||!within(e))cancel();
   return held!==null;
  },
  finish(e,station,action){
   if(!held||e?.pointerId!==held.id)return null;
   const accepted=primary(e)&&e.button===0&&station===held.station&&action===held.action&&within(e);
   const value=accepted?held.action:null;
   cancel();return value;
  },
  interrupt(e){if(held&&e?.pointerId===held.id)cancel()},
  cancel
 });
}
