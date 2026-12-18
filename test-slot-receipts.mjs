import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const surfaces = [
 ['Root three variants','public/app.js','public/cabinet.html'],
 ['Blueback five themes','blueback-casino/src/index.template.html','blueback-casino/src/index.template.html'],
 ['Orbital Slots','orbital-slots/src/index.template.html','orbital-slots/src/index.template.html'],
 ['Oriole Classic','axiom0-casino/floor/floor.js','axiom0-casino/floor/index.html'],
];
for (const [name,source,html] of surfaces) {
 test(name+': actual receipt renderer displays honest settled values and clears old results', () => {
   const code=readFileSync(source,'utf8');
   const markup=readFileSync(html,'utf8');
   const ids=['receipt-kind','receipt-cost','receipt-return','receipt-net'];
   const elements=Object.fromEntries(ids.map(id=>[id,{textContent:'',dataset:{}}]));
   for (const id of ids) assert.equal((markup.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
   const functions=code.match(/function receiptValues\(cost, returned\) \{[\s\S]*?function renderReceipt\(cost, returned\) \{[\s\S]*?^\s*}/m)?.[0];
   assert.ok(functions,'actual UI functions');
   const sandbox=vm.createContext({$:id=>elements[id]});
   vm.runInContext(functions,sandbox);
   const cases=[
     [10,0,'Net loss','−10','negative'],
     [10,3,'Partial return · net loss','−7','negative'],
     [10,10,'Push · net zero','0','neutral'],
     [10,75,'Net win','+65','positive'],
     [0,0,'Free spin · no return','0','neutral'],
     [0,75,'Free spin · net win','+75','positive'],
     [100,25000,'Net win','+24,900','positive'],
   ];
   for (const [cost,returned,kind,net,outcome] of cases) {
     sandbox.renderReceipt(cost,returned);
     assert.deepEqual(ids.map(id=>elements[id].textContent),[kind,cost.toLocaleString('en-US'),returned.toLocaleString('en-US'),net]);
     assert.equal(elements['receipt-net'].dataset.outcome,outcome);
   }
   sandbox.renderReceipt();
   assert.deepEqual(ids.map(id=>elements[id].textContent),['No spin recorded','—','—','—']);
   assert.equal(elements['receipt-net'].dataset.outcome,'neutral');
 });
}
test('all interfaces use actual completed settlement, not animation or gross return',()=>{
 const root=readFileSync('public/app.js','utf8');
 assert.match(root,/receiptValues\(result\.totalBet,result\.totalAward\?\?result\.totalWin\)/);
 assert.match(root,/prefers-reduced-motion: reduce.*?S\.stops=result\.stops/);
 assert.match(root,/announcement==='wins'&&result\.totalAward<=result\.totalBet/);
 const oriole=readFileSync('axiom0-casino/floor/floor.js','utf8');
 assert.match(oriole,/if \(result\.settled\) \{\s*const settledBet = result\.record\.payload\.bet;\s*renderReceipt\(settledBet, result\.payout\)/);
 assert.match(oriole,/if \(spinning \|\| ended\) return;\s*document\.querySelectorAll\('\.chip'\)/);
 for(const dir of ['blueback-casino','orbital-slots']){
   const template=readFileSync(dir+'/src/index.template.html','utf8');
   const build=readFileSync(dir+'/index.html','utf8');
   assert.match(template,/renderReceipt\(result\.cost,result\.payout\)/);
   assert.match(template,/if\(result\.netThisSpin>0\)\{sfx\.bonus\(\);/);
   assert.match(build,/renderReceipt\(result\.cost,result\.payout\)/);
   for(const script of build.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(()=>new vm.Script(script[1]));
 }
 const duel=readFileSync('public/room.js','utf8');
 assert.match(duel,/s\.last\[p\]\?'Round '\+s\.rounds\[p\]/);
 assert.match(duel,/Score-only match · no wager/);
});
