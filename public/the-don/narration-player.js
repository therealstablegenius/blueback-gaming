// Recorded narration only. No voice synthesis, external services, or generated audio fallback.
import {speechEnvelope,speechDuration} from './speech-envelope.js';
// Decoded original caption recordings, measured in reconciliation.json.
const captionDurations=Object.freeze({"cue-0220.mp3":5.66,"cue-0214.mp3":3.68,"line-0020.mp3":6.68,"line-0021.mp3":6.66,"cue-0217.mp3":2.68,"cue-0221.mp3":5.68,"cue-0216.mp3":3.68,"cue-0215.mp3":5.68,"cue-0219.mp3":2.68});
const captionKeys=message=>[...new Set(String(message).split(' · ').map(text=>'caption:'+text))];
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
// HAVE_CURRENT_DATA (2) means a frame is available at the current playhead,
// not enough future data to advance. Keep status and facial amplitude silent
// until the media has future data. Test doubles without readyState are allowed.
const mediaCanAdvance=a=>!!(a&&a.paused!==true&&a.ended!==true&&!a.seeking
 &&(typeof a.readyState!=='number'||a.readyState>=3));
// A natural transition between already-owned grouped clips may take a frame
// or two to start on slower devices. Never let a pending start hold a caption indefinitely.
const HANDOFF_GRACE_MS=1000;
export class NarrationPlayer{
 constructor({makeAudio,onStatus=()=>{},enabled=true,now=()=>performance.now()}){
  this.makeAudio=makeAudio;this.onStatus=onStatus;this.now=now;this.enabled=enabled;this.clips=new Map();
  this.pending=[];this.waiting=[];this.loading=false;this.active=null;this.activeFile=null;this.generation=0;this.playAttempt=0;this.started=false;this.problem='';this.paused=false;this.gameplayCaption=null;this.handoffUntil=0;this.handoffRemaining=0;
 }
 // A cataloged caption without an installed recording is an expected text fallback,
 // not a playback failure. The current playable caption still owns its display.
 hasTextOnlyCue(){return !!(this.enabled&&!this.loading&&this.clips.size&&this.gameplayCaption!==null
   &&!captionKeys(this.gameplayCaption).some(key=>this.clips.has(key)));}
 // Even when automatic narration is off, an explicit force replay can own
 // active or deferred media. Expose its cancellable lifecycle separately
 // from the saved preference and from confirmed media playback.
 status(){return {available:this.clips.size,loading:this.loading,enabled:this.enabled,playing:this.started&&!this.paused&&mediaCanAdvance(this.active),problem:this.problem,captionOnly:this.hasTextOnlyCue(),oneShot:!this.enabled&&!!(this.active||this.pending.length||this.waiting.length)};}
 notify(){this.onStatus(this.status());}
 beginLoad(){
  if(this.loading)return;
  this.stop();this.loading=true;this.notify();
 }
 install(manifest){
  // A slow manifest must not discard a narration request made before it arrived.
  // Scene transitions and mute still call stop(), which cancels deferred keys.
  if(!this.loading)this.stop();
  const requested=this.waiting;this.waiting=[];this.loading=false;
  this.clips=parseNarrationManifest(manifest);this.problem='';
  if(requested.length){
   this.pending=requested.map(key=>this.clips.get(key)).filter(Boolean);
   if(!this.pending.length&&!this.hasTextOnlyCue())this.problem='Recording unavailable';
  }
  if(!this.active&&!this.paused&&this.pending.length)this.next();else this.notify();
 }
 setEnabled(value){this.enabled=!!value;if(!this.enabled)this.stop();this.notify();}
 stop(){
  this.generation++;this.playAttempt++;this.started=false;this.pending=[];this.waiting=[];this.paused=false;this.gameplayCaption=null;this.handoffUntil=0;this.handoffRemaining=0;
  const active=this.active;this.active=null;this.activeFile=null;
  if(active){active.onended=null;active.onerror=null;try{active.pause();active.currentTime=0;}catch{}}
  this.problem='';this.notify();
 }
 sequence(keys,{force=false}={}){
  this.stop();return this.enqueue(keys,{force});
 }
 enqueue(keys,{force=false}={}){
  if(!this.enabled&&!force)return false;
  const requested=(Array.isArray(keys)?keys:[keys]).filter(key=>typeof key==='string'&&key.length>0);
  if(this.loading){
   const accepted=requested.slice(0,Math.max(0,16-this.waiting.length));
   this.waiting.push(...accepted);this.notify();return accepted.length>0;
  }
  const installed=requested.map(k=>this.clips.get(k)).filter(Boolean);
  if(!installed.length){this.problem=this.hasTextOnlyCue()?'':'Recording unavailable';this.notify();return false;}
  // A bounded queue avoids uncontrolled backlog in a fast-changing arena.
  this.pending.push(...installed.slice(0,Math.max(0,16-this.pending.length)));
  if(!this.active&&!this.paused)this.next();
  return true;
 }
 enqueueCaption(message){return this.enqueue(String(message).split(' · ').map(text=>'caption:'+text));}
 // Gameplay captions have latest-visible ownership. Briefings, endings and
 // explicit replay keep their existing independent, sequential queue.
 presentGameplayCaption(message){
  const text=String(message);
  if(this.gameplayCaption===text)return false;
  this.stop();
  if(!this.enabled||!text)return false;
  this.gameplayCaption=text;
  return this.enqueue(captionKeys(text));
 }
 clearGameplayCaption(){
  if(this.gameplayCaption!==null)this.stop();
 }
 captionPlaybackDuration(message){
  return captionKeys(message).reduce((sum,key)=>sum+(captionDurations[this.clips.get(key)]??0),0);
 }
 isPlayingGameplayCaption(message){
  const a=this.active;
  return !!(message&&message===this.gameplayCaption&&a&&this.started&&!this.paused
    &&mediaCanAdvance(a));
 }

