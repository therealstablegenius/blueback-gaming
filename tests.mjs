import test from 'node:test';
import assert from 'node:assert/strict';
import {RULES,MATH,spin,evaluate,bestLine,freshSeed,sha256,fromHex} from './src/slot-engine.ts';
import {MachineCore} from './src/machine.ts';
import {openStore,localServer} from './local.mjs';
import {checkoutIntent,createApprovedCheckout} from './peer-checkout.mjs';
const testSeed='a'.repeat(64),client='b'.repeat(64);
test('three game formats, reel weights and exact math',()=>{
 assert.equal(RULES.classic.cols,3);assert.equal(RULES.single.lines.length,1);assert.equal(RULES.five.lines.length,5);
 assert.equal(RULES.five.reelStrips[0].length,64);assert.equal(MATH.five.denominator,'1073741824');
 assert.equal(MATH.five.numerator,'718652096');assert.equal(MATH.classic.numerator,'181101');
 for(const r of Object.values(RULES))for(const strip of r.reelStrips)for(const s of r.symbols)assert.equal(strip.filter(x=>x===s.id).length,s.weight);
});
test('classic 10x only when all 3 special symbols align',()=>{
 const all=evaluate('classic',[['TENX7'],['TENX7'],['TENX7']],2);assert.equal(all.totalWin,500);assert.equal(all.bonusTriggered,true);
 assert.equal(evaluate('classic',[['TENX7'],['SEVEN'],['TENX7']],2).totalWin,0);
 assert.equal(evaluate('classic',[['SEVEN'],['SEVEN'],['SEVEN']],2).totalWin,50);
 assert.equal(bestLine('five',['WILD','WILD','WILD','CHERRY','BELL']).multiplier,35);
});
test('HMAC outcomes deterministic and seed commitment correct',async()=>{
 for(const mode of ['classic','single','five']){const a=await spin(mode,testSeed,client,1,2),b=await spin(mode,testSeed,client,1,2);assert.deepEqual(a,b);assert.equal(a.proof.serverSeedHash,await sha256(fromHex(testSeed)));assert.equal(a.grid.length,RULES[mode].cols);}
});
test('Peer hosted checkout validates an authorized intent, live disabled by default',async()=>{
 const rec={id:'deposit_test_123',state:'AUTHORIZED_DEPOSIT',verifiedCustomer:true,amountCents:1025},cfg={merchantWallet:'0x1111111111111111111111111111111111111111',successUrl:'https://example.test/success',cancelUrl:'https://example.test/cancel'};
 assert.equal(checkoutIntent(rec,cfg).requestedFiatAmount,'10.25');assert.equal(checkoutIntent(rec,cfg).idempotencyKey,rec.id);
 await assert.rejects(()=>createApprovedCheckout(rec,cfg,{}),/disabled/);
});
test('full authenticated machine flow and accounting',async()=>{
 const adminKey='test-only-administrator-secret-1234567890';const store=openStore(),core=new MachineCore(store,adminKey),server=localServer(core);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const home=await fetch(base+'/');assert.ok(home.ok);assert.match(await home.text(),/AXIOM VLT/);
  assert.equal((await fetch(base+'/balance')).status,401);
  assert.equal((await fetch(base+'/demo/session',{method:'POST'})).status,403);
  const session=await fetch(base+'/demo/session',{method:'POST',headers:{Origin:base}});const cookie=session.headers.get('set-cookie').split(';')[0];const account=(await session.json()).account;
  const call=async(method,path,data,key,over={})=>{const headers={Origin:base,Cookie:cookie,...over};if(data!==undefined)headers['Content-Type']='application/json';if(key)headers['Idempotency-Key']=key;const r=await fetch(base+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json()};};
  assert.equal((await call('GET','/balance')).data.availableCredits,1000);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1000},'add-credit-test-123')).data.availableCredits,2000);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1000},'add-credit-test-123')).data.availableCredits,2000);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1001},'add-credit-test-123')).status,409);
  assert.equal((await call('POST','/demo/deposit',{amountCredits:1000},'cross-origin-123456',{Origin:'https://evil.test'})).status,403);
  let wager=0,paid=0;
  for(const mode of ['classic','single','five']){
   const c=(await call('POST','/fairness/commitment',{mode})).data;assert.equal(c.serverSeed,undefined);
   assert.equal((await call('POST','/fairness/commitment',{mode})).data.commitmentId,c.commitmentId);
   const data={mode,betPerLine:2,clientSeed:freshSeed(),commitmentId:c.commitmentId};
   const key='spin-valid-'+mode+'-123456';const [a,b]=await Promise.all([call('POST','/spin',data,key),call('POST','/spin',data,key)]);
   assert.equal(a.status,200);assert.deepEqual(a.data,b.data);assert.equal(a.data.proof.serverSeedHash,c.serverSeedHash);assert.equal(a.data.proof.rulesHash,c.rulesHash);
   const v=await spin(mode,a.data.proof.serverSeed,data.clientSeed,c.nonce,2);assert.deepEqual(v.grid,a.data.grid);assert.equal(v.totalWin,a.data.totalWin);
   assert.equal((await call('POST','/spin',data,key+'-new')).status,409);wager+=a.data.totalBet;paid+=a.data.totalWin;
  }
  const f=(await call('GET','/machine-math')).data;assert.equal(f.wageredHundredths,wager*100);assert.equal(f.operationalHundredths,wager*8);assert.equal(f.progressiveHundredths,0);assert.equal(f.paidHundredths,paid*100);
  assert.equal(f.prizeHundredths,500000+wager*92-paid*100);
  const before=(await call('GET','/balance')).data.availableCredits;
  const p=await call('POST','/request-payout',{amountCredits:500},'withdrawal-test-123');assert.equal(p.status,202);assert.equal(p.data.realMoneyTransferred,false);
  assert.equal((await call('GET','/balance')).data.reservedCredits,500);
  assert.equal((await call('POST','/request-payout',{amountCredits:500},'withdrawal-test-123')).data.payoutId,p.data.payoutId);
  store.exec('UPDATE payouts SET created=? WHERE id=?',[Math.floor(Date.now()/1000)-10][0],p.data.payoutId);core.settleDue();
  assert.equal((await call('GET','/balance')).data.reservedCredits,0);assert.equal((await call('GET','/balance')).data.availableCredits,before-500);
  assert.equal((await call('GET','/payouts')).data.payouts[0].status,'SIMULATED_SETTLED');
  assert.equal((await call('POST','/deposit',{})).status,503);assert.equal((await call('POST','/webhook',{})).status,503);
  assert.equal(core.audit(),true);assert.throws(()=>store.exec('DELETE FROM ledger'),/append only/);
  assert.equal((await call('GET','/api/admin/audit')).status,401);
  const admin={'X-Admin-Key':adminKey};assert.equal((await call('GET','/api/admin/audit',undefined,undefined,admin)).data.auditPassed,true);
  const sw=await call('POST','/api/admin/sweep-rake',{amountHundredths:8},'operator-sweep-123456',admin);
  assert.equal(sw.status,200);assert.equal(sw.data.realMoneyTransferred,false);assert.deepEqual((await call('POST','/api/admin/sweep-rake',{amountHundredths:8},'operator-sweep-123456',admin)).data,sw.data);
  assert.equal((await call('GET','/machine-math')).data.operationalHundredths,f.operationalHundredths-8);
  assert.equal((await call('GET','/machine-math')).data.prizeHundredths,f.prizeHundredths);assert.equal(core.audit(),true);
  const noFunds=(await call('POST','/fairness/commitment',{mode:'five'})).data;
  const prior=store.exec('SELECT prize FROM machine_funds WHERE id=1')[0].prize;
  store.exec('UPDATE machine_funds SET prize=0 WHERE id=1');
  const rejected=await call('POST','/spin',{mode:'five',betPerLine:20,clientSeed:freshSeed(),commitmentId:noFunds.commitmentId},'reserve-check-123456');assert.equal(rejected.status,409);
  assert.equal(store.exec('SELECT used FROM commitments WHERE id=?',noFunds.commitmentId)[0].used,0);
  store.exec('UPDATE machine_funds SET prize=? WHERE id=1',prior);assert.equal(core.audit(),true);
  assert.ok(account.startsWith('player-'));
 }finally{await new Promise(r=>server.close(r));store.db.close();}
});
