// Offline synthetic qualification for a fixed public roadside monitoring site.
// No wire parser, network access, feed registration, live/cache eligibility.
export const SITE = 'MY1';
export const SPECIES = 'NO2';
export const HOUR_MS = 3600000;
export const MAX_SOURCE_AGE_MS = 2*HOUR_MS;
export const MAX_RECEIPT_AGE_MS = 30*60000;
export const PROPOSED_REFRESH_MS = 30*60000;
const DAY_MS=24*HOUR_MS;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const validClock=t=>Number.isSafeInteger(t)&&t>=0&&t<4102444800000; // fixture envelope through 2099
const date=t=>new Date(t).toISOString().slice(0,10);
function startEpoch(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:00:00Z$/.test(s))return NaN;
 const t=Date.parse(s);
 return validClock(t)&&new Date(t).toISOString()===s.slice(0,-1)+'.000Z'?t:NaN;
}
export function candidateRequest(receivedAtMs){
 if(!validClock(receivedAtMs)||receivedAtMs<DAY_MS||receivedAtMs+DAY_MS>=4102444800000)return null;
 const day=Math.floor(receivedAtMs/DAY_MS)*DAY_MS;
 const start=date(day-DAY_MS),end=date(day+DAY_MS);
 return {start,end,windowStartMs:day-DAY_MS,windowEndMs:day+DAY_MS,
  url:'https://api.erg.ic.ac.uk/AirQuality/Data/SiteSpecies/SiteCode=MY1/SpeciesCode=NO2/StartDate='+start+'/EndDate='+end+'/Json'};
}
const out=(status,reason,more={})=>({status,reason,sourceClass:'synthetic-hourly-roadside-NO2-fixture',
 liveEligible:false,cacheEligible:false,concentration:null,unit:null,quality:null,
 periodStartMs:null,periodEndMs:null,ageMs:null,incompleteCount:0,...more});
export function qualifyHourlyNO2(input){
 const hold=reason=>out('HELD',reason);
 if(!obj(input)||input.fixture!==true)return hold('fixture-only');
 const {source,httpStatus,receivedAtMs,nowMs,rows}=input,req=candidateRequest(receivedAtMs);
 if(!req||!validClock(nowMs)||nowMs<receivedAtMs)return hold('clock');
 if(httpStatus!==200||source!==req.url)return hold('source-or-http');
 if(!Array.isArray(rows)||rows.length<1||rows.length>48)return hold('batch-bound');
 let newest=null,incompleteCount=0;const seen=new Set();
 for(const row of rows){
  // Normalized synthetic convention, NOT a confirmed provider JSON schema.
  if(!obj(row)||row.site!==SITE||row.species!==SPECIES||row.interval!=='hourly'||
      row.kind!=='measurement')return hold('scope-or-kind');
  const start=startEpoch(row.periodStart);
  if(!Number.isFinite(start)||start<req.windowStartMs||start>=req.windowEndMs||start>receivedAtMs)
   return hold('observation-time');
  if(seen.has(start))return hold('ambiguous-duplicate');
  seen.add(start);
  const end=start+HOUR_MS;
  // A started but unfinished hour is not a complete hourly measurement.
  if(end>receivedAtMs){incompleteCount++;continue;}
  if(!newest||start>newest.start)newest={row,start,end};
 }
 if(!newest)return out('HELD','no-complete-hour',{incompleteCount});
 const {row,start,end}=newest,ageMs=nowMs-end;
 if(ageMs>MAX_SOURCE_AGE_MS||nowMs-receivedAtMs>MAX_RECEIPT_AGE_MS)
  return out('STALE','expired-complete-hour',{periodStartMs:start,periodEndMs:end,ageMs,incompleteCount});
 // Never substitute an older value when the newest completed hour is invalid.
 if(row.quality!=='P'&&row.quality!=='R')return hold('quality-unverified');
 if(row.unit!=='ug/m3')return hold('unit-unverified');
 if(typeof row.value!=='string'||row.value.length>24||!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(row.value))return hold('missing-or-invalid-value');
 const value=Number(row.value);
 if(!Number.isFinite(value)||value<0||value>1e6)return hold('fixture-envelope');
 return out('FIXTURE_CURRENT','synthetic-only',{concentration:value,unit:row.unit,quality:row.quality,
  periodStartMs:start,periodEndMs:end,ageMs,incompleteCount});
}
