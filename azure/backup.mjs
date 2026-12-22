// Consistent copy of each live ledger (safe while games are running). Keeps 7
// days beside the ledger and sends each copy to private storage off the server.
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync,backup} from 'node:sqlite';

const IMDS='http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fstorage.azure.com%2F';
export async function upload(file,name,{base,imds=IMDS}){
 const id=await fetch(imds,{headers:{Metadata:'true'},signal:AbortSignal.timeout(10000)});
 if(!id.ok)throw Error('identity '+id.status);
 const {access_token}=await id.json(),body=await fs.openAsBlob(file);
 const r=await fetch(base+'/'+encodeURIComponent(name),{method:'PUT',body,headers:{Authorization:'Bearer '+access_token,'x-ms-version':'2021-12-02','x-ms-blob-type':'BlockBlob'},signal:AbortSignal.timeout(300000)});
 if(!r.ok)throw Error('storage '+r.status);
}

const dir=process.env.DATA_DIR,account=process.env.STORAGE_ACCOUNT,day=new Date().toISOString().slice(0,10);
if(dir){
 const out=path.join(dir,'backups');fs.mkdirSync(out,{recursive:true,mode:0o700});
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.sqlite'))){
  const name=day+'-'+f,file=path.join(out,name),db=new DatabaseSync(path.join(dir,f),{readOnly:true});
  try{await backup(db,file);}finally{db.close();}
  // The local copy is already safe, so a storage problem must not block a deploy.
  if(account)try{await upload(file,name,{base:`https://${account}.blob.core.windows.net/backups`});console.log('Stored off the server:',name);}catch(e){console.error('BACKUP NOT COPIED OFF THE SERVER:',e.message);}
 }
 const cutoff=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
 for(const f of fs.readdirSync(out))if(/^\d{4}-\d{2}-\d{2}-.*\.sqlite$/.test(f)&&f.slice(0,10)<cutoff)fs.unlinkSync(path.join(out,f));
 console.log('Backup complete',day);
}
