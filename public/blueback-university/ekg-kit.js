// Blueback University | MED-140. Synthetic teaching signals only.
import {attachEkgDebriefAddon} from './blueback-sim-addon.js';
import { readLocal, writeLocal, recordReview, buildInterleavedDeck, requeueVariant,
  mutateAfterIntervention, computeFailureTranscript } from './ekg-gauntlet.js';

export const CALIBRATION=Object.freeze({mmPerSec:25,mmPerMv:10,smallBoxSec:.04,bigBoxSec:.2,pxPerMm:3.8,
  get pxPerSec(){return this.mmPerSec*this.pxPerMm;}});
export const MONITOR_STATES=Object.freeze({IDLE:'IDLE',ACTIVE:'ACTIVE_SCENARIO',ACTIVE_SCENARIO:'ACTIVE_SCENARIO',
  PENDING:'INTERVENTION_PENDING',INTERVENTION_PENDING:'INTERVENTION_PENDING',ESCALATED:'ESCALATED',DEBRIEF:'DEBRIEF'});
export const MONITOR_ACTIONS=Object.freeze({CHECK_PULSE:'check_pulse',WATCH:'keep_watching',CPR:'start_cpr',DEFIB:'defibrillate',CALL_IN:'call_it_in'});
export const ACTION_NAMES={check_pulse:'Check pulse',keep_watching:'Keep watching',start_cpr:'Start CPR',
  defibrillate:'Defibrillate',call_it_in:'Call it in'};

function rhythm(id,label,hr,notes,options={}) {
  const r={id,rhythm:id,rhythmId:id,archetype:id,label,hr,notes,pWavePresent:true,prSec:.16,qrsSec:.08,
    regularity:'regular',...options};
  r.regular=r.regularity==='regular';
  r.prCategory ||= !r.pWavePresent?'na':r.prSec>.20?'prolonged':'normal';
  r.qrsCategory ||= !r.qrsSec?'na':r.qrsSec>=.12?'wide':'narrow';
  return r;
}
const noP={pWavePresent:false,prSec:null};
export const RHYTHMS=[
  rhythm('nsr','Normal sinus rhythm',68,'One P wave leads into each narrow QRS. The R–R intervals are even. A normal tracing alone does not prove there is a pulse.'),
  rhythm('brady','Sinus bradycardia',48,'The sinus pattern is intact, with a rate under 60 per minute. Assess symptoms and perfusion.'),
  rhythm('tachy','Sinus tachycardia',118,'Look for a P before each narrow QRS at a rate above 100 per minute. Consider the clinical context.'),
  rhythm('afib','Atrial fibrillation',138,'The R–R intervals vary without a repeating pattern. No distinct P waves precede the QRS complexes.',{...noP,regularity:'irregularly_irregular',qrsSec:.09}),
  rhythm('aflutter','Atrial flutter',75,'The baseline has repeating flutter waves. This example has four atrial waves per ventricular complex.',noP),
  rhythm('av_block_1st','First-degree AV block',68,'Each P conducts. The PR is consistently prolonged at 280 ms.',{prSec:.28}),
  rhythm('av_block_2_m1','Mobitz I · Wenckebach',58,'PR lengthens from beat to beat until a P wave fails to conduct. It then shortens again.',{regularity:'grouped_irregular',prCategory:'variable',prSec:null,qrsSec:.09}),
  rhythm('av_block_2_m2','Mobitz II',42,'Conducted beats keep the same PR. A P wave suddenly has no following QRS. The QRS is wide in this example.',{regularity:'irregular',prSec:.18,qrsSec:.14}),
  rhythm('av_block_3rd','Complete AV block',34,'P waves and ventricular escape beats follow independent clocks. There is no fixed PR relationship.',{prCategory:'variable',prSec:null,qrsSec:.15}),
  rhythm('pvc','Sinus rhythm with PVCs',78,'Look for a premature wide beat followed by a pause. Grade the underlying sinus beats for P, PR and QRS.',{regularity:'irregular',pvcEvery:5}),
  rhythm('vt','Ventricular tachycardia',185,'Fast, regular, wide complexes in this example. Check the patient for a pulse.',{...noP,qrsSec:.16}),
  rhythm('vf','Ventricular fibrillation',0,'The trace is disorganized. There are no identifiable QRS complexes or measurable ventricular rate.',{...noP,regularity:'chaotic',qrsSec:null}),
  rhythm('asystole','Asystole',0,'No ventricular activity is visible. Check the patient, connections and another lead without delaying CPR.',{...noP,regularity:'na',qrsSec:null}),
  rhythm('stemi','Sinus rhythm with ST elevation',106,'The ST segment is raised. Assess symptoms, escalate suspected acute coronary syndrome and obtain a diagnostic 12-lead ECG.',{stShiftMv:.32}),
  rhythm('svt','Supraventricular tachycardia',176,'This example has a sudden, rapid, regular narrow-complex rhythm with no clearly visible P waves.',noP)
];
const library=Object.fromEntries(RHYTHMS.map(s=>[s.id,s]));
export const regularityNames={regular:'Regular',irregular:'Irregular',grouped_irregular:'Grouped beats',
  irregularly_irregular:'Irregularly irregular',chaotic:'Chaotic',na:'No complexes'};
