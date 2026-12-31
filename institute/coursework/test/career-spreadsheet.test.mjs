import {test} from 'node:test';
import assert from 'node:assert/strict';
import {careerSpreadsheet as lesson,newSpreadsheetWork,spreadsheetStats,spreadsheetAction,spreadsheetHandoff,scoreCareerCheck,scoreCareerRubric} from '../web/career-spreadsheet.mjs';
import {directory} from '../catalog.mjs';
const perform=(state,type,value)=>{const result=spreadsheetAction(state,type,value);assert.equal(result.ok,true,result.message);return result.state;};
const copy=()=>perform(newSpreadsheetWork(),'copy');
const predicted=()=>perform(copy(),'predict',44);
const corrected=()=>perform(predicted(),'correct',{id:'B',count:11});
const sorted=()=>perform(corrected(),'sort','ascending');
test('existing plan-only course; original immutable records and numeric source check',()=>{
 const c=directory.find(x=>x.id===lesson.course);assert.equal(c.title,'Digital Files and Spreadsheets');assert.equal(c.existing,false);
 assert.equal(directory.length,67);assert.deepEqual(spreadsheetStats(lesson.original),{total:40,average:10});
 assert(Object.isFrozen(lesson.original));assert(lesson.original.every(Object.isFrozen));assert.equal(lesson.sections.length,4);
 assert.equal(lesson.questions.length,5);assert.equal(lesson.capstone.criteria.length,5);assert(lesson.sources.every(s=>s[1].startsWith('https://')));
});
test('working copy separate; sort moves complete records and preserves source',()=>{
 const c=copy(),src=JSON.stringify(lesson.original);assert.notEqual(c.rows,lesson.original);assert.notEqual(c.rows[0],lesson.original[0]);
 const a=perform(c,'sort','ascending'),d=perform(a,'sort','descending');
 assert.deepEqual(a.rows.map(r=>r.id),['D','B','A','C']);assert.deepEqual(d.rows.map(r=>r.id),['C','A','B','D']);
 for(const r of d.rows)assert.deepEqual(r,lesson.original.find(o=>r.id===o.id));
 assert.equal(JSON.stringify(lesson.original),src);assert.equal(spreadsheetHandoff(d),null);
});
test('missing, text, malformed, duplicate, sparse, non-finite and negative counts fail closed; real zero allowed',()=>{
 const cases=[null,undefined,'7',NaN,Infinity,-1,1.5,1000];
 for(const count of cases){const rows=copy().rows;rows[1].count=count;assert.equal(spreadsheetStats(rows),null);}
 const r=copy().rows;delete r[1];assert.equal(spreadsheetStats(r),null);
 const dup=copy().rows;dup[1]=dup[0];assert.equal(spreadsheetStats(dup),null);
 const changed=copy().rows;changed[1].item='Wrong';assert.equal(spreadsheetStats(changed),null);
 const zero=copy().rows;zero[1].count=0;assert.deepEqual(spreadsheetStats(zero),{total:33,average:8.25});
});
test('predict and correct only source-supported B; no premature gate, original unchanged',()=>{
 const c=copy();assert.equal(spreadsheetAction(c,'correct',{id:'B',count:11}).ok,false);
 for(const v of [NaN,null,'44',-1,44.3,1000])assert.equal(spreadsheetAction(c,'predict',v).ok,false);
 const p=predicted();for(const v of [{id:'A',count:11},{id:'B',count:10},{id:'B',count:'11'}]){const r=spreadsheetAction(p,'correct',v);assert.equal(r.ok,false);assert.equal(r.state,p);}
 const r=corrected();assert.deepEqual(spreadsheetStats(r.rows),{total:44,average:11});assert.equal(r.rows[1].count,11);assert.equal(lesson.original[1].count,7);
 assert.equal(spreadsheetAction(r,'verify',{total:44,average:11}).ok,false);assert.equal(spreadsheetHandoff(r),null);
});
test('both directions verify only exact correct totals and associations, even unchanged checksum fails corrupted data',()=>{
 for(const direction of ['ascending','descending']){
  const s=perform(corrected(),'sort',direction);assert.deepEqual(s.rows.map(r=>r.id),direction==='ascending'?['D','B','A','C']:['C','A','B','D']);
  for(const v of [{total:40,average:10},{total:44,average:10},{total:'44',average:11}])assert.equal(spreadsheetAction(s,'verify',v).ok,false);
  const a=perform(s,'verify',{total:44,average:11});assert.match(spreadsheetHandoff(a),/44; average 11/);assert.match(spreadsheetHandoff(a),new RegExp(direction));
 }
 const s=sorted();const bad={...s,rows:s.rows.map(r=>({...r}))};
 [bad.rows[0].count,bad.rows[1].count]=[bad.rows[1].count,bad.rows[0].count];assert.deepEqual(spreadsheetStats(bad.rows),{total:44,average:11});
 assert.equal(spreadsheetAction(bad,'verify',{total:44,average:11}).ok,false);
 assert.equal(spreadsheetHandoff({...bad,stage:'verified',verified:true}),null);
 const unsorted={...s,rows:[...s.rows].reverse()};assert.equal(spreadsheetAction(unsorted,'verify',{total:44,average:11}).ok,false);
});
test('all 1024 formative vectors: four of five plus both critical; invalid and sparse rejected',()=>{
 const keys=[1,2,3,0,1];assert.deepEqual(lesson.questions.map(q=>q.a),keys);
 for(let code=0;code<1024;code++){let n=code;const a=keys.map(()=>{const x=n%4;n=Math.floor(n/4);return x;});const hits=a.filter((x,i)=>x===keys[i]).length;const r=scoreCareerCheck(a);assert.equal(r.correct,hits);assert.equal(r.mastered,hits>=4&&a[2]===3&&a[4]===1);}
 for(const a of [null,[],[1,2,3,0,null],[1,2,3,0,4],[1,2,3,0,'1'],[1,2,,0,1]])assert.equal(scoreCareerCheck(a),null);
});
test('all 243 rubric vectors: eight points plus critical criteria; malformed rejected',()=>{
 for(let code=0;code<243;code++){let n=code;const a=Array.from({length:5},()=>{const x=n%3;n=Math.floor(n/3);return x;});const total=a.reduce((x,y)=>x+y,0);assert.deepEqual(scoreCareerRubric(a),{total,target:total>=8&&a[1]===2&&a[3]===2});}
 for(const a of [null,[],[2,2,2,2,'2'],[2,2,,2,2],[2,2,2,2,3]])assert.equal(scoreCareerRubric(a),null);
});
