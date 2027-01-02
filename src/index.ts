import {sh9Release} from './sh9-release.ts';
import {DurableObject} from 'cloudflare:workers';
import {MachineCore,SECURITY,OPERATIONAL_RATES} from './machine.ts';
import {siteAssetPath,sitePagePolicy,assetType,assetCacheControl,siteRedirect,siteFrameOptions} from './site-assets.ts';
import {readTenants,readTenantSecrets,tenantForHost,tenantObjectName,tenantOracleAccount} from './tenancy.ts';
import {hostSelector,openingSelector} from './ezmerelda.ts';
import {WorldHub} from './world.ts';
import {TruthAveHub} from './truth-ave-hub.ts';
import {streetTalk} from './street-talk.ts';
import {RULES,MATH,rulesHash,PROGRESSIVE_POLICY} from './slot-engine.ts';
import {kcMap} from './kc-tiles.ts';
import {homesFeed} from './homes.ts';
import {outage} from './outage.ts';
import {kcToday} from './kc-today.ts';
import {kmkcAir} from './kmkc-air.mjs';
import {kcRail} from './kc-rail.mjs';
import {kcRailroad} from './kc-railroad.ts';
import {ArenaHub} from './arena-hub.ts';
import {Sh9Hub} from './sh9-hub.ts';
import {DragHub} from './drag-hub.ts';
import {TourHub} from './tour-hub.ts';
import {ChessHall} from './chess.ts';
type Env={GOOGLE_TILES_KEY?:string,HOMES?:{get:(key:string,type?:any)=>Promise<any>},KMKC_FEED_ENABLED?:string,KMKC_FEED_URL?:string,KMKC_FEED_TOKEN?:string,KMKC_FEED_ATTRIBUTION?:string,KC_RAIL_MODE?:string,KC_RAIL_URL?:string,KC_RAIL_TOKEN?:string,KC_RAIL_ATTRIBUTION?:string,AI?:{run:(m:string,o:any)=>Promise<any>},OLLAMA?:Fetcher,OLLAMA_MODEL?:string,ASSETS:Fetcher,MACHINE:DurableObjectNamespace<Machine>,MODE:string,SAAS_REQUIRED?:string,TENANT_HOSTS?:string,TENANT_SECRETS?:string,ADMIN_API_KEY?:string,ORACLE_READ_KEY?:string,ORACLE_SIGNING_KEY?:string,ORACLE_PEER_WALLET_ADDRESS?:string,PREMIUM_MEDIA?:any};
const ROUTES=new Set(['/api/radio/queue','/api/admin/radio/queue','/truth-ave/play','/truth-ave/stats','/slaughterhouse9/ws','/drag/ws','/tour/ws','/cabinet-settings','/progressive-display','/demo/session','/balance','/game-rules','/machine-math','/activity','/payouts','/fairness/commitment','/spin','/demo/deposit','/request-payout','/create-checkout-session','/webhook','/deposit','/live/payout','/api/oracle/events','/api/oracle/heartbeat','/api/admin/audit','/api/admin/sweep-rake','/api/admin/settings','/api/admin/status','/api/admin/fleet','/api/admin/fleet/enroll','/api/admin/fleet/command','/api/admin/fleet/report','/fleet/pair','/fleet/heartbeat','/api/stage/queue','/api/admin/stage/queue','/api/city-screen','/api/admin/city-screen','/world/ws','/truth-ave/ws','/arena/ws','/truth-ave/opening','/limits','/reality-check']);
export class Machine extends DurableObject<Env>{
 core:MachineCore;
 store:{exec:(sql:string,...a:any[])=>any[],tx:<T>(fn:()=>T)=>T};
 host?:string;
 constructor(ctx:DurableObjectState,env:Env){
  super(ctx,env);
  const store=this.store={exec:(sql:string,...a:any[])=>ctx.storage.sql.exec(sql,...a).toArray(),tx:<T>(fn:()=>T)=>ctx.storage.transactionSync(fn)};
  if(env.SAAS_REQUIRED==='true'&&!env.TENANT_HOSTS)throw Error('Missing SaaS tenant registry');
  if(env.TENANT_HOSTS){
    const tenants=readTenants(env.TENANT_HOSTS),secrets=readTenantSecrets(env.TENANT_SECRETS,tenants);
    const tenant=[...tenants.values()].find(t=>env.MACHINE.idFromName(tenantObjectName(t.id)).toString()===ctx.id.toString());
    if(!tenant)throw Error('Unconfigured tenant Durable Object');
    this.host=tenant.host;
    const secret=secrets.get(tenant.id);
    // SaaS credentials are scoped to each tenant; missing keys disable
    // privileged endpoints rather than fall back to a global admin key.
    this.core=new MachineCore(store,secret?.adminKey,{readKey:secret?.oracleReadKey,signingKey:secret?.oracleSigningKey,account:tenantOracleAccount(tenant.id)},env.PREMIUM_MEDIA);
  }else this.core=new MachineCore(store,env.ADMIN_API_KEY,{readKey:env.ORACLE_READ_KEY,signingKey:env.ORACLE_SIGNING_KEY,peerWalletAddress:env.ORACLE_PEER_WALLET_ADDRESS},env.PREMIUM_MEDIA);
  if(env.OLLAMA&&env.OLLAMA_MODEL){this.core.casino.welcome=hostSelector(env.OLLAMA,env.OLLAMA_MODEL);this.core.casino.opening=openingSelector(env.OLLAMA,env.OLLAMA_MODEL);}
 }
 async fetch(request:Request){
  if(this.host&&new URL(request.url).hostname!==this.host)return new Response('Unknown tenant',{status:421});
  // Oracle world presence: visitors see each other (WebSocket, hibernation API).
  if(new URL(request.url).pathname==='/world/ws')return this.world().accept(request);
  // Truth Ave Relay live runner grid: its own socket tag, separate from the Oracle world.
  if(new URL(request.url).pathname==='/truth-ave/ws')return this.truthAve().accept(request);
  // Killa City Arena: authoritative co-op wave server, its own socket tag.
  if(new URL(request.url).pathname==='/arena/ws')return this.arena().accept(request);
  if(new URL(request.url).pathname==='/slaughterhouse9/ws')return this.sh9().accept(request);
  // Live drag racing: its own socket tag; the server replays both runs and decides.
  if(new URL(request.url).pathname==='/drag/ws')return this.drag().accept(request);
  // The Kansas City history tour: its own socket tag.
  if(new URL(request.url).pathname==='/tour/ws')return this.tour().accept(request);
  const response=await this.core.fetch(request);
  if(this.core.pending()&&!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+5000);
  return response;
 }
 hub?:WorldHub;
 world(){return this.hub??=new WorldHub(this.ctx as any,new ChessHall(this.store));}
 truthHub?:TruthAveHub;
 truthAve(){return this.truthHub??=new TruthAveHub(this.ctx as any,this.store);}
 isTruth(ws:WebSocket){try{return (ws as any).deserializeAttachment()?.hub==='truth'}catch{return false}}
 arenaHub?:ArenaHub;
 arena(){return this.arenaHub??=new ArenaHub(this.ctx as any,this.store);}
 isArena(ws:WebSocket){try{return (ws as any).deserializeAttachment()?.hub==='arena'}catch{return false}}
 sh9Hub?:Sh9Hub;
 sh9(){return this.sh9Hub??=new Sh9Hub(this.ctx as any);}
 isSh9(ws:WebSocket){try{return (ws as any).deserializeAttachment()?.hub==='sh9'}catch{return false}}
 dragHub?:DragHub;
 drag(){return this.dragHub??=new DragHub(this.ctx as any);}
 tourHub?:TourHub;
 tour(){return this.tourHub??=new TourHub(this.ctx as any,this.store);}
 isTour(ws:WebSocket){try{return (ws as any).deserializeAttachment()?.hub==='tour'}catch{return false}}
 isDrag(ws:WebSocket){try{return (ws as any).deserializeAttachment()?.hub==='drag'}catch{return false}}
 async webSocketMessage(ws:WebSocket,message:string|ArrayBuffer){if(this.isSh9(ws))return this.sh9().message(ws,message);if(this.isTour(ws))return this.tour().message(ws,message);if(this.isDrag(ws))return this.drag().message(ws,message);if(this.isArena(ws)){const a=this.arena();a.start();a.message(ws,message);}else if(this.isTruth(ws))await this.truthAve().message(ws,message);else this.world().message(ws,message);}
 async webSocketClose(ws:WebSocket){if(this.isSh9(ws))return this.sh9().close(ws);if(this.isTour(ws))return this.tour().close(ws);if(this.isDrag(ws))return this.drag().close(ws);if(this.isArena(ws))this.arena().close(ws);else if(this.isTruth(ws))this.truthAve().close(ws);else this.world().close(ws);}
 async webSocketError(ws:WebSocket){if(this.isSh9(ws))return this.sh9().close(ws);if(this.isTour(ws))return this.tour().close(ws);if(this.isDrag(ws))return this.drag().close(ws);if(this.isArena(ws))this.arena().close(ws);else if(this.isTruth(ws))this.truthAve().close(ws);else this.world().close(ws);}
 async alarm(){this.core.settleDue();if(this.core.pending())await this.ctx.storage.setAlarm(Date.now()+5000);}
}
export default {
 async fetch(request:Request,env:Env,ctx?:ExecutionContext){
  try{
  if(env.MODE!=='DEMO_ONLY')return new Response('Live mode is disabled',{status:503});
  if(env.SAAS_REQUIRED==='true'&&!env.TENANT_HOSTS)return new Response('Tenant configuration unavailable',{status:503,headers:{'Cache-Control':'no-store'}});
  const url=new URL(request.url),path=url.pathname;
  // Health is intentionally independent of Durable Object / SQLite so it remains 200 even when production storage is full, reset, or throwing (Incident #83, Dec 23).
  // HEAD must also return 200 with no body so monitors and load-balancers that probe with HEAD succeed.
  if(path==='/health'&&(request.method==='GET'||request.method==='HEAD')){
    const body=request.method==='HEAD'?null:JSON.stringify({ok:true,mode:env.MODE,ts:Date.now()});
    return new Response(body,{status:200,headers:{...SECURITY,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
  }
  let objectName='axiom-demo-v2';
  if(env.TENANT_HOSTS){
    let tenants;
    try{tenants=readTenants(env.TENANT_HOSTS)}catch{return new Response('Tenant configuration unavailable',{status:503});}
    const tenant=url.protocol==='https:'&&tenantForHost(url.host,tenants);
    if(!tenant)return new Response('Unknown tenant',{status:421,headers:{'Cache-Control':'no-store'}});
    objectName=tenantObjectName(tenant.id);
  }
  if(path==='/api/street-talk')return streetTalk(request,env);
  // Published rules and odds need no database, so they stay readable even when the game server is down.
  if(path==='/game-rules'&&(request.method==='GET'||request.method==='HEAD')){
    try{
      const hashes={classic:await rulesHash('classic'),single:await rulesHash('single'),five:await rulesHash('five'),royale:await rulesHash('royale')};
      const body=request.method==='HEAD'?null:JSON.stringify({mode:env.MODE,rules:RULES,math:MATH,operationalRates:OPERATIONAL_RATES,progressiveRate:PROGRESSIVE_POLICY.ratePercent,rulesHashes:hashes});
      return new Response(body,{headers:{...SECURITY,'Content-Type':'application/json; charset=utf-8'}});
    }catch(e){return outage(e);}
  }
  if(path==='/api/kmkc-air')return kmkcAir(request,env);
  if(path==='/api/kc-rail')return kcRail(request,env);
  if(path.startsWith('/api/kc-railroad/'))return kcRailroad(request,{cache:(caches as any).default,waitUntil:ctx&&((p)=>ctx.waitUntil(p))});
  if(path==='/api/kc-today')return kcToday(request,{cache:(caches as any).default,waitUntil:ctx&&((p)=>ctx.waitUntil(p))});
  if(path==='/api/homes'||path.startsWith('/api/homes/'))return homesFeed(request,env.HOMES,{cache:(caches as any).default,waitUntil:ctx&&((p)=>ctx.waitUntil(p))});
  if(path.startsWith('/api/kc/'))return (await kcMap(request,{realKey:env.GOOGLE_TILES_KEY,cache:(caches as any).default,waitUntil:ctx&&((p)=>ctx.waitUntil(p))}))!;
  if(ROUTES.has(path)||path.startsWith('/casino/')){try{return await env.MACHINE.get(env.MACHINE.idFromName(objectName)).fetch(request);}catch(e){return outage(e);}}
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Not found',{status:404});
  if(path==='/casino-floor')return Response.redirect(new URL('/casino-floor/',request.url),308);
  if(/^\/in-the-margin\/?$/.test(path))return Response.redirect('https://inthemargin.bluebackgaming.com/',302); // its own site
  const moved=siteRedirect(path,url.search);if(moved)return new Response(null,{status:308,headers:{Location:moved,'Cache-Control':'public, max-age=300'}});
  const sh9=sh9Release(path);
  if(sh9)return new Response(request.method==='HEAD'?null:sh9.body,{status:sh9.status,headers:{...SECURITY,'Content-Type':'application/json','Cache-Control':'no-store'}});
  const assetPath=siteAssetPath(path);
  const assetRequest=assetPath===path?request:new Request(new URL(assetPath,request.url),request);
  const response=await env.ASSETS.fetch(assetRequest),headers=new Headers(response.headers);
  for(const [k,v] of Object.entries(SECURITY))headers.set(k,v);
  const type=assetType(assetPath,headers.get('Content-Type'));if(type&&response.ok)headers.set('Content-Type',type);
  const policy=sitePagePolicy(assetPath);
  if(policy)headers.set('Content-Security-Policy',policy);
   const frameOptions=siteFrameOptions(assetPath);if(frameOptions)headers.set('X-Frame-Options',frameOptions);
  if(policy&&policy.includes('youtube-nocookie'))headers.set('Referrer-Policy','strict-origin-when-cross-origin'); // embedded players need the origin (YouTube error 153)
  headers.set('Cache-Control',assetCacheControl(assetPath,response.status));
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }catch(e){
    // Incident #83 mitigation: never let an unhandled exception become Cloudflare 1101.
    // Controlled 503 keeps health probes and clients from seeing a rendering error while DO/SQLite root cause is isolated.
    // Enhanced logging (2027-01-02): include path and method to aid post-mortem isolation of residual storage/DO exceptions.
    const url = new URL(request.url);
    console.error('Worker fetch unhandled', {path: url.pathname, method: request.method, error: e});
    return outage(e);
  }
 }
};
