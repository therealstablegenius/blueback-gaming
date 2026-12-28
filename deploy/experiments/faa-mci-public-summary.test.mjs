import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE,AIRPORT,qualifyMciPublicSummary} from './faa-mci-public-summary.mjs';
const base=Date.parse('2026-12-28T16:00:00Z'),m=60000;
function fixture(overrides={}){return {source:SOURCE,airport:AIRPORT,reviewMethod:'PUBLIC_PAGE_MANUAL_REVIEW',
 publicationUtc:'2026-12-28T15:40:00Z',reviewedMs:base,nowMs:base,arrivalBand:'AT_MOST_15_MIN',
 departureBand:'AT_MOST_15_MIN',...overrides};}
const run=(o)=>qualifyMciPublicSummary(fixture(o));
function denied(o,reason){const r=run(o);assert.equal(r.status,'UNAVAILABLE');assert.equal(r.reason,reason);assert.equal(r.qualifiedFields,0);assert.equal('publicationTimestampMs' in r,false);return r;}
test('fixed airport and public source qualify only the manual metadata',()=>{
 const r=run({});assert.equal(r.status,'MANUAL_REVIEW_ONLY');assert.equal(r.qualifiedFields,2);
 assert.equal(r.publicationAgeMs,20*m);assert.equal(r.reviewAgeMs,0);
 assert.equal(r.publicationTimestampMs,base-20*m);assert.equal('arrivalBand' in r,false);
 assert.equal('departureBand' in r,false);assert.ok(Object.isFrozen(r));
});
for(const [name,key,value] of [
 ['wrong airport','airport','MKC'],['ICAO is not page identifier','airport','KMCI'],
 ['source alias','source','https://www.fly.faa.gov/'],['wrong scheme','source',SOURCE.replace('https:','http:')],
 ['wrong query','source',SOURCE+'&extra=1'],
])test(name,()=>denied({[key]:value},'source-or-airport-mismatch'));
test('unverified review path',()=>denied({reviewMethod:'SCRAPED'},'review-method-unverified'));
for(const [name,value] of [['no UTC','2026-12-28T15:40:00'],['nonzero seconds','2026-12-28T15:40:01Z'],
 ['offset instead of UTC','2026-12-28T09:40:00-06:00'],['calendar rollover','2026-02-30T15:40:00Z'],
 ['future publication','2026-12-28T16:01:00Z'],['bad year','2100-01-01T00:00:00Z'],['invalid type',null]])
 test(name,()=>denied({publicationUtc:value},'publication-time-invalid-or-future'));
test('exact 30-minute publication boundary',()=>assert.equal(run({publicationUtc:'2026-12-28T15:30:00Z'}).status,'MANUAL_REVIEW_ONLY'));
test('one millisecond stale publication does not requalify',()=>denied({publicationUtc:'2026-12-28T15:30:00Z',nowMs:base+1},'publication-stale'));
test('new review cannot refresh a stale original publication',()=>denied({publicationUtc:'2026-12-28T15:29:00Z'},'publication-stale'));
test('exact ten-minute review boundary',()=>assert.equal(run({reviewedMs:base-10*m}).status,'MANUAL_REVIEW_ONLY'));
test('review expires despite fresh source band',()=>denied({reviewedMs:base-10*m-1},'review-time-invalid-or-expired'));
test('review from future',()=>denied({reviewedMs:base+1},'review-time-invalid-or-expired'));
test('review timestamp cannot predate publication',()=>denied({reviewedMs:base-10*m,publicationUtc:'2026-12-28T15:51:00Z'},'publication-time-invalid-or-future'));
test('nonfinite clock',()=>denied({nowMs:NaN},'review-time-invalid-or-expired'));
test('numeric string clock',()=>denied({nowMs:String(base)},'review-time-invalid-or-expired'));
for(const [key,value] of [['arrivalBand','ZERO_DELAY'],['departureBand','16_TO_45'],['departureBand',null],['arrivalBand',15],['arrivalBand','UNKNOWN']])
 test('unsupported band '+key+' '+String(value),()=>denied({[key]:value},'unsupported-or-missing-public-band'));
test('extra individual field denied and not echoed',()=>denied({flight:'FICTIONAL'},'unexpected-envelope-fields'));
test('extra coordinate field denied',()=>denied({lat:0},'unexpected-envelope-fields'));
test('missing required metadata',()=>{let input=fixture();delete input.departureBand;assert.equal(qualifyMciPublicSummary(input).reason,'unexpected-envelope-fields');});
test('null or array envelope rejected',()=>{assert.equal(qualifyMciPublicSummary(null).reason,'invalid-envelope');assert.equal(qualifyMciPublicSummary([]).reason,'invalid-envelope');});
test('accessor properties are not executed',()=>{let inp=fixture();Object.defineProperty(inp,'airport',{get(){throw Error('executed');}});assert.equal(qualifyMciPublicSummary(inp).reason,'unexpected-envelope-fields');});
test('symbol field denied',()=>{let inp=fixture();inp[Symbol('x')]=true;assert.equal(qualifyMciPublicSummary(inp).reason,'unexpected-envelope-fields');});
test('no public, control, cache, aircraft, poll admission on success or rejection',()=>{
 for(const r of [run({}),run({airport:'MKC'})]){for(const flag of ['publicDisplayEligible','simulationEligible','cacheEligible','actualAircraftObservationEligible','automaticPollingEligible'])assert.equal(r[flag],false);
 assert.equal(r.timestampMeaning,'SOURCE_PUBLICATION_MINUTE_NOT_OBSERVATION_TIME');}
});