const rule=(grade,delta,msg)=>({grade,delta,msg});
const full=msg=>rule('optimal',100,msg), partial=(n,msg)=>rule('partial',n,msg), unsafe=msg=>rule('unsafe',0,msg);
const perfusing={
  start_cpr:unsafe('There is a pulse. Reassess perfusion and support the patient. Arrest compressions are inappropriate here.'),
  defibrillate:unsafe('This patient has a pulse. An unsynchronized shock is inappropriate in this case.')};
const watchRules=(msg,credit=50)=>({...perfusing,keep_watching:full(msg),
  call_it_in:partial(credit,'Review is reasonable. Continue observation and reassess for symptoms or changes in vital signs.')});
const callRules=(msg,credit)=>({...perfusing,call_it_in:full(msg),
  keep_watching:credit?partial(credit,'Monitoring alone delays care. '+msg):unsafe('This patient needs immediate team assessment. '+msg)});
const shockRules={
  defibrillate:full('The pads are ready. Deliver the indicated shock, then immediately resume high-quality CPR.'),
  start_cpr:partial(60,'CPR supports circulation. With the defibrillator ready, deliver the indicated shock promptly and resume CPR.'),
  keep_watching:unsafe('This is shockable arrest. The team needs prompt defibrillation and CPR.'),
  call_it_in:unsafe('Help is already activated. Do not delay defibrillation and CPR.')};
const compressionRules={
  start_cpr:full('No pulse and no shockable rhythm. Start high-quality CPR immediately and follow the arrest team’s protocol.'),
  defibrillate:unsafe('This arrest rhythm is nonshockable. Start CPR immediately.'),
  keep_watching:unsafe('Absence of a pulse requires immediate CPR in this case.'),
  call_it_in:partial(40,'Calling for help is important. Help is activated here, so begin CPR immediately.')};
function patient(id,key,label,archetype,pulse,bp,spo2,cue,scoring,other={}) {
  return {...library[key],id,archetype,label,mode:'base',telemetry:{pulse,bp,spo2,cue},scoring,...other};
}
const vf=patient('vf_arrest','vf','Ventricular fibrillation','shockable_arrest','absent','—','—',
  'A patient collapses and is gasping. The team has activated the emergency response. Pads are attached and ready.',shockRules);
const asystole=patient('asystole_arrest','asystole','Asystole','nonshockable_arrest','absent','—','—',
  'The patient is unresponsive and apneic. Help is on the way. The team confirmed the tracing in two leads.',compressionRules);
const pea=patient('pea_arrest','nsr','Pulseless electrical activity','nonshockable_arrest','absent','—','—',
  'The patient is unresponsive and not breathing normally. Emergency response is active. Check circulation.',compressionRules);
const stable=patient('nsr_01','nsr','Normal sinus rhythm','benign','present','122/78','99%',
  'The patient is alert and comfortable during a routine check. Assess circulation and choose the next step.',watchRules('The patient is stable and perfusing. Continue to monitor and reassess.'));
const vtPulse=patient('vt_pulse','vt','Unstable monomorphic VT with a pulse','unstable_tachycardia','weak','76/46','86%',
  'The complexes have widened. The patient is confused and pale. Reassess the pulse now.',
  callRules('Activate the emergency team now for unstable tachycardia with a pulse and preparation for synchronized cardioversion.',0),{hr:190});
