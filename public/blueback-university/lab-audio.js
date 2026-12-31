// Host integration is optional. Never change the station's saved volume.
const duckers=new Set();
let undo=null;
export function radioDucker() {
  const token={};
  return on=>{
    if(!on) {duckers.delete(token);if(!duckers.size){undo?.();undo=null;}return;}
    duckers.add(token);
    if(undo) return;
    const station=globalThis.BBStation;
    if(typeof station?.level==='function') {
      const own=Object.hasOwn(station,'level'), original=station.level;
      const reduced=function(k=1){return original.call(this,k*.22);};
      station.level=reduced;
      undo=()=>{
        if(station.level!==reduced) return;
        if(own) station.level=original;else delete station.level;
        station.was=-1;station.level();
      };
      station.level();
    } else {
      const node=document.querySelector('audio[data-radio="sexchun8"]');
      if(node) {const v=node.volume;node.volume=v*.22;undo=()=>{if(Math.abs(node.volume-v*.22)<.001)node.volume=v;};}
    }
  };
}
export function liveVoice(button,region) {
  const host=()=>globalThis.BBNarrator;
  let enabled=false, utterance=null, serial=0;
  const duck=radioDucker();
  const details=document.createElement('details'),summary=document.createElement('summary'),text=document.createElement('p'),
    replay=document.createElement('button'),stopBtn=document.createElement('button'),speed=document.createElement('select'),status=document.createElement('span');
  details.className='spoken';details.dataset.noread='';
  summary.textContent='Narration & transcript';replay.type=stopBtn.type='button';replay.textContent='Replay';stopBtn.textContent='Stop';
  speed.setAttribute('aria-label','Narration speed');
  for(const rate of [.8,1,1.2,1.5])speed.add(new Option(rate+'×',rate,rate===1,rate===1));
  status.setAttribute('role','status');details.append(summary,text,replay,stopBtn,speed,status);
  (document.querySelector('#transcript')||region.parentElement).append(details);
  const paint=()=>{
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent=enabled?'Narrator on':'Narrator off';
  };
  function stop(){
    serial++;
    if(utterance) globalThis.speechSynthesis?.cancel();
    utterance=null;duck(false);status.textContent='';
  }
  function play(){
    stop();if(!text.textContent||document.hidden)return;
    if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance||globalThis.BBAudio?.enabled===false) {
      status.textContent='Voice unavailable. Read the transcript.';details.open=true;return;
    }
    const batch=serial;
    const spoken=text.textContent
      .replace(/hs-cTnI/g,'high sensitivity cardiac troponin I').replace(/hs-cTnT/g,'high sensitivity cardiac troponin T')
      .replace(/cTnI/g,'cardiac troponin I').replace(/cTnT/g,'cardiac troponin T')
      .replace(/ng\/mL/g,'nanograms per milliliter').replace(/ng\/L/g,'nanograms per liter')
      .replace(/\b(\d+)–(\d+) hours/g,'$1 to $2 hours').replace(/STEMI/g,'S T elevation heart attack').replace(/911/g,'nine one one')
      .replace(/Ca²⁺/g,'calcium, two plus').replace(/\b(RA|LA|LL|RL|SA|ATP|ST|QT|TP)\b/g,t=>t.split('').join(' '))
      .replace(/\baV([RLF])\b/g,'augmented V $1').replace(/\bV([1-6])\b/g,'V $1').replace(/SpO₂/g,'oxygen saturation').replace(/\bbpm\b/g,'beats per minute')
      .replace(/\bQRS\b/g,'Q R S').replace(/\bPR\b/g,'P R').replace(/\bAV\b/g,'A V').replace(/\bEKG\b/g,'E K G')
      .replace(/\bVF\b/g,'V F').replace(/\bVT\b/g,'V T').replace(/\bLAD\b/g,'L A D').replace(/\bCPR\b/g,'C P R');
    const chunks=spoken.split(/(?<=[.!?])\s+/).filter(Boolean);
    const next=()=>{
      if(batch!==serial) return;
      if(!chunks.length){utterance=null;duck(false);status.textContent='';return;}
      const u=utterance=new SpeechSynthesisUtterance(chunks.shift().trim());
      u.lang='en-US';u.rate=+speed.value;
      const local=speechSynthesis.getVoices().find(v=>v.localService && /^en[-_]/.test(v.lang));
      if(local)u.voice=local;
      u.onstart=()=>{if(batch===serial){duck(true);status.textContent='Speaking';}};
      u.onend=next;
      u.onerror=()=>{if(batch===serial){stop();status.textContent='Voice unavailable. Use the transcript.';}};
      speechSynthesis.speak(u);
    };
    next();
  }
  function say(message,announcement=message) {
    stop();text.textContent=message;region.textContent=announcement;
    if(enabled&&host()?.on!==false)play();
  }
  function sync(){if(host()){enabled=host().on;paint();if(!enabled)stop();}}
  window.addEventListener('load',sync);
  document.addEventListener('click',e=>{if(e.target.closest('.sx8-say'))queueMicrotask(sync);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  button.onclick=()=>{enabled=!enabled;host()?.set(enabled);paint();if(enabled)play();else stop();};
  replay.onclick=play;stopBtn.onclick=stop;speed.onchange=()=>{if(utterance)play();};
  paint();return {say,stop,sync};
}
