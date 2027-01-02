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

const h=new EconomyPilot('kc-housing-demo');
const a='pilot-worker-a', b='pilot-worker-b';
const action=(id,kind,fields={})=>h.execute({id,kind,...fields});
function success(id,kind,fields={}){const r=action(id,kind,fields);assert.equal(r.status,'committed');return r;}
success('a-apply','applyJob',{workerId:a,role:'clerk'});
success('a-hire','hire',{workerId:a,role:'clerk'});
success('a-wage','workShift',{workerId:a,day:1});
success('a-training','completeTraining',{workerId:a,training:'retail-lead'});
success('a-lead','applyJob',{workerId:a,role:'lead'});
success('a-promote','promote',{workerId:a});
success('b-apply','applyJob',{workerId:b,role:'clerk'});
success('b-hire','hire',{workerId:b,role:'clerk'});
success('b-wage','workShift',{workerId:b,day:1});
success('housing-day','openHousingDay',{day:1});
success('request-a','requestHousing',{workerId:a,type:'affordable'});
success('request-b','requestHousing',{workerId:b,type:'affordable'});
const demand=h.snapshot().housing.byType.affordable;
success('rent-a','leaseHousing',{workerId:a});
const shortage=action('rent-b-denied','leaseHousing',{workerId:b});
assert.equal(shortage.reason,'NO_HOUSING_VACANCY');
success('capital','capitalizeHousing');
const development=success('build','developHousing');
assert.strictEqual(h.execute(development.command),development);
assert.strictEqual(h.execute(shortage.command),shortage);
success('rent-b-fresh','leaseHousing',{workerId:b});
const hh=h.snapshot();
assert.equal(hh.housing.rentCollected,80);
assert.equal(hh.housing.operatorBalance,280);
assert.equal(hh.housing.byType.affordable.unfilledDemand,0);
assert.equal(hh.totalCredits,22000);
assert.equal(hh.totalUnits,100);
assert.equal(hh.budgetReconciliation,0);
console.log(JSON.stringify({label:'OFFLINE FICTIONAL HOUSING — toy units, invented prices, no real properties or tenancy',
 initialDemand:demand,shortage:shortage.reason,development:development.housing,after:hh.housing,
 creditTotal:hh.totalCredits,goodsTotal:hh.totalUnits,budgetReconciliation:hh.budgetReconciliation},null,2));
