import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle,patchSchoolLanding,patchCampusHtml,patchTruckHtml} from './worker.mjs';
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
test('public campus assets come only from isolated static bundle; shared pages and requests remain untouched',async()=>{
 const upstream=async()=>new Response('existing game');
 for(const path of ['/university-directory.html','/bu-campus.js','/bu-campus.css','/bu-course-list.js','/bu-study-view.js','/bu-study-pass.js']){
  const r=await handle(request(path),env,upstream);assert.equal(r.status,200);
  assert.equal(calls.at(-1),'/campus'+path);assert.equal(r.headers.get('cache-control'),'no-cache, no-transform');
  assert.equal((await handle(request(path,'POST'),env,upstream)).status,405);
 }
 const other=await handle(request('/kc-3d'),env,upstream);assert.equal(await other.text(),'existing game');
 const api=await handle(request('/api/institute/campus/info'),env,upstream);assert.equal(await api.text(),'existing game');
 const unknown=await handle(request('/bu-campus.js-extra'),env,upstream);assert.equal(await unknown.text(),'existing game');
});
test('school landing gains a simulator entry without replacing existing content',async()=>{
 const html='<nav><a href="/university-directory.html#study" class="my-courses">My Courses</a><a href="/university-directory.html#practice">Practice all 67 courses</a></nav><a href="/blueback-university/health.html#blood">Blood Tests</a><a href="/practice">Original Institute practice tests</a>';
 const patched=patchSchoolLanding(html);assert.match(patched,/bu-simulator-gallery/);assert.match(patched,/Blood Tests/);assert.match(patched,/Original Institute practice tests/);assert.equal((patched.match(/href="\/university-directory.html#labs"/g)||[]).length,3);assert.equal(patchSchoolLanding(patched),patched);
 const r=await handle(request('/university'),env,async()=>new Response(html,{headers:{'content-type':'text/html'}}));assert.equal(await r.text(),patched);
 const different=await handle(request('/university-news'),env,async()=>new Response('untouched'));assert.equal(await different.text(),'untouched');
});
test('only the exact lobby and intended school routes can be overlaid',()=>{
 const config=JSON.parse(readFileSync(new URL('../wrangler.school-simulators.jsonc',import.meta.url)));
 assert.equal(config.name,'blueback-school-simulators');
 const home='bluebackgaming.com/';
 assert.equal(config.routes.filter(r=>r.pattern===home&&r.zone_name==='bluebackgaming.com').length,1);
 for(const route of config.routes.filter(r=>r.pattern!==home))assert.match(route.pattern,/^bluebackgaming\.com\/(?:blueback-university\/|medical-labs|ekg|anatomy|surgery|operating-room|simulation-lab|university|university-directory\.html|casino-floor\/institute\.html|bu-campus\.(?:js|css)|bu-course-list\.js|bu-study-(?:view|pass)\.js|casino-floor\/diesel\.html|truck-driving-school|simkit|(?:casino-floor\/)?(?:cdl|flight|dump|law|swim|broker|barber|specialty|blockchain)-school(?:\.html)?)\*$/);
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
test('Medical hub and assets stay in the school bundle and allow read-only access',async()=>{
 for(const [resource,file] of [['','index.html'],['ekg.html','ekg.html'],['anatomy/heart.glb','anatomy/heart.glb'],['audio/b-a1c.mp3','audio/b-a1c.mp3'],['axiom0.wasm','axiom0.wasm']]){
   const r=await handle(request('/blueback-university/'+resource),env);
   assert.equal(r.status,200);assert.equal(calls.at(-1),'/medical/'+file);
   assert.match(r.headers.get('cache-control'),/no-transform/);
   assert.match(r.headers.get('content-security-policy'),/worker-src 'self' blob:/);
 }
 assert.equal((await handle(request('/blueback-university/ekg.html','POST'),env)).status,405);
 assert.equal((await handle(request('/blueback-university/registrar/info.json'),env)).status,404);
 assert.equal((await handle(request('/ekg?from=anatomy'),env)).headers.get('location'),origin+'/blueback-university/ekg.html?from=anatomy');
 assert.equal(await (await handle(request('/ekg-something-else'),env,async()=>new Response('original'))).text(),'original');
 const old='<p class="actions"><a href="#catalog">Browse classes</a></p>';
 assert.match(patchSchoolLanding(old),/id="bu-medical-labs"/);assert.equal(patchSchoolLanding(patchSchoolLanding(old)),patchSchoolLanding(old));
});

test('grand lobby: upgrade only the university, keep games, headers and upstream requests intact',async()=>{
 const prefix='<header>Keep this</header>',suffix='<a href="/kc-3d">City</a><script src="/lobby.js"></script>';
 const menu='<section id="university" class="uni"><div class="uni-cta"><a href="/university">Enroll</a></div><div class="uni-grid"><a class="uni-card uni-wide" href="/institute">School</a><a class="uni-card" href="/ekg">EKG</a><a class="uni-card" href="/osats">Score</a></div></section>';
 const original=prefix+menu+suffix;
 const response=html=>new Response(html,{headers:{'content-type':'text/html;charset=utf-8','etag':'"old"','content-security-policy':"default-src 'self'"}});
 const changed=await handle(request('/'),env,async r=>{assert.equal(r.url,origin+'/');return response(original);});
 const patched=await changed.text();assert(patched.startsWith(prefix));assert(patched.endsWith(suffix));
 assert.equal(changed.headers.get('etag'),null);assert.equal(changed.headers.get('content-security-policy'),"default-src 'self'");
 assert.equal((await handle(request('/'),env,async()=>response(patched))).headers.get('etag'),'"old"');
 for(const href of ['/university','/institute','/osats','/blueback-university/','/blueback-university/ekg.html#monitor',
   '/blueback-university/surgery.html','/blueback-university/health.html#ems','/simulation-lab/doctor-academy.html','/simulation-lab/']){
   assert.equal(patched.split('href="'+href+'"').length,2,href);
 }
 for(const path of ['/kc-3d','/api/rooms','/lobby.js','/casino-floor/','/another'])assert.equal(await (await handle(request(path),env,async()=>response(original))).text(),original);
 for(const method of ['POST','HEAD','OPTIONS'])assert.equal(await (await handle(request('/',method),env,async()=>response(original))).text(),original);
 for(const r of [new Response(original,{status:404}),Response.redirect(origin+'/elsewhere'),new Response(original,{headers:{'content-type':'application/json'}})])assert.equal(await handle(request('/'),env,async()=>r),r);
});

test('both Institute layouts expose simulation links without a floating radio over the student menu',()=>{
 const old=readFileSync(new URL('../axiom0-casino/floor/institute.html',import.meta.url),'utf8');
 const current='<html><head><script src="/casino-floor/narrator.js" data-narrator></script></head><body class="school"><nav aria-label="Student links"><a class="my-courses">My Courses</a></nav><p class="actions"><a href="#catalog">Browse classes</a></p><nav class="quick"></nav><footer></footer></body></html>';
 for(const original of [old,current]){
   const html=patchSchoolLanding(original);
   assert.equal(patchSchoolLanding(html),html);
   assert.equal(html.split('id="bu-simulator-gallery"').length,2);
   assert.equal(html.split('id="bu-medical-labs"').length,2);
   for(const marker of ['sx8-directory-only','college.css','/blueback-university/surgery.html','/simulation-lab/doctor-academy.html','/blueback-university/health.html#blood','/blueback-university/health.html#ems','/blueback-university/health.html#house','/mandingo-wave-radio'])assert(html.includes(marker),marker);
 }
 assert.match(patchSchoolLanding(current),/data-narrator/);
});
