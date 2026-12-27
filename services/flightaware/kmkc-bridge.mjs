// Single-instance, read-only FlightAware AeroAPI bridge. No public/raw aircraft data endpoint.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
import {openSync,closeSync,writeSync,fsyncSync,readFileSync,unlinkSync,constants} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const BASE='https://aeroapi.flightaware.com/aeroapi';
export const ESTIMATE_CENTS=5, MAX_AGE_MS=45000;
const bounded=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
const reg=x=>typeof x==='string'&&/^N[1-9][0-9]{0,4}[A-HJ-NP-Z]{0,2}$/.test(x.trim().toUpperCase())&&x.trim().length<=6?x.trim().toUpperCase():null;
const typeCode=x=>typeof x==='string'&&/^[A-Z0-9]{2,4}$/.test(x)?x:null;
const date=x=>typeof x==='string'?Date.parse(x):NaN;
const month=t=>new Date(t).toISOString().slice(0,7);
const day=t=>new Date(t).toISOString().slice(0,10);
const sourceID=f=>typeof f.fa_flight_id==='string'&&f.fa_flight_id.length>=8&&f.fa_flight_id.length<=160?f.fa_flight_id:null;
const airport=x=>typeof x?.code_icao==='string'&&/^[A-Z]{4}$/.test(x.code_icao)?x.code_icao:null;

export function approvedRegistry(raw='{}'){
  const obj=JSON.parse(raw);
  if(!obj||Array.isArray(obj)||typeof obj!=='object')throw new Error('Invalid eligibility registry');
  const out=new Map();
  for(const [k,v] of Object.entries(obj)){
    const r=reg(k),type=typeCode(v?.aircraft_type),expiry=date(v?.expires_at);
    if(!r||!type||!Number.isFinite(expiry)||v?.public_eligible!==true||v?.civil!==true||v?.registration_eligible!==true)throw new Error('Invalid eligibility entry');
    out.set(r,{type,expiry});
  }
  return out;
}

export function usageURL(now){
  const u=new URL(BASE+'/account/usage');
  u.searchParams.set('start',month(now)+'-01T00:00:00Z');
  u.searchParams.set('end',new Date(now).toISOString());
  u.searchParams.set('all_keys','true');
  return u;
}

export function queryURL(){
  const u=new URL(BASE+'/flights/search');
  u.searchParams.set('query','-originOrDestination KMKC -latlong "38.97 -94.80 39.28 -94.39"');
  u.searchParams.set('max_pages','1');
  return u;
}

// Search is documented as airborne only; never infer a surface fix/landing from arrival time.
// Altitude datum must be verified for this provider/account before publishing MSL heights.
// No provider identities are exposed by the downstream Blueback public API.
export function normalizeSearch(body,{now,registry,pseudonymKey,altitudeReference}){
  if(!Array.isArray(body?.flights)||body.num_pages!==1&&body.num_pages!==0||body.flights.length>15)throw new Error('Unexpected AeroAPI schema/page count');
  if(altitudeReference!=='CONFIRMED_MSL_HUNDREDS_FT')throw new Error('Altitude datum unverified');
  const tracks=[],seen=new Set();
  for(const f of body.flights){
    if(!f||f.blocked===true||f.cancelled===true||f.diverted===true||f.actual_on!=null)continue;
    const tail=reg(f.registration),review=tail&&registry.get(tail),type=typeCode(f.aircraft_type),id=sourceID(f);
    if(!review||review.expiry<=now||!type||type!==review.type||!id||seen.has(id))continue;
    const origin=airport(f.origin),dest=airport(f.destination);
    if((origin!=='KMKC'&&dest!=='KMKC')||origin===dest)continue;
    const p=f.last_position,t=date(p?.timestamp);
    if(!bounded(t,now-MAX_AGE_MS,now+2000)||p?.fa_flight_id!==id||!['A','Z','M','D','S'].includes(p.update_type))continue;
    if(!bounded(p.latitude,38.97,39.28)||!bounded(p.longitude,-94.80,-94.39)||!bounded(p.altitude,0,262)||!bounded(p.heading,0,359)||!bounded(p.groundspeed,0,680))continue;
    const alt=p.altitude*30.48;
    if(alt<190)continue;
    if(Math.hypot((p.latitude-39.122935)*111320,(p.longitude+94.5928233)*86400)>15000)continue;
    const public_id='anon_'+createHmac('sha256',pseudonymKey).update(day(now)+'|'+id).digest('base64url').slice(0,32);
    seen.add(id);
    tracks.push({public_id,public_eligible:true,civil:true,registration_eligible:true,registration:tail,aircraft_type:type,
      origin_icao:origin,destination_icao:dest,lat:p.latitude,lon:p.longitude,alt_msl_m:alt,heading_deg:p.heading,speed_mps:p.groundspeed*0.514444,ts_ms:t,on_ground:false,kind:'aircraft'});
  }
  return {at:now,tracks};
}

