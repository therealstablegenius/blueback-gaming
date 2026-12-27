// SimKit v2 lab chrome — the premium shell every deepened lab shares.
// Framework-free DOM components: scenario intro cards, a progress map over
// a scenario graph, difficulty-tier selection, completion seals, and the
// debrief panel. Pure presentation: it reads SimKit data structures and
// renders them; it owns no state and teaches nothing by itself. Labs opt in
// by mounting the pieces they need — the v1 lab page is untouched.
import {TIERS} from './simkit-core.js';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
// Scenario intro card: title, honest framing, tier picker, and the ledger
// axes the scenario will move — so the learner knows the stakes before the
// first decision, the way a real brief would state them.
export function introCard({title,framing,axes=[],onStart}){
 const card=el('section','simkit2-intro');
 card.append(el('h2','simkit2-intro-title',title),el('p','simkit2-intro-framing',framing));
 if(axes.length){const row=el('p','simkit2-intro-axes','This scenario moves: '+axes.join(' · '));card.append(row)}
 const tierRow=el('div','simkit2-tiers');
 let chosen='standard';
 for(const t of Object.values(TIERS)){
  const b=el('button','simkit2-tier',t.label);b.type='button';b.setAttribute('aria-pressed',t.id===chosen?'true':'false');
  b.title=t.id==='guided'?'Lessons before each decision; retries allowed at half credit.':t.id==='exam'?'Lessons held for the debrief; first answers are final.':'Lessons after each decision; one retry at half credit.';
  b.onclick=()=>{chosen=t.id;tierRow.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'))};
  tierRow.append(b);
 }
 const start=el('button','simkit2-start','Begin');start.type='button';start.onclick=()=>onStart&&onStart(chosen);
 card.append(tierRow,start);
 return card;
}
// Progress map over a ScenarioGraph: nodes as stations, visited lit, the
// current one marked, terminal outcomes shown when reached. Renders the
// graph's actual history — a run that branched shows the branch it took.
export function progressMap(graph){
 const wrap=el('ol','simkit2-map');
 const seen=new Set(graph.visited);
 for(const n of graph.nodes.values()){
  const li=el('li','simkit2-station'+(n.id===graph.currentId?' current':seen.has(n.id)?' visited':''));
  li.append(el('span','simkit2-station-dot'),el('span','simkit2-station-name',n.name));
  if(n.id===graph.currentId)li.setAttribute('aria-current','step');
  wrap.append(li);
 }
 return wrap;
}
// Completion seal: earned per tier, rendered as text-and-ring, never as a
// credential. The seal names the fiction it belongs to.
export function completionSeal({title,tier,band}){
 const seal=el('div','simkit2-seal simkit2-seal-'+band);
 seal.append(el('strong','simkit2-seal-band',band.replace(/-/g,' ').toUpperCase()),el('span','simkit2-seal-title',title),el('span','simkit2-seal-tier','Tier: '+(TIERS[tier]?.label||tier)),el('small','simkit2-seal-note','Fictional classroom exercise — not a certification.'));
 return seal;
}
// Debrief panel: the structured debrief from ScenarioGraph.debrief(),
// rendered in full — decisions with rationale, where it cost you, ledger
// state, retry targets. Nothing is summarised away; the panel is the record.
export function debriefPanel(graph,telemetry=null){
 const d=graph.debrief(telemetry);
 const panel=el('section','simkit2-debrief');
 panel.append(el('h3',null,'Debrief — '+d.title),el('p','simkit2-outcome',d.outcome.label),el('p','simkit2-score',`Score ${d.score} of ${d.maxScore} · Reputation ${d.ledger.reputation} · Condition ${d.ledger.condition} · Time ${d.ledger.time} min`));
 const list=el('ol','simkit2-decisions');
 for(const x of d.decisions){const li=el('li',null,`${x.title}: “${x.choice}” — credit ${x.credit}. ${x.rationale}`);list.append(li)}
 panel.append(list);
 const costs=Object.entries(d.costs).flatMap(([axis,js])=>js.map(j=>({axis,...j}))).sort((a,b)=>a.delta-b.delta).slice(0,5);
 if(costs.length){panel.append(el('h4',null,'Where it cost you'));const ul=el('ul','simkit2-costs');for(const c of costs)ul.append(el('li',null,`${c.axis} ${c.delta} at ${c.at} — ${c.why}`));panel.append(ul)}
 if(d.retryTargets.length){panel.append(el('h4',null,'Retry first'));const ul=el('ul','simkit2-retries');for(const r of d.retryTargets)ul.append(el('li',null,`${r.node} — ${r.why}`));panel.append(ul)}
 panel.append(completionSeal({title:d.title,tier:d.tier,band:d.outcome.band}));
 return panel;
}
// Sound hooks: thin wrappers over the core AudioEngine so labs share one
// voice — a soft confirm on a credited decision, a low flag on a costly one,
// and spoken lessons only when the learner asks (never autoplayed).
export function soundHooks(audio){
 return {
  credited(){audio?.beep?.(660,.07)},
  costly(){audio?.beep?.(220,.12)},
  complete(){audio?.beep?.(520,.09);setTimeout(()=>audio?.beep?.(780,.1),110)},
  speak(text){return audio?.speak?audio.speak(text):false}
 };
}
export const LAB2_CSS=`
.simkit2-intro,.simkit2-debrief{border:1px solid #b99c58;border-radius:10px;padding:1rem 1.1rem;background:linear-gradient(180deg,#1d2733,#141c26);color:#e8e2d2}
.simkit2-intro-title{margin:.1rem 0 .4rem;font-size:1.25rem;letter-spacing:.02em}
.simkit2-tiers{display:flex;gap:.5rem;margin:.7rem 0}
.simkit2-tier,.simkit2-start{border:1px solid #b99c58;background:transparent;color:#e8e2d2;border-radius:999px;padding:.35rem .9rem;cursor:pointer}
.simkit2-tier[aria-pressed="true"],.simkit2-start{background:#b99c58;color:#141c26;font-weight:600}
.simkit2-map{display:flex;flex-wrap:wrap;gap:.4rem;list-style:none;padding:0}
.simkit2-station{display:flex;align-items:center;gap:.35rem;opacity:.45}
.simkit2-station.visited{opacity:.8}.simkit2-station.current{opacity:1;font-weight:600}
.simkit2-station-dot{width:.6rem;height:.6rem;border-radius:50%;background:#b99c58;display:inline-block}
.simkit2-seal{border:2px solid #b99c58;border-radius:50%;width:9.5rem;height:9.5rem;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;margin:1rem auto;padding:.6rem}
.simkit2-seal small{font-size:.6rem;opacity:.75}
`;
