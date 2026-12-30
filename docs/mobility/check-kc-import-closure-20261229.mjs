// Test-only reproduction against exact 2026-12-29 source, no build or game execution.
// Run with a source checkout whose normal acorn dependency is available.
// node docs/mobility/check-kc-import-closure-20261229.mjs /path/to/main-checkout
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve, posix} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import vm from 'node:vm';

const root = resolve(process.argv[2] ?? '.');
const full = process.argv.includes('--full');
const source = '83e91f298e34b46bf66fc766ebf29ec47a37cd3d';
const floor = 'axiom0-casino/floor/';
const hashes = {
  'deploy/build-casino.mjs':'26a27a244ac191065f1787be4aa090a5ae81a24c',
  'deploy/check-modules.mjs':'2582ce579d88f6bb9a22c5b8e55009b7ca55cf9c',
  [floor+'kc-3d.js']:'44f1aca8eb4a7e2c174ed59dd09ac90dd1855716',
  [floor+'kc-law-enforcement-engine.js']:'44c90396f43d5e65a149e873c0897b8da5771526',
  [floor+'kc-living-code.js']:'e224c8407bd7253d26f9b407b46087c155f6ccbc',
  [floor+'kc-offense-copy.js']:'64959e197cea62fb537a461a3e36e341ad1ff359',
  [floor+'kc-truth-logistics.js']:'94953a795d9c978217c28ec557fc054e26cd416b',
  [floor+'kc-law-citations.js']:'0145d4be53c01496ca1c2d497930615c63c676da',
};
const sourceStatus=JSON.parse(readFileSync(new URL('./evidence/kc-import-closure-20261229/source-status.json',import.meta.url),'utf8'));
assert.equal(sourceStatus.source,source);
const gitHash = data => createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const bytes = {};
for (const [file, sha] of Object.entries(hashes)) {
  const data = readFileSync(join(root,file));
  assert.equal(gitHash(data),sha,'unexpected source bytes: '+file);
  bytes[file]=data;
}
if(full){
  for(const row of sourceStatus.sourcePresent) assert.equal(gitHash(readFileSync(join(root,row.path))),row.gitBlob,'transitive source drift: '+row.path);
  for(const row of sourceStatus.sourcePathNotFound) assert.equal(existsSync(join(root,row.path)),false,'expected source absence changed: '+row.path);
}
const checker = await import(pathToFileURL(join(root,'deploy/check-modules.mjs')));
const require = createRequire(join(root,'deploy/check-modules.mjs'));
const acorn = await import(pathToFileURL(require.resolve('acorn')));
const version = acorn.version ?? acorn.default?.version ?? 'unknown';
const build = bytes['deploy/build-casino.mjs'].toString();
const start = build.indexOf('const floorFiles='), end = build.indexOf('// casino-floor name -> file', start);
assert.ok(start>=0 && end>start, 'inventory boundaries missing');
const inventory = new Set(vm.runInNewContext(build.slice(start,end)+'\n;floorFiles',Object.create(null),{timeout:1000}));
const parents = ['kc-3d.js','kc-law-enforcement-engine.js'];
const present = ['kc-living-code.js','kc-offense-copy.js','kc-truth-logistics.js','kc-law-citations.js'];
// Source absence is independently verified by pinned GitHub Contents 404s, not inferred from this partial fixture.
const absent = ['flight-school-narration.js','kc-marinas-desk.js'];
const directNames = new Set([...present,...absent]);
const faultsFor=(from,to) => 'casino-floor/'+from+': imports ./'+to+', which is not in the build';
const imports = file => {
  const m=checker.readModule(bytes[floor+file].toString());
  assert.ok(!m.error, file+': '+(m.error??''));
  return [...new Set(m.imports.map(x=>x.from))].filter(x=>x.startsWith('./')).map(x=>posix.normalize(posix.join(posix.dirname(file),x)));
};
const direct = parents.flatMap(parent => imports(parent).filter(x=>directNames.has(x)).map(target=>({parent,target})));
assert.equal(direct.length,6);
assert.equal(new Set(direct.map(x=>x.target)).size,6);
assert.ok([...directNames].every(x=>!inventory.has(x)), 'one of six unexpectedly inventoried');
assert.ok(inventory.has('kc-on-the-beat.js'),'historical single blocker no longer listed');
const next = present.flatMap(parent=>imports(parent).filter(target=>!inventory.has(target) && target!=='three.module.js').map(target=>({parent,target})));
assert.equal(next.length,13);
assert.equal(new Set(next.map(x=>x.target)).size,13);
assert.deepEqual(next.map(x=>floor+x.target).sort(),sourceStatus.sourcePresent.map(x=>x.path).sort());
assert.ok(next.every(x=>x.target.startsWith('truth-logistics/')||['kcmo-code-library.js','kcmo-code-index.js'].includes(x.target)));
assert.equal(build.includes("join(floor,'truth-logistics')"),false,'recursive logistics copy detected');
const tmp=mkdtempSync(join(tmpdir(),'bb-closure-'));
const put=file=>{const dest=join(tmp,'casino-floor',file);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes[floor+file]);};
const filter=(faults, edges)=>edges.filter(({parent,target})=>faults.includes(faultsFor(parent,target)));
let initial, staged, nextAfter;
try {
  for(const p of parents) put(p);
  initial=checker.checkModules(tmp).faults;
  assert.equal(filter(initial,direct).length,6);
  assert.equal(filter(initial,next).length,0);
  for(const p of present) put(p);
  staged=checker.checkModules(tmp).faults;
  assert.deepEqual(filter(staged,direct).map(x=>x.target).sort(),[...absent].sort());
  nextAfter=filter(staged,next);
  assert.equal(nextAfter.length,13);
  // A negative control: removing a staged actual module must again expose its direct missing import.
  rmSync(join(tmp,'casino-floor','kc-truth-logistics.js'));
  assert.ok(checker.checkModules(tmp).faults.includes(faultsFor('kc-3d.js','kc-truth-logistics.js')));
} finally {rmSync(tmp,{recursive:true,force:true});}
console.log(JSON.stringify({source,hashedInputs:Object.keys(hashes).length,additionalSourceChecks:full?'13 local file hashes + 2 local absence checks':'pinned GitHub Contents metadata, not complete local checkout',parser:version,node:process.version,
  inventoryEntries:inventory.size,oldPatrolModuleInventoried:true,direct:direct.map(x=>({...x,classification:present.includes(x.target)?'source-present/inventory-omission':'source-path-404/inventory-omission'})),
  initialTargetedFaults:filter(initial,direct).length,stagedDirectRemaining:filter(staged,direct).length,additionalDirectOfStagedModules:nextAfter,
  afterStagingTargetedFaults:filter(staged,direct).length+nextAfter.length,negativeControl:'passed',
  scope:'actual checker and byte-pinned module inputs in partial disposable fixture; unrelated missing fixture dependencies excluded; not full build or recovered runtime'},null,2));
