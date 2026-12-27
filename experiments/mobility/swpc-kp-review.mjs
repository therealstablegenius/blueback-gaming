// Isolated review-only NOAA estimated Kp context. No fetch, timers, UI import,
// coordinates, personal data, navigation warnings, or simulation effects.
// The provider time_tag is zone-less in the sampled product; UTC is a review
// assumption, never public eligibility. Only the observed format is accepted.
export const SOURCE='https://services.swpc.noaa.gov/json/planetary_k_index_1m.json';
const MAX_BYTES=131072, MAX_ROWS=720, FRESH=10*60_000, EXPIRE=30*60_000;
const CLASS='PRELIMINARY_ESTIMATED_PLANETARY_KP_REVIEW';
const clock=v=>Number.isSafeInteger(v)&&v>=946684800000&&v<=4102444800000;
const keys=['estimated_kp','kp','kp_index','time_tag'];
const rowShape=r=>r&&typeof r==='object'&&!Array.isArray(r)&&
 Object.keys(r).sort().join(',')===keys.join(',');
const invalid=reason=>({state:'UNAVAILABLE',reason,sourceClass:CLASS,publicDisplayEligible:false,simulationInputEligible:false,estimate:null});
function tagTime(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00$/.test(s))return NaN;
 const t=Date.parse(s+'Z');
 return clock(t)&&new Date(t).toISOString().slice(0,19)===s?t:NaN;
}
function canonical(r){
 if(!rowShape(r)||typeof r.estimated_kp!=='number'||!Number.isFinite(r.estimated_kp)||
    r.estimated_kp<0||r.estimated_kp>9||!Number.isInteger(r.kp_index))return null;
 // NOAA reports two decimal places for 1/3 steps and uses P/M/Z suffixes.
 // Requiring all three numeric/notation fields to agree avoids interpreting a
 // different product or a malformed scale as the same preliminary estimate.
 const n=Math.round(r.estimated_kp*3), value=Number((n/3).toFixed(2));
 const k=Math.round(n/3), sign=n-k*3;
 if(Math.abs(r.estimated_kp-value)>1e-9||r.kp_index!==k||r.kp!==String(k)+(sign===0?'Z':sign>0?'P':'M'))return null;
 const t=tagTime(r.time_tag);
 return Number.isFinite(t)?{timeMs:t,estimatedKp:value,code:r.kp}:null;
}
// Caller-owned receipt from exact final HTTPS response with redirects disabled.
// No header time or receipt time substitutes for provider's time_tag.
export function parseKpReview({source,httpStatus,contentType,redirected,body,receiptMs}={}){
 const bad=reason=>Object.freeze({ok:false,reason});
 if(source!==SOURCE||httpStatus!==200||redirected!==false||typeof contentType!=='string'||
    !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(contentType.trim())||!clock(receiptMs))return bad('unverified source or receipt');
 if(typeof body!=='string'||new TextEncoder().encode(body).byteLength>MAX_BYTES)return bad('invalid or oversized response');
 let rows;try{rows=JSON.parse(body)}catch{return bad('invalid JSON')}
 if(!Array.isArray(rows)||!rows.length||rows.length>MAX_ROWS)return bad('invalid row count');
 let latest=null;
 for(const r of rows){
  const row=canonical(r);
  if(!row)return bad('invalid row/schema/scale');
  if(row.timeMs>receiptMs)return bad('future source time under UTC assumption');
  if(latest&&row.timeMs<=latest.timeMs)return bad('duplicate or unordered source times');
  latest=row;
 }
 // Retain just the aggregate last row and receipt, not the source history.
 return Object.freeze({ok:true,source:SOURCE,sourceClass:CLASS,receiptMs,sourceTimeMs:latest.timeMs,estimatedKp:latest.estimatedKp,
  code:latest.code,rowsValidated:rows.length,timeConvention:'UTC_ASSUMED_FOR_REVIEW'});
}
// Called on every use, including a cache hit. Freshness based on source time,
// independent of HTTP cache age; no early old response can be served as fresh.
export function reviewKpAt(snapshot,nowMs){
 if(!snapshot?.ok||snapshot.source!==SOURCE||snapshot.sourceClass!==CLASS||
    snapshot.timeConvention!=='UTC_ASSUMED_FOR_REVIEW'||!clock(nowMs)||!clock(snapshot.receiptMs)||
    !clock(snapshot.sourceTimeMs)||snapshot.sourceTimeMs>snapshot.receiptMs||nowMs<snapshot.receiptMs||
    !Number.isInteger(snapshot.rowsValidated)||snapshot.rowsValidated<1||snapshot.rowsValidated>MAX_ROWS)
    return invalid('invalid receipt, clock rollback or source');
 const n=Math.round(snapshot.estimatedKp*3);
 if(!canonical({time_tag:new Date(snapshot.sourceTimeMs).toISOString().slice(0,19),kp_index:Math.round(n/3),estimated_kp:snapshot.estimatedKp,kp:snapshot.code})||
   snapshot.sourceTimeMs%60000!==0)return invalid('invalid aggregate');
 const age=nowMs-snapshot.sourceTimeMs;
 if(age>EXPIRE)return invalid('source estimate expired');
 return {state:age<=FRESH?'FRESH_REVIEW':'DELAYED_REVIEW',sourceClass:CLASS,
  timeConvention:snapshot.timeConvention,sourceAgeSeconds:age/1000,receiptAgeSeconds:(nowMs-snapshot.receiptMs)/1000,
  estimate:{timeTagAssumedUTC:new Date(snapshot.sourceTimeMs).toISOString(),estimatedKp:snapshot.estimatedKp,code:snapshot.code},
  rowsValidated:snapshot.rowsValidated,publicDisplayEligible:false,simulationInputEligible:false,
  limitations:'Planetary estimate; not local aurora visibility, GPS reliability, aviation advice, forecast or observed local conditions.'};
}
