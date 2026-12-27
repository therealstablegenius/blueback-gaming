// Original fictional classroom exercises; not legal advice or a real court record.
// Federal evidence concepts reference uscourts.gov/current-rules-practice-procedure/federal-rules-evidence.
// v2 adds full case arcs — intake to verdict — where rulings compound: an
// objection waived at intake cannot be invented at trial, credibility spent
// early is missing late, and client outcomes persist in a local career file
// across sittings. The court is fictional; the discipline it rehearses —
// record, rule, remedy — is the lesson.
import {ScenarioGraph,ConsequenceLedger} from './simkit-core.js';
const S=(id,name,role,lesson,question,choices,answer=0)=>({id,name,role,lesson,question,choices,answer});
export const CASE_FILE=Object.freeze({title:'Riverbend Equipment v. Maple Freight',jurisdiction:'Fictional federal classroom case',record:['A signed delivery order identifies 12 training crates.','A timestamped photo depicts eight crates at the fictional depot, but its identity has not yet been verified.','The fictional clerk says she personally counted eight crates.','A bystander told the clerk that a driver had removed four crates; the clerk did not observe the removal.','The parties disagree about whether all 12 crates were delivered.']});
export const LAW_TRACKS=Object.freeze({
 evidence:{name:'Evidence and objections',steps:[
 S('relevance','Relevance','judge','Rule 401 asks whether a fact matters to the case and whether the offered item tends to change the likelihood of that fact.','Which item directly tends to address the disputed crate count?',['The verified count at the depot.','The driver’s unrelated music preference.']),
 S('personal','Personal knowledge','witness','Rule 602 focuses on a witness’s basis to know the subject firsthand; distinguish personal observation from assumption.','The clerk testifies that she personally counted eight crates. What is the relevant foundation?',['The clerk’s job title alone.','The clerk’s direct observation of the count.'],1),
 S('hearsay','Hearsay issue spotting','counsel','Rules 801 and 802 require analysis of an out-of-court statement, the purpose for which it is offered, and applicable exclusions or exceptions.','The bystander statement is offered to prove the driver removed four crates. What issue should be examined?',['Hearsay, including purpose and any applicable exception.','Automatically admit it because the clerk heard it.']),
 S('auth','Authentication','exhibit','Rule 901 asks whether sufficient evidence supports the identity claimed for an exhibit.','A photo is offered with no information about its origin or depicted scene. What should counsel address?',['Declare it authentic because it is digital.','Establish a foundation that it depicts what counsel claims.'],1),
 S('balance','Probative value and unfair prejudice','judge','Rule 403 concerns whether specified dangers substantially outweigh probative value; it does not mean evidence is excluded merely because it hurts a party.','Which analysis better tracks the rule?',['Compare actual probative value with the specified dangers.','Exclude everything unfavorable to a party.']),
 S('scope','Objection and ruling','counsel','An objection identifies a legal issue for the judge; an objection alone does not establish the ruling.','An objection is raised to exhibit A. What should the student do next?',['Treat it as automatically excluded.','Listen for the ruling and preserve the relevant issue.'],1),
 S('records','Evidence versus argument','exhibit','Distinguish admitted proof from assertions in an opening or closing statement.','Counsel announces a missing receipt, but the fictional record does not establish it.',['Do not treat counsel’s assertion alone as evidence.','Add it to the record automatically.']),
 S('limits','Unresolved facts','judge','This exercise uses simplified federal concepts. Actual admissibility requires the full rules, facts, exceptions and court rulings.','The facts needed to assess an exception are incomplete.',['Invent facts to reach a result.','Identify the gap and research the full applicable rule.'],1)
 ]},
 trial:{name:'Mock trial and witness examination',steps:[
 S('opening','Opening statement','counsel','An opening previews what the advocate expects the evidence to establish.','Which opening approach is appropriate in this exercise?',['Explain the expected proof without presenting it as established.','Promise proof not present in the case file.']),
 S('direct','Direct examination','witness','Use a question that invites the witness to describe what they actually observed. Leading-question rules and exceptions depend on context.','Which question seeks observation?',['You counted exactly eight, correct?','What did you observe when you counted the crates?'],1),
 S('cross','Cross examination','counsel','Test the scope and reliability of testimony without inventing facts or harassing a witness.','Which topic tests the limits of the clerk’s testimony?',['Whether the clerk personally observed any crates being removed.','Whether the clerk likes the defendant.']),
 S('exhibit','Exhibit foundation','exhibit','Before relying on the photo, identify a basis for its identity and completeness.','What is the stronger next step?',['Assume the image is accurate.','Ask about when, where and by whom the photo was made.'],1),
 S('closing','Closing argument','counsel','Connect arguments to admitted evidence, acknowledge gaps and avoid unsupported assertions.','The clerk never observed the removal. How should closing address this?',['Explain the inference and acknowledge the limitation.','State that the clerk personally saw the removal.']),
 S('decision','Reasoned decision','judge','Weigh the evidence under the instructor’s fictional rubric; no actual judgment is entered.','The record is incomplete about removal.',['Declare certainty anyway.','Distinguish supported findings, disputed facts and uncertainty.'],1)
 ]},
 moot:{name:'Appellate moot court and Socratic reasoning',steps:[
 S('issue','Frame the appellate question','judge','Appellate advocacy centers the challenged ruling and legal question, rather than trying a new case.','Which issue framing is stronger?',['Whether the disputed exhibit was admitted under the classroom evidence rule.','What a new witness might say next week.']),
 S('record','Stay within the record','exhibit','Use the fictional record and distinguish record evidence from assertions.','An advocate wants to rely on a fact absent from the classroom record.',['Insert the new fact into the argument.','Acknowledge the missing fact and address the existing record.'],1),
 S('rule','Identify the rule and standard','counsel','Name the relevant legal rule and applicable review standard; do not invent an authority.','The governing review standard is absent from the worksheet.',['Identify that as a research question.','Assume every ruling receives the same review.']),
 S('counter','Socratic counterargument','judge','A strong argument considers the opposing interpretation and answers a difficult question directly.','The panel asks whether the photo has an adequate foundation.',['Avoid the question and repeat the opening.','Address the foundation and the strongest counterargument.'],1),
 S('remedy','Requested disposition','counsel','State a requested outcome and connect it to the challenged ruling and record.','Which answer better identifies a requested disposition?',['Explain the requested ruling and why the legal issue matters.','Ask the appellate panel to find facts not in the record.']),
 S('reflection','Reflection and academic integrity','judge','Write a reasoned reflection, check the relevant rule and distinguish authority from analysis.','The actual federal rule may have changed.',['Use an old summary without checking.','Consult the official current rule and disclose uncertainty.'],1)
 ]}
});
export function lawRubric(track){return ['Issue framed clearly','Rule identified and checked','Record facts distinguished from inference','Counterargument considered','Reasoned conclusion and limitations'].map(x=>({criterion:x,track}));}

