import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { LocalEconomyJournal } from './journal.mjs';
import { LocalShopCheckpoint } from './shop-checkpoint.mjs';

const world='receipt-test-world';
const buy=(id,quantity=1)=>({id,kind:'buy',quantity});
const prepare=(j,q=3)=> {
  for(const kind of ['procure','produce','wholesale','restock'])
    assert.equal(j.execute({id:kind,kind,quantity:q}).status,'committed');
};
const fixture=t=>{
  const dir=mkdtempSync(join(tmpdir(),'blueback-shop-read-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return {source:join(dir,'journal.sqlite'),dest:join(dir,'checkpoint.sqlite'),fork:join(dir,'fork.sqlite')};
};
const openBoth=(t,files,create=true)=>{
  const method=create?'create':'open';
  const j=LocalEconomyJournal[method](files.source,world);
  let p;
  try { p=LocalShopCheckpoint[method](files.dest,world); }
  catch(e){j.close();throw e;}
  t.after(()=>{j.close();p.close();});
  return {j,p};
};
const counts=s=>[s.committed,s.refused,s.units,s.charged,s.tax,s.subtotal];
const childSource=`
import { LocalEconomyJournal } from ${JSON.stringify(new URL('./journal.mjs',import.meta.url).href)};
import { LocalShopCheckpoint } from ${JSON.stringify(new URL('./shop-checkpoint.mjs',import.meta.url).href)};
const [src,dest,world]=process.argv.slice(1);
const j=LocalEconomyJournal.open(src,world),p=LocalShopCheckpoint.open(dest,world);
`;

test('source gives bounded contiguous cursor, redacted non-shop commands and stable immutable purchase results',t=>{
  const {j}=openBoth(t,fixture(t));
  const refused=j.execute(buy('first'));prepare(j);
  j.execute({id:'apply',kind:'applyJob',workerId:'pilot-worker-a',role:'clerk'});
  const sale=j.execute(buy('second',2));const before=j.snapshot();
  assert.deepEqual(j.execute(buy('first')),refused);
  const a=j.receiptPage(null,3);assert.equal(a.scanned,3);assert.equal(a.remaining,4);
  assert.deepEqual(a.sales.map(x=>[x.seq,x.status,x.charged]),[[1,'refused',0]]);
  const b=j.receiptPage(a.cursor,3);assert.equal(b.scanned,3);assert.equal(b.remaining,1);assert.deepEqual(b.sales,[]);
  assert.doesNotMatch(JSON.stringify(b),/pilot-worker|applyJob/);
  const c=j.receiptPage(b.cursor,3);assert.equal(c.remaining,0);
  assert.deepEqual(c.sales.map(x=>[x.seq,x.receiptId,x.charged]),[[7,sale.id,420]]);
  assert.throws(()=>{c.sales[0].charged=0;},TypeError);
  assert.throws(()=>{c.cursor.seq=0;},TypeError);
  assert.deepEqual(j.receiptPage(null,128).cursor,c.cursor);
  assert.deepEqual(j.receiptPage(c.cursor,1).sales,[]);
  assert.deepEqual(j.snapshot(),before);assert.equal(before.totalCredits,22000);assert.equal(before.totalUnits,100);
});
test('bad cursor, altered digest, future sequence and bad page limits fail closed',t=>{
  const {j}=openBoth(t,fixture(t));prepare(j);
  const {cursor}=j.receiptPage(null,2);
  for(const bad of [{...cursor,worldId:'other'},{...cursor,format:'v2'},{...cursor,seq:5},
    {...cursor,seq:-1},{...cursor,seq:1},{...cursor,digest:'0'.repeat(64)}, {}, 1])
    assert.throws(()=>j.receiptPage(bad,1),/Receipt cursor/);
  for(const bad of [0,129,1.2,'5',NaN])assert.throws(()=>j.receiptPage(null,bad),/page limit/);
});
test('never initializes over either source or an existing checkpoint; no silent open/create',t=>{
  const f=fixture(t),{j,p}=openBoth(t,f);
  assert.throws(()=>LocalShopCheckpoint.create(f.source,world),/EEXIST/);
  assert.throws(()=>LocalShopCheckpoint.create(f.dest,world),/EEXIST/);
  assert.throws(()=>LocalShopCheckpoint.open(f.source,world),/no such table/);
  assert.throws(()=>LocalShopCheckpoint.open(f.dest,'wrong'),/world or format/);
  assert.throws(()=>LocalShopCheckpoint.open(f.fork,world),/ENOENT/);
  assert.equal(existsSync(f.fork),false);
  assert.throws(()=>p.sync({receiptPage:()=>({})}),/Local fictional journal/);
  assert.equal(j.snapshot().commandCount,0);
});
test('paged checkpoint counts distinct committed and refused intent once across restart and recovery',t=>{
  const f=fixture(t),j=LocalEconomyJournal.create(f.source,world);
  let p=LocalShopCheckpoint.create(f.dest,world);
  try {
    assert.equal(j.execute(buy('no-stock')).status,'refused');prepare(j);
    j.execute(buy('sale',2));
    assert.throws(()=>j.execute(buy('sale')),/Idempotency key conflict/);
    const before=j.snapshot();
    assert.equal(p.sync(j,2).remaining,4);p.close();
    p=LocalShopCheckpoint.open(f.dest,world);
    while(p.sync(j,2).remaining){}
    assert.deepEqual(counts(p.snapshot()),[1,1,2,420,20,400]);
    assert.deepEqual(p.sync(j,2).summary,p.snapshot());
    assert.equal(j.execute(buy('no-stock')).status,'refused');
    j.execute(buy('last'));j.execute(buy('too-late'));
    p.sync(j,128);
    assert.deepEqual(counts(p.snapshot()),[2,2,3,630,30,600]);
    assert.equal(j.snapshot().stock.visitorGoods,3);
    assert.equal(j.snapshot().budget.salesTaxCollected,p.snapshot().tax);
    assert.equal(j.snapshot().totalCredits,before.totalCredits);
    assert.equal(j.snapshot().totalUnits,before.totalUnits);
    assert.equal(j.snapshot().budgetReconciliation,0);
    assert.equal(p.snapshot().fictional,true);assert.equal(p.snapshot().realCheckoutEnabled,false);
  } finally {j.close();p.close();}
});
test('same-world valid fork and shorter journal hold checkpoint without changing totals',t=>{
  const f=fixture(t),{j,p}=openBoth(t,f);prepare(j);j.execute(buy('sale'));
  p.sync(j);const previous=p.snapshot();
  const fork=LocalEconomyJournal.create(f.fork,world);
  try{
    prepare(fork);assert.throws(()=>p.sync(fork),/sequence mismatch/);
    fork.execute(buy('sale',2));assert.throws(()=>p.sync(fork),/prefix mismatch/);
    assert.deepEqual(p.snapshot(),previous);
    assert.equal(fork.snapshot().stock.visitorGoods,2);
  }finally{fork.close();}
  const wrong=LocalEconomyJournal.create(f.fork+'.other','other');
  try{assert.throws(()=>p.sync(wrong),/world|sequence mismatch/);assert.deepEqual(p.snapshot(),previous);}
  finally{wrong.close();}
});
test('failed projection update rolls back cursor and counts; retry consumes exactly the same receipts',t=>{
  const f=fixture(t),{j,p}=openBoth(t,f);prepare(j);j.execute(buy('sale'));
  const old=p.snapshot(),src=j.snapshot(),db=new DatabaseSync(f.dest);
  try{
    db.exec("CREATE TRIGGER test_abort BEFORE UPDATE ON shop_checkpoint BEGIN SELECT RAISE(ABORT,'fixture rejection'); END");
    assert.throws(()=>p.sync(j),/fixture rejection/);assert.deepEqual(p.snapshot(),old);
    assert.deepEqual(j.snapshot(),src);
    db.exec('DROP TRIGGER test_abort');assert.deepEqual(counts(p.sync(j).summary),[1,0,1,210,10,200]);
  }finally{db.close();}
});
test('process exit after checkpoint commit but before acknowledgment cannot repeat derived counts',t=>{
  const f=fixture(t),{j,p}=openBoth(t,f);prepare(j);j.execute(buy('sale',2));
  const result=spawnSync(process.execPath,['--input-type=module','-e',childSource+'p.sync(j); process.exit(19);',f.source,f.dest,world],{encoding:'utf8'});
  assert.equal(result.status,19,result.stderr);
  assert.equal(p.sync(j).scanned,0);assert.deepEqual(counts(p.snapshot()),[1,0,2,420,20,400]);
  assert.equal(j.snapshot().stock.visitorGoods,2);
});
test('independent consumer processes serialize the same checkpoint and do not double count',async t=>{
  const f=fixture(t),{j,p}=openBoth(t,f);prepare(j);j.execute(buy('a'));j.execute(buy('b'));
  const run=()=>new Promise((resolve,reject)=>{
    const c=spawn(process.execPath,['--input-type=module','-e',childSource+'console.log(JSON.stringify(p.sync(j,3))); p.close(); j.close();',f.source,f.dest,world]);
    let out='',err='';c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>err+=d);
    c.on('error',reject);c.on('close',code=>{if(code)reject(new Error(err));else resolve(JSON.parse(out));});
  });
  const rs=await Promise.all([run(),run(),run()]);
  assert.equal(rs.reduce((n,r)=>n+r.scanned,0),6);
  assert.deepEqual(counts(p.snapshot()),[2,0,2,420,20,400]);assert.equal(p.sync(j).scanned,0);
  assert.equal(j.snapshot().stock.visitorGoods,2);
});
test('wrong source world at genesis and internally inconsistent derived totals are rejected',t=>{
  const f=fixture(t),{j,p}=openBoth(t,f),wrong=LocalEconomyJournal.create(f.fork,'wrong');
  try {assert.throws(()=>p.sync(wrong),/source world mismatch/);assert.equal(p.snapshot().cursor,null);}
  finally {wrong.close();}
  prepare(j);j.execute(buy('sale'));p.sync(j);
  assert.equal(p.snapshot().playCreditScale,100);
  const db=new DatabaseSync(f.dest);
  try {db.exec('UPDATE shop_checkpoint SET charged=charged+1');
    assert.throws(()=>p.snapshot(),/content mismatch/);
    assert.throws(()=>p.sync(j),/content mismatch/);
    assert.equal(j.snapshot().stock.visitorGoods,1);
  } finally {db.close();}
});
