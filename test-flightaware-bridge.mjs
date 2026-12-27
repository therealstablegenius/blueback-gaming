import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {approvedRegistry,queryURL,usageURL,normalizeSearch,SpendLedger,createBridge} from './services/flightaware/kmkc-bridge.mjs';
import {normalize} from './src/kmkc-air.mjs';
const now=Date.parse('2026-12-26T05:00:00Z'),key='test-pseudonym-not-real-00000000000000',token='fixture-bridge-token-not-a-secret-000000';
const registry=approvedRegistry(JSON.stringify({N123AB:{aircraft_type:'C172',expires_at:'2026-12-27T00:00:00Z',public_eligible:true,civil:true,registration_eligible:true}}));
const id='fixture-flight-id-01';
const flight={fa_flight_id:id,registration:'N123AB',aircraft_type:'C172',origin:{code_icao:'KJEF'},destination:{code_icao:'KMKC'},actual_on:null,
  last_position:{fa_flight_id:id,latitude:39.123,longitude:-94.5928,heading:15,groundspeed:85,altitude:12,update_type:'A',timestamp:new Date(now).toISOString()}};
const response=(flights=[flight])=>({num_pages:1,flights});
const config={now,registry,pseudonymKey:key,altitudeReference:'CONFIRMED_MSL_HUNDREDS_FT'};
const req=(path='/normalized',auth='Bearer '+token,method='GET')=>new Request('https://bridge.example'+path,{method,headers:{Authorization:auth}});
function ledgerFixture(opts){const dir=mkdtempSync(join(tmpdir(),'aero-budget-')),file=join(dir,'usage.jsonl');writeFileSync(file,'',{mode:0o600});const ledger=new SpendLedger(file,opts);return {file,ledger,dispose(){ledger.close();rmSync(dir,{recursive:true,force:true});}};}

