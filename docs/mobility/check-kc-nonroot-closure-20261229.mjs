// Validation-only; run on an isolated fixture, never in a production checkout.
// node docs/mobility/check-kc-nonroot-closure-20261229.mjs /path/to/fixture
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve,posix} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
const root=resolve(process.argv[2]??'.');
const evidence='./evidence/kc-import-closure-20261229/';
const previous=JSON.parse(readFileSync(new URL(evidence+'recovered-fixture-hashes.json',import.meta.url),'utf8'));
const extra=JSON.parse(readFileSync(new URL(evidence+'nonroot-fixture-hashes.json',import.meta.url),'utf8'));
const pins={...previous.hashes,...extra.hashes};
const source=new Map(Object.entries(pins).map(([p,expected])=>{
  const b=readFileSync(join(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),expected,p);
  return [p,b];
}));
const floor='axiom0-casino/floor/';
const roots=['kc-3d.js'];
const original=Object.keys(previous.hashes).filter(p=>p.startsWith(floor)).map(p=>p.slice(floor.length));
const newFiles=Object.keys(extra.hashes).filter(p=>p.startsWith(floor)).map(p=>p.slice(floor.length));
const selected=[...original.filter(p=>!roots.includes(p)),...newFiles];
assert.equal(selected.length,30);
const {readModule,checkModules}=await import(pathToFileURL(join(root,'deploy/check-modules.mjs')));
const build=source.get('deploy/build-casino.mjs').toString();
const a=build.indexOf('const floorFiles='),b=build.indexOf('// casino-floor name -> file',a);
assert.ok(a>=0&&b>a);
const inventory=new Set(vm.runInNewContext(build.slice(a,b)+'\n;floorFiles',Object.create(null),{timeout:1000}));
assert.equal(inventory.size,702);
assert.ok(newFiles.every(p=>inventory.has(p)), 'all ten dependencies already in floor allowlist');
assert.equal(JSON.parse(source.get('package.json')).devDependencies.three,'0.170.0');
assert.ok(build.includes("cpSync(join(repo,'node_modules/three/build/three.module.js'),join(target,'three.module.js'))"));
const modules=new Map(selected.map(p=>[p,readModule(source.get(floor+p).toString())]));
for(const [p,m] of modules)assert.ok(!m.error&&!m.classic,p);
const edges=[],named=[],external=[];
for(const [p,m] of modules)for(const imp of m.imports){
  const target=posix.normalize(posix.join(posix.dirname(p),imp.from));
  if(!modules.has(target)){assert.equal(target,'three.module.js');external.push({p,target,spec:imp.from});continue;}
  if(!imp.name)edges.push({p,target,spec:imp.from});
  else{assert.ok(modules.get(target).exports.has(imp.name),p+' -> '+target+' '+imp.name);named.push({p,target,name:imp.name,spec:imp.from});}
}
assert.equal(new Set(edges.map(e=>e.p+'|'+e.target)).size,edges.length);
assert.equal(new Set(named.map(e=>e.p+'|'+e.target+'|'+e.name)).size,named.length);
const uniqueExternal=[...new Map(external.map(e=>[e.p+'|'+e.target,e])).values()];
assert.equal(uniqueExternal.length,3);
const tmp=mkdtempSync(join(tmpdir(),'bb-nonroot-closure-'));
const target=p=>join(tmp,'casino-floor',p);
const put=p=>{mkdirSync(dirname(target(p)),{recursive:true});writeFileSync(target(p),source.get(floor+p));};
const absent=e=>'casino-floor/'+e.p+': imports '+e.spec+', which is not in the build';
const expected=new Set(uniqueExternal.map(absent));
let result,negativeMissing=[],negativeExports=[];
try {
  selected.forEach(put);
  result=checkModules(tmp);
  assert.deepEqual(new Set(result.faults),expected);
  for(const p of newFiles){
    rmSync(target(p));
    const missing=checkModules(tmp).faults;
    const dependents=edges.filter(e=>e.target===p);
    assert.ok(dependents.length);
    assert.ok(dependents.every(e=>missing.includes(absent(e))));
    put(p);negativeMissing.push(p);
    // Synthetic fixture-only bad export. Never substitute it into the repository.
    writeFileSync(target(p),'export const syntheticNegativeControl = 1;\n');
    const mismatches=checkModules(tmp).faults;
    const imports=named.filter(e=>e.target===p);
    assert.ok(imports.length);
    assert.ok(imports.every(e=>mismatches.includes('casino-floor/'+e.p+': imports '+e.name+' from '+e.spec+', which does not export it')));
    put(p);negativeExports.push(p);
  }
  assert.deepEqual(checkModules(tmp).faults,result.faults);
}finally{rmSync(tmp,{recursive:true,force:true});}
console.log(JSON.stringify({
  main:extra.main,previousMain:previous.main,node:process.version,hashedInputs:source.size,
  originalModulesOtherThanEntry:20,existingAllowlistedDependenciesAddedToFixture:newFiles.length,
  stagedModules:selected.length,inventoryEntries:inventory.size,verifiedUniqueInternalEdges:edges.length,
  verifiedNamedBindings:named.length,actualCheckerInternalFaults:0,
  unresolvedGeneratedThreeEdges:uniqueExternal.map(e=>({parent:e.p,target:e.target})),
  omittedRootModules:roots,negativeMissing,negativeExports,
  scope:'Static byte-pinned partial fixture; the KC-3D entry root and all generated Three.js edges remain outside this focused check. No map content, build inventory, candidate runtime, data source or production change. No full build or browser release gate.'
},null,2));
