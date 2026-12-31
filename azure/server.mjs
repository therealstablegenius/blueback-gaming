// Blueback Gaming on Azure: the full casino, every 3D game, and live multiplayer
// in one process. Play credits only. Exactly one copy may run per data disk.
import {counters} from './traffic.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createAwsApp} from '../aws/server.mjs';
import {attachRealtime} from './realtime.mjs';
import {mountInstitute} from './institute.mjs';

export function createAzureApp(options){
 // Caddy sets X-Forwarded-For itself, so its last entry is the real client.
 const app=createAwsApp({trustAlb:true,...options,deployment:'azure-pilot'}),realtime=attachRealtime(app.server,app);
 // No street-talk model on Azure: answer as Cloudflare does without its AI
 // binding, and the games fall back to their scripted lines.
 // Blueback Institute registrar: its own SQLite file beside the ledger.
 const institute=mountInstitute({dataDir:options.dataDir,env:options.instituteEnv||process.env});
 let traffic;
 try{traffic=counters(options.dataDir,options.assetsDir)}catch{console.warn('Traffic counters unavailable')}
 const [serve]=app.server.listeners('request');app.server.removeListener('request',serve);
 app.server.on('request',(req,res)=>{
  traffic?.track(req,res);
  if(req.url==='/api/street-talk'){req.resume();res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"ok":false,"error":"ai binding not configured"}');return;}
  if(institute.matches(req.url.split('?')[0])){institute.handle(req,res);return;}
  serve(req,res);
 });
 return {server:app.server,realtime,close(){realtime.close();institute.close();return Promise.resolve(app.close()).finally(()=>traffic?.close());}};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {MODE,TENANT_HOSTS,TENANT_SECRETS,DATA_DIR,CASINO_ASSETS_DIR,PORT}=process.env;
 if(MODE!=='DEMO_ONLY')throw Error('Only DEMO_ONLY mode is supported');
 if(!TENANT_HOSTS||!DATA_DIR||!CASINO_ASSETS_DIR)throw Error('TENANT_HOSTS, DATA_DIR and CASINO_ASSETS_DIR are required');
 process.umask(0o077);
 const app=createAzureApp({registry:TENANT_HOSTS,secrets:TENANT_SECRETS,dataDir:DATA_DIR,assetsDir:CASINO_ASSETS_DIR});
 app.server.listen(Number(PORT)||3000,'0.0.0.0',()=>console.log('Blueback Gaming (Azure) ready'));
 let closing=false;
 const shutdown=async()=>{if(closing)return;closing=true;try{await app.close();process.exit(0);}catch{process.exit(1);}};
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}
