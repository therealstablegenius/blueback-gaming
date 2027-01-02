import test from 'node:test';
import assert from 'node:assert/strict';
import { EconomyPilot } from './pilot.mjs';
import { WORKER_IDS } from './workforce.mjs';
const [a,b,c]=WORKER_IDS, OP='housing:operator';
const ok=r=>{assert.equal(r.status,'committed',JSON.stringify(r));return r;};
function scenario(name){
 const p=new EconomyPilot(name);let n=0;
 const run=(kind,fields={})=>p.execute({id:'i'+(++n),kind,...fields});
 const job=(kind,workerId,fields={})=>ok(run(kind,{workerId,...fields}));
 const onboard=(workerId)=>{job('applyJob',workerId,{role:'clerk'});job('hire',workerId,{role:'clerk'});};
 return {p,run,job,onboard};
}
const snap=p=>p.snapshot();
function unchanged(p,prior){const {commandCount,...s}=snap(p),{commandCount:_,...old}=prior;assert.deepEqual(s,old);}
function refused(p,r,reason,before){
 assert.equal(r.status,'refused');assert.equal(r.reason,reason);
 assert.deepEqual(r.entries,[]);assert.deepEqual(r.goods,[]);assert.equal(r.housing,undefined);
 if(before)unchanged(p,before);
}
function check(p){
 const s=snap(p),h=s.housing;
 assert.equal(s.totalCredits,22000);assert.equal(s.totalUnits,100);
 assert.equal(s.sanitationReconciliation,0);assert.equal(s.budgetReconciliation,0);
 assert.equal(s.realCheckoutEnabled,false);
 assert.equal(s.workforce.wagesPaid,WORKER_IDS.reduce((n,id)=>n+(s.balances['labor:'+id]??0)+h.rentByWorker[id],0));
 assert.equal(h.rentCollected,Object.values(h.rentByWorker).reduce((a,b)=>a+b,0));
 assert.equal(s.balances[OP]??0,h.capitalReceived+h.rentCollected-h.developmentSpent);
 assert.equal(h.inventory.length,2+h.developmentCount);
 const occupants=h.inventory.map(u=>u.occupant).filter(Boolean);
 assert.equal(occupants.length,new Set(occupants).size);
 for (const [t,v] of Object.entries(h.byType)){
   assert.equal(v.stock,v.vacant+v.occupied);
   assert.equal(v.demand,v.occupied+v.unfilledDemand);
   assert.equal(v.demand,Object.values(h.requests).filter(r=>r===t).length);
 }
}
function twoWorkers(q){
 q.onboard(a);q.job('workShift',a,{day:1});
 q.job('completeTraining',a,{training:'retail-lead'});
 q.job('applyJob',a,{role:'lead'});q.job('promote',a);
 q.onboard(b);q.job('workShift',b,{day:1});
}
test('genesis has two fictional unoccupied units and no new minted balances',()=>{
 const {p,run}=scenario('homes-genesis'),h=snap(p).housing;
 assert.equal(h.day,0);assert.equal(h.byType.affordable.stock,1);assert.equal(h.byType.market.stock,1);
 assert.equal(Object.keys(snap(p).balances).length,7);assert.equal(h.operatorBalance,0);
 assert.equal(h.affordabilityByWorker[a].affordable.noProjectedIncome,true);
 assert.equal(h.affordabilityByWorker[a].market.rentSharePercent,null);
 refused(p,run('requestHousing',{workerId:a,type:'market'}),'HOUSING_DAY_NOT_OPEN');check(p);
});
test('job qualification and projected pay distinguish affordable and burdened rents',()=>{
 const q=scenario('housing-affordability');q.onboard(a);
 let h=snap(q.p).housing.affordabilityByWorker[a];
 assert.equal(h.affordable.projectedShiftWage,150);assert.equal(h.affordable.affordable,true);
 assert.equal(h.market.affordable,false);assert.equal(h.market.rentSharePercent,70*100/150);
 q.job('workShift',a,{day:1});q.job('completeTraining',a,{training:'retail-lead'});
 q.job('applyJob',a,{role:'lead'});q.job('promote',a);
 h=snap(q.p).housing.affordabilityByWorker[a];
 assert.equal(h.market.projectedShiftWage,250);assert.equal(h.market.affordable,true);assert.equal(h.market.rentSharePercent,28);
 q.job('resign',a);h=snap(q.p).housing.affordabilityByWorker[a];
 assert.equal(h.market.noProjectedIncome,true);assert.equal(h.market.affordable,false);check(q.p);
});
test('competing demand increases toy value; a funded new affordable unit clears shortage',()=>{
 const q=scenario('housing-shortage'),{p,run}=q;twoWorkers(q);
 ok(run('openHousingDay',{day:1}));
 ok(run('requestHousing',{workerId:a,type:'affordable'}));ok(run('requestHousing',{workerId:b,type:'affordable'}));
 assert.equal(snap(p).housing.byType.affordable.estimatedUnitValue,825);
 const r=ok(run('leaseHousing',{workerId:a}));assert.equal(r.housing.rent,40);
 assert.equal(r.housing.affordable,true);assert.equal(r.housing.unitId,'fixture-home-a');
 assert.strictEqual(p.execute(r.command),r);assert.equal(snap(p).balances['labor:'+a],110);
 const before=snap(p), denied=run('leaseHousing',{workerId:b});refused(p,denied,'NO_HOUSING_VACANCY',before);
 const funding=ok(run('capitalizeHousing'));assert.deepEqual(funding.entries,[{from:'manufacturer',to:OP,amount:600,purpose:'fictional_housing_capital'}]);
 const developed=ok(run('developHousing'));assert.deepEqual(developed.entries,[{from:OP,to:'supplier',amount:400,purpose:'fictional_housing_development'}]);
 assert.equal(developed.housing.unit.id,'fixture-home-a1');
 assert.strictEqual(p.execute(developed.command),developed);
 assert.strictEqual(p.execute(denied.command),denied);assert.equal(snap(p).housing.byType.affordable.estimatedUnitValue,800);
 const second=ok(run('leaseHousing',{workerId:b}));assert.equal(second.housing.unitId,'fixture-home-a1');
 const h=snap(p).housing;assert.equal(h.byType.affordable.unfilledDemand,0);assert.equal(h.byType.affordable.occupied,2);
 assert.equal(h.rentCollected,80);assert.equal(h.operatorBalance,280);
 refused(p,run('leaseHousing',{workerId:b}),'ALREADY_HOUSED_TODAY');
 refused(p,run('developHousing'),'INSUFFICIENT_PLAY_CREDITS');
 check(p);
});
test('unfunded rent and development never move money; savings can fund explicit no-income stay',()=>{
 const q=scenario('rent-funding'),{p,run}=q;ok(run('openHousingDay',{day:1}));
 ok(run('procure',{quantity:75}));const noCapital=run('capitalizeHousing');
 refused(p,noCapital,'INSUFFICIENT_PLAY_CREDITS');assert.equal(snap(p).housing.capitalized,false);
 ok(run('produce',{quantity:75}));ok(run('wholesale',{quantity:4}));
 assert.strictEqual(p.execute(noCapital.command),noCapital);
 ok(run('capitalizeHousing'));
 // Use a separate scenario for an unfunded construction assertion.
 const unfunded=scenario('unfunded-build');refused(unfunded.p,unfunded.run('developHousing'),'INSUFFICIENT_PLAY_CREDITS',snap(unfunded.p));check(unfunded.p);
 ok(run('requestHousing',{workerId:a,type:'market'}));
 let before=snap(p);const denied=run('leaseHousing',{workerId:a});
 refused(p,denied,'INSUFFICIENT_PLAY_CREDITS',before);
 q.onboard(a);q.job('workShift',a,{day:1});q.job('resign',a);
 assert.strictEqual(p.execute(denied.command),denied);
 const stay=ok(run('leaseHousing',{workerId:a}));assert.equal(stay.housing.noProjectedIncome,true);
 assert.equal(stay.housing.rentSharePercent,null);assert.equal(snap(p).housing.currentBurdenedStays,1);
 assert.equal(snap(p).balances['labor:'+a],80);check(p);
});
test('withdrawal and logical day advance preserve lifetime rent, no auto-renewal or backwards rent',()=>{
 const q=scenario('housing-days'),{p,run}=q;q.onboard(a);q.job('workShift',a,{day:1});
 refused(p,run('openHousingDay',{day:2}),'HOUSING_DAY_NOT_NEXT');
 ok(run('openHousingDay',{day:1}));ok(run('requestHousing',{workerId:a,type:'market'}));
 refused(p,run('requestHousing',{workerId:a,type:'affordable'}),'HOUSING_REQUEST_PENDING');
 ok(run('withdrawHousing',{workerId:a}));refused(p,run('leaseHousing',{workerId:a}),'NO_HOUSING_REQUEST');
 ok(run('requestHousing',{workerId:a,type:'affordable'}));const r=ok(run('leaseHousing',{workerId:a}));
 refused(p,run('withdrawHousing',{workerId:a}),'ALREADY_HOUSED_TODAY');
 ok(run('openHousingDay',{day:2}));assert.equal(snap(p).housing.byType.affordable.vacant,1);
 assert.equal(snap(p).housing.rentCollected,40);assert.strictEqual(p.execute(r.command),r);
 assert.equal(snap(p).housing.byType.affordable.occupied,0);
 refused(p,run('openHousingDay',{day:1}),'HOUSING_DAY_NOT_NEXT');check(p);
});
test('development is bounded, funded by operator receipts and exactly reconciled',()=>{
 const q=scenario('housing-develop'),{p,run}=q;twoWorkers(q);
 const seed=ok(run('capitalizeHousing'));assert.strictEqual(p.execute(seed.command),seed);
 refused(p,run('capitalizeHousing'),'HOUSING_ALREADY_CAPITALIZED');
 ok(run('developHousing'));
 for(let day=1;day<=3;day++){
  if(day>1){q.job('workShift',a,{day});q.job('workShift',b,{day});}
  ok(run('openHousingDay',{day}));
  for(const workerId of [a,b]){
   ok(run('requestHousing',{workerId,type:'affordable'}));ok(run('leaseHousing',{workerId}));
  }
  check(p);
 }
 ok(run('developHousing'));assert.equal(snap(p).housing.operatorBalance,40);
 refused(p,run('developHousing'),'DEVELOPMENT_LIMIT');assert.equal(snap(p).housing.byType.affordable.stock,3);check(p);
});
test('strict schema and immutable receipts reject arbitrary parcels, price overrides and key reuse',()=>{
 const {p,run}=scenario('housing-schema');
 for(const malformed of [
  {id:'bad',kind:'requestHousing',workerId:'real-user',type:'market'},
  {id:'bad',kind:'requestHousing',workerId:a,type:'__proto__'},
  {id:'bad',kind:'leaseHousing',workerId:a,rent:0},
  {id:'bad',kind:'developHousing',parcelId:'real-parcel'},
  {id:'bad',kind:'capitalizeHousing',amount:99999},
  {id:'bad',kind:'openHousingDay',day:366}
 ])assert.throws(()=>p.execute(malformed),TypeError);
 assert.equal(snap(p).commandCount,0);
 const r=ok(run('openHousingDay',{day:1}));assert.ok(Object.isFrozen(r.housing));
 assert.throws(()=>p.execute({...r.command,day:2}),/Idempotency/);
 assert.ok(Object.isFrozen(snap(p).housing.byType.affordable));check(p);
});
test('365-day bounded occupancy and cash oracle with mixed commands, retries, refused days and replay',()=>{
 const q=scenario('housing-oracle'),{p,run}=q;twoWorkers(q);ok(run('capitalizeHousing'));ok(run('developHousing'));
 let seed=777, rent=0, cash=200, built=1;const paid=Object.fromEntries(WORKER_IDS.map(i=>[i,0]));
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24);
 const seen=[];
 for(let day=1;day<=365;day++){
  if(day<=12&&day>1){q.job('workShift',a,{day});q.job('workShift',b,{day});}
  ok(run('openHousingDay',{day}));const remaining={affordable:1+built,market:1};
  for(const workerId of WORKER_IDS){
   const type=random()%2?'market':'affordable', price=type==='market'?70:40;
   const balance=snap(p).workforce.workers[workerId].wagesEarned-paid[workerId];
   ok(run('requestHousing',{workerId,type}));
   const expected=remaining[type]===0?'NO_HOUSING_VACANCY':balance<price?'INSUFFICIENT_PLAY_CREDITS':null;
   const r=run('leaseHousing',{workerId});seen.push(r);
   if(expected)refused(p,r,expected);
   else{ok(r);remaining[type]--;paid[workerId]+=price;rent+=price;cash+=price;}
   assert.strictEqual(p.execute(r.command),r);
  }
  if(built<2&&cash>=400){ok(run('developHousing'));built++;cash-=400;}
  const h=snap(p).housing;
  assert.equal(h.rentCollected,rent);assert.equal(h.operatorBalance,cash);assert.deepEqual(h.rentByWorker,paid);
  assert.equal(h.developmentCount,built);check(p);
 }
 assert.ok(seen.some(r=>r.status==='refused'));assert.ok(seen.some(r=>r.status==='committed'));
 assert.deepEqual(EconomyPilot.replay(p.exportReplay(),'housing-oracle').snapshot(),snap(p));
 assert.equal(snap(p).housing.day,365);
});
