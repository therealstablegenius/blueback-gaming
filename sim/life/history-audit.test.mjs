import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createLifePilot } from './lifecycle.mjs';
import { createCalendarSession,restoreCalendarSession } from './decision-checkpoint.mjs';
import { auditDecisionHistoryAdvance } from './history-audit.mjs';
import { loadKcSources,pilotFromKc,freeSlotsFor } from './kc-fixture.mjs';

const pilot=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}]);
const availability=[{residentId:0,freeSlots:[360,480,600]},{residentId:500,freeSlots:[360,480,600]}];
const opts=(extra={})=>({worldId:'sim-audit',day:5,minute:100,availability,consent:true,...extra});
const make=(extra={})=>createCalendarSession(pilot,opts({minute:0,...extra}));
const save=s=>s.exportCheckpoint({consent:true});
const act=(s,id,action,extra={})=>{
  const r=s.apply({worldId:s.worldId,day:s.day,residentId:id,
    expectedRevision:s.read(id).revision,minute:s.minute(),action,...extra});
  assert.equal(r.ok,true,r.reason);return r.event;
};
const audit=(a,b,extra={})=>auditDecisionHistoryAdvance(pilot,a,b,opts(extra));
const mustHold=(result,reason)=>{
  assert.deepEqual(result,{ok:false,reason});assert.ok(Object.isFrozen(result));
};

test('exact prefix preserves original revision identity and returns only detached append receipts',()=>{
  const s=make(), initial=save(s);
  const e1=act(s,0,'accept',{minute:10}), prior=save(s);
  const e2=act(s,0,'reschedule',{minute:20,startMinute:600});
  const e3=act(s,500,'decline',{minute:20}), candidate=save(s);
  const seen=audit(prior,candidate);
  assert.equal(seen.ok,true);
  assert.equal(seen.kind,'fictional-history-audit');
  assert.equal(seen.priorDecisionCount,1);assert.equal(seen.candidateDecisionCount,3);
  assert.deepEqual(seen.appendedReceipts,[e2,e3]);
  assert.ok(Object.isFrozen(seen)&&Object.isFrozen(seen.appendedReceipts)&&Object.isFrozen(seen.appendedReceipts[0]));
  assert.notEqual(seen.appendedReceipts[0],e2);
  assert.deepEqual(audit(initial,candidate).appendedReceipts,[e1,e2,e3]);
  assert.deepEqual(audit(candidate,candidate).appendedReceipts,[]);
  assert.deepEqual(audit(prior,candidate),seen);
  assert.equal(save(s),candidate);
});

test('same revision ID with different event payload is a fork; rejects without receipts',()=>{
  const a=make(),b=make();
  const x=act(a,0,'accept',{minute:20}),y=act(b,0,'decline',{minute:20});
  assert.equal(x.id,y.id);assert.notDeepEqual(x,y);
  mustHold(audit(save(a),save(b)),'history-fork');
  mustHold(audit(save(b),save(a)),'history-fork');
});

test('new receipt cannot hide a rewritten historical decision minute, slot or global ordering',()=>{
  const a=make(),b=make(),c=make(),d=make();
  act(a,0,'reschedule',{minute:20,startMinute:600});
  act(b,0,'reschedule',{minute:21,startMinute:600});
  act(c,0,'reschedule',{minute:20,startMinute:360});
  act(d,500,'accept',{minute:20});act(d,0,'reschedule',{minute:20,startMinute:600});
  for(const s of [b,c,d])mustHold(audit(save(a),save(s)),'history-fork');
});

test('older clock, shorter history and stale suffix after an idle resume all HOLD',()=>{
  const s=make(), initial=save(s);
  act(s,0,'accept',{minute:20});const one=save(s);
  const idle=(value,minute)=>save(restoreCalendarSession(pilot,value,opts({minute})).session);
  mustHold(audit(one,initial),'clock-reversed');
  mustHold(audit(one,idle(initial,100)),'history-truncated');
  const trusted=idle(one,90);
  act(s,500,'accept',{minute:50});
  const latest=idle(save(s),100);
  mustHold(audit(trusted,latest),'decision-before-prior-clock');
  const correct=restoreCalendarSession(pilot,trusted,opts({minute:90})).session;
  const boundary=act(correct,500,'accept',{minute:90});
  assert.deepEqual(audit(trusted,save(correct)).appendedReceipts,[boundary]);
  assert.deepEqual(audit(one,trusted).appendedReceipts,[]);
});

