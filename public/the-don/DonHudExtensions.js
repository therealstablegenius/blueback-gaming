// THE DON — local fictional parody HUD. No telemetry sent off-device.
export const GAME_URL='https://bluebackgaming.com/the-don/mobility.html';
export const PB_STORAGE_KEY='thedon_best_times_v2';
const VOICE_KEY='bb-the-don-comms-voice-v1';
const CALLS={
 ally:{sender:'LEAD CRAFT // THE DON',launch:"Stay right on my wing—nobody flies a checkpoint course better than us, believe me.",modeAir:"We’re airborne. Keep your altitude tight and follow my lead through the gates.",modeSub:"Diving deep now. Watch your buoyancy and keep the sonar beacon ready.",modeGround:"Wheels down on the terrain. Hug the corners and keep the throttle steady.",modeSurface:"Coastal course ahead. Stay with the lead craft and watch the gates.",cave:"Tight cave ahead. Very dark, very tricky—keep those lights on and watch the walls.",highPace:"Look at that speed—record numbers, total domination on the telemetry.",lowReserve:"Watch the System Reserve! Ease off the power or we’re hitting the rescue beacon.",complete:"A tremendous run. Honestly, one of the greatest operations in aviation history.",completeMissed:"A tremendous finish. A few gates got away from us. Next time, we get every one."},
 don:{sender:'COMMAND COMMS // THE DON',launch:"Systems are tremendous. Everybody says it’s the smoothest launch they’ve ever seen.",modeAir:"Taking the skies. High altitude, total control—nobody commands airspace like this.",modeSub:"Submerging now. Deepest dive, tremendous hull integrity. Watch the pressure.",modeGround:"Ground mode engaged. We’re tearing up the course—total traction, zero hesitation.",modeSurface:"Hovercraft mode. Tremendous coastal course. Keep the checkpoints in sight.",cave:"We’re going into the cave. People said it couldn't be navigated. Watch this.",highPace:"Maximum power. Fast, clean, unstoppable. Nobody moves at this pace.",lowReserve:"Reserve is getting low—very unfair terrain—manage the power and bring it home.",complete:"Total victory. Flawless checkpoints, zero mistakes. Back to the hangar.",completeMissed:"We finished the operation. Some very tricky checkpoints. Next run, every single one."}
};
const finite=(n,d=0)=>Number.isFinite(Number(n))?Number(n):d;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function roleKey(role){return role==='ally'||role==='Fly with The Don'?'ally':'don'}
export const roleLabel=role=>roleKey(role)==='ally'?'Fly with The Don':'Play as The Don';
export const domainFor=kind=>({air:'air',personal:'air',sub:'sub',land:'ground',surface:'surface'}[kind]||'');
const modeEvent={air:'modeAir',sub:'modeSub',ground:'modeGround',surface:'modeSurface'};
const storage=()=>{try{return globalThis.localStorage}catch{return null}};
const readVoice=()=>{try{return storage()?.getItem(VOICE_KEY)!=='off'}catch{return true}};

