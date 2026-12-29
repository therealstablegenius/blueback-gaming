// Offline source-qualification experiment only. No fetch, cache, UI, game input or live data.
export const SOURCE = Object.freeze({
  station:"415:CO:SNTL",name:"Copper Mountain",host:"wcc.sc.egov.usda.gov",
  report:"https://wcc.sc.egov.usda.gov/reportGenerator/view/customSingleStationReport/daily/415%3Aco%3ASNTL/-7%2C0/WTEQ%3A%3Avalue%2CSNWD%3A%3Avalue%2CPREC%3A%3Avalue%2CTOBS%3A%3Avalue%2CTMAX%3A%3Avalue%2CTMIN%3A%3Avalue%2CTAVG%3A%3Avalue",
  timeBasis:"PST-fixed-UTC-08:00",period:"DAILY_START_OF_DAY",units:"in"
});
const H=3600000,D=24*H,MAX_RECEIPT=6*H,MAX_REPORT=12*H,MAX_ROWS=16;
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const exact=(x,keys)=>plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const validMs=x=>Number.isSafeInteger(x)&&x>=Date.UTC(2000,0,1)&&x<Date.UTC(2100,0,1);
function dayAnchor(date) {
  if(typeof date!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))return null;
  const utc=Date.parse(date+"T08:00:00.000Z");
  return validMs(utc)&&new Date(utc).toISOString().slice(0,10)===date?utc:null;
}
function dayLabel(ms){return new Date(ms-8*H).toISOString().slice(0,10);}
const flags=()=>({actualObservation:false,cacheEligible:false,displayEligible:false,simulationEligible:false,roadConditionEligible:false});
const deny=reason=>({status:"unavailable",reason,sourceClass:"synthetic-review-only",...flags()});
const RKEYS=["station","period","date","element","unit","value","quality","flags"];
// Strict fixture envelope: not the AWDB JSON, report HTML or CSV schema.
// Start-of-day anchor is conservative date provenance, NOT an exact sampling time.
export function qualifySnowpackReview(input,now) {
  if(!validMs(now))return deny("invalid-clock");
  if(!exact(input,["fixture","source","station","period","timeBasis","reportAsOfMs","reviewedAtMs","complete","rows"])||
    input.fixture!=="synthetic-normalized-daily-review"||input.source!==SOURCE.report||
    input.station!==SOURCE.station||input.period!==SOURCE.period||input.timeBasis!==SOURCE.timeBasis||
    input.complete!==true)return deny("wrong-source-or-incomplete-review");
  const {reportAsOfMs,reviewedAtMs,rows}=input;
  if(!validMs(reportAsOfMs)||!validMs(reviewedAtMs)||reportAsOfMs>reviewedAtMs||reviewedAtMs>now||
    now-reviewedAtMs>MAX_RECEIPT||now-reportAsOfMs>MAX_REPORT)return deny("invalid-or-stale-review-clock");
  if(!Array.isArray(rows)||rows.length<2||rows.length>MAX_ROWS)return deny("invalid-row-bound");
  const reportDay=dayAnchor(dayLabel(reportAsOfMs)), byDay=new Map();
  for(const row of rows) {
    if(!exact(row,RKEYS)||row.station!==SOURCE.station||row.period!==SOURCE.period||
      !["SNWD","WTEQ"].includes(row.element)||row.unit!==SOURCE.units)return deny("wrong-row-schema");
    const anchor=dayAnchor(row.date);
    if(anchor===null||anchor>reportDay||reportDay-anchor>7*D)return deny("invalid-report-date");
    let pair=byDay.get(anchor);if(!pair){pair=new Map();byDay.set(anchor,pair);}
    if(pair.has(row.element))return deny("duplicate-element-date");
    pair.set(row.element,row);
  }
  // Do not silently promote an earlier complete pair past a newer missing/flagged row.
  const anchor=Math.max(...byDay.keys()),pair=byDay.get(anchor),depth=pair.get("SNWD"),swe=pair.get("WTEQ");
  if(!depth||!swe)return deny("newest-day-pair-incomplete");
  for(const row of [depth,swe]){
    // Explicit fixture quality only; absence of an actual provider flag is not clearance.
    if(row.quality!=="provisional-reviewed-fixture"||!Array.isArray(row.flags)||row.flags.length!==0)
      return deny("newest-day-quality-unverified");
    // Broad bounded sanity checks for fixtures, not empirical station validation.
    if(typeof row.value!=="number"||!Number.isFinite(row.value)||row.value<0||row.value>1000)
      return deny("newest-day-value-invalid");
  }
  if(swe.value>depth.value)return deny("inconsistent-paired-values");
  const ageMs=now-anchor;if(ageMs<0||ageMs>=2*D)return deny("daily-anchor-expired");
  const status=ageMs>=D?"previous-day-delayed-fixture":"same-day-fixture";
  return {status,reason:null,sourceClass:"synthetic-review-only",station:SOURCE.station,
    date:depth.date,dayAnchorUtc:new Date(anchor).toISOString(),anchorAgeMs:ageMs,
    depthIn:depth.value,sweIn:swe.value,quality:"provisional-fixture",...flags()};
}
