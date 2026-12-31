// Howard • Blueback University's local instructor. Keep answer keys outside learner submissions.
export const VERSION = 'howard-1.0';
const valid = text => typeof text === 'string' && text.trim().length > 0;
const percent = (n, total) => Math.round(n / total * 1000) / 10;

export function auditBank(catalog, tests) {
  const issues = [], seen = new Set(), invalid = (id, reason) => issues.push({id, reason});
  let questions = 0, choices = 0;
  for (const {id} of catalog) {
    if (!valid(id) || seen.has(id)) invalid(id, 'Missing or duplicate course ID');
    seen.add(id);
    const items = Object.hasOwn(tests,id) && tests[id];
    if (!Array.isArray(items) || !items.length) { invalid(id, 'Missing test'); continue; }
    const prompts = new Set();
    items.forEach((q, i) => {
      questions++;
      const fail = why => invalid(id, 'Question '+(i+1)+'. '+why);
      const prompt = q?.q?.trim?.().toLowerCase();
      if (!valid(prompt) || prompts.has(prompt)) fail('Missing or duplicate question');
      prompts.add(prompt);
      const c = q?.choices;
      if (!Array.isArray(c) || c.length !== 4 || !c.every(valid) ||
          new Set(c.map(x => x.trim().toLowerCase())).size !== c.length) fail('Check the four distinct choices');
      else choices += c.length;
      if (!Number.isInteger(q?.a) || q.a < 0 || q.a >= (c?.length||0)) fail('Invalid answer index');
      if (!valid(q?.why) || !valid(q?.src)) fail('Missing explanation or source label');
    });
  }
  for (const key of Object.keys(tests)) if (!seen.has(key)) invalid(key, 'Test has no catalog entry');
  return {courses:seen.size, questions, choices, issues, ok:issues.length===0};
}

