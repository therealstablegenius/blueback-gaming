// Offline qualification only. No fetch, timer, cache, player position, or runtime import.
// Fixed KC scene anchor; computed astronomical events, not observed light or weather.
export const KC_SOLAR = Object.freeze({
  latitude:39.1, longitude:-94.58, standardOffsetHours:-6,
  apiVersion:'4.0.1', receiptMaxMs:600000,
  source:'USNO Astronomical Applications', class:'COMPUTED_EPHEMERIS'
});
const PHEN = Object.freeze(['Begin Civil Twilight','Rise','Upper Transit','Set','End Civil Twilight']);
const ELIGIBILITY = Object.freeze({actualObservation:false,publicDisplayEligible:false,simulationEligible:false,
  navigationEligible:false,cacheEligible:false,weatherEligible:false});
const HOUR=3600000;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function isoDay(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
  const y=Number(s.slice(0,4)),n=Date.parse(s+'T00:00:00Z');
  return y>=1700&&y<=2100&&Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:null;
}
const validEpoch=n=>Number.isSafeInteger(n)&&Math.abs(n)<=8640000000000000;
export function standardDate(epochMs){
  if(!validEpoch(epochMs)||!validEpoch(epochMs-6*HOUR))return null;
  const s=new Date(epochMs-6*HOUR).toISOString().slice(0,10);
  return isoDay(s)===null?null:s;
}
export function fixedRequest(standardDay){
  if(isoDay(standardDay)===null)return null;
  return 'https://aa.usno.navy.mil/api/rstt/oneday?date='+standardDay+'&coords=39.1,-94.58&tz=-6&dst=false';
}
function minute(s){
  return typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):null;
}
const reject=reason=>Object.freeze({status:'REJECTED',reason,sourceClass:KC_SOLAR.class,...ELIGIBILITY});
/**
 * Schema-shaped fixture contract, not a confirmed raw provider decoder.
 * receipt is caller-supplied diagnostic provenance only; the URL/HTTP flags are NOT authentication.
 * Result contains no raw JSON or events, and cannot authorize a production operation.
 */
export function reviewKcSolarDay(receipt, nowMs){
  if(!record(receipt)||!validEpoch(nowMs))return reject('input');
  const date=standardDate(nowMs),endpoint=fixedRequest(date),got=receipt.receivedAtMs;
  if(!endpoint||receipt.url!==endpoint||receipt.status!==200||receipt.kind!=='SYNTHETIC_FIXTURE')return reject('scope-or-receipt');
  if(typeof receipt.contentType!=='string'||!/^application\/(?:json|geo\+json)(?:\s*;\s*charset=utf-8)?$/i.test(receipt.contentType))return reject('media-type');
  if(!validEpoch(got)||got>nowMs||nowMs-got>KC_SOLAR.receiptMaxMs||standardDate(got)!==date)return reject('receipt-age');
  const body=receipt.body;
  if(!record(body)||Object.hasOwn(body,'error')||body.apiversion!==KC_SOLAR.apiVersion||body.type!=='Feature')return reject('schema');
  const g=body.geometry,p=body.properties,d=p?.data;
  if(!record(g)||g.type!=='Point'||!Array.isArray(g.coordinates)||g.coordinates.length!==2||
     g.coordinates[0]!==KC_SOLAR.longitude||g.coordinates[1]!==KC_SOLAR.latitude||g.height!==0)return reject('coordinate-or-height');
  if(!record(p)||!record(d)||d.tz!==KC_SOLAR.standardOffsetHours||d.isdst!==false||
     d.year!==Number(date.slice(0,4))||d.month!==Number(date.slice(5,7))||d.day!==Number(date.slice(8,10)))return reject('date-or-zone');
  if(!Array.isArray(d.sundata)||d.sundata.length!==PHEN.length)return reject('solar-event-count');
  const byPhen=new Map();
  for(const row of d.sundata){
    if(!record(row)||!PHEN.includes(row.phen)||byPhen.has(row.phen))return reject('solar-event-id');
    const m=minute(row.time);if(m===null)return reject('solar-event-time');byPhen.set(row.phen,m);
  }
  const [dawn,rise,noon,set,dusk]=PHEN.map(x=>byPhen.get(x));
  if(!(dawn<rise&&rise<noon&&noon<set&&set<dusk))return reject('solar-event-order');
  // Broad fixture sanity bounds only; no ephemeris accuracy claim.
  if(rise-dawn<10||rise-dawn>90||dusk-set<10||dusk-set>90||set-rise<480||set-rise>960||
     noon-rise<180||set-noon<180)return reject('solar-event-plausibility');
  const midnight=isoDay(date)+6*HOUR, current=(nowMs-midnight)/60000;
  // Minute-labeled computed events are approximate. Never assert phase at minute-boundary ambiguity.
  const nearEventMinute=[dawn,rise,noon,set,dusk].some(x=>Math.abs(current-x)<1);
  const reviewBand=nearEventMinute?'BOUNDARY_UNCERTAIN':current<dawn?'BEFORE_CIVIL_DAWN':
    current<rise?'MORNING_CIVIL_TWILIGHT':current<set?'COMPUTED_DAYLIGHT':
    current<dusk?'EVENING_CIVIL_TWILIGHT':'AFTER_CIVIL_DUSK';
  return Object.freeze({status:'SYNTHETIC_REVIEW_ONLY',sourceClass:KC_SOLAR.class,standardDay:date,
    standardTimeOffsetHours:KC_SOLAR.standardOffsetHours,receiptAgeMs:nowMs-got,
    reviewBand,computedDaylightMinutes:set-rise,...ELIGIBILITY});
}
