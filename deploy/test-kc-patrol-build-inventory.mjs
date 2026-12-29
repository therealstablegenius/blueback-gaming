// Regression for the 2026-12-29 build refusal. Actual source and build
// inventory; intentionally narrow fixture, neither a full build nor a live map.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {runInNewContext} from 'node:vm';
import {checkModules,readModule} from './check-modules.mjs';

const floor=new URL('../axiom0-casino/floor/',import.meta.url);
const source=name=>readFileSync(new URL(name,floor),'utf8');
const build=readFileSync(new URL('./build-casino.mjs',import.meta.url),'utf8');
const start=build.indexOf('const floorFiles=');
const end=build.indexOf('// casino-floor name -> file in assets/photoreal',start);
assert.ok(start>=0&&end>start,'inventory changed; review its exact copy logic');
const inventory=runInNewContext(build.slice(start,end)+'\nArray.from(floorFiles)',{}, {timeout:1000});
const entry='kc-3d.js', patrol='kc-on-the-beat.js';
const deps=[...new Set(readModule(source(patrol)).imports.map(i=>i.from.replace(/^\.\//,'')))];
test('imported patrol module reaches the actual floor copy inventory',t=>{
 const dir=mkdtempSync(join(tmpdir(),'kc-patrol-inventory-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const out=join(dir,'casino-floor');mkdirSync(out);
 // Copy only the exact files in this direct graph if the real allowlist says
 // they ship. Other missing parts of the full graph are outside this fixture.
 for(const file of [entry,patrol,...deps])if(inventory.includes(file))writeFileSync(join(out,file),source(file));
 assert.match(build,/for\(const name of floorFiles\)cpSync\(join\(floor,name\),join\(target,name\)\)/);
 const targeted=checkModules(dir,['casino-floor/'+entry]).faults.filter(f=>
  f.startsWith('casino-floor/'+patrol+':') || (f.startsWith('casino-floor/'+entry+':')&&f.includes('./'+patrol)));
 assert.deepEqual(targeted,[],'actual build scanner rejects the missing module/export');
 assert.equal(inventory.filter(name=>name===patrol).length,1,'exactly one deployed asset');
 assert.equal(readFileSync(join(out,patrol),'utf8'),source(patrol),'exact module bytes, not a stub');
});
test('patrol direct named imports are source-backed and listed',()=>{
 const m=readModule(source(patrol));assert.ok(!m.error);assert.ok(m.exports.has('createOnTheBeat'));
 const entryImports=readModule(source(entry)).imports;
 assert.ok(entryImports.some(i=>i.from==='./'+patrol&&i.name==='createOnTheBeat'));
 for(const {from,name} of m.imports){
  const file=from.replace(/^\.\//,'');assert.ok(inventory.includes(file),file);
  const dep=readModule(source(file));assert.ok(!dep.error,file);
  if(name!==undefined)assert.ok(dep.exports.has(name),file+': '+name);
 }
});
