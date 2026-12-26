import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
const roots=[process.env.BASE_DIR,process.env.CANDIDATE_DIR].filter(Boolean);
const modules=await Promise.all(roots.map(d=>import(pathToFileURL(path.resolve(d,'axiom0-casino/floor/bullet-train-core.js')))));
if(modules.length!==2)throw Error('Specify BASE_DIR and CANDIDATE_DIR');
const [B,A]=modules;
test('rules/trivia/audio/HTML unchanged byte-for-byte',()=>{
 for(const p of ['bullet-train-core.js','bullet-trivia-bank.js','bullet-quiz-voice.js','bullet-cab.js','bullet-train.html','bullet-train.css','bb-music.js','phone-hud.js']){
  assert.deepEqual(fs.readFileSync(path.join(roots[0],'axiom0-casino/floor',p)),fs.readFileSync(path.join(roots[1],'axiom0-casino/floor',p)));
 }
});
test('paired 3600 tick throttle/brake/quiz replay, fault and state equal',()=>{
 const result=mod=>{
  const tr=new mod.Train();let samples=[];
  for(let i=0;i<3600;i++){
   tr.step(.05,{throttle:i<1800?.8:.2,brake:i>=2600?.65:0,emergency:i>3400,curveK:1e-5});
   if(i===100||i===1000)tr.wrongAnswer();
   if(i===1300||i===2300)tr.rightAnswer();
   if(i%30===0)samples.push({...tr,fault:tr.fault()});
  }return samples;
 };
 assert.deepEqual(result(B),result(A));
 assert.equal(result(A).length,120);
});
test('1000 unique quiz IDs over full deterministic cycle, paired core curve/brake/fault checks',()=>{
 const replay=m=>{const seen=new Set(),ids=[];for(let i=0;i<m.QUESTIONS.length;i++)ids.push(m.nextRideQuestion(i,seen));assert.equal(seen.size,m.QUESTIONS.length);assert.equal(m.nextRideQuestion(m.QUESTIONS.length,seen),null);
 assert.equal(m.QUESTIONS.length,1000);const tr=new m.Train();tr.v=m.V_FATAL+1;assert.equal(tr.fault(),'overspeed');tr.v=0;tr.heat=100;assert.equal(tr.fault(),'heat');
 return {ids,curves:[0,.0001,.001].map(k=>[m.curveLimit(k),m.curveFatal(k)]),brakes:[0,50,100,200].map(v=>m.brakingDistance(v,0))};};
 assert.deepEqual(replay(B),replay(A));
});
