// Offline scenario-only employment extension for the existing EconomyPilot ledger.
// These are fixture IDs, NOT canonical KC resident IDs, real credentials or actual wages.
export const WORKER_IDS = Object.freeze(['pilot-worker-a', 'pilot-worker-b', 'pilot-worker-c']);
export const JOBS = Object.freeze({
  clerk: Object.freeze({ capacity: 1, qualification: 'retail-basics', wage: 150 }),
  lead: Object.freeze({ capacity: 1, qualification: 'retail-lead', wage: 250 })
});
export const JOB_COMMANDS = Object.freeze(['completeTraining','applyJob','withdrawApplication','hire','promote','resign','workShift']);
const TRAINING = Object.freeze(['retail-basics','retail-lead']);
const MAX_DAY = 365;
const acct = id => 'labor:' + id;
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const exact = (o, ks) => Object.keys(o).length === ks.length && ks.every(k => Object.hasOwn(o,k));

export function initialWorkforce() {
  return { workers: Object.fromEntries(WORKER_IDS.map((id, i) => [id, {
    qualifications: i === 2 ? [] : ['retail-basics'],
    job: null, application: null, lastPaidDay: 0, shiftsPaid: 0, wagesEarned: 0
  }])), wagesPaid: 0, day: 0 };
}

// Caller has already checked that input is a plain object and has a valid command ID.
export function normalizeJobCommand(input) {
  if (!WORKER_IDS.includes(input.workerId)) throw new TypeError('Unknown scenario worker; canonical IDs are not accepted');
  const field = input.kind === 'completeTraining' ? 'training' :
    ['applyJob','hire'].includes(input.kind) ? 'role' : input.kind === 'workShift' ? 'day' : null;
  const required = ['id','kind','workerId',...(field ? [field] : [])];
  if (!exact(input, required) ||
      (field === 'training' && !TRAINING.includes(input.training)) ||
      (field === 'role' && !own(JOBS,input.role)) ||
      (field === 'day' && (!Number.isSafeInteger(input.day) || input.day < 1 || input.day > MAX_DAY))) {
    throw new TypeError('Invalid workforce command fields');
  }
  return { id: input.id, kind: input.kind, workerId: input.workerId,
    ...(field ? { [field]:input[field] } : {}) };
}
function occupancy(w, role) { return Object.values(w.workers).filter(p => p.job === role).length; }
function qualified(p, role) { return p.qualifications.includes(JOBS[role].qualification); }
export function projectWorkforce(w) {
  return { ...w, roles: Object.fromEntries(Object.entries(JOBS).map(([role, def]) => [role,{
    ...def, filled: occupancy(w,role), vacant: def.capacity - occupancy(w,role),
    applicants: Object.values(w.workers).filter(p=>p.application===role).length
  }])), unemployed: Object.values(w.workers).filter(p=>p.job===null).length };
}
export function assertWorkforce(w, balances, rentByWorker = {}) {
  const int = n => Number.isSafeInteger(n) && n >= 0;
  if (!exact(w.workers,WORKER_IDS) || !int(w.wagesPaid) || !int(w.day) || w.day > MAX_DAY) throw new Error('Workforce identity invariant violated');
  let wages=0;
  for (const id of WORKER_IDS) {
    const p=w.workers[id];
    if (!Array.isArray(p.qualifications) || p.qualifications.some(q=>!TRAINING.includes(q)) ||
        new Set(p.qualifications).size !== p.qualifications.length ||
        (p.qualifications.includes('retail-lead') && !p.qualifications.includes('retail-basics')) ||
        (p.job!==null && (!own(JOBS,p.job)||!qualified(p,p.job))) ||
        (p.application!==null && (!own(JOBS,p.application)||!qualified(p,p.application)||
          (p.job!==null && !(p.job==='clerk'&&p.application==='lead')))) ||
        ![p.lastPaidDay,p.shiftsPaid,p.wagesEarned].every(int) || p.lastPaidDay > w.day ||
        p.shiftsPaid > p.lastPaidDay || (p.shiftsPaid===0)!==(p.lastPaidDay===0) ||
        p.wagesEarned < p.shiftsPaid*JOBS.clerk.wage || p.wagesEarned > p.shiftsPaid*JOBS.lead.wage ||
        (balances[acct(id)] ?? 0) + (rentByWorker[id] ?? 0) !== p.wagesEarned) throw new Error('Worker/wage invariant violated');
    wages += p.wagesEarned;
  }
  if (wages!==w.wagesPaid || Object.keys(JOBS).some(role=>occupancy(w,role)>JOBS[role].capacity) ||
      Object.keys(balances).some(k=>k.startsWith('labor:')&&!WORKER_IDS.some(id=>acct(id)===k))) {
    throw new Error('Workforce payroll or vacancy invariant violated');
  }
}

