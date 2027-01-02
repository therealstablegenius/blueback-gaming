import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifePilot } from './lifecycle.mjs';
import { createCalendarSession, restoreCalendarSession, MAX_DECISION_CHECKPOINT_BYTES } from './decision-checkpoint.mjs';
import { reviewCalendarResume, restartUncommittedCalendar } from './reconciliation.mjs';
import { loadKcSources, pilotFromKc, freeSlotsFor } from './kc-fixture.mjs';

const pilot=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}]);
const old=[{residentId:0,freeSlots:[360,480,600]},{residentId:500,freeSlots:[360,480,600]}];
const fresh=[{residentId:0,freeSlots:[540,600]},{residentId:500,freeSlots:[360,480,600]}];
const opts=(extra={})=>({worldId:'sim-test',day:5,minute:0,availability:old,consent:true,...extra});
const make=()=>createCalendarSession(pilot,opts());
const save=s=>s.exportCheckpoint({consent:true});
const cmd=(s,id,action,other={})=>({worldId:s.worldId,day:s.day,residentId:id,
  expectedRevision:s.read(id).revision,minute:s.minute(),action,...other});
const review=(raw,other={})=>reviewCalendarResume(pilot,raw,opts({availability:fresh,...other}));
const restart=(raw,other={})=>restartUncommittedCalendar(pilot,raw,opts({availability:fresh,confirmRestart:true,...other}));

test('unchanged review detaches all sessions and does not enable restart',()=>{
  const raw=save(make()), r=review(raw,{availability:old});
  assert.equal(r.kind,'unchanged');assert.deepEqual(r.rows,[]);
  assert.equal(r.canRestartUncommitted,false);assert.ok(!('session' in r));
  assert.equal(restart(raw,{availability:old,reviewed:r}).reason,'no-availability-change');
});

test('future conflict review is canonical, immutable, non-mutating and only lists future slots',()=>{
  const s=make(), raw=save(s), custom=[{residentId:500,freeSlots:[600,480,360]},{residentId:0,freeSlots:[600,540,360]}];
  const r=review(raw,{minute:400,availability:custom});
  assert.equal(r.kind,'availability-changed');assert.equal(r.canRestartUncommitted,true);
  assert.equal(r.rows.length,1);assert.equal(r.rows[0].residentId,0);
  assert.equal(r.rows[0].disposition,'upcoming-conflict');
  assert.deepEqual(r.rows[0].alternatives,[540,600]);
  assert.equal(r.rows[0].freshProposedStartMinute,540);
  assert.equal(r.rows[0].appointmentId,s.read(0).appointmentId);
  assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.rows)&&Object.isFrozen(r.rows[0])&&Object.isFrozen(r.rows[0].alternatives));
  custom[1].freeSlots.push(720);assert.deepEqual(r.rows[0].freshSlots,[360,540,600]);
  assert.equal(save(s),raw);assert.ok(!('session' in r)&&!('event' in r));
});

test('explicit reviewed restart keeps identity and clock, with zero decision loss',()=>{
  const s=make(), raw=save(s), r=review(raw,{minute:20});
  assert.equal(restart(raw,{minute:20,reviewed:r,confirmRestart:false}).reason,'restart-not-confirmed');
  assert.equal(restart(raw,{minute:20,reviewed:r,consent:false}).reason,'restart-not-confirmed');
  const result=restart(raw,{minute:20,reviewed:r});
  assert.ok(result.ok);
  const next=result.session;
  assert.equal(next.minute(),20);assert.equal(next.read(0).startMinute,540);
  assert.equal(next.read(0).appointmentId,s.read(0).appointmentId);assert.equal(next.read(0).revision,0);
  assert.deepEqual(JSON.parse(save(next)).decisions,[]);
  assert.equal(next.exportCheckpoint(),null);
  assert.equal(next.apply(cmd(next,0,'reschedule',{startMinute:480})).reason,'slot-unavailable');
  const accepted=next.apply(cmd(next,0,'accept'));assert.ok(accepted.ok);
  assert.equal(accepted.event.id,s.read(0).appointmentId+':revision:1');
  assert.deepEqual(restoreCalendarSession(pilot,save(next),opts({minute:20,availability:fresh})).session.snapshot(),next.snapshot());
  assert.equal(save(s),raw);
});

test('stale, malformed or modified review cannot authorize a restart',()=>{
  const raw=save(make()), r=review(raw,{minute:20});
  assert.equal(restart(raw,{minute:21,reviewed:r}).reason,'review-mismatch');
  assert.equal(restart(raw,{minute:20,reviewed:r,availability:[{residentId:0,freeSlots:[570,600]},fresh[1]]}).reason,'review-mismatch');
  assert.equal(restart(raw,{minute:20,reviewed:{...r,ignored:true}}).reason,'review-mismatch');
  assert.equal(restart(raw,{minute:20,reviewed:{...r,rows:[{...r.rows[0],freshProposedStartMinute:600}]}}).reason,'review-mismatch');
  assert.equal(restart(raw,{minute:20}).reason,'review-mismatch');
});

test('any successful decision anywhere holds whole board even for unrelated free slot change',()=>{
  const s=make();
  assert.ok(s.apply(cmd(s,500,'accept')).ok);
  const raw=save(s), r=review(raw);
  assert.equal(r.decisionCount,1);assert.equal(r.canRestartUncommitted,false);
  assert.equal(r.restartBlocked,'committed-decisions-held');
  assert.equal(restart(raw,{reviewed:r}).reason,'committed-decisions-held');
  assert.equal(save(s),raw);assert.equal(r.rows[0].freshProposedStartMinute,null);
});

