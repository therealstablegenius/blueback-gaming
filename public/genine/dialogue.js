import { recordings } from './direction.js';
const profiles={
 alex:[.96,1,0],emily:[1.03,1.08,1],david:[.91,.86,2],genine:[.91,.98,3],
 elder:[.92,.9,1],auctioneer:[1.06,.91,0],passenger:[.88,.69,4],samuel:[1,.96,2],
 father:[.92,.79,4],child:[1.06,1.29,3],nurse:[1.04,1.04,1],witness:[1,.97,0]
};
function pickVoice(slot){
 const vs=window.speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang));
 const preferred=[/Aaron|Evan|Daniel|Alex|David|Guy|Male\b/i,/Samantha|Zira|Aria|Ava|Joanna|Female\b/i,
 /Fred|Nathan|Tom|David|James/i,/Allison|Susan|Victoria|Siri|Karen|Jenny/i,/Ralph|Albert|Reed|Daniel|George/i];
 return vs.find(v=>preferred[slot].test(v.name))||vs[slot%vs.length];
}
export function createDialogue(initial){
 let ctx=initial,enabled=!!initial,source=null,version=0,hum=null;
 const tracks=new Map();
 function wake(){
  try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)();
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{}
 }
 function warm(){
  if(!enabled||!ctx)return;
  for(const key of recordings){
   if(tracks.has(key))continue;
   tracks.set(key,fetch(new URL('./voices/'+key+'.mp3',import.meta.url)).then(response=>{
    if(!response.ok)throw Error('Speech asset unavailable');return response.arrayBuffer();
   }).then(data=>ctx.decodeAudioData(data)).catch(()=>null));
  }
 }
 function hush(){
  ++version;
  if(source){try{source.stop();}catch{}source.disconnect();source=null;}
  try{window.speechSynthesis?.cancel();}catch{}
 }
 function speak(text,role='passenger',duration=0){
  if(!enabled||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  try{
   const [rate,pitch,slot]=profiles[role],unit=new SpeechSynthesisUtterance(text);
   const v=pickVoice(slot);if(v)unit.voice=v;
   unit.lang='en-US';unit.pitch=pitch;unit.volume=.94;
   unit.rate=duration?Math.min(1.21,Math.max(rate,text.split(/\s+/).length*.41/(duration-.25))):rate;
   window.speechSynthesis.speak(unit);
  }catch{}
 }
 function narrate(text){hush();speak(text);}
 async function line(ch,beat){
  hush();if(!enabled)return;
  if(ch.id!==1||!ctx){speak(beat.text,beat.role,beat.duration);return;}
  warm();
  const token=version,clip=await tracks.get(recordings[beat.index]);
  if(token!==version||!enabled)return;
  if(!clip){speak(beat.text,beat.role,beat.duration);return;}
  try{
   if(beat.t>=clip.duration)return;
   source=ctx.createBufferSource();source.buffer=clip;source.connect(ctx.destination);source.start(0,beat.t);
  }catch{speak(beat.text,beat.role,beat.duration);}
 }
 function cue(kind){
  if(!enabled||!ctx)return;
  try{
   const [from,to,vol,len,type]=({
     step:[103,43,.048,.12,'sine'],hit:[140,32,.065,.29,'sawtooth'],clue:[342,95,.065,.24,'sine'],
     gavel:[495,78,.21,.15,'triangle'],start:[98,39,.092,.47,'triangle']
   })[kind];
   const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
   o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+len);
   o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+len+.01);
  }catch{}
 }
 function engine(speed){
  if(!enabled||!ctx)return;
  try{
   if(!hum){
    const o=ctx.createOscillator(),g=ctx.createGain(),low=ctx.createBiquadFilter();
    low.type='lowpass';low.frequency.value=168;o.type='sawtooth';g.gain.value=.0001;
    o.connect(low);low.connect(g);g.connect(ctx.destination);o.start();hum={o,g};
   }
   hum.o.frequency.setTargetAtTime(29+speed*1.9,ctx.currentTime,.09);
   hum.g.gain.setTargetAtTime(.038,ctx.currentTime,.18);
  }catch{}
 }
 function stop(){
  hush();
  if(hum){try{hum.g.gain.setTargetAtTime(.0001,ctx.currentTime,.017);hum.o.stop(ctx.currentTime+.09);}catch{}hum=null;}
 }
 function set(on){
  enabled=on;
  if(on)wake();
  else{stop();ctx?.suspend().catch(()=>{});}
 }
 return {set,warm,line,narrate,stop,cue,engine};
}
