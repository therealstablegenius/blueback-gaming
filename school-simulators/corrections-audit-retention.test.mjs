import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './corrections/accountability-core.js';

const milestone=['toReview','packetDocked','inspect','returnPacket','packetDocked','repair','toReview','packetDocked','inspect','sendSummary','summaryDocked','ack','record'];
const completeMilestone=['toReview','packetDocked','inspect','sendSummary','summaryDocked','ack','record'];
const controls=new Set(['pause','resume']);
const semantic=s=>s.events.filter(e=>!controls.has(e.action));
function transfer(s,action,churn){
  assert(C.act(s,action));
  for(let n=0;n<churn;n++){
    assert(C.act(s,'pause'));
    assert.equal(C.tick(s),false);
    assert(C.act(s,'resume'));
  }
  for(let t=0;t<C.MODEL.ticksPerMove;t++)assert(C.tick(s));
}
function exercise(scenario,churn){
  const s=C.create(scenario);
  transfer(s,'toReview',churn);
  assert(C.act(s,'inspect'));
  if(scenario==='missing'){
    transfer(s,'returnPacket',churn);assert(C.act(s,'repair'));transfer(s,'toReview',churn);assert(C.act(s,'inspect'));
  }
  transfer(s,'sendSummary',churn);
  assert(C.act(s,'ack'));assert(C.act(s,'record'));return s;
}
for(const scenario of ['missing','complete'])test(scenario+' critical receipt trace survives bounded control chatter',()=>{
  const clean=exercise(scenario,0), transfers=scenario==='missing'?4:2;
  const expected= scenario==='missing'?milestone:completeMilestone;
  for(const churn of [0,1,15,31,32,33,63,64,65,100,1000]){
    const s=exercise(scenario,churn),r=C.report(s);
    assert.deepEqual(semantic(s).map(x=>x.action),expected);
    assert.deepEqual(semantic(s),clean.events);
    assert.equal(r.fixedTicks,transfers*120);
    assert.equal(r.events.length,Math.min(C.MODEL.logLimit,expected.length+transfers*2*churn));
    assert.equal(r.droppedEvents,expected.length+transfers*churn*2-r.events.length);
    assert.ok(r.events.every((e,i)=>!i||e.tick>=r.events[i-1].tick));
    assert.deepEqual(r,C.report(exercise(scenario,churn)));
    assert.equal(r.privateRecordRemainedAtReview,true);
  }
});
test('invalid or incomplete outcomes cannot create a verified export',()=>{
  const s=C.create();transfer(s,'toReview',1000);
  assert.equal(C.act(s,'record'),false);assert.equal(C.report(s),null);
  assert.equal(C.act(s,'sendSummary'),false);assert(C.act(s,'inspect'));
  assert.equal(C.act(s,'record'),false);assert.equal(C.report(s),null);
});
