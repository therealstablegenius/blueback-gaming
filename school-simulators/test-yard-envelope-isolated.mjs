// Local diagnostic/CI-only test runner. The casino's CommonJS package.json
// must not be changed just to import its browser ESM modules into Node.
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const three=join(root,'node_modules/three');
assert.equal(JSON.parse(readFileSync(join(three,'package.json'),'utf8')).version,'0.170.0','use the existing project-pinned Three dependency');
const testNames=['yard-clearance.test.mjs','yard-gate.test.mjs','yard-envelope.test.mjs'];
const modules=['yard-clearance-core.js','yard-sweep-core.js','simkit-dynamics.js','cdl-training-core.js','cdl-rig-view.js','i70-fleet.js','i70-car.js','i70-light.js','i70-vehicle.js'];
const stage=mkdtempSync(join(tmpdir(),'blueback-yard-proof-'));
try{
 const floor=join(stage,'axiom0-casino/floor'),school=join(stage,'school-simulators');
 mkdirSync(floor,{recursive:true});mkdirSync(school,{recursive:true});
 writeFileSync(join(stage,'package.json'),'{"type":"module"}\n');
 for(const name of modules)copyFileSync(join(root,'axiom0-casino/floor',name),join(floor,name));
 copyFileSync(join(three,'build/three.module.js'),join(floor,'three.module.js'));
 for(const name of testNames)copyFileSync(join(root,'school-simulators',name),join(school,name));
 const result=spawnSync(process.execPath,['--test',...testNames.map(name=>join(school,name))],{cwd:stage,stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}finally{rmSync(stage,{recursive:true,force:true});}
