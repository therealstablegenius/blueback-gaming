// Aggregate only. Run "node azure/traffic.mjs 7" inside the app container.
import {DatabaseSync} from 'node:sqlite';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readdirSync} from 'node:fs';
export function counters(dir,assets){
 const db=new DatabaseSync(join(dir,'traffic.sqlite'));
 db.exec("PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS traffic(day TEXT, metric TEXT, n INTEGER, PRIMARY KEY(day,metric));");
 const save=db.prepare('INSERT INTO traffic VALUES(?,?,?) ON CONFLICT(day,metric) DO UPDATE SET n=n+excluded.n');
 const pages=new Set(['/','/casino-floor/']);
 for(const f of readdirSync(assets,{recursive:true}))if(f.endsWith('.html'))pages.add('/'+f);
 const pending=new Map();
 function count(day,key){const k=day+' '+key;pending.set(k,(pending.get(k)||0)+1)}
 function flush(){
  if(!pending.size)return;
  try{
   db.exec('BEGIN');
   for(const [k,n] of pending)save.run(k.slice(0,10),k.slice(11),n);
   db.exec("DELETE FROM traffic WHERE day<date('now','-89 days');COMMIT");
   pending.clear();
  }catch{if(db.isTransaction)db.exec('ROLLBACK');console.warn('Traffic counters pending retry')}
 }
 const timer=setInterval(flush,15000);timer.unref();
 return {track(req,res){
  const path=req.url.split('?')[0];
  if(['/health','/_ready','/favicon.ico'].includes(path))return;
  let html=false;
  const send=res.writeHead;
  res.writeHead=function(...args){
   const h=args[2]||args[1]||{};
   html=/^text\/html/i.test(String(h['Content-Type']||h['content-type']||this.getHeader('content-type')||''));
   return send.apply(this,args);
  };
  res.once('finish',()=>{
   const day=new Date().toISOString().slice(0,10);
   count(day,'requests');
   if(res.statusCode>=400)count(day,res.statusCode>=500?'5xx':'4xx');
   if(req.method==='GET' && res.statusCode===200 && html){
    count(day,'pageviews');
    count(day,'page:'+(pages.has(path)?path:'other'));
   }
  });
 },close(){clearInterval(timer);flush();db.close()}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const days=Number(process.argv[2]||7);
 if(!Number.isInteger(days)||days<1||days>90)throw Error('Choose 1 to 90 UTC days');
 const db=new DatabaseSync(join(process.env.DATA_DIR,'traffic.sqlite'),{readOnly:true});
 const since='-'+(days-1)+' days';
 console.table(db.prepare("SELECT day,metric,n FROM traffic WHERE day>=date('now',?) AND metric NOT LIKE 'page:%' ORDER BY day DESC,metric").all(since));
 console.table(db.prepare("SELECT substr(metric,6) AS page,sum(n) AS views FROM traffic WHERE day>=date('now',?) AND metric LIKE 'page:%' GROUP BY metric ORDER BY views DESC LIMIT 20").all(since));
 db.close();
}
