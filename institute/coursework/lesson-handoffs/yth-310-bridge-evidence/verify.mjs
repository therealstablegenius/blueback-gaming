// Run from repository checkout: node institute/coursework/lesson-handoffs/yth-310-bridge-evidence/verify.mjs
// No external dependencies, writes, data collection or browser/physics claims.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createReplay,DATASET} from './bridge-replay.mjs';
import {PRACTICE_KEY,scoreTransfer,scoreCapstone} from './assessment.mjs';

function verify({createReplay,DATASET,PRACTICE_KEY,scoreTransfer,scoreCapstone,lesson,html}){
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const expect=[];
  const check=(name,ok)=>{assert(ok,name);expect.push(name)};
  const trials=[['flat',1,4],['flat',2,5],['flat',3,6],['folded',1,8],['folded',2,8],['folded',3,11]];
  const must=(r,a,code)=>{const x=r.dispatch(a);assert(x.ok&&x.code===code,'expected '+code+' got '+x.code);return x};
  const deny=(r,a,code)=>{const before=r.snapshot();const x=r.dispatch(a);assert(!x.ok&&x.code===code&&equal(before,r.snapshot()),'expected rejection '+code+' got '+x.code);return x};
  const prepare=(r,shape,trial)=>{must(r,{type:'select',shape,trial},'prepared');for(const [key,value] of Object.entries(DATASET.reference))must(r,{type:'configure',key,value},'configured');must(r,{type:'begin'},'started')};
  const replay=(r,shape,trial,target)=>{prepare(r,shape,trial);for(let n=1;n<=target;n++)must(r,{type:'add'},n===target?'observation-reached':'counter-placed');deny(r,{type:'add'},'not-loading');must(r,{type:'record'},'recorded');deny(r,{type:'record'},'not-ready');assert(r.snapshot().ledger.some(x=>x.shape===shape&&x.trial===trial&&x.count===target),'wrong recorded count')};
  check('source dataset exact',equal(DATASET.records,{flat:[4,5,6],folded:[8,8,11]}));
  check('lesson source records exact',equal([lesson.suppliedRecords.flat,lesson.suppliedRecords.folded],[DATASET.records.flat,DATASET.records.folded]));
  check('five measurable outcomes, original distinct items, four choices each',lesson.objectives.length===5&&lesson.transferPractice.items.length===7&&new Set(lesson.transferPractice.items.map(i=>i.id)).size===7&&lesson.transferPractice.items.every(i=>i.choices.length===4&&new Set(i.choices).size===4&&i.rationale&&i.remediation&&lesson.objectives.some(o=>o.id===i.objective)));
  check('key and critical item mapping',equal(lesson.transferPractice.items.map(x=>x.correctIndex),PRACTICE_KEY)&&equal(lesson.transferPractice.items.filter(x=>x.critical).map(x=>x.id),['P6','P7']));
  check('rubric and objective mapping',lesson.capstone.rubric.length===5&&lesson.capstone.rubric.every(r=>lesson.objectives.some(o=>o.id===r.objective))&&lesson.capstone.rubric[3].critical===true);
  check('source identity and held readiness',lesson.id==='BBU-LESSON-YTH-310-W3-W6-01'&&lesson.parentCourseId==='YTH-310'&&lesson.status.startsWith('written-candidate-held')&&lesson.evidence.qualityStatus.actualProgress===null&&lesson.evidence.privacy.piiCollected===false);
  // Independent hand calculations using source and transfer values; verify answer meanings, not just indices.
  const stats=arr=>({sum:arr.reduce((n,v)=>n+v,0),mean:arr.reduce((n,v)=>n+v,0)/arr.length,range:Math.max(...arr)-Math.min(...arr)});
  const {A,B,C}=lesson.transferPractice.records, a=stats(A),b=stats(B),c=stats(C);
  check('worked example arithmetic',equal(stats([2,5,8]),{sum:15,mean:5,range:6}));
  check('transfer data and numeric keys',a.sum===15&&b.mean===8&&c.mean===8&&b.range===2&&c.range===8&&lesson.transferPractice.items[0].choices[PRACTICE_KEY[0]]==='15'&&lesson.transferPractice.items[1].choices[PRACTICE_KEY[1]]==='8'&&lesson.transferPractice.items[2].choices[PRACTICE_KEY[2]]==='Equal at 8'&&lesson.transferPractice.items[3].choices[PRACTICE_KEY[3]]==='2, 8');
  check('transfer criterion unique B',Object.entries({A:a,B:b,C:c}).filter(([,v])=>v.mean>=8&&v.range<=2).map(([k])=>k).join('')==='B'&&lesson.transferPractice.items[4].choices[PRACTICE_KEY[4]]==='B');
  let available=0,blockedConfigs=0;
  for(const paper of ['same-sheet','different-sheet'])for(const gap of [8,10,12])for(const placement of ['center','edge']){
    const r=createReplay();must(r,{type:'select',shape:'flat',trial:1},'prepared');
    for(const [key,value] of Object.entries({paper,gap,placement}))must(r,{type:'configure',key,value},'configured');
    if(paper==='same-sheet'&&gap===10&&placement==='center'){must(r,{type:'begin'},'started');available++}
    else{deny(r,{type:'begin'},'unmatched-controls');deny(r,{type:'record'},'not-ready');blockedConfigs++}
  }
  check('one reference configuration, all eleven alternatives fail closed',available===1&&blockedConfigs===11);
  let permutations=0,partialBlocks=0,orderInvariant=null;
  function permute(remaining,order=[]){
    if(remaining.length){for(let i=0;i<remaining.length;i++)permute(remaining.filter((_,j)=>j!==i),[...order,remaining[i]]);return}
    const r=createReplay();
    for(let j=0;j<order.length;j++){replay(r,...order[j]);if(j<5){assert(!r.report().ready&&r.report().completed===j+1,'partial report exposed result');partialBlocks++}}
    const s=r.snapshot(),rep=r.report(),stable={ledger:s.ledger,report:rep};
    if(orderInvariant===null)orderInvariant=stable;else assert(equal(orderInvariant,stable),'permutation changed final evidence');
    assert(rep.ready&&rep.flat.mean.numerator/rep.flat.mean.denominator===5&&rep.folded.mean.numerator/rep.folded.mean.denominator===9&&rep.flat.range===2&&rep.folded.range===3&&rep.flat.mad.numerator/rep.flat.mad.denominator===2/3&&rep.folded.mad.numerator/rep.folded.mad.denominator===4/3&&rep.meanDifference.numerator/rep.meanDifference.denominator===4,'incorrect reference stats');
    permutations++;
  }
  permute(trials);
  check('all 720 distinct trial orders produce identical six records and statistics',permutations===720);
  check('partial report withheld after each of five incomplete trial counts',partialBlocks===3600);
  const r=createReplay();
  deny(r,null,'invalid-action');deny(r,[],'invalid-action');deny(r,{type:'select',shape:'steel',trial:1},'invalid-trial');deny(r,{type:'select',shape:'flat',trial:'1'},'invalid-trial');deny(r,{type:'select',shape:'flat',trial:4},'invalid-trial');
  deny(r,{type:'add'},'no-active-trial');deny(r,{type:'record'},'no-active-trial');deny(r,{type:'discard'},'no-unrecorded-trial');
  must(r,{type:'select',shape:'flat',trial:1},'prepared');
  deny(r,{type:'select',shape:'folded',trial:1},'unfinished-trial');deny(r,{type:'configure',key:'__proto__',value:[]},'invalid-control');deny(r,{type:'configure',key:'gap',value:'10'},'invalid-control');deny(r,{type:'configure',key:'paper',value:null},'invalid-control');deny(r,{type:'begin'},'unmatched-controls');deny(r,{type:'add'},'not-loading');deny(r,{type:'record'},'not-ready');
  must(r,{type:'discard'},'discarded');check('discard unfinished selection retains empty evidence',r.snapshot().active===null&&r.snapshot().ledger.length===0);
  prepare(r,'flat',1);deny(r,{type:'configure',key:'gap',value:12},'locked-controls');deny(r,{type:'begin'},'not-preparing');deny(r,{type:'record'},'not-ready');must(r,{type:'add'},'counter-placed');
  const pretend=r.snapshot();pretend.active.placed=99;pretend.ledger.push({id:'evil'});check('snapshot copies cannot alter state',r.snapshot().active.placed===1&&r.snapshot().ledger.length===0);
  for(let i=2;i<=4;i++)must(r,{type:'add'},i===4?'observation-reached':'counter-placed');
  deny(r,{type:'add'},'not-loading');const rec=must(r,{type:'record'},'recorded');rec.state.ledger[0].count=99;
  check('returned state mutation cannot alter recorded value',r.snapshot().ledger[0].count===4);
  deny(r,{type:'select',shape:'flat',trial:1},'already-recorded');deny(r,{type:'discard'},'no-unrecorded-trial');must(r,{type:'select',shape:'folded',trial:3},'prepared');must(r,{type:'discard'},'discarded');
  check('discard after a completed trial keeps prior record',r.snapshot().ledger.length===1&&r.snapshot().ledger[0].count===4);
  must(r,{type:'reset'},'reset');check('reset clears all evidence, no report',r.snapshot().ledger.length===0&&r.snapshot().active===null&&!r.report().ready);
  // Every complete 7-item response; verified separately against the criterion.
  let answerVectors=0,mastered=0,totalOnlyRejected=0;
  for(let x=0;x<4**7;x++){
    const choices=Array.from({length:7},(_,i)=>Math.floor(x/4**i)%4);
    const k=[1,3,2,0,1,1,2],correct=choices.filter((v,i)=>v===k[i]).length;
    const target=correct>=6&&choices[5]===1&&choices[6]===2;
    const o=scoreTransfer(choices);assert(o.complete&&o.total===correct&&o.mastered===target,'practice scoring mismatch');
    if(o.mastered)mastered++;if(correct>=6&&!o.mastered)totalOnlyRejected++;answerVectors++;
  }
  check('16 mastered vectors; six total-only false passes prevented',answerVectors===16384&&mastered===16&&totalOnlyRejected===6);
  const invalid=[null,undefined,'1234567',{},[],new Array(7),[1,3,2,0,1,1],[1,3,2,0,1,1,2,3],[1,3,2,0,1,1,-1],[1,3,2,0,1,1,4],[1,3,2,0,1,1,2.5],[1,3,2,0,1,1,'2'],[1,3,2,0,1,1,NaN],[1,3,2,0,1,1,Infinity]];
  for(const x of invalid){const o=scoreTransfer(x);assert(!o.complete&&!o.mastered&&o.score===null,'invalid practice graded')}
  check('invalid practice forms fail closed',invalid.length===14);
  const badRubrics=[null,[],new Array(5),[2,2,2,2],[2,2,2,2,2,2],[2,2,2,-1,2],[2,2,2,3,2],[2,2,2,'2',2]];
  for(const x of badRubrics){const o=scoreCapstone(x);assert(!o.complete&&!o.mastered&&o.total===null,'invalid rubric graded')}
  let rubricVectors=0,rubricMastered=0,rubricFalse=0;for(let x=0;x<3**5;x++){const scores=Array.from({length:5},(_,i)=>Math.floor(x/3**i)%3);const t=scores.reduce((a,b)=>a+b,0),goal=t>=8&&scores[3]===2,z=scoreCapstone(scores);assert(z.complete&&z.total===t&&z.mastered===goal,'rubric scoring mismatch');rubricVectors++;if(z.mastered)rubricMastered++;if(t>=8&&!z.mastered)rubricFalse++}
  check('all 243 rubric vectors match critical rule, eight invalid forms rejected',rubricVectors===243&&badRubrics.length===8&&rubricMastered>0&&rubricFalse>0);
  // Static UI contract, not browser/keyboard/audio execution.
  const idMatches=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);const htmlIds=new Set(idMatches);
  const needed=['shape','trial','selectTrial','paper','gap','placement','discard','begin','add','record','reference','reset','status','ledger','placed','diagramText','read','stop','voiceStatus','transcript','results','tokens','model','deck','progress'];
  check('all required UI elements unique and present',htmlIds.size===idMatches.length&&needed.every(i=>htmlIds.has(i)));
  check('every selection has a native label and initial disabled guard',['shape','trial','paper','gap','placement'].every(i=>html.includes('for="'+i+'"')&&html.includes('id="'+i+'" disabled')));
  check('text fallback and all six fixed values present',html.includes('Text-only equivalent')&&trials.every(([shape,t,value])=>html.includes('<td>'+(shape==='flat'?'Flat':'Folded')+'</td><td>'+t+'</td><td>'+value+'</td>'))&&html.includes('id="transcript"'));
  check('native controls, no drag-only handler, no external assets or storage/telemetry calls',html.includes('min-height:44px')&&html.includes('prefers-reduced-motion')&&html.includes('aria-live="polite"')&&!/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|WebSocket)\s*[\(.]/.test(html)&&!/<(?:iframe|script|img|link)[^>]+(?:src|href)="https?:/i.test(html)&&!/\b(?:dragstart|pointerdown|touchstart)\b/.test(html));
  check('comparison placeholders disabled after selection', ['paper','gap','placement'].every(id=>new RegExp('id="'+id+'" disabled><option value="" disabled>').test(html)));
  check('disabled focused controls receive an explicit next-focus target in source',html.includes('const before=document.activeElement')&&html.includes('if(r.ok&&before?.disabled)')&&html.includes('by(next).focus()'));
  check('assessment not imported into room; local speech only, no autoplay',!html.includes('assessment.mjs')&&html.includes("v.localService===true")&&html.includes("by('read').addEventListener('click'")&&html.includes('not inside this replay workspace'));
  return {namedChecks:expect,trialOrderPermutations:permutations,partialReportsBlocked:partialBlocks,referenceConfigurations:available,alternativeConfigurationsBlocked:blockedConfigs,practiceVectors:answerVectors,practiceMasteredVectors:mastered,practiceTotalOnlyFalsePassesPrevented:totalOnlyRejected,invalidPracticeFormsRejected:invalid.length,rubricVectors,rubricMasteredVectors:rubricMastered,rubricTotalOnlyFalsePassesPrevented:rubricFalse,invalidRubricFormsRejected:badRubrics.length};
}

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const lesson=JSON.parse(read('./lesson.json')),html=read('./lab.html');
const src=readFileSync(new URL('../../subjects/youth.md',import.meta.url));
const blob=createHash('sha1').update('blob '+src.length+'\0').update(src).digest('hex');
assert.equal(blob,lesson.evidence.sourcePlanBlob,'original plan changed; review before using this handoff');
assert.match(src.toString('utf8'),/flat designs hold 4, 5 and 6 counters\. Three folded designs hold 8, 8 and 11/);
const code=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
assert.ok(code,'module body missing');
new Function(code.replace(/^import .*$/m,'')); // Syntax parsing only; no DOM execution.
const result=verify({createReplay,DATASET,PRACTICE_KEY,scoreTransfer,scoreCapstone,lesson,html});
assert.deepEqual(result,lesson.evidence.tests.counts);
console.log(JSON.stringify(result,null,2));
