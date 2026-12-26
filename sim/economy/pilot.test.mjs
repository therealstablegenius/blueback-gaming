import test from 'node:test';
import assert from 'node:assert/strict';
import { EconomyPilot, PRODUCT, MAX_COMMANDS, REAL_CHECKOUT_ENABLED } from './pilot.mjs';

const command = (id, kind, quantity) => ({ id, kind, quantity });
const run = (p,id,kind,qty) => p.execute(command(id,kind,qty));
function stock(p,qty=5,prefix='stock') {
  for (const k of ['procure','produce','wholesale','restock']) assert.equal(run(p,prefix+'-'+k,k,qty).status,'committed');
}
const financial = p => { const {commandCount,...s}=p.snapshot(); return s; };
function conserved(p) {
  const s=p.snapshot();
  assert.equal(s.totalCredits,22000); assert.equal(s.totalUnits,100);
  assert.equal(s.budgetReconciliation,0);
  for(const v of [...Object.values(s.balances),...Object.values(s.stock)]) assert.ok(Number.isSafeInteger(v)&&v>=0);
}
test('opening stock and credits are fixed, fictional, with no cash checkout', () => {
  const p = new EconomyPilot('case1');
  assert.equal(p.quote().available,0); assert.equal(p.quote().unitTotal,210);
  assert.equal(p.quote().fictional,true); assert.equal(REAL_CHECKOUT_ENABLED,false);
  assert.equal(p.snapshot().realCheckoutEnabled,false); conserved(p);
});
test('supply chain moves normalized units in order and pays each seller', () => {
  const p = new EconomyPilot('case2');
  const a=run(p,'p','procure',5); assert.deepEqual(a.entries,[{from:'manufacturer',to:'supplier',amount:300,purpose:'procure'}]); conserved(p);
  assert.equal(run(p,'m','produce',5).goods[0].to,'manufacturerGoods'); conserved(p);
  assert.equal(run(p,'w','wholesale',5).entries[0].amount,500); conserved(p);
  assert.equal(run(p,'r','restock',5).entries[0].amount,700); conserved(p);
  assert.deepEqual(p.snapshot().stock,{supplierRaw:95,manufacturerRaw:0,manufacturerGoods:0,warehouseGoods:0,retailerGoods:5,visitorGoods:0});
  assert.deepEqual(p.snapshot().balances,{supplier:5300,manufacturer:5200,warehouse:5200,retailer:4300,visitor:2000,treasury:0,sanitation:0});
});
test('visitor purchase moves goods, sale proceeds and municipal tax atomically', () => {
  const p=new EconomyPilot('case3'); stock(p);
  const receipt=run(p,'order1','buy',2);
  assert.equal(receipt.status,'committed'); assert.equal(receipt.charged,420); assert.equal(receipt.tax,20);
  assert.equal(receipt.shopId,PRODUCT.shopId); assert.equal(receipt.productId,'chips');
  assert.deepEqual(receipt.entries,[{from:'visitor',to:'retailer',amount:400,purpose:'sale'},{from:'visitor',to:'treasury',amount:20,purpose:'sales_tax'}]);
  assert.equal(p.quote().available,3); assert.equal(p.snapshot().stock.visitorGoods,2);
  assert.equal(p.snapshot().balances.visitor,1580); assert.equal(p.snapshot().balances.retailer,4700); conserved(p);
});
test('same key returns the original receipt without a second debit or stock movement', () => {
  const p=new EconomyPilot('retry'); stock(p);
  const a=run(p,'sale','buy',1), before=p.snapshot();
  assert.strictEqual(p.execute({quantity:1,kind:'buy',id:'sale'}),a); assert.deepEqual(p.snapshot(),before);
  assert.throws(()=>run(p,'sale','buy',2),/Idempotency key conflict/);
  assert.throws(()=>run(p,'sale','produce',1),/Idempotency key conflict/); assert.deepEqual(p.snapshot(),before);
});
test('shortage refusal preserves state, survives replenishment and requires a new intent', () => {
  const p=new EconomyPilot('shortage'), before=financial(p);
  const r=run(p,'sale','buy',1);
  assert.equal(r.reason,'OUT_OF_STOCK'); assert.equal(r.charged,0); assert.deepEqual(r.entries,[]); assert.deepEqual(financial(p),before);
  stock(p,2); assert.strictEqual(run(p,'sale','buy',1),r); assert.equal(p.quote().available,2);
  assert.equal(run(p,'sale2','buy',1).status,'committed'); assert.equal(p.quote().available,1); conserved(p);
});
test('every upstream shortage refuses before any credit change', () => {
  const p=new EconomyPilot('upstream');
  for(const k of ['produce','wholesale','restock']) {
    const before=financial(p), r=run(p,k,k,1);
    assert.equal(r.reason,'OUT_OF_STOCK'); assert.deepEqual(financial(p),before);
  }
  assert.equal(run(p,'too-large','procure',100).reason,'INSUFFICIENT_PLAY_CREDITS'); conserved(p);
});
test('insufficient funds including tax does not sell or collect tax', () => {
  const p=new EconomyPilot('funds'); stock(p,10);
  assert.equal(run(p,'nine','buy',9).status,'committed');
  const before=financial(p), r=run(p,'ten','buy',1);
  assert.equal(r.reason,'INSUFFICIENT_PLAY_CREDITS'); assert.equal(r.tax,0); assert.equal(r.charged,0); assert.deepEqual(financial(p),before);
  assert.equal(p.quote().available,1); conserved(p);
});
test('department spending is constrained by actual treasury receipts and reconciles', () => {
  const p=new EconomyPilot('budget'); stock(p);
  const deny=p.execute({id:'before',kind:'spendSanitation',amount:10});
  assert.equal(deny.reason,'INSUFFICIENT_PLAY_CREDITS');
  run(p,'sale','buy',3);
  const r=p.execute({id:'spend',kind:'spendSanitation',amount:18});
  assert.deepEqual(r.entries,[{from:'treasury',to:'sanitation',amount:18,purpose:'sanitation_allocation'}]);
  const s=p.snapshot(); assert.equal(s.balances.treasury,12); assert.equal(s.balances.sanitation,18);
  assert.equal(s.budget.salesTaxCollected,30); assert.equal(s.budget.sanitationSpent,18);
  assert.strictEqual(p.execute({id:'spend',kind:'spendSanitation',amount:18}),r);
  assert.equal(p.execute({id:'overspend',kind:'spendSanitation',amount:13}).reason,'INSUFFICIENT_PLAY_CREDITS');
  conserved(p);
});
test('department allocation cannot exceed the fictional appropriation even with treasury funds', () => {
  const p=new EconomyPilot('appropriation'); stock(p,9);
  assert.equal(run(p,'order','buy',9).status,'committed');
  assert.equal(p.execute({id:'first',kind:'spendSanitation',amount:50}).status,'committed');
  const before=financial(p), r=p.execute({id:'over',kind:'spendSanitation',amount:1});
  assert.equal(r.reason,'APPROPRIATION_EXCEEDED'); assert.deepEqual(financial(p),before); conserved(p);
});
test('invalid quantities, identity and extra fields fail before journaling', () => {
  const p=new EconomyPilot('invalid'), before=p.snapshot();
  for(const q of [0,-1,1.5,NaN,Infinity,'1',101,Number.MAX_SAFE_INTEGER]) assert.throws(()=>run(p,'bad','buy',q),TypeError);
  for(const c of [{id:'bad key',kind:'buy',quantity:1},{id:'bad',kind:'withdraw',quantity:1},{id:'bad',kind:'buy',quantity:1,price:0},{id:'bad',kind:'buy',quantity:1,sku:'alcohol'},{id:'bad',kind:'spendSanitation',amount:501},null]) assert.throws(()=>p.execute(c),TypeError);
  assert.deepEqual(p.snapshot(),before); assert.throws(()=>new EconomyPilot(''),TypeError);
});
test('receipt, quote, snapshot and replay records cannot mutate internal state', () => {
  const p=new EconomyPilot('immutable'); stock(p);
  const r=run(p,'sale','buy',1), before=p.snapshot();
  assert.throws(()=>{r.entries[0].amount=0},TypeError);
  assert.throws(()=>{r.command.quantity=0},TypeError);
  assert.throws(()=>{p.quote().available=900},TypeError);
  assert.throws(()=>{p.snapshot().balances.visitor=1000},TypeError);
  assert.throws(()=>{p.exportReplay().commands.push({})},TypeError);
  assert.deepEqual(p.snapshot(),before);
});
test('explicit world replay regenerates committed and refused receipts exactly', () => {
  const p=new EconomyPilot('replay');
  const denied=run(p,'denied','buy',1); stock(p); const sale=run(p,'sale','buy',1);
  const serialized=JSON.parse(JSON.stringify(p.exportReplay()));
  const restored=EconomyPilot.replay(serialized,'replay');
  assert.deepEqual(restored.snapshot(),p.snapshot()); assert.deepEqual(run(restored,'denied','buy',1),denied);
  assert.deepEqual(run(restored,'sale','buy',1),sale);
  assert.throws(()=>EconomyPilot.replay(serialized,'other'),TypeError);
  assert.throws(()=>EconomyPilot.replay({...serialized,version:0},'replay'),TypeError);
  assert.throws(()=>EconomyPilot.replay({...serialized,commands:[...serialized.commands,serialized.commands[0]]},'replay'),TypeError);
  assert.notEqual(new EconomyPilot('other').execute(command('sale','buy',1)).id,sale.id);
});
test('bounded journal never evicts a receipt or admits an untracked transaction', () => {
  const p=new EconomyPilot('bounded');
  const a=run(p,'first','buy',1);
  for(let i=1;i<MAX_COMMANDS;i++) run(p,'x'+i,'buy',1);
  assert.equal(p.snapshot().commandCount,MAX_COMMANDS);
  assert.strictEqual(run(p,'first','buy',1),a);
  assert.throws(()=>run(p,'overflow','buy',1),/journal full/);
  conserved(p);
});
test('deterministic mixed workload preserves unit and credit conservation after each command', () => {
  const p=new EconomyPilot('mixed');
  let seed=230;
  const seenKinds=new Set(), seenStatuses=new Set(); let committedSales=0;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed;};
  const kinds=['procure','produce','wholesale','restock','buy','spendSanitation'];
  for(let i=0;i<500;i++){
    const kind=kinds[(random()>>>16)%kinds.length], n=1+(random()>>>16)%5;
    seenKinds.add(kind);
    const c=kind==='spendSanitation'?{id:'mixed'+i,kind,amount:n}:command('mixed'+i,kind,n);
    const r=p.execute(c); seenStatuses.add(r.status); if(kind==='buy'&&r.status==='committed') committedSales++; conserved(p);
    const state=p.snapshot(); assert.strictEqual(p.execute(c),r); assert.deepEqual(p.snapshot(),state);
  }
  assert.equal(seenKinds.size,kinds.length); assert.deepEqual([...seenStatuses].sort(),['committed','refused']); assert.ok(committedSales>0);
  assert.deepEqual(EconomyPilot.replay(JSON.parse(JSON.stringify(p.exportReplay())),'mixed').snapshot(),p.snapshot());
});
