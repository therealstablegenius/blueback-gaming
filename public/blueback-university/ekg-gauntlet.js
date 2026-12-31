// Practice data stays on the device. A session cache keeps private browsing usable.
const scheduleKey = 'blueback_ekg_sm2_v1';
const memory = new Map();
let temporary = false;
export function sessionOnly() { return temporary; }
export function readLocal(key, fallback = {}) {
  try {
    const raw = temporary ? memory.get(key) : globalThis.localStorage.getItem(key);
    if (raw == null) return fallback;
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && Array.isArray(value) === Array.isArray(fallback) ? value : fallback;
  } catch (error) {
    if (!(error instanceof SyntaxError)) temporary = true;
    return fallback;
  }
}
export function writeLocal(key, value) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try { if (!temporary) localStorage.setItem(key, raw); } catch { temporary = true; }
}

export const loadSchedule = () => readLocal(scheduleKey);
export function recordReview(id, archetype, quality, nowMs = Date.now()) {
  const map = loadSchedule(), prev = map[id] || {};
  let reps = Math.max(0, +prev.reps || 0), ease = +prev.ease || 2.5;
  let misses = +prev.misses || 0;
  const q = Math.max(0, Math.min(5, Math.round(+quality || 0)));
  const days = q < 3 ? 0 : reps === 0 ? 1 : reps === 1 ? 3 : Math.min(365, Math.round((+prev.intervalDays || 1) * ease));
  if (q < 3) { reps = 0; misses++; } else reps++;
  ease = Math.max(1.3, ease + 0.1 - (5-q) * (0.08 + (5-q)*0.02));
  map[id] = {archetype, reps, intervalDays: days, ease: +ease.toFixed(2), misses,
    lastReviewedAt: nowMs, dueAt: nowMs + days * 86400000};
  writeLocal(scheduleKey, map);
  return map[id];
}

export function randomizeStripSpec(scenario, {blindCall=false, random=Math.random}={}) {
  const scale = [0.5,1,2][Math.floor(random()*3)];
  // Restrict extra PVCs to suitable monitor cases. A graded NSR strip must remain NSR.
  const ectopy = scenario.rhythm === 'nsr' && scenario.archetype === 'benign' &&
    scenario.telemetry?.pulse === 'present' && random() < .35;
  return {...scenario, gainScale:scale, phaseOffsetSec:+(random()*1.4).toFixed(2),
    noiseMv: (scenario.noiseMv ?? .01) + random()*.035,
    wanderMv: (scenario.wanderMv ?? .025) + random()*.07,
    seed: 1+Math.floor(random()*1000000), pvcEvery:scenario.pvcEvery ?? (ectopy ? 5 : null),
    blindCall, telemetry:{...scenario.telemetry}};
}

// Pick the best due candidate that leaves a feasible alternating suffix.
export function buildInterleavedDeck(bank, {blindCall=false,nowMs=Date.now(),random=Math.random,last=null}={}) {
  const map = loadSchedule(), counts = new Map(), deck = [];
  const pool = bank.map(s => {
    const r = map[s.id], due = (r?.dueAt ?? 0) <= nowMs;
    counts.set(s.archetype, (counts.get(s.archetype)||0)+1);
    const late = r ? Math.min(50000,Math.max(0,(nowMs-r.dueAt)/1000)) : 0;
    return {s, priority:(due ? 1e6 : 0) + Math.min(15,r?.misses||0)*10000 + late + random()*250};
  }).sort((a,b)=>b.priority-a.priority);
  while(pool.length) {
    const must = [...counts].find(([,n])=>n>pool.length/2)?.[0];
    let i=pool.findIndex(({s})=>s.archetype!==last && (!must || s.archetype===must));
    if(i<0) i=pool.findIndex(({s})=>s.archetype!==last);
    const {s} = pool.splice(Math.max(0,i),1)[0];
    last=s.archetype;
    counts.set(last, counts.get(last)-1);
    deck.push(randomizeStripSpec(s,{blindCall,random}));
  }
  return deck;
}

