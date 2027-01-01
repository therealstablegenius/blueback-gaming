import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_REVIEW_EVENTS, emptyFixtureCheckpoint, fixtureEnvelope, reviewFixtureEnvelope } from './authority-envelope.mjs';

const scope = {world:'fixture-world-kc', owner:'fixture-owner-one', actor:'fixture-actor-two', producer:'fixture-producer-practice'};
const ctx = {scope, fixtureTick:100};
const genesis = () => emptyFixtureCheckpoint(scope);
const envelope = (cp, activity='shop-practice', tick=10, s=scope) => fixtureEnvelope(s, cp.entries.length+1, tick, cp.digest, activity);
const review = (cp, e, c=ctx) => reviewFixtureEnvelope(c, cp, e);
const noAuthority = result => {
  assert.equal(result.writeAuthorized,false); assert.equal(result.deliveryAuthorized,false);
  assert.equal(result.payable,false); assert.equal(result.fictional,true);
};
const status = (result, name) => { assert.equal(result.status,name); noAuthority(result); if(name!=='review-candidate')assert.deepEqual(Object.keys(result).sort(),['deliveryAuthorized','fictional','payable','status','writeAuthorized']); };
const proposed = (cp,e,c=ctx) => {const result=review(cp,e,c);status(result,'review-candidate');return result.proposed;};

