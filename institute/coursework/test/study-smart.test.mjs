import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {directory,courses} from '../catalog.mjs';
import {publicPractice} from '../public-practice.mjs';
import {buildCampus} from '../build.mjs';
import {studySmartPractice,scoreStudySmart,scoreStudySmartRubric} from '../web/study-smart.mjs';
const keys={A:[1,3,0,2,1,3],B:[0,2,1,3,0,2]};
test('one existing course, 67 starter banks preserved and 12 new aligned original formative items',()=>{
 assert.equal(studySmartPractice.id,'BBU-ASMT-004-YTH-201');assert(directory.some(c=>c.id==='YTH-201'&&c.existing&&c.track==='youth'));
 assert.equal(directory.length,67);assert.equal(Object.values(publicPractice).flat().length,335);assert(Object.values(publicPractice).every(b=>b.length===5));
 assert.equal(studySmartPractice.outcomes.length,6);
 const existing=new Set([...Object.values(publicPractice).flat(),...courses.flatMap(c=>c.questions)].map(q=>q.q)),ids=new Set(),stems=new Set();
 for(const [form,items] of Object.entries(studySmartPractice.forms)){
  assert.deepEqual(items.map(i=>i.a),keys[form]);assert.deepEqual(items.map(i=>i.objective),[1,2,3,4,5,6]);assert.deepEqual(items.filter(i=>i.critical).map(i=>i.objective),[1,5]);
  for(const item of items){assert(!ids.has(item.id));ids.add(item.id);assert(!stems.has(item.q)&&!existing.has(item.q));stems.add(item.q);assert.equal(item.choices.length,4);assert.equal(new Set(item.choices).size,4);assert(item.why.length>30);}
 }
 assert.equal(ids.size,12);assert.equal(stems.size,12);
});
test('both forms exhaustive 8192 response vectors, same-attempt critical gate, correct calibration for every optional prediction',()=>{
 for(const [form,k] of Object.entries(keys)){
  let mastered=0;
  for(let code=0;code<4**6;code++){
   const a=k.map((_,i)=>Math.floor(code/4**i)%4),correct=a.filter((v,i)=>v===k[i]).length,critical=a[0]===k[0]&&a[4]===k[4],gate=correct>=5&&critical;
   const r=scoreStudySmart(form,a);assert.equal(r.correct,correct);assert.equal(r.critical,critical);assert.equal(r.mastered,gate);assert.equal(r.prediction,null);assert.equal(r.gap,null);assert.equal(r.absoluteGap,null);
   for(let p=0;p<=6;p++){const s=scoreStudySmart(form,a,p);assert.equal(s.gap,p-correct);assert.equal(s.absoluteGap,Math.abs(p-correct));assert.equal(s.mastered,gate);}
   mastered+=Number(r.mastered);
  }
  assert.equal(mastered,13);
 }
});
test('malformed, incomplete and sparse responses, invalid forms and predictions fail closed',()=>{
 const a=keys.A;
 for(const input of [null,[],Array(6),[...a,0],a.map((x,i)=>i===0?null:x),a.map((x,i)=>i===0?'1':x),a.map((x,i)=>i===0?4:x),a.map((x,i)=>i===0?Infinity:x),a.map((x,i)=>i===0?NaN:x),a.map((x,i)=>i===0?-1:x)])assert.equal(scoreStudySmart('A',input),null);
 for(const prediction of [-1,7,NaN,Infinity,'6','',2.5])assert.equal(scoreStudySmart('A',a,prediction),null);
 for(const form of [null,'','C','constructor','__proto__','toString'])assert.equal(scoreStudySmart(form,a),null);
 assert.equal(scoreStudySmart('A',a,null).mastered,true);
});
test('all 243 five-criterion self-rubric vectors and sparse/invalid input',()=>{
 let passed=0;for(let n=0;n<3**5;n++){const ratings=Array.from({length:5},(_,i)=>Math.floor(n/3**i)%3),total=ratings.reduce((s,v)=>s+v,0),target=total>=8&&ratings[1]===2&&ratings[3]===2;assert.deepEqual(scoreStudySmartRubric(ratings),{total,target});passed+=Number(target);}
 assert.equal(passed,10);
 for(const a of [null,[],Array(5),[2,2,2,2,3],[2,2,'2',2,2],[2,2,null,2,2],[2,2,2,2,2,2]])assert.equal(scoreStudySmartRubric(a),null);
});
test('actual build embeds public formative modules, preserves allowlisted files, excludes private bank and new network/storage APIs',t=>{
 const out=mkdtempSync(join(tmpdir(),'bu-study-smart-test-'));t.after(()=>rmSync(out,{recursive:true,force:true}));mkdirSync(join(out,'casino-floor'));copyFileSync(new URL('../../../axiom0-casino/floor/practice.html',import.meta.url),join(out,'casino-floor','practice.html'));
 buildCampus(out);buildCampus(out);
 const bundle=readFileSync(join(out,'bu-campus.js'),'utf8'),modules=['study-smart.mjs','study-smart-view.js'];
 for(const file of modules){const s=readFileSync(new URL('../web/'+file,import.meta.url),'utf8');assert(bundle.includes(s));assert.doesNotMatch(s,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|api\//);}
 assert.deepEqual(readdirSync(out).sort(),['bu-campus.css','bu-campus.js','bu-course-list.js','bu-study-pass.js','bu-study-view.js','casino-floor','university-directory.html'].sort());
 const data=JSON.parse(bundle.split('\n')[0].slice('const catalog = '.length,-1));assert.deepEqual(data.publicPractice,publicPractice);assert.deepEqual(data.directory,directory);
 for(const c of courses)for(const q of c.questions)assert(!bundle.includes(JSON.stringify(q.q).slice(1,-1)),q.q);
 assert.match(bundle,/event\.stopPropagation\(\);handler/);assert.match(bundle,/leaveBridge\(\);leaveStudySmart\(\);/);
});
