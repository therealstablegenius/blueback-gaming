'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const E=require('../src/casino-engine.js');const EZ=require('../src/ezmerelda.js');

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
test('AXIOM0 audit reconciles and flags partial evidence',()=>{
  let s=E.createSession({startBalance:100000,lossLimit:100000,timeLimitMin:100000});
  const rng=E.seededRng(5);
  for(let i=0;i<200;i++)s=E.spin(s,s.lockedMachine||E.PROFILE_IDS[i%5],10,rng).session;
  const a=E.axiomAudit(s);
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
test('Ollama connector: unreachable resolves not-ok, never fakes',async()=>{
  const r=await EZ.testOllama('http://localhost:9',()=>Promise.reject(new Error('down')));
  assert.deepEqual(r,{ok:false,models:[]});
  const line=await EZ.ollamaLine('http://x','m','win','',()=>Promise.resolve({
    ok:true,json:async()=>({response:"You're due, keep spinning!"})}));
  assert.equal(line,null); /* unsafe generated line rejected */
});
for(const id of E.PROFILE_IDS){
  test(`simulation ${id}: RTP in published band (120k paid spins)`,()=>{
    let s=E.createSession({startBalance:1e9,lossLimit:1e9,timeLimitMin:1e9});
    const rng=E.seededRng(1234);let paid=0,hits=0;
    while(paid<120000){const was=s.freeSpinsRemaining>0;
      const o=E.spin(s,id,10,rng);s=o.session;
      if(!was){paid++;if(o.result.payout>0)hits++;}}
    const rtp=s.totalReturned/s.totalWagered;
    console.log(id,'RTP',(rtp*100).toFixed(2)+'%','hit',(hits/paid*100).toFixed(1)+'%');
    assert.ok(rtp>0.86&&rtp<1.0,`${id} RTP ${rtp}`);
  });
}
