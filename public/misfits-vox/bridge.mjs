/* Shared Misfits narration adapter. No shared map state; canonical engine staged by build.
 * A0: Ezmerelda hosts, Ziggy narrates, recorded clips remain primary. */
const MAX_QUEUE=12, MAX_TEXT=440;
export function createVoxDirector({env=globalThis, loadStack=()=>Promise.all([
  import('./ezmerelda/ezmerelda-host-core.js'),import('./ezmerelda/ezmerelda-stack.js')
]), initTimeout=5000, fallback=null, now=()=>Date.now()}={}) {
 let enabled=true, unlocked=false, welcomed=false, status='idle', host=null, suite=null, loading=null, generation=0, speaking=false, queue=[], last=null;
 const transcript=[]; const listeners=new Set();
 const report=mode=>{status=mode;for(const fn of listeners)try{fn(mode)}catch{}};
 function cleanup(s) {
  if(!s)return;
  try{s.synthWorker?.terminate();s.neuralWorker?.terminate();for(const c of s.channels||[]){c.worklet?.disconnect();c.panner?.disconnect();}s.ctx?.close()?.catch(()=>{});}catch{}
 }
 const clean=t=>String(t??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
 function append(text,voice,kind){transcript.push({text,voice,kind});if(transcript.length>80)transcript.shift();}
 function localSpeak(item,done) {
  if(fallback){try{return fallback(item,done)}catch{done();return}}
  const api=env.speechSynthesis;
  try {
   const voices=api?.getVoices()||[], local=voices.filter(v=>v.localService&&/^en[-_]/i.test(v.lang));
   if(!api||!env.SpeechSynthesisUtterance||!local.length){report('captions');done();return}
   report('device');
   const u=new env.SpeechSynthesisUtterance(item.text);u.lang='en-US';u.voice=local[item.voice==='ezmerelda'?0:Math.min(1,local.length-1)];u.rate=item.voice==='ezmerelda'?.98:.91;u.pitch=item.voice==='ezmerelda'?1.08:.84;
   let settled=false;const settle=()=>{if(settled)return;settled=true;clearTimeout(timer);done()};
   const timer=setTimeout(()=>{api.cancel();settle()},Math.max(5000,item.text.length*110));
   u.onend=settle;u.onerror=settle;api.speak(u);
  } catch {report('captions');done()}
 }
 function pump(){
   if(!enabled||!unlocked||speaking||loading||!queue.length)return;
   const item=queue.shift();
   if(now()-item.at>30000){pump();return}
   const token=generation;speaking=true;append(item.text,item.voice,item.kind);
   let called=false;
   const done=()=>{if(called)return;called=true;if(token!==generation)return;speaking=false;pump()};
   if(host&&suite&&status==='engine'){
     try {
       const ch=item.voice==='ezmerelda'?3:4;
       const conversation=item.voice==='ezmerelda'?host.conversation:host.ziggyConversation;
       const dispatched=item.voice==='ezmerelda'?host.sayInitiative(item.text,{kind:item.kind}):host.ziggy.narrate(item.text,{kind:item.kind});
       if(dispatched!=='engine'||!conversation?.inFlight)throw Error('engine refused utterance');
       const started=now();
       // Wait for both the package conversation and buffered PCM to finish.
       // No direct suite.speak and no preemption around the package Stage.
       const drain=()=>{
         if(token!==generation)return;
         const ctrl=suite?.channels?.[ch]?.ctrl;
         const dry=!ctrl||Atomics.load(ctrl,0)===Atomics.load(ctrl,1);
         if(!conversation.inFlight&&dry)return done();
         if(now()-started>Math.max(10000,item.text.length*160)){
           cleanup(suite);suite=null;host=null;report('captions');done();return
         }
         setTimeout(drain,45);
       };drain();return
     }catch{cleanup(suite);suite=null;host=null;report('captions')}
   }
   localSpeak(item,done);
 }
 function arm(){
   if(!enabled||!unlocked||loading||host||status==='device'||status==='captions')return;
   const token=generation;
   if(!env.crossOriginIsolated||typeof env.SharedArrayBuffer!=='function'){report('captions');pump();return}
   report('loading');
   loading=(async()=>{
     let candidate=null,timeout;
     const bounded=p=>Promise.race([Promise.resolve(p),new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),initTimeout)})]).finally(()=>clearTimeout(timeout));
     try {
       const modules=await bounded(loadStack());
       if(!modules)throw Error('Vox modules timed out');
       const [core,stack]=modules;
       if(token!==generation)return;
       const proposed=core.createEzmereldaHost({surface:'misfits-new-release',env,createSuite:()=>{candidate=new stack.AerospaceSpeechSuite(null);return candidate;}});
       const initial=proposed.init();
       const ok=await bounded(initial);
       if(!ok)initial.then(()=>cleanup(candidate),()=>cleanup(candidate));
       if(token!==generation||!ok||!candidate?.initialized){cleanup(candidate);if(token===generation)report('captions');return}
       await bounded(candidate.ctx?.resume());
       if(token!==generation){cleanup(candidate);return}
       if(candidate.ctx?.state!=='running'){cleanup(candidate);report('captions');return}
       suite=candidate;host=proposed;report('engine');
     }catch{cleanup(candidate);if(token===generation)report('captions')}
     finally{clearTimeout(timeout);if(token===generation){loading=null;pump()}}
   })();
 }
 function enqueue(text,voice,kind,recorded){
   if(recorded)return 'recorded';
   if(!enabled||!unlocked)return 'captions';
   text=clean(text);if(!text)return 'dropped';
   if(last&&last.text===text&&last.voice===voice&&now()-last.at<1800)return 'deduplicated';
   last={text,voice,at:now()};
   // Keep sentences short enough for the canonical formant engine.
   while(text.length){let end=Math.min(MAX_TEXT,text.length);if(end<text.length){let split=text.lastIndexOf(' ',end);if(split>0)end=split}
    if(queue.length>=MAX_QUEUE)queue.shift();queue.push({text:text.slice(0,end),voice,kind,at:now()});text=text.slice(end).trim();}
   arm();pump();return status;
 }
 function stop(){
  generation++;queue=[];last=null;loading=null;speaking=false;try{env.speechSynthesis?.cancel()}catch{}cleanup(suite);suite=null;host=null;report('idle');
 }
 const api={
  get mode(){return status},get enabled(){return enabled},get transcript(){return transcript.slice()},
  onStatus(fn){listeners.add(fn);return()=>listeners.delete(fn)},
  start(title,brief=''){unlocked=true;if(!enabled)return;if(!welcomed){welcomed=true;enqueue('Welcome to '+clean(title)+'. I am Ezmerelda. Ziggy will guide you through the story.','ezmerelda','welcome',false);if(brief)enqueue(brief,'ziggy','narration',false)}else arm()},
  narrate(text,{recorded=false,speaker='',kind='narration'}={}){return enqueue(speaker&&!['NARRATOR','ZIGGY'].includes(String(speaker).toUpperCase())?clean(speaker)+'. '+clean(text):text,'ziggy',kind,recorded)},
  guide(text,opts={}){return enqueue(text,'ziggy','guide',!!opts.recorded)},
  stop,setEnabled(on){enabled=!!on;if(!enabled)stop();else if(unlocked)arm();return enabled}
 };
 return api;
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const tag=document.querySelector('script[data-vox-game]');
 const director=createVoxDirector();window.BluebackVox=director;
 // Start the real audio engine only after a trusted user action.
 const unlock=e=>{if(!e.isTrusted)return;director.start(tag?.dataset.voxGame||document.title,tag?.dataset.voxIntro||'');window.removeEventListener('pointerdown',unlock,true);window.removeEventListener('keydown',unlock,true)};
 window.addEventListener('pointerdown',unlock,true);window.addEventListener('keydown',unlock,true);
 for(const toggle of document.querySelectorAll('[data-vox-toggle]'))toggle.addEventListener('click',()=>{
 const on=director.setEnabled(!director.enabled);toggle.textContent=on?'Voice on':'Voice off';toggle.setAttribute('aria-pressed',String(on));if(on)director.start(tag?.dataset.voxGame||document.title);
});
window.addEventListener('pagehide',()=>director.stop());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)director.stop()});
}
