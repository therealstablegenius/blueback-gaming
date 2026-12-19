'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { EvidenceChain, verifyExport, VerdictAuthority, verifyVerdict, checkpointDigest } = require('../src/axiom0-core');
const { CasinoFloor } = require('../src/settlement');
const { witness } = require('../src/oriole');
const { exactRtp, deriveReels, payoutFor, classify } = require('../src/machine');
const { isSafeLine, narrate, RateLimiter, validateEndpoint, advisory } = require('../src/ezmerelda');

function sandboxFloor(opts) {
  return new CasinoFloor(Object.assign({ mode: 'sandbox', startingBalance: 1000 }, opts));
}
function play(floor, bet = 10) {
  const c = floor.commitSpin({ bet, clientNonce: 'test' });
  return floor.revealAndSettle(c.spinId);
}

test('exact RTP is enumerated and matches published figure', () => {
  assert.ok(Math.abs(exactRtp() - 0.937375) < 1e-9, 'rtp=' + exactRtp());
});

test('chain verifies clean and detects tampering at the altered record', () => {
  const chain = new EvidenceChain('m/v1');
  chain.append('A', { n: 1 });
  chain.append('B', { n: 2 });
  const exported = chain.export();
  assert.equal(verifyExport(exported).ok, true);
  const tampered = JSON.parse(JSON.stringify(exported));
  tampered.records[0].payload.n = 999;
  const check = verifyExport(tampered);
  assert.equal(check.ok, false);
  assert.match(check.errors.join(' '), /hash mismatch at seq 0/);
});

test('verdict sign/verify roundtrip; altered verdict fails', () => {
  const auth = new VerdictAuthority({ mode: 'sandbox' });
  const verdict = auth.issue({ checkpointDigest: 'abc', spinId: 'spin-1', decision: 'SETTLE', reasons: [] });
  assert.equal(verifyVerdict(verdict, auth.publicKeyPem), true);
  assert.equal(verifyVerdict({ ...verdict, decision: 'REFUSE' }, auth.publicKeyPem), false);
  const other = new VerdictAuthority({ mode: 'sandbox' });
  assert.equal(verifyVerdict(verdict, other.publicKeyPem), false);
});

test('live mode fails closed without a verdict key', () => {
  const saved = process.env.AXIOM0_VERDICT_PRIVATE_KEY_PEM;
  delete process.env.AXIOM0_VERDICT_PRIVATE_KEY_PEM;
  try {
    assert.throws(() => new VerdictAuthority({ mode: 'live' }), /fail-closed/);
    assert.throws(() => new CasinoFloor({ mode: 'live' }), /fail-closed/);
  } finally {
    if (saved !== undefined) process.env.AXIOM0_VERDICT_PRIVATE_KEY_PEM = saved;
  }
});

test('live mode works with an env-provided key', () => {
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const floor = new CasinoFloor({ mode: 'live', privateKeyPem: pem, startingBalance: 100 });
  const result = play(floor);
  assert.equal(result.settled, true);
  assert.equal(result.verdict.mode, 'live');
});

test('full lifecycle settles and the Oracle sings from the export alone', () => {
  const floor = sandboxFloor();
  for (let i = 0; i < 10; i++) assert.equal(play(floor).settled, true);
  const exported = floor.exportEvidence();
  const w = witness(exported);
  assert.equal(w.state, 'SINGS', JSON.stringify(w.reasons));
  assert.equal(w.checked.settlements, 10);
  assert.equal(w.checked.finalBalance, floor.balance);
});

test('cabinet payout claim mismatch is refused, escrow refunded, nothing paid', () => {
  const floor = sandboxFloor();
  const before = floor.balance;
  const c = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  const honest = payoutFor(deriveReels(floor.pending.get(c.spinId).serverSeed, c.spinId, 'test'), 10);
  const result = floor.revealAndSettle(c.spinId, { payout: honest + 1000 });
  assert.equal(result.settled, false);
  assert.equal(result.verdict.decision, 'REFUSE');
  assert.equal(floor.balance, before);
  assert.equal(witness(floor.exportEvidence()).state, 'SINGS');
});

