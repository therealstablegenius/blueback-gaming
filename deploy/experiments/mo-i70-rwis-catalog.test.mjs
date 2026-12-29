import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG_20261229 as C,SCOPE,SCHEMA,SOURCE,CATALOG_URL,MAX_CATALOG_AGE_DAYS,RECENT_ARCHIVE_END_DAYS,reviewArchiveCatalog as review} from './mo-i70-rwis-catalog.mjs';
const today='2026-12-29';
const copy=()=>JSON.parse(JSON.stringify(C));
function noAuthority(r){assert.equal(r.sourceClass,'STATIC_ARCHIVE_METADATA');assert.equal(r.observationCount,0);assert.equal(r.productionEligible,false);assert.equal(r.automatedPollingAllowed,false);assert.equal(r.gameplayAuthority,false);assert.equal(r.roadCondition,null);assert.ok(Object.isFrozen(r));}
const invalid=(c,reason)=>{const r=review(c,today);assert.equal(r.status,'INVALID');assert.equal(r.reason,reason);noAuthority(r);};
test('fixed catalog scope and immutable dated manual snapshot',()=>{
 assert.equal(SCOPE.length,12);assert.equal(new Set(SCOPE).size,12);assert.deepEqual(C.stations.map(x=>x.stationId),SCOPE);
 assert.ok(Object.isFrozen(C)&&Object.isFrozen(C.stations)&&C.stations.every(Object.isFrozen));
 assert.equal(C.schema,SCHEMA);assert.equal(C.source,SOURCE);assert.equal(C.catalogUrl,CATALOG_URL);
});
test('actual dated public archive metadata: all 12 historical, 791 calendar days, zero observations',()=>{
 const r=review(C,today);assert.equal(r.status,'ARCHIVE_ONLY');assert.equal(r.stationCount,12);assert.equal(r.historicalStations,12);
 assert.equal(r.recentArchiveMetadataStations,0);assert.equal(r.latestArchiveDate,'2024-10-29');assert.equal(r.latestArchiveCalendarAgeDays,791);assert.equal(r.catalogAgeDays,0);noAuthority(r);
});
test('metadata replay is deterministic and input unchanged',()=>{const c=copy(),before=JSON.stringify(c);assert.deepEqual(review(c,today),review(c,today));assert.equal(JSON.stringify(c),before);});
test('input order does not change aggregate output',()=>{const c=copy();c.stations.reverse();assert.deepEqual(review(c,today),review(C,today));});
test('missing station is not a valid zero result',()=>{const c=copy();c.stations.pop();invalid(c,'invalid-catalog-or-scope');});
test('out-of-scope and additional stations are rejected, not sampled',()=>{const c=copy();c.stations[0].stationId='MO325';invalid(c,'invalid-or-duplicate-station');c.stations.push({...c.stations[0]});invalid(c,'invalid-catalog-or-scope');});
test('duplicate and case-variant station identifiers fail closed',()=>{const c=copy();c.stations[0].stationId=c.stations[1].stationId;invalid(c,'invalid-or-duplicate-station');c.stations[0].stationId='mo003';invalid(c,'invalid-or-duplicate-station');});
test('wrong source, network, schema and catalog URL fail closed',()=>{for(const key of ['source','network','schema','catalogUrl']){const c=copy();c[key]='unknown';invalid(c,'invalid-catalog-or-scope');}});
test('raw sensor values or coordinates forbidden in metadata records',()=>{for(const key of ['pavementTemperature','coordinates','observationTime','latitude','raw']){const c=copy();c.stations[0][key]=1;invalid(c,'invalid-or-duplicate-station');}});
test('unexpected top-level payload cannot impersonate a reviewed catalog',()=>{const c=copy();c.features=[];invalid(c,'invalid-catalog-or-scope');});
test('null, arrays, missing metadata and invalid prototypes are rejected',()=>{for(const c of [null,[],{},Object.assign(Object.create({}),copy())])invalid(c,'invalid-catalog-or-scope');});
test('unknown or if-present archive end is not active evidence',()=>{for(const v of [null,'','present','unknown','2026-12-29T03:00:00Z']){const c=copy();c.stations[0].archiveEnd=v;invalid(c,'invalid-archive-interval');}});
test('invalid, normalized or unpadded calendar dates rejected',()=>{for(const d of ['2026-02-30','2026-13-01','2026-2-09','1899-12-31','2200-01-01','2026-12-29Z',' 2026-12-29','2025-02-29',NaN]){const r=review(C,d);assert.equal(r.status,'INVALID');assert.equal(r.reason,'invalid-review-date');noAuthority(r);}});
test('invalid or future catalog review time fails closed',()=>{for(const v of [null,'2026-12-30','2026-11-31','2026-12-29T00:00:00Z']){const c=copy();c.reviewedOn=v;invalid(c,'invalid-catalog-review-date');}});
test('reversed begin/end or archive end after catalog review fails closed',()=>{let c=copy();c.stations[0].archiveBegin='2025-01-01';invalid(c,'invalid-archive-interval');c=copy();c.stations[0].archiveEnd='2026-12-30';invalid(c,'invalid-archive-interval');});
test('row with missing field or malformed type rejected',()=>{let c=copy();delete c.stations[0].archiveBegin;invalid(c,'invalid-or-duplicate-station');c=copy();c.stations[0]=null;invalid(c,'invalid-or-duplicate-station');});
test('catalog review expiry has inclusive seven-calendar-day boundary',()=>{assert.equal(MAX_CATALOG_AGE_DAYS,7);const a=review(C,'2027-01-05'),b=review(C,'2027-01-06');assert.equal(a.status,'ARCHIVE_ONLY');assert.equal(a.catalogAgeDays,7);assert.equal(b.status,'REVIEW_EXPIRED');assert.equal(b.catalogAgeDays,8);noAuthority(a);noAuthority(b);});
test('synthetic today-end catalog prompts manual review only; no live claim',()=>{const c=copy();c.stations[0].archiveEnd=today;const r=review(c,today);assert.equal(r.status,'MANUAL_REVIEW_REQUIRED');assert.equal(r.recentArchiveMetadataStations,1);assert.equal(r.historicalStations,11);assert.equal(r.latestArchiveCalendarAgeDays,0);noAuthority(r);});
test('synthetic archive recency boundary is inclusive yesterday, excludes day before',()=>{assert.equal(RECENT_ARCHIVE_END_DAYS,1);const c=copy();c.stations[0].archiveEnd='2026-12-28';const a=review(c,today);assert.equal(a.status,'MANUAL_REVIEW_REQUIRED');noAuthority(a);c.stations[0].archiveEnd='2026-12-27';const b=review(c,today);assert.equal(b.status,'ARCHIVE_ONLY');noAuthority(b);});
test('all hypothetical recent rows still cannot become observations',()=>{const c=copy();for(const r of c.stations)r.archiveEnd=today;const a=review(c,today);assert.equal(a.recentArchiveMetadataStations,12);assert.equal(a.historicalStations,0);noAuthority(a);});
test('a previously recent archive end never gets refreshed by reviewing old rows',()=>{const c=copy();c.stations[0].archiveEnd=today;const r=review(c,'2027-01-06');assert.equal(r.status,'REVIEW_EXPIRED');assert.equal(r.recentArchiveMetadataStations,0);noAuthority(r);});
test('date-only arithmetic handles leap day, year rollover and DST independently of local time',()=>{const c=copy();c.reviewedOn='2028-03-01';c.stations[0].archiveEnd='2028-02-29';let r=review(c,'2028-03-01');assert.equal(r.latestArchiveCalendarAgeDays,1);assert.equal(r.status,'MANUAL_REVIEW_REQUIRED');noAuthority(r);c.reviewedOn='2027-03-15';c.stations[0].archiveEnd='2027-03-14';r=review(c,'2027-03-15');assert.equal(r.latestArchiveCalendarAgeDays,1);noAuthority(r);});
test('every station can individually become recent only for manual re-review; no substitution',()=>{for(let i=0;i<SCOPE.length;i++){const c=copy();c.stations[i].archiveEnd=today;const r=review(c,today);assert.equal(r.status,'MANUAL_REVIEW_REQUIRED');assert.equal(r.recentArchiveMetadataStations,1);noAuthority(r);}});
test('all expected stations reject invalid fake relabeled source date',()=>{for(let i=0;i<SCOPE.length;i++){const c=copy();c.stations[i].archiveEnd='2027-01-01';invalid(c,'invalid-archive-interval');}});
