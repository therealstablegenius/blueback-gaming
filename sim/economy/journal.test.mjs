import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { LocalEconomyJournal } from './journal.mjs';
import { EconomyPilot } from './pilot.mjs';

const world = 'fixture-world';
const cmd = (id, kind, quantity=1) => ({id,kind,quantity});
const moduleURL = new URL('./journal.mjs', import.meta.url).href;
const fixture = t => {
  const dir = mkdtempSync(join(tmpdir(),'blueback-journal-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  return join(dir,'toy.sqlite');
};
const seed = (j, quantity=3) => {
  for (const kind of ['procure','produce','wholesale','restock'])
    assert.equal(j.execute(cmd(kind,kind,quantity)).status,'committed');
};
const conserved = j => {
  const s=j.snapshot();
  assert.equal(s.totalCredits,22000);
  assert.equal(s.totalUnits,100);
  assert.equal(s.budgetReconciliation,0);
  assert.equal(s.sanitationReconciliation,0);
  assert.equal(s.realCheckoutEnabled,false);
};
const childPrefix = `import {LocalEconomyJournal} from ${JSON.stringify(moduleURL)}; const [path,world,id]=process.argv.slice(1); const j=LocalEconomyJournal.open(path,world);`;
function child(path,id) {
  return new Promise((resolve,reject) => {
    const proc=spawn(process.execPath,['--input-type=module','-e',childPrefix+
      "const r=j.execute({id,kind:'buy',quantity:1}); console.log(JSON.stringify(r)); j.close();",path,world,id]);
    let stdout='',stderr='';
    proc.stdout.on('data',d=>stdout+=d);
    proc.stderr.on('data',d=>stderr+=d);
    proc.on('error',reject);
    proc.on('close',code=>{
      if(code!==0) return reject(new Error(stderr || 'child failed: '+code));
      try{resolve(JSON.parse(stdout));}catch(e){reject(e);}
    });
  });
}
test('explicit creation never overwrites and open never initializes an absent or blank journal',t=>{
  const path=fixture(t);
  assert.throws(()=>LocalEconomyJournal.open(path,world),/ENOENT/);
  assert.equal(existsSync(path),false);
  assert.throws(()=>LocalEconomyJournal.create(path,''),/world ID/);
  assert.equal(existsSync(path),false);
  const j=LocalEconomyJournal.create(path,world);
  seed(j);const s=j.snapshot();j.close();
  assert.throws(()=>LocalEconomyJournal.create(path,world),/EEXIST/);
  assert.throws(()=>LocalEconomyJournal.open(path,'wrong-world'),/world or version/);
  const opened=LocalEconomyJournal.open(path,world);
  try {assert.deepEqual(opened.snapshot(),s);} finally {opened.close();}
  const blank=path+'.blank';writeFileSync(blank,'');
  assert.throws(()=>LocalEconomyJournal.open(blank,world),/no such table/);
});
test('committed receipt survives reopen and exact retry; changed payload fails closed',t=>{
  const path=fixture(t);let j=LocalEconomyJournal.create(path,world);
  seed(j);const r=j.execute(cmd('sale','buy',2)), s=j.snapshot();j.close();
  j=LocalEconomyJournal.open(path,world);
  try{
    assert.deepEqual(j.execute({quantity:2,kind:'buy',id:'sale'}),r);
    assert.throws(()=>j.execute(cmd('sale','buy')),/Idempotency key conflict/);
    assert.throws(()=>j.execute({...cmd('sale2','buy'),price:0}),/Invalid/);
    assert.deepEqual(j.snapshot(),s);assert.equal(j.snapshot().commandCount,5);
    assert.equal(j.snapshot().budget.salesTaxCollected,20);conserved(j);
  }finally{j.close();}
});
test('refused purchase survives restart and replenishment; recovery requires distinct intent',t=>{
  const path=fixture(t);let j=LocalEconomyJournal.create(path,world);
  const denied=j.execute(cmd('sale','buy'));assert.equal(denied.reason,'OUT_OF_STOCK');j.close();
  j=LocalEconomyJournal.open(path,world);
  try{seed(j);assert.deepEqual(j.execute(cmd('sale','buy')),denied);
    assert.equal(j.execute(cmd('sale2','buy')).status,'committed');
    assert.equal(j.snapshot().stock.visitorGoods,1);assert.equal(j.snapshot().commandCount,6);conserved(j);
  }finally{j.close();}
});
test('concurrent independent processes competing for last item serialize and conserve',async t=>{
  const path=fixture(t);const j=LocalEconomyJournal.create(path,world);seed(j,1);j.close();
  const rs=await Promise.all([child(path,'sale-a'),child(path,'sale-b')]);
  assert.deepEqual(rs.map(r=>r.status).sort(),['committed','refused']);
  assert.equal(rs.find(r=>r.status==='refused').reason,'OUT_OF_STOCK');
  const opened=LocalEconomyJournal.open(path,world);
  try{assert.equal(opened.snapshot().stock.visitorGoods,1);assert.equal(opened.snapshot().commandCount,6);conserved(opened);}
  finally{opened.close();}
});
test('concurrent same-intent processes return identical receipts without duplicate debit',async t=>{
  const path=fixture(t);const j=LocalEconomyJournal.create(path,world);seed(j);j.close();
  const rs=await Promise.all([child(path,'same'),child(path,'same'),child(path,'same')]);
  assert.deepEqual(rs,[rs[0],rs[0],rs[0]]);assert.equal(rs[0].charged,210);
  const opened=LocalEconomyJournal.open(path,world);
  try{assert.equal(opened.snapshot().stock.visitorGoods,1);assert.equal(opened.snapshot().commandCount,5);conserved(opened);}
  finally{opened.close();}
});
test('process exits after commit before acknowledgement; same intent recovers one receipt',t=>{
  const path=fixture(t);let j=LocalEconomyJournal.create(path,world);seed(j);j.close();
  const c=spawnSync(process.execPath,['--input-type=module','-e',childPrefix+
    "j.execute({id,kind:'buy',quantity:1}); process.exit(19);",path,world,'lost-ack'],{encoding:'utf8'});
  assert.equal(c.status,19,c.stderr);assert.equal(c.stdout,'');
  j=LocalEconomyJournal.open(path,world);
  try{const r=j.execute(cmd('lost-ack','buy'));assert.equal(r.charged,210);
    assert.equal(j.snapshot().stock.visitorGoods,1);assert.equal(j.snapshot().commandCount,5);conserved(j);
  }finally{j.close();}
});
test('abrupt exit inside uncommitted SQLite write exposes no partial journal row',t=>{
  const path=fixture(t);let j=LocalEconomyJournal.create(path,world);seed(j);const before=j.snapshot();j.close();
  const c=spawnSync(process.execPath,['--input-type=module','-e',
    "import {DatabaseSync} from 'node:sqlite'; const db=new DatabaseSync(process.argv[1]); db.exec('BEGIN IMMEDIATE'); db.prepare('INSERT INTO journal VALUES (5,?,?,?)').run('partial','{}','{}'); process.exit(23);",path],{encoding:'utf8'});
  assert.equal(c.status,23,c.stderr);
  j=LocalEconomyJournal.open(path,world);
  try{assert.deepEqual(j.snapshot(),before);assert.equal(j.execute(cmd('new','buy')).status,'committed');conserved(j);}
  finally{j.close();}
});
test('stored receipt corruption or a missing interior sequence fails closed',t=>{
  for(const corrupt of ["UPDATE journal SET receipt_json='{}' WHERE seq=2","DELETE FROM journal WHERE seq=2"]) {
    const path=fixture(t);const j=LocalEconomyJournal.create(path,world);seed(j);j.close();
    const db=new DatabaseSync(path);db.exec(corrupt);db.close();
    assert.throws(()=>LocalEconomyJournal.open(path,world),/Journal (receipt or command replay mismatch|sequence or identity mismatch)/);
  }
});
test('failed insert rolls back all derived stock and credit state; new attempt succeeds after repair',t=>{
  const path=fixture(t);const j=LocalEconomyJournal.create(path,world);seed(j);const before=j.snapshot();
  const db=new DatabaseSync(path);
  try{
    db.exec("CREATE TRIGGER test_failure BEFORE INSERT ON journal BEGIN SELECT RAISE(ABORT, 'fixture disk write rejection'); END;");
    assert.throws(()=>j.execute(cmd('sale','buy')),/fixture disk write rejection/);
    assert.deepEqual(j.snapshot(),before);
    db.exec('DROP TRIGGER test_failure');
    assert.equal(j.execute(cmd('sale','buy')).status,'committed');conserved(j);
  }finally{db.close();j.close();}
});
test('reopen reconstructs mixed supply, job, utility, tax and housing commands from the same engine',t=>{
  const path=fixture(t);let j=LocalEconomyJournal.create(path,world);const engine=new EconomyPilot(world);
  const commands=[
    ...['procure','produce','wholesale','restock'].map(k=>cmd(k,k,3)),
    cmd('sale','buy',2),{id:'tax',kind:'spendSanitation',amount:10},
    {id:'utility',kind:'runUtilityDay',day:1,powerDemand:4,waterDemand:6,wasteGenerated:4,powerCapacity:12,waterCapacity:10,sewageCapacity:10,sanitationCapacity:8},
    {id:'apply',kind:'applyJob',workerId:'pilot-worker-a',role:'clerk'},
    {id:'hire',kind:'hire',workerId:'pilot-worker-a',role:'clerk'},
    {id:'shift',kind:'workShift',workerId:'pilot-worker-a',day:1},
    {id:'day',kind:'openHousingDay',day:1},
    {id:'request',kind:'requestHousing',workerId:'pilot-worker-a',type:'affordable'},
    {id:'lease',kind:'leaseHousing',workerId:'pilot-worker-a'}
  ];
  for(const [i,c] of commands.entries()){
    const r=j.execute(c);assert.equal(r.status,'committed',JSON.stringify(r));assert.deepEqual(r,engine.execute(c));
    if(i%3===0){j.close();j=LocalEconomyJournal.open(path,world);}
  }
  try{
    assert.deepEqual(j.exportReplay(),engine.exportReplay());
    assert.deepEqual(j.snapshot(),engine.snapshot());
    assert.equal(j.snapshot().commandCount,commands.length);conserved(j);
  }finally{j.close();}
});

test('silently ignored insert cannot acknowledge either a committed sale or a refused intent',t=>{
  const path=fixture(t);const j=LocalEconomyJournal.create(path,world);
  seed(j,1);const before=j.snapshot(), replay=j.exportReplay(), db=new DatabaseSync(path);
  try {
    db.exec("CREATE TRIGGER test_ignore BEFORE INSERT ON journal BEGIN SELECT RAISE(IGNORE); END");
    for(const c of [cmd('sale','buy'),cmd('refusal','buy',2)]){
      assert.throws(()=>j.execute(c),/Journal write verification mismatch/);
      assert.deepEqual(j.snapshot(),before);
      assert.deepEqual(j.exportReplay(),replay);
    }
    db.exec('DROP TRIGGER test_ignore');
    const r=j.execute(cmd('sale','buy'));
    assert.equal(r.status,'committed');assert.deepEqual(j.execute(cmd('sale','buy')),r);
    const refused=j.execute(cmd('refusal','buy',2));
    assert.equal(refused.status,'refused');assert.deepEqual(j.execute(cmd('refusal','buy',2)),refused);
    assert.equal(j.snapshot().commandCount,6);conserved(j);
  } finally {db.close();j.close();}
});

test('successful insert with a replay-consistent but rewritten prior intent is rolled back',t=>{
  const path=fixture(t);const j=LocalEconomyJournal.create(path,world);
  j.execute(cmd('original-refusal','buy'));seed(j);
  const before=j.snapshot(), replay=j.exportReplay(), original=j.receiptPage(null,128);
  const other=new EconomyPilot(world).execute(cmd('rewritten-refusal','buy'));
  const literal=s=>"'"+s.replaceAll("'","''")+"'";
  const db=new DatabaseSync(path);
  try {
    // Both old and substituted refusals are valid at genesis and do not change
    // later receipts or balances. Replay alone cannot distinguish them.
    db.exec(`CREATE TRIGGER test_rewrite AFTER INSERT ON journal BEGIN
      UPDATE journal SET cmd_id='rewritten-refusal',command_json=${literal(JSON.stringify(other.command))},
        receipt_json=${literal(JSON.stringify(other))} WHERE seq=1; END`);
    assert.throws(()=>j.execute(cmd('sale','buy')),/Journal write verification mismatch/);
    assert.deepEqual(j.snapshot(),before);assert.deepEqual(j.exportReplay(),replay);
    assert.deepEqual(j.receiptPage(null,128),original);
    db.exec('DROP TRIGGER test_rewrite');
    const r=j.execute(cmd('sale','buy'));assert.equal(r.status,'committed');
    assert.equal(j.execute(cmd('original-refusal','buy')).status,'refused');
    assert.equal(j.snapshot().commandCount,6);conserved(j);
  } finally {db.close();j.close();}
});

test('successful insert followed by deletion of the new row is never acknowledged',t=>{
  const path=fixture(t);const j=LocalEconomyJournal.create(path,world);seed(j);
  const before=j.snapshot(),db=new DatabaseSync(path);
  try {
    db.exec('CREATE TRIGGER test_delete_new AFTER INSERT ON journal BEGIN DELETE FROM journal WHERE seq=NEW.seq; END');
    assert.throws(()=>j.execute(cmd('sale','buy')),/Journal write verification mismatch/);
    assert.deepEqual(j.snapshot(),before);
    db.exec('DROP TRIGGER test_delete_new');
    assert.equal(j.execute(cmd('sale','buy')).status,'committed');conserved(j);
  } finally{db.close();j.close();}
});
