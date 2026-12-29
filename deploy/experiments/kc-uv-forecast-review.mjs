// Offline, fixed-public-area EPA hourly UV forecast source review. No fetch or game wiring.
export const ZIP='64106', ZONE='America/Chicago';
export const REQUEST_URL='https://data.epa.gov/dmapservice/getEnvirofactsUVHOURLY/ZIP/64106/JSON';
export const RECEIPT_TTL_MS=60*60*1000, HORIZON_MS=6*60*60*1000;
const source='US EPA Envirofacts / NWS UV forecast';
const start=Date.UTC(2000,0,1),end=Date.UTC(2100,0,1);
const clock=x=>Number.isSafeInteger(x)&&x>=start&&x<end;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function local(ms){const p=Object.fromEntries(fmt.formatToParts(ms).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]));return [p.year,p.month,p.day,p.hour,p.minute,p.second];}
function day(ms){return local(ms).slice(0,3).join('-');}
const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
// Official schema documents local forecast time but not its exact encoding. Strict historical
// MMM/DD/YYYY hh AM/PM sample format; no guessing alternate formats or DST offsets.
function parseLocal(value){
 if(typeof value!=='string')return null;
 const m=/^([A-Z]{3})\/(\d{2})\/(\d{4}) (0[1-9]|1[0-2]) (AM|PM)$/.exec(value);
 if(!m)return null;
 const mo=months.indexOf(m[1])+1,y=Number(m[3]),d=Number(m[2]),h=Number(m[4])%12+(m[5]==='PM'?12:0);
 if(!mo||y<2000||y>=2100||d<1||d>31)return null;
 const matches=[];
 // Central civil time has these two offsets in the restricted modern date envelope;
 // round-trip through IANA/ICU rather than choosing the first plausible offset.
 for(const plus of [5,6]){
  const candidate=Date.UTC(y,mo-1,d,h+plus);
  if(clock(candidate)&&local(candidate).every((v,i)=>v===[y,mo,d,h,0,0][i]))matches.push(candidate);
 }
 return matches.length===1?matches[0]:null;
}
function unavailable(reason){return {status:'UNAVAILABLE',reason,source,dataClass:'FORECAST',publicDisplayEligible:false,providerIssueTimeUtc:null,forecastValidAtUtc:null,uvIndex:null};}
export function qualifyHourlyUv(input,nowMs){
 if(!record(input)||!clock(nowMs)||!clock(input.receivedAtMs)||input.receivedAtMs>nowMs)return unavailable('RECEIPT_CLOCK');
 if(input.status!==200||input.redirected!==false||input.requestUrl!==REQUEST_URL||input.responseUrl!==REQUEST_URL)return unavailable('TRANSPORT_OR_SCOPE');
 if(nowMs-input.receivedAtMs>=RECEIPT_TTL_MS)return unavailable('RECEIPT_EXPIRED');
 const receiptDay=day(input.receivedAtMs);
 if(day(nowMs)!==receiptDay)return unavailable('LOCAL_DATE_ROLLOVER');
 const rows=input.body;
 if(!Array.isArray(rows)||rows.length<1||rows.length>24)return unavailable('ROW_COUNT');
 let priorTime=-1,priorOrder=0,next=null;
 for(const row of rows){
  if(!record(row)||!(row.ZIP===ZIP||row.ZIP===64106))return unavailable('ROW_SCOPE');
  if(!Number.isSafeInteger(row.ORDER)||row.ORDER<=priorOrder)return unavailable('ORDER');
  const t=parseLocal(row.DATE_TIME);
  if(t===null||day(t)!==receiptDay||t<=priorTime)return unavailable('FORECAST_CLOCK_OR_ORDER');
  // Dimensionless index, broad fixture sanity screen, not a safety threshold or claimed range.
  if(!Number.isInteger(row.UV_VALUE)||row.UV_VALUE<0||row.UV_VALUE>30)return unavailable('VALUE');
  priorOrder=row.ORDER;priorTime=t;
  if(next===null&&t>=nowMs&&t-nowMs<=HORIZON_MS)next={t,uv:row.UV_VALUE};
 }
 if(next===null)return unavailable('NO_FUTURE_SLOT');
 return {
  status:'FORECAST_REVIEW_ONLY',reason:null,source,dataClass:'FORECAST',publicDisplayEligible:false,
  fixedArea:'Kansas City public downtown reference ZIP 64106',timeZone:ZONE,
  forecastValidAtUtc:new Date(next.t).toISOString(),uvIndex:next.uv,
  providerIssueTimeUtc:null,sourceFreshness:'UNVERIFIED_NO_ISSUANCE_TIMESTAMP',
  receivedAtUtc:new Date(input.receivedAtMs).toISOString(),receiptAgeMs:nowMs-input.receivedAtMs,
  receiptExpiresAtMs:input.receivedAtMs+RECEIPT_TTL_MS,
  purpose:'offline environmental forecast review only; not a measurement, safety advice or gameplay control'
 };
}
