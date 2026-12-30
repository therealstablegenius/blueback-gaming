import test from 'node:test';import assert from 'node:assert/strict';
import * as C from './metacognition/evidence-core.js';
function go(s,a){assert.equal(C.act(s,a),true,a)}
function move(s){let n=0;while(s.target!==null){assert(C.tick(s));assert(++n<=150);if(s.seated)assert(s.gap>=C.MODEL[s.seated]);}return n}
function settle(s){
 for(let i=0;i<C.MODEL.dwellTicks;i++){assert(!C.allowed(s,'read'));assert(C.tick(s));}
 assert(C.allowed(s,'read'));assert(!C.tick(s));
}
function readings(s){for(let i=0;i<3;i++){settle(s);go(s,'read')}}
function series(s){go(s,'insert');go(s,'close');const close=move(s);readings(s);assert(!C.act(s,'read'));go(s,'open');assert.equal(move(s),close);go(s,'remove');go(s,'accept')}
test('wrong order cannot capture or export',()=>{const s=C.create();for(const a of ['close','read','open','remove','accept','resume','pause','__proto__'])assert(!C.act(s,a));assert.equal(C.outcome(s),null);assert.equal(s.tick,0)});
test('exact contact and no interpenetration',()=>{const s=C.create();go(s,'insert');go(s,'close');assert(!C.act(s,'read'));assert.equal(move(s),50);assert.equal(s.gap,1000);settle(s)});
test('pause and resume preserve exact tick and gap',()=>{const s=C.create();go(s,'insert');go(s,'close');C.tick(s);go(s,'pause');const snapshot=JSON.stringify(s);for(let i=0;i<500;i++)assert(!C.tick(s));assert.equal(JSON.stringify(s),snapshot);go(s,'resume');assert.equal(move(s),49);assert.equal(s.tick,50)});
test('bias measured and offset established before independent check',()=>{const s=C.create();series(s);assert.equal(s.offset,120);assert.equal(s.stage,'check');assert(!s.verified);assert.equal(s.seated,null);assert.equal(C.outcome(s),null);assert.deepEqual(C.summary(s,'reference'),{count:3,rawMean:1120,spread:20,corrected:null});series(s);assert(s.verified);assert.equal(C.summary(s,'check').corrected,1000)});
test('changed bias forces re-calibration instead of passing invalid verification',()=>{const s=C.create();series(s);s.bias=160;series(s);assert.equal(s.stage,'reference');assert(!s.verified);assert.equal(s.offset,null);assert.equal(C.outcome(s),null);series(s);series(s);assert.equal(s.offset,160);assert(s.verified)});
test('five stages deterministic replay and exact sample values',()=>{const a=C.create(),b=C.create();for(let i=0;i<5;i++){series(a);series(b)}assert.deepEqual(a,b);assert.equal(a.tick,680);const data=C.outcome(a);assert.equal(data.samples.A.corrected,800);assert.equal(data.samples.B.corrected,1200);assert.equal(data.verification.corrected,1000);assert.equal(data.offset,120);assert(a.complete);assert(!C.act(a,'read'))});
test('no-bias control case',()=>{const s=C.create(false);for(let i=0;i<5;i++)series(s);assert.equal(C.outcome(s).offset,0);assert.equal(C.outcome(s).samples.A.corrected,800)});
test('allowlisted local outcome excludes unrelated identifiers and bounds events',()=>{const s=C.create();for(let i=0;i<5;i++)series(s);s.student='not exported';s.events[0].student='not exported';assert(!JSON.stringify(C.outcome(s)).includes('student'));const f=C.create();for(let i=0;i<10;i++){series(f);f.bias+=40;series(f)}assert.equal(f.events.length,64);assert(f.dropped>0);assert.equal(C.outcome(f),null)});

