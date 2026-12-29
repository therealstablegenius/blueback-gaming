import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const path=new URL('./law/law-cart-view.js',import.meta.url),source=readFileSync(path,'utf8');
const mutants=[
 ['unsigned roll','(z-M.archiveZ)/WHEEL.radius','Math.abs(z-M.archiveZ)/WHEEL.radius'],
 ['mirror roll','wheel.rotation.x=angle','wheel.rotation.x=Math.sign(wheel.position.x)*angle'],
 ['hover axle','WHEEL.floorY+WHEEL.radius,z','WHEEL.floorY+WHEEL.radius+.01,z'],
 ['old raised marker','WHEEL.floorY+WHEEL.markerY,z','WHEEL.floorY+.045,z'],
 ['wrong outboard witness','Math.sign(x)*(WHEEL.width/2+.0025)','-Math.sign(x)*(WHEEL.width/2+.0025)'],
 ['coarse tread','segments:32','segments:16']
];
try{
 for(const [label,needle,replacement] of mutants){
 assert.ok(source.includes(needle),label+' missing target');
 writeFileSync(path,source.replace(needle,replacement));
 const r=spawnSync(process.execPath,['--test','school-simulators/law-wheel.test.mjs'],{encoding:'utf8',timeout:20000});
 assert.equal(r.error,undefined);assert.equal(r.status,1,label+' mutant survived');assert.match(r.stdout,/AssertionError/,label+' no behavioral assertion');
 console.log('DETECTED '+label);
 }
}finally{writeFileSync(path,source)}
console.log('NEGATIVE CONTROLS '+mutants.length+'/'+mutants.length);
