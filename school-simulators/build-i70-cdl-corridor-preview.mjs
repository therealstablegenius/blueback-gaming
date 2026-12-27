// Isolated local-only training preview; never a production build or deploy workflow.
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=process.cwd(),out=resolve(root,'dist-i70-cdl-preview'),src=join(root,'axiom0-casino/floor'),dst=join(out,'axiom0-casino/floor');
mkdirSync(dst,{recursive:true});mkdirSync(join(out,'school-simulators'),{recursive:true});
const files=['i70-cdl-corridor.html','i70-cdl-corridor.css','i70-cdl-corridor.js','i70-cdl-corridor-core.js','i70-route.js','i70-exits.js','i70-fleet.js','i70-car.js','i70-vehicle.js','i70-light.js','cdl-rig-view.js','cdl-training-core.js','vehicle-practice.html','vehicle-practice.css','vehicle-practice.js','vehicle-practice-core.js','simkit-dynamics.js','motor-pool.js','i70-bike.js','practice3d-core.js','practice3d-specs.js'];
for(const file of files){if(!existsSync(join(src,file)))throw new Error('Missing existing or new preview asset '+file);copyFileSync(join(src,file),join(dst,file));}
mkdirSync(join(dst,'cab-devkit'),{recursive:true});
for(const file of ['index.html','cab.js','demo.js','telemetry.js'])copyFileSync(join(src,'cab-devkit',file),join(dst,'cab-devkit',file));
const three=process.env.THREE_MODULE_FILE?resolve(process.env.THREE_MODULE_FILE):join(root,'node_modules/three/build/three.module.js');
if(!existsSync(three))throw new Error('Install repo-pinned Three r170 or provide verified THREE_MODULE_FILE explicitly');
if(!/const REVISION\s*=\s*['"]170['"]/.test(readFileSync(three,'utf8')))throw new Error('Unexpected Three revision; use repository-pinned 0.170.0');
copyFileSync(three,join(dst,'three.module.js'));
for(const task of ['i70-cdl-corridor.test.mjs','i70-cdl-corridor-browser.py','immersive.test.mjs','cab-devkit.test.mjs','cab-devkit-browser.py'])copyFileSync(join(root,'school-simulators',task),join(out,'school-simulators',task));
writeFileSync(join(out,'package.json'),'{"private":true,"type":"module"}\n');
writeFileSync(join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Blueback CDL corridor reserve preview</title><body><main><h1>Blueback University commercial driver training</h1><p>Reserve-only classroom preview; no online enrollment, no real qualification.</p><ul><li><a href="axiom0-casino/floor/i70-cdl-corridor.html?origin=kc">Kansas City → St. Louis → Kansas City</a></li><li><a href="axiom0-casino/floor/i70-cdl-corridor.html?origin=stl">St. Louis → Kansas City → St. Louis</a></li><li><a href="axiom0-casino/floor/cab-devkit/index.html">18-wheeler dev-kit cab preview</a></li><li><a href="axiom0-casino/floor/vehicle-practice.html?vehicle=triples">Existing yard driver practice</a></li></ul></main></body></html>`);
console.log('Built isolated preview:',out,'(no production build, no deploy)');
