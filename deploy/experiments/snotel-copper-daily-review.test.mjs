import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE,qualifySnowpackReview as qualify} from './snotel-copper-daily-review.mjs';
const H=3600000,D=24*H;
const NOW=Date.parse("2026-12-29T04:00:00Z"), REPORT=Date.parse("2026-12-28T21:00:00Z");
const row=(element,value,date="2026-12-28")=>({station:SOURCE.station,period:SOURCE.period,date,element,unit:"in",value,quality:"provisional-reviewed-fixture",flags:[]});
const fixture=(rows=[row("SNWD",20),row("WTEQ",4)])=>({
 fixture:"synthetic-normalized-daily-review",source:SOURCE.report,station:SOURCE.station,
 period:SOURCE.period,timeBasis:SOURCE.timeBasis,reportAsOfMs:REPORT,reviewedAtMs:NOW-60*1000,complete:true,rows
});
const denied=(x,why,now=NOW)=>{const r=qualify(x,now);assert.equal(r.status,"unavailable");assert.equal(r.reason,why);for(const k of ["actualObservation","displayEligible","cacheEligible","simulationEligible","roadConditionEligible"])assert.equal(r[k],false);assert.equal("depthIn" in r,false);};
test("paired synthetic daily values separate snow depth and SWE, fixed PST anchor",()=>{
 const r=qualify(fixture(),NOW);assert.equal(r.status,"same-day-fixture");assert.equal(r.depthIn,20);assert.equal(r.sweIn,4);assert.equal(r.dayAnchorUtc,"2026-12-28T08:00:00.000Z");assert.equal(r.anchorAgeMs,20*H);for(const k of ["actualObservation","displayEligible","cacheEligible","simulationEligible","roadConditionEligible"])assert.equal(r[k],false);
});
test("station, host/report, exact duration and timezone are locked",()=>{
 for(const [k,v] of [["station","other"],["source",SOURCE.report+"?x=1"],["period","HOURLY"],["timeBasis","local DST"],["fixture","actual"],["complete",false]])
 denied({...fixture(),[k]:v},"wrong-source-or-incomplete-review");
});
test("explicit fixture shape rejects unknown or missing envelope fields",()=>{
 const x=fixture();delete x.complete;denied(x,"wrong-source-or-incomplete-review");denied({...fixture(),actualObservation:true},"wrong-source-or-incomplete-review");
});
test("original report clock cannot be refreshed by reviewing it again",()=>{
 denied({...fixture(),reportAsOfMs:NOW-12*H-1},"invalid-or-stale-review-clock");
 denied({...fixture(),reviewedAtMs:NOW-6*H-1},"invalid-or-stale-review-clock");
 for(const field of ["reviewedAtMs","reportAsOfMs"])denied({...fixture(),[field]:NOW+1},"invalid-or-stale-review-clock");
 denied({...fixture(),reportAsOfMs:NOW,reviewedAtMs:NOW-1},"invalid-or-stale-review-clock");
});
test("inclusive receipt/report age policy boundaries",()=>{
 const x={...fixture(),reportAsOfMs:NOW-12*H,reviewedAtMs:NOW-6*H};assert.equal(qualify(x,NOW).status,"same-day-fixture");
});
test("invalid and future date / outside seven-day window",()=>{
 for(const d of ["2026-02-30","2026-12-29","2026-12-20","2026-12-28T00:00Z","2026-2-3"])
 denied(fixture([row("SNWD",20,d),row("WTEQ",4,d)]),"invalid-report-date");
});
test("all relevant dates and values remain same pair even unordered",()=>{
 const x=fixture([row("WTEQ",4),row("SNWD",12,"2026-12-27"),row("WTEQ",3,"2026-12-27"),row("SNWD",20)]);
 assert.deepEqual(qualify(x,NOW),qualify(fixture(),NOW));
});
test("latest incomplete day cannot be filled from previous day",()=>{
 denied(fixture([row("SNWD",12,"2026-12-27"),row("WTEQ",3,"2026-12-27"),row("SNWD",20)]),"newest-day-pair-incomplete");
});
test("no duplicate element on a date even if identical",()=>{
 denied(fixture([row("SNWD",20),row("SNWD",20),row("WTEQ",4)]),"duplicate-element-date");
});
test("newer flagged values block older complete pair",()=>{
 for(const patch of [{flags:["suspect"]},{flags:null},{quality:"estimated"},{quality:null}])
 denied(fixture([row("SNWD",12,"2026-12-27"),row("WTEQ",3,"2026-12-27"),{...row("SNWD",20),...patch},row("WTEQ",4)]),"newest-day-quality-unverified");
});
test("unknown fields, units, other station, forecast or period denied",()=>{
 for(const patch of [{station:"416:CO:SNTL"},{unit:"cm"},{period:"FORECAST"},{element:"PREC"},{sampleAt:NOW}])
 denied(fixture([{...row("SNWD",20),...patch},row("WTEQ",4)]),"wrong-row-schema");
});
test("missing, strings, NaN, negative and broad overflow rejected, not converted",()=>{
 for(const v of [null,"20","MM",-1,NaN,Infinity,1001])denied(fixture([row("SNWD",v),row("WTEQ",4)]),"newest-day-value-invalid");
});
test("explicit zero snow and SWE accepted; inconsistent water/depth denied",()=>{
 const r=qualify(fixture([row("SNWD",0),row("WTEQ",0)]),NOW);assert.equal(r.depthIn,0);assert.equal(r.sweIn,0);
 denied(fixture([row("SNWD",1),row("WTEQ",2)]),"inconsistent-paired-values");
});
test("previous-day delay and exact 48-hour expiry independent of receipt",()=>{
 const date="2026-12-27",rows=[row("SNWD",18,date),row("WTEQ",3,date)];
 assert.equal(qualify(fixture(rows),NOW).status,"previous-day-delayed-fixture");
 const n=Date.parse("2026-12-29T08:00:00Z");
 denied({...fixture(rows),reportAsOfMs:n,reviewedAtMs:n},"daily-anchor-expired",n);
});
test("leap day, year rollover and fixed PST through DST dates",()=>{
 for(const d of ["2024-02-29","2025-12-31","2026-03-08","2026-11-01"]){
  const n=Date.parse(d+"T18:00:00Z");
  const r=qualify({...fixture([row("SNWD",10,d),row("WTEQ",2,d)]),reportAsOfMs:n,reviewedAtMs:n},n);
  assert.equal(r.dayAnchorUtc,d+"T08:00:00.000Z");
 }
});
test("row count bound and invalid clock fail closed",()=>{
 denied(fixture([]),"invalid-row-bound");denied(fixture(Array.from({length:17},()=>row("SNWD",1))),"invalid-row-bound");
 denied(fixture(),"invalid-clock",NaN);
});
test("input untouched and result has no raw rows or route influence",()=>{
 const x=fixture(),before=JSON.stringify(x);const r=qualify(x,NOW);assert.equal(JSON.stringify(x),before);assert.equal("rows" in r,false);assert.equal(r.roadConditionEligible,false);
});
test("five-year calendar sweep retains fixed PST date anchor, including leap and DST boundaries",()=>{
 for(let ms=Date.UTC(2024,0,1);ms<Date.UTC(2029,0,1);ms+=D){
  const date=new Date(ms).toISOString().slice(0,10),n=ms+18*H;
  const r=qualify({...fixture([row("SNWD",12,date),row("WTEQ",3,date)]),reportAsOfMs:n,reviewedAtMs:n},n);
  assert.equal(r.status,"same-day-fixture");assert.equal(r.dayAnchorUtc,date+"T08:00:00.000Z");assert.equal(r.anchorAgeMs,10*H);
 }
});
