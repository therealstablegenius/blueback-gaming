import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {counters} from './traffic.mjs';
test('aggregate HTML and errors without storing unknown paths or query values',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'bb-traffic-'));
 writeFileSync(join(dir,'game.html'),'test');
 const c=counters(dir,dir);
 const server=createServer((req,res)=>{
  c.track(req,res);
  res.writeHead(req.url==='/bad'?503:200,{'Content-Type':req.url==='/file'?'image/png':'text/html; charset=utf-8'});
  res.end('ok');
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{
  for(const p of ['/game.html?name=private','/health','/_ready','/file','/private','/bad']){
   await (await fetch('http://127.0.0.1:'+server.address().port+p)).text();
  }
 }finally{server.close();c.close()}
 const db=new DatabaseSync(join(dir,'traffic.sqlite'),{readOnly:true});
 const rows=Object.fromEntries(db.prepare('SELECT metric,n FROM traffic').all().map(r=>[r.metric,r.n]));
 db.close();rmSync(dir,{recursive:true});
 assert.deepEqual(rows,{requests:4,pageviews:2,'page:/game.html':1,'page:other':1,'5xx':1});
});
