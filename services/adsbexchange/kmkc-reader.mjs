// Server-only ADS-B Exchange enterprise reader. No area-wide or unrestricted requests.
// The integrator must supply separately verified commercial passenger eligibility,
// display rights, altitude conversion and a persistent account-wide budget reservation.
// No credentials or raw identifiers are ever returned by this module.
import {createHmac} from 'node:crypto';
const BASE='https://gateway.adsbexchange.com/api/aircraft/v2/icao/';
const AGE=45000,MAX_CANDIDATES=2,MAX_REVIEW=6*3600000;
const valid=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const hex=v=>typeof v==='string'&&/^[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
const callsign=v=>typeof v==='string'&&/^[A-Z]{3}[0-9]{1,4}[A-Z]?$/.test(v.trim().toUpperCase())?v.trim().toUpperCase():null;
const state=(state,at)=>({state,at,tracks:[]});
const milliseconds=v=>valid(v,1e12,1e13)?v:valid(v,1e9,1e10)?v*1000:NaN;
function eligibility(records,now){
  if(!Array.isArray(records)||records.length>MAX_CANDIDATES)return [];
  const out=[],seen=new Set();
  for(const r of records){
    const id=hex(r?.hex),flight=callsign(r?.callsign);
    if(!id||!flight||seen.has(id)||r.commercialPassenger!==true||r.publicDisplayApproved!==true||r.airport!=='KMKC'||!valid(r.expiresAt,now+1,now+MAX_REVIEW))continue;
    seen.add(id);out.push({id,flight,expiresAt:r.expiresAt});
  }
  return out;
}
export function normalizeAdsbExchange(payload,{approved,now,key,toMsl}){
  const generated=milliseconds(payload?.now);
  if(!Array.isArray(payload?.ac)||payload.ac.length>MAX_CANDIDATES||!valid(generated,now-AGE,now+2000))return state('STALE',now);
  const tracks=[],seen=new Set();
  for(const a of payload.ac){
    const id=hex(a?.hex),review=approved.find(x=>x.id===id&&x.flight===callsign(a.flight)&&x.expiresAt>now);
    // Unknown or any set privacy/military flags, emergency, rough/derived fixes are excluded.
    if(!review||seen.has(id)||a.dbFlags!==0||a.type!=='adsb_icao'||a.emergency!=='none'||a.alt_baro==='ground'||!valid(a.seen_pos,0,45))continue;
    if(!valid(a.lat,38.97,39.28)||!valid(a.lon,-94.80,-94.39)||Math.hypot((a.lat-39.122935)*111320,(a.lon+94.5928233)*86400)>15000)continue;
    if(!valid(a.alt_geom,-1000,30000)||!valid(a.track,0,359.999999)||!valid(a.gs,0,680))continue;
    const ts=generated-a.seen_pos*1000;
    if(!valid(ts,now-AGE,now+2000))continue;
    let alt;try{alt=toMsl({lat:a.lat,lon:a.lon,geometricFeet:a.alt_geom});}catch{continue;}
    if(!valid(alt,190,8000))continue;
    const public_id='anon_'+createHmac('sha256',key).update(String(Math.floor(now/900000))+'|'+id).digest('base64url').slice(0,32);
    seen.add(id);
    tracks.push({public_id,public_eligible:true,civil:true,lat:a.lat,lon:a.lon,alt_msl_m:alt,heading_deg:a.track,speed_mps:a.gs*.514444,ts_ms:ts,on_ground:false,kind:'aircraft'});
  }
  return {state:'AVAILABLE',at:generated,tracks};
}
function fresh(frame,now,validUntil){
  if(frame.state!=='AVAILABLE')return frame;
  if(now>=validUntil||!valid(frame.at,now-AGE,now+2000))return state('STALE',now);
  const tracks=frame.tracks.filter(t=>valid(t.ts_ms,now-AGE,now+2000));
  return !tracks.length&&frame.tracks.length?state('STALE',now):{...frame,tracks};
}
export function createAdsbExchangeReader({enabled=false,displayRightsConfirmed=false,apiKey,pseudonymKey,approvedRecords=[],altitudeDatumVerified=false,toMsl,reserveAttempt,fetcher=fetch,clock=Date.now,intervalMs=30000}={}){
  let held=null,pending=null,next=0,expiry=0,scope=null;
  const ready=enabled===true&&displayRightsConfirmed===true&&altitudeDatumVerified===true&&typeof toMsl==='function'&&typeof reserveAttempt==='function'&&typeof apiKey==='string'&&apiKey.length>=16&&typeof pseudonymKey==='string'&&pseudonymKey.length>=32&&Number.isSafeInteger(intervalMs)&&intervalMs>=30000;
  async function acquire(now){
    const approved=eligibility(approvedRecords,now);
    if(!ready||!approved.length){held=null;scope=null;return state('NOT_CONFIGURED',now);}
    const currentScope=JSON.stringify(approved);if(scope!==currentScope){held=null;scope=currentScope;}
    if(now<next)return held?fresh(held,now,expiry):state('UNAVAILABLE',now);
    next=now+intervalMs; // set even if budget check/network fails.
    // Reserve once before each licensed request, even if the call later fails.
    try{if(await reserveAttempt(now)!==true)return state('BUDGET_BLOCKED',clock());}catch{return state('BUDGET_BLOCKED',clock());}
    const stillEligible=approved.filter(a=>a.expiresAt>clock());if(!stillEligible.length)return state('NOT_CONFIGURED',clock());
    try{
      const url=BASE+stillEligible.map(a=>a.id).join(',');
      const res=await fetcher(url,{method:'GET',headers:{Accept:'application/json','Accept-Encoding':'gzip','api-auth':apiKey},redirect:'error',signal:AbortSignal.timeout(5000)});
      if(!res.ok){
        const delay=Number(res.headers.get('Retry-After')),date=Date.parse(res.headers.get('Retry-After')??'');
        next=Math.max(next,clock()+(res.status===401||res.status===403||res.status===402?3600000:300000),Number.isFinite(delay)?clock()+delay*1000:0,Number.isFinite(date)?date:0);
        held=null;return state('UNAVAILABLE',clock());
      }
      const raw=await res.text();if(raw.length>100000)throw Error('oversize');
      const frame=normalizeAdsbExchange(JSON.parse(raw),{approved:stillEligible,now:clock(),key:pseudonymKey,toMsl});
      expiry=Math.min(...stillEligible.map(a=>a.expiresAt));held=frame;
      return fresh(frame,clock(),expiry);
    }catch{held=null;next=Math.max(next,clock()+300000);return state('UNAVAILABLE',clock());}
  }
  return async()=>{
    if(!pending){pending=acquire(clock()).finally(()=>{pending=null;});}
    const frame=await pending,at=clock();
    if(frame.state==='AVAILABLE'&&scope!==JSON.stringify(eligibility(approvedRecords,at))){held=null;return state('STALE',at);}
    return fresh(frame,at,expiry);
  };
}
