// One opt-in reader for public simulations. Never inspect saved history, text
// fields, file names, sign-in forms or the clipboard. Use a local device voice.
const $=s=>document.querySelector(s);
const pref='blueback:simulation-reader';
let enabled=false, generation=0, active=null, timer=0, voice=null;
const speech=window.speechSynthesis;
const bar=document.createElement('div');
bar.className='bu-listen';
bar.setAttribute('role','group');
bar.setAttribute('aria-label','Simulation narration');
bar.innerHTML='<button type="button" aria-pressed="false">Speak everything</button><button type="button" hidden>Read again</button><output role="status"></output>';
const [toggle,replay,message]=bar.children;
const med=location.pathname.startsWith('/blueback-university/');
const home=med&&/\/(index\.html)?$/.test(location.pathname);
if(med&&!home){
  const back=document.createElement('a');
  back.href='/blueback-university/';back.textContent='Medical Labs';
  bar.insertBefore(back,message);
}
const ignore='script,style,noscript,template,form:not(#five),datalist,textarea,input,option,[contenteditable],audio,video,[hidden],[aria-hidden="true"],.sr-only,.bu-listen,.spoken,#bb-io,#custom,#history,#author-status,#ekg-announcer,#announce,#audio-state,#speech,#circulationSpeech,#gasSpeech,#voiceStatus,#bsub,#voiceNotice,#loading,#load,#time,#clk,#frames,#fr,#record-note,#storage,#voiceImports';
const tidy=s=>s.replace(/\s+/g,' ').trim();
function visible(n){
  return n && !n.closest(ignore) && (n.checkVisibility?n.checkVisibility({visibilityProperty:true}):n.getClientRects().length>0);
}
function words(root){
  if(!visible(root))return '';
  const parts=[];
  const add=s=>{const t=tidy(s||'');if(t&&t!==parts.at(-1)&&!/^[-–—·+↗→←]+$/.test(t))parts.push(t);};
  function visit(el){
    if(el.nodeType===Node.TEXT_NODE){add(el.textContent);return;}
    if(el.nodeType!==Node.ELEMENT_NODE||el.matches(ignore)||el.matches('dialog:not([open])'))return;
    const style=getComputedStyle(el);
    if(style.display==='none'||style.visibility==='hidden')return;
    if(el.matches('details:not([open])')){add(el.querySelector('summary')?.innerText);return;}
    if(el.matches('select')){
      add(el.getAttribute('aria-label'));
      const choices=Array.from(el.options);
      add(el.selectedOptions[0]?.textContent);
      if(choices.length<=12)for(const o of choices)if(!o.selected&&!o.hidden)add(o.textContent);
      return;
    }
    if(el.matches('button,canvas,img,svg,[role="img"]')){
      add(el.getAttribute('aria-label')||el.getAttribute('alt')||(el.matches('button')?el.innerText:''));
      return;
    }
    for(const node of el.childNodes)visit(node);
  }
  visit(root);
  return parts.map(p=>/[.!?]$/.test(p)?p:p+'.').join(' ');
}
function spoken(text){
  return text.replace(/SpO[₂2]/gi,'oxygen saturation').replace(/mmHg/g,'millimeters of mercury')
   .replace(/\bbpm\b/gi,'beats per minute').replace(/\bng\/mL\b/g,'nanograms per milliliter')
   .replace(/\bng\/L\b/g,'nanograms per liter').replace(/\b911\b/g,'nine one one')
   .replace(/\b(EKG|ECG|CPR|PEA|QRS|VT|VF|EMT|CDL|ATC|WASD)\b/g,x=>x.split('').join(' '))
   .replace(/(\d)\s*\/\s*(\d)/g,'$1 over $2').replace(/\s*[·↗→←]\s*/g,', ');
}
function cancel(){
  generation++;
  if(active){active=null;speech?.cancel();}
}
function paint(on,note){
  enabled=on;
  toggle.textContent=on?'Stop reading':'Speak everything';
  toggle.setAttribute('aria-pressed',String(on));
  replay.hidden=!on;message.textContent=note;
}
function remember(on){
  try{if(on)sessionStorage.setItem(pref,'on');else sessionStorage.removeItem(pref);}catch{}
}
function stop(note='Reading stopped.',forget=true){
  clearInterval(timer);cancel();paint(false,note);if(forget)remember(false);
}
function read(text){
  if(!enabled||document.hidden||!text)return;
  cancel();
  const batch=generation;
  const chunks=[];
  for(const sentence of spoken(text).split(/(?<=[.!?])\s+/)){
    if(!sentence)continue;
    for(const part of sentence.match(/.{1,155}(?:\s+|$)|\S{1,155}/g)||[]){
      if(chunks.length&&chunks.at(-1).length+part.length<155)chunks[chunks.length-1]+=' '+part;
      else chunks.push(part);
    }
  }
  function next(){
    if(!enabled||batch!==generation||document.hidden)return;
    if(!chunks.length){active=null;message.textContent='Listening for changes.';return;}
    try{
      const u=active=new SpeechSynthesisUtterance(chunks.shift());
      u.voice=voice;u.lang=voice.lang;u.rate=.97;
      u.onstart=()=>{if(batch===generation)message.textContent='Reading aloud.';};
      u.onend=next;
      u.onerror=e=>{
        if(batch!==generation)return;
        active=null;
        if(['interrupted','canceled'].includes(e.error))message.textContent='Ready for the next step.';
        else stop('Tap Speak everything to retry with a local English voice.');
      };
      speech.speak(u);
    }catch{stop('Device speech unavailable. Follow the on-screen text.');}
  }
  next();
}
// Only announce meaningful transitions. Animation frames, clocks and live
// instruments are snapshots on request, never a stream of interruptions.
const watched=[
 '#outcome','#reason','#leak','#ekg-cue','#ekg-pulse','#ekg-score','#qfeedback','#lfeedback',
 '#lnotes','#lposition','#lscore','#qnum','#five','#padTitle','#padWhere','#padWhy','#padTip',
 '#axisTitle','#axisWhy','#beatTitle','#beatBody','#beatIon','#cellTitle','#cellBody','#troponinContent',
 '#info','#task','#report','#mastered','#landmark','#pname','#pgoal','#nextStep','#stepName','#goal',
 '#guide','#crumb','#teach','#toast','#cn','#ch','#acts','#caseLabel','#pointText',
 '#question','#options','#verdict','#why','#result','#coaching','#voice','#corrections',
 '#title','#fact','#transcript:not(:has(.spoken))','#choices','#feedback','#mastery','#coverage',
 '#circulationReading','#circulationFeedback','#circulationScoreStatus','#gasReading','#gasFeedback','#gasScoreStatus',
 '#objective','#progress-text','#details','#action','#system','#help','#components','#evidence',
 '#region-name','#region-note','#scenario-description','#step-label','#graphics','#render-state'
];
const ids=watched.join(',');
let snapshot=new Map(), dialog=null, target;
function mount(){
  dialog=$('dialog[open]');
  const parent=dialog||target;
  if(bar.parentNode!==parent)parent.prepend(bar);
}
function sample(){
  const data=new Map();
  const root=dialog||document;
  for(const el of root.querySelectorAll(ids)){
    if(!el.textContent.trim()||!visible(el))continue;
    const value=words(el);
    if(value)data.set(el.id,value);
  }
  return data;
}
function full(){
  mount();snapshot=sample();
  read(words(dialog||document.body));
}
function changed(){
  if(!enabled||document.hidden)return;
  if(dialog!==$('dialog[open]')){full();return;}
  const now=sample(),lines=[];
  for(const [id,value] of now)if(snapshot.get(id)!==value){
    if(id==='ekg-pulse')lines.push('Pulse. '+value);
    else if(id==='ekg-score')lines.push('Session score. '+value);
    else lines.push(value);
    if(id==='ekg-cue')lines.push(words($('.vitals')),words($('.actions[aria-label="Clinical interventions"]')));
  }
  snapshot=now;
  if(lines.length)read([...new Set(lines)].join(' '));
}
const narratorButtons='#narrator,#speak,#guideVoice,#narr,#aloud,#listen';
function start(){
  if(!speech||!window.SpeechSynthesisUtterance)return stop('Speech is unavailable in this browser. Follow the on-screen text.');
  voice=speech.getVoices().find(v=>v.localService&&/^en(?:$|[-_])/i.test(v.lang));
  if(!voice)return stop('No local English voice is ready. Enable a device voice, then try again.');
  for(const b of document.querySelectorAll(narratorButtons))if(b.getAttribute('aria-pressed')==='true')b.click();
  if(med&&location.pathname.endsWith('/health.html'))$('#bar:not([hidden]) #bclose')?.click();
  for(const a of document.querySelectorAll('audio'))if(!a.paused)a.pause();
  speech.cancel();remember(true);paint(true,'Starting narration…');full();
  clearInterval(timer);timer=setInterval(changed,450);
}
toggle.addEventListener('click',()=>enabled?stop():start());
replay.addEventListener('click',full);
function init(){
  target=$('#app > header')||$('aside#panel')||$('aside#left')||$('main')||document.body;
  mount();
  const dialogWatch=new MutationObserver(()=>{if(enabled)changed();else mount();});
  for(const d of document.querySelectorAll('dialog'))dialogWatch.observe(d,{attributes:true,attributeFilter:['open']});
  try{
    if(sessionStorage.getItem(pref)==='on'){
      if(speech?.getVoices().some(v=>v.localService&&/^en(?:$|[-_])/i.test(v.lang)))start();
      else message.textContent='Tap Speak everything when your voice is ready.';
    }
  }catch{}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a,summary');
  if(!enabled||!b||bar.contains(b))return;
  if(b.matches(narratorButtons+',#narrate,#speakLesson,#circulationNarrate,#gasNarrate,#repeat,#stop,#circulationStop,#gasStop,#playClip,#speakPoint,#bplay,#bprev,#bnext,#bstudy,[data-say],[data-play],.spoken button')){
    stop('Using the lesson audio controls.');return;
  }
  requestAnimationFrame(()=>{
    if(!enabled)return;
    if(b.matches('[data-tab],[data-course],[data-lesson],#practice,#explore,#next,#prev,#openCycle,#openPads,[data-open-troponin]')){
      full();return;
    }
    const pane=b.closest('#bpane,#epane,#hpane,#btabs,#etabs,#htabs');
    const details=b.closest('details');
    if(pane)read(words(pane.closest('section.course')));
    else if(details?.open&&b.matches('summary'))read(words(details));
    else changed();
  });
},true);
document.addEventListener('change',e=>{
  if(!enabled)return;
  const el=e.target;
  if(el.matches('select,input[type=radio],input[type=checkbox],input[type=range]')){
    requestAnimationFrame(()=>{
      if(!enabled)return;
      if(el.id==='mission')return full();
      const pane=el.closest('#bpane,#epane,#hpane');
      if(pane)return read(words(pane));
      const label=el.selectedOptions?.[0]?.textContent||el.labels?.[0]?.innerText||el.getAttribute('aria-label');
      if(label)read(label);
      changed();
    });
  }
});
document.addEventListener('play',e=>{if(enabled&&e.target.matches?.('audio,video'))stop('Playing the lesson recording.');},true);
document.addEventListener('keydown',e=>{if(enabled&&e.key==='Escape')stop();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&enabled)stop('Reading paused. Tap to restart.',false);});
addEventListener('hashchange',()=>{if(enabled)requestAnimationFrame(full);});
addEventListener('pagehide',()=>stop('',false));
