import test from 'node:test';
import assert from 'node:assert/strict';
import {missions} from './doctor-academy/doctor-academy-data.js';
import {anatomyParts} from './doctor-academy/doctor-academy-model.js';
test('50 complete introductory mission records and unique stable IDs',()=>{
 assert.equal(missions.length,50);assert.equal(new Set(missions.map(m=>m.id)).size,50);
 for(const [i,m] of missions.entries()){assert.equal(m.id,'DA-'+String(i+1).padStart(2,'0'));for(const k of ['title','type','lesson','transcript','question','correct'])assert.ok(m[k].length>0,m.id+' '+k);assert.equal(new Set([m.correct,...m.distractors]).size,3);assert.equal(m.distractors.length,2);}
});
test('every mission has finite 3D geometry, multiple labeled structures and usable dimensions',()=>{
 for(const m of missions){const parts=anatomyParts(m.type);assert(parts.length>2,m.type);assert(new Set(parts.map(p=>p.label).filter(Boolean)).size>=2,m.type);for(const p of parts){for(const k of ['x','y','z'])assert(Number.isFinite(p[k]));assert.match(p.c,/^#[0-9a-f]{6}$/i);if(p.line){assert(p.w>0);assert(p.a.every(Number.isFinite)&&p.b.every(Number.isFinite));assert.notDeepEqual(p.a,p.b);}else for(const k of ['rx','ry','rz'])assert(p[k]>0&&Number.isFinite(p[k]));}}
});
test('hypothalamus is schematically superior to pituitary and both superior to thyroid',()=>{const p=anatomyParts('Endocrine');const y=n=>p.find(x=>x.label===n).y;assert(y('Hypothalamus')>y('Pituitary'));assert(y('Pituitary')>y('Thyroid'));});

import {circulationNodes,circulationParts,circulationTarget,circulationSnapshot,circulationMove} from './doctor-academy/doctor-academy-model.js';
import {circulationLesson,scoreCirculationPractice} from './doctor-academy/doctor-academy-data.js';
test('circulation route accepts only the next connected destination, conserved parcel and exchange states',()=>{
 const route=['ra','rv','lung','la','lv','body'];
 const oxygen=['poorer','poorer','richer','richer','richer','poorer'];
 assert.equal(circulationTarget,12);
 for(let step=0;step<=12;step++){
  const state=circulationSnapshot(step);assert.equal(state.node.id,route[step%6]);assert.equal(state.node.oxygen,oxygen[step%6]);assert.equal(state.tokenCount,1);assert.equal(state.loops,Math.floor(step/6));assert.equal(state.complete,step===12);
  for(const destination of [...route,'unknown',undefined,null]){
   const result=circulationMove(step,destination);
   const valid=step<12&&destination===route[(step+1)%6];
   assert.equal(result.accepted,valid);
   assert.equal(result.state.step,step+Number(valid));
   assert.equal(result.state.tokenCount,1);
  }
 }
 for(const step of [-1,13,1.5,NaN,Infinity,'1'])assert.throws(()=>circulationSnapshot(step),RangeError);
});
test('circulation mesh geometry finite, six distinct targets, no original anatomy replaced',()=>{
 const parts=circulationParts();assert.deepEqual(parts.filter(x=>x.label).map(x=>x.label),circulationNodes.map(n=>n.label));
 assert.equal(new Set(parts.filter(x=>x.label).map(x=>JSON.stringify([x.x,x.y,x.z]))).size,6);
 assert(parts.some(p=>p.line));assert.equal(parts.filter(p=>p.arrow).length,6);for(const p of parts){for(const k of ['x','y','z'])assert(Number.isFinite(p[k]));if(p.line){assert.notDeepEqual(p.a,p.b);assert(p.a.every(Number.isFinite)&&p.b.every(Number.isFinite));}else for(const k of ['rx','ry','rz'])assert(p[k]>0);}
 assert(anatomyParts('Heart').some(p=>p.label==='Aorta'));
});
test('7-question formative mastery is fail-closed and critical items required in same attempt',()=>{
 const keys=[2,0,3,1,2,0,3];assert.deepEqual(circulationLesson.items.map(x=>x.key),keys);
 assert.equal(circulationLesson.outcomes.length,5);assert.equal(circulationLesson.sources.length,4);
 let passed=0;
 for(let code=0;code<4**7;code++){const answers=Array.from({length:7},(_,i)=>Math.floor(code/4**i)%4);
  const correct=answers.filter((x,i)=>x===keys[i]).length;
  const expected=correct>=6&&answers[2]===keys[2]&&answers[3]===keys[3];
  const result=scoreCirculationPractice(answers);assert.equal(result.valid,true);assert.equal(result.correct,correct);assert.equal(result.mastered,expected);passed+=Number(result.mastered);
 }
 assert.equal(passed,16);
 for(const answers of [[],null,[...keys,1],keys.map((x,i)=>i===2?null:x),keys.map((x,i)=>i===2?4:x),Array(7),keys.map((x,i)=>i===2?'3':x)])assert.deepEqual(scoreCirculationPractice(answers),{valid:false,mastered:false,correct:0});
});