export const SCENARIO_BANK=[
  vf,
  patient('vt_pulseless_to_vf','vt','Pulseless ventricular tachycardia','shockable_arrest','absent','—','—',
    'The patient collapses after reporting palpitations. No normal breathing. Help is activated and the defibrillator is ready.',shockRules,
    {deteriorateAfterSec:18,deterioratedTo:vf}),
  pea,
  patient('stemi_perfusing','stemi','Suspected acute coronary syndrome','suspected_acs','present','138/86','95%',
    'Severe pressure in the chest radiates to the left arm. The patient is awake, sweaty and nauseated.',
    callRules('Activate urgent chest pain care and obtain a 12-lead ECG. A single monitor lead cannot establish STEMI.',45)),
  stable,asystole,
  patient('pvc_01','pvc','Sinus rhythm with isolated PVCs','benign','present','120/72','98%',
    'The patient feels an occasional skipped beat. No chest pain, shortness of breath or dizziness. The team is aware.',
    watchRules('Continue monitoring, document the ectopy and reassess for a change in symptoms.'))
];
export const STRESS_SCENARIO_BANK=[
  patient('av_block_1st','av_block_1st','First-degree AV block','benign','present','126/78','98%',
    'The patient feels well at a scheduled follow-up. The provider knows about the tracing.',
    watchRules('Stable 1:1 conduction with a prolonged PR. Continue monitoring and routine clinical review.')),
  patient('av_block_mobitz_1','av_block_2_m1','Mobitz I · Wenckebach','benign','present','114/70','97%',
    'Earlier lightheadedness has resolved. The clinician has assessed the patient and requested observation.',
    watchRules('Continue to monitor the stable patient. Report recurrent symptoms or worsening perfusion.',65)),
  patient('av_block_mobitz_2','av_block_2_m2','Mobitz II','unstable_bradycardia','weak','88/52','91%',
    'The patient feels faint. Skin is cool and blood pressure is falling.',
    callRules('Activate advanced support for symptomatic block and urgent pacing assessment.',35),
    {deteriorateAfterSec:20,deterioratedTo:asystole}),
  patient('av_block_3rd','av_block_3rd','Complete AV block','unstable_bradycardia','weak','78/46','88%',
    'The patient is pale and increasingly confused, with a very slow ventricular rate.',
    callRules('Activate advanced support immediately. Prepare for pacing assessment in this unstable patient.',0),
    {deteriorateAfterSec:16,deterioratedTo:asystole}),
  patient('afib_rvr','afib','Atrial fibrillation with rapid ventricular response','symptomatic_tachycardia','present','118/74','94%',
    'The patient is short of breath and reports a racing, uneven heartbeat.',
    callRules('Call the clinical team for a 12-lead ECG and prompt assessment of the symptomatic rapid rhythm.',55)),
  patient('svt_narrow','svt','Supraventricular tachycardia','symptomatic_tachycardia','present','104/68','95%',
    'A sudden racing heartbeat started at rest. Symptoms persist.',
    callRules('Escalate for assessment of the sustained rapid rhythm. Monitor for instability.',45),
    {deteriorateAfterSec:22,deterioratedTo:vtPulse})
].map(s=>({...s,mode:'stress'}));
export const FULL_SCENARIO_BANK=[...SCENARIO_BANK,...STRESS_SCENARIO_BANK];
export const MONITOR_SCENARIOS=SCENARIO_BANK;