// ---------------------------------------------------------------------------
// v2 — case arcs. Two full fictional matters, each played intake → evidence
// → motions → trial → verdict. The ledger is the case's memory: credibility
// with the court, record strength, client trust and hours billed (fictional
// play-money fees) all persist, and gates later in the arc read them — a
// foundation never laid cannot be argued, a client never told the truth
// cannot be surprised well. Verdicts are computed from the record the player
// actually built, not from a script.
// ---------------------------------------------------------------------------
function arcNodes(prefix,title,intake,motionFacts){
 return [
  {id:prefix+'-intake',name:title+' — intake',lesson:'Intake is where cases are quietly won: what the client believes, what the record shows, and what nobody has verified yet are three different things.',question:intake.q,choices:[
   {text:intake.good,credit:1,effects:{meters:{record:2,trust:2},time:3},rationale:intake.goodWhy,next:prefix+'-investigate'},
   {text:intake.bad,credit:-0.5,effects:{meters:{trust:-2,complacency:1}},rationale:intake.badWhy,next:prefix+'-investigate'}]},
  {id:prefix+'-investigate',name:title+' — investigation',lesson:'Investigation converts belief into record. Every hour is billed to the fiction and every gap left open is a door the other side will walk through.',question:'The file has one unverified load-bearing fact. The trial date in the fiction is close.',choices:[
   {text:'Verify it now — subpoena the record in the fiction, interview the witness yourself.',credit:1,effects:{meters:{record:3},time:6,budget:-45000},rationale:'Verification is the only spend that buys certainty; the fee ledger remembers it was worth it.',next:prefix+'-motion'},
   {text:'Proceed on the client’s account of it.',credit:-0.75,effects:{meters:{unverified:1}},rationale:'An unverified load-bearing fact is a debt that comes due at the worst moment — cross-examination.',next:prefix+'-motion'}]},
  {id:prefix+'-motion',name:title+' — the motion',lesson:'Motions practice is record practice: the judge can only rule on what the papers actually establish.',question:motionFacts.q,choices:[
   {text:motionFacts.good,credit:1,effects:{meters:{record:1,credibility:2},time:4},rationale:motionFacts.goodWhy,next:prefix+'-offer'},
   {text:motionFacts.bad,credit:-0.5,effects:{meters:{credibility:-2}},rationale:motionFacts.badWhy,next:prefix+'-offer'}]},
  {id:prefix+'-offer',name:title+' — the settlement offer',lesson:'Settlement is a decision the client owns; counsel’s job is a clear-eyed account of the record’s strength, not a sales pitch in either direction.',question:(l)=>`A fair-in-the-fiction offer arrives. Your record strength is ${l.get('meters').record??0}, credibility ${l.get('meters').credibility??0}.`,dynamic:true,choices:[
   {text:'Lay out the record, the risks, and the offer — and let the client decide with eyes open.',credit:1,effects:{meters:{trust:3}},rationale:'Clients forgive outcomes they chose; they do not forgive surprises.',next:prefix+'-trial-prep'},
   {text:'Reject it out of hand — trial is where this case belongs.',credit:0,effects:{meters:{complacency:1}},rationale:'Maybe. But the client never heard the number, and that omission has a price at verdict.',next:prefix+'-trial-prep'},
   {text:'Take it immediately, before they reconsider.',credit:0.25,effects:{budget:120000},rationale:'Money in hand is real; the debrief will ask whether the record was worth more.',next:prefix+'-settled',terminal:false}]},
  {id:prefix+'-settled',name:title+' — settled',lesson:'A settled case still gets a debrief: the record you built set the price.',question:'Close the file?',choices:[{text:'Close it, with the outcome recorded in the career file.',credit:0.5,rationale:'Settlement is a verdict the parties wrote themselves.',next:null}],terminal:true,outcome:(l,h)=>({band:'settled',ratio:0.6,label:`Settled. Record strength ${l.get('meters').record??0}; the offer priced the record you built, not the one you described.`})},
  {id:prefix+'-trial-prep',name:title+' — trial preparation',lesson:'Preparation is where the investigation bill comes due — in your favor, or in front of the jury.',question:(l)=>l.get('meters').unverified?'Your unverified fact is still unverified, and opposing counsel has noticed.':'Your record is verified. The remaining work is order and emphasis.',dynamic:true,choices:[
   {text:'Prepare the weakness first: address it in your own case before they can unveil it.',credit:1,effects:{meters:{record:1,credibility:1},time:5},rationale:'A weakness confessed in chief is a bruise; unveiled on cross, it is a fracture.',next:prefix+'-trial'},
   {text:'Polish the strengths and hope the weakness stays buried.',credit:-0.5,effects:{meters:{complacency:2}},rationale:'Hope is a strategy the other side gets to vote on.',next:prefix+'-trial'}]},
  {id:prefix+'-trial',name:title+' — trial',lesson:'Trial is the record, performed. Nothing new exists here that was not built earlier — that is the whole lesson of the arc.',question:(l)=>{const r=l.get('meters').record??0,c=l.get('meters').credibility??0;return `The case is tried on record strength ${r} and credibility ${c}. Your closing:`},dynamic:true,choices:[
   {text:'Argue exactly what the record supports — and name its limits before the other side does.',credit:1,effects:{meters:{credibility:2}},rationale:'Candor about limits is the most persuasive exhibit you own.',next:prefix+'-verdict'},
   {text:'Argue the case you wish you had investigated.',credit:-1,effects:{meters:{credibility:-3}},rationale:'The jury in the fiction can tell. Juries usually can.',next:prefix+'-verdict'}]},
  {id:prefix+'-verdict',name:title+' — verdict',lesson:'The verdict is computed from the record, the credibility and the choices — not from effort, and not from hope.',question:'The fictional jury is out. Whatever returns, the debrief will trace it to specific decisions.',choices:[{text:'Accept the verdict and open the debrief.',credit:0.5,rationale:'Verdicts are data. The debrief is where they become skill.',next:null}],terminal:true,
   outcome:(l,h)=>{const r=l.get('meters').record??0,c=l.get('meters').credibility??0,t=l.get('meters').trust??0;const power=r+c;
    if(power>=9)return {band:'verdict-win',ratio:1,label:`Verdict for your client. Record ${r}, credibility ${c} — the case was won at intake and investigation, and merely announced at trial.`};
    if(power>=5)return {band:'verdict-narrow',ratio:0.65,label:`A narrow verdict, split on the counts. Record ${r}, credibility ${c} — the gaps you left were exactly the counts you lost.`};
    return {band:'verdict-loss',ratio:0.3,label:`Verdict against your client. Record ${r}, credibility ${c}${t<0?', and a client who stopped trusting the advice':''} — trace it in the debrief; it was decided long before the jury sat.`};}}
 ];
}
export const CASE_ARCS=Object.freeze([
 {id:'crates-arc',title:'Riverbend Equipment v. Maple Freight — the full case',build:(opts={})=>new ScenarioGraph(arcNodes('crates','The Crate Case',
   {q:'At intake, your client insists twelve crates were delivered and wants you to say so in the complaint. The depot photo in the file shows eight.',
    good:'Draft the complaint on what the record can support today, and tell the client plainly what still needs proving.',goodWhy:'A complaint is a promise to a court. Drafting to the record keeps the promise keepable.',
    bad:'Draft it as the client tells it — twelve, stated flatly — and verify later.',badWhy:'The client’s certainty is now your representation. The photo is already in the file, disagreeing.'},
   {q:'Your motion turns on the depot photograph. Its origin is still unestablished in the record.',
    good:'Build the foundation first: who took it, when, and what it actually depicts — then move.',goodWhy:'Authentication is not a formality; it is the difference between an exhibit and a picture.',
    bad:'Attach the photo and describe it in the brief as “the depot on the delivery day.”',badWhy:'You have now asserted the very fact the foundation was supposed to prove.'}),
   {tier:opts.tier||'standard',ledger:new ConsequenceLedger({budget:0,meters:{record:0,credibility:0,trust:0,complacency:0}}),title:'Case Arc — The Crate Case'})},
 {id:'fence-arc',title:'Okafor v. Brightline Builders — the fence line',build:(opts={})=>new ScenarioGraph(arcNodes('fence','The Fence Line',
   {q:'Ms. Okafor’s fence stands, she says, exactly on the boundary. Her neighbour’s new survey says otherwise by less than a metre. She has no survey of her own.',
    good:'Tell her the honest position: without a survey of her own, the case is an argument about a line nobody in the room has measured.',goodWhy:'Less than a metre of land, an ocean of fees — the client deserves the arithmetic before the advocacy.',
    bad:'Reassure her the long-standing fence settles the question.',badWhy:'Long-standing is an argument, not a measurement, and she is now budgeting for a win you have not priced.'},
   {q:'Brightline offers to split the cost of a joint survey. Your motion for summary disposition is due first in the fiction.',
    good:'Take the joint survey — a measured line ends more cases than a argued one.',goodWhy:'When both sides pay for the same facts, the facts usually win.',
    bad:'Decline and file — momentum matters more than measurement.',badWhy:'You filed a motion about a boundary your own file cannot locate.'}),
   {tier:opts.tier||'standard',ledger:new ConsequenceLedger({budget:0,meters:{record:0,credibility:0,trust:0,complacency:0}}),title:'Case Arc — The Fence Line'})}
]);
// Local career file: outcomes persist across sittings on this device only.
// Nothing leaves the machine; nothing here is a credential — it is a
// practice history, labelled as such wherever it is shown.
export class CareerFile{
 constructor(){this.cases=[];this.reputation=50;this.hours=0}
 record(graph){
  const d=graph.debrief();
  const entry={title:graph.title,band:d.outcome.band,ratio:Math.round((d.outcome.ratio||0)*100)/100,score:d.score,ledger:d.ledger,at:new Date().toISOString()};
  this.cases.push(entry);
  this.reputation=Math.max(0,Math.min(100,this.reputation+(d.outcome.band.includes('win')?4:d.outcome.band==='settled'?1:d.outcome.band==='verdict-narrow'?0:-3)));
  this.hours+=Math.max(0,d.ledger.time||0)/6; // fictional sitting time, in tenths of hours
  return entry;
 }
 summary(){
  const wins=this.cases.filter(c=>c.band==='verdict-win').length,settled=this.cases.filter(c=>c.band==='settled').length,losses=this.cases.filter(c=>c.band==='verdict-loss').length;
  return {sittings:this.cases.length,wins,settled,losses,reputation:this.reputation,hours:Math.round(this.hours*10)/10,note:'Fictional practice history stored locally. Not a credential, not a record of real cases.'};
 }
 serialize(){return JSON.stringify({cases:this.cases,reputation:this.reputation,hours:this.hours})}
 static restore(json){try{const d=JSON.parse(json);const c=new CareerFile();c.cases=Array.isArray(d.cases)?d.cases:[];c.reputation=d.reputation??50;c.hours=d.hours??0;return c}catch{return new CareerFile()}}
}
