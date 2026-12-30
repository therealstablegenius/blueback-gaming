// Validation-only: exact, existing reserve patches applied in disposable checkout.
// No branch/source-of-record change; refuses any unexpected source bytes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const hash=p=>execFileSync('git',['hash-object',p],{encoding:'utf8'}).trim();
const expect=(p,sha)=>assert.equal(hash(p),sha,p+' exact blob');
const replace=(p,before,after,oldSha,newSha)=>{
  expect(p,oldSha);
  const content=readFileSync(p,'utf8');
  assert.equal(content.split(before).length,2,p+' exact unique patch');
  writeFileSync(p,content.replace(before,after));
  expect(p,newSha);
};
const build='deploy/build-casino.mjs', css='axiom0-casino/floor/kc-3d.css';
const fixtures='docs/engineering/kc-patrol-pair/';
const inventoryBase='6f64689196fce3af7e49acde3384037bed045295',inventoryCandidate='f2e8fb00ca718efa40e9c1cfa905542d7d2e5718';
const cssBase='5890cff4342ef5fdf38a445743a0a47638c98702',cssCandidate='37442948054a292ab731db288e1aa928f69202c4';
if(process.argv[2]==='packaging'){
  expect(css,cssBase);
  expect(fixtures+'harness.mjs','fd04410d86ab43522792818e1e71ad4f7836ee4f');
  expect(fixtures+'inventory.mjs','5dbbbe295dbd6c18a9cce624ea862c93de634802');
  // Identical #602 test logic; only replace the evidence baseline label.
  const harness=readFileSync(fixtures+'harness.mjs','utf8');
  assert.equal(harness.split('979fb7b31d5e7e07381a2328abe96332a1ca4e1a').length,2);
  writeFileSync('deploy/check-kc-patrol-build-stability.mjs',harness.replace('979fb7b31d5e7e07381a2328abe96332a1ca4e1a','829736141031806d5b3200eb0d256484767776e1'));
  writeFileSync('deploy/test-kc-patrol-build-inventory.mjs',readFileSync(fixtures+'inventory.mjs'));
  replace(build,"floorFiles.push('kc-precinct-hq.js');","floorFiles.push('kc-precinct-hq.js','kc-on-the-beat.js');",inventoryBase,inventoryCandidate);
}else if(process.argv[2]==='clearance'){
  expect(build,inventoryCandidate);
  replace(css,'  #pad { grid-template-columns: repeat(3, 44px); gap: 4px; left: max(10px,env(safe-area-inset-left)); }','  #pad { grid-template-columns: repeat(3, 44px); gap: 4px; left: max(10px,env(safe-area-inset-left)); bottom: calc(248px + var(--bottom-safe)); }',cssBase,cssCandidate);
}else if(process.argv[2]==='baseline-evidence'){
  expect(build,inventoryCandidate);expect(css,cssBase);
  const {devices}=JSON.parse(readFileSync('kc-patrol-build-stability-evidence/results.json','utf8'));
  assert.equal(devices.length,2);
  assert.equal(devices[0].name,'desktop');assert.equal(devices[0].pass,true);
  const mobile=devices[1];
  assert.equal(mobile.name,'mobile-reduced-motion');
  assert.equal(mobile.pass,false);assert.equal(mobile.touchMovementPassed,true);
  assert.equal(mobile.stage,'actual return to Map mode (no forced click)');
  assert.match(mobile.failure,/Run[\s\S]*intercepts pointer events/);
  assert.deepEqual(mobile.pageErrors,[]);assert.deepEqual(mobile.localAssetFailures,[]);
  assert.ok(devices.every(d=>d.patrolModuleServed));
}else if(process.argv[2]==='candidate-evidence'){
  expect(build,inventoryCandidate);expect(css,cssCandidate);
  const {devices}=JSON.parse(readFileSync('kc-patrol-build-stability-evidence/results.json','utf8'));
  assert.equal(devices.length,2);
  assert.ok(devices.every(d=>d.pass&&d.patrolModuleServed&&d.checks.includes('actual return to Map mode (no forced click)')));
}else throw Error('unknown validation phase');
console.log('Verified exact reserve bytes and phase:',process.argv[2]);
