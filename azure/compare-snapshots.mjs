// Compare two quiescent, private SQLite snapshots. No writes or row values in output.
import {DatabaseSync} from 'node:sqlite';
import {statSync} from 'node:fs';
const [src,dst]=process.argv.slice(2);
if(!src||!dst)throw Error('Provide source and restored snapshot paths');
const a=statSync(src),b=statSync(dst);
if(a.dev===b.dev&&a.ino===b.ino)throw Error('Need independent files');
const open=p=>new DatabaseSync(p,{readOnly:true,allowExtension:false});
const x=open(src),y=open(dst);
const quote=v=>'"'+v.replaceAll('"','""')+'"';
function check(c,msg){if(!c)throw Error(msg)}
function schema(db){
 db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;BEGIN');
 check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok','SQLite integrity failure');
 check(!db.prepare('PRAGMA foreign_key_check').get(),'Broken foreign key');
 return db.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
}
function rows(db,name){
 const q=quote(name);
 const cols=db.prepare('PRAGMA table_info('+q+')').all();
 check(cols.length>0,'Missing columns');
 const keys=cols.map(c=>quote(c.name));
 const stmt=db.prepare('SELECT * FROM '+q+' ORDER BY '+keys.map(k=>k+' COLLATE BINARY').join(','));
 stmt.setReadBigInts(true);
 stmt.setReturnArrays(true);
 return stmt.iterate();
}
try{
 const tables=schema(x),target=schema(y);
 check(tables.some(t=>t.name==='accounts')&&tables.some(t=>t.name==='ledger'),'Not a Blueback game snapshot');
 check(JSON.stringify(tables)===JSON.stringify(target),'Table definitions differ');
 for(const {name} of tables){
  const other=rows(y,name);let n=0;
  for(const row of rows(x,name)){
   const next=other.next();
   check(!next.done&&row.length===next.value.length&&row.every((v,i)=>v instanceof Uint8Array?next.value[i] instanceof Uint8Array&&Buffer.from(v).equals(next.value[i]):Object.is(v,next.value[i])),'Record mismatch');
   n++;
  }
  check(other.next().done,'Extra records');
  console.log(name,n);
 }
 check(!x.prepare('SELECT 1 FROM accounts WHERE reserved<>0 LIMIT 1').get(),'Reserved play credits remain');
 if(tables.some(t=>t.name==='payouts'))check(!x.prepare("SELECT 1 FROM payouts WHERE status='PENDING_SIMULATION' LIMIT 1").get(),'Pending simulated payouts');
 console.log('Snapshot rows match. Pending game and session review still required.');
}finally{x.close();y.close()}
