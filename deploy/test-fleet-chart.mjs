import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'acorn';
import vm from 'node:vm';

const floor = new URL('../axiom0-casino/floor/',import.meta.url);
const read = file => readFileSync(new URL(file,floor),'utf8');
const js = read('fleet.js'), ast = parse(js,{ecmaVersion:'latest',sourceType:'module'});
const F = await import('data:text/javascript;base64,'+Buffer.from(read('fleet-core.js')).toString('base64'));
const fn = name => {
  const node = ast.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
  assert.ok(node); return js.slice(node.start,node.end);
};
const view = vm.runInNewContext('('+fn('fleetCellView')+')');
const normal = x=>JSON.parse(JSON.stringify(x));

test('own hull segments distinguish adjacent independent ships and expose coordinate semantics',()=>{
  const b = new F.Board();
  assert.ok(b.put(2,22,false)); assert.ok(b.put(3,32,false)); assert.ok(b.put(4,25,true));
  for (const i of [22,32]) assert.equal(view(b,i,true).shape,'h-start');
  for (const i of [23,33]) assert.equal(view(b,i,true).shape,'h-mid');
  for (const i of [24,34]) assert.equal(view(b,i,true).shape,'h-end');
  assert.equal(view(b,25,true).shape,'v-start');
  assert.equal(view(b,35,true).shape,'v-end');
  assert.notEqual(view(b,22,true).name,view(b,32,true).name);
  assert.deepEqual(normal(view(b,26,true)),{cls:'',shape:'',name:'',mark:''});
});
test('no undetected opponent identity or shape or inferred neighboring hit data',()=>{
  const a=new F.Board(), b=new F.Board();
  a.put(2,0,false);b.put(2,99-20,true);
  for(let i=0;i<100;i++) assert.deepEqual(normal(view(a,i,false)),normal(view(b,i,false)));
  a.fire(0);a.fire(10);
  assert.deepEqual(normal(view(a,0,false)),{cls:'hit',shape:'',name:'',mark:'✕'});
  assert.deepEqual(normal(view(a,1,false)),{cls:'',shape:'',name:'',mark:''});
  assert.deepEqual(normal(view(a,10,false)),{cls:'miss',shape:'',name:'',mark:'•'});
  a.fire(1);a.fire(2);
  assert.deepEqual(normal(view(a,0,false)),{cls:'sunk',shape:'',name:'',mark:'⊗'});
});
test('actual draw preserves disabled state, updates labels and clears hull data across player swap',()=>{
  const b0=new F.Board(),b1=new F.Board();b0.put(4,0,false);b1.put(4,55,true);
  const cells=Array.from({length:2},()=>Array.from({length:100},()=>({dataset:{},setAttribute(k,v){this[k]=v;}})));
  const nodes={setup:{},'t-foe':{},'t-me':{}};
  const ctx=vm.createContext({boards:[b0,b1],turn:0,phase:'setup',two:true,cells,F,$:k=>nodes[k]});
  vm.runInContext(fn('fleetCellView')+'\n'+fn('draw'),ctx);
  const draw=()=>vm.runInContext('draw()',ctx);
  draw();assert.equal(cells[1][0].dataset.hull,'h-start');assert.equal(cells[1][0].disabled,false);
  assert.equal(cells[1][2].disabled,true);assert.equal(cells[0][55].disabled,true);assert.equal(cells[0][55].dataset.hull,undefined);
  assert.match(cells[1][0]['aria-label'],/^A1, ship, Lido Deck$/);
  ctx.turn=1;draw();assert.equal(cells[1][0].dataset.hull,undefined);assert.equal(cells[1][55].dataset.hull,'v-start');
  ctx.phase='play';draw();assert.equal(cells[0].filter(c=>!c.disabled).length,100);assert.equal(cells[1].filter(c=>!c.disabled).length,0);
  b0.fire(0);draw();assert.equal(cells[0][0].disabled,true);assert.equal(cells[0][0].textContent,'✕');assert.equal(cells[0][0].dataset.hull,undefined);
  assert.ok(nodes.setup.hidden);ctx.phase='wait';draw();assert.equal(cells[0].filter(c=>!c.disabled).length,0);
});
test('each chart has only ten letter and number labels outside its unchanged button group',()=>{
  const html=read('fleet.html'),css=read('fleet.css');
  const chunks=[...html.matchAll(/<div class="chart-cols" aria-hidden="true">(.*?)<\/div><div class="chart-rows" aria-hidden="true">(.*?)<\/div><div id="(foe|me)" class="grid" role="group" aria-label="[^"]+"><\/div>/g)];
  assert.equal(chunks.length,2);
  for(const [,cols,rows] of chunks){
    assert.equal([...cols.matchAll(/<span>(\d+)<\/span>/g)].map(m=>m[1]).join(','),'1,2,3,4,5,6,7,8,9,10');
    assert.equal([...rows.matchAll(/<span>([A-J])<\/span>/g)].map(m=>m[1]).join(''),'ABCDEFGHIJ');
  }
  assert.match(js,/length: 100/);assert.match(css,/\.grid \.ship::before \{[^}]*pointer-events:none/);assert.match(css,/\.grid button:focus-visible/);
  assert.match(html,/✕ Hit.*• Miss.*⊗ Sunk/);
});