test('authority review emits detached CAS candidate only and preserves its inputs',()=>{
  const cp=genesis(), e=envelope(cp);
  const original=structuredClone({cp,e,ctx});
  const result=review(cp,e);status(result,'review-candidate');
  assert.deepEqual(result.expected,{revision:0,digest:cp.digest});
  assert.equal(result.proposed.entries.length,1);assert.notEqual(result.proposed.digest,cp.digest);
  assert.deepEqual({cp,e,ctx},original);
  result.proposed.entries[0].scope.actor='mutated';assert.deepEqual({cp,e,ctx},original);
});
test('owner/actor/producer/world all bind to the separate context; no personal IDs',()=>{
  const cp=genesis();
  for(const k of Object.keys(scope)){
    const s={...scope,[k]:'fixture-'+k+'-other'};
    status(review(cp,envelope(cp,'shop-practice',10,s)),'foreign-envelope');
    status(review(emptyFixtureCheckpoint(s),envelope(cp)),'foreign-checkpoint');
  }
  status(review(cp,envelope(cp),{scope:{...scope,actor:'real-user'},fixtureTick:100}),'invalid-context');
  status(review(cp,envelope(cp),{...ctx,authenticated:true}),'invalid-context');
});
test('nonpayable allowlists reject currency, reports, GPS, identity payloads, and extra fields',()=>{
  const cp=genesis(), e=envelope(cp);
  for(const patch of [{payable:true},{kind:'wage'},{activity:'actual-moderation'},{reportId:'private'},{lat:39},{actor:'visitor-a'},{version:2},{activity:{text:'hello'}}]){
    status(review(cp,{...e,...patch}),'invalid-envelope');
  }
  const getter={...e};Object.defineProperty(getter,'activity',{get(){throw Error('must not invoke getter');}});
  status(review(cp,getter),'invalid-envelope');
});
test('stable ID per binding and sequence; payload and checkpoint digest change independently',()=>{
  const cp=genesis(), a=envelope(cp), b=envelope(cp,'calendar-practice');
  assert.equal(a.eventId,b.eventId);
  assert.notEqual(proposed(cp,a).digest,proposed(cp,b).digest);
  for(const k of Object.keys(scope)){
    const other={...scope,[k]:'fixture-'+k+'-other'};
    assert.notEqual(a.eventId,envelope(cp,'shop-practice',10,other).eventId);
  }
  assert.notEqual(a.eventId,envelope(proposed(cp,a)).eventId);
  status(review(cp,{...a,eventId:'0'.repeat(64)}),'invalid-envelope');
});
test('JSON property order and restart copies preserve identity and exact retries',()=>{
  const cp=genesis(), e=envelope(cp);
  const reversed=Object.fromEntries(Object.entries(e).reverse());
  assert.deepEqual(review(cp,e),review(cp,reversed));
  const saved=JSON.parse(JSON.stringify(proposed(cp,e)));
  status(review(saved,reversed),'exact-replay');
  const later=proposed(saved,envelope(saved,'calendar-practice',11));
  status(review(later,e),'exact-replay');
});
test('two eligible forks choose no winner; against either hypothetical projection the other conflicts',()=>{
  const cp=genesis(), a=envelope(cp), b=envelope(cp,'civic-practice');
  const left=proposed(cp,a),right=proposed(cp,b);
  assert.equal(cp.entries.length,0);assert.notEqual(left.digest,right.digest);
  status(review(left,b),'sequence-conflict');status(review(right,a),'sequence-conflict');
});
test('sequence gap, stale prior, and same sequence differing clock fail closed',()=>{
  const cp=genesis(), a=envelope(cp), first=proposed(cp,a);
  status(review(cp,fixtureEnvelope(scope,2,10,cp.digest,'shop-practice')),'sequence-gap');
  status(review(first,fixtureEnvelope(scope,2,12,cp.digest,'shop-practice')),'stale-precondition');
  status(review(first,{...a,tick:11}),'sequence-conflict');
});
test('clock must be a valid fixture clock and monotonic relative to checkpoint',()=>{
  const cp=genesis(), a=envelope(cp);
  status(review(cp,a,{scope,fixtureTick:9}),'future-tick');
  status(review(cp,a,{scope,fixtureTick:-1}),'invalid-context');
  status(review(cp,{...a,tick:Infinity}),'invalid-envelope');
  const first=proposed(cp,a);
  status(review(first,a,{scope,fixtureTick:9}),'fixture-clock-behind');
  status(review(first,envelope(first,'shop-practice',9)),'tick-regression');
  status(review(first,envelope(first,'shop-practice',10)),'review-candidate');
});
test('checkpoint tampering, missing or malformed state, mixed scope or wrong order are rejected',()=>{
  const cp=genesis(), a=envelope(cp), first=proposed(cp,a);
  const second=proposed(first,envelope(first,'calendar-practice',11));
  for(const invalid of [null,{...second,version:2},{...second,digest:cp.digest},{...second,entries:[second.entries[1],second.entries[0]]},
    {...second,entries:[{...a,activity:'civic-practice'},second.entries[1]]},
    {...second,entries:[{...a,scope:{...scope,actor:'fixture-actor-other'}},second.entries[1]]},
    {...second,entries:[a,,]},{...second,unexpected:1}]){
      status(review(invalid,envelope(second)),'invalid-checkpoint');
  }
});
test('cap refuses new observations without evicting prior entries and permits old retries',()=>{
  let cp=genesis();const start=envelope(cp);
  for(let n=0;n<MAX_REVIEW_EVENTS;n++)cp=proposed(cp,envelope(cp,'shop-practice',n+10));
  const unchanged=structuredClone(cp);
  status(review(cp,envelope(cp,'calendar-practice',80)),'review-capacity');
  status(review(cp,start),'exact-replay');assert.deepEqual(cp,unchanged);
});
test('detached CAS preconditions are exact, no false claim of atomic commit or delivery',()=>{
  const cp=genesis(), one=review(cp,envelope(cp)), two=review(cp,envelope(cp,'civic-practice'));
  assert.deepEqual(one.expected,two.expected);
  const next=review(one.proposed,envelope(one.proposed,'calendar-practice',11));
  assert.equal(next.expected.revision,1); assert.equal(next.expected.digest,one.proposed.digest);
  assert.notEqual(next.expected.digest,two.proposed.digest);
  for(const r of [one,two,next])noAuthority(r);
});
