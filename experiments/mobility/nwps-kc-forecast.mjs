// Reserve-only source qualification; no runtime registration or automatic polling.
export const SOURCE_URL='https://api.water.noaa.gov/nwps/v1/gauges/KCDM7/stageflow/forecast';
export const STATION='KCDM7', REFRESH_MS=3600000,FRESH_MS=12*REFRESH_MS,EXPIRE_MS=36*REFRESH_MS,MAX_BYTES=65536;
const MAX_ROWS=120,HORIZON=14*24*REFRESH_MS;
const base=()=>({station:STATION,source:SOURCE_URL,sourceClass:'FORECAST',publicDisplayEligible:false,gameplayEligible:false,issueTime:null,ageSeconds:null,points:[],units:{stage:'ft (local gauge reference)',flow:'kcfs'}});
const unavailable=reason=>({...base(),status:'UNAVAILABLE',reason});
const clockOk=t=>Number.isSafeInteger(t)&&t>=Date.UTC(2000,0,1)&&t<=Date.UTC(2100,0,1);
function utc(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s))return null;const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString()===s.replace(/(?:\.(\d{1,3}))?Z$/,(_,f)=>'.'+(f||'').padEnd(3,'0')+'Z')?t:null;}
const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function decode(text,url){
 const fail=reason=>({reason});
 if(url!==SOURCE_URL)return fail('SOURCE_MISMATCH');
 if(typeof text!=='string'||text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)return fail('BODY_LIMIT');
 let p;try{p=JSON.parse(text)}catch{return fail('INVALID_JSON')}
 if(!obj(p)||p.primaryName!=='Stage'||p.primaryUnits!=='ft'||p.secondaryName!=='Flow'||p.secondaryUnits!=='kcfs'||!Array.isArray(p.data)||!p.data.length||p.data.length>MAX_ROWS)return fail('SCHEMA_OR_UNITS');
 for(const key of ['identifier','lid','LID','station','stationId','gaugeId'])if(key in p&&p[key]!==STATION)return fail('STATION_MISMATCH');
 // Body does not identify every gauge. Fixed final response URL is necessary.
 if(p.pedts!=='HGIFE'||p.wfo!=='EAX'||('product'in p&&p.product!=='forecast')||'observed'in p||'forecast'in p)return fail('PRODUCT_PROFILE');
 const issue=utc(p.issuedTime);if(issue===null)return fail('ISSUE_TIME');
 let previous=-1;const points=[];
 for(const r of p.data){
  if(!obj(r))return fail('ROW_SCHEMA');
  const time=utc(r.validTime),generated=utc(r.generatedTime);
  if(time===null||time<issue||time-issue>HORIZON||time<=previous)return fail('VALID_TIME_ORDER_OR_HORIZON');
  if(generated===null||generated<issue||generated>time)return fail('GENERATION_TIME');
  // Project sanity bounds only, not NOAA QC or a depth/velocity/absolute elevation.
  if(!num(r.primary,-100,1000))return fail('STAGE_VALUE');
  const flow=r.secondary===null||r.secondary===undefined?null:num(r.secondary,0,10000)?r.secondary:undefined;
  if(flow===undefined)return fail('FLOW_VALUE');
  points.push({time,generated,stageFt:r.primary,flowKcfs:flow});previous=time;
 }
 return {issue,points};
}
function present(d,now){
 if(!clockOk(now))return unavailable('INVALID_CLOCK');
 if(!d||d.reason)return unavailable(d?.reason||'NO_FORECAST');
 const age=now-d.issue;
 if(age<0)return unavailable('FUTURE_ISSUE');
 if(d.points.some(p=>p.generated>now))return unavailable('FUTURE_GENERATION');
 const label={...base(),issueTime:new Date(d.issue).toISOString(),ageSeconds:Math.floor(age/1000)};
 if(age>EXPIRE_MS)return {...label,status:'EXPIRED',reason:'ISSUE_AGE'};
 const points=d.points.filter(p=>p.time>=now).map(p=>({validTime:new Date(p.time).toISOString(),generatedTime:new Date(p.generated).toISOString(),stageFt:p.stageFt,flowKcfs:p.flowKcfs}));
 if(!points.length)return {...label,status:'UNAVAILABLE',reason:'HORIZON_ENDED'};
 const gen=points.map(p=>p.generatedTime).sort();
 return {...label,status:age<=FRESH_MS?'FRESH_FORECAST_REVIEW':'STALE_FORECAST_REVIEW',generatedTimeRange:[gen[0],gen.at(-1)],validTimeRange:[points[0].validTime,points.at(-1).validTime],points};
}
export function qualifyNwpsForecast(text,{finalUrl,nowMs}={}){return present(decode(text,finalUrl),nowMs)}
function retryAfter(v,now){
 if(typeof v!=='string')return now+REFRESH_MS;
 let at;if(/^\d+$/.test(v)){at=now+Number(v)*1000;if(!Number.isSafeInteger(at)||at>8.64e15)return Infinity;}else at=Date.parse(v);
 return Math.max(now+REFRESH_MS,Number.isFinite(at)?at:0);
}
async function read(response){
 const length=response.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BYTES))throw Error('size');
 const reader=response.body?.getReader();if(!reader)throw Error('stream');
 let n=0;const chunks=[];
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX_BYTES){await reader.cancel();throw Error('size')}chunks.push(value)}}finally{reader.releaseLock()}
 const combined=new Uint8Array(n);let at=0;for(const c of chunks){combined.set(c,at);at+=c.byteLength}return new TextDecoder('utf-8',{fatal:true}).decode(combined);
}
// Explicitly opt-in, injected fetch only. Process-local cache is NOT a shared
// production cache. No background task, client request or real-time game state.
export function createNwpsReviewCache({enabled=false,fetcher,clock=Date.now,timeoutMs=5000}={}){
 let pending=null,snapshot=null,next=0,last=-1,halted=false,failure=null;
 const configured=enabled===true&&typeof fetcher==='function'&&typeof clock==='function'&&Number.isSafeInteger(timeoutMs)&&timeoutMs>0&&timeoutMs<=15000;
 function now(){try{const t=clock();if(!clockOk(t)||t<last)return null;last=t;return t}catch{return null}}
 async function attempt(start){
  next=start+REFRESH_MS;
  try{
   const r=await fetcher(SOURCE_URL,{method:'GET',redirect:'error',credentials:'omit',headers:{accept:'application/json'},signal:AbortSignal.timeout(timeoutMs)});
   if(r.url!==SOURCE_URL||r.redirected===true){failure='SOURCE_MISMATCH';return}
   if(r.status===403){halted=true;failure='ACCESS_DENIED';void r.body?.cancel().catch(()=>{});return}
   if(r.status===429){const received=now();next=received===null?Infinity:retryAfter(r.headers.get('retry-after'),received);failure='RATE_LIMITED';void r.body?.cancel().catch(()=>{});return}
   if(r.status!==200||!/^application\/json(?:\s*;|\s*$)/i.test(r.headers.get('content-type')||'')){failure='RESPONSE_STATUS_OR_TYPE';return}
   const text=await read(r),received=now();
   if(received===null){failure='INVALID_CLOCK';return}
   const d=decode(text,r.url),p=present(d,received);
   if(!['FRESH_FORECAST_REVIEW','STALE_FORECAST_REVIEW'].includes(p.status)){failure=p.reason||'FORECAST_NOT_USABLE';return}
   if(snapshot&&d.issue<snapshot.issue){failure='ISSUE_REGRESSION';return}
   snapshot=d;failure=null;
  }catch{failure='TRANSPORT_OR_BODY_FAILURE'}
 }
 return {async get(){
  if(!configured)return unavailable('DISABLED');
  const start=now();if(start===null)return unavailable('INVALID_CLOCK');
  if(!pending&&!halted&&start>=next)pending=attempt(start).finally(()=>pending=null);
  if(pending)await pending;
  const delivery=now();if(delivery===null)return unavailable('INVALID_CLOCK');
  return {...present(snapshot,delivery),refreshStatus:failure||'OK',retryNotBefore:Number.isFinite(next)?new Date(next).toISOString():null,accessHalted:halted};
 }};
}
