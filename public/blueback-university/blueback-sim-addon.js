import {assessEvidence,saveAssessment} from './howard.js';
import {readLocal,writeLocal} from './ekg-gauntlet.js';

const fields=['from','structure','procedure','proc','scenario','leads','landmark','proxy','landmarkNote','track'];
export function readSuiteHandoff(search=location.search,hash=location.hash) {
  const q=new URLSearchParams(search),out={};
  for(const k of fields) out[k]=q.get(k)?.slice(0,100)||null;
  out.procedure ||= out.proc;
  out.section=hash.replace(/^#/,'')||null;
  return out;
}
export function buildSuiteUrl(page,patch={},section='',base=location.href){
  const current=new URL(base),url=new URL(page,current);
  if(url.origin!==current.origin)throw Error('Suite links must stay on the same site.');
  for(const k of fields) if(!url.searchParams.has(k)&&current.searchParams.get(k))url.searchParams.set(k,current.searchParams.get(k));
  for(const [k,v] of Object.entries(patch))if(fields.includes(k)){
    if(v==null||v==='')url.searchParams.delete(k);else url.searchParams.set(k,String(v));
  }
  if(section)url.hash=section;
  return (current.protocol==='file:'?'./'+url.pathname.split('/').at(-1):url.pathname)+url.search+url.hash;
}

// Attach to the active OrbitControls instance. A second orbit handler would double wheel zoom.
export function attachYieldingOrbit(canvas,camera,target,isLocked,controls){
  const abort=new AbortController();
  const guard=e=>{if(isLocked()){e.preventDefault();e.stopImmediatePropagation();}};
  for(const ev of ['wheel','pointerdown'])canvas.addEventListener(ev,guard,{capture:true,passive:false,signal:abort.signal});
  const syncCamera=()=>{if(!isLocked()){if(controls)controls.update();else camera.lookAt(target);}};
  return {syncCamera,dispose:()=>abort.abort()};
}
const KEY='blueback_skills_ledger_v1';
export const loadSkillsLedger=()=>readLocal(KEY);
function tally(prev={},event) {
  const n=key=>Math.max(0,+prev[key]||0);
  return {...prev,runs:n('runs')+1,firstTryPasses:n('firstTryPasses')+Number(event.firstTryQualified),
    assistedRuns:n('assistedRuns')+Number(event.assisted),bestScore:event.assisted?n('bestScore'):Math.max(n('bestScore'),event.score),last:event};
}
export function recordSkillEvent(lab,entry) {
  if(!['ekg','anatomy','or'].includes(lab))throw Error('Unknown lab');
  const ledger=loadSkillsLedger(),prev=ledger[lab]||{};
  const score=Math.max(0,Math.min(100,Number(entry.score)||0));
  const assessment=assessEvidence({lab,id:entry.id,checks:entry.checks,reported:score,
    blocked:!entry.firstTryQualified,assisted:!!entry.assisted,revealed:entry.revealed,feedback:entry.feedback,requiresAll:entry.requiresAll});
  saveAssessment(assessment);
  const event={...entry,assessment,score,at:Date.now(),assisted:assessment.assisted,
    firstTryQualified:assessment.qualified};
  const b=ledger[lab]=tally(prev,event),track=event.meta?.track;
  if(track && /^[a-z][a-z_]{0,40}$/.test(track)){
    b.tracks={...prev.tracks,[track]:tally(prev.tracks?.[track],event)};
  }
  writeLocal(KEY,ledger);
  globalThis.dispatchEvent?.(new Event('blueback-skills'));
  return b;
}
export function getMasterySummary(thresholdPct=80){
  const ledger=loadSkillsLedger();
  return {thresholdPct,rows:['ekg','anatomy','or'].map(lab=>{
    const b={runs:0,firstTryPasses:0,assistedRuns:0,bestScore:0,...ledger[lab]};
    const independent=Math.max(0,b.runs-b.assistedRuns);
    const pct=independent?Math.min(100,b.firstTryPasses/independent*100):0;
    return {lab,...b,independent,firstTryRatePct:+pct.toFixed(1),gateMet:independent>0&&pct>=thresholdPct};
  })};
}
export function attachEkgDebriefAddon(review,transcript){
  return (id,archetype,quality,attempts,nowMs,extra={})=>{
    const schedule=review(id,archetype,quality,nowMs),feedback=transcript?.(attempts)||null;
    recordSkillEvent('ekg',{id,score:extra.score??quality*20,firstTryQualified:extra.passed??quality>=4,
      assisted:extra.assisted??quality===2,checks:extra.checks,feedback:extra.feedback,meta:{archetype,biggestLeak:feedback?.biggestLeak?.key,track:extra.track||'monitor'}});
    return {schedule,transcript:feedback};
  };
}
export function attachAnatomyAddon(controller,picker,loaderEmitter){
  loaderEmitter?.on?.('progress',({loaded,total})=>controller.reportChunkProgress(loaded,total));
  return {gradeAndLog(drill,attempt,grade){
    const r=grade(drill,attempt);if(!r)return null;
    recordSkillEvent('anatomy',{id:drill.id,score:r.score,assisted:r.assisted,firstTryQualified:r.firstTryQualified,
      checks:r.checks,feedback:r.feedback,requiresAll:true,meta:{track:'blind_dissection',landmarkNote:r.landmarkNote}});return r;
  },clearSafely:()=>picker?.restoreAll()};
}
const attached=new WeakSet();
export function attachOrAddon(engine){
  if(attached.has(engine))return engine;
  const finish=engine.finishAndScore.bind(engine);let logged=false;
  engine.finishAndScore=(...args)=>{
    const report=finish(...args);if(logged)return report;
    logged=true;
    const assisted=!engine.hapticConnected||engine.assisted===true;
    recordSkillEvent('or',{id:engine.profile.id,score:report.osatsPct,assisted,
      firstTryQualified:!assisted&&report.osatsPct>=80&&!report.noFlyBreaches&&report.completed,
      checks:report.checks,feedback:report.feedback,meta:{track:engine.profile.track,landmark:engine.handoff?.landmark,model:'practice rubric'}});
    return report;
  };
  attached.add(engine);return engine;
}
export function mountLedger(parent) {
  const box=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div');
  summary.textContent='Skills across all three labs';box.append(summary,body);parent.append(box);
  function draw(){
    body.replaceChildren();
    for(const r of getMasterySummary().rows){
      const p=document.createElement('p');
      p.textContent=({ekg:'EKG',anatomy:'Anatomy',or:'Operating Room'})[r.lab]+' · '+r.firstTryPasses+'/'+r.independent+' independent passes · '+r.assistedRuns+' assisted · '+(r.independent?r.firstTryRatePct+'%':'No qualifying runs')+(r.gateMet?' · 80% reached':'');
      body.append(p);
      for(const [track,b] of Object.entries(r.tracks||{})){
        const small=document.createElement('small');small.textContent=track.replaceAll('_',' ')+' · '+b.runs+' attempts, '+b.assistedRuns+' assisted';body.append(small,document.createElement('br'));
      }
    }
    const recent=getMasterySummary().rows.map(r=>r.last).filter(r=>r?.assessment).sort((a,b)=>b.at-a.at)[0];
    if(recent){
      const a=recent.assessment,el=document.createElement('p');
      el.textContent='Howard · '+a.status+'. '+a.next;body.append(el);
    }
    const note=document.createElement('p');note.textContent='Practice on this device only. Assisted runs are tracked separately. The monitor unlock uses distinct base cases.';body.append(note);
  }
  box.ontoggle=draw;for(const e of ['blueback-skills','storage','pageshow'])addEventListener(e,draw);
  draw();return box;
}
