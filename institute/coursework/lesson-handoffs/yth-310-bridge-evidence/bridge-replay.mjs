// Blueback University / YTH-310 — deterministic, fictional dataset replay.
// No physics solver, measured bridge data, network, learner storage, or grades.
// Counters, control states and trial indices are exact bounded integers/enums.
const REFERENCE = Object.freeze({paper:'same-sheet', gap:10, placement:'center'});
const VALUES = Object.freeze({flat:Object.freeze([4,5,6]), folded:Object.freeze([8,8,11])});
export const DATASET = Object.freeze({
  unit:'counters', provenance:'institute/coursework/subjects/youth.md, YTH-310 supplied classroom example',
  nature:'illustrative supplied records, not measured physical bridge tests',
  shapes:Object.freeze(['flat','folded']), records:VALUES, reference:REFERENCE
});
const CONTROL = Object.freeze({paper:Object.freeze(['same-sheet','different-sheet']),gap:Object.freeze([8,10,12]),placement:Object.freeze(['center','edge'])});
const idFor=(shape,trial)=>shape+'-'+trial;
const copy = x=>JSON.parse(JSON.stringify(x));
const newTrial = (shape,trial)=>({shape,trial,controls:{paper:null,gap:null,placement:null},stage:'prepare',placed:0});
const initial = ()=>({active:null,ledger:[],status:'Select one design and trial to prepare a replay.'});
const validTrial=(d,t)=>DATASET.shapes.includes(d)&&Number.isInteger(t)&&t>=1&&t<=3;
const byTrial=(a,b)=>DATASET.shapes.indexOf(a.shape)-DATASET.shapes.indexOf(b.shape)||a.trial-b.trial;
const exactStats=items=>{
  const min=Math.min(...items), max=Math.max(...items), sum=items.reduce((a,b)=>a+b,0), n=items.length;
  // Mean and mean absolute deviation also retain exact rational numerators.
  const madNumerator=items.reduce((s,x)=>s+Math.abs(n*x-sum),0);
  return {n,sum,mean:{numerator:sum,denominator:n},min,max,range:max-min,mad:{numerator:madNumerator,denominator:n*n}};
};
export function createReplay(){
  let state=initial();
  const result=(ok,code,message)=>({ok,code,message,state:copy(state)});
  const blocked=(code,message)=>result(false,code,message);
  const accepted=(code,message)=>{state.status=message;return result(true,code,message)};
  const find=(shape,trial)=>state.ledger.find(r=>r.id===idFor(shape,trial));
  function report(){
    if(state.ledger.length!==6)return {ready:false,reason:'Record all six distinct supplied trials before comparing the designs.',completed:state.ledger.length};
    const flat=exactStats(state.ledger.filter(r=>r.shape==='flat').map(r=>r.count));
    const folded=exactStats(state.ledger.filter(r=>r.shape==='folded').map(r=>r.count));
    return {ready:true,completed:6,unit:'counters',flat,folded,meanDifference:{numerator:folded.sum*flat.n-flat.sum*folded.n,denominator:folded.n*flat.n},limit:'This describes the six supplied examples only; it does not establish real bridge safety or physical strength.'};
  }
  function dispatch(action){
    if(!action||typeof action!=='object'||Array.isArray(action)||typeof action.type!=='string')return blocked('invalid-action','Use a listed replay control.');
    if(action.type==='reset'){
      state=initial();return accepted('reset','All local replay observations cleared.');
    }
    if(action.type==='select'){
      if(!validTrial(action.shape,action.trial))return blocked('invalid-trial','Use Flat or Folded and trial 1, 2 or 3.');
      if(find(action.shape,action.trial))return blocked('already-recorded','This exact supplied trial is already in your table. Select another trial.');
      if(state.active&&state.active.stage!=='recorded')return blocked('unfinished-trial','Finish this trial or discard its unrecorded work before selecting another.');
      state.active=newTrial(action.shape,action.trial);
      return accepted('prepared','Prepare the same nominal comparison controls for this trial.');
    }
    if(action.type==='discard'){
      if(!state.active||state.active.stage==='recorded')return blocked('no-unrecorded-trial','There is no unfinished trial to discard.');
      state.active=null;return accepted('discarded','Unrecorded setup and counters cleared; recorded observations retained.');
    }
    const cur=state.active;
    if(!cur)return blocked('no-active-trial','Select a trial first.');
    if(action.type==='configure'){
      if(cur.stage!=='prepare')return blocked('locked-controls','Controls are locked after a replay begins.');
      if(typeof action.key!=='string'||!Object.hasOwn(CONTROL,action.key)||!CONTROL[action.key].includes(action.value))return blocked('invalid-control','Use one of the displayed comparison controls.');
      cur.controls[action.key]=action.value;
      return accepted('configured','Setup changed. Match all three nominal comparison controls before beginning.');
    }
    if(action.type==='begin'){
      if(cur.stage!=='prepare')return blocked('not-preparing','Start requires a prepared, unstarted trial.');
      if(!Object.keys(REFERENCE).every(k=>cur.controls[k]===REFERENCE[k]))return blocked('unmatched-controls','This supplied dataset has no result for a different setup. Match the nominal controls; no result is predicted.');
      cur.stage='loading';return accepted('started','Place one virtual counter at a time to replay the supplied observation.');
    }
    if(action.type==='add'){
      if(cur.stage!=='loading')return blocked('not-loading','Begin a trial first, or record the completed supplied observation.');
      const target=VALUES[cur.shape][cur.trial-1];
      cur.placed++;
      if(cur.placed===target){
        cur.stage='ready';
        return accepted('observation-reached','Reached the supplied observed count: '+cur.placed+'. Record it. The next-counter outcome is unknown.');
      }
      return accepted('counter-placed','Placed '+cur.placed+' virtual '+(cur.placed===1?'counter':'counters')+'. Continue replay.');
    }
    if(action.type==='record'){
      if(cur.stage!=='ready')return blocked('not-ready','Record only after the supplied observed count has been reached.');
      if(find(cur.shape,cur.trial))return blocked('already-recorded','This exact supplied trial is already in your table.');
      // Record the fixed observation, never a learner-authored measurement or a physical prediction.
      state.ledger.push({id:idFor(cur.shape,cur.trial),shape:cur.shape,trial:cur.trial,count:cur.placed});
      state.ledger.sort(byTrial);cur.stage='recorded';
      return accepted('recorded','Observation recorded. '+state.ledger.length+' of 6 supplied trials complete.');
    }
    return blocked('invalid-action','Use a listed replay control.');
  }
  return Object.freeze({dispatch,snapshot:()=>copy(state),report});
}
