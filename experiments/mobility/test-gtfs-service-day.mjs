import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyServiceTime as qualify} from './gtfs-service-day.mjs';
const daily={service_id:'fictional_weekday',start_date:'20260101',end_date:'20261231',
  monday:'1',tuesday:'1',wednesday:'1',thursday:'1',friday:'1',saturday:'0',sunday:'0'};
const make=(calendar=[daily],calendar_dates=[])=>({agency_timezone:'America/Chicago',start_date:'20260101',end_date:'20261231',calendar,calendar_dates});
const q=(serviceDate,time='8:00:00',serviceId='fictional_weekday')=>({serviceDate,time,serviceId});
const ex=(date,exception_type,service_id='fictional_weekday')=>({service_id,date,exception_type});
const expected=(r,t)=>{assert.equal(r.status,'SCHEDULED'); assert.equal(r.scheduledAtMs,Date.parse(t));assert.equal(r.source,'SCHEDULED');assert.equal(r.observed,false);assert.ok(!('tracks' in r));};
test('weekday, weekend and holiday removal/addition use service date',()=>{
  expected(qualify(make(),q('20261224')),'2026-12-24T14:00:00Z');
  assert.equal(qualify(make(),q('20261226')).status,'NOT_SCHEDULED');
  assert.equal(qualify(make([daily],[ex('20261225','2')]),q('20261225')).reason,'exception_removed');
  expected(qualify(make([daily],[ex('20261226','1')]),q('20261226')),'2026-12-26T14:00:00Z');
});
test('Friday trip after midnight remains Friday service, not Saturday',()=>{
  expected(qualify(make(),q('20261225','25:35:00')),'2026-12-26T07:35:00Z');
  assert.equal(qualify(make([daily],[ex('20261225','2')]),q('20261225','25:35:00')).status,'NOT_SCHEDULED');
  assert.equal(qualify(make(),q('20261226','01:35:00')).status,'NOT_SCHEDULED');
});
test('exceptions-only calendar supports an explicit special date',()=>{
  const f=make([],[ex('20261227','1','special')]);
  expected(qualify(f,q('20261227','12:00:00','special')),'2026-12-27T18:00:00Z');
  assert.equal(qualify(f,q('20261226','12:00:00','special')).status,'NOT_SCHEDULED');
});
test('DST uses noon minus 12 elapsed hours, not civil-midnight parsing',()=>{
  const f=make([{...daily,sunday:'1'}]);
  for(const [d,t,z] of [
    ['20260308','00:00:00','2026-03-08T05:00:00Z'],['20260308','12:00:00','2026-03-08T17:00:00Z'],
    ['20261101','00:00:00','2026-11-01T06:00:00Z'],['20261101','12:00:00','2026-11-01T18:00:00Z'],
    ['20260701','12:00:00','2026-07-01T17:00:00Z']]) expected(qualify(f,q(d,t)),z);
  assert.equal(qualify(f,q('20261101','02:00:00')).scheduledAtMs-qualify(f,q('20261101','01:00:00')).scheduledAtMs,3600000);
});
test('coverage and unknown service fail closed, even with an exception',()=>{
  const f=make([daily],[ex('20270101','1')]);
  assert.equal(qualify(f,q('20270101')).reason,'outside_snapshot_coverage');
  assert.equal(qualify(f,q('20261225','10:00:00','unknown')).reason,'unknown_service');
  for (const bad of [{...f,start_date:null},{...f,start_date:'20261231',end_date:'20260101'}])
    assert.equal(qualify(bad,q('20261225')).status,'UNVERIFIED');
});
test('strict dates and times reject overflow, coercion and unbounded hours',()=>{
  for(const d of ['20260229','20261301','20260431',20261225,'2026-12-25'])
    assert.equal(qualify(make(),q(d)).status,'UNVERIFIED');
  for(const t of ['48:00:00','12:60:00','12:00:60','-1:00:00',' 1:00:00','12:00',123,null])
    assert.equal(qualify(make(),q('20261225',t)).status,'UNVERIFIED');
});
test('duplicate and malformed rows are rejected, not first/last wins',()=>{
  for(const f of [make([daily,daily]),make([daily],[ex('20261225','1'),ex('20261225','2')]),
    make([{...daily,friday:1}]),make([daily],[ex('20261225',1)]),make([null]),make([daily],[null])])
    assert.equal(qualify(f,q('20261225')).status,'UNVERIFIED');
});
test('bounded, region-specific, input-neutral and deterministic',()=>{
  const f=make();const before=JSON.stringify(f);
  assert.deepEqual(qualify(f,q('20261225')),qualify(f,q('20261225')));
  assert.equal(JSON.stringify(f),before);
  assert.equal(qualify({...f,agency_timezone:'Europe/London'},q('20261225')).status,'UNVERIFIED');
  assert.equal(qualify(make(Array(4097).fill(daily)),q('20261225')).status,'UNVERIFIED');
  assert.equal(qualify(null,null).status,'UNVERIFIED');
});
test('current rail normalizer refuses static timetable status as a LIVE or GTFS_SIM frame',async()=>{
  const {normalizeRail}=await import('../../src/kc-rail.mjs');
  const reading=qualify(make(),q('20261225'));
  for(const mode of ['LIVE','GTFS_SIM']){
    const frame=normalizeRail({...reading,at:reading.scheduledAtMs,tracks:[]},
      reading.scheduledAtMs,'synthetic',mode);
    assert.equal(frame.state,'STALE');
    assert.deepEqual(frame.tracks,[]);
  }
});