function shuffle(values, random) {
  const a = Array.from(values);
  for (let i = a.length-1; i > 0; i--) {
    const j = Math.floor(random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
export class Howard {
  constructor(catalog, tests, random = Math.random) {
    this.audit = auditBank(catalog,tests);
    this.tests = tests;
    this.random = random;
    this.catalog = new Map(catalog.map(c => [c.id,c]));
  }
  bank(id) {
    if (!this.catalog.has(id) || this.audit.issues.some(issue=>issue.id===id))
      throw Error('Howard requests instructor review of this test bank.');
    return this.tests[id];
  }
  // A run presents the original choice ID in shuffled order, never a shuffled answer key.
  start(id, previous = [], targeted = false, form=1) {
    const bank = this.bank(id);
    const misses = new Set(previous.filter(n => Number.isInteger(n) && Object.hasOwn(bank,n)));
    const indices = targeted && misses.size ? [...misses] : [...bank.keys()].filter(n=>(bank[n].form||1)===form);
    if(!indices.length) throw Error('Choose a valid test form.');
    const order = shuffle(indices,this.random);
    if (!targeted) order.sort((a,b) => Number(misses.has(b))-Number(misses.has(a)));
    let cursor=0, locked=false, final=null;
    const answers=[];
    const check = (choice, confidence, reveal=false) => {
      if (locked || final || cursor>=order.length) return null;
      const item=order[cursor], q=bank[item];
      if (!reveal && (!Number.isInteger(choice) || choice<0 || choice>=q.choices.length)) throw Error('Select one available answer.');
      if (!reveal && !['sure','unsure'].includes(confidence)) throw Error('Indicate your confidence.');
      const correct=!reveal && choice===q.a;
      const row={item,id:q.id,origin:q.origin,skill:q.skill,choice:reveal?null:choice,confidence:reveal?'revealed':confidence,correct,assisted:reveal,
        prompt:q.q,answer:q.choices[q.a],why:q.why,source:q.src,disputed:false,cause:''};
      answers.push(row);locked=true;
      return {...row};
    };
    const orderedChoices=order.map(index=>shuffle(bank[index].choices.map((text,value)=>({text,value})),this.random));
    return {
      get item() {
        if (cursor>=order.length) return null;
        const index=order[cursor], q=bank[index];
        return {index,prompt:q.q,choices:orderedChoices[cursor],number:cursor+1,total:order.length};
      },
      answer:(choice,confidence)=>check(choice,confidence),
      showAnswer:()=>check(null,null,true),
      flag(){ if (locked && !final) answers.at(-1).disputed=true; },
      reason(cause) {
        if (locked && !final && ['misread','rushed','changed','unsure'].includes(cause)) answers.at(-1).cause=cause;
      },
      next() {
        if (!locked || final) return false;
        locked=false;cursor++;return true;
      },
      finish() {
        if (final) return final;
        if (answers.length!==order.length) return null;
        const count=answers.length, right=answers.filter(a=>a.correct).length;
        const missed=answers.filter(a=>!a.correct), uncertain=answers.filter(a=>a.correct&&a.confidence==='unsure');
        const confident=missed.filter(a=>a.confidence==='sure');
        const assisted=answers.some(a=>a.assisted);
        const review=answers.filter(a=>a.disputed).map(a=>a.item);
        const focus=[...new Set([...confident,...missed,...uncertain].map(a=>a.item))];
        const qualified=!review.length && !assisted && !targeted && 100*right>=80*count;
        const status=review.length?'Instructor review requested':assisted?'Assisted practice':targeted?'Targeted practice':
          qualified?'Practice standard met':'More practice needed';
        const next=review.length?'Discuss the flagged questions with an instructor.':
          confident.length?'You felt sure on '+confident.length+' missed '+(confident.length===1?'question.':'questions.')+' Start with the reasoning behind those answers.':
          missed.length?'Explain each missed choice in your own words before you retry.':
          uncertain.length?'Revisit the answers you were unsure of and explain why they work.':
          targeted?'Now take the full test independently.':'Try applying one concept to a different situation.';
        final=Object.freeze({id,form,version:VERSION,score:percent(right,count),right,count,assisted,targeted,
          qualified,review,focus,status,next,answers:answers.map(a=>({...a})),officialCredit:false});
        return final;
      }
    };

  }
}

// Recompute weighted results from rubric components and quarantine contradictory reports.
export function assessEvidence({lab,id,checks,assisted=false,revealed=false,requiresAll=false,
  reported,blocked=false,feedback='',review=false}) {
  const hold = reason=>({lab,id,version:VERSION,status:'Instructor review requested',qualified:false,
    needsReview:true,score:null,assisted:true,next:reason,officialCredit:false});
  if (!['ekg','anatomy','or'].includes(lab) || !valid(id) || !Array.isArray(checks) || !checks.length)
    return hold('Missing exercise or rubric evidence.');
  let earned=0,max=0;
  const keys=new Set(),missed=[];
  for (const row of checks) {
    if (!valid(row?.name) || keys.has(row.name) || !Number.isFinite(row.earned) || !Number.isFinite(row.max) ||
        row.max<=0 || row.earned<0 || row.earned>row.max) return hold('A rubric item is missing, duplicated or out of range.');
    keys.add(row.name);
    max+=row.max;earned+=row.earned;
    if(row.earned<row.max)missed.push(row.name);
  }
  if (!Number.isFinite(max)) return hold('Rubric total out of range.');
  const raw=revealed?0:100*earned/max,score=Math.round(raw);
  if (review || (reported!==undefined && (!Number.isFinite(reported) || reported!==score)))
    return hold('The recorded result needs a second check against the rubric.');
  assisted=!!(assisted||revealed);
  const qualified=!assisted&&!blocked&&raw>=(requiresAll?100:80);
  const status=assisted?'Assisted practice':qualified?'Practice standard met':'More practice needed';
  const next=[feedback,blocked?'Repeat the missed requirement on a new attempt.':
    missed.length?'Practice '+missed.slice(0,3).join(', ')+'.':assisted?'Try the same skill independently.':
    'Explain which observation guided your choice.'].filter(Boolean).join(' ');
  return {lab,id,score,assisted,qualified,status,missed,next,needsReview:false,officialCredit:false,version:VERSION};
}

export const historyKey='blueback_howard_v1';
const memory=new Map(),offline=new Set();
export function historyFor(key=historyKey) {
  try {
    if(offline.has(key))return memory.get(key)||[];
    const list=JSON.parse(localStorage.getItem(key)||'[]');
    return Array.isArray(list)?list.filter(a=>a&&typeof a.id==='string'):[];
  } catch {return memory.get(key)||[];}
}
export function saveAssessment(result,key=historyKey) {
  const history=historyFor(key);
  const entry={...result,at:Date.now()};
  const list=[...history,entry].slice(-400);
  memory.set(key,list);
  try{localStorage.setItem(key,JSON.stringify(list));return true;}catch{offline.add(key);return false;}
}
