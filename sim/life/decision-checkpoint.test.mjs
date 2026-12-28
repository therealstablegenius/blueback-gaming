import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createLifePilot, MAX_DAY } from './lifecycle.mjs';
import { MAX_DECISIONS } from './appointments.mjs';
import { createCalendarSession, restoreCalendarSession, MAX_DECISION_CHECKPOINT_BYTES } from './decision-checkpoint.mjs';
import { loadKcSources, pilotFromKc, freeSlotsFor } from './kc-fixture.mjs';

const pilot=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}]);
const avail=[{residentId:0,freeSlots:[360,480,600]},{residentId:500,freeSlots:[360,480,600]}];
const opts=(extra={})=>({worldId:'sim-test',day:5,minute:0,availability:avail,...extra});
const make=(extra={})=>createCalendarSession(pilot,opts(extra));
const save=session=>session.exportCheckpoint({consent:true});
const restore=(serialized,extra={})=>restoreCalendarSession(pilot,serialized,opts({consent:true,...extra}));
const cmd=(s,id,action,extra={})=>({worldId:s.worldId,day:s.day,residentId:id,
  expectedRevision:s.read(id).revision,minute:s.minute(),action,...extra});

test('v1 migration requires consent/context and produces explicit fresh v2 without invented decisions',()=>{
  const old=pilot.exportCheckpoint(5,{consent:true});
  assert.throws(()=>restoreCalendarSession(pilot,old,opts()));
  assert.throws(()=>restore(old,{day:6}));
  assert.throws(()=>restore(old,{worldId:'real'}));
  const migrated=restore(old,{minute:45,worldId:'sim-migrated'});
  assert.equal(migrated.ok,true);assert.equal(migrated.migratedFrom,1);
  assert.equal(migrated.session.minute(),45);
  assert.equal(migrated.session.worldId,'sim-migrated');
  assert.equal(migrated.session.exportCheckpoint(),null);
  const v2=JSON.parse(save(migrated.session));
  assert.equal(v2.v,2);assert.equal(v2.base.v,1);assert.deepEqual(v2.decisions,[]);
  assert.ok(migrated.session.snapshot().every(r=>r.revision===0 && r.status==='proposed'));
  assert.equal(migrated.session.apply(cmd(migrated.session,0,'accept',{minute:44})).reason,'clock-reversed');
});

test('v2 round trip preserves accepted, declined, revisions, next event IDs, and refuses stale retry',()=>{
  const live=make();
  const a=cmd(live,0,'accept',{minute:20}), accepted=live.apply(a);
  assert.ok(accepted.ok);
  assert.ok(live.apply(cmd(live,0,'reschedule',{minute:40,startMinute:600})).ok);
  assert.ok(live.apply(cmd(live,500,'decline',{minute:40})).ok);
  const serialized=save(live), result=restore(serialized,{minute:40});
  assert.ok(result.ok);assert.equal(result.migratedFrom,2);
  const copy=result.session;
  assert.deepEqual(copy.snapshot(),live.snapshot());
  assert.deepEqual(copy.summary(),live.summary());
  assert.equal(save(copy),serialized);
  assert.ok(!copy.apply(a).ok);
  assert.equal(copy.apply({...a,minute:40}).reason,'stale-revision');
  assert.equal(save(copy),serialized);
  const cancel=cmd(live,0,'cancel',{minute:41});
  assert.deepEqual(copy.apply(cancel),live.apply(cancel));
  assert.equal(copy.read(0).status,'cancelled');
  assert.equal(restore(save(copy),{minute:41}).session.read(0).status,'cancelled');
  assert.notEqual(accepted.event.id,copy.read(0).appointmentId);
});

