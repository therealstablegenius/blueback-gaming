// Normalized public-transit vehicle snapshot. Exact measured GPS is never silently replaced by a schedule estimate.
const MAX_AGE=30000,POLL=10000,LIMIT=64;
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const frame=(state,now,source='NONE',attribution='')=>({state,source,at:now,attribution,tracks:[]});
export function normalizeRail(raw,now,attribution,mode){
  if(!raw||raw.source!==mode||!['LIVE','GTFS_SIM'].includes(mode)||!Array.isArray(raw.tracks)||!number(raw.at,now-MAX_AGE,now+2000))return frame('STALE',now,mode,attribution);
  const tracks=[],seen=new Set();
  for(const p of raw.tracks.slice(0,500)){
    if(!p||p.source!==mode||p.public_eligible!==true||p.kind!=='streetcar'||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)||seen.has(p.id))continue;
    if(!number(p.lat,38.99,39.17)||!number(p.lon,-94.66,-94.49)||!number(p.ts_ms,now-MAX_AGE,now+2000)||!number(p.heading_deg,0,359.999999))continue;
    seen.add(p.id);tracks.push({id:p.id,kind:'streetcar',lat:p.lat,lon:p.lon,heading_deg:p.heading_deg,ts_ms:p.ts_ms,speed_mps:number(p.speed_mps,0,55)?p.speed_mps:null,source:mode});
    if(tracks.length>=LIMIT)break;
  }
  return {...frame('AVAILABLE',now,mode,attribution),at:raw.at,tracks};
}
// Preserve the original snapshot and per-vehicle timestamps. Re-check both
// on each response, including waiting callers and older cached observations.
function freshAtDelivery(body,now){
  if(body.state!=='AVAILABLE')return body;
  if(!number(body.at,now-MAX_AGE,now+2000))return frame('STALE',now,body.source,body.attribution);
  const tracks=body.tracks.filter(t=>number(t.ts_ms,now-MAX_AGE,now+2000));
  if(!tracks.length&&body.tracks.length)return frame('STALE',now,body.source,body.attribution);
  return {...body,tracks};
}
let held=null,pending=null;
const reply=(v,head=false,code=200)=>new Response(head?null:JSON.stringify(v),{status:code,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function kcRail(req,env={},opt={}){
 const clock=opt.clock??(opt.now!==undefined?()=>opt.now:Date.now);
 const now=clock(),head=req.method==='HEAD',mode=env.KC_RAIL_MODE;
 if(req.method!=='GET'&&!head)return reply({error:'method'},false,405);
 if(!['LIVE','GTFS_SIM'].includes(mode)||!env.KC_RAIL_URL||!env.KC_RAIL_ATTRIBUTION)return reply(frame('NOT_CONFIGURED',now),head);
 let url;try{url=new URL(env.KC_RAIL_URL);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{return reply(frame('NOT_CONFIGURED',now),head);}
 const attribution=String(env.KC_RAIL_ATTRIBUTION).slice(0,250),key=url.href+'|'+mode+'|'+attribution;
 const token=env.KC_RAIL_TOKEN;
 if(held?.key===key&&held.token===token&&now-held.at<POLL&&now>=held.at)return reply(freshAtDelivery(held.body,clock()),head);
 if(!pending||pending.key!==key||pending.token!==token){const promise=(async()=>{
  let body;
  try{const headers={Accept:'application/json'};if(env.KC_RAIL_TOKEN)headers.Authorization='Bearer '+env.KC_RAIL_TOKEN;
   const res=await (opt.fetch??fetch)(url.href,{headers,redirect:'error',signal:AbortSignal.timeout(5000)});if(!res.ok)throw Error();
   const raw=await res.text();if(raw.length>500000)throw Error();body=normalizeRail(JSON.parse(raw),clock(),attribution,mode);
  }catch{body=frame('UNAVAILABLE',now,mode,attribution);}
  held={key,token,at:clock(),body};return body;
 })();pending={key,token,promise};promise.finally(()=>{if(pending?.promise===promise)pending=null;});}
 return reply(freshAtDelivery(await pending.promise,clock()),head);
}

