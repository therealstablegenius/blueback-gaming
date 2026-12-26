import {createLocalSpeech} from './voice-adapter.mjs';
const cap=location.hash.slice(1);
history.replaceState(null,'',location.pathname);
const $=id=>document.getElementById(id);
const labels={inbox:'In-game text',call:'In-game call',email:'Email',sms:'SMS',telephone:'Telephone'};
let data, busy=false,voiceEnabled=false;
const speech=createLocalSpeech({synth:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,hasUserActivation:()=>navigator.userActivation?.isActive===true});
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function button(text,action,cls){const b=el('button',text,cls);b.type='button';b.addEventListener('click',action);return b;}
function notice(text){$('status').textContent=text.replaceAll('_',' ');}
async function api(path,body){
  const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:{'X-Blueback-Dev':cap,...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  const j=await r.json();if(!r.ok)throw Error(j.error??'request failed');return j;
}
async function refresh(){data=await api('/api/state');render();}
async function perform(fn,message){
  if(busy)return;busy=true;notice('Updating local sandbox…');
  try{await fn();await refresh();notice(message);}
  catch(e){notice('Could not complete: '+e.message);}
  finally{busy=false;}
}
function command(type,extra={},message='Updated fictional state.'){
  if(!data)return;return perform(()=>api('/api/command',{seq:data.snapshot.self.nextSeq,type,...extra}),message);
}
const anchor=[[1,1],[5,1],[3,3]];
function render(){
  if(!data)return;
  const {snapshot,souls,roles,phone}=data,p=snapshot.self;
  const minute=roles.gameMinute;
  $('game-clock').textContent=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
  $('position').textContent='Cell '+p.x+', '+p.z; $('phone-state').textContent='Demo enrollment: '+phone.status.replaceAll('-',' ');
  const residents=$('residents');residents.replaceChildren();
  souls.residents.forEach((npc,i)=>{
    const card=el('article',undefined,'resident'),avatar=el('div',npc.name.split(' ').map(x=>x[0]).join(''),'avatar');
    avatar.setAttribute('aria-hidden','true');
    const section=el('div');section.append(el('h3',npc.name),el('p',npc.occupation+' · '+npc.workplace));
    card.append(avatar,section,el('p',npc.activity.replaceAll('-',' ')+' · '+npc.destination,'activity'));
    const met=souls.contacts.some(c=>c.id===npc.id),[x,z]=anchor[i],close=Math.abs(p.x-x)+Math.abs(p.z-z)<=1;
    const b=button(met?'Already met':close?'Meet and introduce':'Walk to cell '+x+', '+z,()=>command('npc-meet',{npc:npc.id},'You met '+npc.name+'.'));
    b.disabled=met||!close;card.append(b);residents.append(card);
  });
  const contacts=$('contacts');contacts.replaceChildren();
  if(!souls.contacts.length)contacts.append(el('p','No contacts yet. Meet a nearby resident to open their contact card.'));
  for(const c of souls.contacts){
    const npc=souls.residents.find(n=>n.id===c.id),card=el('article',undefined,'contact');card.append(el('h3',npc.name),el('p',c.introduction));
    card.append(button('Hear introduction',()=>{const r=speech.speak(c.introduction,{npcId:c.id});notice(r.status==='queued-local-speech'?'Playing local speech; transcript visible.':'Local speech unavailable. Enable voice first, or read the transcript.');},'secondary'));
    const toggles=el('div',undefined,'channels');
    for(const [channel,label] of Object.entries(labels)){
      const enabled=c.permissions.includes(channel);
      const b=button(label+(enabled?' ✓':''),()=>command(enabled?'npc-revoke':'npc-opt-in',{npc:c.id,channel},enabled?'Permission withdrawn.':'Contact preference saved.'),'channel'+(enabled?' active':''));
      b.setAttribute('aria-pressed',String(enabled));toggles.append(b);
    }card.append(toggles);
    for(const message of c.messages){
      const m=el('div',undefined,'message');m.append(el('strong',labels[message.channel]+' · '+message.status.replaceAll('-',' ')),el('p',message.body));
      if(message.channel==='call'&&message.status==='ringing'){
        m.append(button('Accept in-game call',()=>command('npc-call-answer',{npc:c.id,answer:'accepted'},'Fictional call accepted.')),button('Decline',()=>command('npc-call-answer',{npc:c.id,answer:'declined'},'Fictional call declined.'),'secondary'));
      }
      if(['email','sms','telephone'].includes(message.channel))m.append(el('p','External delivery disabled. No message or call was sent.'));
      card.append(m);
    }contacts.append(card);
  }
  const conversations=$('conversations');conversations.replaceChildren();
  if(!souls.conversations.length&&!souls.npcTexts.length)conversations.append(el('p','No simulated neighborhood conversations this game minute.'));
  const name=id=>souls.residents.find(n=>n.id===id)?.name??'Fictional resident';
  for(const c of souls.conversations){const item=el('div',undefined,'conversation');item.append(el('strong',c.venue));for(const m of c.messages)item.append(el('p',name(m.from)+': '+m.text));conversations.append(item);}
  for(const m of souls.npcTexts){const item=el('div',undefined,'conversation');item.append(el('strong',name(m.from)+' → '+name(m.to)),el('p',m.body));conversations.append(item);}
  const rolePanel=$('roles');rolePanel.replaceChildren();
  if(!roles.application){
    for(const r of roles.catalog){const item=el('div',undefined,'role-item'),info=el('div');info.append(el('strong',r.name),el('span',r.venue+' · cell '+r.x+', '+r.z));item.append(info,button('Apply',()=>command('role-apply',{role:r.id},'Fictional application submitted.')));rolePanel.append(item);}
  }else{
    const r=roles.catalog.find(r=>r.id===roles.application.role),item=el('div',undefined,'role-item'),info=el('div');info.append(el('strong',r.name),el('span',r.venue+' · '+roles.application.stage+' · cell '+r.x+', '+r.z));item.append(info);rolePanel.append(item,el('p',r.description));
    const actions=el('div',undefined,'role-actions');
    if(roles.application.stage==='pending')actions.append(button('Complete orientation',()=>command('role-orient',{},'Practice orientation completed.')));
    if(roles.application.stage==='qualified'){
      if(roles.shift?.status==='active'){
        const task=button('Complete assigned task',()=>command('role-task',{task:r.task},'Task completed. Check achievements.'));
        task.disabled=roles.shift.completed||!r.nearby;
        actions.append(task,button('End shift',()=>command('role-shift-end',{},'Fictional shift ended.'),'secondary'));
      }else{
        const start=button('Start shift',()=>command('role-shift-start',{},'Fictional shift started.'));start.disabled=!r.nearby;actions.append(start);
        if(roles.shift)actions.append(button('Clear expired shift',()=>command('role-shift-end',{},'Expired shift cleared.'),'secondary'));
      }
    }
    if(roles.shift?.status!=='active')actions.append(button('Withdraw / resign',()=>command('role-resign',{},'Role application withdrawn.'),'secondary'));
    rolePanel.append(actions);
  }
  const inventory=$('inventory');inventory.replaceChildren();
  if(!roles.inventory.length)inventory.append(el('p','Complete a role task to earn a practice badge.'));
  for(const item of roles.inventory)inventory.append(el('div',item.name,'badge-item'));
}
for(const b of document.querySelectorAll('[data-move]'))b.addEventListener('click',()=>command('move',{direction:b.dataset.move}));
$('voice-toggle').addEventListener('click',()=>{
  if(voiceEnabled){speech.disable();voiceEnabled=false;$('voice-toggle').textContent='Enable local voice';notice('Local speech disabled.');}
  else{voiceEnabled=speech.enable();$('voice-toggle').textContent=voiceEnabled?'Disable local voice':'Enable local voice';notice(voiceEnabled?'Local voice enabled. Actual availability depends on the device.':'Local voice unavailable.');}
});
$('phone-form').addEventListener('submit',e=>{e.preventDefault();if($('phone').value.trim()!=='+12025550101'){notice('Use the reserved fictional demo number only. Real numbers are not accepted.');return;}
  perform(()=>api('/api/phone/enroll',{number:$('phone').value.trim()}),'Demo verification requested. No real message sent.');
});
$('verify-form').addEventListener('submit',e=>{e.preventDefault();perform(async()=>{const result=await api('/api/phone/verify',{code:$('code').value});$('code').value='';if(result.status!=='verified')throw Error(result.status);},'Demo number verified. External telephone and SMS remain disabled.');});
$('revoke-phone').addEventListener('click',()=>perform(()=>api('/api/phone/revoke',{}),'Demo enrollment revoked.'));
refresh().then(()=>notice('Connected to the local fictional city.')).catch(e=>notice('Preview unavailable: '+e.message+'. Open the private launch URL again.'));
