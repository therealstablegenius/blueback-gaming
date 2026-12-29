import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('./kc-uv-forecast-review.mjs',import.meta.url),'utf8');
const tests=readFileSync(new URL('./kc-uv-forecast-review.test.mjs',import.meta.url),'utf8');
const mutants=[
 ['ignore receipt expiry','nowMs-input.receivedAtMs>=RECEIPT_TTL_MS','false'],
 ['ignore response scope','||input.responseUrl!==REQUEST_URL',''],
 ['ignore redirects','||input.redirected!==false',''],
 ['allow DST ambiguity','matches.length===1','matches.length>=1'],
 ['ignore target date','||day(t)!==receiptDay',''],
 ['allow past target','&&t>=nowMs',''],
 ['ignore horizon','&&t-nowMs<=HORIZON_MS',''],
 ['grant display','publicDisplayEligible:false','publicDisplayEligible:true'],
 ['invent issuance',"providerIssueTimeUtc:null","providerIssueTimeUtc:new Date(input.receivedAtMs).toISOString()"]
];
for(const [name,needle,replacement] of mutants){
 assert.ok(src.includes(needle),name+' missing mutation target');
 const temp=mkdtempSync(join(tmpdir(),'kc-uv-qa-'));
 try{
 writeFileSync(join(temp,'kc-uv-forecast-review.mjs'),(name==='grant display'||name==='invent issuance')?src.slice(0,src.lastIndexOf(needle))+replacement+src.slice(src.lastIndexOf(needle)+needle.length):src.replace(needle,replacement));
 writeFileSync(join(temp,'kc-uv-forecast-review.test.mjs'),tests);
 const p=spawnSync(process.execPath,['--test',join(temp,'kc-uv-forecast-review.test.mjs')],{encoding:'utf8',timeout:15000});
 assert.equal(p.error,undefined);assert.equal(p.status,1,name+' mutant survived or runner failure');assert.match(p.stdout,/AssertionError/,name+' no behavioral rejection');
 console.log('DETECTED '+name);
 }finally{rmSync(temp,{recursive:true,force:true})}
}
console.log('NEGATIVE CONTROLS '+mutants.length+'/'+mutants.length);
