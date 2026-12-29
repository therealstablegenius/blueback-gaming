import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyChicagoTraffic,qualifySyntheticReference,createSyntheticDemand,demandBetween,REFERENCE_ID,PREVIEW_MAX_DAILY,DAY_SECONDS} from './chicago-traffic-reference.mjs';
const fixture=(overrides={})=>({datasetId:REFERENCE_ID,mode:'SYNTHETIC_FIXTURE',measure:'ROLLING_DAILY_MEAN',
 unit:'MILLI_VEHICLES_PER_DAY',windowDays:30,completeDays:30,windowEnd:'2026-12-23',asOfDay:'2026-12-28',meanDailyMilli:12_345_678,...overrides});
test('all retired and historical sources cannot be live or requested',()=>{
 for(const id of ['n4j6-wkkf','t2qc-9pjd','4g9f-3jbs','kf7e-cur8','sxs8-h27x','77hq-huss']){
  const s=classifyChicagoTraffic(id);assert.equal(s.sourceClass,'ARCHIVED_CONGESTION');
  assert.equal(s.live,false);assert.equal(s.requestAllowed,false);
  assert.equal(qualifySyntheticReference(fixture({datasetId:id})).ok,false);
 }
 assert.equal(classifyChicagoTraffic('pfsx-4n4m').sourceClass,'HISTORICAL_2006_STUDY');
 assert.equal(qualifySyntheticReference(fixture({datasetId:'pfsx-4n4m'})).ok,false);
});
test('newer 30-day reference and all unknown sources never live',()=>{
 for(const id of [REFERENCE_ID,'',null,undefined,'GC7Y-N4XA','https://data.cityofchicago.org','__proto__']){
  const s=classifyChicagoTraffic(id);assert.equal(s.live,false);assert.equal(s.requestAllowed,false);
  assert.equal(s.sourceClass,id===REFERENCE_ID?'ROLLING_30_DAY_REFERENCE':'UNKNOWN');
 }
 assert.equal(classifyChicagoTraffic(REFERENCE_ID).providerRights,'HOLD');
});
test('real payload mode and raw fields blocked, even with plausible values',()=>{
 for(const mode of ['REAL','LIVE','AUTHORISED','PROVIDER','HISTORICAL',null])assert.equal(qualifySyntheticReference(fixture({mode})).reason,'PROVIDER_ACCESS_NOT_APPROVED');
 for(const extra of [{latitude:41},{segmentId:'fixture'},{receiptTime:1},{actualSpeed:30},{metadataUpdated:'2026-12-28'},{rightsApproved:true}])
  assert.equal(qualifySyntheticReference(fixture(extra)).reason,'INVALID_FIXTURE_SHAPE');
 const o=fixture();delete o.asOfDay;assert.equal(qualifySyntheticReference(o).ok,false);
 const sym=fixture();sym[Symbol('unexpected')]=3;assert.equal(qualifySyntheticReference(sym).ok,false);
 const getter=fixture();Object.defineProperty(getter,'meanDailyMilli',{get(){throw Error('not evaluated')}});assert.equal(qualifySyntheticReference(getter).ok,false);
});
test('rolling mean class, units and complete window strictly separated',()=>{
 for(const x of [{measure:'SPEED'},{measure:'DAILY_VOLUME'},{measure:'TOTAL_30_DAY'},{unit:'MPH'},{unit:'VEHICLES'},{windowDays:1},{windowDays:31},{completeDays:29},{completeDays:'30'}])
  assert.equal(qualifySyntheticReference(fixture(x)).reason,'UNSUPPORTED_MEASURE_OR_INCOMPLETE_WINDOW');
});
test('valid fixture window uses civil days across month and timezone',()=>{
 const r=qualifySyntheticReference(fixture());assert.equal(r.ok,true);assert.equal(r.windowStart,'2026-11-24');assert.equal(r.referenceAgeDays,5);
 assert.equal(r.live,false);assert.equal(r.providerDataUsed,false);assert.equal(r.sourceClass,'SYNTHETIC_ROLLING_REFERENCE');assert(Object.isFrozen(r));
 const leap=qualifySyntheticReference(fixture({windowEnd:'2024-03-01',asOfDay:'2024-03-02'}));assert.equal(leap.windowStart,'2024-02-01');
});
test('future, ambiguous, impossible and stale reference dates fail closed',()=>{
 for(const x of [{windowEnd:'2026-12-29'},{windowEnd:'2026-02-29'},{windowEnd:'2026-12-23T00:00:00Z'},{windowEnd:'2026-2-03'},{windowEnd:'2020-10-29'},{asOfDay:'2026-12-22'},{asOfDay:'2026-12-32'},{asOfDay:null}])
  assert.equal(qualifySyntheticReference(fixture(x)).reason,'INVALID_REFERENCE_DAYS');
 assert.equal(qualifySyntheticReference(fixture({asOfDay:'2027-01-06'})).ok,true);
 assert.equal(qualifySyntheticReference(fixture({asOfDay:'2027-01-07'})).reason,'STALE_REFERENCE_DAY');
});
test('zero explicit; invalid or unreasonable milli-vehicle values fail',()=>{
 assert.equal(qualifySyntheticReference(fixture({meanDailyMilli:0})).meanDailyMilli,0);
 for(const v of [-1,.25,'10',null,undefined,NaN,Infinity,500000001])assert.equal(qualifySyntheticReference(fixture({meanDailyMilli:v})).reason,'INVALID_MEAN');
});
test('scale and density cap are explicit simulated tuning, not real flow',()=>{
 const r=qualifySyntheticReference(fixture());
 const p=createSyntheticDemand(r,500);assert.equal(p.dailyCount,6172);assert.equal(p.capped,false);
 assert.equal(p.live,false);assert.equal(p.providerDataUsed,false);assert.equal(p.model,'UNIFORM_FICTIONAL_DAY');
 assert.equal(createSyntheticDemand(r,1000).dailyCount,PREVIEW_MAX_DAILY);assert.equal(createSyntheticDemand(r,1000).capped,true);
 assert.equal(createSyntheticDemand(r,0).dailyCount,0);
 for(const s of [-1,1001,.2,'500',undefined,NaN])assert.equal(createSyntheticDemand(r,s).ok,false);
});
test('reconstructed, failed and forged references/plans rejected',()=>{
 const r=qualifySyntheticReference(fixture()),p=createSyntheticDemand(r,500);
 for(const x of [{...r},JSON.parse(JSON.stringify(r)),null,qualifySyntheticReference(fixture({mode:'REAL'}))])assert.equal(createSyntheticDemand(x,500).reason,'UNQUALIFIED_REFERENCE');
 for(const x of [{...p},JSON.parse(JSON.stringify(p)),null])assert.equal(demandBetween(x,0,1).reason,'UNQUALIFIED_PLAN');
 assert(Object.isFrozen(p));
});
test('synthetic day bounds and exact total',()=>{
 const p=createSyntheticDemand(qualifySyntheticReference(fixture()),500);
 assert.equal(demandBetween(p,0,DAY_SECONDS).count,6172);
 assert.equal(demandBetween(p,0,0).count,0);assert.equal(demandBetween(p,DAY_SECONDS,DAY_SECONDS).count,0);
 for(const [a,b] of [[-1,0],[0,86401],[2,1],[0,.3],[NaN,1],['0',1]])assert.equal(demandBetween(p,a,b).reason,'INVALID_INTERVAL');
});
test('1,000 seeded partition replays conserve daily demand without a per-event loop',()=>{
 let rng=20261228;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng;};
 for(let n=0;n<1000;n++){
  const meanDailyMilli=rand()%500_000_001,scale=rand()%1001;
  const p=createSyntheticDemand(qualifySyntheticReference(fixture({meanDailyMilli})),scale);
  const expected=Math.min(PREVIEW_MAX_DAILY,Math.floor(meanDailyMilli*scale/1_000_000));
  let sum=0,t=0;while(t<DAY_SECONDS){const next=Math.min(DAY_SECONDS,t+1+rand()%7200);const d=demandBetween(p,t,next).count;assert(d>=0);sum+=d;t=next;}
  assert.equal(sum,expected);assert.equal(demandBetween(p,0,DAY_SECONDS).count,expected);
 }
});
test('bounded maximum rate in one minute interval; zero remains zero',()=>{
 const p=createSyntheticDemand(qualifySyntheticReference(fixture({meanDailyMilli:500000000})),1000);
 for(let t=0;t<DAY_SECONDS;t+=60)assert.equal(demandBetween(p,t,t+60).count,6);
 const z=createSyntheticDemand(qualifySyntheticReference(fixture({meanDailyMilli:0})),1000);assert.equal(demandBetween(z,0,DAY_SECONDS).count,0);
});