// The deck is the future queue, excluding the missed question. Never mutate a template.
export function requeueVariant(deck, missed, options={}) {
  const variant={...randomizeStripSpec(missed,options), retry:true};
  let slot=[1,2].find(i=>i<=deck.length && deck[i-1]?.archetype!==missed.archetype &&
      deck[i]?.archetype!==missed.archetype);
  if (slot == null) {
    const pivot=deck.findIndex(s=>s.archetype!==missed.archetype);
    if (pivot<0) return false;
    const [other]=deck.splice(pivot,1);
    deck.unshift(other);
    slot=1;
  }
  deck.splice(slot,0,variant);
  return true;
}

function changeOxygen(value, loss) {
  const n = parseInt(value,10);
  return Number.isFinite(n) ? Math.max(70, Math.min(100,n-loss))+'%' : '—';
}
export function oxygenAt(s, elapsed) {
  // Fictional deterioration cue, never synthesize a reliable reading during pulse loss.
  if (s.telemetry.pulse==='absent') return '—';
  const drop = s.deteriorateAfterSec ? Math.max(0, Math.floor((elapsed-10)/3)) : 0;
  return changeOxygen(s.telemetry.spo2, drop);
}

export function mutateAfterIntervention(scenario, action, elapsedSec=0, random=Math.random) {
  const t={...scenario.telemetry,spo2:oxygenAt(scenario,elapsedSec)};
  const next={...scenario,telemetry:t,postShockArtifactSec:0};
  if(action==='defibrillate' && scenario.archetype==='shockable_arrest') {
    // A teaching branch, not a clinical prediction. Show the later rhythm check after CPR.
    const converted=random()<.65;
    Object.assign(next,{postShockArtifactSec:1.6,rhythm:converted?'nsr':'vf',hr:converted?82:0,
      pWavePresent:converted, prSec:.16, qrsSec:.08, pvcEvery:null,stShiftMv:0});
    Object.assign(t,{pulse:converted?'present':'absent',bp:converted?'112/70':'—',spo2:converted?'94%':'—',
      cue:converted?'CPR resumed immediately. At the next simulated rhythm check, an organized rhythm and a pulse are present.':'CPR resumed immediately. At the next simulated check, VF persists. Continue the shockable arrest response.'});
  } else if(action==='defibrillate') {
    t.spo2=changeOxygen(t.spo2,6);
    t.cue='This simulated shock was inappropriate. Reassess the patient and alert the team.';
  } else if(action==='start_cpr' && t.pulse==='absent') {
    t.cue='Compressions are underway. Follow the team’s rhythm checks and minimize interruptions.';
  }
  return next;
}

const advice = {
  over_shock:'Confirm a shockable arrest rhythm before defibrillating.',
  delayed_defib:'In these arrest cases the pads are ready. Prioritize prompt shock and immediate CPR for VF or pulseless VT.',
  skipped_pulse:'Assess the patient and check the pulse. A tracing alone cannot establish perfusion.',
  late_escalation:'Look for low pressure, ischemic symptoms or poor perfusion and call the team promptly.',
  missed_cpr:'When there is no pulse and the rhythm is nonshockable, start CPR immediately.',
  perfusing_cpr:'A weak pulse is still a pulse. Escalate clinical deterioration promptly.',
  overtriage:'Reassess the stable patient and distinguish routine review from emergency escalation.'
};
export function computeFailureTranscript(attempts) {
  const counts=new Map();
  function bump(key) { counts.set(key,(counts.get(key)||0)+1); }
  for(const a of attempts) {
    if(a.action==='defibrillate' && a.grade==='unsafe' && a.archetype!=='shockable_arrest') bump('over_shock');
    else if(a.archetype==='shockable_arrest' && a.action!=='defibrillate') bump('delayed_defib');
    else if(a.archetype==='nonshockable_arrest' && a.action!=='start_cpr') bump('missed_cpr');
    else if(a.action==='start_cpr' && a.grade==='unsafe') bump('perfusing_cpr');
    else if(a.grade!=='optimal' && a.grade!=='assisted' && !a.penalty) bump(a.archetype==='benign'?'overtriage':'late_escalation');
    if(!a.pulseChecked && ['defibrillate','start_cpr'].includes(a.action)) bump('skipped_pulse');
  }
  const breakdown=[...counts].map(([key,count])=>({key,count,tip:advice[key]})).sort((a,b)=>b.count-a.count);
  return {biggestLeak:breakdown[0]||null,breakdown};
}
