import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  createLifePilot, lifeStage, MAX_DAY, MAX_RESIDENTS, YEAR_DAYS, MAX_CHECKPOINT_BYTES
} from './lifecycle.mjs';
import { freeSlotsFor, loadKcSources, pilotFromKc } from './kc-fixture.mjs';

const kc = await loadKcSources();
const pilot = pilotFromKc(kc);

test('source loader reuses a single temporary module boundary per process', async () => {
  assert.strictEqual(await loadKcSources(), kc);
  assert.strictEqual(await loadKcSources(), kc);
});
test('actual existing focal roster: 100 stable numeric IDs, canonical day-zero ages, no mutation', () => {
  const before = kc.mind.focalIds().map(kc.souls.soul);
  assert.equal(kc.souls.POP, 50000);
  assert.equal(pilot.ids.length, MAX_RESIDENTS);
  assert.deepEqual(pilot.ids, kc.mind.focalIds());
  assert.deepEqual(pilot.dailySnapshot(0).map(r => r.age), before.map(s => s.age));
  const world = new kc.mind.CitizenWorld();
  const pristine = JSON.stringify(world.toJSON());
  pilot.dailySnapshot(MAX_DAY);
  assert.equal(JSON.stringify(world.toJSON()), pristine);
  assert.deepEqual(kc.mind.focalIds().map(kc.souls.soul), before);
});
test('age boundaries, no fabricated minors in the existing roster', () => {
  assert.deepEqual([0,12,13,17,18,64,65,120].map(lifeStage),
    ['child','child','teen','teen','adult','adult','retirement-age','retirement-age']);
  assert.ok(pilot.dailySnapshot(0).every(r => r.age >= 19));
  for (const age of [-1, 1.2, NaN, 151]) assert.throws(() => lifeStage(age));
});
test('every actual citizen gets exactly one seeded birthday per fictional year, no skipped-age replay', () => {
  for (const id of pilot.ids) {
    const base = pilot.residentDay(id,0), birthday = base.nextBirthdayDay;
    assert.ok(birthday >= 1 && birthday <= YEAR_DAYS);
    assert.equal(pilot.residentDay(id,birthday-1).age, base.age);
    const onDay = pilot.residentDay(id,birthday);
    assert.equal(onDay.age, base.age+1);
    assert.equal(onDay.events.filter(e=>e.kind==='birthday').length,1);
    assert.equal(pilot.residentDay(id,birthday+1).events.length,0);
    assert.equal(pilot.residentDay(id,birthday+YEAR_DAYS).age,base.age+2);
    assert.equal(pilot.residentDay(id,MAX_DAY).age,base.age+30);
  }
});
test('life-stage transition occurs only on the birthday, including child/teen/adult test fixtures', () => {
  const fixture = createLifePilot([12,17,64].map((age,id)=>({id,age,freeSlots:[]})));
  for (const [idx,from,to] of [[0,'child','teen'],[1,'teen','adult'],[2,'adult','retirement-age']]) {
    const start = fixture.residentDay(idx,0), day = start.nextBirthdayDay;
    assert.equal(start.stage,from);
    assert.equal(fixture.residentDay(idx,day-1).stage,from);
    const actual = fixture.residentDay(idx,day);
    assert.equal(actual.stage,to);
    assert.deepEqual(actual.events.filter(e=>e.kind==='life-stage').map(e=>[e.from,e.to]),[[from,to]]);
    assert.equal(fixture.residentDay(idx,day+1).summary.stageChanged,false);
  }
});
test('calendar is deterministic, only personal free time, never writes canonical work or location', () => {
  const duplicate = pilotFromKc(kc);
  for (const day of [0,1,42,364,365,730,MAX_DAY]) {
    const actual = pilot.dailySnapshot(day);
    assert.deepEqual(actual,duplicate.dailySnapshot(day));
    for (const r of actual) {
      const s=kc.souls.soul(r.residentId), possible=freeSlotsFor(s,kc.souls.whereNow);
      assert.equal(r.appointments.length,possible.length ? 1 : 0);
      for (const a of r.appointments) {
        assert.ok(possible.includes(a.startMinute));
        assert.equal(a.endMinute-a.startMinute,30);
        assert.equal(a.residentId,r.residentId);
        assert.equal(a.fictional,true);
        assert.equal(a.day,day);
      }
      assert.equal(r.summary.plannedAppointments,r.appointments.length);
    }
  }
  const busy = createLifePilot([{id:0,age:65,freeSlots:[]}]);
  assert.equal(busy.residentDay(0,0).appointments.length,0);
});
test('event IDs are unique per resident/day/kind, stable after repeated and out-of-order queries', () => {
  const baseline = pilot.dailySnapshot(45);
  pilot.dailySnapshot(1000); pilot.dailySnapshot(0);
  assert.deepEqual(pilot.dailySnapshot(45), baseline);
  const seen = new Set();
  for (let day=1;day<=365;day++) for (const r of pilot.dailySnapshot(day))
    for (const e of [...r.events,...r.appointments]) {
      assert.ok(!seen.has(e.id),e.id); seen.add(e.id);
      assert.equal(e.fictional,true);
    }
  assert.ok(seen.size>=100);
  const r=baseline[0]; assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.appointments));
  assert.ok(r.appointments.every(Object.isFrozen));
});
test('bounded input rejects duplicate/outside IDs, huge roster, fractional and out-of-range simulated days', () => {
  const good={id:0,age:30,freeSlots:[360]};
  for (const rows of [[],[good,good],[{...good,id:50000}],[{...good,id:'0'}],[{...good,age:121}],
    [{...good,freeSlots:[360,360]}],[{...good,freeSlots:[365]}],Array.from({length:101},(_,id)=>({...good,id}))])
    assert.throws(()=>createLifePilot(rows));
  assert.throws(()=>createLifePilot([good],{seed:-1}));
  assert.throws(()=>pilot.residentDay(1,0));
  for(const day of [-1,0.5,NaN,Infinity,MAX_DAY+1]) assert.throws(()=>pilot.dailySnapshot(day));
});
test('detached roster projection cannot be mutated through caller arrays; seed scopes event identity', () => {
  const input=[{id:3,age:44,freeSlots:[360,390]}], a=createLifePilot(input), snapshot=a.dailySnapshot(0);
  input[0].age=99; input[0].freeSlots.push(420); input.push({id:9,age:50,freeSlots:[]});
  assert.deepEqual(a.dailySnapshot(0),snapshot);
  const b=createLifePilot([{id:3,age:44,freeSlots:[360,390]}],{seed:230});
  assert.notEqual(b.dailySnapshot(0)[0].appointments[0].id,snapshot[0].appointments[0].id);
});
test('opt-in checkpoint round trip; no implicit persistence or personal data', () => {
  assert.equal(pilot.exportCheckpoint(50),null);
  const s=pilot.exportCheckpoint(50,{consent:true});
  assert.ok(Buffer.byteLength(s)<=MAX_CHECKPOINT_BYTES);
  assert.deepEqual(Object.keys(JSON.parse(s)).sort(),['clock','day','seed','sourceSignature','v']);
  assert.throws(()=>pilot.restoreCheckpoint(s));
  assert.deepEqual(pilotFromKc(kc).restoreCheckpoint(s,{consent:true}),pilot.dailySnapshot(50));
  assert.deepEqual(pilot.restoreCheckpoint(pilot.exportCheckpoint(MAX_DAY,{consent:true}),{consent:true}),pilot.dailySnapshot(MAX_DAY));
});
test('checkpoint rejects incompatible roster, version, seed, malformed size and injected fields without mutation', () => {
  const s=pilot.exportCheckpoint(5,{consent:true}), d=JSON.parse(s), expected=pilot.dailySnapshot(5);
  for(const bad of ['null','[]','{}','not-json','x'.repeat(MAX_CHECKPOINT_BYTES+1),
    JSON.stringify({...d,v:2}),JSON.stringify({...d,v:0}),JSON.stringify({...d,day:-1}),
    JSON.stringify({...d,day:MAX_DAY+1}),JSON.stringify({...d,seed:0}),JSON.stringify({...d,clock:'wall'}),
    JSON.stringify({...d,playerName:'do not store'})])
    assert.throws(()=>pilot.restoreCheckpoint(bad,{consent:true}));
  const different=createLifePilot([{id:0,age:20,freeSlots:[]}]);
  assert.throws(()=>different.restoreCheckpoint(s,{consent:true}));
  assert.deepEqual(pilot.dailySnapshot(5),expected);
});
test('bounded 100-person calendar over a year and direct 30-year jump; report actual CPU timings', t=>{
  let generated=0, maxBytes=0, maxEvents=0;
  const started=performance.now();
  for(let day=0;day<YEAR_DAYS;day++){
    const snap=pilot.dailySnapshot(day);
    generated+=snap.length;
    maxBytes=Math.max(maxBytes,Buffer.byteLength(JSON.stringify(snap)));
    maxEvents=Math.max(maxEvents,...snap.map(r=>r.events.length+r.appointments.length));
  }
  const elapsed=performance.now()-started, jumpStart=performance.now();
  const jump=pilot.dailySnapshot(MAX_DAY), jumpMs=performance.now()-jumpStart;
  assert.equal(generated,36500);
  assert.equal(jump.length,100);
  assert.ok(maxEvents<=3);
  assert.ok(maxBytes<65536);
  t.diagnostic(`resident-days=${generated} elapsed_ms=${elapsed.toFixed(2)} max_snapshot_bytes=${maxBytes} max_events_and_appointments_per_resident=${maxEvents} direct_30_year_jump_ms=${jumpMs.toFixed(3)}; CPU-only; no rendering or network`);
});
