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

test('unknown specialty tracks cannot fall through to packaged question-and-answer assets',async()=>{
 let assetReads=0;
 const assessmentEnv={ASSETS:{fetch:async()=>{assetReads++;return new Response('<fieldset id="choices">Legacy decision assessment</fieldset>');}}};
 for(const value of ['unknown-track','not-a-room','__proto__','constructor','bodywork','consent','range','vault','Construction']){
  const r=await handle(request('/simulation-lab/specialty-school.html?track='+encodeURIComponent(value)),assessmentEnv);
  assert.equal(r.status,404,value);assert.equal(r.headers.get('cache-control'),'no-store');assert.doesNotMatch(await r.text(),/fieldset/);
 }
 for(const [query,expected] of [['','aircraft-engine'],['?track=','aircraft-engine'],['?track=construction','construction'],['?track=zoo','zoo']]){
  const r=await handle(request('/simulation-lab/specialty-school.html'+query),assessmentEnv);
  assert.equal(r.status,302);assert.equal(r.headers.get('location'),origin+'/simulation-lab/practice3d.html?lab='+expected);
 }
 const legacyRoute=await handle(request('/casino-floor/specialty-school.html?track=unknown-track'),assessmentEnv);
 assert.equal(legacyRoute.status,302);
 assert.equal((await handle(new Request(legacyRoute.headers.get('location')),assessmentEnv)).status,404);
 assert.equal(assetReads,0);
});