// Time is simulation time, not wall clock: pause does not consume messages.
export function createCommsManager({show=()=>{},hide=()=>{},cancel=()=>{},onVoiceChange=()=>{},voiceEnabled=true,voiceAvailable=()=>false}={}){
 let role='don',mode='',active=null,queue=[],seen=new Set(),time=0,started=false,lastLow=-Infinity,lowArmed=true,done=false;
 function reset(){cancel();hide();active=null;queue=[];seen=new Set();time=0;started=false;mode='';lastLow=-Infinity;lowArmed=true;done=false}
 function present(key,opts={}){
  const script=CALLS[role],line=script[key];if(!line)return false;
  if(key==='lowReserve'){lowArmed=false;lastLow=time}
  else seen.add(key);
  const warning=key==='lowReserve',complete=key.startsWith('complete');
  active={key,sender:script.sender,text:line,warning,complete,until:time+(complete?Infinity:5.2)};
  show({...active,voice:voiceEnabled&&voiceAvailable(),...opts});return true;
 }
 function enqueue(key){if(CALLS[role][key]&&!seen.has(key)&&!queue.includes(key)&&!done)queue.push(key)}
 function next(){if(!active&&queue.length){present(queue.shift());return true}return false}
 function init(selectedRole='Play as The Don',initialMode=''){
  reset();role=roleKey(selectedRole);started=true;mode=String(initialMode).toLowerCase();present('launch');
  if(modeEvent[mode])enqueue(modeEvent[mode]);
 }
 function trigger(key,{force=false,missed=0}={}){
  if(!started||done)return false;
  if(key==='complete'){done=true;queue=[];cancel();return present(missed>0?'completeMissed':'complete')}
  if(key==='lowReserve'){if(!lowArmed||time-lastLow<8.5)return false;cancel();return present(key)}
  if(seen.has(key)||queue.includes(key))return false;
  if(force){cancel();return present(key)}
  enqueue(key);return next();
 }
 function update(t={}){
  if(!started||done||t.isPaused)return;
  time=Math.max(time,finite(t.elapsedSeconds,time));
  if(t.isComplete)return;
  const reserve=clamp(finite(t.reservePct,100),0,100),pace=finite(t.pace),max=finite(t.maxPace);
  if(reserve>35)lowArmed=true;
  if(reserve<20&&lowArmed&&time-lastLow>=8.5)trigger('lowReserve');
  const nextMode=String(t.vehicleMode||'').toLowerCase();
  if(nextMode&&nextMode!==mode){mode=nextMode;if(modeEvent[mode])enqueue(modeEvent[mode])}
  if(t.inCave||String(t.sector||'').toLowerCase().includes('cave')){
   if(!seen.has('cave')&&!queue.includes('cave')){
    // The actual cave warning takes priority over a generic ground introduction.
    queue.unshift('cave');
   }
  }
  if(max>0&&pace/max>.85)enqueue('highPace');
  else queue=queue.filter(k=>k!=='highPace');
  if(active&&time>=active.until){active=null;hide()}
  next();
 }
 function setVoiceEnabled(value){voiceEnabled=!!value;if(!voiceEnabled)cancel();onVoiceChange(voiceEnabled)}
 return {init,update,trigger,reset,setVoiceEnabled,suspend(){cancel();hide()},resume(){if(active&&!active.complete)show({...active,voice:voiceEnabled&&voiceAvailable(),silent:true})},get voiceEnabled(){return voiceEnabled},get voiceAvailable(){return voiceAvailable()},snapshot:()=>({active:active?{...active}:null,pending:[...queue],seen:[...seen],voiceEnabled,done})};
}

