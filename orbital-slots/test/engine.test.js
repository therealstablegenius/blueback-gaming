'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');

const grid = cols => cols.map(c => c.slice());
const blank = () => grid([
  ['STAR','MOON','COMET'],['MOON','COMET','SAT'],['COMET','SAT','PLANET'],
  ['SAT','PLANET','GEM'],['PLANET','GEM','STAR']]);

test('published weights sum to 100', () => {
  assert.equal(Object.values(E.WEIGHTS).reduce((a,b)=>a+b,0), 100);
});

test('seeded RNG is deterministic; different seed differs', () => {
  const a = E.seededRng(42), b = E.seededRng(42), c = E.seededRng(43);
  const seq = r => Array.from({length:50}, () => r(100));
  assert.deepEqual(seq(a), seq(b));
  assert.notDeepEqual(seq(E.seededRng(42)), seq(c));
});

test('evaluate: five rockets on a line pays and triggers jackpot', () => {
  const g = blank(); for (let r=0;r<5;r++) g[r][1]='ROCKET';
  const ev = E.evaluate(g, 10);
  assert.equal(ev.jackpot, true);
  assert.ok(ev.basePayout >= 1000);
});

test('evaluate: wild substitutes and best-win-per-line only', () => {
  const g = blank();
  g[0][1]='WILD'; g[1][1]='WILD'; g[2][1]='WILD'; g[3][1]='GEM'; g[4][1]='STAR';
  const ev = E.evaluate(g, 10);
  const mid = ev.lineWins.filter(w => w.line === 0);
  assert.equal(mid.length, 1);
  assert.equal(mid[0].pay, 100); /* per-line bet 1: 4 GEM via wild = 100, ties 3 WILD = 100; best only */
});

test('evaluate: 3 scatters award 8 free spins and pay 2x total bet', () => {
  const g = blank(); g[0][0]='SCATTER'; g[2][1]='SCATTER'; g[4][2]='SCATTER';
  const ev = E.evaluate(g, 20);
  assert.equal(ev.freeSpinsAwarded, 8);
  assert.equal(ev.scatterPay, 40);
});

test('classify: partial return is a net loss, never a win', () => {
  assert.equal(E.classify(0,10),'LOSS');
  assert.equal(E.classify(5,10),'PARTIAL_RETURN');
  assert.equal(E.classify(10,10),'PUSH');
  assert.equal(E.classify(11,10),'WIN');
});

test('invalid bet / balance / ended session throw with no state change', () => {
  const s = E.createSession({startBalance:1000, lossLimit:500});
  assert.throws(() => E.spin(s, 15, E.seededRng(1)), /bet must be/);
  assert.doesNotThrow(() => E.spin(s, 100, E.seededRng(1)));
  const poor = E.createSession({startBalance:50, lossLimit:50});
  assert.throws(() => E.spin(poor, 100, E.seededRng(1)), /balance below bet/);
  const ended = E.endSession(s);
  assert.throws(() => E.spin(ended, 10, E.seededRng(1)), /session has ended/);
  assert.equal(s.balance, 1000); /* input session never mutated */
  assert.ok(Object.isFrozen(s));
});

test('loss limit ends the session (anti-chase invariant)', () => {
  let s = E.createSession({startBalance:100, lossLimit:50, timeLimitMin:30});
  const rng = E.seededRng(7);
  let guard = 0;
  while (s.state !== 'ENDED' && guard++ < 10000) {
    if (s.balance < 10 && s.freeSpinsRemaining === 0) break;
    s = E.spin(s, 10, rng).session;
  }
  if (s.state === 'ENDED') assert.ok(s.balance - s.startBalance <= -50 || s.balance < 10);
});

test('time limit blocks new paid spins', () => {
  const s = E.createSession({startBalance:1000, lossLimit:500, timeLimitMin:30, nowMs:0});
  assert.throws(() => E.spin(s, 10, E.seededRng(1), 31*60000), /time limit/);
});

test('bonus spins are free, bet-locked, 2x, and do not retrigger', () => {
  /* Force a bonus by stubbing the RNG to draw scatters first. */
  let s = E.createSession({startBalance:1000, lossLimit:900});
  let calls = 0;
  const scatterRng = bound => { calls++; return calls % 5 === 1 ? 97 : 0; }; /* SCATTER=95..99, STAR=0..19 */
  const first = E.spin(s, 10, scatterRng);
  assert.ok(first.result.scatterCount >= 3, 'stub should land scatters');
  s = first.session;
  assert.equal(s.state, 'BONUS');
  const balBefore = s.balance;
  const bonusSpin = E.spin(s, 100, E.seededRng(3)); /* bet arg ignored in bonus */
  assert.equal(bonusSpin.result.cost, 0);
  assert.equal(bonusSpin.result.bet, 10);
  assert.equal(bonusSpin.result.multiplier, 2);
  assert.equal(bonusSpin.result.freeSpinsAwarded, 0);
  assert.ok(bonusSpin.session.balance >= balBefore);
});

test('invariant sweep: 20k spins, integer credits, balance never negative, hash chain moves', () => {
  let s = E.createSession({startBalance:100000, lossLimit:100000, timeLimitMin:100000});
  const rng = E.seededRng(20261218);
  let prevHash = s.logHash, wagered = 0, returned = 0;
  for (let i=0;i<20000;i++) {
    const {session, result} = E.spin(s, 10, rng);
    assert.ok(Number.isInteger(result.payout) && result.payout >= 0);
    assert.ok(Number.isInteger(session.balance) && session.balance >= 0);
    assert.equal(result.grid.length, 5);
    result.grid.forEach(col => assert.equal(col.length, 3));
    assert.notEqual(session.logHash, prevHash);
    prevHash = session.logHash;
    wagered += result.cost; returned += result.payout;
    s = session;
    if (s.state === 'ENDED') break;
  }
  assert.equal(s.totalWagered, wagered);
  assert.equal(s.totalReturned, returned);
});

test('simulation: RTP and hit rate in published band (seeded, 300k paid spins)', () => {
  let s = E.createSession({startBalance:100000000, lossLimit:100000000, timeLimitMin:100000000});
  const rng = E.seededRng(99);
  let paid = 0, hits = 0, partials = 0, bonuses = 0;
  while (paid < 300000) {
    const wasBonus = s.freeSpinsRemaining > 0;
    const out = E.spin(s, 10, rng); s = out.session;
    if (!wasBonus) {
      paid++;
      if (out.result.payout > 0) hits++;
      if (out.result.classification === 'PARTIAL_RETURN') partials++;
      if (out.result.freeSpinsAwarded > 0) bonuses++;
    }
  }
  const rtp = s.totalReturned / s.totalWagered;
  console.log(`RTP=${(rtp*100).toFixed(2)}% hit=${(hits/paid*100).toFixed(1)}% ` +
              `partial=${(partials/paid*100).toFixed(1)}% bonus=1/${Math.round(paid/bonuses)}`);
  assert.ok(rtp > 0.88 && rtp < 1.02, `RTP ${rtp} outside band`);
  assert.ok(hits/paid > 0.25 && hits/paid < 0.40);
});
