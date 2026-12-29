// Reserve experiment only; no fetch, timers, persistence or runtime import.
// USGS count API returns aggregate catalog counts, NOT observation timestamps.
export const DAY_MS=86400000, REVIEW_MS=21600000, MAX_RESPONSE_MS=10000;
export const SCOPE=Object.freeze({name:'central US I-70 regional rectangle',minlatitude:37,maxlatitude:41,minlongitude:-96,maxlongitude:-89,minmagnitude:2.5,eventtype:'earthquake'});
const ENDPOINT='https://earthquake.usgs.gov/fdsnws/event/1/count';
const SOURCE='USGS ComCat FDSN count';
const KEYS=['requestUrl','responseUrl','status','contentType','requestAt','receivedAt','body'];
const validTime=t=>Number.isSafeInteger(t)&&t>=Date.UTC(2000,0,2)&&t<Date.UTC(2100,0,1);
const iso=t=>new Date(t).toISOString();
const result=(reason,fields={})=>Object.freeze({source:SOURCE,classification:'CATALOG_AGGREGATE',status:reason,
  scope:SCOPE,sourceGeneratedAt:null,observationTime:null,publicDisplayEligible:false,pollEligible:false,gameplayEligible:false,safetyClearanceEligible:false,...fields});
// Query one fully elapsed UTC calendar day, independent of host timezone.
// Non-user-selected fixed public envelope is NOT a state boundary or road buffer.
export function completedDayPlan(requestAt){
 if(!validTime(requestAt))return null;
 const endExclusive=Math.floor(requestAt/DAY_MS)*DAY_MS,start=endExclusive-DAY_MS,endInclusive=endExclusive-1;
 const params=[['format','text'],['starttime',iso(start)],['endtime',iso(endInclusive)],
 ['minlatitude',SCOPE.minlatitude],['maxlatitude',SCOPE.maxlatitude],
 ['minlongitude',SCOPE.minlongitude],['maxlongitude',SCOPE.maxlongitude],
 ['minmagnitude',SCOPE.minmagnitude],['eventtype',SCOPE.eventtype]];
 return Object.freeze({url:ENDPOINT+'?'+params.map(([k,v])=>k+'='+encodeURIComponent(v)).join('&'),
  start:iso(start),endInclusive:iso(endInclusive),endExclusive:iso(endExclusive)});
}
// A local reviewer supplies the exact bounded HTTP capture. A synthetic packet
// cannot establish provider identity/rights; accepted result stays review-only.
export function reviewCatalogCount(packet,now){
 if(!packet||typeof packet!=='object'||Array.isArray(packet)||Object.keys(packet).length!==KEYS.length||KEYS.some(k=>!Object.hasOwn(packet,k)))return result('INVALID_CAPTURE');
 if(!validTime(now)||!validTime(packet.requestAt)||!validTime(packet.receivedAt)||
    packet.receivedAt<packet.requestAt||packet.receivedAt>now||packet.receivedAt-packet.requestAt>MAX_RESPONSE_MS)
  return result('INVALID_TIMING');
 const plan=completedDayPlan(packet.requestAt);
 if(packet.requestUrl!==plan.url||packet.responseUrl!==plan.url)return result('SCOPE_MISMATCH');
 // Cache age is receipt age only; never call it earthquake observation age.
 if(now-packet.receivedAt>=REVIEW_MS||completedDayPlan(now).start!==plan.start)return result('REVIEW_EXPIRED');
 if(packet.status!==200||typeof packet.contentType!=='string'||!/^text\/plain(?:[ \t]*;[ \t]*charset=(?:utf-8|us-ascii))?$/i.test(packet.contentType))
  return result('UNAVAILABLE');
 if(typeof packet.body!=='string'||packet.body.length>8)return result('INVALID_COUNT');
 const body=packet.body.endsWith('\r\n')?packet.body.slice(0,-2):packet.body.endsWith('\n')?packet.body.slice(0,-1):packet.body;
 if(!/^(?:0|[1-9][0-9]{0,5})$/.test(body)||/[^0-9]/.test(body))return result('INVALID_COUNT');
 const count=Number(body);
 if(!Number.isSafeInteger(count)||count>100000)return result('INVALID_COUNT');
 return result('REVIEW_ONLY',{count,utcStart:plan.start,utcEndInclusive:plan.endInclusive,
  receiptAt:iso(packet.receivedAt),receiptAgeMs:now-packet.receivedAt,
  reviewExpiresAt:iso(Math.min(packet.receivedAt+REVIEW_MS,Date.parse(plan.endExclusive)+DAY_MS)),
  meaning:'Catalog count for fixed completed UTC day; may be revised. Zero is not an all-clear.'});
}
