import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Wallet,GAME_IDS,verifyRound,commitment,roll,treasuryPreview,verifyFixtureSignature} from './wallet.mjs';
import {createHandler} from './http.mjs';
const ctx={trusted:true,accountId:'player1',country:'US',state:'MO'};
const open=opts=>new Wallet({mode:'DEMO_ONLY',allowedTestStates:['MO'],...opts});
function setup(t){const w=open();t.after(()=>w.close());w.provisionFixture('player1','MO',true);w.provisionFixture('player2','MO',false);return w;}
test('non-demo mode is rejected; default jurisdiction config denies',t=>{
 assert.throws(()=>new Wallet({mode:'LIVE'}));
 const w=open({allowedTestStates:[]});t.after(()=>w.close());w.provisionFixture('player1','MO');
 assert.throws(()=>w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL'),{code:403});
});
test('all game identifiers share a single balance; no game-specific duplications',t=>{
 const w=setup(t);w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_LARGE');
 for(const [i,gameId] of GAME_IDS.entries()) w.bet('player1',ctx,'game-event-'+i,{gameId,currency:'GC',stake:1,targetUnder:5000});
 assert.equal(w.seed('player1').nonce,GAME_IDS.length);assert(w.reconcile('player1'));assert.equal(w.balance('player2').GC,0);
});
test('currency buckets, idempotency payload conflict and duplicate event',t=>{
 const w=setup(t);
 const first=w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL');
 assert.deepEqual(w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL'),first);
 assert.deepEqual(w.fixtureCredit('player1',ctx,'request-key2','event1','DEMO_SMALL'),first);
 assert.throws(()=>w.fixtureCredit('player1',ctx,'request-key','event2','DEMO_SMALL'),{code:409});
 assert.throws(()=>w.fixtureCredit('player2',{...ctx,accountId:'player2'},'request-player2','event1','DEMO_SMALL'),{code:409});
 assert.deepEqual(w.balance('player1'),{GC:1000,SC_UNPLAYED:100,SC_CLEARED_DEMO:0,redeemable:false});
});
test('fake AMOE cannot double-credit same fixture request',t=>{
 const w=setup(t);w.amoeFixture('player1',ctx,'amoe-key1','amoe1');w.amoeFixture('player1',ctx,'amoe-key2','amoe1');assert.equal(w.balance('player1').SC_UNPLAYED,100);
});
test('one-time play deduction, replay exactly once, account reconciliation',t=>{
 const w=setup(t);w.amoeFixture('player1',ctx,'amoe-key1','amoe1');const req={gameId:'dice-demo',currency:'SC_DEMO',stake:80,targetUnder:5000};
 const r=w.bet('player1',ctx,'bet-key-1',req);assert.deepEqual(w.bet('player1',ctx,'bet-key-1',req),r);
 assert.equal(w.balance('player1').SC_UNPLAYED,20);assert.equal(w.balance('player1').SC_CLEARED_DEMO,r.payout);assert(w.reconcile('player1'));
 assert.throws(()=>w.bet('player1',ctx,'bet-key-2',{...req,stake:0}),{code:400});
});
test('commit-before-round, reveal only after rotate, historical proof verifies',t=>{
 const w=setup(t);w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL');const before=w.seed('player1');
 assert(!Object.hasOwn(before,'server_seed'));assert.throws(()=>w.revealed('player1',1),{code:404});
 const r=w.bet('player1',ctx,'bet-key-1',{gameId:'dice-demo',currency:'GC',stake:10,targetUnder:5000});
 const rotated=w.rotate('player1',ctx,'rotate-key','client-seed-new');
 assert.deepEqual(w.rotate('player1',ctx,'rotate-key','client-seed-new'),rotated);
 assert.equal(commitment(rotated.previous.server_seed),before.server_seed_hash);assert(verifyRound(r,rotated.previous.server_seed));assert(!verifyRound({...r,result:(r.result+1)%10000},rotated.previous.server_seed));assert(!verifyRound({...r,payout:r.payout+1},rotated.previous.server_seed));assert.equal(w.seed('player1').nonce,0);assert.equal(w.seed('player1').epoch,2);assert.throws(()=>w.revealed('player1',2),{code:404});
});
test('deterministic, domain-separated RNG in range',()=>{
 const a=roll('ab'.repeat(32),'client-seed','dice-demo',1,1);
 assert.deepEqual(a,roll('ab'.repeat(32),'client-seed','dice-demo',1,1));
 assert.notEqual(a.proof,roll('ab'.repeat(32),'client-seed','chess',1,1).proof);
 assert(a.result>=0&&a.result<10000);
});
test('mismatch, unknown and untrusted geo fail before all mutations',t=>{
 const w=setup(t);for(const c of [{...ctx,state:'NY'},{...ctx,state:''},{...ctx,trusted:false},{...ctx,country:'CA'},{...ctx,accountId:'player2'}]){
  assert.throws(()=>w.fixtureCredit('player1',c,'request-key','event1','DEMO_SMALL'),{code:403});
  assert.throws(()=>w.amoeFixture('player1',c,'amoe-key1','amoe1'),{code:403});
  assert.throws(()=>w.redeem('player1',c,'redeem-key1',10),{code:403});
 }
 assert.equal(w.balance('player1').SC_UNPLAYED,0);
});
test('redemption remains off even for verified fixture; no wallet transaction',t=>{
 const w=setup(t);assert.throws(()=>w.redeem('player1',ctx,'redeem-key1',10),{code:403});assert.throws(()=>w.redeem('player2',{...ctx,accountId:'player2'},'redeem-key1',10),{code:403});assert(w.reconcile('player1'));
});
test('append-only tables and rollback on failure',t=>{
 const w=setup(t);w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL');
 assert.throws(()=>w.db.exec('UPDATE ledger SET delta=0'));assert.throws(()=>w.db.exec('DELETE FROM ledger'));
 assert.throws(()=>w.tx(()=>{w.change('player1','GC',-900,'TEST','ref');w.change('player1','GC',-900,'TEST2','ref');}));
 assert.equal(w.balance('player1').GC,1000);assert(w.reconcile('player1'));
});
test('persistent database survives reopen',()=>{
 const dir=mkdtempSync(join(tmpdir(),'bb-wallet-'));try{const filename=join(dir,'wallet.sqlite');let w=open({filename});w.provisionFixture('player1','MO');w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL');w.close();w=open({filename});assert.equal(w.balance('player1').GC,1000);assert(w.reconcile('player1'));w.close();}finally{rmSync(dir,{recursive:true,force:true})}
});
test('signature validation: malformed length, wrong, stale, modified body',()=>{
 const secret='s'.repeat(32),raw=Buffer.from('{"eventId":"a"}'),ts=String(Date.now());
 const sign=createHmac('sha256',secret).update(ts+'.').update(raw).digest('hex');
 assert(verifyFixtureSignature(secret,raw,ts,sign));assert(!verifyFixtureSignature(secret,raw,ts,'abc'));assert(!verifyFixtureSignature(secret,raw,ts,'0'.repeat(64)));assert(!verifyFixtureSignature(secret,raw,ts,sign,Number(ts)+300001));assert(!verifyFixtureSignature(secret,Buffer.from('x'),ts,sign));
});
test('HTTP ignores spoofed edge headers and rejects body userId, bad or missing signature, idempotency absence',async t=>{
 const w=setup(t),secret='s'.repeat(32);let authenticated=null;
 const h=createHandler({wallet:w,authenticate:async()=>authenticated,authorizeAmOE:async()=>false,fixtureSecret:secret});
 const post=(path,body,headers={})=>h(new Request('https://staging.test'+path,{method:'POST',headers,body:JSON.stringify(body)}));
 assert.equal((await post('/api/sweepstakes/bet',{}, {'x-edge-state':'MO'})).status,401);
 authenticated={...ctx,state:'NY'};
 assert.equal((await post('/api/fair/rotate',{clientSeed:'client-seed-new'},{'Idempotency-Key':'rotate-key','x-edge-state':'MO'})).status,403);
 authenticated=ctx;
 assert.equal((await post('/api/fair/rotate',{clientSeed:'client-seed-new'})).status,400);
 assert.equal((await post('/api/fair/rotate',{clientSeed:'client-seed-new',userId:'player2'},{'Idempotency-Key':'rotate-key'})).status,400);
 assert.equal((await post('/api/sweepstakes/purchase-gc',{eventId:'event1',packageId:'DEMO_SMALL'},{'Idempotency-Key':'purchase-key','x-fixture-signature':'bad'})).status,401);
 const payload={eventId:'event1',packageId:'DEMO_SMALL'},ts=String(Date.now()),sig=createHmac('sha256',secret).update(ts+'.').update(JSON.stringify(payload)).digest('hex');
 const headers={'Idempotency-Key':'purchase-key','x-fixture-timestamp':ts,'x-fixture-signature':sig};assert.equal((await post('/api/sweepstakes/purchase-gc',payload,headers)).status,200);
 assert.equal((await post('/api/sweepstakes/purchase-gc',payload,headers)).status,200);assert.equal(w.balance('player1').GC,1000);
 assert.equal((await post('/api/sweepstakes/amoe',{requestId:'test'},{'Idempotency-Key':'amoe-key1'})).status,403);
 assert.equal((await post('/api/sweepstakes/redeem',{amountUnits:100},{'Idempotency-Key':'redeem-key1'})).status,403);
});
test('treasury preview protects liabilities and never enables transfers',()=>{
 const base={confirmedReceipts:1000,reservedPrizes:300,pendingRedemptions:100,refunds:50,taxes:50,fees:100,otherLiabilities:100};
 assert.deepEqual(treasuryPreview(base),{mode:'PREVIEW_ONLY',availableToCompany:300,reserveShortfall:0,transferEnabled:false});
 assert.equal(treasuryPreview({...base,confirmedReceipts:500}).reserveShortfall,200);
});
test('retired seed history includes final nonce; optional client seed and account isolation',t=>{
 const w=setup(t);w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL');
 w.bet('player1',ctx,'bet-key-1',{gameId:'dice-demo',currency:'GC',stake:10,targetUnder:5000});
 const old=w.seed('player1');const rotated=w.rotate('player1',ctx,'rotate-key');
 assert.equal(rotated.current.client_seed,old.client_seed);
 const view=w.seedView('player1');assert.equal(view.history.length,1);assert.equal(view.history[0].final_nonce,1);assert.equal(view.history[0].epoch,1);
 assert.equal(view.history[0].revealed_server_seed,rotated.previous.server_seed);
 assert(!Object.hasOwn(view.active,'server_seed'));assert.equal(w.seedView('player2').history.length,0);
});
test('independent Web Crypto verifier exactly matches server; tampered result and hash fail',async t=>{
 const {verifyDemoRound}=await import('./browser-verifier.mjs');
 const w=setup(t);w.fixtureCredit('player1',ctx,'request-key','event1','DEMO_SMALL');
 const r=w.bet('player1',ctx,'bet-key-1',{gameId:'dice-demo',currency:'GC',stake:10,targetUnder:5000});
 const seed=w.rotate('player1',ctx,'rotate-key').previous.server_seed;
 const input={serverSeed:seed,expectedHash:r.server_seed_hash,clientSeed:r.client_seed,gameId:r.game_id,epoch:r.epoch,nonce:r.nonce,targetUnder:r.target_under,stake:r.stake,expectedResult:r.result,expectedProof:r.proof,expectedPayout:r.payout};
 const v=await verifyDemoRound(input);assert(v.hashMatches&&v.outcomeMatches&&v.proofMatches&&v.payoutMatches);
 const bad=await verifyDemoRound({...input,expectedHash:'0'.repeat(64),expectedResult:(r.result+1)%10000});assert(!bad.hashMatches&&!bad.outcomeMatches);
});
