// Fictional classroom records only. Fixed 60 Hz kinematics in model units.
export const MODEL=Object.freeze({dt:1/60,speed:1.1,span:2.2,ticksPerMove:120,positions:Object.freeze({intake:-2.2,review:0,response:2.2}),logLimit:64});
function event(s,action){const item={tick:s.ticks,action};if(s.events.length<MODEL.logLimit)s.events.push(item);else s.dropped++}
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
