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
  assert.equal(rooms.length,15);
  assert.deepEqual([...rooms.flatMap(r=>r.open)].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8]);
  assert.equal(rooms.flatMap(r=>r.planned).length,14);
  assert.equal(rooms.flatMap(r=>r.reserve||[]).length,29);
  const reserve=rooms.flatMap(r=>r.reserve||[]);assert.equal(reserve.filter(x=>x[3]).length,27);assert.equal(new Set(reserve.map(x=>x[4])).size,29);assert(reserve.some(x=>x[4]==='barber'&&x[3]==='/barber-school'));
  run();assert.match(html,/Blueback Simulation Laboratory/);
  assert.equal((html.match(/class="lab-room tone-/g)||[]).length,15);
});
for(const r of rooms) test('room: '+r.name,()=>{
  run(r.id);
  assert(html.includes(ctx.esc(r.name)));
  assert(html.includes('href="#labs"'));
  const accessible=(r.reserve||[]).filter(x=>x[3]&&!['bodywork','consent','range','vault'].includes(x[4]));
  assert.equal((html.match(/class="lab-status live"/g)||[]).length,r.open.length+accessible.length);
  assert.equal((html.match(/Launch practice lab/g)||[]).length,accessible.length);
  for(const x of accessible)assert(html.includes('href="'+ctx.esc(x[3])+'"'));
  for(const x of (r.reserve||[]).filter(x=>['bodywork','consent','range','vault'].includes(x[4])))assert(!html.includes('href="'+ctx.esc(x[3])+'"'));
  assert.equal((html.match(/class="lab-status planned"/g)||[]).length,r.planned.length);
  assert.equal((html.match(/class="lab-status reserve"/g)||[]).length,(r.reserve?.length||0)-accessible.length);
  assert.equal((html.match(/Launch simulator/g)||[]).length,r.open.length);
  for(const i of r.open){const [,route,id]=labs[i];assert(html.includes('href="'+route+'"'));assert(html.includes('href="#course/'+id+'"'));}
});
test('invalid room ID safely returns the directory and school has lab entry',()=>{
  run('unknown');assert.match(html,/Blueback Simulation Laboratory/);
  assert.equal((html.match(/class="lab-room tone-/g)||[]).length,15);
  const school=readFileSync(new URL('../../../axiom0-casino/floor/institute.html',import.meta.url),'utf8');
  assert((school.match(/href="\/university-directory.html#labs"/g)||[]).length>=3);
});
