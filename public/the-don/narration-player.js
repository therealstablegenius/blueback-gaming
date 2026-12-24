// Recorded narration only. No voice synthesis, external services, or generated audio fallback.
const safeFile=file=>typeof file==='string'&&/^[a-z0-9][a-z0-9-]*\.mp3$/.test(file);
export function parseNarrationManifest(value){
 const files=new Set((Array.isArray(value?.files)?value.files:[]).filter(safeFile));
 const clips=new Map();
 for(const file of files){
  if(/^(opening|failure|episode-[1-9]|ending-[1-9])\.mp3$/.test(file))clips.set(file.slice(0,-4),file);
 }
 if(value?.clips&&typeof value.clips==='object'&&!Array.isArray(value.clips)){
  for(const [key,file] of Object.entries(value.clips)){
   if(key&&safeFile(file)&&files.has(file))clips.set(key,file);
  }
 }
 return clips;
}
export class NarrationPlayer{
 constructor({makeAudio,onStatus=()=>{},enabled=true}){
  this.makeAudio=makeAudio;this.onStatus=onStatus;this.enabled=enabled;this.clips=new Map();
  this.pending=[];this.active=null;this.generation=0;this.problem='';this.paused=false;
 }
 status(){return {available:this.clips.size,enabled:this.enabled,playing:!!this.active&&!this.paused,problem:this.problem};}
 notify(){this.onStatus(this.status());}
 install(manifest){this.stop();this.clips=parseNarrationManifest(manifest);this.problem='';this.notify();}
 setEnabled(value){this.enabled=!!value;if(!this.enabled)this.stop();this.notify();}
 stop(){
  this.generation++;this.pending=[];this.paused=false;
  const active=this.active;this.active=null;
  if(active){active.onended=null;active.onerror=null;try{active.pause();active.currentTime=0;}catch{}}
  this.problem='';this.notify();
 }
 sequence(keys,{force=false}={}){
  this.stop();return this.enqueue(keys,{force});
 }
 enqueue(keys,{force=false}={}){
  if(!this.enabled&&!force)return false;
  const requested=Array.isArray(keys)?keys:[keys];
  const installed=requested.map(k=>this.clips.get(k)).filter(Boolean);
  if(!installed.length){this.problem='Recording unavailable';this.notify();return false;}
  // A bounded queue avoids uncontrolled backlog in a fast-changing arena.
  this.pending.push(...installed.slice(0,Math.max(0,16-this.pending.length)));
  if(!this.active&&!this.paused)this.next();
  return true;
 }
 enqueueCaption(message){return this.enqueue(String(message).split(' · ').map(text=>'caption:'+text));}
 next(){
  if(this.active||this.paused||!this.pending.length){this.notify();return;}
  const file=this.pending.shift(),generation=this.generation;
  let audio;
  try{audio=this.makeAudio(file);}catch{this.problem='Audio unavailable';this.pending=[];this.notify();return;}
  this.active=audio;this.problem='';
  const current=()=>this.generation===generation&&this.active===audio;
  audio.onended=()=>{if(!current())return;this.active=null;this.next();};
  const error=()=>{if(!current())return;this.active=null;this.pending=[];this.problem='Playback blocked or recording unavailable';this.notify();};
  audio.onerror=error;
  try{const play=audio.play();if(play?.catch)play.catch(error);}catch{error();}
  this.notify();
 }
 pause(){this.paused=true;try{this.active?.pause();}catch{}this.notify();}
 resume(){
  this.paused=false;
  if(!this.active){this.next();return;}
  const audio=this.active,generation=this.generation;
  const error=()=>{if(this.active!==audio||this.generation!==generation)return;this.stop();this.problem='Playback blocked or recording unavailable';this.notify();};
  try{const play=audio.play();if(play?.catch)play.catch(error);}catch{error();}
  this.notify();
 }
}
