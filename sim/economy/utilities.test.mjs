import test from 'node:test';
import assert from 'node:assert/strict';
import { EconomyPilot } from './pilot.mjs';
import { UTILITY_LIMITS as L } from './utilities.mjs';

const daily=(id,day,overrides={})=>({id,kind:'runUtilityDay',day,powerDemand:4,waterDemand:6,wasteGenerated:4,
  powerCapacity:12,waterCapacity:10,sewageCapacity:10,sanitationCapacity:8,...overrides});
const run=(p,id,day,overrides)=>p.execute(daily(id,day,overrides));
const money=(p)=>{const s=p.snapshot();assert.equal(s.totalCredits,22000);assert.equal(s.totalUnits,100);
  assert.equal(s.budgetReconciliation,0);assert.equal(s.sanitationReconciliation,0);
  assert.ok(Object.values(s.balances).every(x=>Number.isSafeInteger(x)&&x>=0));return s;};
const unchanged=(p,before)=>{const {commandCount,...state}=p.snapshot(),{commandCount:_,...prior}=before;assert.deepEqual(state,prior);};
function taxAndAllocate(p,n,amount) {
  for(const kind of ['procure','produce','wholesale','restock','buy']) {
    assert.equal(p.execute({id:'supply-'+kind,kind,quantity:n}).status,'committed');
  }
  assert.equal(p.execute({id:'allocate',kind:'spendSanitation',amount}).status,'committed');
}
test('normal direct power and pumping respect the same capacity; no unfunded extra collection',()=>{
 const p=new EconomyPilot('normal');const r=run(p,'day1',1);
 assert.equal(r.status,'committed');
 assert.deepEqual(r.utility.power,{capacity:12,demand:4,served:4,pumpPower:6,unmet:0,unused:2});
 assert.deepEqual(r.utility.water,{capacity:10,demand:6,served:6,unmet:0});
 assert.deepEqual(r.utility.sewage,{capacity:10,backlogBefore:0,inflow:6,treated:6,backlogAfter:0});
 assert.deepEqual(r.utility.sanitation,{capacity:8,backlogBefore:0,generated:4,baseCollected:2,paidUnits:0,collected:2,backlogAfter:2,operatingExpense:0});
 assert.deepEqual(r.entries,[]);money(p);
});
test('loss of power limits pumping, but direct and water shortfalls remain distinct',()=>{
 const p=new EconomyPilot('outage');
 const a=run(p,'brownout',1,{powerCapacity:5,powerDemand:4,waterDemand:8});
 assert.equal(a.utility.power.served,4);assert.equal(a.utility.power.pumpPower,1);assert.equal(a.utility.water.unmet,7);
 const b=run(p,'blackout',2,{powerCapacity:0});
 assert.equal(b.utility.power.unmet,4);assert.equal(b.utility.water.served,0);assert.equal(b.utility.water.unmet,6);
 const c=run(p,'restored',3);assert.equal(c.utility.water.unmet,0);money(p);
});
test('wastewater backlog is carried across days and cleared by restored treatment capacity',()=>{
 const p=new EconomyPilot('sewage');
 const a=run(p,'outage',1,{sewageCapacity:0});assert.equal(a.utility.sewage.backlogAfter,6);
 const b=run(p,'recover',2,{waterDemand:0,sewageCapacity:10});
 assert.equal(b.utility.sewage.inflow,0);assert.equal(b.utility.sewage.treated,6);assert.equal(b.utility.sewage.backlogAfter,0);
 const s=money(p);assert.equal(s.utilities.totals.waterServed,s.utilities.totals.sewageTreated);
});
test('tax-funded collection recovers conserved waste backlog and posts finite operating costs',()=>{
 const p=new EconomyPilot('sanitation');const day1=run(p,'day1',1,{sanitationCapacity:0,wasteGenerated:8});
 assert.equal(day1.utility.sanitation.backlogAfter,8);
 taxAndAllocate(p,3,20);
 const r=run(p,'day2',2,{wasteGenerated:0});assert.equal(r.utility.sanitation.collected,6);
 assert.equal(r.utility.sanitation.paidUnits,4);assert.equal(r.utility.sanitation.backlogAfter,2);
 assert.deepEqual(r.entries,[{from:'sanitation',to:'supplier',amount:20,purpose:'fictional_sanitation_operation'}]);
 const mid=money(p);assert.equal(mid.balances.sanitation,0);assert.equal(mid.balances.treasury,10);
 assert.equal(mid.budget.sanitationSpent,20);assert.equal(mid.utilities.sanitationOperatingSpent,20);
 assert.strictEqual(run(p,'day2',2,{wasteGenerated:0}),r);assert.deepEqual(p.snapshot(),mid);
 const day3=run(p,'day3',3,{wasteGenerated:0});assert.equal(day3.utility.sanitation.collected,2);assert.equal(day3.utility.sanitation.backlogAfter,0);money(p);
});
test('unused and fractional leftover department funds are not charged or minted',()=>{
 const p=new EconomyPilot('funding');taxAndAllocate(p,2,16);
 const first=run(p,'day1',1,{wasteGenerated:0});assert.equal(first.utility.sanitation.operatingExpense,0);
 assert.equal(money(p).balances.sanitation,16);
 const second=run(p,'day2',2,{wasteGenerated:8});assert.equal(second.utility.sanitation.paidUnits,3);
 assert.equal(money(p).balances.sanitation,1);
 const third=run(p,'day3',3,{sanitationCapacity:2,wasteGenerated:8});assert.equal(third.utility.sanitation.paidUnits,0);
 assert.equal(money(p).balances.sanitation,1);
});
test('day ordering is strict; rejected keys cannot become valid after recovery',()=>{
 const p=new EconomyPilot('days'),before=p.snapshot();const r=run(p,'future',2);
 assert.equal(r.reason,'UTILITY_DAY_NOT_NEXT');assert.equal(r.utility,undefined);assert.deepEqual(r.entries,[]);unchanged(p,before);
 assert.equal(run(p,'first',1).status,'committed');assert.strictEqual(run(p,'future',2),r);
 assert.equal(run(p,'second',2).status,'committed');
 const prior=p.snapshot();assert.equal(run(p,'repeat',2).reason,'UTILITY_DAY_NOT_NEXT');unchanged(p,prior);
 assert.throws(()=>run(p,'second',2,{waterDemand:1}),/Idempotency key conflict/);
 money(p);
});
test('invalid inputs reject before journaling; limits and immutable receipts are explicit',()=>{
 const p=new EconomyPilot('invalid'),before=p.snapshot();
 for(const patch of [{day:0},{day:366},{powerCapacity:13},{waterCapacity:11},{sewageCapacity:11},{sanitationCapacity:9},
   {wasteGenerated:-1},{powerDemand:101},{waterDemand:1.2},{waterCapacity:'3'},{operatingExpense:0},{utilityOperator:'real-city'}]) {
   assert.throws(()=>p.execute({...daily('bad',1),...patch}),TypeError);
 }
 assert.deepEqual(p.snapshot(),before);
 const r=run(p,'day1',1);assert.throws(()=>{r.utility.water.served=99},TypeError);
 assert.throws(()=>{p.snapshot().utilities.totals.wasteGenerated=999},TypeError);money(p);
});
test('365 seeded daily capacity inputs satisfy independent flow arithmetic, replay and exact retries',()=>{
 const p=new EconomyPilot('annual');taxAndAllocate(p,5,43);
 let seed=230, sewage=0,waste=0,cash=43,pumpTotal=0,wasteTotal=0,collectedTotal=0,paidTotal=0;
 const rand=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed>>>16)%n;};
 for(let day=1;day<=L.days;day++){
   const c=daily('utility-'+day,day,{powerDemand:rand(21),waterDemand:rand(21),wasteGenerated:rand(16),
    powerCapacity:rand(13),waterCapacity:rand(11),sewageCapacity:rand(11),sanitationCapacity:rand(9)});
   const r=p.execute(c);assert.equal(r.status,'committed');
   // Independent per-unit oracle: deliver electric tokens, then pump, treat and collect.
   let power=c.powerCapacity,served=0,water=0,treated=0,base=0,paid=0;
   while(power>0&&served<c.powerDemand){power--;served++;}
   while(power>0&&water<c.waterDemand&&water<c.waterCapacity){power--;water++;}
   sewage+=water;while(sewage>0&&treated<c.sewageCapacity){sewage--;treated++;}
   waste+=c.wasteGenerated;while(waste>0&&base<2&&base<c.sanitationCapacity){waste--;base++;}
   while(waste>0&&base+paid<c.sanitationCapacity&&cash>=5){waste--;cash-=5;paid++;}
   pumpTotal+=water;wasteTotal+=c.wasteGenerated;collectedTotal+=base+paid;paidTotal+=paid;
   const s=money(p);assert.equal(r.utility.power.served,served);assert.equal(r.utility.power.unused,power);
   assert.equal(r.utility.water.served,water);assert.equal(r.utility.sewage.treated,treated);
   assert.equal(r.utility.sanitation.baseCollected,base);assert.equal(r.utility.sanitation.paidUnits,paid);
   assert.equal(s.utilities.sewageBacklog,sewage);assert.equal(s.utilities.wasteBacklog,waste);assert.equal(s.balances.sanitation,cash);
   assert.equal(s.utilities.totals.waterServed,pumpTotal);assert.equal(s.utilities.totals.wasteGenerated,wasteTotal);
   assert.equal(s.utilities.totals.wasteCollected,collectedTotal);assert.equal(s.utilities.totals.paidSanitationUnits,paidTotal);
   assert.strictEqual(p.execute(c),r);assert.deepEqual(p.snapshot(),s);
 }
 assert.throws(()=>run(p,'overflow',366),TypeError);
 const restored=EconomyPilot.replay(JSON.parse(JSON.stringify(p.exportReplay())),'annual');
 assert.deepEqual(restored.snapshot(),p.snapshot());
 for(const c of p.exportReplay().commands)assert.deepEqual(restored.execute(c),p.execute(c));
 money(restored);
});
