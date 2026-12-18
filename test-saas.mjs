import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {readTenants,readTenantSecrets,tenantForHost,tenantObjectName,tenantOracleAccount} from './src/tenancy.ts';
import {sitePagePolicy,assetCacheControl} from './src/site-assets.ts';
import {buildCasino} from './deploy/build-casino.mjs';
import {createAwsApp} from './aws/server.mjs';
const registry=JSON.stringify({'alpha.example.test':'alpha','beta.example.test':'beta'});
const adminA='alpha-admin-test-only-credential-0001',adminB='beta-admin-test-only-credential-00002';
const secrets=JSON.stringify({alpha:{adminKey:adminA},beta:{adminKey:adminB}});
test('trusted host registry rejects wildcard, aliases, malformed input and cross-tenant key reuse',()=>{
 const tenants=readTenants(registry);
 assert.equal(tenantForHost('ALPHA.EXAMPLE.TEST:443',tenants).id,'alpha');
 for(const h of ['bad.example.test','alpha.example.test:80','alpha.example.test.evil.test','alpha.example.test@evil.test',' alpha.example.test','alpha.example.test.'])assert.equal(tenantForHost(h,tenants),undefined,h);
 for(const obj of [{'*.example.test':'alpha'},{'alpha.example.test':'../bad'},{'alpha.example.test':'alpha','beta.example.test':'alpha'},{'alpha.example.test:443':'alpha'}])assert.throws(()=>readTenants(JSON.stringify(obj)));
 assert.equal(tenantObjectName('blueback'),'axiom-demo-v2');assert.notEqual(tenantObjectName('alpha'),tenantObjectName('beta'));
 assert.notEqual(tenantOracleAccount('alpha','aws-dev'),tenantOracleAccount('alpha','aws-pilot'));
 assert.notEqual(tenantOracleAccount('alpha','aws-dev'),tenantOracleAccount('alpha','cloudflare'));
 assert.throws(()=>readTenantSecrets(JSON.stringify({alpha:{adminKey:adminA},beta:{adminKey:adminA}}),tenants));
 assert.throws(()=>readTenantSecrets(JSON.stringify({alpha:{oracleReadKey:adminA}}),tenants));
 assert.throws(()=>readTenantSecrets(JSON.stringify({evil:{adminKey:adminA}}),tenants));
 assert.equal(readTenantSecrets(undefined,tenants).size,0);
});
function call(server,host,url,{method='GET',body,cookie,headers={},origin='https://'+host}={}){
 return new Promise((resolve,reject)=>{
  const data=body===undefined?undefined:JSON.stringify(body);
  const req=http.request({hostname:'127.0.0.1',port:server.address().port,path:url,method,headers:{Host:host,Origin:origin,...(data?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)}:{}),...(cookie?{Cookie:cookie}:{}),...headers}},res=>{
   const buffers=[];res.on('data',x=>buffers.push(x));res.on('end',()=>{const content=Buffer.concat(buffers).toString();let parsed;try{parsed=JSON.parse(content)}catch{parsed=content}resolve({status:res.statusCode,headers:res.headers,data:parsed,cookie:res.headers['set-cookie']?.[0]?.split(';')[0]})});
  }); req.on('error',reject);req.end(data);
 });
}
const listen=app=>new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
test('AWS adapter isolates sessions, rooms, admin, Oracle, cache and persisted ledgers',async()=>{
 const {out}=buildCasino(),temp=fs.mkdtempSync(path.join(os.tmpdir(),'blueback-tenant-')),alpha='alpha.example.test',beta='beta.example.test';
 const config={registry,secrets,dataDir:temp,assetsDir:out,deployment:'aws-dev',autoSettle:false};
 let app=createAwsApp(config);await listen(app);
 try{
  assert.equal((await call(app.server,'unknown.example.test','/')).status,421);
  assert.equal((await call(app.server,'10.0.0.1:3000','/_ready')).status,200);
  const reg={username:'shared_name',password:'local-only-long-testing-password'};
  const a=await call(app.server,alpha,'/casino/register',{method:'POST',body:reg});
  const b=await call(app.server,beta,'/casino/register',{method:'POST',body:reg});
  assert.equal(a.status,201);assert.equal(b.status,201);assert.notEqual(a.data.user.id,b.data.user.id);assert.match(a.headers['set-cookie'][0],/Secure/);assert.doesNotMatch(a.headers['set-cookie'][0],/Domain=/i);
  assert.equal((await call(app.server,beta,'/casino/me',{cookie:a.cookie})).status,401);
  assert.equal((await call(app.server,beta,'/casino/me',{cookie:a.cookie,headers:{'X-Forwarded-Host':alpha,'X-Tenant-Id':'alpha'}})).status,401);
  assert.equal((await call(app.server,alpha,'/casino/me',{cookie:a.cookie})).data.user.id,a.data.user.id);
  const room=await call(app.server,alpha,'/casino/rooms',{method:'POST',body:{game:'dominoes',key:crypto.randomUUID()},cookie:a.cookie});assert.equal(room.status,201);
  assert.equal((await call(app.server,beta,'/casino/rooms',{cookie:b.cookie})).data.rooms.length,0);
  assert.notEqual((await call(app.server,beta,'/casino/rooms/'+room.data.id,{cookie:b.cookie})).status,200);
  assert.equal((await call(app.server,beta,'/api/admin/audit',{headers:{'X-Admin-Key':adminA}})).status,401);
  assert.equal((await call(app.server,beta,'/api/admin/audit',{headers:{'X-Admin-Key':adminB}})).status,200);
  const session=await call(app.server,alpha,'/demo/session',{method:'POST'}),sessionB=await call(app.server,beta,'/demo/session',{method:'POST'});
  assert.equal(session.status,201);assert.equal(sessionB.status,201);
  const mathA=await call(app.server,alpha,'/machine-math',{cookie:session.cookie}),mathB=await call(app.server,beta,'/machine-math',{cookie:sessionB.cookie});
  assert.equal(mathA.status,200);assert.equal(mathB.status,200);
  assert.notEqual(mathA.data.oracleAccount,mathB.data.oracleAccount);
  assert.match(mathA.headers['cache-control'],/no-store/);
  // Demonstration credit ledgers and account sessions are isolated too.
  const add=await call(app.server,alpha,'/demo/deposit',{method:'POST',body:{amountCredits:250},cookie:session.cookie,headers:{'Idempotency-Key':crypto.randomUUID()}});assert.equal(add.status,200);
  assert.equal((await call(app.server,beta,'/balance',{cookie:session.cookie})).status,401);
  assert.equal((await call(app.server,alpha,'/deposit',{method:'POST',body:{}})).status,503);
  assert.match((await call(app.server,alpha,'/media/rooms.webp')).headers['cache-control'],/public, max-age=3600/);
  await app.close();app=undefined;
  app=createAwsApp(config);await listen(app);
  assert.equal((await call(app.server,alpha,'/casino/me',{cookie:a.cookie})).data.user.id,a.data.user.id);
  assert.equal((await call(app.server,alpha,'/balance',{cookie:session.cookie})).data.availableCredits,1250);
  assert.ok(fs.existsSync(path.join(temp,'alpha.sqlite'))&&fs.existsSync(path.join(temp,'beta.sqlite')));
 }finally{if(app)await app.close();fs.rmSync(temp,{recursive:true,force:true});}
});
test('managed SaaS disables unaudited Ollama, keeps public asset cache scoped and gates voice by proof',()=>{
 const {out}=buildCasino(),html=fs.readFileSync(path.join(out,'slots.html'),'utf8'),app=fs.readFileSync('public/app.js','utf8');
 assert.match(html,/id="ollamaTest" disabled/);assert.match(html,/Ollama is disabled pending verification audit/);
 assert.match(sitePagePolicy('/slots.html'),/connect-src 'none'/);
 assert.match(app,/if\(await displayProof\(result,p.commit\)\)announce\(result\)/);
 assert.equal(assetCacheControl('/media/rooms.webp',404),'no-cache');assert.equal(assetCacheControl('/room.html',200),'no-cache');
});
test('AWS pilot has encrypted retained storage, private compute, scoped TLS and single writer',()=>{
 const {Resources:r}=JSON.parse(fs.readFileSync('aws/pilot.template.json','utf8'));
 assert.equal(r.DataVolume.Properties.Encrypted,true);assert.equal(r.DataVolume.DeletionPolicy,'Retain');
 assert.equal(r.AppInstance.Properties.MetadataOptions.HttpTokens,'required');
 assert.deepEqual(r.AppSecurityGroup.Properties.SecurityGroupIngress,[{IpProtocol:'tcp',FromPort:3000,ToPort:3000,SourceSecurityGroupId:{Ref:'AlbSecurityGroup'}}]);
 assert.equal(r.HttpsListener.Properties.Protocol,'HTTPS');assert.equal(r.TargetGroup.Properties.Targets.length,1);
 assert.equal(r.PrivateHealthPath.Properties.Actions[0].FixedResponseConfig.StatusCode,'404');
 assert.match(r.AppInstance.Properties.UserData['Fn::Base64']['Fn::Sub'],/mountpoint -q \/mnt\/blueback/);
});
test('ALB append mode uses only the controlled last IP for rate limits',async()=>{
 const {out}=buildCasino(),temp=fs.mkdtempSync(path.join(os.tmpdir(),'blueback-alb-'));
 const app=createAwsApp({registry,secrets,dataDir:temp,assetsDir:out,deployment:'aws-dev',autoSettle:false,trustAlb:true});
 await listen(app);
 try{
  for(let i=0;i<6;i++){
   const r=await call(app.server,'alpha.example.test','/demo/session',{method:'POST',headers:{'X-Forwarded-For':'192.0.2.'+(i+1)+', 198.51.100.1','CF-Connecting-IP':'203.0.113.'+(i+1)}});
   assert.equal(r.status,i<5?201:429);
  }
  assert.equal((await call(app.server,'alpha.example.test','/demo/session',{method:'POST',headers:{'X-Forwarded-For':'198.51.100.2'}})).status,201);
 }finally{await app.close();fs.rmSync(temp,{recursive:true,force:true});}
});
