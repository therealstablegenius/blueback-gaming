// Offline fixed-airport public-summary review only. Not a feed, scraper, flight tracker,
// operational advisory, or permission to publish. The input is manually transcribed metadata.
export const SOURCE='https://www.fly.faa.gov/fly/flyfaa/flyfaaindex?ARPT=MCI&p=1';
export const AIRPORT='MCI';
const MIN=60000, MAX_SOURCE_AGE=30*MIN, MAX_REVIEW_AGE=10*MIN;
const MIN_TIME=Date.UTC(2026,0,1),MAX_TIME=Date.UTC(2100,0,1);
const required=Object.freeze(['source','airport','reviewMethod','publicationUtc','reviewedMs','nowMs','arrivalBand','departureBand'].sort());
const flags=Object.freeze({scope:'MCI_PUBLIC_AIRPORT_AGGREGATE_ONLY',sourceClass:'PUBLISHED_GENERAL_AIRPORT_STATUS',
 timestampMeaning:'SOURCE_PUBLICATION_MINUTE_NOT_OBSERVATION_TIME',publicDisplayEligible:false,
 simulationEligible:false,cacheEligible:false,actualAircraftObservationEligible:false,automaticPollingEligible:false});
function unavailable(reason){return Object.freeze({...flags,status:'UNAVAILABLE',reason,qualifiedFields:0});}
function validMs(ms){return Number.isSafeInteger(ms)&&ms>=MIN_TIME&&ms<MAX_TIME;}
// Require precision and timezone as shown by publisher. Date.parse lone local times or
// silently rolled calendar dates are insufficient; minute start is conservative for age.
function minute(value){
 if(typeof value!=='string'||!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$/.test(value))return null;
 const ms=Date.parse(value);if(!validMs(ms)||new Date(ms).toISOString()!==value.slice(0,-1)+'.000Z')return null;
 return ms;
}
// Intentionally only the documented at-most-15-minute public categories. Unknown,
// higher-delay, destination-specific, individual, or otherwise ambiguous text fails closed.
// A qualified category is not zero delay, a flight ETA, or an observed aircraft position.
export function qualifyMciPublicSummary(input){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype)return unavailable('invalid-envelope');
 const keys=Reflect.ownKeys(input);
 if(keys.length!==required.length||keys.some(k=>typeof k!=='string')||
    keys.sort().some((k,i)=>k!==required[i])||keys.some(k=>!Object.hasOwn(Object.getOwnPropertyDescriptor(input,k),'value')))
   return unavailable('unexpected-envelope-fields');
 const {source,airport,reviewMethod,publicationUtc,reviewedMs,nowMs,arrivalBand,departureBand}=input;
 if(source!==SOURCE||airport!==AIRPORT)return unavailable('source-or-airport-mismatch');
 if(reviewMethod!=='PUBLIC_PAGE_MANUAL_REVIEW')return unavailable('review-method-unverified');
 if(!validMs(reviewedMs)||!validMs(nowMs)||reviewedMs>nowMs||nowMs-reviewedMs>MAX_REVIEW_AGE)
   return unavailable('review-time-invalid-or-expired');
 const at=minute(publicationUtc);
 if(at===null||at>reviewedMs)return unavailable('publication-time-invalid-or-future');
 if(nowMs-at>MAX_SOURCE_AGE)return unavailable('publication-stale');
 if(arrivalBand!=='AT_MOST_15_MIN'||departureBand!=='AT_MOST_15_MIN')
   return unavailable('unsupported-or-missing-public-band');
 // No raw source body, individual service, numerical delay estimate, or derived positions.
 return Object.freeze({...flags,status:'MANUAL_REVIEW_ONLY',qualifiedFields:2,
   publicationTimestampMs:at,publicationAgeMs:nowMs-at,reviewAgeMs:nowMs-reviewedMs});
}