test('only consented bounded export, canonical closed schema, detached input, and no rejected command/log fields',()=>{
  const availability=structuredClone(avail);
  const s=make({availability});
  availability[0].freeSlots.push(720);
  assert.equal(s.exportCheckpoint({consent:1}),null);
  assert.ok(!s.apply(cmd(s,0,'reschedule',{startMinute:720})).ok);
  assert.ok(!s.apply(cmd(s,0,'accept',{phone:'not-stored'})).ok);
  assert.deepEqual(JSON.parse(save(s)).decisions,[]);
  assert.ok(s.apply(cmd(s,0,'accept')).ok);
  const d=JSON.parse(save(s));
  assert.deepEqual(Object.keys(d).sort(),['availability','base','decisions','minute','v','worldId']);
  assert.deepEqual(d.decisions,[[0,0,0,0]]);
  assert.deepEqual(d.availability,avail);
  assert.ok(!save(s).includes('phone'));
  assert.throws(()=>restoreCalendarSession(pilot,save(s),opts()));
});

test('clock cannot be reversed across residents or across idle resume, and expired plan cannot be edited',()=>{
  const s=make();
  assert.ok(s.apply(cmd(s,0,'accept',{minute:70})).ok);
  assert.equal(s.apply(cmd(s,500,'accept',{minute:69})).reason,'clock-reversed');
  assert.throws(()=>restore(save(s),{minute:69}));
  const resumed=restore(save(s),{minute:500}).session;
  assert.equal(resumed.minute(),500);
  assert.equal(resumed.apply(cmd(resumed,500,'accept',{minute:499})).reason,'clock-reversed');
  assert.equal(resumed.apply(cmd(resumed,500,'accept')).reason,'appointment-started-or-clock-reversed');
  assert.equal(resumed.apply(cmd(resumed,0,'cancel')).reason,'appointment-started-or-clock-reversed');
  assert.throws(()=>restore(save(resumed),{minute:499}));
  assert.equal(restore(save(resumed),{minute:501}).session.minute(),501);
});

test('fresh duty slot changes block restoration, show accepted and proposed conflicts, never silently reschedule',()=>{
  const s=make();
  s.apply(cmd(s,0,'accept',{minute:10}));
  const latest=[{residentId:0,freeSlots:[360,600]},{residentId:500,freeSlots:[360,600]}];
  const before=save(s), result=restore(before,{minute:10,availability:latest});
  assert.equal(result.ok,false);assert.equal(result.reason,'availability-changed');
  assert.deepEqual(result.changedResidentIds,[0,500]);
  assert.deepEqual(result.conflicts.map(x=>[x.residentId,x.status,x.startMinute]),[[0,'accepted',480],[500,'proposed',480]]);
  assert.ok(!Object.hasOwn(result,'session') && Object.isFrozen(result.conflicts[0]));
  assert.equal(save(s),before);
  const noConflict=restore(before,{minute:10,availability:[{residentId:0,freeSlots:[480,600]},avail[1]]});
  assert.equal(noConflict.ok,false);assert.deepEqual(noConflict.conflicts,[]);
  const expired=restore(before,{minute:520,availability:latest});
  assert.equal(expired.ok,false);assert.deepEqual(expired.conflicts,[]);
  const reordered=[...avail].reverse().map(r=>({...r,freeSlots:[...r.freeSlots].reverse()}));
  assert.ok(restore(before,{minute:10,availability:reordered}).ok);
});

test('wrong world/day/roster/seed, missing fields, future version, oversize UTF-8 and invalid availability reject',()=>{
  const s=make(), raw=save(s), d=JSON.parse(raw);
  assert.throws(()=>restore(raw,{worldId:'sim-other'}));
  assert.throws(()=>restore(raw,{day:MAX_DAY}));
  assert.throws(()=>restore(raw,{availability:[avail[0]]}));
  const other=createLifePilot([{id:0,age:40,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}]);
  assert.throws(()=>restoreCalendarSession(other,raw,opts({consent:true})));
  const differentSeed=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}],{seed:9});
  assert.throws(()=>restoreCalendarSession(differentSeed,raw,opts({consent:true})));
  for(const bad of ['null','[]','{','é'.repeat(MAX_DECISION_CHECKPOINT_BYTES/2+1),
    JSON.stringify({...d,v:3}),JSON.stringify({...d,contact:'x'}),
    JSON.stringify({...d,base:{...d.base,playerName:'x'}}),
    JSON.stringify({...d,minute:1440}),
    JSON.stringify({...d,availability:[avail[0]]}),
    JSON.stringify({...d,availability:[{...avail[0],freeSlots:[360,360]},avail[1]]})])
    assert.throws(()=>restore(bad));
});

