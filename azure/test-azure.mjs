import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {WebSocket} from 'ws';
import {buildCasino} from '../deploy/build-casino.mjs';
import {SITE_REDIRECTS} from '../src/site-assets.ts';
import {createAzureApp} from './server.mjs';
const host='games.example.test',origin='https://'+host,{out}=buildCasino();
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'blueback-azure-'));
const start=async()=>{const app=createAzureApp({registry:JSON.stringify({[host]:'blueback'}),dataDir,assetsDir:out});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));return app;};
const call=(app,url,{method='GET',body,cookie}={})=>new Promise((ok,no)=>{const data=body&&JSON.stringify(body);const q=http.request({host:'127.0.0.1',port:app.server.address().port,path:url,method,headers:{Host:host,Origin:origin,...(data?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)}:{}),...(cookie?{Cookie:cookie}:{})}},r=>{const b=[];r.on('data',x=>b.push(x));r.on('end',()=>ok({status:r.statusCode,headers:r.headers,body:Buffer.concat(b)}));});q.on('error',no);q.end(data);});
function join(app,route,o=origin,h=host){
 const ws=new WebSocket('ws://127.0.0.1:'+app.server.address().port+route,{origin:o,headers:{Host:h}}),seen=[],waits=[];
 ws.on('message',d=>{seen.push(JSON.parse(d));for(const w of [...waits])w();});
 return {ws,say:m=>ws.send(JSON.stringify(m)),refused:()=>new Promise((ok,no)=>{ws.on('unexpected-response',(_,r)=>{ok(r.statusCode);ws.terminate();});ws.on('open',()=>no(Error('should be refused')));ws.on('error',()=>{});}),
  until:f=>new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('timed out; saw '+seen.map(m=>m.t||m.type))),5000),check=()=>{const m=seen.find(f);if(m){clearTimeout(t);waits.splice(waits.indexOf(check),1);ok(m);}};waits.push(check);check();})};
}
test('every built file and every short game link is served once all nine episodes open',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2027-01-01T01:00:00Z'));
 const app=await start();
 try{
  for(const e of fs.readdirSync(out,{recursive:true,withFileTypes:true}))if(e.isFile()){
   const rel='/'+path.relative(out,path.join(e.parentPath,e.name)),r=await call(app,encodeURI(rel));
   assert.equal(r.status,200,rel);assert.ok(r.headers['content-type']&&r.headers['content-type']!=='undefined',rel+' type');
   assert.equal(r.body.length,fs.statSync(path.join(out,rel)).size,rel);
  }
  for(const from of Object.keys(SITE_REDIRECTS)){const r=await call(app,from);assert.equal(r.status,308,from);assert.equal((await call(app,r.headers.location.split('?')[0])).status,200,from);}
  assert.equal((await call(app,'/api/street-talk',{method:'POST',body:{utterance:'hi'}})).status,503);
 }finally{await app.close();}
});
test('the existing public Africa page has exact static-path parity without widening other access',async()=>{
 const app=await start();
 try{
  const file='/africa/index.html',expected=fs.readFileSync(path.join(out,'africa','index.html'));
  const r=await call(app,file);
  assert.equal(r.status,200);
  assert.match(r.headers['content-type'],/^text\/html/);
  assert.match(r.headers['content-security-policy'],/frame-ancestors 'none'/);
  assert.deepEqual(r.body,expected);
  const h=await call(app,file,{method:'HEAD'});
  assert.equal(h.status,200);assert.equal(Number(h.headers['content-length']),expected.length);assert.equal(h.body.length,0);
  for(const name of fs.readdirSync(path.join(out,'africa','js')).filter(f=>f.endsWith('.js'))){
   const url='/africa/js/'+name,source=fs.readFileSync(path.join(out,'africa','js',name));
   const module=await call(app,url);
   assert.equal(module.status,200,url);
   assert.match(module.headers['content-type'],/^text\/javascript/);
   assert.deepEqual(module.body,source);
   const head=await call(app,url,{method:'HEAD'});
   assert.equal(head.status,200);assert.equal(Number(head.headers['content-length']),source.length);assert.equal(head.body.length,0);
  }
  for(const alias of ['/africa','/africa/']){
   const moved=await call(app,alias);assert.equal(moved.status,308);assert.equal(moved.headers.location.split('?')[0],file);
  }
  const unknown=await call(app,'/africa/never-allowlisted-private.txt');
  assert.ok([401,404].includes(unknown.status),'unknown sibling must remain unserved');
 }finally{await app.close();}
});
test('unlisted Africa scripts remain private even if present on disk',async()=>{
 const assetsDir=fs.mkdtempSync(path.join(os.tmpdir(),'blueback-assets-'));
 let app;
 try{
  fs.mkdirSync(path.join(assetsDir,'casino-floor'));
  fs.mkdirSync(path.join(assetsDir,'africa','js'),{recursive:true});
  const file='/africa/js/unlisted.js';
  fs.writeFileSync(path.join(assetsDir,file),'// private fixture');
  app=createAzureApp({registry:JSON.stringify({[host]:'blueback'}),dataDir,assetsDir});
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  for(const method of ['GET','HEAD']){
   const r=await call(app,file,{method});
   assert.ok([401,404].includes(r.status),method+' must reject an unlisted file');
  }
 }finally{await app?.close();fs.rmSync(assetsDir,{recursive:true,force:true});}
});
test('two players see each other in Truth Ave, the Oracle world and the arena',async()=>{
 const app=await start();
 try{
  for(const [route,key,welcome,arrive] of [['/truth-ave/ws','t','welcome','join'],['/world/ws','t','welcome','join'],['/arena/ws','type','WELCOME','PLAYER_JOINED']]){
   const a=join(app,route);const hi=await a.until(m=>m[key]===welcome);
   const b=join(app,route);const hey=await b.until(m=>m[key]===welcome);
   assert.notEqual(hi.id,hey.id);assert.equal((hey.runners||hey.peers||hey.players.filter(p=>p.id!==hey.id))[0].id,hi.id);
   await a.until(m=>m[key]===arrive);
   if(key==='t'){b.say({t:'pos',x:12,y:1.7,z:-9,yaw:1,s:3,k:0,m:'walk'});const p=await a.until(m=>m.t==='pos');assert.equal(p.id,hey.id);assert.equal(p.x,12);}
   else await a.until(m=>m.type==='WAVE_STARTED'||m.type==='STATE'||m.type==='SNAPSHOT'||/STATE|TICK|SNAP|SYNC/.test(m.type));
   b.ws.close();await a.until(m=>/^leave$|PLAYER_LEFT/.test(m[key]));a.ws.close();
  }
 }finally{await app.close();}
});
test('sockets from another site, host or path are refused',async()=>{
 const app=await start();
 try{
  assert.equal(await join(app,'/truth-ave/ws','https://evil.example').refused(),403);
  { const a=join(app,'/tour/ws');await a.until(m=>m.t==='welcome');const b=join(app,'/tour/ws');await b.until(m=>m.t==='welcome');const dep=Math.floor(Date.now()/3600000)+2;a.say({t:'hello',name:'Ann'});await a.until(m=>m.t==='you');await b.until(m=>m.t==='here'&&m.name==='Ann');a.say({t:'pos',m:'walk',x:5,y:0,z:5,r:0});b.say({t:'pos',m:'walk',x:9,y:0,z:5,r:0});a.say({t:'book',dep});const k=await a.until(m=>m.t==='booked');assert.equal((await b.until(m=>m.t==='tally'&&m.booked[dep]===1)).booked[dep],1);a.say({t:'cancel',dep,code:k.code});assert.equal((await a.until(m=>m.t==='canceled')).ok,true);a.say({t:'say',text:'hello from Prospect'});assert.equal((await b.until(m=>m.t==='say')).text,'hello from Prospect');a.ws.close();b.ws.close(); } // two people on the history tour, and a reservation
  { const a=join(app,'/drag/ws');await a.until(m=>m.t==='welcome');const b=join(app,'/drag/ws');await b.until(m=>m.t==='welcome');a.say({t:'find',name:'Ann',car:'orbiter'});await a.until(m=>m.t==='waiting');b.say({t:'find',name:'Bo',car:'dually'});assert.equal((await a.until(m=>m.t==='found')).foe.name,'Bo');a.say({t:'ready'});b.say({t:'ready'});const x=await a.until(m=>m.t==='race'),y=await b.until(m=>m.t==='race');assert.equal(x.at,y.at);a.ws.close();b.ws.close(); } // two racers meet on the drag strip
  assert.equal(await join(app,'/truth-ave/ws',origin,'other.example.test').refused(),421);
  assert.equal(await join(app,'/nope').refused(),404);
 }finally{await app.close();}
});
test('casino accounts and game records survive a restart, and back up',async()=>{
 let app=await start();const user={username:'azure_player',password:'local-only-long-testing-password'};
 const made=await call(app,'/casino/register',{method:'POST',body:user});assert.equal(made.status,201);
 const cookie=made.headers['set-cookie'][0].split(';')[0];
 const a=join(app,'/truth-ave/ws');await a.until(m=>m.t==='welcome');await app.close();
 app=await start();
 try{
  assert.equal((await call(app,'/casino/me',{cookie})).status,200);
  assert.equal((await call(app,'/casino/rooms',{method:'POST',cookie,body:{game:'dominoes',key:crypto.randomUUID()}})).status,201);
  process.env.DATA_DIR=dataDir;await import('./backup.mjs');
  const copy=fs.readdirSync(path.join(dataDir,'backups')).find(f=>f.endsWith('-blueback.sqlite'));assert.ok(copy);
  // A backup is only real if the casino runs from it.
  const restored=fs.mkdtempSync(path.join(os.tmpdir(),'blueback-restore-'));fs.copyFileSync(path.join(dataDir,'backups',copy),path.join(restored,'blueback.sqlite'));
  const again=createAzureApp({registry:JSON.stringify({[host]:'blueback'}),dataDir:restored,assetsDir:out});await new Promise(r=>again.server.listen(0,'127.0.0.1',r));
  try{assert.equal((await call(again,'/casino/me',{cookie})).status,200);}finally{await again.close();}
 }finally{await app.close();}
});
test('backups are copied to storage as the server, and a refusal is reported',async()=>{
 const {upload}=await import('./backup.mjs'),file=path.join(dataDir,'blueback.sqlite'),seen={};let allow=true;
 const cloud=http.createServer((q,r)=>{if(q.url.startsWith('/token')){assert.equal(q.headers.metadata,'true');r.end('{"access_token":"t"}');return;}const b=[];q.on('data',x=>b.push(x));q.on('end',()=>{Object.assign(seen,{url:q.url,auth:q.headers.authorization,type:q.headers['x-ms-blob-type'],body:Buffer.concat(b)});r.writeHead(allow?201:403);r.end();});});
 await new Promise(r=>cloud.listen(0,'127.0.0.1',r));const at='http://127.0.0.1:'+cloud.address().port;
 try{
  await upload(file,'2026-12-22-blueback.sqlite',{base:at+'/backups',imds:at+'/token'});
  assert.equal(seen.url,'/backups/2026-12-22-blueback.sqlite');assert.equal(seen.auth,'Bearer t');assert.equal(seen.type,'BlockBlob');assert.ok(seen.body.equals(fs.readFileSync(file)));
  allow=false;await assert.rejects(upload(file,'x.sqlite',{base:at+'/backups',imds:at+'/token'}),/403/);
 }finally{cloud.close();}
});
test('the Blueback Institute registrar answers under /api/institute and keeps its own database',async()=>{
 const crypto=await import('node:crypto');const token='t'.repeat(48);
 const app=createAzureApp({registry:JSON.stringify({[host]:'blueback'}),dataDir,assetsDir:out,instituteEnv:{REGISTRAR_TOKEN_SHA256:crypto.createHash('sha256').update(token).digest('hex')}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 const req=(url,{method='GET',body,auth}={})=>new Promise((ok,no)=>{const data=body&&JSON.stringify(body);const q=http.request({host:'127.0.0.1',port:app.server.address().port,path:url,method,headers:{Host:host,...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})}},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>ok({status:r.statusCode,json:JSON.parse(b||'null')}));});q.on('error',no);q.end(data);});
 try{
  const cat=await req('/api/institute/catalog');assert.equal(cat.status,200);assert.ok(cat.json.courses.length>=26);assert.equal(cat.json.advisor.name,"Ezmerelda");assert.equal(cat.json.paidEnrollmentOpen,false);
  const a=await req('/api/institute/apply',{method:'POST',body:{name:'Azure Test',email:'azure@example.com',ageBand:'18+',courseId:'CDL-101'}});assert.equal(a.status,201);
  assert.equal((await req('/api/institute/registrar/applications')).status,401);
  const list=await req('/api/institute/registrar/applications',{auth:token});assert.equal(list.json.length,1);
  const admit=await req('/api/institute/registrar/admit',{method:'POST',body:{applicationId:a.json.id},auth:token});assert.equal(admit.status,201);
  assert.ok(fs.existsSync(path.join(dataDir,'institute.sqlite')));
 }finally{await app.close();}
});
