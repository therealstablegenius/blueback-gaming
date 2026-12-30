import {mountElectricity} from './ekg-electricity.js';
import { generateStripSamples, FULL_SCENARIO_BANK, MONITOR_STATES as S, ACTION_NAMES, makeInstructorCase, getAttempts } from './ekg-kit.js';
import { readLocal, writeLocal, oxygenAt, sessionOnly } from './ekg-gauntlet.js';
import { mountEkgKit, createModeController } from './ekg-kit-mount.js';
import { liveVoice, radioDucker } from './lab-audio.js';
import { mountPractice, mountLeads } from './ekg.js';
import { noteFor } from './anatomy-landmark-patch.js';
const $=id=>document.getElementById(id);
const voice=liveVoice($('narrator'),$('ekg-announcer'));
import {mountLedger,buildSuiteUrl} from './blueback-sim-addon.js';
mountLedger($('transcript'));
$('bodyLink').href=buildSuiteUrl('./anatomy.html',{from:'ekg'});
$('opLink').href=buildSuiteUrl('./operating-room.html',{from:'ekg'});
const params=new URLSearchParams(location.search);
const notice=noteFor(params), linked=['anatomy','or'].includes(params.get('from'));
const focus=linked && /^(V[1-6]|II|V1-V6)$/.test(params.get('leads'))?params.get('leads'):'';
const caseLink=linked?FULL_SCENARIO_BANK.find(s=>s.id===params.get('scenario')):null;
const modes=$('ekg-mode-select'),start=$('ekg-start-btn'),beep=$('ekg-beep-toggle'),debrief=$('ekg-debrief');
const actions=[...document.querySelectorAll('[data-action]')];
const practice=mountPractice(voice),leads=mountLeads(voice,focus);
let modeController,lastSnap,priorScenario,originalView=false;
const intros={base:'Start a scenario. Check the patient’s pulse and read the tracing. Select one action. Call it in alerts the clinical team. Your first decision on each presentation is final.',
  stress:'Watch for changes in perfusion and rhythm. A change clears the previous pulse check. Choose the best team response before the patient deteriorates.',
  twins:'Two patients have exactly the same tracing. Check each pulse and assess breathing. A regular electrical rhythm alone cannot tell you whether blood is circulating. Practice only.',
  gauntlet:'Blind Call. Check the pulse to reveal the vital signs. Read the gain setting before comparing wave height. Missed cases return as new variants. Practice only.',
  instructor:'This instructor-authored practice case uses a fixed clinical template. It does not affect mastery.',
  anatomy:'Anatomy practice. '+notice+' Start the linked case to examine its rhythm. This guided case does not count toward Stress Mode.'};