// Only called by EconomyPilot on its tentative state, using its existing transfer closure.
// All authority, clocks and training are synthetic/local; never trust this API from a remote client.
export function applyJobCommand(s,c,{ funded, transfer, shopId }) {
  const w=s.workforce, p=w.workers[c.workerId], previousJob=p.job;
  const deny=reason=>({error:reason,event:null});
  let wage=0;
  switch(c.kind) {
    case 'completeTraining':
      if (p.qualifications.includes(c.training)) return deny('TRAINING_ALREADY_COMPLETE');
      if (c.training==='retail-lead' && (p.job!=='clerk'||p.shiftsPaid<1)) return deny('TRAINING_PREREQUISITE');
      p.qualifications.push(c.training); break;
    case 'applyJob':
      if (p.job!==null && !(p.job==='clerk'&&c.role==='lead')) return deny('INVALID_TRANSITION');
      if (!qualified(p,c.role)) return deny('NOT_QUALIFIED');
      if (p.application!==null) return deny('APPLICATION_PENDING');
      p.application=c.role; break;
    case 'withdrawApplication':
      if (p.application===null) return deny('NO_APPLICATION');
      p.application=null; break;
    case 'hire':
      if (p.job!==null) return deny('ALREADY_EMPLOYED');
      if (p.application!==c.role) return deny('NO_APPLICATION');
      if (!qualified(p,c.role)) return deny('NOT_QUALIFIED');
      if (occupancy(w,c.role)>=JOBS[c.role].capacity) return deny('VACANCY_FILLED');
      p.job=c.role; p.application=null; break;
    case 'promote':
      if (p.job!=='clerk') return deny('INVALID_TRANSITION');
      if (!qualified(p,'lead')) return deny('NOT_QUALIFIED');
      if (p.application!=='lead') return deny('NO_APPLICATION');
      if (occupancy(w,'lead')>=JOBS.lead.capacity) return deny('VACANCY_FILLED');
      p.job='lead'; p.application=null; break;
    case 'resign':
      if (p.job===null) return deny('NO_JOB');
      p.job=null; p.application=null; break;
    case 'workShift': {
      if (p.job===null) return deny('NO_JOB');
      if (c.day<=p.lastPaidDay) return deny('DAY_ALREADY_PAID_OR_PAST');
      if (c.day<w.day) return deny('STALE_SCENARIO_DAY');
      wage=JOBS[p.job].wage;
      if (!funded('retailer',wage)) return deny('INSUFFICIENT_PLAY_CREDITS');
      const account=acct(c.workerId);
      if (!Object.hasOwn(s.balances,account)) s.balances[account]=0;
      transfer('retailer',account,wage,'fictional_shift_wage');
      p.lastPaidDay=c.day; p.shiftsPaid++; p.wagesEarned+=wage; w.wagesPaid+=wage; w.day=c.day;
      break;
    }
    default: throw new Error('Unexpected workforce command');
  }
  return {error:null,event:{ shopId, fixtureWorkerId:c.workerId, kind:c.kind, previousJob,
    job:p.job, application:p.application, qualifications:[...p.qualifications],
    wage, ...(c.kind==='workShift'?{day:c.day}:{}) }};
}
