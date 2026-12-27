// Fixed-station NOAA Aviation Weather Center METAR proxy for entertainment only.
// The provider prohibits browser CORS. Enable only with the deployment owner reviewing
// the endpoint and a shared upstream cache/poll budget. No aircraft data or credentials.
export const STATION='KMKC', REFRESH_MS=300000, MAX_AGE_MS=90*60000;
const SOURCE='NOAA / NWS Aviation Weather Center';
const URLS={data:'https://aviationweather.gov/api/data/metar?ids=KMKC&format=json',site:'https://aviationweather.gov/api/site/metar?ids=KMKC&format=json'};
const bounded=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const number=(v,a,b)=>bounded(v,a,b)?v:null;
const result=(state,observation=null)=>({station:STATION,source:SOURCE,state,observation});
const timestamp=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v<1e11?v*1000:typeof v==='string'?Date.parse(v):NaN;
function visibility(v){if(bounded(v,0,100))return {miles:v,atLeast:false};if(typeof v==='string'&&/^\d{1,2}(?:\.\d+)?\+$/.test(v)&&Number(v.slice(0,-1))<=100)return {miles:Number(v.slice(0,-1)),atLeast:true};return null;}
export function normalizeMetar(rows,now){
  if(!Array.isArray(rows))return result('UNAVAILABLE');
  const candidates=rows.filter(r=>r?.icaoId===STATION&&Number.isFinite(timestamp(r.obsTime))).sort((a,b)=>timestamp(b.obsTime)-timestamp(a.obsTime));
  const r=candidates.find(row=>timestamp(row.obsTime)<=now+120000);
  if(!r)return result('UNAVAILABLE');
  const observedAt=timestamp(r.obsTime);
  if(now-observedAt>MAX_AGE_MS)return result('STALE');
  if(typeof r.rawOb!=='string'||r.rawOb.length>500||!new RegExp('^(?:METAR |SPECI )?'+STATION+'\\b').test(r.rawOb.trim()))return result('UNAVAILABLE');
  const clouds=Array.isArray(r.clouds)?r.clouds.slice(0,10).flatMap(c=>c&&['SKC','CLR','FEW','SCT','BKN','OVC','VV'].includes(c.cover)?[{cover:c.cover,baseFt:number(c.base,0,65000)}]:[]):[];
  const ceiling=clouds.filter(c=>['BKN','OVC','VV'].includes(c.cover)&&c.baseFt!==null).map(c=>c.baseFt);
  return result('AVAILABLE',{observedAt,raw:r.rawOb.trim(),temperatureC:number(r.temp,-100,70),dewpointC:number(r.dewp,-100,70),
    windDirectionDeg:number(r.wdir,0,360),windVariable:r.wdir==='VRB',windSpeedKt:number(r.wspd,0,250),windGustKt:number(r.wgst,0,250),
    visibility:visibility(r.visib),altimeterHpa:number(r.altim,800,1150),clouds,ceilingFt:ceiling.length?Math.min(...ceiling):null});
}
export function validateWeatherFresh(frame,now){
  if(frame?.station!==STATION||frame?.source!==SOURCE)return result('UNAVAILABLE');
  if(frame.state!=='AVAILABLE')return ['NOT_CONFIGURED','STALE','UNAVAILABLE'].includes(frame.state)?result(frame.state):result('UNAVAILABLE');
  const t=frame.observation?.observedAt;
  return !bounded(t,now-MAX_AGE_MS,now+120000)?result('STALE'):frame;
}
let local=null,pending=null;
export function resetWeather(){local=null;pending=null;}
const reply=(frame,head=false,status=200)=>new Response(head?null:JSON.stringify(frame),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function kmkcWeather(request,env={},opt={}){
  const clock=opt.clock??(opt.now!==undefined?()=>opt.now:Date.now),now=clock(),head=request.method==='HEAD';
  if(request.method!=='GET'&&!head)return reply({error:'method'},false,405);
  if(env.KMKC_METAR_ENABLED!=='true')return reply(result('NOT_CONFIGURED'),head);
  const url=URLS[env.KMKC_METAR_ENDPOINT??'data'];
  if(!url)return reply(result('NOT_CONFIGURED'),head);
  if(head)return reply(result('UNAVAILABLE'),true); // HEAD never consumes provider quota
  const cache=opt.cache,key=new Request(new URL('/__kmkc_metar_cache_v1/'+(env.KMKC_METAR_ENDPOINT??'data'),request.url));
  if(local?.url===url&&now>=local.at&&now-local.at<local.ttl)return reply(validateWeatherFresh(local.frame,now));
  if(!pending||pending.url!==url){
    const promise=(async()=>{
      if(cache){try{
        const hit=await cache.match(key);
        if(hit){const cached=await hit.json();if(bounded(cached.ttl,REFRESH_MS,7*86400000)&&bounded(cached.at,now-cached.ttl,now)){local={url,...cached};return validateWeatherFresh(cached.frame,clock());}}
      }catch{}}
      let frame=result('UNAVAILABLE'),retryMs=REFRESH_MS;
      try{
        const res=await (opt.fetch??fetch)(url,{headers:{Accept:'application/json','User-Agent':'BluebackGaming-KMKC-weather/1.0'},redirect:'error',signal:AbortSignal.timeout(7000)});
        if(res.status===429){const h=res.headers.get('Retry-After');if(h){const n=Number(h);retryMs=Math.max(REFRESH_MS,Number.isFinite(n)?n*1000:Date.parse(h)-clock()||0);}}
        if(res.ok&&res.status!==204){const raw=await res.text();if(raw.length<=100000)frame=normalizeMetar(JSON.parse(raw),clock());}
      }catch{}
      const at=clock();
      retryMs=Math.min(7*86400000,retryMs);
      local={url,at,frame,ttl:retryMs};
      if(cache)try{await cache.put(key,new Response(JSON.stringify({at,frame,ttl:retryMs}),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age='+Math.ceil(retryMs/1000)}}));}catch{}
      return frame;
    })();
    pending={url,promise};promise.finally(()=>{if(pending?.promise===promise)pending=null;});
  }
  return reply(validateWeatherFresh(await pending.promise,clock()));
}
