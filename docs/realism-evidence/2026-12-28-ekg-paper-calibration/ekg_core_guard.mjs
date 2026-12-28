import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

const [before, after] = process.argv.slice(2).length===2 ? process.argv.slice(2) : ['before','after'];
const read = (root, file) => readFileSync(resolve(root,file));
const load = root => import('data:text/javascript;base64,'+read(root,'ekg-core.js').toString('base64'));
const a=await load(before), b=await load(after);
test('unchanged rhythm model, placement logic, styling and all non-Strip JS',()=>{
 assert.deepEqual(read(before,'ekg-core.js'),read(after,'ekg-core.js'));
 assert.deepEqual(read(before,'ekg.css'),read(after,'ekg.css'));
 const outside = root => read(root,'ekg.js').toString().replace(/\/\/ ---------- strip drawing[\s\S]*?\n}\n/, '');
 assert.equal(outside(before),outside(after)); 
 assert.deepEqual(a.PAPER,{mmPerSec:25,mmPerMv:10,smallBox:0.04,bigBox:0.2});
 assert.deepEqual(a.ELECTRODES,b.ELECTRODES);
});
for(const id of Object.keys(a.RHYTHMS)) test(id+' schedules/answers/voltages unchanged',()=>{
 for(const duration of [6,10]) for(const seed of [7,11,42]){
   const q=a.schedule(id,duration,seed), r=b.schedule(id,duration,seed);
   assert.deepEqual(q,r); assert.deepEqual(a.answers(q),b.answers(r));
   for(let i=0;i<=duration*100;i++) {
     const u=a.voltage(q,i/100), v=b.voltage(r,i/100);
     assert.ok(Number.isFinite(u)); assert.equal(u,v);
   }
 }
});
