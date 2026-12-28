// Reserve-only schema qualification for a single fixed public reporting-area row.
// No fetch, cache, runtime import, polling, health guidance or publication path.
export const SOURCE='https://files.airnowtech.org/airnow/today/reportingarea.dat';
export const SCOPE='Kansas City, Missouri (reporting area)';
const MIN=60000, MAX_AGE=120*MIN, MAX_RECEIPT_AGE=10*MIN;
const earliest=Date.UTC(2026,0,1),latest=Date.UTC(2100,0,1);
const local=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',
 year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
 hourCycle:'h23',timeZoneName:'short'});
function parts(ms){return Object.fromEntries(local.formatToParts(ms).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));}
function validClock(t){return Number.isSafeInteger(t)&&t>=earliest&&t<latest;}
function dateParts(v){
 if(!/^(?:0[1-9]|1[0-2])\/(?:0[1-9]|[12]\d|3[01])\/\d{2}$/.test(v))return null;
 const [m,d,y]=v.split('/').map(Number),year=2000+y,ms=Date.UTC(year,m-1,d),check=new Date(ms);
 if(year<2026||check.getUTCFullYear()!==year||check.getUTCMonth()+1!==m||check.getUTCDate()!==d)return null;
 return {m,d,year};
}
function sourceTime(date,hour,tz){
 const d=dateParts(date);
 if(!d||!/^([01]\d|2[0-3]):00$/.test(hour)||!['CST','CDT'].includes(tz))return null;
 const hh=Number(hour.slice(0,2)),ms=Date.UTC(d.year,d.m-1,d.d,hh+(tz==='CST'?6:5));
 if(!validClock(ms))return null;
 const p=parts(ms);
 if(Number(p.year)!==d.year||Number(p.month)!==d.m||Number(p.day)!==d.d||
    Number(p.hour)!==hh||p.minute!=='00'||p.timeZoneName!==tz)return null;
 return ms;
}
function category(value){
 if(value<=50)return 'Good';
 if(value<=100)return 'Moderate';
 if(value<=150)return 'Unhealthy for Sensitive Groups';
 if(value<=200)return 'Unhealthy';
 if(value<=300)return 'Very Unhealthy';
 return 'Hazardous';
}
const flags=Object.freeze({scope:SCOPE,sourceClass:'PRELIMINARY_HOURLY_AQI_SCHEMA',
 publicDisplayEligible:false,simulationEligible:false,persistentCacheEligible:false,
 actualObservationEligible:false,preliminary:true});
function deny(reason){return Object.freeze({...flags,status:'UNAVAILABLE',reason,qualifiedRows:0});}
// HTTP status/receipt metadata must come from a future verified transport; no proof is inferred
// from caller input. An accepted row is still ONLY an in-memory schema result.
export function qualifyKcAirNowRecord(input){
 if(!input||typeof input!=='object')return deny('missing-input');
 const {source,row,httpStatus,receiptMs,nowMs}=input;
 if(source!==SOURCE)return deny('source-mismatch');
 if(httpStatus!==200)return deny('unverified-http-result');
 if(!validClock(receiptMs)||!validClock(nowMs)||receiptMs>nowMs||nowMs-receiptMs>MAX_RECEIPT_AGE)
    return deny('review-receipt-invalid-or-expired');
 if(typeof row!=='string'||row.length>1024||!/^[\x20-\x7e]+$/.test(row))return deny('invalid-single-row');
 const f=row.split('|');
 if(f.length!==17)return deny('field-count');
 // Ignore all non-KC areas, even alternate cities with the same name.
 if(f[7]!=='Kansas City'||f[8]!=='MO')return deny('scope-mismatch');
 // The sequence alone is ambiguous: zero is also a forecast.
 if(f[5]!=='O'||f[4]!=='0')return deny('not-hourly-observation');
 if(f[6]!=='Y')return deny('primary-flag-not-confirmed');
 if(!['PM2.5','PM10','OZONE'].includes(f[11]))return deny('pollutant-unsupported');
 // Centroids are provider metadata only; never emitted, stored or inferred as player locations.
 if(!/^-?\d{1,3}(?:\.\d{1,8})?$/.test(f[9])||Math.abs(Number(f[9]))>90||
    !/^-?\d{1,3}(?:\.\d{1,8})?$/.test(f[10])||Math.abs(Number(f[10]))>180)
    return deny('invalid-reporting-area-metadata');
 if(!/^\d{1,3}$/.test(f[12])||Number(f[12])>500||
    f[13]!==category(Number(f[12])))return deny('invalid-aqi-or-category');
 if(f[14]!=='No'||f[15]!==''||!f[16].trim()||f[16].length>100)
    return deny('advisory-or-attribution-review-required');
 const t=sourceTime(f[1],f[2],f[3]),issue=dateParts(f[0]),rp=parts(receiptMs);
 if(!issue||issue.year!==Number(rp.year)||issue.m!==Number(rp.month)||issue.d!==Number(rp.day)||
    t===null||t>receiptMs)return deny('source-time-or-issue-date');
 const ageMs=nowMs-t;
 if(ageMs>MAX_AGE)return deny('source-stale');
 // No raw values, narratives, station/area coordinates, or provider row retained in result.
 return Object.freeze({...flags,status:'SCHEMA_REVIEW_ONLY',qualifiedRows:1,
    sourceTimestampMs:t,sourceAgeMs:ageMs,receiptAgeMs:nowMs-receiptMs});
}
