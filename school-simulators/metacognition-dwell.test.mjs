import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './metacognition/evidence-core.js';
const DELAY=12;
const stages=['reference','check','A','B','final'];
function action(s,a){assert.equal(C.act(s,a),true,a)}
function travel(s){while(s.target!==null){assert(C.tick(s));if(s.seated)assert(s.gap>=C.MODEL[s.seated]);}}
function contact(s){action(s,'insert');action(s,'close');travel(s);}
function read(s){for(let i=0;i<DELAY;i++){assert(!C.act(s,'read'));assert(C.tick(s));}action(s,'read');}
function cycle(s){contact(s);for(let i=0;i<3;i++)read(s);action(s,'open');travel(s);action(s,'remove');action(s,'accept');}
test('contact alone cannot capture; exact readiness after twelve distinct ticks per reading',()=>{
 const s=C.create(false);contact(s);assert.equal(s.tick,50);assert.equal(s.gap,1000);
 for(let i=0;i<3;i++){read(s);assert.equal(s.tick,50+DELAY*(i+1));assert(!C.act(s,'read'));assert.equal(s.gap,1000);}
 assert.deepEqual(s.sampleTicks.reference,[62,74,86]);assert.equal(C.summary(s,'reference').corrected,null);
 const before=JSON.stringify(s);for(let i=0;i<300;i++)assert(!C.tick(s));assert.equal(JSON.stringify(s),before);
});
test('opening before settled discards remaining dwell; new contact requires full interval',()=>{
 const s=C.create();contact(s);for(let i=0;i<5;i++)assert(C.tick(s));action(s,'open');travel(s);action(s,'remove');
 assert.equal(s.dwell,0);assert(!C.tick(s));contact(s);assert.equal(s.dwell,DELAY);read(s);
 assert.deepEqual(s.sampleTicks.reference,[167]);
});
test('paused close cannot spend dwell; final contact starts fresh',()=>{
 const s=C.create();action(s,'insert');action(s,'close');for(let i=0;i<5;i++)C.tick(s);
 action(s,'pause');for(let i=0;i<100;i++)assert(!C.tick(s));assert.equal(s.tick,5);assert(!C.act(s,'read'));
 action(s,'resume');travel(s);read(s);assert.deepEqual(s.sampleTicks.reference,[62]);
});
test('clean and drift runs preserve model values and export only valid distinct synthetic sample times',()=>{
 for(const mode of [false,'drift']){
  const s=C.create(mode);for(let i=0;i<(mode?10:5);i++)cycle(s);
  const out=C.outcome(s);assert(out);assert.equal(out.ticks,mode?1360:680);
  assert.deepEqual([out.samples.A.corrected,out.samples.B.corrected],[800,1200]);
  const arr=stages.flatMap(k=>out.sampleTiming.ticksByStage[k]);assert.equal(arr.length,15);
  for(let i=1;i<arr.length;i++)assert(arr[i]-arr[i-1]>=DELAY);
  assert.equal(out.sampleTiming.minimumDwellTicks,DELAY);
  // Copied allowlisted times, not a reference to mutable state.
  out.sampleTiming.ticksByStage.A[1]=0;assert(C.outcome(s));
  s.sampleTicks.A[1]=s.sampleTicks.A[0];assert.equal(C.outcome(s),null);
 }
});
test('failed reference discards all sample timestamps as well as sample values',()=>{
 const s=C.create('drift');for(let i=0;i<5;i++)cycle(s);assert.equal(s.stage,'reference');
 assert.deepEqual(stages.map(k=>s.sampleTicks[k]),[[],[],[],[],[]]);assert.equal(s.lastFailure.tick,680);assert.equal(C.outcome(s),null);
});