test('invalid replay rejects atomically: stale, malformed, illegal transition, slot, unknown ID or clock',()=>{
  const s=make();
  assert.ok(s.apply(cmd(s,0,'accept',{minute:100})).ok);
  const raw=save(s), d=JSON.parse(raw);
  for(const decisions of [
    [[0,0,100,0],[0,0,100,0]],[[0,0,100,4]],[[0,0,100,1]],
    [[0,0,100,0,600]],[[0,0,100,1,720]],[[0,0,100,3]],
    [[0,0,500,0]],[[1,0,100,0]],[[0,0,100,0],[500,0,99,0]],
    [[0,0,101,0]],[[0,0,100,'0']],new Array(17).fill([0,0,100,0])]){
    assert.throws(()=>restore(JSON.stringify({...d,decisions}),{minute:100}));
  }
  assert.equal(save(s),raw);
});

test('full 100-resident × eight-decision bound replay: 800 accepted, no history beyond one day',t=>{
  const slots=Array.from({length:34},(_,i)=>360+i*30);
  const p=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:30,freeSlots:[480]})));
  const availability=p.ids.map(residentId=>({residentId,freeSlots:slots}));
  const options=opts({availability}), s=createCalendarSession(p,options);
  const start=performance.now();
  for(const id of p.ids){
    for(let i=0;i<MAX_DECISIONS-2;i++){
      const next=s.read(id).startMinute===360?390:360;
      assert.ok(s.apply(cmd(s,id,'reschedule',{startMinute:next})).ok);
    }
    assert.ok(s.apply(cmd(s,id,'accept')).ok);
    assert.ok(s.apply(cmd(s,id,'cancel')).ok);
  }
  const raw=save(s), size=Buffer.byteLength(raw);
  assert.equal(JSON.parse(raw).decisions.length,800);
  assert.ok(size<MAX_DECISION_CHECKPOINT_BYTES);
  assert.ok(!s.apply(cmd(s,0,'accept')).ok);
  const restored=restoreCalendarSession(p,raw,{...options,consent:true});
  assert.deepEqual(restored.session.snapshot(),s.snapshot());
  assert.equal(save(restored.session),raw);
  assert.equal(restored.session.summary().cancelled,100);
  assert.throws(()=>restoreCalendarSession(p,raw,{...options,day:6,consent:true}));
  t.diagnostic(`full_decisions=800 bytes=${size} create_export_restore_ms=${(performance.now()-start).toFixed(2)} (CPU-only)`);
});

test('existing canonical KC 100 IDs: one-day save and resume matches source with no original-world writes',async t=>{
  const kc=await loadKcSources(), p=pilotFromKc(kc), day=188;
  const world=new kc.mind.CitizenWorld();
  const pristine=JSON.stringify(world.toJSON());
  const options={worldId:'sim-kc-pilot',day,minute:0,availability:p.ids.map(residentId=>({
    residentId,freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)
  }))};
  const s=createCalendarSession(p,options);
  let count=0;
  for(const row of s.snapshot()) if(row.status==='proposed'){
    assert.ok(s.apply(cmd(s,row.residentId,'accept')).ok);count++;
  }
  assert.ok(count>0);
  const raw=save(s), start=performance.now();
  const recovered=restoreCalendarSession(p,raw,{...options,consent:true});
  assert.ok(recovered.ok);assert.deepEqual(recovered.session.snapshot(),s.snapshot());
  assert.deepEqual(recovered.session.snapshot().map(r=>r.residentId),p.ids);
  assert.equal(recovered.session.summary().accepted,count);
  assert.equal(JSON.stringify(world.toJSON()),pristine);
  t.diagnostic(`canonical_ids=100 accepts=${count} bytes=${Buffer.byteLength(raw)} restore_ms=${(performance.now()-start).toFixed(2)} (CPU-only, no live data)`);
});
