const root='/blueback-university/';
const shortcuts=new Map([
  ['/medical-labs',''],['/ekg','ekg.html'],['/ekg-lab','ekg.html'],['/anatomy','anatomy.html'],
  ['/surgery','surgery.html'],['/surgery-sim','surgery-3d.html'],['/operating-room','operating-room.html']
]);
const policy="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'";
const responseHeaders={'cache-control':'no-store'};
export async function medical(request,env){
  const url=new URL(request.url), path=url.pathname, alias=path.replace(/\/$/,'');
  if(!shortcuts.has(alias)&&!path.startsWith(root))return null;
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  if(shortcuts.has(alias)){
    url.pathname=root+shortcuts.get(alias);
    return new Response(null,{status:302,headers:{...responseHeaders,location:url.href}});
  }
  const file=path.slice(root.length)||'index.html';
  if(!/^(?:(?:audio|anatomy)\/)?[a-zA-Z0-9][\w.-]*\.(?:html|css|js|wasm|mp3|webp|json|glb|pdf|txt)$/.test(file))return new Response('Unknown lab resource',{status:404});
  url.pathname='/medical/'+file;
  const headers=new Headers();
  for(const key of ['range','if-range'])if(request.headers.has(key))headers.set(key,request.headers.get(key));
  const asset=await env.ASSETS.fetch(new Request(url,{headers,method:request.method}));
  if(!asset.ok)return asset;
  const h=new Headers(asset.headers);
  h.set('content-security-policy',policy);
  h.set('x-content-type-options','nosniff');
  h.set('referrer-policy','strict-origin-when-cross-origin');
  h.set('cache-control','public, no-cache, no-transform');
  return new Response(asset.body,{status:asset.status,headers:h});
}