// Matched signal, different clinical findings. No HR/colour/audio shortcut.
export function twinCases(random=Math.random) {
  return (random()<.5?[stable,pea]:[pea,stable]).map(s=>({...s,blindCall:true,paired:true,seed:140,
    telemetry:{...s.telemetry,cue:'A patient is being assessed by the team. Check the pulse and assess breathing before choosing a response.'}}));
}
// Beat times are seconds. No beat is squeezed into a fixed phase when HR changes.
function seeded(seed) {
  let v=seed>>>0||1;
  return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;};
}
const gaussian=(x,center,width,amp)=>amp*Math.exp(-.5*((x-center)/width)**2);
export function evalBeatVoltage(t,opts={}) {
  const {rhythm='nsr',qrsSec=.08,prSec=.16,stShiftMv=0,hasPWave=true}=opts;
  if(rhythm==='asystole') return 0;
  if(rhythm==='vf') return .31*Math.sin(32*t+.8*Math.sin(3*t))+.19*Math.sin(49*t+1)+.125*Math.sin(23*t+2);
  const q=t-(prSec||0), f=q/qrsSec;
  let v=hasPWave?gaussian(t,.044,.017,.16):0;
  if(qrsSec>=.12 || opts.wideComplex || rhythm==='vt') {
    v+=gaussian(f,.36,.19,1.18)-gaussian(f,.79,.16,.62)-gaussian(q,qrsSec+.11,.05,.32);
  } else {
    v+=gaussian(f,.14,.077,-.14)+gaussian(f,.43,.105,1.19)-gaussian(f,.78,.10,.32);
    if(stShiftMv) v+=stShiftMv*(1/(1+Math.exp(-(q-qrsSec-.008)/.006))-1/(1+Math.exp(-(q-.26)/.018)));
    v+=gaussian(q,qrsSec+.175,.043,stShiftMv?.44:.30);
  }
  return v;
}