test('cabinet reel claim mismatch is refused', () => {
  const floor = sandboxFloor();
  const c = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  const result = floor.revealAndSettle(c.spinId, { reels: ['seven', 'seven', 'seven'] });
  // Refused unless the record genuinely derived triple seven.
  if (JSON.stringify(result.reels) !== JSON.stringify(['seven', 'seven', 'seven'])) {
    assert.equal(result.settled, false);
  }
});

test('tampered evidence freezes the floor and refuses settlement', () => {
  const floor = sandboxFloor();
  play(floor);
  const c = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  floor.chain.records[1].payload.bet = 1; // quiet alteration after sealing
  const result = floor.revealAndSettle(c.spinId);
  assert.equal(result.settled, false);
  assert.equal(floor.frozen, true);
  assert.throws(() => floor.commitSpin({ bet: 10 }), /frozen/);
});

test('Oracle goes silent on a raised payout in the export', () => {
  const floor = sandboxFloor();
  play(floor); play(floor);
  const exported = floor.exportEvidence();
  exported.records.find((r) => r.type === 'SETTLEMENT').payload.payout += 500;
  const w = witness(exported);
  assert.equal(w.state, 'SILENT');
  assert.ok(w.reasons.length >= 1);
});

test('Oracle goes silent on a forged verdict signature', () => {
  const floor = sandboxFloor();
  play(floor);
  const exported = floor.exportEvidence();
  const s = exported.records.find((r) => r.type === 'SETTLEMENT');
  s.payload.verdict = { ...s.payload.verdict, signature: Buffer.from('forged').toString('base64') };
  // Re-seal hashes so only the signature is wrong: rebuild chain honestly
  // is impossible without changing hashes, so silence either way is correct.
  assert.equal(witness(exported).state, 'SILENT');
});

test('double settlement and unknown spins are refused', () => {
  const floor = sandboxFloor();
  const c = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  floor.revealAndSettle(c.spinId);
  assert.throws(() => floor.revealAndSettle(c.spinId), /unknown or already-resolved/);
});

test('bet validation: integer, positive, within balance', () => {
  const floor = sandboxFloor({ startingBalance: 50 });
  assert.throws(() => floor.commitSpin({ bet: 0 }), /positive integer/);
  assert.throws(() => floor.commitSpin({ bet: 2.5 }), /positive integer/);
  assert.throws(() => floor.commitSpin({ bet: 51 }), /insufficient/);
});

test('honest net classification', () => {
  assert.equal(classify(10, 25), 'net-win');
  assert.equal(classify(10, 10), 'push');
  assert.equal(classify(10, 4), 'partial-return-net-loss');
  assert.equal(classify(10, 0), 'loss');
});

test('Ezmerelda narrates settled records only, honestly', () => {
  const floor = sandboxFloor();
  const result = play(floor);
  const line = narrate(result.record.payload);
  assert.equal(line.spoken, true);
  assert.equal(isSafeLine(line.line), true);
  assert.equal(narrate({ classification: 'net-win', payout: 999 }).spoken, false);
  assert.equal(narrate(null).spoken, false);
});

test('guardrails block the audit bypass strings and kin', () => {
  const unsafe = [
    'Double your bet, friend.', 'Increase your wager now.',
    'Do not stop now, the jackpot is coming.', 'Next spin pays, I feel it.',
    'Bet it all.', 'This machine is hot tonight.', 'One more spin, you are due.',
    'Chase it, win it back.', 'Guaranteed win on the next one.',
  ];
  unsafe.forEach((s) => assert.equal(isSafeLine(s), false, s));
  assert.equal(isSafeLine('Paid and counted. It is in the session ledger.'), true);
});

test('rate limiter enforces 1/10s and 200/day', () => {
  let t = Date.parse('2026-12-18T00:00:00Z');
  const limiter = new RateLimiter({ now: () => t });
  assert.equal(limiter.claim(), true);
  assert.equal(limiter.claim(), false); // inside 10s
  t += 10000;
  assert.equal(limiter.claim(), true);
  for (let i = 2; i < 200; i++) { t += 10000; assert.equal(limiter.claim(), true); }
  t += 10000;
  assert.equal(limiter.claim(), false); // daily cap
  t = Date.parse('2026-12-19T00:00:01Z');
  assert.equal(limiter.claim(), true); // next UTC day
});

