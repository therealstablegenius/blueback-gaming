// Independent, default-off read-only MCI adapter. Upstream must be an authorized normalized
// source, not a raw ADS-B receiver, scrape, private aircraft or flight identity lookup.
import {KMCI,distanceFromMci} from '../axiom0-casino/floor/kc3d/kmci-reference.js';
export const MAX_AGE=45000,POLL_MS=10000,LIMIT=48;
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const status=(state,now,attribution='')=>({airport:KMCI.icao,source:'OBSERVED',state,attribution,at:now,tracks:[]});
export function normalizeMci(snapshot,now,credit){
  if(snapshot?.airport!==KMCI.icao||!Array.isArray(snapshot.tracks))return status('UNAVAILABLE',now,credit);
  if(!finite(snapshot.at,now-MAX_AGE,now+2000))return status('STALE',now,credit);
  const tracks=[],seen=new Set();
  for(const t of snapshot.tracks.slice(0,1000)){
    if(!t||t.public_eligible!==true||t.civil!==true||t.scheduled_commercial!==true||typeof t.public_id!=='string'||!/^anon_[a-zA-Z0-9_-]{16,64}$/.test(t.public_id)||seen.has(t.public_id))continue;
    if(!finite(t.lat,-90,90)||!finite(t.lon,-180,180)||distanceFromMci(t.lat,t.lon)>KMCI.radiusM||!finite(t.alt_msl_m,190,8000)||!finite(t.heading_deg,0,359.999999)||!finite(t.speed_mps,0,350)||!finite(t.ts_ms,now-MAX_AGE,Math.min(now+2000,snapshot.at+2000))||typeof t.on_ground!=='boolean')continue;
    seen.add(t.public_id);
    tracks.push({id:t.public_id,lat:t.lat,lon:t.lon,alt_msl_m:t.alt_msl_m,heading_deg:t.heading_deg,speed_mps:t.speed_mps,ts_ms:t.ts_ms,on_ground:t.on_ground,kind:['jet','prop'].includes(t.kind)?t.kind:'aircraft',source:'OBSERVED'});
    if(tracks.length>=LIMIT)break;
  }
  return {...status('AVAILABLE',snapshot.at,credit),tracks};
}
const json=(body,head=false,code=200)=>new Response(head?null:JSON.stringify(body),{status:code,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
let held=null,pending=null;
export function forgetMci(){held=null;pending=null;}
export async function kmciAir(request,env={},opt={}){
  const now=opt.now??Date.now(),head=request.method==='HEAD';
  if(request.method!=='GET'&&!head)return json({error:'method'},false,405);
  if(env.KMCI_FEED_ENABLED!=='true'||!env.KMCI_FEED_URL||!env.KMCI_FEED_TOKEN||!env.KMCI_FEED_ATTRIBUTION)return json(status('NOT_CONFIGURED',now),head);
  let url;try{url=new URL(env.KMCI_FEED_URL);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error();}catch{return json(status('NOT_CONFIGURED',now),head);}
  const credit=String(env.KMCI_FEED_ATTRIBUTION).slice(0,250),token=env.KMCI_FEED_TOKEN;
  const key=JSON.stringify([url.href,credit,token]);
  if(held?.key===key&&now>=held.at&&now-held.at<POLL_MS){
    // Revalidate the snapshot/track age at delivery, not only at acquisition.
    return json(held.snapshot?normalizeMci(held.snapshot,now,credit):held.body,head);
  }
  if(!pending||pending.key!==key){
    const entry={key,promise:null};
    entry.promise=(async()=>{
      let body,snapshot=null;
      try{
        const res=await (opt.fetch??fetch)(url.href,{headers:{Accept:'application/json',Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(5000)});
        if(!res.ok)throw Error('provider');
        const raw=await res.text();if(raw.length>500000)throw Error('size');
        const parsed=JSON.parse(raw);body=normalizeMci(parsed,now,credit);
        // Cache only sanitized eligible observations; never retain provider identity fields.
        if(body.state==='AVAILABLE')snapshot={airport:KMCI.icao,at:body.at,tracks:body.tracks.map(t=>({...t,public_id:t.id,public_eligible:true,civil:true,scheduled_commercial:true}))};
      }catch{body=status('UNAVAILABLE',now,credit);}
      if(pending===entry)held={key,at:now,body,snapshot};
      return {body,snapshot};
    })();pending=entry;
    entry.promise.finally(()=>{if(pending===entry)pending=null;});
  }
  const result=await pending.promise;
  return json(result.snapshot?normalizeMci(result.snapshot,now,credit):result.body,head);
}