export function generateStripSamples(spec,durationSec=10,sampleRate=250) {
  const s={...library[spec.rhythm],...spec};
  if(!library[s.rhythm] || !Number.isFinite(durationSec) || durationSec<=0 || durationSec>300 ||
    !Number.isInteger(sampleRate) || sampleRate<100 || sampleRate>2000) throw new RangeError('Invalid strip');
  const hr=s.hr, rr=hr>0?60/hr:0, random=seeded(s.seed??140);
  if(!Number.isFinite(hr) || hr<0 || hr>300) throw new RangeError('Invalid rate');
  const samples=new Float32Array(Math.floor(durationSec*sampleRate));
  const pTimes=[],qrsTimes=[],events=[];
  const origin=.42-(s.phaseOffsetSec||0), gainScale=s.gainScale||1;
  function wave(at,from,to,fn) {
    const first=Math.max(0,Math.floor((at+from)*sampleRate));
    const end=Math.min(samples.length,Math.ceil((at+to)*sampleRate));
    for(let i=first;i<end;i++) samples[i]+=fn(i/sampleRate-at);
  }
  function atrial(at) {
    if(at>=0 && at<durationSec) pTimes.push(at);
    wave(at,-.025,.13,t=>gaussian(t,.044,.017,.16));
  }
  function ventricular(qrs,pr=null,pvc=false) {
    const width=pvc?.16:s.qrsSec;
    const peak=qrs+width*(width>=.12?.36:.43);
    if(peak>=0 && peak<durationSec) {
      qrsTimes.push(peak);
      events.push({qrs,peak,pr,width,pvc});
    }
    const opt={rhythm:s.rhythm,prSec:0,qrsSec:width,hasPWave:false,stShiftMv:pvc?0:s.stShiftMv};
    wave(qrs,-.04,.52,t=>evalBeatVoltage(t,opt));
  }
  if(s.rhythm==='av_block_3rd') {
    for(let t=origin-.12;t<durationSec;t+=60/79) atrial(t);
    for(let t=origin+.23;t<durationSec;t+=rr) ventricular(t);
  } else if(s.rhythm==='av_block_2_m1' || s.rhythm==='av_block_2_m2') {
    // 4 P waves for every 3 ventricular complexes. HR is ventricular.
    for(let n=0,t=origin;t<durationSec;n++,t+=rr*.75) {
      atrial(t);
      if(n%4===3) continue;
      const pr=s.rhythm==='av_block_2_m1'?.16+(n%4)*.06:s.prSec;
      ventricular(t+pr,pr);
    }
  } else if(rr) {
    let n=0;
    for(let t=origin;t<durationSec+.55;n++) {
      const ectopic=s.pvcEvery && n%s.pvcEvery===s.pvcEvery-1;
      const hasP=(s.hasPWave??s.pWavePresent) && !ectopic;
      const pr=hasP?s.prSec:null;
      if(hasP) atrial(t-pr);
      ventricular(ectopic?t-.32*rr:t,pr,!!ectopic);
      t+=rr*(s.rhythm==='afib'?.64+random()*.72:1);
    }
  }
  for(let i=0;i<samples.length;i++) {
    const t=i/sampleRate;
    if(s.rhythm==='vf') samples[i]=evalBeatVoltage(t,s);
    if(s.rhythm==='aflutter') samples[i]+=.23*((5*t)%1-.5);
    if(s.rhythm==='afib') samples[i]+=.034*Math.sin(39*t)+.022*Math.sin(52*t);
    const wander=(s.wanderMv??.025)*Math.sin(1.57*t);
    const noise=(s.noiseMv??.007)*(2*random()-1);
    samples[i]+=(wander+noise)*(s.rhythm==='asystole'?.25:1);
  }
  return {samples,sampleRate,durationSec,gainScale,qrsTimes,pTimes,events};
}
export function stripTruth(spec,strip,seconds=strip.durationSec) {
  const q=strip.qrsTimes.filter(t=>t<seconds);
  const hr=spec.regular?spec.hr:Math.round(q.length*60/seconds);
  return {...spec,hr};
}
export function caliperIntervalSec(a,b,pxPerSec=CALIBRATION.pxPerSec) {
  const d=Math.abs(a-b)/pxPerSec;
  return {seconds:+d.toFixed(3),ms:Math.round(d*1000),bpmFromRr:d>0?Math.round(60/d):null};
}
export function gradeStripFiveStep(truth,guess,{answersViewed=false}={}) {
  const tol=truth.regular?5:10;
  const entered=String(guess.hr??'').trim();
  const breakdown={
    rateOk:entered!=='' && Number(entered)>=0 && (truth.hr===0 ? Number(entered)===0 : Math.abs(+entered-truth.hr)<=tol),
    regOk:guess.regularity===truth.regularity,
    pOk:typeof guess.pWavePresent==='boolean' && guess.pWavePresent===truth.pWavePresent,
    prOk:guess.prCategory===truth.prCategory,
    qrsOk:guess.qrsCategory===truth.qrsCategory,
    rhythmOk:guess.rhythmId===truth.rhythmId
  };
  const messages={rateOk:truth.hr?'Rate about '+truth.hr+' bpm (±'+tol+').':'There is no countable QRS rate. Enter 0.',
    regOk:'Pattern — '+regularityNames[truth.regularity]+'.',
    pOk:truth.pWavePresent?'P waves are visible.':'Distinct P waves are absent.',
    prOk:truth.prCategory==='na'?'PR cannot be measured.':'PR is '+truth.prCategory+(truth.prSec?' ('+Math.round(truth.prSec*1000)+' ms)':'')+'.',
    qrsOk:truth.qrsCategory==='na'?'No identifiable QRS.':'QRS is '+truth.qrsCategory+' ('+Math.round(truth.qrsSec*1000)+' ms).',
    rhythmOk:'Rhythm — '+truth.label+'.'};
  const errors=Object.keys(breakdown).filter(key=>!breakdown[key]);
  return {rhythmOk:breakdown.rhythmOk,breakdown,score:answersViewed?0:Math.round((6-errors.length)*100/6),
    maxScore:100,answersViewed,coaching:errors.map(k=>messages[k]).join(' ')||'All five steps and the rhythm are correct.'};
}

