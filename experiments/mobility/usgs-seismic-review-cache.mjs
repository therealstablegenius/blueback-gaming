// Single-process source review prototype, NOT a distributed Worker cache.
// No default transport, timers, polling, game import, persistent data or display.
// Construct once for a designated reviewer; restart/replicas cannot share limits.
import {reviewSeismicOnce} from './usgs-seismic-once.mjs';

export const MIN_REFRESH_MS=15*60_000;
const EXPIRE_MS=60*60_000;
const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<=8.64e15;
const accepted=r=>r.state==='FRESH_REVIEW'||r.state==='DELAYED_REVIEW';
const empty=(state,refreshState,lastAttemptState)=>({
  state,refreshState,lastAttemptState,source:'USGS ComCat summary',
  sourceClass:'CATALOG_REVIEW_ONLY',publicDisplayEligible:false,
  generatedAt:null,ageSeconds:null,regions:null,exclusions:null
});

export function createSeismicReviewCache({request,clock=Date.now,deadlineMs=10000}={}){
  if(typeof request!=='function'||typeof clock!=='function'||
      !Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>20000)
    throw new TypeError('Explicit source review transport and bounded deadline required');
  let cached=null,pending=null,lastClock=null,nextAllowed=0,blocked=null,lastAttemptState=null;
  const readClock=()=>{
    let n;
    try{n=clock();}catch{/* Invalid clock is a sticky stop, not a quota reset. */}
    if(!validTime(n)||(lastClock!==null&&n<lastClock)){
      blocked='CLOCK_UNVERIFIED';cached=null;return NaN;
    }
    lastClock=n;return n;
  };
  const snapshot=(now,refreshState)=>{
    if(blocked==='CLOCK_UNVERIFIED')return empty('INVALID_CLOCK',blocked,lastAttemptState);
    if(!cached)return empty('NO_REVIEW_DATA',refreshState,lastAttemptState);
    const age=now-cached.generated;
    if(age<0||age>EXPIRE_MS){
      cached=null;return empty('EXPIRED',refreshState,lastAttemptState);
    }
    return {...structuredClone(cached.result),state:age<=MIN_REFRESH_MS?'FRESH_REVIEW':'DELAYED_REVIEW',
      ageSeconds:age/1000,refreshState,lastAttemptState};
  };
  const refresh=async(start)=>{
    const result=await reviewSeismicOnce({request,clock:readClock,deadlineMs});
    const now=readClock();
    if(!validTime(now)||blocked==='CLOCK_UNVERIFIED')return;
    lastAttemptState=result.state;
    // Minimum interval measured from completion, including rejected/failed reads.
    nextAllowed=Math.max(nextAllowed,now+MIN_REFRESH_MS);
    if(result.state==='SOURCE_RATE_LIMITED'){
      const until=Date.parse(result.retryNotBefore??'');
      if(!validTime(until)||until<now)blocked='RATE_LIMIT_REVIEW_REQUIRED';
      else nextAllowed=Math.max(nextAllowed,until);
      return;
    }
    if(!accepted(result))return;
    const generated=Date.parse(result.generatedAt);
    if(!validTime(generated)||generated>now||generated>start+deadlineMs){
      lastAttemptState='INVALID_SOURCE_TIME';return;
    }
    if(cached&&generated<cached.generated){lastAttemptState='SOURCE_TIME_REGRESSION';return;}
    cached={generated,result};
  };
  return Object.freeze({
    async read(){
      const now=readClock();
      if(!validTime(now))return empty('INVALID_CLOCK','CLOCK_UNVERIFIED',lastAttemptState);
      if(pending){
        await pending;
        return snapshot(readClock(),blocked??'SHARED_ATTEMPT');
      }
      if(blocked)return snapshot(now,blocked);
      if(now<nextAllowed)
        return snapshot(now,accepted({state:lastAttemptState})?'CACHED_INTERVAL':'CACHED_AFTER_FAILURE');
      // Reserve synchronously before starting any request. Concurrent readers
      // await this one promise; no per-reader network paths.
      nextAllowed=now+MIN_REFRESH_MS;
      pending=Promise.resolve().then(()=>refresh(now)).catch(()=>{
        lastAttemptState='SOURCE_UNAVAILABLE';
        const completed=readClock();
        if(validTime(completed))nextAllowed=Math.max(nextAllowed,completed+MIN_REFRESH_MS);
      });
      try{await pending;}finally{pending=null;}
      return snapshot(readClock(),blocked??(accepted({state:lastAttemptState})?'ATTEMPT_ACCEPTED':'ATTEMPT_REJECTED'));
    }
  });
}