test('changed saved basis or fresh advisory availability blocks even unrelated slots',()=>{
  const a=make(),prior=save(a);
  act(a,0,'accept',{minute:20});const candidate=save(a);
  const changed=[{residentId:0,freeSlots:[480,600]},availability[1]];
  mustHold(audit(prior,candidate,{availability:changed}),'availability-changed');
  mustHold(audit(candidate,candidate,{availability:changed}),'availability-changed');
  const other=make({availability:changed});act(other,0,'accept',{minute:20});
  mustHold(audit(prior,save(other),{availability:changed}),'historical-basis-changed');
  const reordered=[...availability].reverse().map(r=>({...r,freeSlots:[...r.freeSlots].reverse()}));
  assert.ok(audit(prior,candidate,{availability:reordered}).ok);
});

test('explicit consent, exact scoped v2 data and validation of BOTH histories required',()=>{
  const a=make(),before=save(a);act(a,0,'accept',{minute:30});const after=save(a);
  assert.throws(()=>audit(before,after,{consent:false}));
  assert.throws(()=>audit(before,after,{worldId:'sim-other'}));
  assert.throws(()=>audit(before,after,{day:6}));
  assert.throws(()=>audit(before,after,{minute:29}));
  const v1=pilot.exportCheckpoint(5,{consent:true});
  const p=JSON.parse(after);
  const tampered=JSON.stringify({...p,decisions:[[0,3,30,0]]});
  for(const bad of [v1,tampered,JSON.stringify({...p,v:3}),'é'.repeat(32769),'null']) {
    assert.throws(()=>audit(bad,after));assert.throws(()=>audit(before,bad));
  }
  const other=createLifePilot([{id:0,age:39,freeSlots:[480]},{id:500,age:65,freeSlots:[480]}],{seed:5});
  assert.throws(()=>auditDecisionHistoryAdvance(other,before,after,opts()));
  assert.equal(save(a),after);
});

test('bounded 800-decision suffix retains unique immutable IDs and replay equality',t=>{
  const p=createLifePilot(Array.from({length:100},(_,i)=>({id:i*500,age:40,freeSlots:[480]})));
  const slots=Array.from({length:34},(_,i)=>360+30*i);
  const options=opts({minute:0,availability:p.ids.map(residentId=>({residentId,freeSlots:slots}))});
  const s=createCalendarSession(p,options), prior=save(s), receipts=[];
  for(const id of p.ids){
    for(let i=0;i<6;i++)receipts.push(act(s,id,'reschedule',{startMinute:s.read(id).startMinute===360?390:360}));
    receipts.push(act(s,id,'accept'),act(s,id,'cancel'));
  }
  const candidate=save(s),time=performance.now();
  const result=auditDecisionHistoryAdvance(p,prior,candidate,options);
  const elapsed=performance.now()-time;
  assert.deepEqual(result.appendedReceipts,receipts);
  assert.equal(new Set(receipts.map(r=>r.id)).size,800);
  assert.deepEqual(auditDecisionHistoryAdvance(p,candidate,candidate,options).appendedReceipts,[]);
  t.diagnostic(`800 receipts, checkpoint=${Buffer.byteLength(candidate)}B, audit=${Buffer.byteLength(JSON.stringify(result))}B, CPU=${elapsed.toFixed(2)}ms (not FPS)`);
});

test('canonical existing 100 KC fictional IDs, no CitizenWorld mutation or receipt emission',async t=>{
  const kc=await loadKcSources(),p=pilotFromKc(kc),day=188;
  const world=new kc.mind.CitizenWorld(),original=JSON.stringify(world.toJSON());
  const options=opts({worldId:'sim-kc-pilot',day,minute:0,
    availability:p.ids.map(residentId=>({residentId,freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)}))});
  const s=createCalendarSession(p,options), prior=save(s), receipts=[];
  for(const r of s.snapshot())if(r.status==='proposed')receipts.push(act(s,r.residentId,'accept'));
  const candidate=save(s);
  const audit=auditDecisionHistoryAdvance(p,prior,candidate,options);
  assert.ok(receipts.length>0);assert.deepEqual(audit.appendedReceipts,receipts);
  assert.ok(audit.appendedReceipts.every(r=>p.ids.includes(r.residentId)&&r.fictional));
  assert.equal(JSON.stringify(world.toJSON()),original);
  assert.equal(save(s),candidate);
  t.diagnostic(`canonical fictional fixture IDs=${p.ids.length}; fictional accepts=${receipts.length}; source world unchanged`);
});
