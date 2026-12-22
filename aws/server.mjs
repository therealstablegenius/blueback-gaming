import {hostSelector} from '../src/ezmerelda.ts';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MachineCore} from '../src/machine.ts';
import {readTenants,readTenantSecrets,tenantForHost,tenantOracleAccount} from '../src/tenancy.ts';
import {localServer,openStore} from '../local.mjs';

export function createAwsApp({registry,secrets,dataDir,assetsDir,deployment,autoSettle=true,trustAlb=false}){
 if(!['aws-dev','aws-pilot','azure-dev','azure-pilot'].includes(deployment))throw Error('Explicit deployment identifier required');
 const tenants=readTenants(registry),keys=readTenantSecrets(secrets,tenants);
 fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
 const data=fs.realpathSync(dataDir),cores=new Map(),stores=[],byTenant=[];
 try{
  for(const t of tenants.values()){
   const filename=path.join(data,t.id+'.sqlite');
   if(fs.existsSync(filename)&&(!fs.lstatSync(filename).isFile()||fs.lstatSync(filename).isSymbolicLink()))throw Error('Unsafe tenant DB path');
   const store=openStore(filename);stores.push(store);
   const k=keys.get(t.id);
   const core=new MachineCore(store,k?.adminKey,{readKey:k?.oracleReadKey,signingKey:k?.oracleSigningKey,account:tenantOracleAccount(t.id,deployment)});
   if(process.env.OLLAMA_MODEL)core.casino.welcome=hostSelector({fetch},process.env.OLLAMA_MODEL);
   cores.set(t.id,core);byTenant.push({id:t.id,store});
  }
 }catch(e){for(const store of stores)store.db.close();throw e;}
 const server=localServer(null,{assetsDir,trustAlb,resolveTenant:host=>{
   const t=tenantForHost(host,tenants);return t?{origin:t.origin,core:cores.get(t.id)}:undefined;
 }});
 // Bounded ingress queue; tenant-level caps are enforced in the core.
 server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=65000;
 let timer;
 if(autoSettle){timer=setInterval(()=>{for(const core of cores.values())try{core.settleDue()}catch{console.error('Simulation settlement unavailable');}},1500);timer.unref();}
 const close=async()=>{
  clearInterval(timer);
  if(server.listening){server.closeIdleConnections();await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
  for(const store of stores){try{store.db.exec('PRAGMA wal_checkpoint(TRUNCATE)')}finally{store.db.close()}}
 };
 return {server,close,tenants:byTenant,resolveTenant:host=>tenantForHost(host,tenants)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.env.MODE!=='DEMO_ONLY')throw Error('Only DEMO_ONLY mode is supported');
 const deployment=process.env.DEPLOYMENT_ID;
 const dataDir=process.env.DATA_DIR,assetsDir=process.env.CASINO_ASSETS_DIR;
 let registry=process.env.TENANT_HOSTS,secrets=process.env.TENANT_SECRETS;
 if(process.env.RUNTIME_CONFIG_FILE){
  const config=JSON.parse(fs.readFileSync(process.env.RUNTIME_CONFIG_FILE,'utf8'));
  registry=JSON.stringify(config.tenants);secrets=JSON.stringify(config.secrets||{});
 }
 if(!dataDir||!assetsDir||!registry)throw Error('Required AWS environment settings missing');
 process.umask(0o077);
 const app=createAwsApp({registry,secrets,dataDir,assetsDir,deployment,trustAlb:process.env.TRUST_ALB==='true'});
 app.server.listen(Number(process.env.PORT)||3000,process.env.BIND_HOST||'0.0.0.0',()=>console.log('Blueback Gaming play-credit service ready'));
 let closing=false;
 async function shutdown(){if(closing)return;closing=true;try{await app.close();process.exitCode=0}catch{process.exitCode=1}}
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}