 // A pending natural handoff can keep the exact visible group alive, without
 // claiming audio is advancing or driving the facial expression. Initial
 // unstarted cues, later buffering, expired handoffs and stale text cannot hold.
 holdsGameplayCaption(message){
  return this.isPlayingGameplayCaption(message)||!!(message&&message===this.gameplayCaption
   &&this.active&&!this.started&&!this.paused&&this.handoffUntil>this.now());
 }

 // Only the exact currently displayed fictional Don caption may move his lips.
 // Narrator clips, stale captions, paused/buffering/ended audio, and unmatched
 // roles must never drive the companion's face.
 captionSpeechDuration(message){
  return speechDuration(this.clips.get('caption:'+message));
 }
 isSpeakingCaption(message){
  const a=this.active,file=this.clips.get('caption:'+message);
  return !!(file&&file===this.activeFile&&speechDuration(file)>0&&a&&this.started&&!this.paused
    &&mediaCanAdvance(a));
 }
 speechLevel(message){
  return this.isSpeakingCaption(message)?speechEnvelope(this.activeFile,this.active.currentTime):0;
 }

 next(handoff=false){
  if(this.active||this.paused||!this.pending.length){this.notify();return;}
  const file=this.pending.shift(),generation=this.generation;
  let audio;
  try{audio=this.makeAudio(file);}catch{this.problem='Audio unavailable';this.pending=[];this.notify();return;}
  this.active=audio;this.activeFile=file;this.problem='';
  this.handoffUntil=handoff&&this.gameplayCaption!==null?this.now()+HANDOFF_GRACE_MS:0;this.handoffRemaining=0;
  const current=()=>this.generation===generation&&this.active===audio;
  audio.onended=()=>{if(!current())return;this.playAttempt++;this.started=false;this.active=null;this.activeFile=null;this.next(true);};
  audio.onerror=()=>this.failPlayback(audio,generation);
  this.startPlayback(audio,generation);
 }
 failPlayback(audio,generation){
  if(this.generation!==generation||this.active!==audio)return;
  this.playAttempt++;this.started=false;this.active=null;this.activeFile=null;this.pending=[];this.handoffUntil=0;this.handoffRemaining=0;
  audio.onended=null;audio.onerror=null;
  try{audio.pause();}catch{}
  this.problem='Playback blocked or recording unavailable';this.notify();
 }
 startPlayback(audio,generation){
  // HTMLMediaElement.play() resolves asynchronously. Pausing can reject an
  // outstanding attempt even after a new play() has been requested on resume.
  // Only the current, unpaused attempt may change playback state or the queue.
  const attempt=++this.playAttempt;
  const current=()=>this.generation===generation&&this.active===audio
    &&attempt===this.playAttempt&&!this.paused;
  this.started=false;
  const started=()=>{if(current()){this.started=true;this.handoffUntil=0;this.handoffRemaining=0;this.notify();}};
  const failed=()=>{if(current())this.failPlayback(audio,generation);};
  try{
   const play=audio.play();
   if(play&&typeof play.then==='function'){
    this.notify();
    Promise.resolve(play).then(started,failed);
   }else started();
  }catch{failed();}
 }
 pause(){
  if(!this.paused)this.handoffRemaining=Math.max(0,this.handoffUntil-this.now());
  this.handoffUntil=0;this.paused=true;this.playAttempt++;this.started=false;
  try{this.active?.pause();}catch{}this.notify();
 }
 resume(){
  if(!this.paused)return;
  this.paused=false;
  if(!this.active){this.next();return;}
  this.handoffUntil=this.handoffRemaining>0?this.now()+this.handoffRemaining:0;this.handoffRemaining=0;
  this.startPlayback(this.active,this.generation);
 }
}
