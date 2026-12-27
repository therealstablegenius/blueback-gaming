import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../web/campus.js',import.meta.url),'utf8');
const block=source.slice(source.indexOf('const labs=['),source.indexOf('\nfunction services(data){'));
let html='';
const ctx={course:id=>({id,track:'track'}),trackName:()=> 'Track',esc:v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),view:value=>html=value};
vm.createContext(ctx);
vm.runInContext(block+'\nthis.run=simulations;this.rooms=simulationRooms;this.labs=labs;',ctx);
const {rooms,labs,run}=ctx;
test('simulation laboratory lists each existing entrance once, and planned work separately',()=>{
  assert.equal(rooms.length,9);
  assert.deepEqual([...rooms.flatMap(r=>r.open)].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8]);
  assert.equal(rooms.flatMap(r=>r.planned).length,14);
  assert.equal(rooms.flatMap(r=>r.reserve||[]).length,13);
  run();assert.match(html,/Blueback Simulation Laboratory/);
  assert.equal((html.match(/class="lab-room tone-/g)||[]).length,9);
});
for(const r of rooms) test('room: '+r.name,()=>{
  run(r.id);
  assert(html.includes(ctx.esc(r.name)));
  assert(html.includes('href="#labs"'));
  assert.equal((html.match(/class="lab-status live"/g)||[]).length,r.open.length);
  assert.equal((html.match(/class="lab-status planned"/g)||[]).length,r.planned.length);
  assert.equal((html.match(/class="lab-status reserve"/g)||[]).length,r.reserve?.length||0);
  assert.equal((html.match(/Launch simulator/g)||[]).length,r.open.length);
  for(const i of r.open){const [,route,id]=labs[i];assert(html.includes('href="'+route+'"'));assert(html.includes('href="#course/'+id+'"'));}
});
test('invalid room ID safely returns the directory and school has lab entry',()=>{
  run('unknown');assert.match(html,/Blueback Simulation Laboratory/);
  assert.equal((html.match(/class="lab-room tone-/g)||[]).length,9);
  const school=readFileSync(new URL('../../../axiom0-casino/floor/institute.html',import.meta.url),'utf8');
  assert((school.match(/href="\/university-directory.html#labs"/g)||[]).length>=3);
});
