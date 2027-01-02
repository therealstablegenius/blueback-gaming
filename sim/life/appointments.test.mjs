import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createLifePilot, MAX_DAY } from './lifecycle.mjs';
import { createAppointmentDay, MAX_DECISIONS } from './appointments.mjs';
import { appointmentDayFromKc, freeSlotsFor, loadKcSources, pilotFromKc } from './kc-fixture.mjs';

const make=(slots=[360,480,600],worldId='sim-test',day=2)=>{
  const pilot=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[]}]);
  return createAppointmentDay(pilot,{worldId,day,availability:[
    {residentId:0,freeSlots:slots},{residentId:500,freeSlots:[360]}]});
};
const command=(b,action,extra={})=>({worldId:b.worldId,day:b.day,residentId:0,
  expectedRevision:b.read(0).revision,minute:60,action,...extra});

test('one appointment per canonical ID, nearest free slot and no appointment when baseline unavailable',()=>{
  const b=make([360,600]);
  assert.equal(b.read(0).startMinute,360);
  assert.equal(b.read(0).status,'proposed');
  assert.equal(b.read(500).status,'unavailable');
  assert.equal(b.snapshot().length,2);
  assert.deepEqual(b.summary(),{proposed:1,accepted:0,declined:0,cancelled:0,unavailable:1});
  assert.deepEqual(make([]).summary(),{proposed:0,accepted:0,declined:0,cancelled:0,unavailable:2});
  assert.throws(()=>b.read(1));
});
test('accept, reschedule, cancel; revisioned immutable events; no duplicate apply',()=>{
  const b=make(), prior=b.read(0), accept=command(b,'accept');
  const a=b.apply(accept);
  assert.equal(a.appointment.status,'accepted');
  assert.equal(a.appointment.revision,1);
  assert.equal(b.apply(accept).reason,'stale-revision');
  const r=b.apply(command(b,'reschedule',{startMinute:600,minute:61}));
  assert.equal(r.appointment.status,'accepted');
  assert.equal(r.appointment.startMinute,600);
  assert.equal(r.appointment.endMinute,630);
  assert.equal(r.appointment.appointmentId,prior.appointmentId);
  assert.equal(prior.status,'proposed');
  assert.notEqual(a.event.id,r.event.id);
  const cancelled=b.apply(command(b,'cancel',{minute:62}));
  assert.equal(cancelled.appointment.status,'cancelled');
  assert.equal(b.apply(command(b,'accept',{minute:63})).reason,'closed-appointment');
  assert.equal(b.summary().cancelled,1);
  assert.ok(Object.isFrozen(cancelled.event)&&Object.isFrozen(b.snapshot())&&Object.isFrozen(a.appointment));
});
test('decline is optional and terminal in this day; no silent re-accept or acceptance without proposal',()=>{
  const b=make();
  assert.equal(b.apply(command(b,'cancel')).reason,'invalid-transition');
  assert.equal(b.apply(command(b,'decline')).appointment.status,'declined');
  assert.equal(b.apply(command(b,'accept')).reason,'closed-appointment');
  assert.equal(b.apply(command(b,'accept',{residentId:500,expectedRevision:0})).reason,'closed-appointment');
});
test('reject unavailable, past, wrong-world/day, stale, injected contact fields and closed transitions atomically',()=>{
  const b=make(), before=b.snapshot();
  for(const [cmd,why] of [
    [command(b,'reschedule',{startMinute:660}),'slot-unavailable'],
    [command(b,'reschedule',{startMinute:360,minute:361}),'slot-unavailable'],
    [command(b,'reschedule',{startMinute:480}),'no-change'],
    [command(b,'accept',{minute:480}),'appointment-started-or-clock-reversed'],
    [command(b,'accept',{minute:NaN}),'invalid-command'],
    [command(b,'accept',{day:3}),'invalid-command'],
    [command(b,'accept',{worldId:'sim-other'}),'invalid-command'],
    [command(b,'accept',{expectedRevision:3}),'stale-revision'],
    [command(b,'accept',{phone:'fictional'}),'invalid-command'],
    [command(b,'accept',{residentId:1}),'unknown-resident'],
    [command(b,'accept',{startMinute:600}),'invalid-command']]){
    assert.equal(b.apply(cmd).reason,why);
    assert.deepEqual(b.snapshot(),before);
  }
  assert.equal(b.apply(command(b,'reschedule',{startMinute:600,minute:100})).ok,true);
  assert.equal(b.apply(command(b,'accept',{minute:99})).reason,'appointment-started-or-clock-reversed');
});
test('bounded decisions reserve a cancellation after accepting; rejected changes do not grow state',()=>{
  const b=make();
  for(let i=0;i<MAX_DECISIONS-2;i++){
    const startMinute=b.read(0).startMinute===360?480:360;
    assert.equal(b.apply(command(b,'reschedule',{startMinute})).ok,true);
  }
  assert.equal(b.apply(command(b,'reschedule',{startMinute:600})).reason,'reschedule-limit');
  assert.equal(b.apply(command(b,'accept')).ok,true);
  assert.equal(b.apply(command(b,'reschedule',{startMinute:600})).reason,'reschedule-limit');
  assert.equal(b.apply(command(b,'cancel')).ok,true);
  assert.equal(b.read(0).revision,MAX_DECISIONS);
  assert.equal(b.snapshot().length,2);
});
test('detached slots and repeatable IDs; world and day separate event namespaces',()=>{
  const slots=[360,480], a=make(slots), b=make(slots), c=make(slots,'sim-other'), d=make(slots,'sim-test',3);
  slots.push(600);
  assert.equal(a.apply(command(a,'reschedule',{startMinute:600})).reason,'slot-unavailable');
  const events=[a,b,c,d].map(board=>board.apply(command(board,'accept')).event);
  assert.deepEqual(events[0],events[1]);
  assert.notEqual(events[0].id,events[2].id);
  assert.notEqual(events[0].id,events[3].id);
  assert.equal(events[0].fictional,true);
});
test('strict bounded availability rejects duplicate IDs, extra fields, missing IDs, sparse slots, invalid world/day',()=>{
  const pilot=createLifePilot([{id:0,age:39,freeSlots:[480]}]);
  for(const availability of [[],[{residentId:9,freeSlots:[]}],[{residentId:0,freeSlots:[360,360]}],
    [{residentId:0,freeSlots:[361]}],[{residentId:0,freeSlots:Array(1)}],[{residentId:0,freeSlots:[],name:'private'}]])
    assert.throws(()=>createAppointmentDay(pilot,{worldId:'sim-test',day:0,availability}));
  for(const [worldId,day] of [['x',0],['sim-test',MAX_DAY+1],['sim-test',-1]])
    assert.throws(()=>createAppointmentDay(pilot,{worldId,day,availability:[{residentId:0,freeSlots:[]}]}));
  const pair=createLifePilot([{id:0,age:39,freeSlots:[]},{id:500,age:39,freeSlots:[]}]);
  assert.throws(()=>createAppointmentDay(pair,{worldId:'sim-test',day:0,availability:[
    {residentId:0,freeSlots:[]},{residentId:0,freeSlots:[]}]}));
});
test('KC day adapter maps zero-based life day to one-based source day',()=>{
  const seen=[];
  freeSlotsFor({id:0},(_r,_hour,day)=>{seen.push(day);return 'home'},6);
  assert.ok(seen.length>0 && seen.every(d=>d===7));
  assert.throws(()=>freeSlotsFor({id:0},()=> 'home',-1));
});
test('real existing 100 focal fictional IDs: seven days, all eligible slots sampled against source routines',async t=>{
  const kc=await loadKcSources(), pilot=pilotFromKc(kc);
  const world=new kc.mind.CitizenWorld();
  const pristine=JSON.stringify(world.toJSON());
  const started=performance.now();let accepted=0, moved=0,maxBytes=0, conflicts=0;
  for(let day=0;day<7;day++){
    const b=appointmentDayFromKc(kc,pilot,day);
    assert.deepEqual(b.snapshot().map(r=>r.residentId),pilot.ids);
    for(const row of b.snapshot()){
      if(row.status==='unavailable')continue;
      const r=kc.souls.soul(row.residentId);
      if(row.startMinute!==pilot.residentDay(row.residentId,day).appointments[0].startMinute)moved++;
      const free=freeSlotsFor(r,kc.souls.whereNow,day);
      assert.ok(free.includes(row.startMinute));
      for(let m=row.startMinute;m<row.endMinute;m++)
        if(!['home','out on the block'].includes(kc.souls.whereNow(r,m/60,day+1)))conflicts++;
      const result=b.apply(command(b,'accept',{residentId:row.residentId,expectedRevision:0}));
      assert.equal(result.ok,true); accepted++;
    }
    assert.equal(b.summary().accepted+b.summary().unavailable,100);
    maxBytes=Math.max(maxBytes,Buffer.byteLength(JSON.stringify(b.snapshot())));
  }
  assert.equal(conflicts,0);
  assert.ok(accepted>0 && maxBytes<65536);
  assert.equal(JSON.stringify(world.toJSON()),pristine);
  t.diagnostic(`resident-days=700 accepted=${accepted} moved_baseline_slots=${moved} sampled_minute_conflicts=${conflicts} max_board_bytes=${maxBytes} elapsed_ms=${(performance.now()-started).toFixed(2)} (offline CPU only)`);
});