test('only read-only KMKC search endpoint, single page',()=>{
 const u=queryURL();assert.equal(u.origin,'https://aeroapi.flightaware.com');assert.equal(u.pathname,'/aeroapi/flights/search');assert.equal(u.searchParams.get('max_pages'),'1');assert.match(u.searchParams.get('query'),/-originOrDestination KMKC/);const costs=usageURL(now);assert.equal(costs.pathname,'/aeroapi/account/usage');assert.equal(costs.searchParams.get('all_keys'),'true');
});
test('approved aircraft type, units and arrival metadata flow through existing public adapter without identifying fields',()=>{
 const snap=normalizeSearch(response(),config),t=snap.tracks[0];
 assert.equal(t.aircraft_type,'C172');assert.equal(t.alt_msl_m,365.76);assert.ok(Math.abs(t.speed_mps-43.72774)<.001);assert.equal(t.destination_icao,'KMKC');assert.equal(t.on_ground,false);
 const out=normalize(snap,now,'FlightAware',new Map([['N123AB','C172']]));
 assert.equal(out.tracks[0].asset_match,'TAIL_REGISTRY');assert.equal(out.tracks[0].airport_relation,'INBOUND');
 assert.ok(!JSON.stringify(out).includes('N123AB'));assert.ok(!JSON.stringify(out).includes(id));
});
test('no guessed identity, blocked, projected, landed, stale or unapproved records',()=>{
 const bad=[
 {...flight,registration:'N999ZZ'},{...flight,aircraft_type:'C525'},{...flight,blocked:true},
 {...flight,actual_on:new Date(now).toISOString()},{...flight,last_position:{...flight.last_position,update_type:'P'}},
 {...flight,last_position:{...flight.last_position,timestamp:new Date(now-50000).toISOString()}},
 {...flight,destination:{code_icao:'KSTL'}},{...flight,last_position:{...flight.last_position,fa_flight_id:'other'}},
 {...flight,last_position:{...flight.last_position,latitude:40}}
 ];
 assert.deepEqual(normalizeSearch(response(bad),config).tracks,[]);
 assert.deepEqual(normalizeSearch(response(),{...config,registry:new Map()}).tracks,[]);
 assert.throws(()=>normalizeSearch(response(),{...config,altitudeReference:'UNKNOWN'}));
 assert.throws(()=>normalizeSearch({num_pages:2,flights:[flight]},config));
});
test('ledger reserves before charge, enforces interval/day/month, survives restart and refuses second instance',()=>{
 const f=ledgerFixture({monthlyCents:10,dailyCents:5,intervalMs:15000});
 try{
 assert.equal(f.ledger.reserve(now),true);assert.equal(f.ledger.reserve(now+15000),false);
 assert.throws(()=>new SpendLedger(f.file));assert.equal(JSON.parse(readFileSync(f.file,'utf8')).cents,5);
 f.ledger.close();const next=new SpendLedger(f.file,{monthlyCents:10,dailyCents:5,intervalMs:15000});
 try{assert.equal(next.reserve(now+15000),false);assert.equal(next.reserve(now+86400000),true);assert.equal(next.reserve(now+2*86400000),false);assert.equal(next.stats(now+86400000).estimated_month_cents,10);}
 finally{next.close();}
 }finally{f.dispose();}
});
test('concurrent viewers share one fetch; authentication uses x-apikey only on server',async()=>{
 const f=ledgerFixture();
 try{
 let n=0;
 const bridge=createBridge({apiKey:'fixture-api-key-never-real',token,pseudonymKey:key,registry,altitudeReference:config.altitudeReference,ledger:f.ledger,enabled:true,clock:()=>now,
   fetchImpl:async(u,opts)=>{assert.equal(opts.headers['x-apikey'],'fixture-api-key-never-real');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');if(u.pathname.endsWith('/account/usage'))return new Response(JSON.stringify({total_cost:0}));n++;assert.equal(f.ledger.stats(now).estimated_month_cents,5);return new Response(JSON.stringify(response()));}});
 const unauthorized=await bridge(req('/normalized','wrong'));assert.equal(unauthorized.status,401);assert.equal(n,0);
 const status=await bridge(req('/status'));assert.equal(status.status,200);assert.equal(n,0);
 const rs=await Promise.all([bridge(req()),bridge(req()),bridge(req())]);assert.equal(n,1);
 for(const r of rs){assert.equal(r.status,200);assert.equal((await r.json()).tracks.length,1);}
 assert.equal((await bridge(req('/normalized','Bearer '+token,'POST'))).status,405);assert.equal(n,1);
 }finally{f.dispose();}
});
test('disabled config, unavailable provider and backoff never generate flights or retry charges',async()=>{
 const f=ledgerFixture();
 try{
 let n=0,t=now;
 const base={apiKey:'fixture-api-key-never-real',token,pseudonymKey:key,registry,altitudeReference:config.altitudeReference,ledger:f.ledger,clock:()=>t,fetchImpl:async(u)=>{if(u.pathname.endsWith('/account/usage'))return new Response(JSON.stringify({total_cost:0}));n++;return new Response('',{status:429});}};
 assert.equal((await createBridge(base)(req())).status,503);assert.equal(n,0);
 const bridge=createBridge({...base,enabled:true});
 assert.equal((await bridge(req())).status,503);assert.equal(n,1);
 t+=60000;assert.equal((await bridge(req())).status,503);assert.equal(n,1);
 assert.equal(f.ledger.stats(t).estimated_month_cents,5);
 }finally{f.dispose();}
});

test('account usage nearing budget or unavailable blocks all paid flight requests',async()=>{
 const f=ledgerFixture();
 try{
 let paid=0;
 const base={apiKey:'fixture-api-key-never-real',token,pseudonymKey:key,registry,altitudeReference:config.altitudeReference,ledger:f.ledger,enabled:true,clock:()=>now};
 for(const fault of [false,true]){
 const bridge=createBridge({...base,fetchImpl:async(u)=>{if(u.pathname.endsWith('/account/usage'))return fault?new Response('',{status:403}):new Response(JSON.stringify({total_cost:90}));paid++;throw Error('unexpected paid call');}});
 assert.equal((await bridge(req())).status,503);
 const status=await (await bridge(req('/status'))).json();assert.equal(status.state,fault?'ACCOUNT_USAGE_UNAVAILABLE':'ACCOUNT_BUDGET_LIMIT');
 }
 assert.equal(paid,0);assert.equal(f.ledger.stats(now).estimated_month_cents,0);
 }finally{f.dispose();}
});

test('bridge does not return expired individual track from a recently polled snapshot',async()=>{
 const f=ledgerFixture();try{
 let t=now,n=0;
 const ancient={...flight,last_position:{...flight.last_position,timestamp:new Date(now-44000).toISOString()}};
 const bridge=createBridge({apiKey:'fixture-api-key-never-real',token,pseudonymKey:key,registry,altitudeReference:config.altitudeReference,ledger:f.ledger,enabled:true,clock:()=>t,
 fetchImpl:async(u)=>{if(u.pathname.endsWith('/account/usage'))return new Response(JSON.stringify({total_cost:0}));n++;return new Response(JSON.stringify(response([ancient])));}});
 assert.equal((await (await bridge(req())).json()).tracks.length,1);
 t+=5000;const out=await bridge(req());assert.equal(out.status,503);assert.deepEqual((await out.json()).tracks,[]);assert.equal(n,1);
 }finally{f.dispose();}
});
test('Worker on FlightAware branch also expires cached tracks and preserves verified asset match when fresh',async()=>{
 const {kmkcAir,forgetAir}=await import('./src/kmkc-air.mjs');forgetAir();
 const rq=new Request('https://example.com/api/kmkc-air'),env={KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://bridge.example/normalized',KMKC_FEED_TOKEN:'fixture',KMKC_FEED_ATTRIBUTION:'Fixture',KMKC_TAIL_ASSET_REGISTRY:'{"N123AB":"C172"}'};
 const ancient={...flight,last_position:{...flight.last_position,timestamp:new Date(now-44000).toISOString()}};
 let t=now,n=0;const fetch=async()=>{n++;return new Response(JSON.stringify(normalizeSearch(response([ancient]),config)));};
 const get=async()=>(await (await kmkcAir(rq,env,{clock:()=>t,fetch})).json());
 assert.equal((await get()).tracks[0].asset_match,'TAIL_REGISTRY');t+=5000;
 const out=await get();assert.equal(out.state,'STALE');assert.deepEqual(out.tracks,[]);assert.equal(n,1);
});
