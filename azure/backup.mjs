// Consistent copy of each live ledger (safe while games are running); keeps 7 days.
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync,backup} from 'node:sqlite';
const dir=process.env.DATA_DIR,out=path.join(dir,'backups'),day=new Date().toISOString().slice(0,10);
fs.mkdirSync(out,{recursive:true,mode:0o700});
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.sqlite'))){
 const db=new DatabaseSync(path.join(dir,f),{readOnly:true});
 try{await backup(db,path.join(out,day+'-'+f));}finally{db.close();}
}
const cutoff=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
for(const f of fs.readdirSync(out))if(/^\d{4}-\d{2}-\d{2}-.*\.sqlite$/.test(f)&&f.slice(0,10)<cutoff)fs.unlinkSync(path.join(out,f));
console.log('Backup complete',day);
