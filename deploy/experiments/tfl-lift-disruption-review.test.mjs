import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POLICY, reviewLiftFixture } from './tfl-lift-disruption-review.mjs';
const now = 1000000;
const station = 'FIXTURE-WATERLOO';
const row = (lift='FIXTURE-LIFT-A', startsAtMs=now-100, endsAtMs=null) =>
  ({ station, lift, startsAtMs, endsAtMs });
const fixture = changes => ({
  fixture:true, source:POLICY.source, endpoint:POLICY.endpoint, httpStatus:200,
  receivedAtMs:now-100, sourceGeneratedAtMs:now-200, originalTimestampVerified:true,
  station, rows:[row()], ...changes
});
const review = changes => reviewLiftFixture(fixture(changes), now);
test('fresh fixture counts active but is never live or route clearance', () => {
  const r=review(); assert.equal(r.state,'REPORTED_DISRUPTIONS'); assert.equal(r.ageMs,200);
  assert.deepEqual(r.counts,{active:1,planned:0,ended:0});
  assert.equal(r.liveEligible,false); assert.equal(r.routeAccessibility,'UNVERIFIED');
  assert.equal(r.equipmentOperational,'UNVERIFIED');
});
test('empty does not certify equipment operation', () => {
  const r=review({rows:[]}); assert.equal(r.state,'NO_CURRENT_REPORT');
  assert.equal(r.equipmentOperational,'UNVERIFIED'); assert.equal(r.liveEligible,false);
});
test('planned future and ended windows are not active', () => {
  const r=review({rows:[row('FIXTURE-LIFT-A',now+1),row('FIXTURE-LIFT-B',now-100,now)]});
  assert.equal(r.state,'PLANNED_DISRUPTIONS'); assert.deepEqual(r.counts,{active:0,planned:1,ended:1});
});
test('end at current instant does not imply repair', () => {
  const r=review({rows:[row('FIXTURE-LIFT-A',now-100,now)]});
  assert.equal(r.state,'NO_CURRENT_REPORT'); assert.equal(r.routeAccessibility,'UNVERIFIED');
});
test('start at current instant is active', () => {
  assert.equal(review({rows:[row('FIXTURE-LIFT-A',now)]}).counts.active,1);
});
test('dedup and overlapping windows are order invariant', () => {
  const rows=[row(),row(),row('FIXTURE-LIFT-A',now+100),row('FIXTURE-LIFT-B',now-200,now-1)];
  const r=review({rows}); assert.deepEqual(r.counts,{active:1,planned:0,ended:1});
  assert.deepEqual(r,review({rows:rows.slice().reverse()}));
});
test('stale original time cannot be refreshed by receipt time', () => {
  const r=review({sourceGeneratedAtMs:now-POLICY.maxAgeMs-1,receivedAtMs:now});
  assert.equal(r.state,'STALE'); assert.equal(r.counts,null);
});
test('freshness inclusive boundary', () => {
  assert.equal(review({sourceGeneratedAtMs:now-POLICY.maxAgeMs}).state,'REPORTED_DISRUPTIONS');
});
test('missing or unverified original source age fails closed', () => {
  for(const changes of [{sourceGeneratedAtMs:undefined},{originalTimestampVerified:false},{sourceGeneratedAtMs:NaN}])
    assert.equal(review(changes).state,'HELD');
});
test('future timestamps and receipt preceding source are held', () => {
  for(const changes of [{receivedAtMs:now+1},{sourceGeneratedAtMs:now},{receivedAtMs:-1}])
    assert.equal(review(changes).state,'HELD');
});
test('invalid clock and wrong source/endpoint or non-fixture held', () => {
  for(const changes of [{fixture:false},{fixture:undefined},{source:'Other'},{endpoint:'https://example.test/'}])
    assert.equal(review(changes).state,'HELD');
  assert.equal(reviewLiftFixture(fixture(),Infinity).state,'HELD');
});
test('outage, quota and malformed payload are held', () => {
  for(const changes of [{httpStatus:429},{httpStatus:503},{rows:null},{rows:{}},{rows:[null]}])
    assert.equal(review(changes).state,'HELD');
});
test('bounded row count; exactly limit allowed', () => {
  assert.equal(review({rows:Array(POLICY.maxRows).fill(row())}).counts.active,1);
  assert.equal(review({rows:Array(POLICY.maxRows+1).fill(row())}).state,'HELD');
});
test('reject outside station; never claim wide coverage', () => {
  assert.equal(review({station:'real-id'}).state,'HELD');
  assert.equal(review({rows:[row(),{...row(),station:'FIXTURE-LONDON-BRIDGE'}]}).state,'HELD');
});
test('malformed IDs and intervals held', () => {
  for(const bad of [row('non-fixture-id'),row('FIXTURE-LIFT-A',now,now),row('FIXTURE-LIFT-A',NaN),{...row(),endsAtMs:undefined},{...row(),endsAtMs:-1}])
    assert.equal(review({rows:[bad]}).state,'HELD');
});
test('aggregate output omits raw IDs, messages, locations and input payload', () => {
  const r=review({rows:[{...row(),message:'private fixture marker',coordinates:[1,2]}]});
  const s=JSON.stringify(r); for(const v of ['FIXTURE-WATERLOO','FIXTURE-LIFT-A','private fixture marker','coordinates']) assert.equal(s.includes(v),false);
});
