// Read-only IEM Missouri I-70 catalog preflight. Not a weather observation parser.
// Manual factual station-ID/date review only; no fetch, geolocation, raw weather, or runtime integration.
export const CATALOG_URL='https://mesonet.agron.iastate.edu/sites/networks.php?network=MO_RWIS&station=MO034';
export const SOURCE='IEM_MO_RWIS_STATION_CATALOG_MANUAL_REVIEW';
export const SCHEMA='blueback-iem-i70-archive-catalog-v1';
export const MAX_CATALOG_AGE_DAYS=7;
export const RECENT_ARCHIVE_END_DAYS=1; // Calendar-date screening, not observation age.
export const SCOPE=Object.freeze(['MO003','MO018','MO022','MO023','MO024','MO025','MO026','MO027','MO028','MO029','MO030','MO031']);
const END_DATES=Object.freeze(['2022-06-08','2024-10-29','2022-06-08','2022-06-08','2022-03-10','2022-06-08','2020-05-21','2022-06-08','2022-06-08','2022-01-15','2022-06-08','2022-05-28']);
export const CATALOG_20261229=Object.freeze({
 schema:SCHEMA, source:SOURCE, catalogUrl:CATALOG_URL, reviewedOn:'2026-12-29', network:'MO_RWIS',
 stations:Object.freeze(SCOPE.map((stationId,i)=>Object.freeze({
  stationId,archiveBegin:i===0?'2016-12-01':'2017-01-11',archiveEnd:END_DATES[i]
 })))
});
const DAY=86400000;
function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>'2199-12-31')return null;
 const ms=Date.parse(value+'T00:00:00.000Z');
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/DAY:null;
}
function exactKeys(o,keys){
 return o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype&&
 Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
}
const blocked=(status,reason,context={})=>Object.freeze({
 status,reason,sourceClass:'STATIC_ARCHIVE_METADATA',observationCount:0,
 productionEligible:false,automatedPollingAllowed:false,gameplayAuthority:false,roadCondition:null,...context
});
// Input must be reviewed canonical metadata, not a wire payload. Explicit calendar date avoids timezone/DST rollover.
// Result is always blocked from real-time display, polling and game authority; a recent archive end merely prompts manual review.
export function reviewArchiveCatalog(snapshot,asOf){
 const today=day(asOf);
 if(today===null)return blocked('INVALID','invalid-review-date');
 if(!exactKeys(snapshot,['schema','source','catalogUrl','reviewedOn','network','stations'])||
  snapshot.schema!==SCHEMA||snapshot.source!==SOURCE||snapshot.catalogUrl!==CATALOG_URL||
  snapshot.network!=='MO_RWIS'||!Array.isArray(snapshot.stations)||snapshot.stations.length!==SCOPE.length)
  return blocked('INVALID','invalid-catalog-or-scope');
 const reviewed=day(snapshot.reviewedOn);
 if(reviewed===null||reviewed>today)return blocked('INVALID','invalid-catalog-review-date');
 const seen=new Set();
 let historical=0,recent=0,last=-Infinity;
 for(const row of snapshot.stations){
  if(!exactKeys(row,['stationId','archiveBegin','archiveEnd'])||!SCOPE.includes(row.stationId)||seen.has(row.stationId))
   return blocked('INVALID','invalid-or-duplicate-station');
  seen.add(row.stationId);
  const begin=day(row.archiveBegin),end=day(row.archiveEnd);
  if(begin===null||end===null||begin>end||end>reviewed)
   return blocked('INVALID','invalid-archive-interval');
  last=Math.max(last,end);
  if(today-end<=RECENT_ARCHIVE_END_DAYS)recent++;else historical++;
 }
 const context={reviewedOn:snapshot.reviewedOn,asOf,stationCount:seen.size,historicalStations:historical,
  recentArchiveMetadataStations:recent,latestArchiveDate:new Date(last*DAY).toISOString().slice(0,10),
  latestArchiveCalendarAgeDays:today-last,catalogAgeDays:today-reviewed};
 if(today-reviewed>MAX_CATALOG_AGE_DAYS)return blocked('REVIEW_EXPIRED','catalog-review-too-old',context);
 if(recent===0)return blocked('ARCHIVE_ONLY','all-fixed-catalog-ends-historical',context);
 return blocked('MANUAL_REVIEW_REQUIRED','recent-metadata-is-not-observation',context);
}
