import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE, REGION, reviewSyntheticIntervals as review, reviewPublishedSummary as summary } from './ea-london-rainfall-qualification.mjs';
const last = Date.parse('2026-12-29T17:45:00Z');
const now = Date.parse('2026-12-29T18:04:00Z');
const iso = t => new Date(t).toISOString().replace('.000Z','Z');
const batch = () => ({ kind:'synthetic', source:SOURCE, region:REGION, parameter:'rainfall',
  statistic:'total', periodSeconds:900, unit:'mm',
  records:Array.from({length:96},(_,i)=>({endUtc:iso(last-i*900000),mm:0.25})) });
const publicRow = () => ({ kind:'public-summary', source:SOURCE, region:REGION, unit:'mm',
  endUtc:iso(last), totalsMm:[0,0,0] });
test('complete nested windows, exact counts and synthetic label',()=> {
  const r=review(batch(),now); assert.deepEqual(r.totalsMm,{'1h':1,'6h':6,'24h':24});
  assert.deepEqual(r.missingIntervals,{'1h':0,'6h':0,'24h':0});
  assert.equal(r.ageMinutes,19); assert.equal(r.status,'synthetic-only'); assert.equal(r.displayEligible,false);
});
test('unordered data produces same results',()=> {
  const b=batch();b.records.reverse(); assert.deepEqual(review(b,now),review(batch(),now));
});
test('missing latest-hour interior interval invalidates all nested totals',()=> {
  const b=batch(); b.records.splice(2,1); assert.deepEqual(review(b,now).totalsMm,{'1h':null,'6h':null,'24h':null});
});
test('missing previous hour preserves only complete one-hour window',()=> {
  const b=batch();b.records.splice(8,1); assert.deepEqual(review(b,now).totalsMm,{'1h':1,'6h':null,'24h':null});
});
test('older gap protects 24h without corrupting 1h/6h',()=> {
  const b=batch();b.records.splice(50,1);assert.deepEqual(review(b,now).totalsMm,{'1h':1,'6h':6,'24h':null});
});
test('exact zero from complete synthetic samples remains a zero',()=> {
  const b=batch();b.records.forEach(r=>r.mm=0);assert.deepEqual(review(b,now).totalsMm,{'1h':0,'6h':0,'24h':0});
});
test('duplicate even if identical is rejected, no double counting',()=> {
  const b=batch();b.records[1]={...b.records[0]};assert.equal(review(b,now).reason,'duplicate-interval');
});
test('bad timestamps, local offset, nonquarter and future are rejected',()=> {
  for(const endUtc of ['2026-02-30T17:45:00Z','2026-12-29T17:45:00','2026-12-29T17:46:00Z','2026-12-29T18:15:00Z','2026-12-29T17:45:00+00:00']){
    const b=batch();b.records[0].endUtc=endUtc;assert.equal(review(b,now).reason,'invalid-interval');
  }
});
test('negative, string, infinity, null, missing and enormous interval are rejected',()=> {
  for(const mm of [-1,'0',Infinity,null,undefined,1001]){const b=batch();b.records[0].mm=mm;assert.equal(review(b,now).reason,'invalid-interval');}
});
test('wrong measure, station, source, observation class or unit fails closed',()=> {
  for(const [k,v] of Object.entries({periodSeconds:3600,statistic:'mean',parameter:'flow',region:'outside London',source:'unknown',kind:'observed',unit:'in'})){
    const b=batch();b[k]=v;assert.equal(review(b,now).reason,'source-or-contract');
  }
});
test('bounded array and out-of-window sample rejected',()=> {
  const b=batch();b.records.push({endUtc:iso(last-96*900000),mm:0});assert.equal(review(b,now).reason,'record-bound');
  b.records.shift();b.records[0].endUtc=iso(last-100*900000);assert.equal(review(b,now).reason,'out-of-window');
});
test('freshness transitions derive from observation end rather than retrieval',()=> {
  assert.equal(review(batch(),last+60*60000).freshness,'recent');
  assert.equal(review(batch(),last+60*60000+1).freshness,'delayed');
  assert.equal(review(batch(),last+180*60000).freshness,'delayed');
  const stale=review(batch(),last+180*60000+1);assert.equal(stale.reason,'stale');assert.equal(stale.totalsMm,null);
});
test('public zero summary is recorded but cannot establish interval coverage',()=> {
  const r=summary(publicRow(),now);assert.equal(r.status,'unverified-coverage');assert.equal(r.ageMinutes,19);
  assert.equal(r.freshness,'recent');assert.deepEqual(r.reportedTotalsMm,[0,0,0]);
  assert.equal(r.totalsMm,null);assert.equal(r.displayEligible,false);
});
test('public summary rejects missing windows, bad order and guessed local date',()=> {
  for(const totalsMm of [[0,0],[2,1,9],[0,null,0],[0,'0',0]]){
    assert.equal(summary({...publicRow(),totalsMm},now).reason,'invalid-aggregate');
  }
  assert.equal(summary({...publicRow(),endUtc:'2026-12-29T17:45:00'},now).reason,'invalid-time');
});
test('summary can be stale and never synthesizes a route or traction decision',()=> {
  const r=summary(publicRow(),last+181*60000);assert.equal(r.freshness,'stale');
  assert.equal(r.displayEligible,false);assert.equal(r.totalsMm,null);
  assert.equal('roadWet' in r,false);assert.equal('friction' in r,false);
});
test('latest missing sample does not masquerade as a newer period',()=> {
  const b=batch();b.records.shift();
  const r=review(b,now);assert.equal(r.endUtc,new Date(last-900000).toISOString());
  assert.equal(r.ageMinutes,34);assert.equal(r.totalsMm['24h'],null);
});
