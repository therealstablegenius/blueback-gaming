// Observation-only candidate qualification, never a live adapter.
// No fetch, persistence, credentials, provider IDs, positions or tracks in output.
// Only call on an in-memory response from one manually corroborated public passenger service.
// The result is NOT a license, safety tool, dispatch product or permission to display.
const HOUR = 3_600_000;
const DAY = 86_400_000;
const MAX_AGE = 45_000;
const MAX_FUTURE = 2_000;
const RADIUS = 15_000;
const finite = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const integer = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const hour = 2, day = 48;
const reasons = () => Object.create(null);
const add = (bag, key) => {bag[key]=(bag[key]??0)+1;};
function freshTimestamp(v, now) {
  return finite(v, now-MAX_AGE, now+MAX_FUTURE);
}
function kmkcInScope(lat, lon) {
  // Mirrors the existing main adapter.
  return Math.hypot((lat-39.122935)*111320,(lon+94.5928233)*86400)<=RADIUS
    && finite(lat,38.97,39.28) && finite(lon,-94.80,-94.39);
}
function kmciInScope(lat,lon){
  // Dedicated draft #274. Deliberately not unioned with KMKC.
  const r=Math.PI/180,a=Math.sin((lat-39.2976036)*r/2)**2+
    Math.cos(lat*r)*Math.cos(39.2976036*r)*Math.sin((lon+94.7139058)*r/2)**2;
  return 6371008.8*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,a))))<=RADIUS;
}
function report(state, rejectionCounts = reasons()) {
  return {state, records:0, exactServiceMatches:0, freshDirectPositions:0,
    kmkcInScope:0, kmciInScope:0, clearFlags:0,
    scopedFreshClearCandidates:0, eligibleToDisplay:0, published:0,
    sourceClass:'OBSERVATION_QUALIFICATION_ONLY', freshnessSeconds:null, rejectionCounts};
}
// The service must have been selected from a currently due, independent schedule.
// In this tool, "verified" means manually corroborated exact operator callsign and
// scheduled public passenger service, NOT proof of identity or observed movement.
export function qualifyObservation({service,frame,now}={}) {
  if(!integer(now,1e12,1e15)||service?.verified!==true||service?.publicPassenger!==true||
     service?.currentlyDue!==true||typeof service?.operatorCallsign!=='string'||
     !/^[A-Z]{3}[0-9][0-9A-Z]{0,5}$/.test(service.operatorCallsign)){
    return report('NOT_QUALIFIED_SERVICE',{'unverified service or clock':1});
  }
  if(!Array.isArray(frame?.ac)||frame.ac.length>50||!integer(frame.total,0,50)||
     frame.total!==frame.ac.length) return report('INVALID_ENVELOPE',{'inconsistent bounded response':1});
  const out=report('REVIEW_ONLY');out.records=frame.ac.length;
  if(!freshTimestamp(frame.now,now)){
    out.state='STALE_OR_INVALID_ENVELOPE';
    out.rejectionCounts['invalid/stale original response timestamp']=Math.max(1,out.records);
    return out;
  }
  if(!frame.ac.length){out.state='NO_RECORDS';out.rejectionCounts['no record']=1;return out;}
  const matching=frame.ac.filter(a=>typeof a?.flight==='string'&&a.flight.trim()===service.operatorCallsign);
  out.exactServiceMatches=matching.length;
  if(out.records>matching.length)out.rejectionCounts['service mismatch']=out.records-matching.length;
  // A callsign is not a unique airframe identity. Multiple matching records are
  // ambiguous and never qualified; no tail/hex lookups are allowed.
  if(matching.length!==1||out.records!==matching.length){
    out.state=matching.length>1?'AMBIGUOUS_SERVICE':matching.length===1?'UNEXPECTED_EXTRA_RECORDS':'NO_EXACT_SERVICE';
    if(matching.length>1)out.rejectionCounts['ambiguous exact matches']=matching.length;
    return out;
  }
  const a=matching[0];
  const flagsClear=integer(a.dbFlags,0,0);
  if(flagsClear)out.clearFlags=1;else add(out.rejectionCounts,'missing/nonclear privacy flags');
  // seen_pos is the original position age, NOT seen (last message), lastPosition,
  // ctime, arrival schedule, estimated position or server receipt time.
  const positionAt=finite(a.seen_pos,0,MAX_AGE/1000)?frame.now-a.seen_pos*1000:NaN;
  const timeOK=freshTimestamp(positionAt,now);
  const sourceOK=a.type==='adsb_icao'&&
    (a.mlat===undefined||Array.isArray(a.mlat)&&a.mlat.length===0)&&
    (a.tisb===undefined||Array.isArray(a.tisb)&&a.tisb.length===0);
  const positionOK=finite(a.lat,-90,90)&&finite(a.lon,-180,180);
  if(!timeOK)add(out.rejectionCounts,'missing/stale/future original position time');
  if(!sourceOK)add(out.rejectionCounts,'not unequivocal direct ADS-B position');
  if(!positionOK)add(out.rejectionCounts,'no valid current coordinates');
  if(timeOK&&sourceOK&&positionOK){
    out.freshDirectPositions=1;
    out.freshnessSeconds=Math.round(Math.max(0,now-positionAt)/100)/10;
    out.kmkcInScope=Number(kmkcInScope(a.lat,a.lon));
    out.kmciInScope=Number(kmciInScope(a.lat,a.lon));
    if(!out.kmkcInScope&&!out.kmciInScope)add(out.rejectionCounts,'outside both scopes');
    if((out.kmkcInScope||out.kmciInScope)&&flagsClear)out.scopedFreshClearCandidates=1;
  }
  // Even a clear dbFlags=0 does not constitute affirmative public eligibility.
  // This no-network gate never issues a track or permits publication.
  add(out.rejectionCounts,'explicit redistribution eligibility/altitude datum not verified');
  return out;
}
// A pure budget preflight, not a scheduler. The caller must supply the complete
// aggregate attempt history of the sole poller (timestamps only, including all
// unsuccessful requests). Deny if the history or operator review is not affirmed.
// Keep a shared single-poller ledger; this function does not arrange atomicity.
export function checkObservationBudget({now,attemptTimes,completeHistory,solePoller,retryUntil=0,termsUnchanged}={}){
  if(!integer(now,1e12,1e15)||completeHistory!==true||solePoller!==true||termsUnchanged!==true||
     !Array.isArray(attemptTimes)||attemptTimes.length>100||!integer(retryUntil,0,1e15)||
     attemptTimes.some(t=>!integer(t,1e12,now))) return {allowed:false,reason:'unverified budget or terms'};
  const rolling=attemptTimes.filter(t=>t>now-HOUR).length;
  const utcBucket=Math.floor(now/DAY);
  const daily=attemptTimes.filter(t=>Math.floor(t/DAY)===utcBucket).length;
  if(retryUntil>now)return {allowed:false,reason:'provider backoff',rolling,daily};
  // A shared IP can reach the provider quota before our local allowance; no
  // retry or extra call is authorized by this count.
  if(rolling>=hour)return {allowed:false,reason:'hour cap',rolling,daily};
  if(daily>=day)return {allowed:false,reason:'day cap',rolling,daily};
  return {allowed:true,reason:'local ceiling only',rolling,daily};
}

// Retry-After is seconds or an HTTP-date. Missing/invalid values stop until next
// provider UTC bucket, conservatively; callers must not retry the failed request.
export function qualificationRetryUntil(header,now){
  if(!integer(now,1e12,1e15))return null;
  const nextBucket=(Math.floor(now/DAY)+1)*DAY;
  if(typeof header!=='string'||!header.trim())return nextBucket;
  const h=header.trim();
  if(/^\d+$/.test(h)){
    const s=Number(h);
    // A large valid server deadline may never be shortened to the next day.
    if(!Number.isSafeInteger(s)||s>(1e15-now)/1000)return 1e15;
    return Math.max(now+1000,now+s*1000);
  }else if(/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(h)){
    const d=Date.parse(h);if(integer(d,now+1,1e15))return d;
  }
  return nextBucket;
}
