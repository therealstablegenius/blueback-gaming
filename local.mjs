import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {MachineCore,SECURITY} from './src/machine.ts';
const here=path.dirname(fileURLToPath(import.meta.url));
export function openStore(filename=':memory:'){
 const db=new DatabaseSync(filename);db.exec('PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;');
 return {db,exec:(sql,...a)=>db.prepare(sql).all(...a),tx:fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
}
export function localServer(core){
 const assets={'/pair':'pair.html','/pair.html':'pair.html','/pair.js':'pair.js','/fleet-client.js':'fleet-client.js','/admin':'admin.html','/display':'display.html','/admin.html':'admin.html','/admin.css':'admin.css','/admin.js':'admin.js','/display.html':'display.html','/display.js':'display.js','/':'index.html','/index.html':'index.html','/styles.css':'styles.css','/app.js':'app.js','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png'};
 const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
 return http.createServer(async(req,res)=>{
  try{
   if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||'')){res.writeHead(403);res.end();return;}
   const url='http://'+req.headers.host+req.url,p=new URL(url).pathname;
   if(req.method==='GET'&&Object.hasOwn(assets,p)){const f=path.join(here,'public',assets[p]);res.writeHead(200,{...SECURITY,'Content-Type':types[path.extname(f)]});res.end(fs.readFileSync(f));return;}
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v)headers.set(k,String(v));
   const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>8192){res.writeHead(413);res.end();return;}chunks.push(c);}
   const body=chunks.length?Buffer.concat(chunks):undefined;
   const r=await core.fetch(new Request(url,{method:req.method,headers,body}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end();}
 });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 fs.mkdirSync(path.join(here,'data'),{recursive:true,mode:0o700});process.umask(0o077);
 const store=openStore(path.join(here,'data','machine.sqlite')),core=new MachineCore(store,process.env.ADMIN_API_KEY,{readKey:process.env.ORACLE_READ_KEY,signingKey:process.env.ORACLE_SIGNING_KEY,peerWalletAddress:process.env.ORACLE_PEER_WALLET_ADDRESS}),server=localServer(core);
 const timer=setInterval(()=>core.settleDue(),1500);timer.unref();
 server.listen(Number(process.env.PORT)||3000,'127.0.0.1',()=>console.log('AXIOM VLT demo: http://127.0.0.1:'+(Number(process.env.PORT)||3000)));
}