export function formatTime(seconds){
 const ticks=Math.round(Math.max(0,finite(seconds))*10),mins=Math.floor(ticks/600),secs=Math.floor(ticks/10)%60;
 return `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}.${ticks%10}`;
}
export function calculateGrade({elapsedSeconds,parSeconds,reservePct,rescueUsed,cleared,totalGates}){
 if(totalGates>0&&cleared<totalGates)return {grade:'C',headline:'COURSE FINISHED — CHECKPOINTS MISSED'};
 if(rescueUsed)return {grade:'B',headline:'RESCUE RECOVERY COMPLETE'};
 const ratio=finite(elapsedSeconds,Infinity)/Math.max(1,finite(parSeconds,90));
 if(ratio<=.85&&reservePct>=50)return {grade:'S+',headline:'HISTORIC, UNBELIEVABLE RUN'};
 if(ratio<=1&&reservePct>=30)return {grade:'S',headline:'TREMENDOUS OPERATION'};
 if(ratio<=1.25&&reservePct>=15)return {grade:'A',headline:'VERY STRONG OPERATION'};
 return {grade:'B',headline:'CHECKPOINT COURSE CLEARED'};
}
export function personalBestKey({sector,role,craftId,vehicleMode}){return JSON.stringify([String(sector),roleKey(role),String(craftId||vehicleMode||'unknown')])}
export function checkAndSavePersonalBest(store,data){
 const time=finite(data.elapsedSeconds,-1);
 if(!store||time<=0||data.totalGates<=0||data.cleared!==data.totalGates)return {isNewRecord:false,previous:null};
 try{
  const parsed=JSON.parse(store.getItem(PB_STORAGE_KEY)||'{}');
  const records=parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{};
  const key=personalBestKey(data),prev=records[key],rounded=Number(time.toFixed(2));
  if(!Number.isFinite(prev)||prev<=0||rounded<prev){records[key]=rounded;store.setItem(PB_STORAGE_KEY,JSON.stringify(records));return {isNewRecord:true,previous:Number.isFinite(prev)?prev:null}}
  return {isNewRecord:false,previous:prev};
 }catch{return {isNewRecord:false,previous:null}}
}
export function summarizeOperation(input,store){
 const data={...input,role:roleKey(input.role),elapsedSeconds:Math.max(0,finite(input.elapsedSeconds)),reservePct:clamp(Math.round(finite(input.reservePct,100)),0,100),totalGates:Math.max(0,Math.floor(finite(input.totalGates))),cleared:Math.max(0,Math.floor(finite(input.cleared)))};
 data.cleared=Math.min(data.cleared,data.totalGates);
 const grade=calculateGrade(data),record=checkAndSavePersonalBest(store,data);
 return {...data,...grade,...record,roleLabel:roleLabel(data.role)+(data.vehicleMode?' ('+String(data.vehicleMode).toUpperCase()+')':''),formattedTime:formatTime(data.elapsedSeconds)};
}
export function buildShareText(data){
 return [`THE DON — Vehicle Operations [${data.grade} RANK]${data.isNewRecord?' (NEW RECORD!)':''}`,`Role: ${data.roleLabel} | Craft: ${data.craftName||data.vehicleMode||'Vehicle'}`,`Sector: ${data.sector} | Gates: ${data.cleared}/${data.totalGates}`,`Time: ${data.formattedTime} | Reserve Left: ${data.reservePct}%`,`Fictional arcade parody. Play: ${GAME_URL}`].join('\n');
}
export function shareIntent(data){return 'https://twitter.com/intent/tweet?text='+encodeURIComponent(buildShareText(data))}
// Player-click export only. Uses local text and vector rectangles; no cross-origin assets.
export function renderCanvasPNG(document,data){
 const canvas=document.createElement('canvas');canvas.width=800;canvas.height=480;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 const text=(s,x,y,font,color,max=700)=>{ctx.font=font;ctx.fillStyle=color;ctx.fillText(String(s),x,y,max)};
 ctx.fillStyle='#0f172a';ctx.fillRect(0,0,800,480);ctx.strokeStyle='#38bdf8';ctx.lineWidth=4;ctx.strokeRect(16,16,768,448);
 text('BLUEBACK GAMING // THE DON — VEHICLE OPERATIONS',42,57,'bold 18px system-ui','#94a3b8',600);
 if(data.isNewRecord){ctx.fillStyle='#22c55e';ctx.fillRect(42,74,190,28);text('NEW PERSONAL BEST',50,94,'900 14px system-ui','#052e16',174)}
 ctx.fillStyle='#f59e0b';ctx.fillRect(665,35,91,68);text(data.grade,681,82,'900 38px system-ui','#090d16',65);
 text(data.headline,42,144,'900 29px system-ui','#38bdf8');
 const lines=[['ROLE',data.roleLabel],['CRAFT',data.craftName||data.vehicleMode],['SECTOR',data.sector],['TIME',data.formattedTime],['RESERVE',data.reservePct+'%'],['CHECKPOINTS',data.cleared+' / '+data.totalGates]];
 for(const [i,[label,value]] of lines.entries()){const col=i%2,row=Math.floor(i/2),x=42+col*362,y=173+row*78;ctx.fillStyle='#19283c';ctx.fillRect(x,y,350,68);text(label,x+12,y+20,'bold 13px system-ui','#94a3b8',326);text(value,x+12,y+47,'bold 21px system-ui','#f8fafc',326)}
 text('Fictional political parody • '+GAME_URL,42,442,'15px system-ui','#94a3b8');
 return canvas;
}

