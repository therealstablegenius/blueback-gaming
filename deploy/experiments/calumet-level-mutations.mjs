// Mutate only the offline reference in temporary directories; no provider calls.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('./calumet-level-review.mjs',import.meta.url),'utf8');
const tests=readFileSync(new URL('./calumet-level-review.test.mjs',import.meta.url),'utf8');
const mutants=[
 ['ignore delivery expiry','nowMs-t>=MAX_AGE_MS','false'],
 ['ignore response URL','||!exactUrl(input.responseUrl)',''],
 ['accept redirect','||input.redirected!==false',''],
 ['accept observation after receipt','||t>input.receivedAtMs',''],
 ['ignore quality flags',"||row.f!=='0,0,0,0'",''],
 ['ignore station identifier','||b.metadata.id!==STATION',''],
 ['ignore level magnitude','||height<170||height>185',''],
 ['accept multiple rows','||b.data.length!==1',''],
 ['allow rolled dates','||new Date(ms).toISOString()!==iso',''],
 ['raise public authority','publicDisplayEligible:false','publicDisplayEligible:true']
];
for(const [name,needle,replacement] of mutants){
  assert.ok(src.includes(needle),name+' mutation target missing');
  const temp=mkdtempSync(join(tmpdir(),'calumet-qa-'));
  try{
    writeFileSync(join(temp,'calumet-level-review.mjs'),src.replaceAll(needle,replacement));
    writeFileSync(join(temp,'calumet-level-review.test.mjs'),tests);
    const p=spawnSync(process.execPath,['--test',join(temp,'calumet-level-review.test.mjs')],{encoding:'utf8',timeout:15000});
    assert.equal(p.error,undefined,name+' harness error');
    assert.equal(p.status,1,name+' mutant survived or runner error');
    // A syntax or module failure is not a detected behavioral mutation.
    assert.match(p.stdout,/AssertionError/,name+' was not rejected by a behavioral assertion');
    console.log('DETECTED: '+name);
  }finally{rmSync(temp,{recursive:true,force:true});}
}
console.log('NEGATIVE CONTROLS '+mutants.length+'/'+mutants.length);