// Coordinates in the actual front-view SVG. Patient right is screen left.
const target=(x,y,label,exact=3.1,halo=5.4)=>({x,y,label,exact,halo});
export const LEAD_TARGETS={
  V1:target(45,34,'fourth intercostal space, right sternal border'),
  V2:target(55,34,'fourth intercostal space, left sternal border'),
  V3:target(60,38,'midway between V2 and V4'),
  V4:target(65,42,'fifth intercostal space, left midclavicular line'),
  V5:target(72,42,'level with V4 on the left anterior axillary line'),
  V6:target(79,42,'level with V4 on the left midaxillary line'),
  RA:target(9,60,'right forearm near the wrist',4.6,7),
  LA:target(91,60,'left forearm near the wrist',4.6,7),
  RL:target(34,91,'right lower leg near the ankle',5,8),
  LL:target(66,91,'left lower leg near the ankle',5,8)
};
const pairs=[['V1','V2'],['RA','LA'],['RL','LL']];
const distance=(p,t)=>p && Number.isFinite(p.x) && Number.isFinite(p.y)?Math.hypot(p.x-t.x,p.y-t.y):Infinity;
export function validate12LeadPlacement(placements={},answersViewed=false) {
  if(typeof answersViewed==='object') answersViewed=!!answersViewed?.answersViewed;
  const results={},swapWarnings=[],targets=Object.entries(LEAD_TARGETS);
  const maxScore=targets.length*100;
  let earned=0;
  function nearOther(a,b) {
    const da=distance(placements[a],LEAD_TARGETS[a]), db=distance(placements[a],LEAD_TARGETS[b]);
    return db<=LEAD_TARGETS[b].halo && db<da;
  }
  for(const [a,b] of pairs) if(nearOther(a,b)&&nearOther(b,a)) swapWarnings.push(a+' and '+b+' appear reversed. Check the patient’s right and left.');
  for(const [id,t] of targets) {
    const p=placements[id], d=distance(p,t);
    const another=targets.some(([other,to])=>other!==id && distance(p,to)<=to.exact && distance(p,to)<d);
    const status=!p?'missing':another?'incorrect':d<=t.exact?'exact':d<=t.halo?'halo':'incorrect';
    const points=status==='exact'?100:status==='halo'?60:0;
    earned+=points;
    const mark={exact:'Correct',halo:'Close',incorrect:'Misplaced',missing:'Missing'}[status];
    results[id]={status,points,msg:id+' · '+mark+' — '+t.label+'.'};
  }
  const score=answersViewed?0:earned;
  return {results,swapWarnings,score,maxScore,percent:Math.round(score*100/maxScore),answersViewed};
}
const masteryKey='blueback_ekg_mastery_v1';
export const loadMastery=()=>readLocal(masteryKey);
function subscore(store,bank) {
  const mastered=bank.filter(s=>store[s.id]?.firstTryPass>0).length, total=bank.length;
  return {mastered,total,pct:Math.round(100*mastered/total)};
}
export function getMasterySummary() {
  const store=loadMastery(), base=subscore(store,SCENARIO_BANK), stress=subscore(store,STRESS_SCENARIO_BANK);
  return {...subscore(store,FULL_SCENARIO_BANK),base,stress,stressUnlocked:base.mastered*5>=base.total*4};
}
export function recordMastery(id,{passed,assisted=false,firstDecision=true}) {
  const store=loadMastery(), prior=store[id]||{};
  const entry={attempts:(+prior.attempts||0)+1, assistedViews:(+prior.assistedViews||0)+Number(assisted),
    firstTryPass:prior.firstTryPass>0 || (firstDecision && passed && !assisted)?1:0};
  store[id]=entry;
  writeLocal(masteryKey,store);
  return entry;
}

// Instructor-authored context is plain text. It cannot replace an intervention rule.
export function makeInstructorCase(input) {
  const base=FULL_SCENARIO_BANK.find(s=>s.id===input?.template);
  if(!base || typeof input.title!=='string'|| !input.title.trim() || input.title.length>64 ||
      typeof input.context!=='string'||!input.context.trim()||input.context.length>360) throw Error('Choose a case and enter a short title and fictional context.');
  return {...base,custom:true,id:'instructor_'+base.id,label:input.title.trim()+' · '+base.label,
    telemetry:{...base.telemetry,cue:input.context.trim()+' '+base.telemetry.cue}};
}

