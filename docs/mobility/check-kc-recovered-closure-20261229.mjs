// Diagnosis only; run against a disposable fixture, not a production checkout.
// node docs/mobility/check-kc-recovered-closure-20261229.mjs /path/to/fixture
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve,posix} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
const root=resolve(process.argv[2] ?? '.');
const pins=JSON.parse(readFileSync(new URL('./evidence/kc-import-closure-20261229/recovered-fixture-hashes.json',import.meta.url),'utf8'));
const floor='axiom0-casino/floor/';
const source=Object.fromEntries(Object.entries(pins.hashes).map(([p,sha])=>{
  const b=readFileSync(join(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
  return [p,b];
}));
const checker=await import(pathToFileURL(join(root,'deploy/check-modules.mjs')));
const build=source['deploy/build-casino.mjs'].toString();
const start=build.indexOf('const floorFiles='),end=build.indexOf('// casino-floor name -> file',start);
assert.ok(start>=0&&end>start);
const inventory=new Set(vm.runInNewContext(build.slice(start,end)+'\n;floorFiles',Object.create(null),{timeout:1000}));
assert.equal(inventory.size,702);
const files=Object.keys(source).filter(p=>p.startsWith(floor)).map(p=>p.slice(floor.length));
assert.equal(files.length,21);
const roots=['kc-3d.js','kc-law-enforcement-engine.js'];
const recovered=Object.keys(pins.recovered).map(p=>p.slice(floor.length));
const present=['kc-living-code.js','kc-offense-copy.js','kc-truth-logistics.js','kc-law-citations.js'];
const deep=files.filter(p=>!roots.includes(p)&&!present.includes(p)&&!recovered.includes(p));
assert.equal(deep.length,13);
assert.ok([...present,...recovered,...deep].every(p=>!inventory.has(p)));
const internal=[],external=[];
const generated=new Set(['three.module.js']);
const recursive=['kc3d/']; // verified recursive copy in pinned build
for(const f of files){
  const m=checker.readModule(source[floor+f].toString());
  assert.ok(!m.error&&!m.classic,f+' must parse as module');
  for(const spec of new Set(m.imports.map(x=>x.from))){
    assert.ok(spec.startsWith('.'),f+': unexpected non-relative import '+spec);
    const p=posix.normalize(posix.join(posix.dirname(f),spec));
    const edge={parent:f,spec,target:p};
    if(files.includes(p)) internal.push(edge);
    else {
      assert.ok(inventory.has(p)||generated.has(p)||recursive.some(prefix=>p.startsWith(prefix)),f+': new unlisted import '+p);
      external.push(edge);
    }
  }
}
const direct=internal.filter(e=>roots.includes(e.parent)&&[...present,...recovered].includes(e.target));
const second=internal.filter(e=>present.includes(e.parent)&&deep.includes(e.target));
assert.equal(direct.length,6);
assert.equal(second.length,13);
const tmp=mkdtempSync(join(tmpdir(),'bb-recovered-closure-'));
const target=p=>join(tmp,'casino-floor',p);
const put=p=>{mkdirSync(dirname(target(p)),{recursive:true});writeFileSync(target(p),source[floor+p]);};
const missing=e=>'casino-floor/'+e.parent+': imports '+e.spec+', which is not in the build';
const faults=()=>checker.checkModules(tmp).faults;
const targeted=(all,edges)=>edges.filter(e=>all.includes(missing(e))).length;
let baseline,partial,complete,negatives;
try {
  roots.forEach(put); baseline=faults();
  assert.equal(targeted(baseline,direct),6);
  present.forEach(put);partial=faults();
  assert.equal(targeted(partial,direct),2);assert.equal(targeted(partial,second),13);
  [...deep,...recovered].forEach(put);complete=faults();
  // All residual diagnostics must be only omitted fixture edges to already-listed,
  // generated, or recursively copied files. These files and their exports are not tested.
  const expectedExternal=new Set(external.map(missing));
  assert.deepEqual(new Set(complete),expectedExternal);
  negatives=recovered.map(p=>{
    rmSync(target(p));const absent=faults();
    const edges=direct.filter(e=>e.target===p);
    assert.equal(edges.length,1);assert.equal(targeted(absent,edges),1);
    put(p);return p;
  });
  assert.deepEqual(faults(),complete);
} finally {rmSync(tmp,{recursive:true,force:true});}
console.log(JSON.stringify({main:pins.main,node:process.version,hashedInputs:Object.keys(source).length,
  inventoryEntries:inventory.size,stagedModules:files.length,directMissingBefore:targeted(baseline,direct),
  directMissingAfterFour:targeted(partial,direct),secondLevelMissingAfterFour:targeted(partial,second),
  internalImportEdges:internal.length,internalCheckerFaultsAfterStaging:0,additionalUnlistedImports:0,
  externalFixtureEdgesUnchecked:external.length,externalFixtureFaults:complete.length,
  negativeControls:negatives,scope:'Static checker on byte-pinned partial disposable fixture. No executable map launch, full assembled build, external asset check, or proof of owner commit.'},null,2));