function historyList(){
  const list=$('history-list');list.replaceChildren();
  for(const a of getAttempts().reverse().slice(0,20)){
    const p=document.createElement('p');
    p.textContent=[new Date(a.when).toLocaleDateString(),a.mode,FULL_SCENARIO_BANK.find(s=>s.id===a.scenarioId)?.label||'Instructor case',
      ACTION_NAMES[a.action],a.elapsedSec+' s',a.pulseChecked?'Pulse checked':'Pulse unchecked',a.grade,a.delta+'/100'].join(' · ');
    list.append(p);
  }
  if(!list.children.length)list.textContent='Your last 20 decisions will appear here.';
}
function vitals(s,reveal,elapsed=0){
  const t=s?.telemetry,blind=s?.blindCall&&!reveal;
  $('ekg-hr').textContent=s?.hr||'—';$('ekg-pulse').textContent=reveal?t.pulse.toUpperCase():'Unchecked';
  $('ekg-bp').textContent=blind?'—':t?.bp||'—';
  $('ekg-spo2').textContent=s&&!blind?oxygenAt(s,elapsed):'—';
}
function clock(t){
  const pad=n=>String(n).padStart(2,'0');
  $('time').textContent=pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60);
}
function vitalsText(){
  return ' Electrical rate '+($('ekg-hr').textContent==='—'?'unavailable':$('ekg-hr').textContent+' bpm')+
    '. Pulse '+$('ekg-pulse').textContent.toLowerCase()+'. Blood pressure '+$('ekg-bp').textContent.replace('/',' over ')+
    '. Oxygen saturation '+$('ekg-spo2').textContent+'.';
}
function render(snap){
  if([S.PENDING,S.ESCALATED].includes(snap.state))return;
  const {state,scenario:s,mastery:m,lastDebrief:d,mode,pulseChecked,elapsedSec}=snap;
  const active=state===S.ACTIVE,changed=priorScenario!==s;
  priorScenario=s;lastSnap=snap;originalView=false;
  const title=$('ekg-scenario-title');
  const label=mode==='twins'?'Patient '+(kit.engine.index+1)+' of 2':mode==='gauntlet'?'Blind Call':'Assess the patient';
  title.textContent=active?label:d?s.label:'Patient monitor';
  start.disabled=active;start.textContent=active?'In progress':d?'Next scenario':'Start scenario';
  actions.forEach(b=>b.disabled=!active||(b.dataset.action==='check_pulse'&&pulseChecked));
  $('instructor').hidden=active;
  modeController?.syncUi();
  $('signal-status').textContent=active?'● Live · ECG':d?'Decision review':'Reference strip';
  vitals(s,pulseChecked||!!d,elapsedSec);clock(elapsedSec);
  const cue=$('ekg-cue');
  cue.textContent=s?((s.paired&&pulseChecked)?s.telemetry.pulse==='present'?'Alert, breathing normally and comfortable.':'Unresponsive with no normal breathing. Emergency help is activated.':s.telemetry.cue):intros[mode];
  $('cueLabel').textContent=snap.deteriorated?'Change in condition':'Patient assessment';
  $('ekg-score').textContent=snap.score+' / '+snap.maxScore;
  $('ekg-mastery').textContent=m.mastered+' / '+m.total+' · '+m.pct+'%';
  $('stress-progress').textContent='Stress mastery '+m.stress.mastered+' / '+m.stress.total;
  $('storage').textContent=sessionOnly()?'Storage unavailable · session only':'Progress stays on this device';
  debrief.hidden=!d;
  if(d) {
    debrief.dataset.grade=d.grade;
    $('outcome').textContent='Howard · '+d.grade.toUpperCase()+' · '+d.delta+'/100 · '+d.elapsedSec+' s'+(d.practice?' · Practice only':'');
    $('reason').textContent=(snap.deteriorated?d.original+' → ':'')+s.label+'. '+d.msg+' '+s.notes;
    $('leak').textContent=d.biggestLeak?'Biggest leak · '+d.biggestLeak.tip+' ('+d.biggestLeak.count+')':'';
    $('timeline').replaceChildren(...d.timeline.map(event=>{
      const li=document.createElement('li');li.textContent=event.at+' s · '+event.text;return li;
    }));
    $('replay').textContent=d.post.postShockArtifactSec?'Simulated shock artifact. Resume CPR immediately.':'';
    $('review-strip').textContent='Review original strip';
    historyList();debrief.focus();
    voice.say([$('outcome').textContent,$('reason').textContent,$('leak').textContent].join('. '));
  } else if(active) {
    if(changed)title.focus({preventScroll:true});
    voice.say(cue.textContent+vitalsText()+(pulseChecked?' Choose the next team action.':' Check circulation and select one response.'));
  } else voice.say(intros[mode]);
}
const kit=mountEkgKit({canvas:$('ekg-canvas'),caliperAEl:$('caliper-a'),caliperBEl:$('caliper-b'),
  caliperReadoutEl:$('ekg-caliper-readout'),liveRegionEl:$('ekg-announcer'),duckRadioFn:radioDucker(),onStateChange:render,
  onTick(t,oxygen){
    if(Math.floor(t)!==Math.floor(lastSnap.elapsedSec)){clock(t);
      if(!lastSnap.scenario.blindCall||lastSnap.pulseChecked)$('ekg-spo2').textContent=oxygen;
      lastSnap.elapsedSec=t;}
  },
  onPost(post) {
    $('signal-status').textContent='Later rhythm check · simulated';
    $('replay').textContent=post.telemetry.cue;
    vitals(post,true);voice.say($('reason').textContent+' '+post.telemetry.cue+vitalsText()+' '+$('leak').textContent);
  }});
modeController=createModeController({engine:kit.engine,modeSelectEl:modes,unlockNoticeEl:$('ekg-unlock-notice'),liveRegionEl:$('ekg-announcer')});
start.onclick=()=>kit.startNextScenario();
function sound(on){beep.setAttribute('aria-pressed',String(on));beep.textContent=on?'Beep on':'Beep off';}
beep.onclick=()=>{const was=kit.audio.enabled;const enabled=kit.audio.toggle();sound(enabled);
  if(!was&&!enabled)voice.say('Web Audio is unavailable in this browser.');};
kit.audio.onError=()=>sound(false);
for(const b of actions)b.onclick=()=>kit.engine.act(b.dataset.action);
$('review-strip').onclick=()=>{
  const s=kit.engine.base;if(!s)return;
  originalView=!originalView;
  kit.reviewOriginal();
  const review=originalView?s:kit.engine.scenario;
  $('review-strip').textContent=originalView?'Show decision strip':'Review original strip';
  if(!originalView)kit.plot.set(generateStripSamples(review,12));
  $('signal-status').textContent=(originalView?'Original':'Decision')+' · '+review.label;
  vitals(review,true);voice.say(review.label+'. '+review.notes+vitalsText());
};

