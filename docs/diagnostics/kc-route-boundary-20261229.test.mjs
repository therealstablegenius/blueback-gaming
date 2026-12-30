// Offline-only route boundary diagnostic. No Worker, no provider, no actual network.
// Run in checkout: KC_PRIOR_POLICY=/absolute/path/to/prior-site-assets.ts node --test docs/diagnostics/kc-route-boundary-20261229.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {stripTypeScriptTypes} from 'node:module';

const root=resolve(process.env.KC_DIAGNOSTIC_ROOT||'.');
const read=p=>readFileSync(resolve(root,p),'utf8');
const load=p=>import(pathToFileURL(resolve(root,p)).href);
assert.ok(process.env.KC_PRIOR_POLICY,'Provide the exact earlier site-assets.ts as KC_PRIOR_POLICY');
const earlier=await load(process.env.KC_PRIOR_POLICY);
const current=await load('src/site-assets.ts');
const tenants=await load('src/tenancy.ts');
const {sh9Release}=await load('src/sh9-release.ts');
const {outage}=await load('src/outage.ts');
const worker=read('src/index.ts');
const decl=(s,re)=>{const matches=s.match(re);assert.ok(matches,'Source boundary changed: inspect manually');return matches[0];};
const routes=decl(worker,/^const ROUTES=new Set\([^\n]+\);$/m);
const security=decl(read('src/machine.ts'),/^export const SECURITY=\{[\s\S]*?\};/m).replace('export ','');
const marker='export default {';
assert.equal(worker.split(marker).length,2,'Expected exactly one Worker default handler');
const handler='const handler={'+worker.split(marker)[1];
// The actual router body and routing/security declarations are extracted, never
// hand-reimplemented; real internal provider modules are deliberately not loaded.
const compiled=stripTypeScriptTypes(routes+'\n'+security+'\n'+handler);
const unexpected=()=>{throw new Error('Unexpected non-fixture dependency');};
function router(policy){
 const deps={...policy,...tenants,sh9Release,outage,streetTalk:unexpected,kmkcAir:unexpected,kcRail:unexpected,kcToday:unexpected,homesFeed:unexpected,kcMap:unexpected,rulesHash:unexpected};
 return new Function(...Object.keys(deps),compiled+'\nreturn handler;')(...Object.values(deps));
}
const before=router(earlier), after=router(current);
const origin='https://map-test.invalid';
const mapHtml=read('axiom0-casino/floor/kc-3d.html');
const mapJs=read('axiom0-casino/floor/kc-3d.js');
const manager=read('axiom0-casino/floor/public-safety-manager.js');
const calls=[];
globalThis.fetch=()=>{throw new Error('Network forbidden in local diagnostic');};
function env(assetStatus=200, mode='DEMO_ONLY'){
 return {MODE:mode,MACHINE:{idFromName:unexpected,get:unexpected},ASSETS:{fetch:async req=>{
  calls.push(new URL(req.url).pathname);
  const path=new URL(req.url).pathname;
  const body=path.endsWith('/kc-3d.html')?mapHtml:path.endsWith('/kc-3d.js')?mapJs:path.endsWith('/public-safety-manager.js')?manager:'synthetic route fixture';
  return new Response(req.method==='HEAD'?null:assetStatus===200?body:'synthetic asset refusal',{status:assetStatus,headers:{'Content-Type':path.endsWith('.js')?'text/javascript':'text/html'}});
 }}};
}
const request=(r,path,e=env(),method='GET')=>r.fetch(new Request(origin+path,{method}),e);
const comparable=async r=>({status:r.status,headers:Object.fromEntries(r.headers),body:await r.text()});
const aliases=[
 ['/kc-3d','/casino-floor/kc-3d.html'],['/kc-3d/','/casino-floor/kc-3d.html'],['/kansas-city','/casino-floor/kc-3d.html'],
 ['/kc-map','/casino-floor/kc-3d.html'],['/tour?fixture=1','/casino-floor/kc-3d.html?tab=tour&fixture=1'],
 ['/history-tour','/casino-floor/kc-3d.html?tab=tour'],['/3rd-district','/casino-floor/kc-3d.html?tab=3rd-district'],
 ['/truth-ave','/casino-floor/truth-ave.html'],['/truth-ave/','/casino-floor/truth-ave.html'],['/play/truth-ave','/casino-floor/truth-ave.html'],
 ['/st-louis','/casino-floor/truth-ave.html?city=stl'],['/london','/casino-floor/truth-ave.html?city=ldn'],
 ['/dubai','/casino-floor/truth-ave.html?city=dxb'],['/cape-town','/casino-floor/truth-ave.html?city=cpt'],
 ['/tokyo','/casino-floor/truth-ave.html?city=tyo'],['/anchorage','/casino-floor/truth-ave.html?city=anc'],
 ['/i70','/casino-floor/i70.html']
];
for(const [path,target] of aliases){
 test('unchanged redirect '+path,async()=>{
  assert.ok(target,'Expected known map alias');
  const a=await comparable(await request(before,path));
  const b=await comparable(await request(after,path));
  assert.deepEqual(b,a);assert.equal(b.status,308);assert.equal(b.headers.location,target);
 });
}
for(const path of ['/','/casino-floor/','/casino-floor/kc-3d.html','/casino-floor/truth-ave.html','/casino-floor/i70.html','/casino-floor/kc-3d.js','/casino-floor/public-safety-manager.js']){
 test('unchanged response policy '+path,async()=>{
  const a=await comparable(await request(before,path));
  const b=await comparable(await request(after,path));
  assert.deepEqual(a,b);assert.equal(b.status,200);
  if(path.endsWith('/kc-3d.html')){
   assert.match(b.body,/id="public-safety-btn"/);assert.match(b.body,/Public safety call manager/);
   assert.match(b.headers['content-security-policy'],/worker-src 'self' blob:/);
  }
  if(path.endsWith('/kc-3d.js'))assert.match(b.body,/connectPublicSafetyPanel/);
  if(path.endsWith('/public-safety-manager.js'))assert.match(b.body,/export class PublicSafetyCallManager/);
 });
}
test('health is independent from a denied ASSETS binding, GET and HEAD',async()=>{
 for(const r of [before,after]){
  const n=calls.length;
  const response=await request(r,'/health',env(403));
  assert.equal(response.status,200);assert.equal((await response.json()).ok,true);
  const head=await request(r,'/health',env(403),'HEAD');
  assert.equal(head.status,200);assert.equal(await head.text(),'');assert.equal(calls.length,n);
 }
});
test('unconfigured or incorrect tenant returns 503/421, not the monitor 403',async()=>{
 assert.equal((await request(after,'/health',env(200,'DISABLED'))).status,503);
 assert.equal((await request(after,'/health',{...env(),SAAS_REQUIRED:'true'})).status,503);
 assert.equal((await request(after,'/kc-3d',{...env(),TENANT_HOSTS:'{"other.invalid":"other-tenant"}'})).status,421);
 const e={...env(),TENANT_HOSTS:'{"map-test.invalid":"fixture-tenant"}'};
 assert.equal((await request(after,'/kc-3d',e)).status,308);
});
test('HTML asset denial is observable, but does not explain health denial',async()=>{
 for(const r of [before,after]){
  const e=env(403), n=calls.length;
  assert.equal((await request(r,'/kc-3d',e)).status,308);assert.equal(calls.length,n);
  assert.equal((await request(r,'/casino-floor/kc-3d.html',e)).status,403);
  assert.equal(calls.length,n+1);
  assert.equal((await request(r,'/health',e)).status,200);
  assert.equal(calls.length,n+1);
 }
});
test('existing monitor smoke path is not KC 3D and has no direct call-manager assertion',()=>{
 assert.match(read('deploy/smoke.mjs'),/scenario\('3D world \(walk\)', '\/casino-floor\/#\/walk'/);
 assert.doesNotMatch(read('deploy/smoke.mjs'),/public-safety-btn|public-safety-manager|scenario\([^\n]*\/kc-3d/);
 assert.doesNotMatch(read('deploy/monitor.mjs'),/get\('\/kc-3d/);
});
