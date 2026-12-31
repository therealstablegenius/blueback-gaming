import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createLifePilot } from './lifecycle.mjs';
import { createCalendarSession,restoreCalendarSession } from './decision-checkpoint.mjs';
import { reviewTwoCalendarCandidates } from './candidate-review.mjs';
import { loadKcSources,pilotFromKc,freeSlotsFor } from './kc-fixture.mjs';

const p=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}]);
const availability=[{residentId:0,freeSlots:[360,480,600]},{residentId:500,freeSlots:[360,480,600]}];
const options=(extra={})=>({worldId:'sim-review',day:5,minute:100,availability,consent:true,...extra});
const make=(extra={})=>createCalendarSession(p,options({minute:0,...extra}));
const save=s=>s.exportCheckpoint({consent:true});
const resume=(checkpoint,minute)=>restoreCalendarSession(p,checkpoint,options({minute})).session;
const act=(s,id,action,extra={})=>{
  const r=s.apply({worldId:s.worldId,day:s.day,residentId:id,
    expectedRevision:s.read(id).revision,minute:s.minute(),action,...extra});
  assert.equal(r.ok,true,r.reason);return r.event;
};
const review=(prior,a,b,extra={})=>reviewTwoCalendarCandidates(p,prior,a,b,options(extra));
const held=(result,stage,reason)=>{
  assert.deepEqual(result,{kind:'fictional-two-candidate-review',status:'hold',stage,reason});
  assert.ok(Object.isFrozen(result));
};
const metadata=(s,count,minute)=>assert.deepEqual(s,{decisionCount:count,minute});

test('linear candidates are classified in both input orders, without adopting either',()=>{
  const s=make(),prior=save(s);
  act(s,0,'accept',{minute:10});const a=save(s);
  act(s,500,'accept',{minute:20});const b=save(s);
  const result=review(prior,a,b),reverse=review(prior,b,a);
  assert.equal(result.status,'review-only');assert.equal(result.relation,'a-prefix-of-b');
  assert.equal(reverse.relation,'b-prefix-of-a');
  metadata(result.candidateA,1,10);metadata(result.candidateB,2,20);
  assert.deepEqual(reverse.candidateA,result.candidateB);
  assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.candidateA)&&Object.isFrozen(result.candidateB));
  assert.deepEqual(Object.keys(result).sort(),['candidateA','candidateB','kind','relation','status']);
  assert.equal(save(s),b);assert.deepEqual(review(prior,a,b),result);
});

test('equal semantic histories, including differently formatted JSON, are equivalent not winners',()=>{
  const s=make(),prior=save(s);
  act(s,0,'accept',{minute:10});const a=save(s),pretty=JSON.stringify(JSON.parse(a),null,2);
  const r=review(prior,a,pretty);
  assert.equal(r.relation,'equivalent');metadata(r.candidateA,1,10);metadata(r.candidateB,1,10);
  assert.equal(review(prior,prior,prior).relation,'equivalent');
});

test('same revision identity with discordant action is a pair fork even if both extend the prior',()=>{
  const s=make(),prior=save(s),a=resume(prior,10),b=resume(prior,10);
  assert.equal(act(a,0,'accept').id,act(b,0,'decline').id);
  held(review(prior,save(a),save(b)),'candidate-pair','history-fork');
  held(review(prior,save(b),save(a)),'candidate-pair','history-fork');
});

test('disjoint resident edits are held, not silently merged or sorted into a new history',()=>{
  const prior=save(make()),a=resume(prior,10),b=resume(prior,10);
  act(a,0,'accept');act(b,500,'accept');
  held(review(prior,save(a),save(b)),'candidate-pair','history-fork');
});

test('idle-only progress is directional; appended decision before prior candidate idle time is held',()=>{
  const prior=save(make()),a=resume(prior,40);
  const b=resume(prior,60);
  assert.equal(review(prior,save(a),save(b)).relation,'a-prefix-of-b');
  const c=resume(prior,20);act(c,0,'accept');
  const advanced=save(resume(save(c),70));
  held(review(prior,save(a),advanced),'candidate-pair','decision-before-prior-clock');
  held(review(prior,advanced,save(a)),'candidate-pair','decision-before-prior-clock');
  const correct=resume(save(a),40);act(correct,0,'accept');
  assert.equal(review(prior,save(a),save(correct)).relation,'a-prefix-of-b');
  held(review(prior,save(a),save(c)),'candidate-pair','clock-reversed');
});

test('one stale candidate, even alongside a valid extension, holds the entire review',()=>{
  const s=make(),initial=save(s);
  act(s,0,'accept',{minute:10});const prior=save(s);
  act(s,500,'accept',{minute:20});const good=save(s);
  held(review(prior,good,initial),'prior-to-b','clock-reversed');
  held(review(prior,initial,good),'prior-to-a','clock-reversed');
  const missing=save(resume(initial,100));
  held(review(prior,good,missing),'prior-to-b','history-truncated');
});

