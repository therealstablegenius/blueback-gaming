// Isolated HTTP fixture using production route and page-policy helpers for browser regression.
// No API, sessions or casino backend is exposed by this fixture.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {siteRedirect,siteAssetPath,sitePagePolicy,siteFrameOptions,assetType,assetCacheControl} from '../src/site-assets.ts';
const root=resolve(process.env.THE_DON_ASSETS_DIR||'public'),port=Number(process.env.PORT)||8784;
const BASE_CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; worker-src 'self'";
http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1:'+port);if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
 const moved=siteRedirect(u.pathname,u.search);if(moved){res.writeHead(308,{Location:moved});res.end();return}
 const path=siteAssetPath(u.pathname),file=resolve(root,'.'+path);
 if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return}
 try{const body=await readFile(file);res.writeHead(200,{'Content-Type':assetType(path,null)||'application/octet-stream','Cache-Control':assetCacheControl(path,200),'X-Content-Type-Options':'nosniff','X-Frame-Options':siteFrameOptions(path)||'DENY','Referrer-Policy':path==='/the-don/garden.html'?'strict-origin-when-cross-origin':'no-referrer','Content-Security-Policy':sitePagePolicy(path)||BASE_CSP});res.end(req.method==='HEAD'?undefined:body)}catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('THE DON release fixture at http://127.0.0.1:'+port));
