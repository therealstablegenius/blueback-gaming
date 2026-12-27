// Local-only Level Zero preview. No production route or deployment.
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const floor=resolve(root,'axiom0-casino/floor'), pub=resolve(root,'public');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.mp3':'audio/mpeg','.mp4':'video/mp4','.svg':'image/svg+xml'};
function safe(base,name){const p=resolve(base,'.'+name);return p.startsWith(base+sep)&&existsSync(p)&&statSync(p).isFile()?p:null;}
export async function createLevelZeroPreview(port=0){
  const runtime=[resolve(root,'node_modules/three/build/three.module.js'),resolve(floor,'three.module.js'),resolve(floor,'vendor/three.module.js')].find(p=>existsSync(p));
  if(!runtime)throw Error('Install repository dependencies or restore the checked-in Heartland vendor Three.js module.');
  const srv=http.createServer((req,res)=>{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
    let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);return res.end();}
    if(name==='/'){res.writeHead(302,{Location:'/level-zero.html?quality=low&kit=off'});return res.end();}
    // Preview deliberately has no municipal/live API; engine's documented fallback handles missing city tiles.
    if(name.startsWith('/api/')){res.writeHead(404);return res.end();}
    const p=name==='/three.module.js'?runtime:safe(floor,name)||safe(pub,name);
    if(!p){res.writeHead(404);return res.end();}
    res.writeHead(200,{'Content-Type':MIME[extname(p)]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();createReadStream(p).pipe(res);
  });
  await new Promise((ok,no)=>{srv.once('error',no);srv.listen(port,'127.0.0.1',ok);});
  return {server:srv, url:'http://127.0.0.1:'+srv.address().port+'/level-zero.html?quality=low&kit=off'};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const p=await createLevelZeroPreview(Number(process.env.LEVEL_ZERO_PORT||8765));console.log('Level Zero local review only: '+p.url);}
