// Blueback SimKit v2 — shared learning infrastructure, not a certification engine.
// v1 surface is unchanged. v2 adds branching scenario graphs, persistent
// consequence state, partial-credit scoring, difficulty tiers and telemetry
// debriefs. All scenarios are fictional classroom material; scores describe
// fictional exercise outcomes only and certify nothing.
export const CONFIG=Object.freeze({fixedDt:1/60,maxFrame:.2,maxEvents:5000,units:'SI',cameras:['overview','chase','cockpit','tower']});
export class EventBus{
 constructor(){this.listeners=new Map()}
 on(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);return()=>this.listeners.get(type)?.delete(fn)}
 emit(type,detail={}){for(const fn of [...(this.listeners.get(type)||[])])fn(detail);for(const fn of [...(this.listeners.get('*')||[])])fn({type,detail})}
}
export class RigRegistry{
 constructor(){this.modules=new Map()}
 register(id,manifest){if(this.modules.has(id)||!id||typeof manifest.stations!=='function'||typeof manifest.build!=='function')throw Error('Invalid or duplicate rig module');this.modules.set(id,Object.freeze({...manifest,id}));return this}
 get(id){const m=this.modules.get(id);if(!m)throw Error('Rig not registered: '+id);return m}
 list(){return [...this.modules.keys()]}
}
export class ScenarioEngine{
 constructor(steps,bus=new EventBus(),{answers={}}={}){if(!steps.length||new Set(steps.map(s=>s.id)).size!==steps.length)throw Error('Distinct steps required');this.steps=steps;this.bus=bus;this.answers=answers;this.index=0}
 focus(index){this.index=Math.max(0,Math.min(this.steps.length-1,index));const step=this.steps[this.index];this.bus.emit('step',{id:step.id,index:this.index});return step}
 submit(choice,{observed=true}={}){const step=this.steps[this.index];if(!observed||!Number.isInteger(choice)||choice<0||choice>=step.choices.length)return false;this.answers[step.id]=choice;const correct=choice===step.answer;this.bus.emit('decision',{id:step.id,correct,choice,simulatedFault:step.fault===true});return correct}
 get score(){return this.steps.filter(s=>this.answers[s.id]===s.answer).length}
 get complete(){return this.score===this.steps.length}
}
export class Telemetry{
 constructor(bus,{now=()=>Date.now(),limit=CONFIG.maxEvents}={}){this.now=now;this.limit=limit;this.events=[];this.dropped=0;this.start=now();this.last=null;this.dwell={};this.unsubscribe=bus.on('*',({type,detail})=>this.record(type,detail))}
 closeDwell(){if(this.last){this.dwell[this.last.id]=(this.dwell[this.last.id]||0)+Math.max(0,this.now()-this.last.t);this.last=null}}
 record(type,detail={}){if(type==='step'){this.closeDwell();this.last={id:String(detail.id),t:this.now()}}if(this.events.length<this.limit)this.events.push({ms:Math.max(0,this.now()-this.start),type,detail});else this.dropped++}
 snapshot(meta={}){const dwell={...this.dwell};if(this.last)dwell[this.last.id]=(dwell[this.last.id]||0)+Math.max(0,this.now()-this.last.t);return {schema:'blueback-simkit-1',educationalOnly:true,meta,dwellMs:dwell,events:[...this.events],dropped:this.dropped}}
 json(meta){return JSON.stringify(this.snapshot(meta),null,2)}
 csv(meta){const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';return ['elapsed_ms,event,detail',...this.snapshot(meta).events.map(e=>[e.ms,esc(e.type),esc(JSON.stringify(e.detail))].join(','))].join('\r\n')}
 dispose(){this.closeDwell();this.unsubscribe()}
}
export function fixedStepper(step,{dt=CONFIG.fixedDt,maxFrame=CONFIG.maxFrame}={}){let acc=0;return (elapsed)=>{acc+=Math.min(maxFrame,Math.max(0,Number.isFinite(elapsed)?elapsed:0));let n=0;while(acc+1e-9>=dt){step(dt);acc-=dt;n++;}return n}}
export class AudioEngine{
 constructor(){this.voice=true;this.enabled=true;this.ctx=null}
 stop(){try{globalThis.speechSynthesis?.cancel()}catch{}}
 speak(text,handlers={}){this.stop();if(!this.voice||!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance)return false;try{const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.92;Object.assign(u,handlers);speechSynthesis.speak(u);return true}catch{return false}}
 async beep(freq=520,dur=.08){if(!this.enabled)return;try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;this.ctx??=new C();if(this.ctx.state==='suspended')await this.ctx.resume();const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+dur);}catch{}}
}
export function downloadLog(text,format,filename='blueback-training-log'){const url=URL.createObjectURL(new Blob([text],{type:format==='csv'?'text/csv':'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename+'.'+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}

// ---------------------------------------------------------------------------
// SimKit v2 — deep scenario systems.
// ---------------------------------------------------------------------------

// Difficulty tiers. Guided shows lessons before each decision and allows
// retries; Standard shows the lesson only after answering; Exam hides lessons
// until the debrief and locks the first answer. Tier never changes what a
// score means: it is a fictional classroom outcome, not a credential.
export const TIERS=Object.freeze({
 guided:{id:'guided',label:'Guided',lessonTiming:'before',retries:2,partialCredit:true},
 standard:{id:'standard',label:'Standard',lessonTiming:'after',retries:1,partialCredit:true},
 exam:{id:'exam',label:'Exam',lessonTiming:'debrief',retries:0,partialCredit:false}
});
export const tierOf=id=>TIERS[id]||TIERS.standard;

// Persistent consequence state for one scenario run (and, via serialize(),
// across scenarios in a sitting). Axes are fictional in-sim quantities:
// reputation, condition, budget (integer play-money cents), time (minutes),
// plus named meters a lab defines (e.g. fatigue, goodwill, risk). Every
// change is journaled so the debrief can explain exactly where a run was won
// or lost, and so an early mistake can surface later by design.
export class ConsequenceLedger{
 constructor({reputation=50,condition=100,budget=0,time=0,meters={}}={}){
  this.state={reputation,condition,budget,time,meters:{...meters}};
  this.journal=[]; // {at, axis, delta, after, why}
 }
 apply(effects={},why='',at=''){
  const out={};
  // Labs may group meter deltas under a `meters` key; flatten it so both
  // {complacency:2} and {meters:{complacency:2}} mean the same thing.
  const flat={};for(const [k,v] of Object.entries(effects)){if(k==='meters'&&v&&typeof v==='object')Object.assign(flat,v);else flat[k]=v}
  for(const [axis,delta] of Object.entries(flat)){
   if(!Number.isFinite(delta))continue;
   if(axis==='budget'||axis==='time'||axis==='reputation'||axis==='condition'){
    const before=this.state[axis];this.state[axis]=axis==='budget'||axis==='time'?before+delta:Math.max(0,Math.min(100,before+delta));
    out[axis]=this.state[axis]-before;
   }else{
    const before=this.state.meters[axis]??0;this.state.meters[axis]=before+delta;out[axis]=delta;
   }
   if(out[axis])this.journal.push({at,axis,delta:out[axis],after:axis in this.state?this.state[axis]:this.state.meters[axis],why});
  }
  return out;
 }
 get(axis){return axis in this.state?this.state[axis]:this.state.meters[axis]}
 snapshot(){return structuredClone(this.state)}
 serialize(){return JSON.stringify({state:this.state,journal:this.journal})}
 static restore(json){try{const d=JSON.parse(json);const l=new ConsequenceLedger(d.state);l.journal=Array.isArray(d.journal)?d.journal:[];return l}catch{return new ConsequenceLedger()}}
 // Journal entries grouped by axis, cheapest first — the debrief's raw material.
 costs(){const by={};for(const j of this.journal){if(j.delta<0)(by[j.axis]??=[]).push(j)}for(const k of Object.keys(by))by[k].sort((a,b)=>a.delta-b.delta);return by}
 gains(){const by={};for(const j of this.journal){if(j.delta>0)(by[j.axis]??=[]).push(j)}return by}
}

// Branching scenario graph. A node is a decision point; each choice carries
// a credit weight (1 = best, 0..1 partial, negative allowed for harmful),
// a rationale shown at the tier's lesson timing, optional consequence
// effects, an optional `requires` predicate over the ledger (so earlier
// mistakes can close or open later paths), and `next` — a node id, or a
// function (ledger, history) => node id for genuinely stateful routing.
// A node with `terminal:true` ends the run and may declare an outcome test.
export class ScenarioGraph{
 constructor(nodes,{start,bus=new EventBus(),tier='standard',ledger=new ConsequenceLedger(),title='Scenario'}={}){
  if(!Array.isArray(nodes)||!nodes.length)throw Error('Graph needs nodes');
  this.nodes=new Map();for(const n of nodes){if(this.nodes.has(n.id))throw Error('Duplicate node '+n.id);this.nodes.set(n.id,n)}
  this.start=start||nodes[0].id;if(!this.nodes.has(this.start))throw Error('Unknown start node '+this.start);
  this.bus=bus;this.tier=tierOf(tier);this.ledger=ledger;this.title=title;
  this.reset();
 }
 reset(){this.currentId=this.start;this.history=[];this.attempts={};this.done=false;this.outcome=null;this.bus.emit('graph-reset',{title:this.title,tier:this.tier.id});return this.current}
 get current(){return this.nodes.get(this.currentId)}
 get visited(){return this.history.map(h=>h.nodeId)}
 // Choices available right now: `requires` predicates can hide a path the
 // run has not earned (or has already spent). Hidden choices are reported in
 // the debrief as roads not taken, with the reason the graph recorded.
 available(node=this.current){
  return (node.choices||[]).map((c,i)=>({...c,index:i,available:!c.requires||!!c.requires(this.ledger,this.history)}));
 }
 choose(index,{observed=true}={}){
  if(this.done||!observed)return null;
  const node=this.current,choice=(node.choices||[])[index];
  if(!choice)return null;
  const tries=(this.attempts[node.id]||0)+1;this.attempts[node.id]=tries;
  const avail=!choice.requires||!!choice.requires(this.ledger,this.history);
  if(!avail){this.bus.emit('decision',{id:node.id,blocked:true,choice:index});return {blocked:true,node,choice}}
  const credit=this.tier.partialCredit?Math.max(-1,Math.min(1,choice.credit??(index===node.answer?1:0))):(index===node.answer?1:0);
  const retryUsed=tries>1;
  const finalCredit=retryUsed?credit*(this.tier.retries&&tries<=this.tier.retries?0.5:0):credit;
  const effects=this.ledger.apply(choice.effects||{},choice.rationale||node.rationale||'',node.id);
  const entry={nodeId:node.id,choiceIndex:index,credit:finalCredit,firstCredit:credit,retryUsed,effects,at:this.history.length};
  this.history.push(entry);
  this.bus.emit('decision',{id:node.id,correct:finalCredit>0,credit:finalCredit,choice:index,simulatedFault:node.fault===true});
  let nextId=typeof choice.next==='function'?choice.next(this.ledger,this.history):(choice.next??node.next);
  if(node.terminal||nextId==null||nextId==='end'){this.finish(node);return {entry,node,choice,done:true,outcome:this.outcome}}
  if(!this.nodes.has(nextId)){this.finish(node);return {entry,node,choice,done:true,outcome:this.outcome}}
  this.currentId=nextId;this.bus.emit('step',{id:nextId,index:this.history.length});
  const next=this.current;
  if(next.terminal&&!next.choices?.length)this.finish(next);
  return {entry,node,choice,done:this.done,outcome:this.outcome,next};
 }
 finish(node){
  this.done=true;
  const test=node?.outcome||this.current?.outcome;
  this.outcome=typeof test==='function'?test(this.ledger,this.history):(test||this.verdict());
  this.bus.emit('graph-complete',{title:this.title,outcome:this.outcome});
 }
 // Default outcome bands from weighted credit. Labs may override per node.
 verdict(){
  const max=this.history.reduce((a,h)=>a+Math.max(0,h.firstCredit),0)||1;
  const got=this.history.reduce((a,h)=>a+Math.max(0,h.credit),0);
  const ratio=got/max;
  if(this.history.some(h=>h.credit<0))return {band:'unsafe',ratio,label:'Unsafe path taken — review the flagged decision before retrying.'};
  if(ratio>=0.9)return {band:'distinction',ratio,label:'Distinction — decisions held up under consequence.'};
  if(ratio>=0.7)return {band:'pass',ratio,label:'Pass — sound overall, with named costs to study.'};
  if(ratio>=0.45)return {band:'marginal',ratio,label:'Marginal — the run survived, the ledger shows where it bled.'};
  return {band:'retry',ratio,label:'Retry recommended — rebuild from the earliest costly decision.'};
 }
 get score(){return this.history.reduce((a,h)=>a+h.credit,0)}
 get maxScore(){return this.history.reduce((a,h)=>a+Math.max(0,h.firstCredit),0)}
 // Structured debrief: outcome, per-decision rationale, the ledger's costliest
 // moments, dwell time per node (when telemetry is supplied), and concrete
 // retry targets — the earliest costly decisions, in order.
 debrief(telemetry=null){
  const snap=telemetry?telemetry.snapshot({graph:this.title}):null;
  const costly=this.history.filter(h=>h.credit<1).sort((a,b)=>a.credit-b.credit);
  const earliest=[...this.history].filter(h=>h.credit<1).sort((a,b)=>a.at-b.at).slice(0,3);
  return {
   schema:'blueback-simkit-debrief-2',educationalOnly:true,title:this.title,tier:this.tier.id,
   outcome:this.done?this.outcome:this.verdict(),
   score:Math.round(this.score*100)/100,maxScore:this.maxScore,
   decisions:this.history.map(h=>{const n=this.nodes.get(h.nodeId);return {node:h.nodeId,title:n?.name||h.nodeId,choice:(n?.choices?.[h.choiceIndex]?.text)||'',credit:h.credit,retryUsed:h.retryUsed,rationale:(n?.choices?.[h.choiceIndex]?.rationale)||n?.rationale||'',effects:h.effects}}),
   ledger:this.ledger.snapshot(),costs:this.ledger.costs(),gains:this.ledger.gains(),
   dwellMs:snap?snap.dwellMs:{},
   retryTargets:earliest.map(h=>({node:h.nodeId,credit:h.credit,why:(this.nodes.get(h.nodeId)?.choices?.[h.choiceIndex]?.rationale)||''})),
   unseenPaths:this.history.flatMap(h=>{const n=this.nodes.get(h.nodeId);return (n?.choices||[]).filter(c=>c.requires&&!c.requires(this.ledger,this.history)).map(c=>({at:h.nodeId,path:c.text,reason:'Closed by the state of this run when reached.'}))})
  };
 }
 debriefText(telemetry=null){
  const d=this.debrief(telemetry),L=[];
  L.push(`DEBRIEF — ${d.title} [${d.tier}]`);
  L.push(`Outcome: ${d.outcome.label} (band: ${d.outcome.band}, score ${d.score}/${d.maxScore})`);
  L.push(`Ledger: reputation ${d.ledger.reputation}, condition ${d.ledger.condition}, budget ${d.ledger.budget} cents, time ${d.ledger.time} min`+(Object.keys(d.ledger.meters).length?`, meters ${JSON.stringify(d.ledger.meters)}`:''));
  L.push('Decisions:');
  for(const x of d.decisions)L.push(` - ${x.title}: "${x.choice}" (credit ${x.credit}${x.retryUsed?', after retry':''}) — ${x.rationale}`);
  const costs=Object.entries(d.costs).flatMap(([axis,js])=>js.map(j=>({axis,...j}))).sort((a,b)=>a.delta-b.delta).slice(0,5);
  if(costs.length){L.push('Where it cost you:');for(const c of costs)L.push(` - ${c.axis} ${c.delta} at ${c.at}: ${c.why}`)}
  if(d.retryTargets.length){L.push('Retry first:');for(const r of d.retryTargets)L.push(` - ${r.node} — ${r.why}`)}
  L.push('Fictional classroom exercise. This debrief describes simulated decisions only; it is not an assessment of real-world competence.');
  return L.join('\n');
 }
}
// Convenience builder so lab content reads as data, not boilerplate.
export const node=(id,name,fields={})=>({id,name,...fields});
export const choice=(text,fields={})=>({text,...fields});