function createBrowserExtensions(win=window,doc=document){
 const $=id=>doc.getElementById(id),synth=win.speechSynthesis;
 let currentSummary=null,voiceAvailable=()=>!!(synth&&win.SpeechSynthesisUtterance),utterance=null;
 const chirp=$('radio-chirp');
 function cancelVoice(){try{if(utterance)synth?.cancel()}catch{}utterance=null}
 function cancel(){cancelVoice();if(chirp){try{chirp.pause();chirp.currentTime=0}catch{}}}
 function speak(text,warning){
  if(!voiceAvailable())return;
  try{cancelVoice();const u=new win.SpeechSynthesisUtterance(text);
   const voices=synth.getVoices?.()||[];const english=voices.filter(v=>/^en[-_]/i.test(v.lang||''));
   // Generic browser voice, never an imitation or cloned political voice.
   const preferred=english.find(v=>v.localService&&/^en[-_]US/i.test(v.lang))||english.find(v=>v.localService)||english.find(v=>/^en[-_]US/i.test(v.lang))||english[0];
   if(preferred)u.voice=preferred;u.lang='en-US';u.pitch=warning?.92:.85;u.rate=warning?1.06:.98;u.volume=.85;
   u.onend=()=>{if(utterance===u)utterance=null};u.onerror=()=>{if(utterance===u)utterance=null;const tag=$('comms-voice-tag');if(tag)tag.textContent='TEXT ONLY'};
   utterance=u;synth.speak(u)
  }catch{const tag=$('comms-voice-tag');if(tag)tag.textContent='TEXT ONLY'}
 }
 function show(message){
  const banner=$('cockpit-comms'),sender=$('comms-sender'),body=$('comms-text'),tag=$('comms-voice-tag');
  if(message.complete){if(banner)banner.hidden=true;const b=$('result-comms');if(b){b.textContent=message.sender+' — “'+message.text+'”';b.hidden=false}}
  else if(banner&&sender&&body){sender.textContent=message.sender;body.textContent='“'+message.text+'”';if(tag)tag.textContent=message.voice?'VOICE ON':'TEXT ONLY';banner.classList.toggle('warning',message.warning);banner.hidden=false}
  if(message.silent)return;
  if(chirp&&$('radio-sound')?.checked!==false){try{chirp.currentTime=0;chirp.volume=message.warning?.38:.24;Promise.resolve(chirp.play()).catch(()=>{})}catch{}}
  if(message.voice)speak(message.text,message.warning)
 }
 const Comms=createCommsManager({show,hide:()=>{const b=$('cockpit-comms');if(b)b.hidden=true},cancel,voiceAvailable,voiceEnabled:readVoice(),onVoiceChange:v=>{try{storage()?.setItem(VOICE_KEY,v?'on':'off')}catch{}const t=$('comms-voice-tag');if(t)t.textContent=v&&voiceAvailable()?'VOICE ON':'TEXT ONLY'}});
 function feedback(msg){const box=$('rc-feedback');if(box)box.textContent=msg}
 function set(id,text){const el=$(id);if(el)el.textContent=text}
 const RankCard={
  show(input){if(currentSummary)return currentSummary;currentSummary=summarizeOperation(input,storage());const s=currentSummary;
   set('rc-grade',s.grade);set('rc-title',s.headline);set('rc-role',s.roleLabel+' · '+(s.craftName||''));set('rc-sector',s.sector);set('rc-time',s.formattedTime);set('rc-reserve',s.reservePct+'%');set('rc-gates',s.cleared+' / '+s.totalGates);
   const pb=$('rc-pb-badge'),card=$('op-complete-card');if(pb)pb.hidden=!s.isNewRecord;if(card)card.hidden=false;feedback('');
   Comms.trigger('complete',{force:true,missed:s.totalGates-s.cleared});return s;
  },
  hide(){currentSummary=null;const card=$('op-complete-card'),result=$('result-comms');if(card)card.hidden=true;if(result)result.hidden=true;const fallback=$('rc-copy-fallback');if(fallback)fallback.hidden=true;feedback('')},
  snapshot(){return currentSummary?{...currentSummary}:null}
 };
 $('btn-share-x')?.addEventListener('click',()=>{if(!currentSummary)return;win.open(shareIntent(currentSummary),'_blank','noopener,noreferrer');feedback('Opening a draft composer; nothing is posted automatically.')});
 $('btn-copy-score')?.addEventListener('click',async()=>{if(!currentSummary)return;const text=buildShareText(currentSummary);try{await win.navigator.clipboard.writeText(text);feedback('Scorecard copied to clipboard.')}catch{const box=$('rc-copy-fallback');if(box){box.hidden=false;box.value=text;box.focus();box.select()}feedback('Select and copy the score text manually.')}});
 $('btn-download-card')?.addEventListener('click',()=>{if(!currentSummary)return;try{const c=renderCanvasPNG(doc,currentSummary);const a=doc.createElement('a');a.download='the-don-'+currentSummary.grade.toLowerCase().replace('+','-plus')+'-rank.png';a.href=c.toDataURL('image/png');doc.body.append(a);a.click();a.remove();feedback('PNG download requested.')}catch{feedback('Could not export the PNG on this device.')}});
 return {Comms,RankCard};
}
export const DonHudExtensions=typeof window!=='undefined'&&typeof document!=='undefined'?createBrowserExtensions():null;
if(typeof window!=='undefined')window.DonHudExtensions=DonHudExtensions;
