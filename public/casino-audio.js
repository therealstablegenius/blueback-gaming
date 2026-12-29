// One mixer per document. Restore player choices, never start playback on page load.
(()=>{
 const key='blueback-sound-v1', voiceKey='blueback-host-v1';
 const read=(k,f)=>{try{return localStorage.getItem(k)??f}catch{return f}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 let on=read(key,'on')==='on',voice=read(voiceKey,'on')==='on',ctx,bus,hiss,blocked=false;
 let sources=[],volume=1,profile='mechanical',line='',clip="",serial=0,waiting=false,settings;
 const buttons=new Set(),voices=new Set(),speech=window.speechSynthesis;
 const localVoice=()=>speech?.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));
 const running=()=>on&&ctx?.state==='running'&&!!bus;
 function labels(){
  for(const b of buttons){
   b.textContent=b.disabled?'Sound disabled':running()?'Mute sound':blocked?'Retry sound':'Enable sound';
   b.setAttribute('aria-pressed',String(!!running()));
  }
  for(const b of voices){
   b.textContent=!voice?'Voice off':!on?'Voice muted':'Voice on';
   b.setAttribute('aria-pressed',String(voice&&on));
   b.title='Ezmerelda narration';
  }
 }
 function stop(){
  ++serial;
  for(const sound of sources)try{sound.stop()}catch{}
  sources=[];
  speech?.cancel();
 }
 function silence(){
  stop();
  if(bus){bus.disconnect();bus=null}
 }
 function output(){
  if(!ctx)return;
  if(!bus){bus=ctx.createGain();bus.connect(ctx.destination)}
  bus.gain.value=on?volume:0;
 }
 function unlock(){
  if(!on||document.hidden)return;
  try{
   if(!ctx||ctx.state==='closed'){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    ctx=new (window.AudioContext||window.webkitAudioContext)();bus=null;hiss=null;
    ctx.onstatechange=()=>{
     if(ctx.state==='running')blocked=false;
     labels();
    };
   }
   output();
   if(ctx.state!=='running'){
    ctx.resume().then(labels,()=>{blocked=true;labels()});
   }else if(blocked){blocked=false;labels()}
   if(buttons.size&&[...buttons].some(b=>b.getAttribute('aria-pressed')!==String(!!running())))labels();
   if(waiting)play();
   return ctx;
  }catch{blocked=true;labels()}
 }
 function set(value,store=true){
  on=value;blocked=false;
  if(store)save(key,on?'on':'off');
  if(!on){silence();document.querySelectorAll('video,audio').forEach(m=>m.muted=true)}
  else if(store){waiting=!!line;unlock();cue('ready')}
  labels();window.dispatchEvent(new CustomEvent('blueback-sound',{detail:on}));
 }
 function bind(btn){
  if(!btn||buttons.has(btn))return;
  buttons.add(btn);btn.addEventListener('click',()=>set(!running()));labels();
 }
 function tone(f,d=.1,type='sine',delay=0,level=.13,end=f){
  if(!on||!bus||!ctx||document.hidden||!volume||profile==='silent')return;
  try{
   const t=ctx.currentTime+delay,g=ctx.createGain();let o;
   if(type==='noise'){
    if(!hiss){
     hiss=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate);
     const a=hiss.getChannelData(0);let n=173;
     for(let i=0;i<a.length;i++){n=(n*16807)%2147483647;a[i]=n/1073741824-1}
    }
    o=ctx.createBufferSource();o.buffer=hiss;
    const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=f;
    o.connect(filter).connect(g);
   }else{
    o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);
    o.frequency.exponentialRampToValueAtTime(end,t+d);o.connect(g);
   }
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.003);
   g.gain.exponentialRampToValueAtTime(.0001,t+d);
   g.connect(bus);o.start(t);o.stop(t+d+.005);
  }catch{/* A sound failure cannot interrupt an action. */}
 }
 function cue(name,count=3){
  const synth=profile==='synth';
  switch(name){
   case 'ready':tone(523,.12);tone(784,.16,'sine',.07);break;
   case 'door':tone(260,.11,'triangle',0,.13,100);tone(1046,.21,'sine',.03,.055);break;
   case 'card':tone(3800,.11,'noise',0,.24);tone(640,.06,'triangle',.045,.09,250);break;
   case 'tile':tone(1180,.049,'triangle',0,.22,730);tone(290,.12,'sine',.014,.19,160);break;
   case 'dice':for(let i=0;i<6;i++)tone(800+i*79,.056,'triangle',i*.054,.14,325);break;
   case 'wheel':for(let i=0;i<16;i++)tone(1440,.037,'triangle',.02*i+.002*i*i,.13,930);break;
   case 'spin':
    stop();
    tone(120,.31,synth?'sine':'triangle',0,.19,355);
    for(let i=0;i<14;i++)tone(synth?620+i*15:1800,.047,synth?'sine':'noise',i*.048,.11);
    for(let i=0;i<count;i++){
     const t=.46+i*.26/Math.max(1,count-1);
     tone(synth?530+i*90:310+i*36,.14,synth?'sine':'triangle',t,.23,synth?700:93);
     if(!synth)tone(2400,.04,'noise',t,.26);
    }break;
   case 'win':[523,659,784,1046].forEach((n,i)=>tone(n,.33,'sine',i*.084,.115));break;
  }
 }
 function speak(text,id='',recordedMeter){
  line=text;clip=id;waiting=true;
  if(ctx)play(recordedMeter);
 }
 async function play(recordedMeter){
  waiting=false;stop();
  if(!line||!on||!voice||!volume||document.hidden||!bus)return;
  const token=serial;
  const preferred=settings?.voiceURI&&speech?.getVoices().find(v=>v.localService&&v.voiceURI===settings.voiceURI);
  if(clip&&!preferred){
   try{
    const clips=await Promise.all([].concat(clip).map(async id=>{
     const data=window.BluebackClips?.[id];
     const bytes=data?Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer:
      await fetch('/voice/'+encodeURIComponent(id)+'.mp3').then(r=>r.arrayBuffer());
     return ctx.decodeAudioData(bytes);
    }));
    if(token!==serial)return;
    let when=ctx.currentTime;
    for(const audio of clips){
     const source=ctx.createBufferSource();source.buffer=audio;
     source.playbackRate.value=(settings?.voiceRate||100)/100;
     source.connect(bus);
     // An optional diagnostic tap measures only this recorded narration,
     // never readiness tones, game cues or a previous utterance on the bus.
     if(recordedMeter)try{
      source.connect(recordedMeter);
      source.addEventListener('ended',()=>{try{source.disconnect(recordedMeter)}catch{}},{once:true});
     }catch{/* The diagnostic must not interrupt playback. */}
     source.start(when);sources.push(source);
     when+=audio.duration/source.playbackRate.value+.045;
    }
    return;
   }catch{if(token!==serial)return}
  }
  try{
   const v=preferred||localVoice();if(!v)return;
   const msg=new SpeechSynthesisUtterance(line);msg.voice=v;msg.lang=v.lang;
   msg.volume=volume;msg.rate=(settings?.voiceRate||100)/100;speech.speak(msg);
  }catch{}
 }
 function bindVoice(btn){
  if(!btn)return;
  voices.add(btn);labels();
  btn.onclick=()=>{
   voice=!voice||!on;save(voiceKey,voice?'on':'off');
   if(!voice)stop();else if(!on)set(true);else play();
   labels();
  };
 }
 function config(next){
  settings=next;profile=settings.soundProfile;volume=settings.soundVolume/100;
  if(!volume||profile==='silent'&&!settings.voiceEnabled){volume=0;stop()}
  labels();if(bus)output();
 }
 function media(btn,video){
  const label=()=>btn.textContent=video.muted?'Enable sound':'Mute sound';
  video.addEventListener('volumechange',label);
  btn.onclick=()=>{const next=video.muted;set(next);video.muted=!next;label();video.play().catch(()=>{video.muted=true;label()})};
 }
 // Pairwise coprime pools give 1,430 unique two-day editions.
 const phrases={
"opening":["I tried behaving.","I promised I'd be good.","I left my halo at home.","I came here to be classy.","I had every intention of behaving.","I was going to play it cool.","I told Howard I'd keep it professional.","I almost made it through the night without flirting.","I put my best manners on.","I was on my best behavior."],
"twist":["Then you walked in.","Then you smiled at me.","Then you gave me that look.","Then you leaned in a little closer.","Then you said my name.","Then you winked.","Then I saw you in that outfit.","Then we made eye contact.","Then you flashed those dimples.","Then you called me darling.","Then you hit me with that grin."],
"finish":["There goes my reputation.","My halo needs a little adjustment.","Now even the velvet ropes are blushing.","Let's keep that between us.","Don't tell the chandelier. She loves to gossip.","I may need a cold shower.","Now my lipstick's got plans.","Somebody turn the air up.","Good thing the cameras can't read my mind.","I blame you entirely.","Behaving is overrated.","Now where did I put my halo?","And just like that, I'm trouble."]
};
 function edition(now=Date.now()){
  const n=Math.floor((now-Date.UTC(2026,11,18,6))/172800000);
  const parts=[],ids=[];
  for(const [name,pool] of Object.entries(phrases)){
   const i=((n*7)%pool.length+pool.length)%pool.length;
   parts.push(pool[i]);ids.push(name+String.fromCharCode(97+i));
  }
  return {text:parts.join(' '),ids};
 }
 let loadAsides;
 function banter(button){
  if(!button)return;
  button.title='A new flirty line from Ezmerelda every two days';
  button.onclick=()=>{
   const {text,ids}=edition();
   let dialog=document.getElementById('ez-aside');
   if(!dialog){
    dialog=document.createElement('dialog');dialog.id='ez-aside';
    dialog.setAttribute('aria-label','Ezmerelda after hours');
    dialog.innerHTML='<strong>EZMERELDA &nbsp; ♥ &nbsp; AFTER HOURS</strong><p></p><small>New line every two days</small><form method="dialog"><button>Close</button></form>';
    dialog.addEventListener('close',()=>{if(Array.isArray(clip)){stop();line=clip=''}});
    document.body.append(dialog);
   }
   dialog.querySelector('p').textContent=text;dialog.showModal();
   if(window.BluebackClips&&!window.BluebackClips[ids[0]]&&on&&voice){
    const token=serial;
    loadAsides??=new Promise(resolve=>{
     const script=document.createElement('script');script.src='/ez-asides.js';
     script.onload=resolve;script.onerror=()=>{loadAsides=null;resolve()};
     document.head.append(script);
    });
    loadAsides.then(()=>{if(dialog.open&&token===serial)speak(text,ids)});
   }else speak(text,ids);
  };
 }
 window.BBAudio={edition,banter,bind,bindVoice,stop,config,media,speak,unlock,tone,cue,set,get running(){return !!running()},get enabled(){return on},get output(){return bus}};
 for(const ev of ['pointerdown','touchend','keydown','click'])document.addEventListener(ev,e=>{
  // The sound button must act on the state shown before the gesture.
  if(buttons.has(e.target.closest?.('button'))||e.target.closest?.('#openingSound,#opening-sound'))return;
  if(!running())unlock();
 },{capture:true,passive:true});
 document.addEventListener('click',e=>{
  if(e.target.closest('.arch,.fp-door,.hallway-door,.room-tab,.room-button,.game-links a'))cue('door');
  if(e.target.closest('.playing-card:not(:disabled)'))cue('card');
  if(e.target.closest('.domino:not(:disabled)'))cue('tile');
 },true);
 window.addEventListener('storage',e=>{if(e.key===key)set(e.newValue==='on',false);if(e.key===voiceKey){voice=e.newValue==='on';if(!voice)stop();labels()}});
 window.addEventListener('pagehide',silence);
 // A restored document can miss storage events while it was cached.
 window.addEventListener('pageshow',e=>{if(e.persisted){voice=read(voiceKey,voice?'on':'off')==='on';set(read(key,on?'on':'off')==='on',false)}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(ctx?.state==='running')ctx.suspend().catch(()=>{})}else if(ctx&&on)unlock()});
})();