test('no export after B; final reference must physically reseat',()=>{
 const s=C.create();for(let i=0;i<4;i++)series(s);
 assert.equal(s.stage,'final');assert(s.verified);assert(!s.finalVerified);assert(!s.complete);assert.equal(C.outcome(s),null);
 assert.equal(s.tick,544);go(s,'insert');assert.equal(s.seated,'reference');
 go(s,'close');assert(!C.act(s,'read'));assert.equal(move(s),50);assert.equal(s.gap,1000);
 readings(s);assert(!C.act(s,'accept'));go(s,'open');assert.equal(move(s),50);go(s,'remove');go(s,'accept');
 assert(s.complete);assert(s.finalVerified);assert.equal(C.outcome(s).schema,'blueback-fictional-gauge-v2');assert.equal(C.outcome(s).finalVerification.corrected,1000);
});
test('one-shot post-precheck drift is physically found, rejects entire batch and permits recovery',()=>{
 const s=C.create('drift');series(s);series(s);assert.equal(s.offset,120);assert.equal(s.bias,180);assert(s.driftApplied);
 series(s);series(s);assert.equal(C.summary(s,'A').corrected,860);assert.equal(C.summary(s,'B').corrected,1260);assert.equal(C.outcome(s),null);
 series(s);assert.equal(s.stage,'reference');assert(!s.verified);assert(!s.finalVerified);assert(!s.complete);assert.equal(s.offset,null);
 assert.deepEqual(s.series,{reference:[],check:[],A:[],B:[],final:[]});assert.equal(s.rejectedBatches,1);
 assert.deepEqual(s.lastFailure,{stage:'final',residual:60,tick:680,discardedSamples:6});assert.equal(C.outcome(s),null);
 for(let i=0;i<5;i++)series(s);const data=C.outcome(s);assert.equal(data.offset,180);assert.equal(data.ticks,1360);
 assert.equal(data.samples.A.corrected,800);assert.equal(data.samples.B.corrected,1200);assert.equal(data.finalVerification.corrected,1000);assert.equal(data.rejectedBatches,1);
});
test('externally injected persistent bias after preliminary check cannot export incorrect batch',()=>{
 const s=C.create();series(s);series(s);s.bias+=160;series(s);series(s);assert.equal(C.summary(s,'A').corrected,960);assert.equal(C.summary(s,'B').corrected,1360);assert.equal(C.outcome(s),null);
 series(s);assert.equal(s.lastFailure.residual,160);assert.equal(C.outcome(s),null);
});
test('final threshold is inclusive at both signed tolerance limits and fails one milli-unit beyond',()=>{
 for(const residual of [-21,-20,0,20,21]){const s=C.create();for(let i=0;i<4;i++)series(s);s.bias+=residual;series(s);
 assert.equal(s.complete,Math.abs(residual)<=C.MODEL.tolerance);
 if(s.complete)assert.equal(C.outcome(s).finalVerification.corrected,1000+residual);
 else{assert.equal(s.lastFailure.residual,residual);assert.equal(C.outcome(s),null);}}
});
test('final motion pause cannot grant reading or export until actual contact',()=>{
 const s=C.create();for(let i=0;i<4;i++)series(s);go(s,'insert');go(s,'close');C.tick(s);go(s,'pause');
 const snapshot=JSON.stringify(s);assert(!C.act(s,'read'));assert(!C.act(s,'accept'));assert.equal(C.outcome(s),null);
 for(let i=0;i<120;i++)assert(!C.tick(s));assert.equal(JSON.stringify(s),snapshot);go(s,'resume');assert.equal(move(s),49);settle(s);
});
test('export re-evaluates final residual instead of trusting complete flags',()=>{
 const s=C.create();for(let i=0;i<5;i++)series(s);assert(C.outcome(s));s.series.final[0]+=100;assert.equal(C.outcome(s),null);
 s.series.final[0]-=100;s.series.A[0]=NaN;assert.equal(C.outcome(s),null);
});
test('drift run is deterministic with bounded evidence and no additional identifier leakage',()=>{
 const a=C.create('drift'),b=C.create('drift');for(let i=0;i<10;i++){series(a);series(b)}assert.deepEqual(a,b);
 a.lastFailure={...a.lastFailure,student:'private'};assert(!JSON.stringify(C.outcome(a)).includes('student'));assert(a.events.length<=64);
});
