// Blueback University SimKit — first-attempt confidence calibration.
export function choiceOrder(size,random=Math.random){
 if(!Number.isInteger(size)||size<2)throw Error('Choice count required');
 const a=Array.from({length:size},(_,i)=>i);
 for(let i=size-1;i>0;i--){const n=random();if(!Number.isFinite(n)||n<0||n>=1)throw Error('Invalid random sample');const j=Math.floor(n*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
export class CalibrationRun {
  constructor(steps,{mode="guided",random=Math.random}={}) {
    if(!Array.isArray(steps)||!steps.length||new Set(steps.map(s=>s.id)).size!==steps.length||steps.some(s=>!s.id||!Array.isArray(s.choices)||s.choices.length<2||!Number.isInteger(s.answer)||s.answer<0||s.answer>=s.choices.length)) throw Error('Invalid track');
    if(!["guided","challenge"].includes(mode))throw Error("Invalid learning mode");this.mode=mode;this.steps=steps;this.records=new Map();this.probes=new Set();this.remediation=new Set();this.orders=new Map(steps.map(s=>[s.id,Object.freeze(choiceOrder(s.choices.length,random))]));
  }
  probe(id) {const s=this.steps.find(s=>s.id===id);if(!s?.evidence||this.records.has(id)||this.probes.has(id))return false;this.probes.add(id);return true}
  submit(id,choice,confidence) {
    const s=this.steps.find(s=>s.id===id);
    if(!s||this.records.has(id)||!Number.isInteger(choice)||choice<0||choice>=s.choices.length||!Number.isFinite(confidence)||confidence<0||confidence>1)return null;
    const correct=choice===s.answer;
    const r=Object.freeze({id,choice,confidence,correct,brier:(confidence-Number(correct))**2,evidenceUsed:this.probes.has(id)});
    this.records.set(id,r);return r;
  }
  review(id,choice){const s=this.steps.find(s=>s.id===id),r=this.records.get(id);if(!s||!r||r.correct||this.remediation.has(id)||choice!==s.answer)return false;this.remediation.add(id);return true}
  get result(){const records=[...this.records.values()],n=records.length,hits=records.filter(r=>r.correct).length;return {mode:this.mode,reviewed:this.remediation.size,reviewRemaining:records.filter(r=>!r.correct&&!this.remediation.has(r.id)).length,answered:n,total:this.steps.length,hits,accuracy:n?hits/n:null,averageConfidence:n?records.reduce((a,r)=>a+r.confidence,0)/n:null,brier:n?records.reduce((a,r)=>a+r.brier,0)/n:null,probes:this.probes.size,complete:n===this.steps.length,records}}
}