test('fresh advisory-slot changes hold both proposals; reordered identical slots remain valid',()=>{
  const s=make(),prior=save(s);
  act(s,0,'accept',{minute:10});const a=save(s);
  const fresh=[{residentId:0,freeSlots:[480,600]},availability[1]];
  held(review(prior,a,a,{availability:fresh}),'prior-to-a','availability-changed');
  const other=make({availability:fresh});act(other,0,'accept',{minute:10});
  held(review(prior,a,save(other)),'prior-to-b','historical-basis-changed');
  const reordered=[...availability].reverse().map(r=>({...r,freeSlots:[...r.freeSlots].reverse()}));
  assert.equal(review(prior,a,a,{availability:reordered}).relation,'equivalent');
});

test('no consent, malformed/v1/oversized or mismatched scope produce no payload or partial acceptance',()=>{
  const prior=save(make()),s=resume(prior,10);act(s,0,'accept');const a=save(s);
  for(const consent of [undefined,false,1,'true'])assert.throws(()=>review(prior,a,a,{consent}),/opt-in/);
  for(const bad of ['private-test-string','null','é'.repeat(32769),p.exportCheckpoint(5,{consent:true}),
    JSON.stringify({...JSON.parse(a),worldId:'sim-other'}),JSON.stringify({...JSON.parse(a),decisions:[[0,4,10,0]]})]){
    held(review(prior,a,bad),'prior-to-b','invalid-checkpoint-or-scope');
    held(review(bad,a,a),'prior-to-a','invalid-checkpoint-or-scope');
  }
  held(review(prior,a,a,{minute:9}),'prior-to-a','invalid-checkpoint-or-scope');
  held(review(prior,a,a,{worldId:'sim-other'}),'prior-to-a','invalid-checkpoint-or-scope');
  held(review(prior,a,a,{day:6}),'prior-to-a','invalid-checkpoint-or-scope');
});

test('maximum synthetic 800-decision history comparison returns bounded metadata, not receipts',t=>{
  const pilot=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:40,freeSlots:[480]})));
  const slots=Array.from({length:34},(_,i)=>360+30*i);
  const opts=options({minute:0,availability:pilot.ids.map(residentId=>({residentId,freeSlots:slots}))});
  const session=createCalendarSession(pilot,opts),prior=save(session);
  let a;
  for(const id of pilot.ids){
    for(let i=0;i<6;i++)act(session,id,'reschedule',{startMinute:session.read(id).startMinute===360?390:360});
    act(session,id,'accept');
    if(id===pilot.ids.at(-1))a=save(session);
    act(session,id,'cancel');
  }
  const b=save(session),start=performance.now();
  const result=reviewTwoCalendarCandidates(pilot,prior,a,b,opts),elapsed=performance.now()-start;
  metadata(result.candidateA,799,0);metadata(result.candidateB,800,0);
  assert.equal(result.relation,'a-prefix-of-b');
  assert.ok(Buffer.byteLength(JSON.stringify(result))<256);
  assert.equal(save(session),b);
  t.diagnostic(`two checkpoints: ${Buffer.byteLength(a)}B/${Buffer.byteLength(b)}B; result=${Buffer.byteLength(JSON.stringify(result))}B; CPU=${elapsed.toFixed(2)}ms (not FPS)`);
});

test('existing canonical 100 KC IDs and original CitizenWorld unchanged by two-save review',async t=>{
  const kc=await loadKcSources(),pilot=pilotFromKc(kc),day=188;
  const world=new kc.mind.CitizenWorld(),before=JSON.stringify(world.toJSON());
  const opts=options({worldId:'sim-kc-pilot',day,minute:0,
    availability:pilot.ids.map(residentId=>({residentId,freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)}))});
  const s=createCalendarSession(pilot,opts),prior=save(s);
  let a,count=0;
  for(const row of s.snapshot())if(row.status==='proposed'){
    act(s,row.residentId,'accept');count++;
    if(count===50)a=save(s);
  }
  assert.equal(pilot.ids.length,100);assert.ok(a&&count>50);
  const b=save(s),result=reviewTwoCalendarCandidates(pilot,prior,a,b,opts);
  assert.equal(result.relation,'a-prefix-of-b');metadata(result.candidateA,50,0);
  metadata(result.candidateB,count,0);assert.equal(save(s),b);
  assert.equal(JSON.stringify(world.toJSON()),before);
  t.diagnostic(`existing fictional IDs=${pilot.ids.length}, accepts=${count}; no source world mutation`);
});
