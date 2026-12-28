import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE,SCOPE,qualifyKcAirNowRecord as q} from './airnow-kc-row-qualification.mjs';
// Entirely fictional row; NO actual reading, identity, centroid or provider agency data.
const f=()=>['12/28/26','12/28/26','08:00','CST','0','O','Y','Kansas City','MO',
 '39.0','-94.0','PM2.5','41','Good','No','','Fictional agency'];
const input=(fields=f(),receiptMs=Date.UTC(2026,11,28,15),nowMs=receiptMs+1000)=>
 ({source:SOURCE,httpStatus:200,row:fields.join('|'),receiptMs,nowMs});
const patch=(index,value)=>{const fields=f();fields[index]=value;return input(fields);};
test('fixed primary preliminary schema review emits no raw value or coordinates, never eligible',()=>{
 const x=q(input());assert.equal(x.status,'SCHEMA_REVIEW_ONLY');assert.equal(x.qualifiedRows,1);
 assert.equal(x.scope,SCOPE);assert.equal(x.sourceTimestampMs,Date.UTC(2026,11,28,14));
 assert.equal(x.sourceAgeMs,3601000);assert.equal(x.preliminary,true);
 for(const key of ['actualObservationEligible','publicDisplayEligible','simulationEligible','persistentCacheEligible'])
   assert.equal(x[key],false);
 for(const key of ['row','aqi','category','pollutant','latitude','longitude','agency'])
   assert.equal(Object.hasOwn(x,key),false);
 assert.throws(()=>{x.publicDisplayEligible=true});assert(Object.isFrozen(x));
});
for(const [name,index,value,reason] of [
 ['other area',7,'St. Louis','scope-mismatch'],['same name Kansas',8,'KS','scope-mismatch'],
 ['forecast sequence zero',5,'F','not-hourly-observation'],['yesterday maximum',5,'Y','not-hourly-observation'],
 ['wrong record number',4,'1','not-hourly-observation'],['non-primary',6,'N','primary-flag-not-confirmed'],
 ['primary flag absent',6,'','primary-flag-not-confirmed'],['unsupported pollutant',11,'CO','pollutant-unsupported'],
 ['bad centroid',9,'unknown','invalid-reporting-area-metadata'],['out of range centroid',10,'181','invalid-reporting-area-metadata'],
 ['negative value',12,'-1','invalid-aqi-or-category'],['above documented max',12,'501','invalid-aqi-or-category'],
 ['missing value',12,'','invalid-aqi-or-category'],['mismatched category',13,'Moderate','invalid-aqi-or-category'],
 ['action day withheld',14,'Yes','advisory-or-attribution-review-required'],
 ['forecast discussion withheld',15,'Fictional narrative','advisory-or-attribution-review-required'],
 ['missing attribution',16,'','advisory-or-attribution-review-required'],
 ['future sample',2,'10:00','source-time-or-issue-date'],['non-hourly minute',2,'08:15','source-time-or-issue-date'],
 ['invalid date',1,'02/30/26','source-time-or-issue-date'],['wrong issue date',0,'12/27/26','source-time-or-issue-date'],
 ['wrong winter zone',3,'CDT','source-time-or-issue-date'],['unknown zone',3,'UTC','source-time-or-issue-date'],
 ])test(name,()=>{const x=q(patch(index,value));assert.equal(x.reason,reason);assert.equal(x.qualifiedRows,0);assert.equal(x.publicDisplayEligible,false);});
test('fresh receipt cannot make original older source observation fresh',()=>{
 const x=patch(2,'06:00');assert.equal(q(x).reason,'source-stale');
});
test('exact source freshness boundary and subsequent expiry with same receipt',()=>{
 const x=patch(2,'07:00');x.nowMs=x.receiptMs;assert.equal(q(x).status,'SCHEMA_REVIEW_ONLY');
 x.nowMs++;assert.equal(q(x).reason,'source-stale');
});
test('receipt age separately bounded, clock future and wrong status denied',()=>{
 const x=input();assert.equal(q({...x,nowMs:x.receiptMs+600001}).reason,'review-receipt-invalid-or-expired');
 assert.equal(q({...x,nowMs:x.receiptMs-1}).reason,'review-receipt-invalid-or-expired');
 assert.equal(q({...x,httpStatus:429}).reason,'unverified-http-result');
 assert.equal(q({...x,source:SOURCE+'?other=1'}).reason,'source-mismatch');
});
test('single bounded ASCII row, not whole source file or HTML',()=>{
 const x=input();assert.equal(q({...x,row:x.row+'\n'+x.row}).reason,'invalid-single-row');
 assert.equal(q({...x,row:x.row+'x'.repeat(1100)}).reason,'invalid-single-row');
 assert.equal(q({...x,row:'<html>not a row</html>'}).reason,'field-count');
});
test('previous local day observation at midnight is accepted only with current issue date',()=>{
 const a=f();a[0]='12/29/26';a[1]='12/28/26';a[2]='23:00';
 const x=q(input(a,Date.UTC(2026,11,29,6,10)));assert.equal(x.status,'SCHEMA_REVIEW_ONLY');
 assert.equal(x.sourceTimestampMs,Date.UTC(2026,11,29,5));
});
test('summer offset is checked against America/Chicago, not host timezone',()=>{
 const a=f();a[0]=a[1]='07/01/26';a[3]='CDT';
 const x=q(input(a,Date.UTC(2026,6,1,14)));assert.equal(x.status,'SCHEMA_REVIEW_ONLY');
 assert.equal(x.sourceTimestampMs,Date.UTC(2026,6,1,13));
 a[3]='CST';assert.equal(q(input(a,Date.UTC(2026,6,1,14))).reason,'source-time-or-issue-date');
});
test('skipped spring DST hour rejected and repeated fall hour offset disambiguated',()=>{
 const a=f();a[0]=a[1]='03/08/26';a[2]='02:00';a[3]='CST';
 assert.equal(q(input(a,Date.UTC(2026,2,8,9))).reason,'source-time-or-issue-date');
 a[3]='CDT';assert.equal(q(input(a,Date.UTC(2026,2,8,9))).reason,'source-time-or-issue-date');
 a[0]=a[1]='11/01/26';a[2]='01:00';
 const early=q(input(a,Date.UTC(2026,10,1,7,30)));
 a[3]='CST';const late=q(input(a,Date.UTC(2026,10,1,7,30)));
 assert.equal(early.status,'SCHEMA_REVIEW_ONLY');assert.equal(late.status,'SCHEMA_REVIEW_ONLY');
 assert.equal(late.sourceTimestampMs-early.sourceTimestampMs,3600000);
});
test('empty, non-record, invalid numeric clock and range rejected',()=>{
 assert.equal(q(null).reason,'missing-input');
 assert.equal(q({...input(),receiptMs:NaN}).reason,'review-receipt-invalid-or-expired');
 assert.equal(q({...input(),nowMs:9e15}).reason,'review-receipt-invalid-or-expired');
 assert.equal(q({...input(),row:''}).reason,'invalid-single-row');
});
