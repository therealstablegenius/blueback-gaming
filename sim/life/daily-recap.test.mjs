import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifePilot } from './lifecycle.mjs';
import { createCalendarSession, restoreCalendarSession, MAX_DECISION_CHECKPOINT_BYTES } from './decision-checkpoint.mjs';
import { loadKcSources, pilotFromKc, freeSlotsFor } from './kc-fixture.mjs';
import { readDailyRecap } from './daily-recap.mjs';

const pilot=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:64,freeSlots:[480]},
  {id:1000,age:12,freeSlots:[]}]);
const availability=pilot.ids.map(residentId=>({residentId,freeSlots:[480,600]}));
const opts=(o={})=>({worldId:'sim-recap',day:0,minute:0,availability,residentId:0,consent:true,...o});
const session=(o={})=>createCalendarSession(pilot,opts(o));
const save=s=>s.exportCheckpoint({consent:true});
const cmd=(s,id,action,o={})=>({worldId:s.worldId,day:s.day,residentId:id,
  expectedRevision:s.read(id).revision,minute:s.minute(),action,...o});
const recap=(s,o={})=>readDailyRecap(pilot,save(s),opts(o));

test('opt-in recap cannot leak a caller value or read invalid input when withheld',()=>{
  for(const o of [{},{consent:false},{consent:1}])assert.deepEqual(
    readDailyRecap(null,'not JSON',o),{kind:'fictional-daily-recap',status:'hold',reason:'recap-not-consented'});
});
test('one selected resident and fixed counts match initial snapshot without exposing a session',()=>{
  const s=session(), before=save(s), r=recap(s);
  assert.equal(r.status,'review-only');assert.equal(r.fictional,true);assert.equal(r.attendance,'not-tracked');
  assert.deepEqual(r.resident,{residentId:0,age:39,stage:'adult',birthday:false,stageChanged:false,
    calendar:{status:'proposed',timing:'upcoming',activity:s.read(0).activity,startMinute:480,endMinute:510,revision:0}});
  assert.deepEqual(r.cohort,{residents:3,birthdays:0,stageChanges:0,
    statuses:{proposed:2,accepted:0,declined:0,cancelled:0,unavailable:1},
    windows:{upcoming:2,'in-progress-window':0,'elapsed-window':0,'not-open':1}});
  assert.equal(save(s),before);
  for(const k of ['session','event','appointmentId','sourceEventId','receipts','decisions','availability','checkpoint','freeSlots'])
    assert.ok(!JSON.stringify(r).includes('"'+k+'"'),k);
  for(const a of [r,r.resident,r.resident.calendar,r.cohort,r.cohort.statuses,r.cohort.windows])assert.ok(Object.isFrozen(a));
});
test('exact clock boundaries distinguish an appointment window from actual attendance',()=>{
  const s=session();assert.ok(s.apply(cmd(s,0,'accept')).ok);
  for(const [minute,timing] of [[479,'upcoming'],[480,'in-progress-window'],[509,'in-progress-window'],[510,'elapsed-window'],[1439,'elapsed-window']]){
    const r=recap(s,{minute});assert.equal(r.resident.calendar.timing,timing);assert.equal(r.resident.calendar.status,'accepted');
    assert.equal(r.attendance,'not-tracked');assert.equal(r.cohort.windows[timing],2);
  }
});
test('reschedule and closed states describe decisions without representing a closed slot as open',()=>{
  const s=session();assert.ok(s.apply(cmd(s,0,'accept')).ok);
  assert.ok(s.apply(cmd(s,0,'reschedule',{startMinute:600})).ok);
  assert.ok(s.apply(cmd(s,500,'decline')).ok);
  const r=recap(s,{minute:500});
  assert.equal(r.resident.calendar.timing,'upcoming');assert.equal(r.resident.calendar.startMinute,600);assert.equal(r.resident.calendar.revision,2);
  const declined=recap(s,{residentId:500,minute:500}).resident.calendar;
  assert.deepEqual(declined,{status:'declined',timing:'not-open',activity:null,startMinute:null,endMinute:null,revision:1});
  assert.deepEqual(recap(s,{residentId:1000}).resident.calendar,
    {status:'unavailable',timing:'not-open',activity:null,startMinute:null,endMinute:null,revision:0});
  assert.ok(s.apply(cmd(s,0,'cancel')).ok);
  const closed=recap(s).resident.calendar;
  assert.equal(closed.status,'cancelled');assert.equal(closed.timing,'not-open');assert.equal(closed.startMinute,null);
  assert.equal(recap(s).cohort.windows['not-open'],3);
});
test('seeded milestone recap reflects original age-band boundary, not a new party or job change',()=>{
  const day=pilot.residentDay(500,0).nextBirthdayDay,s=session({day});
  const r=recap(s,{day,residentId:500});assert.equal(r.resident.age,65);
  assert.equal(r.resident.stage,'retirement-age');assert.equal(r.resident.birthday,true);assert.equal(r.resident.stageChanged,true);
  assert.equal(r.cohort.birthdays,pilot.dailySnapshot(day).filter(x=>x.summary.birthday).length);
  assert.equal(r.cohort.stageChanges,pilot.dailySnapshot(day).filter(x=>x.summary.stageChanged).length);
  const day2=pilot.residentDay(1000,0).nextBirthdayDay;
  const teen=recap(session({day:day2}),{day:day2,residentId:1000});
  assert.equal(teen.resident.age,13);assert.equal(teen.resident.stage,'teen');
});
test('any refreshed advisory-slot change holds the entire summary, including unrelated resident changes',()=>{
  const s=session(),before=save(s);assert.equal(recap(s,{availability:[availability[0],{residentId:500,freeSlots:[600]},availability[2]]}).reason,'availability-changed');
  assert.equal(save(s),before);
});
test('rejects non-v2, unknown ID, foreign world/day, malformed or oversized input and impossible saved decision',()=>{
  const s=session(),raw=save(s),data=JSON.parse(raw);
  assert.equal(recap(s,{residentId:999}).reason,'unknown-resident');
  for(const o of [{worldId:'sim-other'},{day:1},{minute:1440},{availability:[availability[0]]}])
    assert.equal(recap(s,o).reason,'invalid-checkpoint-or-scope');
  assert.equal(readDailyRecap(pilot,pilot.exportCheckpoint(0,{consent:true}),opts()).reason,'v2-required');
  for(const bad of ['{','é'.repeat(MAX_DECISION_CHECKPOINT_BYTES/2+1),JSON.stringify({...data,decisions:[[0,0,0,3]]}),
    JSON.stringify({...data,unexpected:'private'})])
    assert.equal(readDailyRecap(pilot,bad,opts()).reason,'invalid-checkpoint-or-scope');
});
test('saved idle time cannot be reversed and a resumed recap is deterministic without changing either save',()=>{
  const s=session();assert.ok(s.apply(cmd(s,0,'accept',{minute:20})).ok);
  const raw=save(s), resumed=restoreCalendarSession(pilot,raw,opts({minute:250})).session, advanced=save(resumed);
  assert.equal(readDailyRecap(pilot,advanced,opts({minute:249})).reason,'invalid-checkpoint-or-scope');
  const a=readDailyRecap(pilot,advanced,opts({minute:250}));
  const b=readDailyRecap(pilot,advanced,opts({minute:250,availability:[...availability].reverse()}));
  assert.deepEqual(a,b);assert.equal(save(s),raw);assert.equal(save(resumed),advanced);
});
test('100-resident limit: fixed size summary, all decision and timing counts reconcile, no ID list',t=>{
  const p=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:40,freeSlots:[480,600]})));
  const scope=opts({availability:p.ids.map(residentId=>({residentId,freeSlots:[480,600]}))});
  const s=createCalendarSession(p,scope);for(const id of p.ids)assert.ok(s.apply(cmd(s,id,'accept')).ok);
  const raw=save(s), started=performance.now(), r=readDailyRecap(p,raw,scope), elapsed=performance.now()-started;
  assert.equal(r.cohort.residents,100);assert.equal(r.cohort.statuses.accepted,100);assert.equal(r.cohort.windows.upcoming,100);
  assert.equal(Object.values(r.cohort.statuses).reduce((a,b)=>a+b,0),100);
  assert.equal(Object.values(r.cohort.windows).reduce((a,b)=>a+b,0),100);
  const bytes=Buffer.byteLength(JSON.stringify(r));assert.ok(bytes<800);assert.equal(save(s),raw);
  t.diagnostic('synthetic_recap residents=100 bytes='+bytes+' cpu_ms='+elapsed.toFixed(2));
});
test('existing fictional KC focal IDs: opt-in recap preserves the original world and save bytes',async t=>{
  const kc=await loadKcSources(),p=pilotFromKc(kc),day=188;
  const world=new kc.mind.CitizenWorld(),worldBefore=JSON.stringify(world.toJSON());
  const scope=opts({day,worldId:'sim-kc-pilot',residentId:p.ids[0],
    availability:p.ids.map(residentId=>({residentId,freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)}))});
  const s=createCalendarSession(p,scope), raw=save(s), summary=readDailyRecap(p,raw,scope);
  assert.equal(summary.status,'review-only');assert.equal(summary.cohort.residents,100);
  assert.equal(summary.resident.residentId,p.ids[0]);assert.equal(summary.resident.age,p.residentDay(p.ids[0],day).age);
  assert.deepEqual(summary.cohort.statuses,s.summary());
  assert.equal(JSON.stringify(world.toJSON()),worldBefore);assert.equal(save(s),raw);
  t.diagnostic('canonical_fictional_ids='+p.ids.length+' recap_bytes='+Buffer.byteLength(JSON.stringify(summary))+' no original CitizenWorld writes');
});
test('maximum 800 successful historical decisions: recap stays bounded and no history is emitted',t=>{
  const p=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:40,freeSlots:[480,600]})));
  const scope=opts({availability:p.ids.map(residentId=>({residentId,freeSlots:[480,600]}))});
  const s=createCalendarSession(p,scope);
  for(const id of p.ids){
    assert.ok(s.apply(cmd(s,id,'accept')).ok);
    for(let i=0;i<6;i++)assert.ok(s.apply(cmd(s,id,'reschedule',{startMinute:s.read(id).startMinute===480?600:480})).ok);
    assert.ok(s.apply(cmd(s,id,'cancel')).ok);
  }
  const raw=save(s);assert.equal(JSON.parse(raw).decisions.length,800);
  const start=performance.now(),r=readDailyRecap(p,raw,scope),elapsed=performance.now()-start;
  assert.equal(r.cohort.statuses.cancelled,100);assert.equal(r.cohort.windows['not-open'],100);
  assert.equal(r.resident.calendar.revision,8);assert.equal(r.resident.calendar.startMinute,null);
  const size=Buffer.byteLength(JSON.stringify(r));assert.ok(size<800);assert.equal(save(s),raw);
  t.diagnostic('max_history=800 checkpoint_bytes='+Buffer.byteLength(raw)+' recap_bytes='+size+' cpu_ms='+elapsed.toFixed(2));
});