// A persistent, single-host spend reservation ledger. Reserve BEFORE the request even on errors.
// Exclusive lock prevents a second process from using this ledger. A stranded lock requires
// an operator to confirm the previous process is stopped; never auto-delete/reinitialize.
export class SpendLedger{
  constructor(file,{monthlyCents=9000,dailyCents=300,intervalMs=30000}={}){
    if(!Number.isSafeInteger(monthlyCents)||monthlyCents<ESTIMATE_CENTS||monthlyCents>9000||
       !Number.isSafeInteger(dailyCents)||dailyCents<ESTIMATE_CENTS||dailyCents>monthlyCents||
       !Number.isSafeInteger(intervalMs)||intervalMs<15000)throw new Error('Invalid budget');
    this.file=resolve(file);this.lock=this.file+'.lock';this.monthly=monthlyCents;this.daily=dailyCents;this.interval=intervalMs;
    const lock=openSync(this.lock,'wx',0o600);closeSync(lock);this.ownsLock=true;
    try{
      // The empty ledger must be deliberately provisioned (and preserved across restarts).
      this.fd=openSync(this.file,constants.O_RDWR|constants.O_APPEND);
      const raw=readFileSync(this.file,'utf8');
      this.entries=raw===''?[]:raw.trimEnd().split('\n').map(line=>JSON.parse(line));
      let last=-1;
      for(const e of this.entries){
        if(!Number.isSafeInteger(e.at)||e.at<last||!Number.isSafeInteger(e.cents)||e.cents!==ESTIMATE_CENTS)throw new Error('Corrupt ledger');
        last=e.at;
      }
    }catch(error){this.close();throw error;}
  }
  stats(now){
    const e=this.entries, latest=e.at(-1)?.at??0;
    const m=e.filter(x=>month(x.at)===month(now)).reduce((a,x)=>a+x.cents,0),d=e.filter(x=>day(x.at)===day(now)).reduce((a,x)=>a+x.cents,0);
    return {month:month(now),estimated_month_cents:m,estimated_day_cents:d,monthly_limit_cents:this.monthly,daily_limit_cents:this.daily,
      next_request_ms:latest?latest+this.interval:now};
  }
  canReserve(now){
    const s=this.stats(now);
    return now>=s.next_request_ms&&s.estimated_month_cents+ESTIMATE_CENTS<=this.monthly&&s.estimated_day_cents+ESTIMATE_CENTS<=this.daily;
  }
  reserve(now){
    if(!this.canReserve(now))return false;
    const e={at:now,cents:ESTIMATE_CENTS};
    writeSync(this.fd,JSON.stringify(e)+'\n');fsyncSync(this.fd);this.entries.push(e);return true;
  }
  close(){if(this.fd!==undefined){closeSync(this.fd);this.fd=undefined;}if(this.ownsLock){this.ownsLock=false;try{unlinkSync(this.lock);}catch{}}}
}

