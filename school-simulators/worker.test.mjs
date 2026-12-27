import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle,patchCampusHtml} from './worker.mjs';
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
 for(const [path,file] of [['/simulation-lab/','index.html'],['/simulation-lab/specialty-school.html?track=aircraft-engine','specialty-school.html'],['/simulation-lab/simkit-aviation.js','simkit-aviation.js']]){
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
 for(const route of config.routes)assert.match(route.pattern,/^bluebackgaming\.com\/(?:simulation-lab|university-directory\.html|truck-driving-school|simkit|(?:casino-floor\/)?(?:cdl|flight|dump|law|swim|broker|barber|specialty|blockchain)-school(?:\.html)?)\*$/);
});
