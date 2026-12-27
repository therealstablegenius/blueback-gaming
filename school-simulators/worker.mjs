const ROOT='/simulation-lab/';
const SCHOOL_HOST='bluebackgaming.com';
const names=['cdl','flight','dump','law','swim','broker','barber','specialty','blockchain'];
const legacy=new Map(names.flatMap(n=>[[`/${n}-school`,`${n}-school.html`],[`/casino-floor/${n}-school.html`,`${n}-school.html`]]));
legacy.set('/truck-driving-school','cdl-school.html');
legacy.set('/simkit','flight-school.html');
const locked=new Set(['bodywork','consent','range','vault']);
const csp="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
function redirect(url,path){url.pathname=path;return new Response(null,{status:302,headers:{location:url.toString(),'cache-control':'no-store'}})}
function invalid(){return new Response('Simulator unavailable or restricted.',{status:404,headers:{'content-type':'text/plain;charset=utf-8','cache-control':'no-store'}})}
export function patchCampusScript(source){
 const marker='function simulations(){';
 // Only the legacy simulator menu is replaced. Preserve the entire rest of the
 // live campus script, including courses, student state, catalog and API calls.
 if(source.includes(marker)&&source.includes('Simulation labs')&&source.includes("const labs=[")){
   return source.replace(marker,marker+"if(location.hash==='#labs'||location.hash.startsWith('#labs/')){location.replace('/simulation-lab/');return;}");
 }
 return source;
}
export async function handle(request,env,upstream=fetch){
 const url=new URL(request.url); const path=url.pathname;
 if(path==='/bu-campus.js'&&url.hostname===SCHOOL_HOST){
   const response=await upstream(request);
   if(!response.ok||request.method!=='GET')return response;
   const source=await response.text(),patched=patchCampusScript(source);
   const headers=new Headers(response.headers);
   // Response body may have been decompressed by the runtime.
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
 url.pathname='/casino-floor/'+file;
 const response=await env.ASSETS.fetch(new Request(url,{method:request.method}));
 if(!response.ok)return invalid();
 const headers=new Headers(response.headers);
 headers.set('content-security-policy',csp);
 headers.set('x-content-type-options','nosniff');
 headers.set('x-frame-options','DENY');
 headers.set('referrer-policy','strict-origin-when-cross-origin');
 headers.set('cache-control','no-cache');
 return new Response(response.body,{status:response.status,headers});
}
export default {fetch: (request,env) => handle(request,env)};
