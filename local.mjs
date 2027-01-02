import http from 'node:http';
import {sh9Release} from './src/sh9-release.ts';
import {isIP} from 'node:net';
import {hostSelector,openingSelector} from './src/ezmerelda.ts';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {MachineCore,SECURITY} from './src/machine.ts';
import {kcToday} from './src/kc-today.ts';
import {kcMap} from './src/kc-tiles.ts';
import {kcRailroad} from './src/kc-railroad.ts';
import {homesFeed} from './src/homes.ts';
import {siteAssetPath,sitePagePolicy,assetCacheControl,siteRedirect,siteFrameOptions} from './src/site-assets.ts';
const here=path.dirname(fileURLToPath(import.meta.url));
export function openStore(filename=':memory:'){
 const db=new DatabaseSync(filename);db.exec('PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;');
 return {db,exec:(sql,...a)=>db.prepare(sql).all(...a),tx:fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
}
export function localServer(core,options={}){
 const publicOrigin=options.publicOrigin?new URL(options.publicOrigin):null;
 if(publicOrigin&&(publicOrigin.protocol!=='https:'||publicOrigin.pathname!=='/'||publicOrigin.username||publicOrigin.password||publicOrigin.search||publicOrigin.hash))throw Error('PUBLIC_ORIGIN must be an exact HTTPS origin');
 const assets={'/radio-queue-client.js':'radio-queue-client.js','/radio-mixer.js':'radio-mixer.js','/radio-mixer-core.js':'radio-mixer-core.js','/mandingo-wave-radio.webmanifest':'mandingo-wave-radio.webmanifest','/mandingo-wave-radio':'sexchun8-radio.html','/mandingo-wave-radio/':'sexchun8-radio.html','/sexchun8-radio':'sexchun8-radio.html','/sexchun8-radio/':'sexchun8-radio.html','/sexchun8-radio.html':'sexchun8-radio.html','/sexchun8-radio.css':'sexchun8-radio.css','/sexchun8-dj-video.mp4':'sexchun8-dj-video.mp4','/sexchun8-dj-poster.jpg':'sexchun8-dj-poster.jpg','/sexchun8-radio.js':'sexchun8-radio.js','/casino-audio.js':'casino-audio.js','/screen-fit.js':'screen-fit.js','/doors.css':'doors.css','/stage.js':'stage.js','/stage.css':'stage.css','/cabinet':'cabinet.html','/cabinet.html':'cabinet.html','/room':'room.html','/room.html':'room.html','/rtp':'rtp.html','/rtp.html':'rtp.html','/trust':'rtp.html','/rtp.js':'rtp.js','/rtp.css':'rtp.css','/lobby.css':'lobby.css','/room.css':'room.css','/club-api.js':'club-api.js','/lobby.js':'lobby.js','/room.js':'room.js','/parlor-room.js':'parlor-room.js','/ez-checkin.js':'ez-checkin.js','/ez-checkin.css':'ez-checkin.css','/media/dealer-howard.jpg':'media/dealer-howard.jpg','/media/blueback-opening.mp4':'media/blueback-opening.mp4','/media/opening-poster.webp':'media/opening-poster.webp','/media/rooms.webp':'media/rooms.webp','/media/afrotron-promo.mp4':'media/afrotron-promo.mp4','/media/afrotron-promo.webp':'media/afrotron-promo.webp','/pair':'pair.html','/pair.html':'pair.html','/pair.js':'pair.js','/fleet-client.js':'fleet-client.js','/admin':'admin.html','/display':'display.html','/admin.html':'admin.html','/admin.css':'admin.css','/admin.js':'admin.js','/display.html':'display.html','/display.js':'display.js','/':'index.html','/index.html':'index.html','/styles.css':'styles.css','/app.js':'app.js','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png'};
 const root=options.assetsDir?path.resolve(options.assetsDir):path.join(here,'public');
 if(fs.existsSync(path.join(root,'blueback3d.js')))assets['/blueback3d.js']='blueback3d.js';
 if(options.assetsDir){
  for(const name of fs.readdirSync(path.join(root,'casino-floor'))){
    if(fs.statSync(path.join(root,'casino-floor',name)).isFile())assets['/casino-floor/'+name]='casino-floor/'+name;
  }
  // Every built subfolder (hall, kc3d, london3d/models, ...), so a new 3D asset folder is never left out.
  for(const e of fs.readdirSync(path.join(root,'casino-floor'),{recursive:true,withFileTypes:true}))if(e.isFile()){const rel=path.relative(root,path.join(e.parentPath,e.name)).split(path.sep).join('/');assets['/'+rel]=rel;}
  assets['/casino-floor/']='casino-floor/index.html';
  for(const f of ['university-directory.html','bu-campus.css','bu-campus.js','bu-course-list.js','bu-study-pass.js','bu-study-view.js'])if(fs.existsSync(path.join(root,f)))assets['/'+f]=f;
  // Restore parity for the existing public Africa page; do not recursively expose the directory.
  const africaPage='africa/index.html';
  if(fs.existsSync(path.join(root,africaPage)))assets['/'+africaPage]=africaPage;
  // The labs serve a single compiled DSP module. Keep the other WASM paths unchanged.
  const labDsp='blueback-university/axiom0.wasm';
  if(fs.existsSync(path.join(root,labDsp)))assets['/'+labDsp]=labDsp;
  // Only these additional public build outputs belong in the static allowlist.
  // Never scan the application root, uploaded data or registrar directories.
  for(const f of ['misfits-theatre.css','presented-by.css','presented-by.js','storefront.css','storefront.js','terms.html']){
    if(fs.existsSync(path.join(root,f)))assets['/'+f]=f;
  }
  for(const name of ['africa/js','blueback-university','hells-half-acre','hooligan-kc','hooligan-kc-3d','misfits',
    'night-shift-on-the-river','no-one-can-hear-you-scream','the-don-saga','the-holler',
    'what-the-mind-cannot','what-the-mind-cannot-3d']){
    const dir=path.join(root,name);
    if(!fs.existsSync(dir))continue;
    for(const e of fs.readdirSync(dir,{recursive:true,withFileTypes:true})){
      if(!e.isFile()||!/(?:\.(?:css|html|js|mjs|pdf|webp|mp3|mp4|png|json|pck|wasm\.gz|txt|md|glb)|^(?:three-)?LICENSE)$/.test(e.name))continue;
      const rel=path.relative(root,path.join(e.parentPath,e.name)).split(path.sep).join('/');
      assets['/'+rel]=rel;
    }
  }
  const nasa=path.join(root,'nasa-maps');if(fs.existsSync(nasa))for(const e of fs.readdirSync(nasa,{recursive:true,withFileTypes:true}))if(e.isFile()){const rel=path.relative(root,path.join(e.parentPath,e.name)).split(path.sep).join('/');assets['/'+rel]=rel;}
  const donDir=path.join(root,'the-don');if(fs.existsSync(donDir))for(const e of fs.readdirSync(donDir,{recursive:true,withFileTypes:true}))if(e.isFile()){const rel=path.relative(root,path.join(e.parentPath,e.name)).split(path.sep).join('/');assets['/'+rel]=rel;}
  const geninedir=path.join(root,'genine');
  if(fs.existsSync(geninedir))for(const name of fs.readdirSync(geninedir))if(fs.statSync(path.join(geninedir,name)).isFile())assets['/genine/'+name]='genine/'+name;
  // Serve only the game's published dialogue files alongside its top-level assets.
  const dialogueDir=path.join(geninedir,'voices');
  if(fs.existsSync(dialogueDir))for(const clip of fs.readdirSync(dialogueDir,{withFileTypes:true})){
    if(clip.isFile()&&/^[a-z0-9-]+\.mp3$/.test(clip.name))assets['/genine/voices/'+clip.name]='genine/voices/'+clip.name;
  }
  const sh9dir=path.join(root,'slaughterhouse9');
  if(fs.existsSync(sh9dir))for(const name of fs.readdirSync(sh9dir))assets['/slaughterhouse9/'+name]='slaughterhouse9/'+name;
  const policies=path.join(root,'privacy');if(fs.existsSync(policies)){for(const name of fs.readdirSync(policies)){assets['/privacy/'+name]='privacy/'+name;if(name.endsWith('.html'))assets['/privacy/'+name.slice(0,-5)]='privacy/'+name;}assets['/privacy']=assets['/privacy/']='privacy/index.html';}
  for(const f of ['THREE-LICENSE.txt','build.json','verify-audio.html','verify-audio.js','verify-audio.css'])if(fs.existsSync(path.join(root,f)))assets['/'+f]=f;
  assets['/ez-asides.js']='ez-asides.js';
  assets['/slots.html']='slots.html';assets['/orbital.html']='orbital.html';
 }
 if(fs.existsSync(path.join(root,'voice')))for(const file of fs.readdirSync(path.join(root,'voice')))if(/^[a-z-]+\.mp3$/.test(file))assets['/voice/'+file]='voice/'+file;
 const types={'.pdf':'application/pdf','.mjs':'text/javascript','.pck':'application/octet-stream','':'text/plain; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp4':'video/mp4','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.task':'application/octet-stream','.txt':'text/plain; charset=utf-8','.glb':'model/gltf-binary','.gz':'application/gzip','.md':'text/markdown; charset=utf-8'};
 return http.createServer(async(req,res)=>{
  try{
   if(options.resolveTenant&&req.url==='/_ready'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('ready');return;}
   const tenant=options.resolveTenant?.(req.headers.host);
   if(options.resolveTenant&&!tenant){res.writeHead(421,{'Cache-Control':'no-store'});res.end('Unknown tenant');return;}
   if(!options.resolveTenant&&(publicOrigin?req.headers.host!==publicOrigin.host:!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||''))){res.writeHead(403);res.end();return;}
   if(!req.url?.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);res.end();return;}
   const url=(tenant?.origin||publicOrigin?.origin||'http://'+req.headers.host)+req.url,p=new URL(url).pathname;
   if(['GET','HEAD'].includes(req.method)&&p==='/casino-floor'&&options.assetsDir){res.writeHead(308,{Location:'/casino-floor/'});res.end();return;}
   if(['GET','HEAD'].includes(req.method)&&options.assetsDir){const moved=siteRedirect(p,new URL(url).search);if(moved){res.writeHead(308,{Location:moved});res.end();return;}}
   if(['GET','HEAD'].includes(req.method)&&options.assetsDir){
    const sh9=sh9Release(p);
    if(sh9){res.writeHead(sh9.status,{...SECURITY,'Content-Type':'application/json','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:sh9.body);return;}
   }
   if(['GET','HEAD'].includes(req.method)&&Object.hasOwn(assets,p)){
    const f=path.join(root,assets[p]),size=fs.statSync(f).size,ext=path.extname(f);const headers={...SECURITY,'Content-Type':types[ext],'Content-Length':size,'Cache-Control':assetCacheControl(p,200)};
    const policy=sitePagePolicy(siteAssetPath(p));if(policy)headers['Content-Security-Policy']=policy;const frameOptions=siteFrameOptions(siteAssetPath(p));if(frameOptions)headers['X-Frame-Options']=frameOptions;if(policy&&policy.includes('youtube-nocookie'))headers['Referrer-Policy']='strict-origin-when-cross-origin';
    let start=0,end=size-1,status=200;const range=req.headers.range;
    if(ext==='.mp4'){headers['Accept-Ranges']='bytes';if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}if(!m[1])start=Math.max(0,size-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}headers['Content-Range']='bytes '+start+'-'+end+'/'+size;headers['Content-Length']=end-start+1;status=206}}
    res.writeHead(status,headers);if(req.method==='HEAD')res.end();else fs.createReadStream(f,{start,end}).pipe(res);return;
   }
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v)headers.set(k,String(v));
   if(options.resolveTenant){
    headers.delete('CF-Connecting-IP');
    // In the private AWS deployment only, ALB append mode writes the
    // immediate client address at the end of XFF. Never trust a client-
    // supplied Cloudflare header or the spoofable earlier XFF entries.
    if(options.trustAlb){
      const last=String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim();
      if(isIP(last))headers.set('CF-Connecting-IP',last);
    }
   }
   const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>8192){res.writeHead(413);res.end();return;}chunks.push(c);}
   const body=chunks.length?Buffer.concat(chunks):undefined;
   const r=((p==='/api/homes'||p.startsWith('/api/homes/'))&&await homesFeed(new Request(url,{method:req.method}),options.homes))||(p==='/api/kc-today'&&await kcToday(new Request(url,{method:req.method}),{fetch:options.todayFetch}))||(p.startsWith('/api/kc-railroad/')&&await kcRailroad(new Request(url,{method:req.method}),{fetch:options.railFetch||options.kcFetch,cache:options.kcCache}))||(p.startsWith('/api/kc/')&&await kcMap(new Request(url,{method:req.method,headers,body}),{fetch:options.kcFetch,cache:options.kcCache,realKey:options.realKey||process.env.GOOGLE_TILES_KEY}))||await (tenant?.core||core).fetch(new Request(url,{method:req.method,headers,body}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end();}
 });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const dataDir=process.env.DATA_DIR||path.join(here,'data');fs.mkdirSync(dataDir,{recursive:true,mode:0o700});process.umask(0o077);
 if(process.env.BIND_HOST&&process.env.BIND_HOST!=='127.0.0.1'&&!process.env.PUBLIC_ORIGIN)throw Error('Non-loopback binding requires PUBLIC_ORIGIN');
 const store=openStore(path.join(dataDir,'machine.sqlite')),core=new MachineCore(store,process.env.ADMIN_API_KEY,{readKey:process.env.ORACLE_READ_KEY,signingKey:process.env.ORACLE_SIGNING_KEY,peerWalletAddress:process.env.ORACLE_PEER_WALLET_ADDRESS}),server=localServer(core,{publicOrigin:process.env.PUBLIC_ORIGIN,assetsDir:process.env.CASINO_ASSETS_DIR,homes:process.env.HOMES_FEED&&{get:async(k)=>k==='feed'?fs.readFileSync(process.env.HOMES_FEED,'utf8'):fs.readFileSync(path.join(process.env.HOMES_PHOTOS||'photos',k.slice(6)+'.webp'))}});
   if(process.env.OLLAMA_MODEL){core.casino.welcome=hostSelector({fetch},process.env.OLLAMA_MODEL);core.casino.opening=openingSelector({fetch},process.env.OLLAMA_MODEL);}
 const timer=setInterval(()=>core.settleDue(),1500);timer.unref();
 server.listen(Number(process.env.PORT)||3000,process.env.BIND_HOST||'127.0.0.1',()=>console.log('AXIOM VLT demo: http://127.0.0.1:'+(Number(process.env.PORT)||3000)));
}
