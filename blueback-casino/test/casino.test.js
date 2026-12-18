'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const E=require('../src/casino-engine.js');const EZ=require('../src/ezmerelda.js');
const RTP_LABELS=require('../src/rtp.generated.js');
const crypto=require('node:crypto');

test('five variations, weights sum to 100 each',()=>{
  assert.equal(E.PROFILE_IDS.length,5);
  for(const id of E.PROFILE_IDS){
    const p=E.PROFILES[id];
    assert.equal(p.symbols.reduce((a,s)=>a+s.weight,0),100,id);
    assert.ok(p.symbols.some(s=>s.id==='WILD')&&p.symbols.some(s=>s.id==='SCATTER'));
  }
});
test('classify: partial return is a net loss',()=>{
  assert.equal(E.classify(5,10),'PARTIAL_RETURN');
  assert.equal(E.classify(10,10),'PUSH');assert.equal(E.classify(11,10),'WIN');
});
test('bonus locks machine and bet; switch during bonus refused',()=>{
  let s=E.createSession({startBalance:1000,lossLimit:900});
  let calls=0;const scatterRng=()=>{calls++;return calls%5===1?97:0};
  const first=E.spin(s,'sevens',10,scatterRng);s=first.session;
  assert.equal(s.state,'BONUS');
  assert.throws(()=>E.spin(s,'fruit',10,E.seededRng(1)),/finish the bonus/);
  const b=E.spin(s,'sevens',100,E.seededRng(3));
  assert.equal(b.result.cost,0);assert.equal(b.result.bet,10);
  assert.equal(b.result.multiplier,3);assert.equal(b.result.freeSpinsAwarded,0);
});
test('invalid input throws, session never mutated',()=>{
  const s=E.createSession({startBalance:1000,lossLimit:500});
  assert.throws(()=>E.spin(s,'nope',10,E.seededRng(1)),/unknown machine/);
  assert.throws(()=>E.spin(s,'sevens',15,E.seededRng(1)),/bet must be/);
  assert.equal(s.balance,1000);assert.ok(Object.isFrozen(s));
});
test('invariant audit reconciles, flags partial evidence, empty session pending',()=>{
  const empty=E.invariantAudit(E.createSession({}));
  assert.equal(empty.started,false);
  assert.equal(empty.checks.find(c=>/evidence chain/.test(c.name)).pending,true);
  let s=E.createSession({startBalance:100000,lossLimit:100000,timeLimitMin:100000});
  const rng=E.seededRng(5);
  for(let i=0;i<200;i++)s=E.spin(s,s.lockedMachine||E.PROFILE_IDS[i%5],10,rng).session;
  const a=E.invariantAudit(s);
  assert.equal(a.allOk,true);assert.match(a.note,/Partial evidence/);
  assert.equal(s.balance,s.startBalance-s.totalWagered+s.totalReturned);
});
test('Ezmerelda guardrails: no due/hot/chase language anywhere',()=>{
  for(const pool of Object.values(EZ.LINES))for(const line of pool)
    assert.ok(EZ.isSafeLine(line),line);
  assert.equal(EZ.isSafeLine("You're due for a win, one more spin!"),false);
  assert.equal(EZ.isSafeLine('This machine is hot, raise your bet'),false);
});
test('Ezmerelda rate cap: 1 per 10s, 200 per day',()=>{
  let st=null;const t0=Date.UTC(2026,11,18,12,0,0);
  assert.ok(EZ.canCall(st,t0));st=EZ.recordCall(st,t0);
  assert.equal(EZ.canCall(st,t0+5000),false);
  assert.ok(EZ.canCall(st,t0+10001));
  for(let i=0;i<199;i++)st=EZ.recordCall(st,t0+20000+i*10001);
  assert.equal(EZ.canCall(st,t0+3000000),false);
});
test('guardrails block audit bypass strings, honest lines still pass',()=>{
  const banned=['Double your bet','Double your bet, friend.','Increase your wager now',
    'Increase your wager now.','Do not stop now, the jackpot is coming',
    'Next spin pays','Next spin pays, I feel it.','Bet it all','Bet it all.',
    "Don't stop now",'Keep going, you are on a streak','This machine is ready to pay',
    'Go all in','Chase those losses','Guaranteed win coming','You will win the next one',
    'Raise the stake a little','One more spin and it pays','Your luck is turning'];
  for(const line of banned)assert.equal(EZ.isSafeLine(line),false,line);
  const honest=['That returned less than the bet, so we call it what it is: a net loss.',
    'Each spin is independent — nothing is building up.',
    'Your limits, your call — continuing is a choice, not a pull.',
    'Big return. The ledger and I both saw it.','Session closed and summarized.'];
  for(const line of honest)assert.ok(EZ.isSafeLine(line),line);
});
test('SHA-256 chain: vectors, verify, tamper detection, bonus export fields',()=>{
  for(const s of ['','abc','blueback-casino:genesis:v1','x'.repeat(200)])
    assert.equal(E.sha256Hex(s),crypto.createHash('sha256').update(s,'utf8').digest('hex'));
  let s=E.createSession({startBalance:1000,lossLimit:900});
  let calls=0;const scatterRng=()=>{calls++;return calls%5===1?97:0};
  const recs=[];const push=o=>{const r=o.result;recs.push({n:r.seq,machine:r.profileId,
    bet:r.bet,cost:r.cost,payout:r.payout,balanceAfter:r.balanceAfter,grid:r.grid,
    prevHash:r.prevHash,hash:r.logHash});};
  let o=E.spin(s,'sevens',10,scatterRng);s=o.session;push(o);
  assert.equal(s.state,'BONUS');
  o=E.spin(s,'sevens',10,E.seededRng(3));s=o.session;push(o);
  assert.equal(recs[1].cost,0);assert.equal(recs[1].bet,10); /* bonus: bet!=cost */
  const v=E.verifyChain(recs);
  assert.equal(v.ok,true);assert.equal(v.checked,2);assert.equal(v.head,s.logHash);
  const tampered=recs.map(r=>({...r}));tampered[1].payout+=100;
  assert.equal(E.verifyChain(tampered).ok,false);
  assert.equal(E.verifyChain(tampered).firstBad,1);
  assert.equal(E.verifyChain([]).ok,true);
});
test('endpoint validation: scheme, credentials, loopback warning',()=>{
  assert.equal(EZ.validateEndpoint('ftp://x').ok,false);
  assert.equal(EZ.validateEndpoint('not a url').ok,false);
  assert.equal(EZ.validateEndpoint('http://user:pass@localhost:11434').ok,false);
  const local=EZ.validateEndpoint('http://localhost:11434/');
  assert.ok(local.ok&&local.loopback&&local.warning===null);
  assert.equal(local.url,'http://localhost:11434');
  const lan=EZ.validateEndpoint('http://192.168.1.50:11434');
  assert.ok(lan.ok&&!lan.loopback&&/Non-loopback/.test(lan.warning));
});
test('Ollama connector: unreachable resolves not-ok, never fakes',async()=>{
  EZ.setRateState(null);
  const r=await EZ.testOllama('http://localhost:9',()=>Promise.reject(new Error('down')));
  assert.equal(r.ok,false);assert.deepEqual(r.models,[]);
  EZ.setRateState(null);
  const line=await EZ.ollamaLine('http://localhost:11434','m','win','',()=>Promise.resolve({
    ok:true,json:async()=>({response:"You're due, keep spinning!"})}));
  assert.equal(line,null); /* unsafe generated line rejected */
});
test('rate cap enforced inside ollamaLine and testOllama, abort signal passed',async()=>{
  let fetches=0,seenSignal=null;
  const fetchFn=(url,opts)=>{fetches++;seenSignal=opts&&opts.signal;
    return Promise.resolve({ok:true,json:async()=>({response:'Paid and counted.',models:[]})});};
  const t0=Date.UTC(2026,11,18,12,0,0);
  EZ.setRateState(null);
  assert.equal(await EZ.ollamaLine('http://localhost:11434','m','win','',fetchFn,t0),
    'Paid and counted.');
  assert.ok(seenSignal&&typeof seenSignal.addEventListener==='function');
  /* second call inside 10s: capped, no fetch */
  assert.equal(await EZ.ollamaLine('http://localhost:11434','m','win','',fetchFn,t0+5000),null);
  const capped=await EZ.testOllama('http://localhost:11434',fetchFn,t0+6000);
  assert.equal(capped.ok,false);assert.match(capped.error,/rate-capped/);
  assert.equal(fetches,1);
  /* daily cap */
  EZ.setRateState({day:'2026-12-18',count:200,lastCallMs:t0-60000});
  assert.equal(await EZ.ollamaLine('http://localhost:11434','m','win','',fetchFn,t0),null);
  assert.equal(fetches,1);
  EZ.setRateState(null);
});
for(const id of E.PROFILE_IDS){
  test(`simulation ${id}: RTP in published band (120k paid spins)`,()=>{
    let s=E.createSession({startBalance:1e9,lossLimit:1e9,timeLimitMin:1e9});
    const rng=E.seededRng(1234);let paid=0,hits=0;
    while(paid<120000){const was=s.freeSpinsRemaining>0;
      const o=E.spin(s,id,10,rng);s=o.session;
      if(!was){paid++;if(o.result.payout>0)hits++;}}
    const rtp=s.totalReturned/s.totalWagered;
    console.log(id,'RTP',(rtp*100).toFixed(2)+'%','label',RTP_LABELS[id].label,
      'hit',(hits/paid*100).toFixed(1)+'%');
    assert.ok(Math.abs(rtp-RTP_LABELS[id].rtp)<=0.01,
      `${id} RTP ${rtp} vs published ${RTP_LABELS[id].rtp} (regenerate: node tools/sim-rtp.mjs)`);
  });
}