export function createBridge({apiKey,token,pseudonymKey,registry,altitudeReference,ledger,enabled=false,fetchImpl=fetch,clock=Date.now}){
  let held=null,pending=null,pauseUntil=0,reason='NOT_CONFIGURED',account=null;
  const ready=enabled&&typeof apiKey==='string'&&apiKey.length>=16&&typeof token==='string'&&token.length>=32&&typeof pseudonymKey==='string'&&pseudonymKey.length>=32&&registry?.size>0&&altitudeReference==='CONFIRMED_MSL_HUNDREDS_FT'&&ledger;
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  const match=header=>{
    if(typeof token!=='string'||!token)return false;
    const want=Buffer.from('Bearer '+token),got=Buffer.from(header||'');
    return want.length===got.length&&timingSafeEqual(want,got);
  };
  const accountAllows=async now=>{
    try{
      if(!account||account.month!==month(now)||now-account.at>=600000){
        const res=await fetchImpl(usageURL(now),{method:'GET',headers:{Accept:'application/json','x-apikey':apiKey},redirect:'error',signal:AbortSignal.timeout(5000)});
        if(!res.ok)throw new Error('Usage unavailable');
        const raw=await res.text();if(raw.length>500000)throw new Error('Usage too large');
        const cost=JSON.parse(raw).total_cost;
        if(!bounded(cost,0,100000000))throw new Error('Invalid usage report');
        account={month:month(now),at:now,cents:Math.ceil(cost*100)};
      }
      // Account reports lag by up to ten minutes. Include recent local reservations
      // conservatively, even if the provider already counted some of them.
      const local=ledger.stats(now).estimated_month_cents;
      const recent=ledger.entries.filter(x=>x.at>=account.at-600000&&month(x.at)===month(now)).reduce((n,x)=>n+x.cents,0);
      return Math.max(account.cents,local)+recent+ESTIMATE_CENTS<=ledger.monthly;
    }catch{pauseUntil=now+300000;reason='ACCOUNT_USAGE_UNAVAILABLE';return false;}
  };
  const freshSnapshot=(snapshot,now)=>{
    if(!snapshot||!bounded(snapshot.at,now-MAX_AGE_MS,now+2000))return null;
    const tracks=snapshot.tracks.filter(t=>bounded(t.ts_ms,now-MAX_AGE_MS,now+2000)&&registry.get(t.registration)?.expiry>now);
    if(!tracks.length&&snapshot.tracks.length)return null;
    return {...snapshot,tracks};
  };
  const poll=async()=>{
    const now=clock();
    if(!ready){reason='NOT_CONFIGURED';return null;}
    if(now<pauseUntil){reason='PROVIDER_BACKOFF';return null;}
    if(held&&now-held.at<Math.min(ledger.interval,MAX_AGE_MS)){const valid=freshSnapshot(held,now);if(!valid)reason='STALE';return valid;}
    if(![...registry.values()].some(x=>x.expiry>now)){reason='ELIGIBILITY_EXPIRED';return null;}
    if(!ledger.canReserve(now)){reason='BUDGET_OR_INTERVAL';return freshSnapshot(held,now);}
    if(!await accountAllows(now)){if(reason!=='ACCOUNT_USAGE_UNAVAILABLE')reason='ACCOUNT_BUDGET_LIMIT';return null;}
    if(!ledger.reserve(now)){reason='BUDGET_OR_INTERVAL';return null;}
    try{
      const response=await fetchImpl(queryURL(),{method:'GET',headers:{Accept:'application/json','x-apikey':apiKey},redirect:'error',signal:AbortSignal.timeout(5000)});
      if(!response.ok){pauseUntil=now+(response.status===401||response.status===403?3600000:300000);reason='PROVIDER_UNAVAILABLE';return null;}
      const raw=await response.text();if(raw.length>500000)throw new Error('Response too large');
      const snapshot=normalizeSearch(JSON.parse(raw),{now:clock(),registry,pseudonymKey,altitudeReference});
      held=snapshot;reason='AVAILABLE';return snapshot;
    }catch{pauseUntil=now+300000;reason='PROVIDER_UNAVAILABLE';return null;}
  };
  return async request=>{
    if(request.method!=='GET')return json({error:'method'},405);
    if(!match(request.headers.get('authorization')))return json({error:'unauthorized'},401);
    const path=new URL(request.url).pathname;
    if(path==='/status')return json({enabled:!!ready,state:reason,account_reported_cents:account?.cents??null,account_reported_at:account?.at??null,...(ledger?.stats(clock())||{})});
    if(path!=='/normalized')return json({error:'not found'},404);
    if(!pending){pending=poll().finally(()=>{pending=null;});}
    const observed=await pending,snapshot=freshSnapshot(observed,clock());
    return snapshot?json(snapshot):json({state:observed?'STALE':reason,tracks:[]},503);
  };
}

export function start(env=process.env){
  if(env.AEROAPI_ENABLED!=='true')throw new Error('Bridge disabled; no requests made');
  if(!env.AEROAPI_LEDGER_FILE)throw new Error('Persistent ledger required');
  // Refuse to silently start with a missing/reset ledger file.
  readFileSync(env.AEROAPI_LEDGER_FILE,'utf8');
  const registry=approvedRegistry(env.AEROAPI_ELIGIBLE_REGISTRATIONS);
  if(!env.AEROAPI_KEY||!env.KMKC_FEED_TOKEN||!env.AEROAPI_PSEUDONYM_KEY||!registry.size||
     env.AEROAPI_ALTITUDE_REFERENCE!=='CONFIRMED_MSL_HUNDREDS_FT')throw new Error('Missing or unverified bridge configuration');
  const ledger=new SpendLedger(env.AEROAPI_LEDGER_FILE,{monthlyCents:Number(env.AEROAPI_MONTHLY_ESTIMATE_CENTS||9000),dailyCents:Number(env.AEROAPI_DAILY_ESTIMATE_CENTS||300),intervalMs:Number(env.AEROAPI_POLL_MS||30000)});
  const handle=createBridge({apiKey:env.AEROAPI_KEY,token:env.KMKC_FEED_TOKEN,pseudonymKey:env.AEROAPI_PSEUDONYM_KEY,registry,altitudeReference:env.AEROAPI_ALTITUDE_REFERENCE,ledger,enabled:true});
  const server=createServer(async(req,res)=>{
    try{const result=await handle(new Request('http://bridge.local'+req.url,{method:req.method,headers:req.headers}));res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());}
    catch{res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"state":"UNAVAILABLE","tracks":[]}');}
  });
  server.listen(Number(env.PORT||8789),'127.0.0.1'); // Authorized TLS reverse proxy required.
  const stop=()=>server.close(()=>{ledger.close();process.exit(0);});
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
  server.once('error',()=>{ledger.close();process.exitCode=1;});
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)start();
