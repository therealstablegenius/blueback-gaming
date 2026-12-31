import {addSchoolNavigation,lobbyResponse} from './medical/entrances.mjs';
import {medical} from './medical/routes.mjs';
const ROOT='/simulation-lab/';
const SCHOOL_HOST='bluebackgaming.com';
const publicCampus=new Set(['/university-directory.html','/bu-campus.js','/bu-campus.css','/bu-course-list.js','/bu-study-view.js','/bu-study-pass.js']);
const names=['cdl','flight','dump','law','swim','broker','barber','specialty','blockchain'];
const legacy=new Map(names.flatMap(n=>[[`/${n}-school`,`${n}-school.html`],[`/casino-floor/${n}-school.html`,`${n}-school.html`]]));
legacy.set('/truck-driving-school','cdl-school.html');
legacy.set('/simkit','flight-school.html');
const primary={
 'cdl-school.html':'practice3d.html?lab=cdl','dump-school.html':'practice3d.html?lab=dump',
 'law-school.html':'practice3d.html?lab=law','swim-school.html':'practice3d.html?lab=swim',
 'broker-school.html':'practice3d.html?lab=broker','barber-school.html':'practice3d.html?lab=barber',
 'blockchain-school.html':'practice3d.html?lab=blockchain'
};
const tracks=new Set(['aircraft-engine','helicopter','airplane-preflight','tugboat','maritime-duo','forklift','wind-turbine','blacksmith','construction','zoo','corrections','metacognition','metacognition_ops']);
function primaryFile(file,url){

 if(file==='flight-school.html'){const id=url.searchParams.get('lab');return id==='truck'?'vehicle-practice.html?vehicle=triples':id==='atc'?'practice3d.html?lab=atc':'vehicle-practice.html?vehicle=aircraft';}
 if(file==='specialty-school.html'){const t=url.searchParams.get('track')||'aircraft-engine';if(!tracks.has(t))return null;return t==='helicopter'?'vehicle-practice.html?vehicle=helicopter':'practice3d.html?lab='+t;}
 return primary[file]||null;
}
export function patchTruckHtml(source){const link='<a id="blueback-fleet-mode" href="/simulation-lab/vehicle-practice.html?vehicle=triples">Drive single, double &amp; triple rigs · 3D Fleet Academy</a>';if(source.includes('id="blueback-fleet-mode"'))return source;return source.replace(/(<button[^>]+id="sd-start"[^>]*>)/i,'<p class="sd-fine">'+link+'</p>$1');}
const locked=new Set(['bodywork','consent','range','vault']);
const csp="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
function redirect(url,path){url.pathname=path;return new Response(null,{status:302,headers:{location:url.toString(),'cache-control':'no-store'}})}
function invalid(){return new Response('Simulator unavailable or restricted.',{status:404,headers:{'content-type':'text/plain;charset=utf-8','cache-control':'no-store'}})}
export function patchSchoolLanding(source){
 // Production can still serve the previous university page from the shared domain.
 if(!source.includes('id="bu-medical-labs"')){
   const labs='<a class="button ghost" id="bu-medical-labs" href="/blueback-university/">Medical Labs</a>';
   const actions=/(<p class="actions">)([\s\S]*?)(<\/p>)/i;
   source=actions.test(source)?source.replace(actions,'$1$2 '+labs+'$3'):
     source.replace(/(<a[^>]+class="my-courses"[^>]*>[^<]*<\/a>)/i,'$1'+labs);
 }
 source=source.replace('href="/university-directory.html#labs">Hands-on simulator gallery','href="/simulation-lab/">Hands-on simulator gallery');
 source=addSchoolNavigation(source);
 const link='<a id="bu-simulator-gallery" href="/university-directory.html#labs">Simulation labs</a>';
 if(!source.includes('id="bu-simulator-gallery"')&&!source.includes('href="/university-directory.html#labs"'))source=source.replace(/(<a[^>]+class="my-courses"[^>]*>[^<]*<\/a>)/i,'$1'+link);
 // Preserve contextual lab navigation even when the upstream landing is older.
 if(!source.includes('>Explore simulation labs</a>'))source=source.replace('href="/university-directory.html#practice">Practice all 67 courses</a>','href="/university-directory.html#practice">Practice all 67 courses</a> <a href="/university-directory.html#labs">Explore simulation labs</a>');
 if(!source.includes('>Explore hands-on labs</a>'))source=source.replace('href="/practice">Original Institute practice tests</a>','href="/practice">Original Institute practice tests</a> &middot; <a href="/university-directory.html#labs">Explore hands-on labs</a>');
 return source;
}
export function patchCampusHtml(source){
 const entry='<script type="module" src="/simulation-lab/school-entry.js"></script>';
 if(source.includes(entry))return source;
 return source.replace(/<\/head>/i,entry+'</head>');
}
export async function handle(request,env,upstream=fetch){
 const url=new URL(request.url); const path=url.pathname;
 if(url.hostname===SCHOOL_HOST){
   // Only the exact Grand Lobby URL. Game, map, API and asset routes stay upstream.
   if(path==='/')return lobbyResponse(request,upstream);
   const result=await medical(request,env);
   if(result)return result;
 }
 if(publicCampus.has(path)&&url.hostname===SCHOOL_HOST){
   if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
   url.pathname='/campus'+path;
   const response=await env.ASSETS.fetch(new Request(url,{method:request.method}));
   if(!response.ok)return invalid();
   const headers=new Headers(response.headers);
   headers.set('cache-control','no-cache, no-transform');
   headers.set('content-security-policy',csp);
   headers.set('x-content-type-options','nosniff');
   headers.set('referrer-policy','strict-origin-when-cross-origin');
   return new Response(response.body,{status:response.status,headers});
 }
 if((path==='/casino-floor/diesel.html'||path==='/university'||path==='/casino-floor/institute.html')&&url.hostname===SCHOOL_HOST){
   const response=await upstream(request);
   if(!response.ok||request.method!=='GET'||!response.headers.get('content-type')?.includes('text/html'))return response;
   const source=await response.text(),patched=path==='/casino-floor/diesel.html'?patchTruckHtml(source):patchSchoolLanding(source);
   const headers=new Headers(response.headers);
   headers.delete('content-length');headers.delete('content-encoding');headers.delete('etag');
   headers.set('cache-control','no-store');
   return new Response(patched,{status:response.status,headers});
 }
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const clean=path.replace(/\/$/,'');
 if(legacy.has(clean))return redirect(url,ROOT+legacy.get(clean));
 if(path==='/simulation-lab')return redirect(url,ROOT);
 if(!path.startsWith(ROOT)){
   // A narrow prefix route may match a non-school path with a similar prefix.
   // Let the existing Custom Domain handle it; never replace game resources.
   return url.hostname===SCHOOL_HOST?upstream(request):invalid();
 }
 const file=path.slice(ROOT.length)||'index.html';
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(file)||['simkit-technical-tracks.js','simkit-human-tracks.js'].includes(file))return invalid();
 if(file==='specialty-school.html'&&locked.has(url.searchParams.get('track')))return invalid();
 const next=primaryFile(file,url);if(next){const dst=new URL(ROOT+next,url);return new Response(null,{status:302,headers:{location:dst.toString(),'cache-control':'no-store'}});}
 url.pathname='/casino-floor/'+file;
 const response=await env.ASSETS.fetch(new Request(url,{method:request.method}));
 if(!response.ok)return invalid();
 const headers=new Headers(response.headers);
 headers.set('content-security-policy',csp);
 headers.set('x-content-type-options','nosniff');
 headers.set('x-frame-options','DENY');
 headers.set('referrer-policy','strict-origin-when-cross-origin');
 // Avoid injected third-party scripts on the gallery and children's lessons.
 headers.set('cache-control',(file==='doctor-academy.html'||file==='index.html')?'public, no-cache, no-transform':'no-cache');
 return new Response(response.body,{status:response.status,headers});
}
export default {fetch: (request,env) => handle(request,env)};
