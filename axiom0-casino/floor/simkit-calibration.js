// Blueback University SimKit — first-attempt confidence calibration.
export class CalibrationRun {
  constructor(steps) {
    if(!Array.isArray(steps)||!steps.length||new Set(steps.map(s=>s.id)).size!==steps.length||steps.some(s=>!s.id||!Array.isArray(s.choices)||s.choices.length<2||!Number.isInteger(s.answer)||s.answer<0||s.answer>=s.choices.length)) throw Error('Invalid track');
    this.steps=steps; this.records=new Map(); this.probes=new Set();
  }
  probe(id) {const s=this.steps.find(s=>s.id===id);if(!s?.evidence||this.records.has(id)||this.probes.has(id))return false;this.probes.add(id);return true}
  submit(id,choice,confidence) {
    const s=this.steps.find(s=>s.id===id);
    if(!s||this.records.has(id)||!Number.isInteger(choice)||choice<0||choice>=s.choices.length||!Number.isFinite(confidence)||confidence<0||confidence>1)return null;
    const correct=choice===s.answer;
    const r=Object.freeze({id,choice,confidence,correct,brier:(confidence-Number(correct))**2,evidenceUsed:this.probes.has(id)});
    this.records.set(id,r);return r;
  }
  get result(){const records=[...this.records.values()],n=records.length,hits=records.filter(r=>r.correct).length;return {answered:n,total:this.steps.length,hits,accuracy:n?hits/n:null,averageConfidence:n?records.reduce((a,r)=>a+r.confidence,0)/n:null,brier:n?records.reduce((a,r)=>a+r.brier,0)/n:null,probes:this.probes.size,complete:n===this.steps.length,records}}
}