const caseKey='blueback_ekg_faculty_v1';
let cases=readLocal(caseKey,[]).filter(c=>{try{makeInstructorCase(c);return true;}catch{return false;}}).slice(0,30);
function guided(mode,s){
  if(!s||!kit.engine.setMode(mode,s))return;
  for(const o of [...modes.options])if(o.dataset.guided) o.remove();
  const option=new Option(mode==='anatomy'?'Anatomy case':'Instructor case',mode,true,true);
  option.dataset.guided='true';modes.add(option);modes.value=mode;
  $('instructor').open=false;start.focus();
}
modes.addEventListener('change',()=>{for(const o of [...modes.options])if(o.dataset.guided)o.remove();});
function renderCases(){
  $('custom').replaceChildren();
  cases.forEach((c,i)=>{
    const row=document.createElement('p'),b=document.createElement('button'),remove=document.createElement('button');
    b.textContent='Practice · '+c.title;b.onclick=()=>guided('instructor',makeInstructorCase(c));
    remove.textContent='Remove';remove.onclick=()=>{cases.splice(i,1);writeLocal(caseKey,cases);renderCases();};
    row.append(b,remove);$('custom').append(row);
  });
  $('export').disabled=!cases.length;
}
for(const s of FULL_SCENARIO_BANK)$('template').add(new Option(s.label,s.id));
function addCases(list){
  if(!Array.isArray(list)||!list.length||list.length+cases.length>30)throw Error('Use 1 to 30 saved cases.');
  const valid=list.map(c=>{makeInstructorCase(c);return {title:c.title,template:c.template,context:c.context};});
  cases=cases.concat(valid);writeLocal(caseKey,cases);renderCases();$('author-status').textContent=valid.length+' case(s) saved locally.';
}
$('author').onsubmit=e=>{e.preventDefault();try{addCases([Object.fromEntries(new FormData(e.target))]);e.target.reset();}catch(err){$('author-status').textContent=err.message;}};
$('export').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cases,null,2)],{type:'application/json'}));
  a.download='blueback-practice-cases.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('import').onchange=async e=>{
  try{const f=e.target.files[0];if(!f||f.size>64000)throw Error();addCases(JSON.parse(await f.text()));}
  catch{$('author-status').textContent='Use a valid exported case file with at most 30 cases.';}
  e.target.value='';
};
renderCases();historyList();
const tabs=[...document.querySelectorAll('[data-tab]')];
const electricity=mountElectricity(voice,leads);
$('openPads').onclick=()=>electricity.to('pads');
$('openCycle').onclick=()=>electricity.to('cycle');
for(const b of document.querySelectorAll('[data-open-troponin]'))b.onclick=()=>electricity.to('troponin');
$('tnReturn').onclick=()=>{$('tab-monitor').click();$('tab-monitor').focus();};
function openTab(id,update=true) {
  const labReport=id==='troponin';
  if(labReport)id='electricity';
  if(!tabs.some(b=>b.dataset.tab===id))id='monitor';
  voice.stop();leads.cancel();
  for(const b of tabs) {
    const t=b.dataset.tab,on=t===id;
    b.id='tab-'+t;b.setAttribute('aria-controls',t);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
    $(t).hidden=!on;$(t).setAttribute('role','tabpanel');$(t).setAttribute('aria-labelledby',b.id);
  }
  kit.setVisible(id==='monitor');
  if(id==='monitor')voice.say(lastSnap.lastDebrief?$('reason').textContent:$('ekg-cue').textContent+(lastSnap.scenario?vitalsText():''));
  if(id==='leads')leads.open();
  if(id==='electricity')electricity.open(labReport?'troponin':update?undefined:'pads',update);
  practice.open(id);
  if(update&&id!=='electricity')try{history.replaceState(null,'','#'+id);}catch{}
}
tabs.forEach((b,i)=>{
  b.onclick=()=>openTab(b.dataset.tab);
  b.onkeydown=e=>{
    const n=({ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1})[e.key];
    if(n!=null){e.preventDefault();tabs[n].click();tabs[n].focus();}
  };
});
if(linked) {
  $('linked').hidden=false;
  $('linked').textContent='3D Anatomy · '+(focus?'Lead focus '+focus+'. ':'')+notice;
}
kit.engine.emit();
if(caseLink)guided('anatomy',caseLink);
openTab(location.hash.slice(1),false);
window.addEventListener('hashchange',()=>openTab(location.hash.slice(1),false));
