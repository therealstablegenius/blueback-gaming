import {TECHNICAL_TRACKS,HUMAN_TRACKS} from './simkit-public-tracks.js';
import {CalibrationRun} from './simkit-calibration.js';
import {EventBus,AudioEngine,Telemetry,downloadLog} from './simkit-core.js';
const $=id=>document.getElementById(id),tracks={...TECHNICAL_TRACKS,...HUMAN_TRACKS},bus=new EventBus(),audio=new AudioEngine(),telemetry=new Telemetry(bus);
let key,index,run,reviewing=false;
let narrationRequest = 0;const runs=new Map();const runKey=()=>key+":"+$('mode').value;
for(const [group,items] of [['Technical & operational learning',TECHNICAL_TRACKS],['Human services & reasoning',HUMAN_TRACKS]]){const g=document.createElement('optgroup');g.label=group;for(const [id,t] of Object.entries(items))g.append(new Option(t.name,id));$('track').append(g)}
const requested=new URLSearchParams(location.search).get('track');if(Object.hasOwn(tracks,requested))$('track').value=requested;
const pct=n=>n===null?'—':Math.round(n*100)+'%';
function metrics(){const r=run.result;$('score').textContent=r.complete?'Practice complete · '+r.hits+' correct of '+r.total:r.answered+' of '+r.total+' answered';$('progress').max=r.total;$('progress').value=r.answered;$('accuracy').textContent=pct(r.accuracy);$('avg').textContent=pct(r.averageConfidence);$('brier').textContent=r.brier===null?'—':r.brier.toFixed(3);$('probes').textContent=r.probes;$('reviewed').textContent=r.reviewed+' reviewed / '+r.reviewRemaining+' to review';$('mode-note').textContent=run.mode==='challenge'?'Challenge hides the lesson before your first answer; optional evidence probes remain recorded.':'Guided practice shows the lesson before each question. Results are formative practice.';document.querySelectorAll('#steps button').forEach((b,i)=>{b.setAttribute('aria-current',index===i?'step':'false');b.lastChild.textContent=run.records.has(run.steps[i].id)?'Answered':'Open'})}
function stopNarration() {
  narrationRequest++;
  audio.stop();
  $('narration-status').textContent = '';
}
function focus(i,review=false){stopNarration();reviewing=review;index=Math.max(0,Math.min(run.steps.length-1,i));const s=run.steps[index],r=run.records.get(s.id);$('lesson-select').value=String(index);$('title').textContent=s.name;$('lesson').textContent=s.lesson;$('lesson').hidden=run.mode==='challenge'&&!r;$('review-status').textContent='';$('question').textContent=s.question;$('choices').replaceChildren();run.orders.get(s.id).forEach(j=>{const t=s.choices[j];const l=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name='decision';input.value=String(j);input.checked=!reviewing&&r?.choice===j;input.disabled=!!r&&!reviewing;l.append(input,document.createTextNode(t));$('choices').append(l)});$('confidence').value=r?String(Math.round(r.confidence*100)):'65';$('confidence-value').textContent=$('confidence').value+'%';$('confidence').disabled=!!r;$('submit').disabled=!!r;$('probe').disabled=!!r||!s.evidence||run.probes.has(s.id);$('evidence').hidden=!run.probes.has(s.id);$('evidence').textContent=s.evidence||'';$('feedback').textContent=r&&!reviewing?(r.correct?'Correct. ':'Review the stronger choice: '+s.choices[s.answer]+'. ')+(s.explanation||s.lesson)+' · Brier '+r.brier.toFixed(3):'';$('review').hidden=!r||r.correct||run.remediation.has(s.id)||reviewing;$('review-submit').hidden=!reviewing;$('prev').disabled=index===0;$('next').disabled=index===run.steps.length-1;bus.emit('step',{track:key,id:s.id,index});metrics()}
function load(reset=false){key=$('track').value;const t=tracks[key],id=runKey();if(reset||!runs.has(id)){runs.set(id,new CalibrationRun(t.steps,{mode:$('mode').value}));bus.emit('track-start',{track:key,mode:$('mode').value,reset});}run=runs.get(id);$('track-name').textContent=t.name;$('description').textContent=t.description;$('lesson-select').replaceChildren();$('steps').replaceChildren();t.steps.forEach((s,i)=>{const b=document.createElement('button'),title=document.createElement('span'),status=document.createElement('span');title.textContent=s.name;b.append(title,status);b.onclick=()=>focus(i);$('steps').append(b);$('lesson-select').add(new Option(s.name,String(i)))});focus(0)}
$('track').onchange=()=>load();$('mode').onchange=()=>load();$('reset').onclick=()=>load(true);$('lesson-select').onchange=()=>focus(Number($('lesson-select').value));$('prev').onclick=()=>focus(index-1);$('next').onclick=()=>focus(index+1);$('confidence').oninput=()=>{$('confidence-value').textContent=$('confidence').value+'%'};
$('probe').onclick=()=>{const s=run.steps[index];if(run.probe(s.id)){bus.emit('evidence-probe',{track:key,mode:run.mode,id:s.id});$('evidence').hidden=false;$('probe').disabled=true;metrics()}};
$('submit').onclick=()=>{const s=run.steps[index],choice=$('choices').querySelector('input:checked');if(!choice){$('feedback').textContent='Select a decision before submitting.';return}const r=run.submit(s.id,Number(choice.value),Number($('confidence').value)/100);if(!r)return;bus.emit('decision',{track:key,mode:run.mode,...r});audio.beep(r.correct?740:300);focus(index)};
$('review').onclick=()=>focus(index,true);$('review-submit').onclick=()=>{const s=run.steps[index],choice=$('choices').querySelector('input:checked');if(!choice){$('review-status').textContent='Select an answer to review.';return}if(run.review(s.id,Number(choice.value))){bus.emit('remediation',{track:key,id:s.id,mode:run.mode});focus(index);$('review-status').textContent='Review complete. First-attempt statistics are unchanged.'}else $('review-status').textContent='Review the lesson and try another decision.'};
$('speak').onclick = () => {
  const step = run.steps[index];
  const request = ++narrationRequest;
  const status = $('narration-status');
  status.textContent = '';
  const unavailable = () => {
    if (request === narrationRequest) {
      status.textContent = 'Narration unavailable on this device. Read the question and choices.';
    }
  };
  if (!audio.voice) {
    status.textContent = 'Narration unavailable while audio is off. Turn audio on to narrate.';
    return;
  }
  const lesson = $('lesson').hidden ? '' : step.lesson;
  const choices = run.orders.get(step.id).map(choice => step.choices[choice]).join('. ');
  const text = [step.name, lesson, step.question, choices].filter(Boolean).join(' ');
  const started = audio.speak(text, {
    onerror(event) {
      if (event.error !== 'canceled' && event.error !== 'interrupted') unavailable();
    }
  });
  if (!started) unavailable();
};
$('audio').onclick = () => {
  audio.voice = audio.enabled = !audio.enabled;
  if (!audio.enabled) stopNarration();
  $('audio').textContent = 'Audio: ' + (audio.enabled ? 'on' : 'off');
  $('audio').setAttribute('aria-pressed', String(audio.enabled));
};
$('export-json').onclick=()=>downloadLog(telemetry.json({module:'specialty',track:key,result:run.result,sessionRuns:[...runs].map(([key,r])=>({key,result:r.result}))}),'json','blueback-simkit-'+key);addEventListener('pagehide',stopNarration);load();
