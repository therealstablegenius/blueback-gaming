import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyObservation,checkObservationBudget,qualificationRetryUntil} from './adsblol-observation-qualification.mjs';
const now=1_800_000_000_000, H=3_600_000,D=86_400_000;
// Synthetic inputs only. No real carrier, flight, position sample or identifier.
const service={verified:true,publicPassenger:true,currentlyDue:true,operatorCallsign:'ZZZ999'};
const base={flight:'ZZZ999 ',type:'adsb_icao',lat:39.2976036,lon:-94.7139058,seen_pos:1.2,dbFlags:0,mlat:[],tisb:[],hex:'synthetic-sensitive-identity',r:'synthetic-registration'};
const frame=(ac=[base],at=now-400)=>({now:at,ac,total:ac.length});
const run=(f=frame(),s=service)=>qualifyObservation({service:s,frame:f,now});
test('separate scopes, original position age, zero publication even with clear flags',()=>{
 const mci=run();assert.equal(mci.freshDirectPositions,1);assert.equal(mci.freshnessSeconds,1.6);assert.equal(mci.kmciInScope,1);assert.equal(mci.kmkcInScope,0);assert.equal(mci.scopedFreshClearCandidates,1);assert.equal(mci.eligibleToDisplay,0);assert.equal(mci.published,0);
 const mkc=run(frame([{...base,lat:39.122935,lon:-94.5928233}]));assert.equal(mkc.kmkcInScope,1);assert.equal(mkc.kmciInScope,0);
 const out=run(frame([{...base,lat:42,lon:-100}]));assert.equal(out.kmkcInScope+out.kmciInScope,0);assert.equal(out.scopedFreshClearCandidates,0);
 assert.doesNotMatch(JSON.stringify(mci),/ZZZ999|synthetic-sensitive|synthetic-registration|39\.297|94\.713/);
});
test('scheduled-only / unverified service can never be used',()=>{
 for(const s of [{...service,verified:false},{...service,publicPassenger:false},{...service,currentlyDue:false},{...service,operatorCallsign:'N123'}]){
  assert.equal(run(frame(),s).state,'NOT_QUALIFIED_SERVICE');
 }
});
test('reject privacy flags that are absent, null, strings, or nonzero',()=>{
 for(const flags of [undefined,null,'0',1,2,4,8,16,-1]){
  const q=run(frame([{...base,dbFlags:flags}]));assert.equal(q.clearFlags,0);assert.equal(q.scopedFreshClearCandidates,0);assert.equal(q.eligibleToDisplay,0);assert.equal(q.rejectionCounts['missing/nonclear privacy flags'],1);
 }
});
test('reject ambiguous callsign matches, mismatched service, empty and inconsistent envelope',()=>{
 assert.equal(run(frame([base,{...base}])).state,'AMBIGUOUS_SERVICE');
 assert.equal(run(frame([{...base,flight:'ZZZ998'}])).state,'NO_EXACT_SERVICE');
 assert.equal(run(frame([base,{...base,flight:'ZZZ998'}])).state,'UNEXPECTED_EXTRA_RECORDS');
 assert.equal(run(frame([])).state,'NO_RECORDS');
 assert.equal(run({...frame(),total:2}).state,'INVALID_ENVELOPE');
 assert.equal(run(frame(new Array(51).fill(base))).state,'INVALID_ENVELOPE');
});
test('original position timestamp cannot be replaced with last message, cached time or schedule',()=>{
 for(const p of [null,undefined,-1,46,'1']){
  const q=run(frame([{...base,seen_pos:p,seen:0,ctime:now,lastPosition:{lat:base.lat,lon:base.lon,seen_pos:0}}]));assert.equal(q.freshDirectPositions,0);assert.equal(q.scopedFreshClearCandidates,0);
 }
 assert.equal(run(frame([base],now-45_001)).state,'STALE_OR_INVALID_ENVELOPE');
 assert.equal(run(frame([base],now+2_001)).state,'STALE_OR_INVALID_ENVELOPE');
 assert.equal(run(frame([base],now/1000)).state,'STALE_OR_INVALID_ENVELOPE');
 assert.equal(run(frame([{...base,seen_pos:44.9}],now-200)).freshDirectPositions,0);
});
test('ambiguous positioning sources and fallback coordinates fail closed',()=>{
 for(const extra of [{type:'mlat'},{type:'tisb'},{mlat:['lat','lon']},{tisb:['lat']},{lat:null,rr_lat:base.lat},{lon:Infinity},{type:undefined}]){
  assert.equal(run(frame([{...base,...extra}])).freshDirectPositions,0);
 }
});
const budget=(attemptTimes=[],extra={})=>checkObservationBudget({now,attemptTimes,completeHistory:true,solePoller:true,termsUnchanged:true,...extra});
test('require explicit sole poller, complete history and current terms',()=>{
 for(const extra of [{completeHistory:false},{solePoller:false},{termsUnchanged:false},{retryUntil:null}])assert.equal(budget([],extra).allowed,false);
 assert.equal(budget([now+1]).allowed,false);
 assert.equal(budget([now,'bad']).allowed,false);
});
test('rolling 2/hour cap and fixed provider UTC-day cap; failed attempts also count',()=>{
 assert.equal(budget([now-1000]).allowed,true);
 assert.equal(budget([now-1000,now-2000]).reason,'hour cap');
 assert.equal(budget([now-H,now-1000]).allowed,true);
 const start=Math.floor(now/D)*D;const later=start+23*H;
 const filled=Array.from({length:48},(_,i)=>start+Math.floor(i/2)*H+100).map(t=>Math.min(t,later-2*H));
 assert.equal(budget(filled,{now:later}).reason,'day cap');
 assert.equal(budget(filled,{now:start+D+H}).allowed,true);
});
test('429 Retry-After blocks until deadline; malformed or missing is conservative',()=>{
 assert.equal(qualificationRetryUntil('120',now),now+120000);
 assert.equal(qualificationRetryUntil('86400000',now),now+86400000*1000);
 assert.equal(qualificationRetryUntil('999999999999999999999999',now),1e15);
 assert.equal(budget([],{retryUntil:now+120000}).reason,'provider backoff');
 assert.equal(budget([],{retryUntil:now}).allowed,true);
 assert.equal(qualificationRetryUntil(new Date(now+60000).toUTCString(),now),now+60000);
 for(const header of [null,'invalid','-1',''])assert.equal(qualificationRetryUntil(header,now),(Math.floor(now/D)+1)*D);
});
