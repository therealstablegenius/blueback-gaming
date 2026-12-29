import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE,SCOPE,SCHEMA,POLICY,qualifyFixture} from './kc-spc-day1-forecast.mjs';
const NOW=Date.parse('2026-12-29T15:00:00Z'),ms=s=>Date.parse(s);
const row=(dn=3)=>({dn,issue:'2026-12-29T13:00:00Z',valid:'2026-12-29T13:00:00Z',expire:'2026-12-30T12:00:00Z',sourceFile:'day1otlk_20261229_1300_cat',fileAtMs:ms('2026-12-29T13:01:00Z'),ingestAtMs:ms('2026-12-29T13:03:00Z')});
const env=(rows=[row()])=>({schema:SCHEMA,mode:'SYNTHETIC_FIXTURE',source:SOURCE,scope:SCOPE,temporalClass:'FORECAST',complete:true,receivedAt:'2026-12-29T14:55:00Z',rows});
const check=(e,status,now=NOW)=>{const r=qualifyFixture(e,now);assert.equal(r.status,status);assert.equal(r.displayEligible,false);assert.equal(r.gameplayAuthority,false);assert.equal(r.observationCount,0);assert.equal(r.temporalClass,'FORECAST');if(status!=='QUALIFIED_SYNTHETIC_FORECAST')assert.equal(r.forecast,null);return r;};
test('known non-consecutive provider code set and strict output class',()=>{
 for(const code of [2,3,4,5,6,8]){const r=check(env([row(code)]),'QUALIFIED_SYNTHETIC_FORECAST');assert.equal(r.forecast.highestDocumentedCode,code);}
 for(const code of [0,1,7,9,'8',null,NaN])check(env([row(code)]),'INVALID_ROW');
});
test('overlapping same-cycle categorical polygons remain distinct synthetic codes',()=>{
 const a=check(env([row(2),row(8),row(4),row(2)]),'QUALIFIED_SYNTHETIC_FORECAST');
 assert.deepEqual(a.forecast.categoricalCodes,[2,4,8]);assert.equal(a.forecast.matchingFixtureRows,4);assert.equal(a.forecast.metadataCategory,'High');
 assert.deepEqual(qualifyFixture(env([row(8),row(2),row(2),row(4)]),NOW),a);
});
test('result is immutable and has no geometry/raw metadata or authority',()=>{
 const e=env(),r=check(e,'QUALIFIED_SYNTHETIC_FORECAST');
 assert(Object.isFrozen(r));assert(Object.isFrozen(r.forecast));assert(Object.isFrozen(r.forecast.categoricalCodes));
 assert(!Object.hasOwn(r.forecast,'sourceFile'));assert(!Object.hasOwn(r.forecast,'fileAtMs'));assert(!Object.hasOwn(r.forecast,'geometry'));
 e.rows[0].dn=8;assert.equal(r.forecast.highestDocumentedCode,3);
});
test('unknown or production mode never qualifies',()=>{for(const mode of ['REAL','LIVE','AUTHORIZED_LIVE',undefined])check({...env(),mode},'INVALID_FIXTURE');});
test('only fixed scope and documented layer',()=>{check({...env(),source:'Day2'},'WRONG_SOURCE_OR_SCOPE');check({...env(),scope:'PLAYER_LOCATION'},'WRONG_SOURCE_OR_SCOPE');});
test('no unknown extra fields or raw ArcGIS body',()=>{check({...env(),coordinates:[0,0]},'INVALID_FIXTURE');check(env([{...row(),geometry:{rings:[]}}]),'INVALID_ROW');check({features:[{attributes:row()}]},'INVALID_FIXTURE');});
test('reject missing completeness, truncated or oversized inputs',()=>{for(const complete of [false,null,undefined,'true'])check({...env(),complete},'INCOMPLETE_OR_OVERSIZE');check(env(Array(33).fill(row())),'INCOMPLETE_OR_OVERSIZE');check(env(null),'INCOMPLETE_OR_OVERSIZE');});
test('zero spatial matches do not imply clear weather',()=>check(env([]),'NO_MATCH_UNKNOWN'));
test('sane clock only',()=>{for(const n of [NaN,Infinity,0,NOW/1000,NOW+.5])check(env(),'INVALID_CLOCK',n);});
test('clock strings strict UTC/calendar and no coercion',()=>{for(const val of ['2026-02-30T14:55:00Z','2026-12-29T14:55:00+00:00','2026-12-29T14:55Z',NOW,null,' 2026-12-29T14:55:00Z'])check({...env(),receivedAt:val},'INVALID_RECEIPT');});
test('future receipt cannot qualify',()=>check({...env(),receivedAt:'2026-12-29T15:00:01Z'},'INVALID_RECEIPT'));
test('original receipt cutoff exact independent of fresh forecast',()=>{check(env(),'QUALIFIED_SYNTHETIC_FORECAST',ms('2026-12-29T15:24:59Z'));check(env(),'STALE_RECEIPT',ms('2026-12-29T15:25:00Z'));});
test('clock fields require actual canonical UTC and valid calendar',()=>{for(const key of ['issue','valid','expire'])for(const value of [null,'2026-02-30T12:00:00Z','2026-12-29T13:00:00-06:00',NOW])check(env([{...row(),[key]:value}]),'INVALID_FORECAST_CLOCK');});
test('future issue cannot be restamped by cache receipt',()=>check(env([{...row(),issue:'2026-12-29T15:01:00Z'}]),'INVALID_LINEAGE'));
test('invalid or wrong cycle suffix and date fail closed',()=>{for(const sourceFile of ['day2otlk_20261229_1300_cat','day1otlk_20260230_1300_cat','day1otlk_20261229_1300_wind',null])check(env([{...row(),sourceFile}]),'INVALID_FORECAST_CLOCK');});
test('restamped issue cannot pass an unrelated old nominal file cycle',()=>check(env([{...row(),sourceFile:'day1otlk_20261228_1300_cat'}]),'INVALID_LINEAGE'));
test('file and ingest chronology not source age',()=>{for(const patch of [{fileAtMs:null},{ingestAtMs:'1767010000000'},{fileAtMs:NOW},{ingestAtMs:NOW},{fileAtMs:ms('2026-12-29T10:00:00Z')},{ingestAtMs:ms('2026-12-29T12:59:00Z')}])check(env([{...row(),...patch}]),'INVALID_LINEAGE');});
test('same-cycle metadata disagreement cannot be silently deduped',()=>{check(env([row(2),{...row(4),fileAtMs:ms('2026-12-29T13:02:00Z')}]),'MIXED_CYCLE');check(env([row(2),{...row(4),expire:'2026-12-30T11:00:00Z'}]),'MIXED_CYCLE');});
test('mixed valid cycles rejected independent of ordering',()=>{const other={...row(4),issue:'2026-12-29T13:15:00Z',sourceFile:'day1otlk_20261229_1315_cat',fileAtMs:ms('2026-12-29T13:16:00Z'),ingestAtMs:ms('2026-12-29T13:17:00Z')};check(env([row(2),other]),'MIXED_CYCLE');check(env([other,row(2)]),'MIXED_CYCLE');});
test('new valid-looking row cannot mask a malformed sibling',()=>check(env([row(4),{...row(8),issue:null}]),'INVALID_FORECAST_CLOCK'));
test('future valid start is not currently valid even with fresh receipt',()=>check(env([{...row(),valid:'2026-12-29T16:00:00Z'}]),'NOT_YET_VALID'));
test('inclusive start; exclusive expiry',()=>{
 const a=env([{...row(),valid:'2026-12-29T15:00:00Z',expire:'2026-12-29T15:01:00Z'}]);
 check(a,'QUALIFIED_SYNTHETIC_FORECAST');check(a,'EXPIRED_FORECAST',ms('2026-12-29T15:01:00Z'));
});
test('reject reversed or overlong forecast validity',()=>{check(env([{...row(),expire:'2026-12-29T12:59:59Z'}]),'INVALID_FORECAST_CLOCK');check(env([{...row(),expire:'2026-12-30T13:00:01Z'}]),'INVALID_FORECAST_CLOCK');});
test('issue age guard cannot be renewed by receipt or later ingest',()=>{
 const old={...row(),issue:'2026-12-29T07:00:00Z',valid:'2026-12-29T12:00:00Z',sourceFile:'day1otlk_20261229_0700_cat',fileAtMs:ms('2026-12-29T07:01:00Z'),ingestAtMs:ms('2026-12-29T14:54:00Z')};
 check(env([old]),'QUALIFIED_SYNTHETIC_FORECAST',NOW-1000);check(env([old]),'STALE_ISSUE',NOW);
});
test('eligibility result never represents observation or published warning',()=>{const r=check(env(),'QUALIFIED_SYNTHETIC_FORECAST');assert.match(r.forecast.note,/Fictional forecast context/);assert.equal(r.forecast.ageSinceIssueMs,2*3600000);assert.equal(r.forecast.ageSinceReceiptMs,5*60000);});
test('policy constants bounded',()=>{assert(Object.isFrozen(POLICY));assert.equal(POLICY.maxRows,32);assert.equal(POLICY.maxIssueAgeMs,8*3600000);assert.equal(POLICY.maxReceiptAgeMs,30*60000);});