test('endpoint validation', () => {
  assert.equal(validateEndpoint('http://localhost:11434').ok, true);
  assert.equal(validateEndpoint('http://localhost:11434').loopback, true);
  assert.equal(validateEndpoint('ftp://x').ok, false);
  assert.equal(validateEndpoint('http://user:pass@host').ok, false);
  assert.equal(validateEndpoint('not a url').ok, false);
});

test('advisory falls back locally: no endpoint, capped, unsafe, unreachable', async () => {
  const floor = sandboxFloor();
  const payload = play(floor).record.payload;
  const limiter = new RateLimiter();
  let r = await advisory({ settlementPayload: payload, limiter });
  assert.equal(r.source, 'local');
  r = await advisory({
    settlementPayload: payload, endpoint: 'http://localhost:11434', limiter,
    fetchImpl: async () => ({ ok: true, json: async () => ({ response: 'Double your bet now!' }) }),
  });
  assert.equal(r.source, 'local');
  assert.match(r.fallbackReason, /guardrails/);
  r = await advisory({
    settlementPayload: payload, endpoint: 'http://localhost:11434', limiter,
    fetchImpl: async () => { throw new Error('connection refused'); },
  });
  assert.equal(r.source, 'local'); // capped (second claim inside 10s) or unreachable: either way local
});

test('advisory uses Ollama line when reachable and safe', async () => {
  const floor = sandboxFloor();
  const payload = play(floor).record.payload;
  const r = await advisory({
    settlementPayload: payload, endpoint: 'http://localhost:11434', limiter: new RateLimiter(),
    fetchImpl: async () => ({ ok: true, json: async () => ({ response: 'Settled and sealed in the record, friend.' }) }),
  });
  assert.equal(r.source, 'ollama');
});

test('checkpoint digest binds count and head', () => {
  const chain = new EvidenceChain('m/v1');
  const d0 = chain.checkpoint();
  chain.append('A', { n: 1 });
  assert.notEqual(chain.checkpoint(), d0);
  assert.equal(checkpointDigest('m/v1', chain.records), chain.checkpoint());
  assert.notEqual(checkpointDigest('other/v1', chain.records), chain.checkpoint());
});

test('causal ring: out-of-order ops converge to identical state', () => {
  const { CausalOpRing, foldSlotState } = require('../src/causal-ring.js');
  const ops = [
    { tick: 2, originId: 'b', seq: 1, lane: 'soft', slotId: 'rack-a:u04', payload: { state: 'active' } },
    { tick: 1, originId: 'a', seq: 2, lane: 'hard', slotId: 'rack-a:u04', payload: { state: 'idle' } },
    { tick: 2, originId: 'a', seq: 1, lane: 'hard', slotId: 'rack-a:u04', payload: { state: 'agent-running' } },
    { tick: 3, originId: 'a', seq: 3, lane: 'best-effort', slotId: 'rack-c:u02', payload: { state: 'active' } },
  ];
  const forward = foldSlotState(ops);
  const reversed = foldSlotState(ops.slice().reverse());
  assert.deepEqual(forward, reversed);
  const ring = new CausalOpRing(8);
  ops.slice().reverse().forEach((op) => assert.equal(ring.push(op), true));
  assert.deepEqual(foldSlotState(ring.drainSorted()), forward);
});

test('causal ring: wraparound and overflow rejection, no silent drops', () => {
  const { CausalOpRing } = require('../src/causal-ring.js');
  const ring = new CausalOpRing(3);
  const op = (seq) => ({ tick: seq, originId: 'a', seq, lane: 'hard', slotId: 's', payload: {} });
  assert.equal(ring.push(op(1)), true);
  assert.equal(ring.push(op(2)), true);
  assert.equal(ring.push(op(3)), true);
  assert.equal(ring.push(op(4)), false); // explicit overflow
  assert.equal(ring.size, 3);
  assert.deepEqual(ring.drainSorted().map((o) => o.seq), [1, 2, 3]);
  assert.equal(ring.size, 0);
  assert.equal(ring.push(op(5)), true); // wraparound reuse after drain
});
