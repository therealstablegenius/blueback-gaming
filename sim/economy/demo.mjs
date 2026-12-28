import { EconomyPilot } from './pilot.mjs';
import assert from 'node:assert/strict';
const p = new EconomyPilot('kc-snack-demo');
const results = [];
function act(id,kind,quantity) { const r=p.execute({id,kind,quantity}); results.push(r); return r; }
act('stockout','buy',1);
for (const kind of ['procure','produce','wholesale','restock']) act(kind,kind,5);
const order=act('visitor-order','buy',2);
const retry=p.execute({id:'visitor-order',kind:'buy',quantity:2}); // same receipt, not another sale
results.push(p.execute({id:'sanitation','kind':'spendSanitation',amount:15}));
const workerId='pilot-worker-a';
function job(id,kind,fields={}) { const r=p.execute({id,kind,workerId,...fields}); assert.equal(r.status,'committed'); results.push(r); return r; }
job('apply','applyJob',{role:'clerk'});
job('hire','hire',{role:'clerk'});
const shift=job('shift1','workShift',{day:1});
job('training','completeTraining',{training:'retail-lead'});
job('apply-lead','applyJob',{role:'lead'});
job('promote','promote');
job('shift2','workShift',{day:2});
job('resign','resign');
const wageRetry=p.execute(shift.command), snapshot=p.snapshot();
assert.equal(wageRetry,shift);
assert.equal(snapshot.workforce.wagesPaid,400);
assert.equal(snapshot.balances.retailer,4300);
assert.equal(snapshot.totalCredits,22000);
assert.equal(snapshot.totalUnits,100);
assert.equal(snapshot.budgetReconciliation,0);
console.log(JSON.stringify({ label:'OFFLINE FICTIONAL PLAY CREDITS — no real checkout, transactions, revenue or municipal operations',
  quote:p.quote(), results, retrySameReceipt:retry===order, wageRetrySameReceipt:wageRetry===shift, snapshot },null,2));

const u=new EconomyPilot('kc-utilities-demo');
const day=(id,n,extra={})=>u.execute({id,kind:'runUtilityDay',day:n,powerDemand:4,waterDemand:6,wasteGenerated:4,
  powerCapacity:12,waterCapacity:10,sewageCapacity:10,sanitationCapacity:8,...extra});
const outage=day('outage',1,{powerCapacity:5,sewageCapacity:0,sanitationCapacity:0,wasteGenerated:8});
for(const kind of ['procure','produce','wholesale','restock','buy'])
  assert.equal(u.execute({id:'utility-funding-'+kind,kind,quantity:3}).status,'committed');
assert.equal(u.execute({id:'allocate',kind:'spendSanitation',amount:20}).status,'committed');
const recovered=day('recovery',2,{waterDemand:0,wasteGenerated:0});
assert.equal(recovered.utility.sewage.backlogAfter,0);
assert.equal(recovered.utility.sanitation.collected,6);
assert.equal(recovered.utility.sanitation.operatingExpense,20);
assert.equal(day('recovery',2,{waterDemand:0,wasteGenerated:0}),recovered);
const cleared=day('clear',3,{waterDemand:0,wasteGenerated:0});
const final=u.snapshot();
assert.equal(outage.utility.water.unmet,5);
assert.equal(outage.utility.sewage.backlogAfter,1);
assert.equal(cleared.utility.sanitation.backlogAfter,0);
assert.equal(final.totalCredits,22000);
assert.equal(final.totalUnits,100);
assert.equal(final.budgetReconciliation,0);
assert.equal(final.sanitationReconciliation,0);
console.log(JSON.stringify({label:'FICTIONAL UTILITIES CAPACITY DEMO — not a real network or actual service conditions',
 outage:outage.utility,recovery:recovered.utility,cleared:cleared.utility,snapshot:final},null,2));
