import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle,patchCampusHtml,patchTruckHtml} from './worker.mjs';
const origin='https://bluebackgaming.com';
const calls=[];
const env={ASSETS:{fetch:async r=>{calls.push(new URL(r.url).pathname);return new Response('asset',{headers:{'content-type':'text/html'}})}}};
const request=(path,method='GET')=>new Request(origin+path,{method});
test('legacy links preserve the simulator and query string',async()=>{
 const r=await handle(request('/casino-floor/flight-school.html?lab=atc'),env);
 assert.equal(r.status,302);assert.equal(r.headers.get('location'),origin+'/simulation-lab/flight-school.html?lab=atc');
 const p=await handle(request('/barber-school'),env);assert.equal(p.headers.get('location'),origin+'/simulation-lab/barber-school.html');
});
test('canonical root and simulator asset map only to isolated assets',async()=>{
 for(const [path,file] of [['/simulation-lab/','index.html'],['/simulation-lab/engine-study.html','engine-study.html'],['/simulation-lab/simkit-aviation.js','simkit-aviation.js']]){
  const r=await handle(request(path),env);assert.equal(r.status,200);assert.equal(calls.at(-1),'/casino-floor/'+file);assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
 }
});
test('restricted tracks and source modules unavailable; no write API',async()=>{
 for(const id of ['bodywork','consent','vault','range'])assert.equal((await handle(request('/simulation-lab/specialty-school.html?track='+id),env)).status,404);
 for(const file of ['simkit-technical-tracks.js','simkit-human-tracks.js'])assert.equal((await handle(request('/simulation-lab/'+file),env)).status,404);
 assert.equal((await handle(request('/simulation-lab/','POST'),env)).status,405);
});
test('only the school HTML gets the simulator navigation script; existing school scripts unchanged',async()=>{
 const source='<html><head><script type="module" src="/bu-campus.js"></script></head><body>Campus</body></html>';
 const patched=patchCampusHtml(source);assert(patched.includes('/simulation-lab/school-entry.js'));assert(patched.includes('/bu-campus.js'));assert(patched.endsWith('<body>Campus</body></html>'));
 assert.equal(patchCampusHtml(patched),patched);
 const upstream=async()=>new Response(source,{headers:{'content-type':'text/html','etag':'old'}});
 const r=await handle(request('/university-directory.html'),env,upstream);
 assert.equal(await r.text(),patched);assert.equal(r.headers.get('etag'),null);
 const other=await handle(request('/kc-3d'),env,async()=>new Response('existing game'));
 assert.equal(await other.text(),'existing game');
});
test('configuration overlays only intended school routes, not game or APIs',()=>{
 const config=JSON.parse(readFileSync(new URL('../wrangler.school-simulators.jsonc',import.meta.url)));
 assert.equal(config.name,'blueback-school-simulators');
 for(const route of config.routes)assert.match(route.pattern,/^bluebackgaming\.com\/(?:simulation-lab|university-directory\.html|casino-floor\/diesel\.html|truck-driving-school|simkit|(?:casino-floor\/)?(?:cdl|flight|dump|law|swim|broker|barber|specialty|blockchain)-school(?:\.html)?)\*$/);
});

test('hands-on simulations become primary paths; Q&A routes redirect to action-based simulations',async()=>{
 for(const [legacy,dest] of [['flight-school.html?lab=truck','vehicle-practice.html?vehicle=triples'],['flight-school.html','vehicle-practice.html?vehicle=aircraft'],['specialty-school.html?track=helicopter','vehicle-practice.html?vehicle=helicopter'],['specialty-school.html?track=aircraft-engine','practice3d.html?lab=aircraft-engine'],['specialty-school.html?track=airplane-preflight','practice3d.html?lab=airplane-preflight'],['cdl-school.html','practice3d.html?lab=cdl'],['swim-school.html','practice3d.html?lab=swim']]){
  const r=await handle(request('/simulation-lab/'+legacy),env);assert.equal(r.status,302);assert.equal(r.headers.get('location'),origin+'/simulation-lab/'+dest);
 }
 const html='<body><div id="sd-setup"><button type="button" id="sd-start">START</button></div><script src="diesel.js"></script></body>';
 const t=patchTruckHtml(html);assert(t.includes('id="blueback-fleet-mode"'));assert(t.includes('src="diesel.js"'));assert.equal(patchTruckHtml(t),t);
 const r=await handle(request('/casino-floor/diesel.html'),env,async()=>new Response(html,{headers:{'content-type':'text/html'}}));assert.equal(await r.text(),t);
});
test('Doctor Academy HTML opts out of edge transforms without affecting other rooms',async()=>{
 const doctor=await handle(request('/simulation-lab/doctor-academy.html'),env);
 assert.equal(doctor.headers.get('cache-control'),'public, no-cache, no-transform');
 assert.match(doctor.headers.get('content-security-policy'),/script-src 'self'/);
 const other=await handle(request('/simulation-lab/practice3d.html'),env);
 assert.equal(other.headers.get('cache-control'),'no-cache');
});

async function checkSpecialtyRoutes(route, check) {
 const queries=[
  ['', 'practice3d.html?lab=aircraft-engine'],
  ['?track', 'practice3d.html?lab=aircraft-engine'],
  ['?track=helicopter', 'vehicle-practice.html?vehicle=helicopter'],
  ['?track=airplane-preflight', 'practice3d.html?lab=airplane-preflight'],
  ['?track=airplane-prefligt', null],
  ['?track=Airplane-Preflight', null],
  ['?track=unknown', null],
  ['?track=%20', null],
  ['?track=unknown&track=helicopter', null],
  ['?track=helicopter&track=vault', 'vehicle-practice.html?vehicle=helicopter'],
  ['?track=vault&track=helicopter', null],
  ['?track=&track=vault', 'practice3d.html?lab=aircraft-engine'],
  ['?track=bodywork', null],
  ['?track=consent', null],
  ['?track=range', null]
 ];
 const root='/simulation-lab/';
 const canonical=root+'specialty-school.html';
 const paths=[canonical,'/specialty-school','/specialty-school/','/casino-floor/specialty-school.html'];
 for(const method of ['GET','HEAD'])for(const path of paths)for(const [query,dest] of queries){
  const label=method+' '+path+query;
  const {response,location,hops,assetReads}=await route(method,path+query);
  check(hops,path===canonical?0:1,label+' legacy redirect count');
  check(response,dest===null?404:302,label+' status');
  check(location,dest===null?null:root+dest,label+' canonical destination');
  check(assetReads,0,label+' asset reads');
 }
}

test('specialty routes cannot fall through to the decision page when the track is unknown',async()=>{
 await checkSpecialtyRoutes(async(method,path)=>{
  let assetReads=0;
  const assets={ASSETS:{fetch:async()=>{assetReads++;return new Response('decision page')}}};
  let res=await handle(request(path,method),assets);
  let hops=0;
  if(!path.startsWith('/simulation-lab/')){
   assert.equal(res.status,302);
   const next=new URL(res.headers.get('location'));
   assert.equal(next.pathname,'/simulation-lab/specialty-school.html');
   assert.equal(next.search,new URL(origin+path).search);
   res=await handle(new Request(next,{method}),assets);
   hops++;
  }
  const location=res.headers.get('location');
  return {response:res.status,location:location===null?null:location.slice(origin.length),hops,assetReads};
 },assert.equal);
});
