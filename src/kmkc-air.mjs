// Licensed, normalized civil traffic adapter. No source credentials or aircraft identifiers leave the server.
export const AIRPORT={icao:'KMKC',name:'Kansas City Downtown Airport – Wheeler Field',lat:39.1229350,lon:-94.5928233,elevationM:756.9*.3048};
export const MAX_AGE=45000, POLL_MS=10000, LIMIT=48;
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const status=(state,now,attribution='')=>({airport:AIRPORT.icao,source:'OBSERVED',state,attribution,at:now,tracks:[]});
export function normalize(snapshot,now,attribution){
  if(!snapshot||!Array.isArray(snapshot.tracks)||!finite(snapshot.at,now-MAX_AGE,now+2000))return status('STALE',now,attribution);
  const tracks=[], seen=new Set();
  for(const t of snapshot.tracks.slice(0,1000)){
    // Upstream must explicitly certify redistribution eligibility and civilian-only data.
    // The ID must be an opaque rotating pseudonym, not a tail number, callsign or ICAO hex.
    if(!t||t.public_eligible!==true||t.civil!==true||typeof t.public_id!=='string'||!/^anon_[a-zA-Z0-9_-]{16,64}$/.test(t.public_id)||seen.has(t.public_id))continue;
    if(!finite(t.lat,38.97,39.28)||!finite(t.lon,-94.80,-94.39)||!finite(t.alt_msl_m,190,8000)||!finite(t.heading_deg,0,359.999999)||!finite(t.speed_mps,0,350)||!finite(t.ts_ms,now-MAX_AGE,now+2000)||typeof t.on_ground!=='boolean')continue;
    const d=Math.hypot((t.lat-AIRPORT.lat)*111320,(t.lon-AIRPORT.lon)*86400);
    if(d>15000)continue;
    seen.add(t.public_id);
    tracks.push({id:t.public_id,lat:t.lat,lon:t.lon,alt_msl_m:t.alt_msl_m,heading_deg:t.heading_deg,speed_mps:t.speed_mps,ts_ms:t.ts_ms,on_ground:t.on_ground,kind:['jet','prop','helicopter'].includes(t.kind)?t.kind:'aircraft',source:'OBSERVED'});
    if(tracks.length>=LIMIT)break;
  }
  return {...status('AVAILABLE',now,attribution),at:snapshot.at,tracks};
}
const json=(body,head=false,code=200)=>new Response(head?null:JSON.stringify(body),{status:code,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
// Cache the original observation timestamp, not the time it was served.
export function freshAtDelivery(body,now){
  if(body.state!=='AVAILABLE')return body;
  if(!finite(body.at,now-MAX_AGE,now+2000))return status('STALE',now,body.attribution);
  const tracks=body.tracks.filter(t=>finite(t.ts_ms,now-MAX_AGE,now+2000));
  if(!tracks.length&&body.tracks.length)return status('STALE',now,body.attribution);
  return {...body,tracks};
}
let held=null,pending=null;
export function forgetAir(){held=null;pending=null;}
export async function kmkcAir(request,env={},opt={}){
  const clock=opt.clock??(opt.now!==undefined?()=>opt.now:Date.now);
  const now=clock(),head=request.method==='HEAD';
  if(request.method!=='GET'&&!head)return json({error:'method'},false,405);
  if(env.KMKC_FEED_ENABLED!=='true'||!env.KMKC_FEED_URL||!env.KMKC_FEED_TOKEN||!env.KMKC_FEED_ATTRIBUTION)return json(status('NOT_CONFIGURED',now),head);
  let url;try{url=new URL(env.KMKC_FEED_URL);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{return json(status('NOT_CONFIGURED',now),head);}
  const attribution=String(env.KMKC_FEED_ATTRIBUTION).slice(0,250);
  const key=url.href+'|'+attribution;
  const token=env.KMKC_FEED_TOKEN;
  if(held?.key===key&&held.token===token&&now-held.at<POLL_MS&&now>=held.at)return json(freshAtDelivery(held.body,clock()),head);
  if(!pending||pending.key!==key||pending.token!==token){
    const promise=(async()=>{
      let body;
      try {
        const res=await (opt.fetch??fetch)(url.href,{headers:{Accept:'application/json',Authorization:'Bearer '+env.KMKC_FEED_TOKEN},redirect:'error',signal:AbortSignal.timeout(5000)});
        if(!res.ok)throw Error('provider');
        const raw=await res.text();if(raw.length>500000)throw Error('size');
        body=normalize(JSON.parse(raw),clock(),attribution);
      } catch {body=status('UNAVAILABLE',now,attribution);}
      held={key,token,at:clock(),body};return body;
    })();
    pending={key,token,promise};
    promise.finally(()=>{if(pending?.promise===promise)pending=null;});
  }
  return json(freshAtDelivery(await pending.promise,clock()),head);
}