const S=MONITOR_STATES,A=MONITOR_ACTIONS;
const logKey='blueback_ekg_attempts_v1';
export const getAttempts=()=>readLocal(logKey,[]).filter(a=>a && typeof a.action==='string').slice(-120);
export class SimMonitorEngine {
  constructor(bank=SCENARIO_BANK,onChange=()=>{},random=Math.random) {
    if(!Array.isArray(bank)||!bank.length) throw Error('An EKG case is required.');
    Object.assign(this,{bank,onChange,random,mode:'base',state:S.IDLE,index:-1,score:0,maxScore:0,
      current:null,pulseChecked:false,lastDebrief:null,elapsedSec:0,deteriorated:false,queue:[],events:[],attempts:getAttempts()});
  }
  get scenario(){return this.current;}
  get currentScenario(){return this.current;}
  get lastResult(){return this.lastDebrief;}
  setMode(mode,custom=null) {
    if(![S.IDLE,S.DEBRIEF].includes(this.state)) return false;
    if(['stress','gauntlet'].includes(mode)&&!getMasterySummary().stressUnlocked) return false;
    const banks={base:SCENARIO_BANK,stress:STRESS_SCENARIO_BANK,gauntlet:FULL_SCENARIO_BANK,
      twins:twinCases(this.random),instructor:custom?[custom]:null,anatomy:custom?[custom]:null};
    if(!Array.isArray(banks[mode])) return false;
    this.mode=mode;this.bank=banks[mode];this.index=-1;this.queue=[];this.current=null;
    this.state=S.IDLE;this.lastDebrief=null;this.elapsedSec=0;this.pulseChecked=false;this.deteriorated=false;
    this.emit();return true;
  }
  startNext() {
    if(![S.IDLE,S.DEBRIEF].includes(this.state)) return false;
    if(this.mode==='gauntlet') {
      if(this.queue.length<4) this.queue.push(...buildInterleavedDeck(this.bank,
        {blindCall:true,random:this.random,last:this.queue.at(-1)?.archetype||this.current?.archetype}));
      this.current=this.queue.shift();
    } else {
      const key='bb_ekg_next_'+this.mode;
      const prior=readLocal(key).id;
      const offset=this.bank.findIndex(s=>s.id===prior);
      this.index=this.index<0 && ['base','stress'].includes(this.mode) && offset>=0?offset:(this.index+1)%this.bank.length;
      this.current=this.bank[this.index];
    }
    this.base=this.current; this.elapsedSec=0;this.deteriorated=false;this.pulseChecked=false;this.lastDebrief=null;
    this.state=S.ACTIVE;this.events=[{at:0,text:'Patient presented'}];this.emit();
    return true;
  }
  startNextScenario(){return this.startNext();}
  tick(dt) {
    if(this.state!==S.ACTIVE || !Number.isFinite(dt) || dt<=0) return;
    this.elapsedSec+=dt;
    if(!this.deteriorated && this.base.deterioratedTo && this.elapsedSec>=this.base.deteriorateAfterSec) {
      const n=this.base.deterioratedTo;
      this.current={...n,telemetry:{...n.telemetry,cue:'The patient’s condition changed. '+n.telemetry.cue},
        gainScale:this.base.gainScale,blindCall:this.base.blindCall};
      this.pulseChecked=false;this.deteriorated=true;
      this.events.push({at:this.base.deteriorateAfterSec,text:'Rhythm changed. Reassess the patient.'});
      this.emit();
    }
  }
  checkPulse() {
    if(this.state!==S.ACTIVE) return null;
    if(!this.pulseChecked) {
      this.pulseChecked=true;
      this.events.push({at:+this.elapsedSec.toFixed(1),text:'Pulse '+this.current.telemetry.pulse});
      this.emit();
    }
    return this.current.telemetry.pulse;
  }
  act(action) {
    if(this.state!==S.ACTIVE) return null;
    if(action===A.CHECK_PULSE) return this.checkPulse();
    const s=this.current;
    if(!Object.hasOwn(s.scoring,action)) return null;
    const r=s.scoring[action], elapsedSec=+this.elapsedSec.toFixed(1);
    const penalty=!this.pulseChecked && (s.paired||[A.CPR,A.DEFIB].includes(action))?15:0;
    const delta=Math.max(0,r.delta-penalty);
    const grade=penalty && r.grade==='optimal'?'partial':r.grade;
    const practice=!['base','stress'].includes(this.mode);
    const passed=grade==='optimal' && !this.deteriorated;
    this.state=action===A.CALL_IN?S.ESCALATED:S.PENDING;
    this.emit();
    const msg=r.msg+(penalty&&s.paired?' Assess the patient and check the pulse before deciding.':penalty?' Check for a definite pulse while assessing breathing. Do not delay CPR.':'')+
      (this.deteriorated?' The original case changed before your decision. Review the earlier opportunity to act.':'');
    this.score+=delta;this.maxScore+=100;
    this.events.push({at:elapsedSec,text:ACTION_NAMES[action]});
    const attempt={scenarioId:this.base.id,archetype:s.archetype,action,grade,delta,elapsedSec,penalty,
      pulseChecked:this.pulseChecked,deteriorated:this.deteriorated,mode:this.mode,when:Date.now()};
    if(!practice) {
      recordMastery(this.base.id,{passed});
      writeLocal('bb_ekg_next_'+this.mode,{id:this.bank[(this.index+1)%this.bank.length].id});
    }
    const assisted=['instructor','anatomy'].includes(this.mode);
    const record=attachEkgDebriefAddon(assisted?()=>null:recordReview,computeFailureTranscript);
    record(this.base.id,this.base.archetype,passed?5:grade==='partial'&&!penalty?3:1,
      [...this.attempts,attempt],Date.now(),{score:delta,passed,assisted,track:this.mode,feedback:msg,
        checks:[{name:'Patient assessment and decision',earned:Math.max(0,r.delta-penalty),max:100}]});
    if(!s.custom && !this.base.custom) {
      if(this.mode==='gauntlet'&&!passed) {
        const original=FULL_SCENARIO_BANK.find(x=>x.id===this.base.id);
        requeueVariant(this.queue,original,{blindCall:true,random:this.random});
      }
    }
    this.attempts=[...this.attempts,attempt].slice(-120);
    writeLocal(logKey,this.attempts);
    this.lastDebrief={...attempt,practice,passed,rhythm:s.label,feedback:msg,msg,timeline:[...this.events],
      original:this.base.label,post:mutateAfterIntervention(s,action,this.elapsedSec,this.random),
      biggestLeak:computeFailureTranscript(this.attempts).biggestLeak};
    this.state=S.DEBRIEF;this.emit();
    return this.lastDebrief;
  }
  submitAction(a){return this.act(a);}
  reset(){
    this.score=this.maxScore=this.elapsedSec=0;this.pulseChecked=this.deteriorated=false;
    this.state=S.IDLE;this.index=-1;this.current=this.lastDebrief=null;this.queue=[];this.events=[];this.emit();
  }
  emit() {
    this.onChange({state:this.state,mode:this.mode,scenario:this.scenario,pulseChecked:this.pulseChecked,
      elapsedSec:this.elapsedSec,deteriorated:this.deteriorated,score:this.score,maxScore:this.maxScore,
      lastDebrief:this.lastDebrief,lastResult:this.lastDebrief,mastery:getMasterySummary()});
  }
}
export const MonitorEngine=SimMonitorEngine;
export function beepFrequency(value) {
  const n=parseFloat(value);
  if(!Number.isFinite(n)) return null;
  return n>=92?880:420+Math.max(0,n-70)*460/22;
}
export class MonitorAudio {
  constructor(){this.enabled=false;this.ctx=null;this.nodes=new Set();this.active=false;this.ducked=false;}
  setRadioDucker(fn){this.duckRadioFn=fn;}
  toggle(on=!this.enabled) {
    try {
      if(on) {
        const Context=globalThis.AudioContext || globalThis.webkitAudioContext;
        this.ctx ||= new Context();
        if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{this.toggle(false);this.onError?.();});
      }
      this.enabled=!!on;
    }catch{this.enabled=false;}
    this.syncActiveScenario(this.active);
    return this.enabled;
  }
  syncActiveScenario(value) {
    this.active=!!value;
    const duck=this.active&&this.enabled;
    if(duck!==this.ducked) { this.ducked=duck;this.duckRadioFn?.(duck); }
    if(!duck) for(const osc of this.nodes) {osc.stop();osc.disconnect();this.nodes.delete(osc);}
  }
  playQrsBeep(spo2=98,isArrest=false) {
    const freq=beepFrequency(spo2);
    if(!this.active || !this.enabled || !this.ctx || isArrest || !freq) return;
    const c=this.ctx,t=c.currentTime,osc=c.createOscillator(),g=c.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(freq,t);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.075,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+.11);
    osc.connect(g);g.connect(globalThis.BBAxiom?.output(c) ?? c.destination);this.nodes.add(osc);
    osc.onended=()=>{this.nodes.delete(osc);osc.disconnect();g.disconnect();};
    osc.start(t);osc.stop(t+.12);
  }
}
