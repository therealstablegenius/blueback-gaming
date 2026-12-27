// Licensed, normalized civil traffic adapter. No source credentials or aircraft identifiers leave the server.
export const AIRPORT={icao:'KMKC',name:'Kansas City Downtown Airport – Wheeler Field',lat:39.1229350,lon:-94.5928233,elevationM:756.9*.3048};
export const MAX_AGE=45000, POLL_MS=10000, LIMIT=48;
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const status=(state,now,attribution='')=>({airport:AIRPORT.icao,source:'OBSERVED',state,attribution,at:now,tracks:[]});
// Internal matching only: registration is never part of published telemetry or model URLs.
const TYPES=Object.freeze({C172:'C172',C182:'C182',PA28:'PA28',BE36:'BE36',BE58:'BE58',PA34:'PA34',BE20:'BE20',B350:'B350',C208:'C208',PC12:'PC12',C510:'C510',C525:'C525',C56X:'C56X',C680:'C680',LJ45:'LJ45',CL60:'CL60',GLF5:'GLF5',GLEX:'GLEX',A320:'A320',B738:'B738',E75L:'E75L',R44:'R44',B407:'B407',EC35:'EC35'});
const CLASS=Object.freeze({prop:'LIGHT_PROP',jet:'BUSINESS_JET',helicopter:'HELICOPTER',aircraft:'GENERIC'});
const registration=x=>typeof x==='string'&&/^N[1-9][0-9]{0,4}[A-HJ-NP-Z]{0,2}$/.test(x.trim().toUpperCase())&&x.trim().length<=6?x.trim().toUpperCase():null;
export function readTailRegistry(raw){
  const out=new Map();
  try{const data=JSON.parse(raw||'{}');if(!data||Array.isArray(data)||typeof data!=='object')return out;
    for(const [tail,type] of Object.entries(data).slice(0,10000)){const n=registration(tail);if(n&&typeof type==='string'&&Object.hasOwn(TYPES,type))out.set(n,type);}
  }catch{}return out;
}
export function aircraftAsset(t,registry=new Map()){
  const reported=typeof t.aircraft_type==='string'?t.aircraft_type.trim().toUpperCase():'';
  const tail=t.registration_eligible===true?registration(t.registration):null;
  const matched=tail?registry.get(tail):null;
  if(matched&&Object.hasOwn(TYPES,matched)&&(!reported||matched===reported))return {asset_id:matched,asset_match:'TAIL_REGISTRY'};
  if(Object.hasOwn(TYPES,reported))return {asset_id:TYPES[reported],asset_match:'REPORTED_TYPE'};
  return {asset_id:Object.hasOwn(CLASS,t.kind)?CLASS[t.kind]:'GENERIC',asset_match:'CLASS_ONLY'};
}
export function normalize(snapshot,now,attribution,registry=new Map()){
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
    tracks.push({id:t.public_id,lat:t.lat,lon:t.lon,alt_msl_m:t.alt_msl_m,heading_deg:t.heading_deg,speed_mps:t.speed_mps,ts_ms:t.ts_ms,on_ground:t.on_ground,kind:['jet','prop','helicopter'].includes(t.kind)?t.kind:'aircraft',...aircraftAsset(t,registry),airport_relation:t.destination_icao==='KMKC'&&t.origin_icao!=='KMKC'?'INBOUND':t.origin_icao==='KMKC'&&t.destination_icao!=='KMKC'?'OUTBOUND':'UNKNOWN',source:'OBSERVED'});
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
  const token=env.KMKC_FEED_TOKEN,registryKey=env.KMKC_TAIL_ASSET_REGISTRY??'';
  if(held?.key===key&&held.token===token&&held.registryKey===registryKey&&now-held.at<POLL_MS&&now>=held.at)return json(freshAtDelivery(held.body,clock()),head);
  if(!pending||pending.key!==key||pending.token!==token||pending.registryKey!==registryKey){
    const promise=(async()=>{
      let body;
      try {
        const res=await (opt.fetch??fetch)(url.href,{headers:{Accept:'application/json',Authorization:'Bearer '+env.KMKC_FEED_TOKEN},redirect:'error',signal:AbortSignal.timeout(5000)});
        if(!res.ok)throw Error('provider');
        const raw=await res.text();if(raw.length>500000)throw Error('size');
        body=normalize(JSON.parse(raw),clock(),attribution,readTailRegistry(env.KMKC_TAIL_ASSET_REGISTRY));
      } catch {body=status('UNAVAILABLE',now,attribution);}
      held={key,token,registryKey,at:clock(),body};return body;
    })();
    pending={key,token,registryKey,promise};
    promise.finally(()=>{if(pending?.promise===promise)pending=null;});
  }
  return json(freshAtDelivery(await pending.promise,clock()),head);
}
