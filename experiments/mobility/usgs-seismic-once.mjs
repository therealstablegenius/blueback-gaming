// Source qualification only; no runtime import, scheduled fetch, cache, retry,
// raw data output or public display. Caller owns cadence and source rights.
import {SOURCE_URL, MAX_BYTES, reviewSeismicContext} from './usgs-seismic-context.mjs';
const fail = (state, extras={}) => ({state,source:'USGS ComCat summary',
  sourceClass:'CATALOG_REVIEW_ONLY',publicDisplayEligible:false,
  generatedAt:null,ageSeconds:null,regions:null,exclusions:null,...extras});
const allowedType = value => typeof value === 'string' &&
  ['application/json','application/geo+json'].includes(value.split(';')[0].trim().toLowerCase());
const safeClock = n => Number.isSafeInteger(n) && n>0 && n<=8.64e15;
const MAX_CHUNKS = 8192;
const retryDate = (value,now) => {
  if(typeof value!=='string'||!safeClock(now))return null;
  const h=value.trim();
  const ms=/^\d+$/.test(h)?now+Number(h)*1000:
    /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(h)?Date.parse(h):NaN;
  return safeClock(ms)&&ms>=now?new Date(ms).toISOString():null;
};

// Only an explicitly provided transport may perform the one request. Pin
// authority and path; refuse redirects, omit credentials and never retry.
// Deadline spans acquisition AND body; AbortSignal passed to native fetch.
// Return only bounded status and parser-derived aggregates, not body or errors.
export async function reviewSeismicOnce({request,clock=Date.now,deadlineMs=10000}={}) {
  if(typeof request!=='function'||typeof clock!=='function'||
      !Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>20000)
    return fail('INVALID_TRANSPORT_OPTIONS');
  let start;
  try{start=clock();}catch{return fail('INVALID_CLOCK');}
  if(!safeClock(start))return fail('INVALID_CLOCK');
  const controller=new AbortController();
  let timer, reader, response, timedOut=false, finished=false;
  const cancel=()=>{
    controller.abort();
    try { if(reader) Promise.resolve(reader.cancel()).catch(()=>{});
      else if(response?.body) Promise.resolve(response.body.cancel()).catch(()=>{});
    }catch{/* Fail-closed result already chosen. */}
  };
  const work=async()=>{
    response=await request(SOURCE_URL,{method:'GET',redirect:'error',credentials:'omit',
      cache:'no-store',headers:{accept:'application/geo+json, application/json'},signal:controller.signal});
    if(timedOut) { cancel();return fail('SOURCE_TIMEOUT'); }
    if(response?.url!==SOURCE_URL||response.redirected!==false)return fail('SOURCE_MISMATCH');
    const status=response.status;
    if(!Number.isInteger(status)||status<100||status>599)return fail('INVALID_HTTP_RESPONSE');
    if(status===429){
      let received;
      try{received=clock();}catch{/* Unknown deadline: operator review required. */}
      return fail('SOURCE_RATE_LIMITED',{httpStatus:429,
        retryNotBefore:safeClock(received)&&received>=start?retryDate(response.headers?.get('retry-after'),received):null});
    }
    if(status!==200)return fail('HTTP_UNAVAILABLE',{httpStatus:status});
    if(!allowedType(response.headers?.get('content-type')))return fail('INVALID_CONTENT_TYPE');
    const length=response.headers.get('content-length');
    // This is only a preflight; streaming decoded bytes are always bounded,
    // even for compressed responses or inaccurate/missing Content-Length.
    if(length!==null&&(!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length))||
      Number(length)>MAX_BYTES))return fail('INVALID_SIZE');
    if(typeof response.body?.getReader!=='function')return fail('MISSING_BODY');
    reader=response.body.getReader();
    let count=0, chunksRead=0; const decoder=new TextDecoder('utf-8',{fatal:true});const chunks=[];
    for(;;){
      const {done,value}=await reader.read();
      if(timedOut)return fail('SOURCE_TIMEOUT');
      if(done)break;
      if(!(value instanceof Uint8Array)||value.length===0)return fail('INVALID_HTTP_RESPONSE');
      count+=value.length;
      if(++chunksRead>MAX_CHUNKS||count>MAX_BYTES)return fail('INVALID_SIZE');
      try{chunks.push(decoder.decode(value,{stream:true}));}catch{return fail('INVALID_ENCODING');}
    }
    try{chunks.push(decoder.decode());}catch{return fail('INVALID_ENCODING');}
    let now;
    try{now=clock();}catch{return fail('INVALID_CLOCK');}
    if(!safeClock(now)||now<start)return fail('INVALID_CLOCK');
    const reviewed=reviewSeismicContext({body:chunks.join(''),finalUrl:response.url,now});
    finished=true;
    return {...reviewed,httpStatus:200,receivedBytes:count};
  };
  const timeout=new Promise(resolve=>{timer=setTimeout(()=>{
    timedOut=true;cancel();resolve(fail('SOURCE_TIMEOUT'));
  },deadlineMs);});
  try{return await Promise.race([work().catch(()=>fail(timedOut?'SOURCE_TIMEOUT':'SOURCE_UNAVAILABLE')),timeout]);}
  finally{clearTimeout(timer);if(!finished)cancel();}
}
