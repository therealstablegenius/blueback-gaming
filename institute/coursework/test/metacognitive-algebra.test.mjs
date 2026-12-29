import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,cpSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {courses,directory} from '../catalog.mjs';
import {publicPractice} from '../public-practice.mjs';
import {buildCampus} from '../build.mjs';
import {algebraPractice,scoreAlgebraPractice,scoreAlgebraCapstone} from '../web/metacognitive-algebra.mjs';

const keys={A:[2,0,3,1,2,0], B:[1,3,0,2,1,3]};
test('existing plan-only XCR-201 identity, original course and all five starter items preserved',()=>{
 assert.equal(algebraPractice.course,'XCR-201');
 assert(directory.some(c=>c.id==='XCR-201'&&c.track==='extra'&&!c.existing));
 assert.equal(directory.length,67);assert.equal(Object.values(publicPractice).flat().length,335);
 assert(Object.values(publicPractice).every(bank=>bank.length===5));
 const old=new Set([...Object.values(publicPractice).flat(),...courses.flatMap(c=>c.questions)].map(q=>q.q));
 const ids=new Set(),questions=new Set();
 for(const [form,items] of Object.entries(algebraPractice.forms)){
  assert.deepEqual(items.map(i=>i.a),keys[form]);assert.deepEqual(items.map(i=>i.objective),[1,2,3,4,5,6]);assert.deepEqual(items.filter(i=>i.critical).map(i=>i.objective),[1,5]);
  for(const item of items){assert(!ids.has(item.id));ids.add(item.id);assert(!questions.has(item.q)&&!old.has(item.q));questions.add(item.q);assert.equal(new Set(item.choices).size,4);assert(item.why.length>30);}
 }
 assert.equal(questions.size,12);assert.equal(algebraPractice.outcomes.length,6);
});
test('both forms exhaustive scoring and same-attempt critical mastery, no mixing',()=>{
 for(const [form,expectedKeys] of Object.entries(keys)){
  let mastery=0;
  for(let code=0;code<4**6;code++){
   const answers=Array.from({length:6},(_,i)=>Math.floor(code/4**i)%4);
   const correct=answers.filter((a,i)=>a===expectedKeys[i]).length;
   const critical=answers[0]===expectedKeys[0]&&answers[4]===expectedKeys[4];
   const result=scoreAlgebraPractice(form,answers);
   assert.equal(result.correct,correct);assert.equal(result.critical,critical);assert.equal(result.mastered,correct>=5&&critical);assert.equal(result.prediction,null);assert.equal(result.gap,null);mastery+=Number(result.mastered);
  }
  assert.equal(mastery,13);
  for(let prediction=0;prediction<=6;prediction++)assert.equal(scoreAlgebraPractice(form,expectedKeys,prediction).gap,prediction-6);
 }
});
test('invalid answer, prediction, form and sparse inputs cannot score; valid skipped prediction works',()=>{
 const k=keys.A;
 for(const a of [null,[],Array(6),[...k,0],k.map((x,i)=>i===0?null:x),k.map((x,i)=>i===0?'2':x),k.map((x,i)=>i===0?Infinity:x),k.map((x,i)=>i===0?4:x)])assert.equal(scoreAlgebraPractice('A',a),null);
 for(const p of ['',-1,7,NaN,'6',1.5,Infinity])assert.equal(scoreAlgebraPractice('A',k,p),null);
 for(const f of [null,'C','toString','__proto__'])assert.equal(scoreAlgebraPractice(f,k),null);
 assert.equal(scoreAlgebraPractice('A',k,null).mastered,true);
});
test('capstone five criteria and critical rubric exhaustive gate',()=>{
 let pass=0;
 for(let n=0;n<3**5;n++){const r=Array.from({length:5},(_,i)=>Math.floor(n/3**i)%3);const total=r.reduce((s,v)=>s+v,0);const expected=total>=8&&r[1]===2&&r[3]===2;assert.deepEqual(scoreAlgebraCapstone(r),{total,target:expected});pass+=Number(expected);}
 assert.equal(pass,10);
 for(const a of [null,[],Array(5),[2,2,2,2,3],[2,2,'2',2,2],[2,2,null,2,2]])assert.equal(scoreAlgebraCapstone(a),null);
});
test('campus build includes exact public-only optional module, not private question keys or endpoints',t=>{
 const out=mkdtempSync(join(tmpdir(),'algebra-campus-'));t.after(()=>rmSync(out,{recursive:true,force:true}));mkdirSync(join(out,'casino-floor'));
 cpSync(new URL('../../../axiom0-casino/floor/practice.html',import.meta.url),join(out,'casino-floor','practice.html'));
 buildCampus(out);buildCampus(out);
 const module=readFileSync(new URL('../web/metacognitive-algebra.mjs',import.meta.url),'utf8');
 assert.equal(existsSync(join(out,'bu-algebra-practice.js')),false);
 assert.doesNotMatch(module,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|api\//);
 const bundle=readFileSync(join(out,'bu-campus.js'),'utf8');
 assert(bundle.includes(module));assert.doesNotMatch(bundle,/import\('\.\/bu-algebra-practice\.js'\)/);assert.match(bundle,/if\(kind==='algebra-practice'\)return algebraResult/);
 const publicData=JSON.parse(bundle.split('\n')[0].slice('const catalog = '.length,-1));
 assert.deepEqual(publicData.publicPractice,publicPractice);assert.deepEqual(publicData.directory,directory);
 for(const c of courses)for(const q of c.questions)assert(!module.includes(q.q));
});
