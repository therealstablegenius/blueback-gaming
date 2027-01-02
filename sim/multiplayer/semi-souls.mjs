// Fictional, local-only purpose + communications prototype.
// No real phone numbers, email addresses, external network, or delivery provider.
const people = Object.freeze([
  {id:'npc:demo:maya',name:'Maya Reed',job:'library assistant',work:'the neighborhood library',home:'west courtyard',interest:'reading'},
  {id:'npc:demo:eli',name:'Eli Carter',job:'parks steward',work:'the community garden',home:'east courtyard',interest:'gardening'},
  {id:'npc:demo:nia',name:'Nia Brooks',job:'shop assistant',work:'the corner market',home:'north courtyard',interest:'cooking'}
].map(Object.freeze));
const channels=Object.freeze(['inbox','call','email','sms','telephone']);
const external=new Set(['email','sms','telephone']);
const getNpc=id=>people.find(x=>x.id===id);
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const requireOk=(yes,code)=>{if(!yes)throw Object.assign(new Error(code),{status:409,code});};
const key=(npc,channel)=>npc+'|'+channel;
export function purposeAt(id,minute) {
  const p=getNpc(id);
  if(!p||!Number.isInteger(minute)||minute<0||minute>=1440) throw Error('invalid fictional minute or resident');
  const phase=minute<360||minute>=1320?['rest',p.home]:
    minute<420?['breakfast',p.home]:minute<450?['walk-to-work',p.work]:
    minute<720?['work',p.work]:minute<780?['lunch','community plaza']:
    minute<960?['work',p.work]:minute<990?['walk-to-plaza','community plaza']:
    minute<1080?['community','community plaza']:minute<1140?['supper','community plaza']:
    minute<1260?['leisure',p.home]:['wind-down',p.home];
  return {id:p.id,name:p.name,occupation:p.job,workplace:p.work,interest:p.interest,
    activity:phase[0],destination:phase[1],fictional:true};
}
export function introduction(id,minute) {
  const p=purposeAt(id,minute);
  return `Hello, I'm ${p.name}, a fictional resident. I work as a ${p.occupation} at ${p.workplace}. My interest is ${p.interest}. Right now my plan is ${p.activity} at ${p.destination}.`;
}
// Server derives dialogue only when scripted NPCs share an actual activity venue.
// One event per pair per half-hour, no endless chat loop, no human contact data.
export function npcConversations(minute,day=0) {
  if(!Number.isSafeInteger(day)||day<0||day>365000)throw Error('invalid day');
  const active=people.map(p=>purposeAt(p.id,minute));
  const events=[];
  for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
    const a=active[i],b=active[j];
    if(a.destination!==b.destination||a.activity!==b.activity||!['lunch','community','supper'].includes(a.activity))continue;
    events.push({id:`npc-chat:${day}:${Math.floor(minute/30)}:${a.id}:${b.id}`,fictional:true,venue:a.destination,
      messages:[{from:a.id,to:b.id,text:`Hi ${b.name}. How is work at ${b.workplace} going?`},
        {from:b.id,to:a.id,text:`Good to see you, ${a.name}. After my shift I enjoy ${b.interest}.`}]});
  }
  return events;
}
export function npcTexts(minute,day=0){
  if(!Number.isInteger(minute)||minute<0||minute>=1440||!Number.isSafeInteger(day)||day<0||day>365000)throw Error('invalid fictional time');
  // One deterministic in-world text per resident, in the after-work half-hour.
  if(minute<990||minute>=1020)return [];
  return people.map((p,i)=>{
    const peer=people[(i+1)%people.length];
    return {id:`npc-text:${day}:${p.id}:${peer.id}`,fictional:true,channel:'npc-inbox',from:p.id,to:peer.id,
      body:`Hi ${peer.name}, I finished my shift at ${p.work}. Are you coming to the community plaza?`};
  });
}
export function newContactState(){return {met:[],permissions:[],messages:[]};}
export function validContactState(s){
  return exact(s,['met','permissions','messages'])&&Array.isArray(s.met)&&s.met.length<=people.length&&new Set(s.met).size===s.met.length
    &&s.met.every(id=>!!getNpc(id))&&Array.isArray(s.permissions)&&s.permissions.length<=people.length*channels.length
    &&new Set(s.permissions.map(p=>key(p?.npc,p?.channel))).size===s.permissions.length
    &&s.permissions.every(p=>exact(p,['npc','channel'])&&s.met.includes(p.npc)&&channels.includes(p.channel))
    &&Array.isArray(s.messages)&&s.messages.length<=people.length*channels.length
    &&new Set(s.messages.map(m=>key(m?.npc,m?.channel))).size===s.messages.length
    &&s.messages.every(m=>exact(m,['npc','channel','status'])&&s.permissions.some(p=>p.npc===m.npc&&p.channel===m.channel)
      &&(external.has(m.channel)?m.status==='held-provider-unconfigured':m.channel==='call'?['ringing','accepted','declined'].includes(m.status):m.status==='received'));
}
// Actor scope provided by the authenticated sandbox; no arbitrary recipient IDs.
export function canonicalContact(body){
  if(body?.type==='npc-meet'&&exact(body,['seq','type','npc'])&&getNpc(body.npc))return {seq:body.seq,type:body.type,npc:body.npc};
  if(['npc-opt-in','npc-revoke'].includes(body?.type)&&exact(body,['seq','type','npc','channel'])&&getNpc(body.npc)&&channels.includes(body.channel))return {seq:body.seq,type:body.type,npc:body.npc,channel:body.channel};
  if(body?.type==='npc-call-answer'&&exact(body,['seq','type','npc','answer'])&&getNpc(body.npc)&&['accepted','declined'].includes(body.answer))return {seq:body.seq,type:body.type,npc:body.npc,answer:body.answer};
  return null;
}
export function contactCommand(s,cmd,position,minute){
  const c=structuredClone(s);
  if(cmd.type==='npc-meet'){
    // These are explicitly synthetic pilot encounter cells, not real coordinates.
    const index=people.findIndex(p=>p.id===cmd.npc);
    const anchors=[[1,1],[5,1],[3,3]], [x,z]=anchors[index];
    requireOk(Math.abs(position.x-x)+Math.abs(position.z-z)<=1,'npc_out_of_range');
    if(!c.met.includes(cmd.npc))c.met.push(cmd.npc);
  } else if(cmd.type==='npc-opt-in'){
    requireOk(c.met.includes(cmd.npc),'meet_first');
    if(!c.permissions.some(p=>p.npc===cmd.npc&&p.channel===cmd.channel)){
      c.permissions.push({npc:cmd.npc,channel:cmd.channel});
      c.messages.push({npc:cmd.npc,channel:cmd.channel,status:external.has(cmd.channel)?'held-provider-unconfigured':cmd.channel==='call'?'ringing':'received'});
    }
  } else if(cmd.type==='npc-revoke'){
    c.permissions=c.permissions.filter(p=>p.npc!==cmd.npc||p.channel!==cmd.channel);
    c.messages=c.messages.filter(m=>m.npc!==cmd.npc||m.channel!==cmd.channel);
  } else if(cmd.type==='npc-call-answer'){
    const m=c.messages.find(m=>m.npc===cmd.npc&&m.channel==='call');
    requireOk(m?.status==='ringing','no_pending_call');m.status=cmd.answer;
  } else throw Error('unknown contact command');
  if(!validContactState(c))throw Error('invalid contact state');
  return c;
}
export function contactView(state,minute,day=0) {
  return {fictional:true,delivery:'local-only',residents:people.map(p=>purposeAt(p.id,minute)),conversations:npcConversations(minute,day),npcTexts:npcTexts(minute,day),
    contacts:state.met.map(id=>({id,introduction:introduction(id,minute),permissions:state.permissions.filter(p=>p.npc===id).map(p=>p.channel),
      messages:state.messages.filter(m=>m.npc===id).map(m=>({...m,body:m.channel==='call'?introduction(id,minute):
        `Hi! This is ${getNpc(id).name} from the fictional ${getNpc(id).work}. Thanks for visiting. I hope to see you again.`}))}))};
}
