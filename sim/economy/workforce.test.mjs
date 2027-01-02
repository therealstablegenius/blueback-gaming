import test from 'node:test';
import assert from 'node:assert/strict';
import { EconomyPilot, PRODUCT } from './pilot.mjs';
import { JOBS, WORKER_IDS } from './workforce.mjs';
const [a,b,c]=WORKER_IDS;
const call=(p,id,kind,workerId,fields={})=>p.execute({id,kind,workerId,...fields});
const apply=(p,id,workerId,role)=>call(p,id,'applyJob',workerId,{role});
const hire=(p,id,workerId,role)=>call(p,id,'hire',workerId,{role});
const train=(p,id,workerId,training)=>call(p,id,'completeTraining',workerId,{training});
const shift=(p,id,workerId,day)=>call(p,id,'workShift',workerId,{day});
const ok=r=>assert.equal(r.status,'committed',JSON.stringify(r));
const refuse=(r,reason)=>{assert.equal(r.status,'refused');assert.equal(r.reason,reason);assert.deepEqual(r.entries,[]);assert.deepEqual(r.goods,[]);assert.equal(r.employment,undefined);};
const profile=(p,id)=>p.snapshot().workforce.workers[id];
function sameState(p,prior){const {commandCount,...s}=p.snapshot(),{commandCount:_,...old}=prior;assert.deepEqual(s,old);}
function conserved(p) {
  const s=p.snapshot();
  assert.equal(s.totalCredits,22000); assert.equal(s.totalUnits,100); assert.equal(s.budgetReconciliation,0);
  assert.equal(Object.values(s.balances).reduce((x,y)=>x+y,0),22000);
  for(const v of [...Object.values(s.balances),...Object.values(s.stock)]) assert.ok(Number.isSafeInteger(v)&&v>=0);
  assert.equal(s.workforce.wagesPaid,WORKER_IDS.reduce((n,id)=>n+(s.balances['labor:'+id]??0),0));
  for(const [role,r] of Object.entries(s.workforce.roles)){
    assert.equal(r.filled,Object.values(s.workforce.workers).filter(x=>x.job===role).length);
    assert.equal(r.filled+r.vacant,JOBS[role].capacity);
    assert.ok(r.vacant>=0);
  }
}
function onboard(p,worker=a,prefix='a') {
  ok(apply(p,prefix+'-apply',worker,'clerk'));ok(hire(p,prefix+'-hire',worker,'clerk'));
}
function stock(p,n=1) {
 for(const kind of ['procure','produce','wholesale','restock']) ok(p.execute({id:'stock-'+kind,kind,quantity:n}));
}
test('initial vacancies and unemployment are scenario fixtures, not a competing balance',()=>{
 const p=new EconomyPilot('initial');
 const s=p.snapshot(); assert.equal(s.workforce.unemployed,3);
 assert.deepEqual([s.workforce.roles.clerk.vacant,s.workforce.roles.lead.vacant],[1,1]);
 assert.equal(s.workforce.wagesPaid,0);assert.equal(Object.keys(s.balances).length,7);
 assert.equal(s.realCheckoutEnabled,false);conserved(p);
});
test('no hire without worker application; competing applicants cannot overfill the vacancy',()=>{
 const p=new EconomyPilot('demand');
 refuse(hire(p,'unconsented',a,'clerk'),'NO_APPLICATION');
 ok(apply(p,'a-apply',a,'clerk'));ok(apply(p,'b-apply',b,'clerk'));
 assert.equal(p.snapshot().workforce.roles.clerk.applicants,2);
 ok(hire(p,'a-hire',a,'clerk'));
 const prior=p.snapshot();const denied=hire(p,'b-hire',b,'clerk');
 refuse(denied,'VACANCY_FILLED');sameState(p,prior);
 ok(call(p,'a-resign','resign',a));assert.equal(p.snapshot().workforce.roles.clerk.vacant,1);
 assert.strictEqual(hire(p,'b-hire',b,'clerk'),denied);
 ok(hire(p,'b-new-hire',b,'clerk'));assert.equal(profile(p,b).job,'clerk');
 assert.equal(p.snapshot().workforce.unemployed,2);conserved(p);
});
test('training changes eligibility; applicants may withdraw and must consent again',()=>{
 const p=new EconomyPilot('qualification');
 const denied=apply(p,'unqualified',c,'clerk');refuse(denied,'NOT_QUALIFIED');
 refuse(train(p,'early-lead',c,'retail-lead'),'TRAINING_PREREQUISITE');
 ok(train(p,'basic',c,'retail-basics'));
 assert.strictEqual(apply(p,'unqualified',c,'clerk'),denied);
 ok(apply(p,'fresh',c,'clerk'));ok(call(p,'withdraw','withdrawApplication',c));
 refuse(hire(p,'no-consent',c,'clerk'),'NO_APPLICATION');
 ok(apply(p,'reapply',c,'clerk'));ok(hire(p,'hire',c,'clerk'));
 assert.deepEqual(profile(p,c).qualifications,['retail-basics']);conserved(p);
});
test('qualification and explicit promotion application determine wage grade; one payout per day across promotions',()=>{
 const p=new EconomyPilot('promotion');onboard(p);
 refuse(call(p,'early-promote','promote',a),'NOT_QUALIFIED');
 refuse(train(p,'early-train',a,'retail-lead'),'TRAINING_PREREQUISITE');
 const first=shift(p,'first',a,1);ok(first);
 assert.deepEqual(first.entries,[{from:'retailer',to:'labor:'+a,amount:150,purpose:'fictional_shift_wage'}]);
 assert.equal(first.employment.shopId,PRODUCT.shopId); assert.equal(first.employment.fixtureWorkerId,a);
 ok(train(p,'lead-training',a,'retail-lead'));
 refuse(call(p,'no-application','promote',a),'NO_APPLICATION');
 ok(apply(p,'lead-application',a,'lead'));const prom=call(p,'promotion','promote',a);ok(prom);
 assert.equal(prom.employment.previousJob,'clerk');assert.equal(prom.employment.job,'lead');
 assert.equal(p.snapshot().workforce.roles.clerk.vacant,1);
 refuse(shift(p,'same-day',a,1),'DAY_ALREADY_PAID_OR_PAST');
 const second=shift(p,'second',a,2);ok(second);assert.equal(second.employment.wage,250);
 assert.equal(p.snapshot().balances['labor:'+a],400);assert.equal(p.snapshot().balances.retailer,4600);
 conserved(p);
});
test('promotion cannot overfill lead seat and resign releases it without losing wages',()=>{
 const p=new EconomyPilot('lead-demand');onboard(p);ok(shift(p,'a-day1',a,1));ok(train(p,'a-training',a,'retail-lead'));
 ok(apply(p,'a-lead',a,'lead'));ok(call(p,'a-promote','promote',a));
 onboard(p,b,'b');ok(shift(p,'b-day1',b,1));ok(train(p,'b-training',b,'retail-lead'));ok(apply(p,'b-lead',b,'lead'));
 const prior=p.snapshot();refuse(call(p,'b-denied','promote',b),'VACANCY_FILLED');sameState(p,prior);
 ok(call(p,'a-resign','resign',a));assert.equal(p.snapshot().balances['labor:'+a],150);
 refuse(shift(p,'a-unemployed',a,2),'NO_JOB');ok(call(p,'b-promote','promote',b));conserved(p);
});
test('re-hire does not reset paid day or qualification; new worker cannot backdate a shared day',()=>{
 const p=new EconomyPilot('rehire');onboard(p);ok(shift(p,'a-day3',a,3));ok(call(p,'resign','resign',a));onboard(p,a,'again');
 refuse(shift(p,'a-day3-rehire',a,3),'DAY_ALREADY_PAID_OR_PAST');refuse(shift(p,'a-earlier',a,2),'DAY_ALREADY_PAID_OR_PAST');
 ok(train(p,'a-train',a,'retail-lead'));ok(apply(p,'a-lead',a,'lead'));ok(call(p,'a-promote','promote',a));onboard(p,b,'b');
 refuse(shift(p,'b-earlier',b,2),'STALE_SCENARIO_DAY');ok(shift(p,'b-day3',b,3));
 assert.equal(p.snapshot().workforce.day,3);conserved(p);
});
test('cash-constrained payroll refuses atomically; a fictional sale can fund a new shift intent',()=>{
 const p=new EconomyPilot('cash-shortage');stock(p);onboard(p);
 for(let day=1;day<=32;day++) ok(shift(p,'pay'+day,a,day));
 assert.equal(p.snapshot().balances.retailer,60);
 const prior=p.snapshot(),denied=shift(p,'denied',a,33);refuse(denied,'INSUFFICIENT_PLAY_CREDITS');sameState(p,prior);
 ok(p.execute({id:'sale',kind:'buy',quantity:1}));assert.strictEqual(shift(p,'denied',a,33),denied);
 ok(shift(p,'funded',a,33));
 assert.equal(p.snapshot().balances.retailer,110);assert.equal(p.snapshot().budget.salesTaxCollected,10);
 ok(p.execute({id:'allocation',kind:'spendSanitation',amount:10}));conserved(p);
});
test('wage, transition events and qualifications are immutable and idempotent',()=>{
 const p=new EconomyPilot('idempotent');onboard(p);
 const r=shift(p,'shift',a,1),prior=p.snapshot();ok(r);
 assert.strictEqual(shift(p,'shift',a,1),r);sameState(p,prior);
 assert.throws(()=>shift(p,'shift',a,2),/Idempotency key conflict/);
 assert.throws(()=>apply(p,'shift',b,'clerk'),/Idempotency key conflict/);
 assert.throws(()=>{r.employment.qualifications.push('retail-lead')},TypeError);
 assert.throws(()=>{r.employment.wage=0},TypeError);
 assert.throws(()=>{p.snapshot().workforce.workers[a].job='lead'},TypeError);
 sameState(p,prior);conserved(p);
});
test('strict schema excludes canonical identifiers, client-issued pay rates and real credentials',()=>{
 const p=new EconomyPilot('validation'),prior=p.snapshot();
 for(const bad of [
   {id:'bad',kind:'hire',workerId:0,role:'clerk'},
   {id:'bad',kind:'applyJob',workerId:'__proto__',role:'clerk'},
   {id:'bad',kind:'hire',workerId:a,role:'constructor'},
   {id:'bad',kind:'workShift',workerId:a,day:0},
   {id:'bad',kind:'workShift',workerId:a,day:366},
   {id:'bad',kind:'workShift',workerId:a,day:1,wage:999},
   {id:'bad',kind:'completeTraining',workerId:a,training:'official-degree'},
   {id:'bad',kind:'resign',workerId:b,actor:'other'}
 ]) assert.throws(()=>p.execute(bad),TypeError);
 assert.deepEqual(p.snapshot(),prior);
});
test('old replay format and original sales receipt identity remain valid; mixed jobs and stock replay exactly',()=>{
 const p=new EconomyPilot('record');const initial=p.execute({id:'old-stockout',kind:'buy',quantity:1});
 const old=JSON.parse(JSON.stringify(p.exportReplay()));
 assert.equal(initial.id,'economy:v1:record:old-stockout');assert.equal(initial.employment,undefined);
 assert.deepEqual(EconomyPilot.replay(old,'record').execute(initial.command),initial);
 stock(p);onboard(p);ok(shift(p,'day1',a,1));ok(train(p,'train',a,'retail-lead'));
 ok(apply(p,'lead',a,'lead'));ok(call(p,'promote','promote',a));ok(shift(p,'day2',a,2));
 ok(p.execute({id:'new-sale',kind:'buy',quantity:1}));ok(call(p,'resign','resign',a));
 const replay=EconomyPilot.replay(JSON.parse(JSON.stringify(p.exportReplay())),'record');
 assert.deepEqual(replay.snapshot(),p.snapshot());assert.deepEqual(replay.exportReplay(),p.exportReplay());
 for(const command of p.exportReplay().commands)assert.deepEqual(replay.execute(command),p.execute(command));
 conserved(replay);
});
test('600 mixed deterministic labor/supply/tax commands preserve conservation and vacancies on every step',()=>{
 const p=new EconomyPilot('stress');let seed=230;const rand=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed>>>16)%n;};
 onboard(p);ok(shift(p,'startpay',a,1));stock(p,3);
 const goods=['procure','produce','wholesale','restock','buy','spendSanitation'],jobs=['applyJob','hire','completeTraining','promote','resign','workShift','withdrawApplication'];
 let commits=0,refusals=0,workCommits=0;
 for(let i=0;i<600;i++){
  let cmd={id:'stress-'+i};
  if(rand(2)===0){cmd.kind=goods[rand(goods.length)];cmd[cmd.kind==='spendSanitation'?'amount':'quantity']=1+rand(4);}
  else{cmd.kind=jobs[rand(jobs.length)];cmd.workerId=WORKER_IDS[rand(3)];
   if(['applyJob','hire'].includes(cmd.kind))cmd.role=['clerk','lead'][rand(2)];
   if(cmd.kind==='completeTraining')cmd.training=['retail-basics','retail-lead'][rand(2)];
   if(cmd.kind==='workShift')cmd.day=1+Math.floor(i/5);
  }
  const before=p.snapshot(),r=p.execute(cmd);conserved(p);
  if(r.status==='refused'){refusals++;sameState(p,before);}else{commits++;if(r.employment)workCommits++;}
  const after=p.snapshot();assert.strictEqual(p.execute(cmd),r);assert.deepEqual(p.snapshot(),after);
 }
 assert.ok(commits>0&&refusals>0&&workCommits>0);
 assert.deepEqual(EconomyPilot.replay(JSON.parse(JSON.stringify(p.exportReplay())),'stress').snapshot(),p.snapshot());
});
