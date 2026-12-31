import { UPDATED_BLIND_DRILLS } from './anatomy-landmark-patch.js';
import { readLocal, writeLocal } from './ekg-gauntlet.js';
export const BLIND_DRILLS=UPDATED_BLIND_DRILLS;
const ledgerKey='blueback_anatomy_blind_v1';
export const loadBlindLedger=()=>readLocal(ledgerKey);
export function blindSummary(ledger=loadBlindLedger()){
  const count=BLIND_DRILLS.filter(d=>ledger[d.id]?.firstTryPasses>0).length;
  return {count,total:BLIND_DRILLS.length,ready:count*5>=4*BLIND_DRILLS.length};
}
export function gradeBlindDissection(drill,a) {
  const match=a.pickedId===drill.targetStructureId && (!a.system||a.system===drill.requiredSystem);
  const hidden=drill.forbiddenHiddenSystems.some(s=>a.hiddenSystems?.includes(s));
  const excessive=(a.peelFactor??0)>drill.maxPeelFactor;
  const assisted=!!(a.usedHint||a.answersViewed);
  const score=!match||a.answersViewed?0:100-35*hidden-15*excessive-20*!!a.usedHint;
  const firstTryQualified=match&&!hidden&&!excessive&&!assisted&&(a.pickCount??1)===1;
  const ledger=loadBlindLedger(),prev=ledger[drill.id]||{};
  const ledgerEntry={attempts:(+prev.attempts||0)+1,firstTryPasses:(+prev.firstTryPasses||0)+Number(firstTryQualified),
    assistedRuns:(+prev.assistedRuns||0)+Number(assisted),bestScore:Math.max(prev.bestScore||0,score)};
  ledger[drill.id]=ledgerEntry;
  writeLocal(ledgerKey,ledger);
  const notes=[match?'Correct structure.':'The selected structure does not match the target.'];
  if(hidden) notes.push('A required layer was hidden (−35).');
  if(excessive) notes.push('Peel limit exceeded (−15).');
  if(a.usedHint) notes.push('Hint used (−20).');
  if(a.answersViewed) notes.push('Answer revealed. Practice score is zero.');
  if(!firstTryQualified) notes.push('No first-try credit.');
  const checks=[{name:'Landmark selection',earned:match&&!a.answersViewed?45:0,max:45},
    {name:'Reference layers',earned:match&&!a.answersViewed&&!hidden?35:0,max:35},
    {name:'Peel control',earned:match&&!a.answersViewed&&!excessive?15:0,max:15},
    {name:'Independent attempt',earned:match&&!a.answersViewed?5:0,max:5}];
  if(match&&a.usedHint&&!a.answersViewed){checks[0].earned-=15;checks[3].earned=0;}
  return {checks,drillId:drill.id,passed:match&&!hidden&&!excessive,firstTryQualified,assisted,score,maxScore:100,
    feedback:notes.join(' '),landmarkNote:drill.landmarkNote||null,ledgerEntry};
}
// All view changes are observed throughout the attempt. Undo restores the view, never the record.
export class BlindAttempt {
  constructor(drill){this.drill=drill;this.hidden=new Set();this.peak=0;this.usedHint=false;this.done=false;}
  observe(groups,peel) {
    if(this.done) return;
    this.peak=Math.max(this.peak,peel);
    for(const [id,g] of groups) if(!g.visible || g.userData.opacity<=.01) this.hidden.add(id);
  }
  hint(){if(!this.done) this.usedHint=true;return this.drill.hint;}
  submit(meta,answersViewed=false) {
    if(this.done) return null;
    this.done=true;
    return gradeBlindDissection(this.drill,{pickedId:meta?.id,system:meta?.system,hiddenSystems:[...this.hidden],
      peelFactor:this.peak,usedHint:this.usedHint,answersViewed,pickCount:1});
  }
}