test('accepted in-progress and elapsed plans show no reschedule options',()=>{
  const s=make();assert.ok(s.apply(cmd(s,0,'accept')).ok);
  const raw=save(s);
  const atStart=review(raw,{minute:480}), nearEnd=review(raw,{minute:509}), elapsed=review(raw,{minute:510});
  for(const r of [atStart,nearEnd]){
    assert.equal(r.rows[0].disposition,'in-progress-conflict');assert.deepEqual(r.rows[0].alternatives,[]);
    assert.equal(r.rows[0].status,'accepted');assert.equal(r.rows[0].revision,1);
  }
  assert.equal(elapsed.rows[0].disposition,'elapsed');assert.deepEqual(elapsed.rows[0].alternatives,[]);
});

test('started or elapsed uncommitted plan and past fresh default selection cannot be rebuilt',()=>{
  const raw=save(make());
  for(const minute of [480,510]){
    const r=review(raw,{minute});
    assert.equal(r.restartBlocked,'started-or-elapsed-plan-held');
    assert.equal(restart(raw,{minute,reviewed:r}).reason,'started-or-elapsed-plan-held');
  }
  const past=[{residentId:0,freeSlots:[360,600]},fresh[1]];
  const r=review(raw,{minute:400,availability:past});
  assert.equal(r.rows[0].freshProposedStartMinute,360);assert.deepEqual(r.rows[0].alternatives,[600]);
  assert.equal(r.restartBlocked,'started-or-elapsed-plan-held');
});

test('closed or template-less resident never acquires a fictional appointment from review',()=>{
  const s=make();assert.ok(s.apply(cmd(s,0,'decline')).ok);
  const r=review(save(s));assert.equal(r.rows[0].disposition,'closed');assert.deepEqual(r.rows[0].alternatives,[]);
  const p=createLifePilot([{id:0,age:40,freeSlots:[]}]);
  const scope=opts({availability:[{residentId:0,freeSlots:[]}]});
  const raw=save(createCalendarSession(p,scope));
  const newScope={...scope,availability:[{residentId:0,freeSlots:[600]}]};
  const report=reviewCalendarResume(p,raw,newScope);
  assert.equal(report.rows[0].disposition,'unavailable');assert.deepEqual(report.rows[0].alternatives,[]);
  const result=restartUncommittedCalendar(p,raw,{...newScope,reviewed:report,confirmRestart:true});
  assert.ok(result.ok);assert.equal(result.session.read(0).status,'unavailable');
});

test('review reuses consent, limit, version, scope, clock, strict replay and roster validation',()=>{
  const s=make();s.apply(cmd(s,0,'accept',{minute:80}));
  const raw=save(s), d=JSON.parse(raw);
  for(const other of [{consent:false},{worldId:'sim-wrong'},{day:6},{minute:79},{availability:[fresh[0]]}]){
    assert.throws(()=>review(raw,{minute:80,...other}));
  }
  for(const broken of [pilot.exportCheckpoint(5,{consent:true}),'{','é'.repeat(MAX_DECISION_CHECKPOINT_BYTES/2+1),
    JSON.stringify({...d,decisions:[[0,0,80,3]]}),JSON.stringify({...d,extra:'value'})]){
    assert.throws(()=>review(broken,{minute:80}));
  }
});

test('100-resident synthetic review stays bounded and deterministic under full availability change',t=>{
  const p=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:40,freeSlots:[480]})));
  const scope=opts({availability:p.ids.map(residentId=>({residentId,freeSlots:[480]}))});
  const s=createCalendarSession(p,scope), raw=save(s);
  const newScope={...scope,availability:p.ids.map(residentId=>({residentId,freeSlots:[540,600,630]}))};
  const a=reviewCalendarResume(p,raw,newScope);
  assert.equal(a.rows.length,100);assert.ok(a.rows.every(r=>r.alternatives.length<=34));
  assert.deepEqual(a,reviewCalendarResume(p,raw,{...newScope,availability:[...newScope.availability].reverse()}));
  const n=restartUncommittedCalendar(p,raw,{...newScope,reviewed:a,confirmRestart:true});
  assert.ok(n.ok);assert.equal(n.session.snapshot().length,100);
  assert.ok(n.session.snapshot().every(r=>r.revision===0&&r.startMinute===540));
  assert.equal(JSON.parse(save(n.session)).decisions.length,0);
  const size=new TextEncoder().encode(JSON.stringify(a)).length;
  assert.ok(size<100000);t.diagnostic('synthetic_review_rows=100 bytes='+size);
});

test('canonical KC focal IDs: changed fictional free slots held/reviewed without source world mutation',async t=>{
  const kc=await loadKcSources(), p=pilotFromKc(kc), day=188;
  const world=new kc.mind.CitizenWorld(), before=JSON.stringify(world.toJSON());
  const original=p.ids.map(residentId=>({residentId,freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)}));
  const scope=opts({day,worldId:'sim-kc-pilot',availability:original});
  const s=createCalendarSession(p,scope);
  const changed=original.map(row=>({residentId:row.residentId,freeSlots:[]}));
  const raw=save(s), r=reviewCalendarResume(p,raw,{...scope,availability:changed});
  assert.equal(r.kind,'availability-changed');assert.ok(r.rows.length>0&&r.rows.length<=100);
  assert.ok(r.rows.every(row=>p.ids.includes(row.residentId)&&row.alternatives.length===0));
  const next=restartUncommittedCalendar(p,raw,{...scope,availability:changed,reviewed:r,confirmRestart:true});
  assert.ok(next.ok);assert.equal(next.session.summary().unavailable,100);
  assert.equal(JSON.stringify(world.toJSON()),before);assert.equal(save(s),raw);
  t.diagnostic('canonical_fictional_changed_rows='+r.rows.length+'; no original CitizenWorld writes');
});
