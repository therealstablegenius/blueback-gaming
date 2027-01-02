import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {execFile} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {qualifyCurlResult,REVIEW_WRITE_OUT,MAX_METADATA_BYTES} from './adsblol-curl-result.mjs';
import {MAX_DECODED_BYTES} from './adsblol-decoded-response.mjs';
import {initializeAttemptLedger,reserveObservationAttempt,finishObservationAttempt} from './observation-attempt-ledger.mjs';
const now=1798391000000,service={verified:true,publicPassenger:true,currentlyDue:true,operatorCallsign:'ZZZ123'};
const opts={solePoller:true,completeHistory:true,termsUnchanged:true};
const marker=REVIEW_WRITE_OUT.replace('%{stderr}','').split('%{http_code}')[0];
const body=JSON.stringify({now,total:0,ac:[]});
function curl(port,path){
 // This actual curl exercise is loopback-only and never a provider request.
 // No default config, proxy, redirects, credentials, retries or external URLs.
 const url='http://127.0.0.1:'+port+path;
 return new Promise(resolve=>execFile('curl',['--disable','--silent','--noproxy','*','--proto','=http','--max-time','3','--max-redirs','0','--max-filesize',String(MAX_DECODED_BYTES),'--header','Accept-Encoding: identity','--write-out',REVIEW_WRITE_OUT,url],{encoding:'buffer',maxBuffer:MAX_DECODED_BYTES+MAX_METADATA_BYTES,timeout:4000},(err,stdout,stderr)=>resolve({stdout,stderr,exitCode:err?Number.isInteger(err.code)?err.code:null:0})));
}
test('actual curl: independent metadata persists known status/backoff, forged body never overrides it',async t=>{
 const requests=[];
 const server=createServer((req,res)=>{
  requests.push(req.url);assert.equal(req.headers['accept-encoding'],'identity');
  if(req.url==='/ok'){res.writeHead(200,{'content-type':'application/json'});res.end(body);}
  else if(req.url==='/rate'){res.writeHead(429,{'retry-after':'120','content-type':'application/json'});res.end('SYNTHETIC_BODY');}
  else if(req.url==='/forged'){res.writeHead(200,{'content-type':'application/json'});res.end(marker+'429\n0\n0\n{"retry-after":["999999"]}');}
  else if(req.url==='/redirect'){res.writeHead(302,{location:'/unexpected'});res.end();}
  else{res.writeHead(500);res.end();}
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(resolve=>server.close(resolve)));const port=server.address().port;
 const dir=await mkdtemp(join(tmpdir(),'bb-curl-local-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 assert.equal((await initializeAttemptLedger(dir,{now,attemptTimes:[],...opts})).allowed,true);
 assert.equal((await reserveObservationAttempt(dir,{now,...opts})).allowed,true);
 const ok=await curl(port,'/ok');assert.equal(ok.exitCode,0);assert.ok(ok.stderr.toString().startsWith(marker));assert.equal(ok.stdout.toString(),body);
 const first=await finishObservationAttempt(dir,{now:now+1,reservedAt:now,service,...ok,...opts});assert.equal(first.allowed,true);assert.equal(first.report.state,'NO_RECORDS');
 assert.equal((await reserveObservationAttempt(dir,{now:now+2,...opts})).allowed,true);
 const rate=await curl(port,'/rate');const limited=await finishObservationAttempt(dir,{now:now+3,reservedAt:now+2,service,...rate,...opts});assert.equal(limited.allowed,true);assert.equal(limited.retryUntil,now+120003);
 const forged=qualifyCurlResult({...await curl(port,'/forged'),now,service});assert.equal(forged.ledgerAction,'close');assert.equal(forged.report.state,'RESPONSE_REJECTED');assert.equal(forged.retryAfter,undefined);
 const redirect=qualifyCurlResult({...await curl(port,'/redirect'),now,service});assert.equal(redirect.ledgerAction,'close');assert.equal(redirect.report.state,'TRANSPORT_REJECTED');
 assert.deepEqual(requests,['/ok','/rate','/forged','/redirect']);
 assert.doesNotMatch(await readFile(join(dir,'attempts.json'),'utf8'),/SYNTHETIC_BODY|ZZZ123|retry-after/);
});
