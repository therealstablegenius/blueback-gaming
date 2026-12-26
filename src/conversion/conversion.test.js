'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createConversionService, STATES } = require('./conversion');
const { SandboxProcessor } = require('./processor');

const USER = 'cabinet-001-user';

function makeService(opts = {}) {
  const svc = createConversionService(opts);
  // Seed: user starts with $100.00; processor holds float on both sides.
  svc.testFundUser(USER, 'USD', 100_00);
  svc.testFundProcessorFloat('USDC', 1_000_000_000); // 1,000.000000 USDC
  svc.testFundProcessorFloat('USD', 1_000_00); // $1,000.00
  return svc;
}

test('USD -> USDC settles at the 1:1 peg and the ledger balances', async () => {
  const svc = makeService();
  const quote = svc.createQuote({
    userId: USER, direction: 'USD_TO_USDC', amountIn: 25_00,
    idempotencyKey: 'q-1',
  });
  assert.equal(quote.state, STATES.QUOTED);
  assert.equal(quote.amountOut, 25_000_000); // $25.00 -> 25.000000 USDC
  assert.equal(quote.fee, 0);

  const done = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'e-1' });
  assert.equal(done.state, STATES.SETTLED);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 75_00);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 25_000_000);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('round trip: USD -> USDC -> USD restores the original balance', async () => {
  const svc = makeService();
  const q1 = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 40_00 });
  await svc.executeConversion({ quoteId: q1.id, idempotencyKey: 'rt-1' });
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 40_000_000);

  const q2 = svc.createQuote({ userId: USER, direction: 'USDC_TO_USD', amountIn: 40_000_000 });
  const done = await svc.executeConversion({ quoteId: q2.id, idempotencyKey: 'rt-2' });
  assert.equal(done.state, STATES.SETTLED);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 0);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('idempotent execute replay does not double-settle', async () => {
  const processor = new SandboxProcessor();
  const svc = makeService({ processor });
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 10_00 });

  const first = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'dup-key' });
  const second = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'dup-key' });
  assert.equal(second.id, first.id);
  assert.equal(second.state, STATES.SETTLED);
  assert.equal(processor.callCount('settle'), 1);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 10_000_000); // not 20_000_000
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('executing the same quote under a different key is refused', async () => {
  const svc = makeService();
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 10_00 });
  await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'k-a' });
  await assert.rejects(
    () => svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'k-b' }),
    (err) => err.code === 'ALREADY_EXECUTED'
  );
});

test('idempotent quote replay returns the same quote', () => {
  const svc = makeService();
  const a = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 5_00, idempotencyKey: 'same' });
  const b = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 5_00, idempotencyKey: 'same' });
  assert.equal(a.id, b.id);
});

test('insufficient funds fails the conversion and moves nothing', async () => {
  const svc = makeService();
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 500_00 });
  const done = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'broke' });
  assert.equal(done.state, STATES.FAILED);
  assert.equal(done.failureReason, 'INSUFFICIENT_FUNDS');
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 0);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('processor settle failure unwinds the reserve and fails cleanly', async () => {
  const processor = new SandboxProcessor();
  const svc = makeService({ processor });
  processor.failNextSettle();
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 30_00 });
  const done = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'will-fail' });
  assert.equal(done.state, STATES.FAILED);
  assert.equal(done.failureReason, 'SANDBOX_SETTLE_FAILED');
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00); // fully returned
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 0);
  assert.equal(svc.ledger.balance(`holds:${quote.id}:USD`, 'USD'), 0);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('expired quote fails at execute and moves nothing', async () => {
  let now = 1_000_000;
  const svc = makeService({ clock: () => now, quoteTtlMs: 5_000 });
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 10_00 });
  now += 6_000; // past the TTL
  const done = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'late' });
  assert.equal(done.state, STATES.FAILED);
  assert.equal(done.failureReason, 'QUOTE_EXPIRED');
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('reversal restores balances exactly and is itself idempotent', async () => {
  const svc = makeService();
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 60_00 });
  await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'rv-1' });
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 60_000_000);

  const reversed = await svc.reverseConversion({
    conversionId: quote.id, idempotencyKey: 'rv-undo', reason: 'TEST',
  });
  assert.equal(reversed.state, STATES.REVERSED);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 0);
  assert.equal(svc.ledger.verifyBalanced(), true);

  const again = await svc.reverseConversion({ conversionId: quote.id, idempotencyKey: 'rv-undo' });
  assert.equal(again.state, STATES.REVERSED);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('fee in basis points is charged, lands in the fees account, and refunds on reversal', async () => {
  const svc = makeService({ feeBps: 100 }); // 1%
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 100_00 });
  assert.equal(quote.fee, 1_000_000); // 1.000000 USDC on $100
  assert.equal(quote.amountOut, 99_000_000);
  await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'fee-1' });
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 99_000_000);
  assert.equal(svc.ledger.balance('fees:USDC', 'USDC'), 1_000_000);
  assert.equal(svc.ledger.verifyBalanced(), true);

  await svc.reverseConversion({ conversionId: quote.id, idempotencyKey: 'fee-undo' });
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 0);
  assert.equal(svc.ledger.balance('fees:USDC', 'USDC'), 0); // fee refunded
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('USDC -> USD with a fee: fee comes out of the USDC input side', async () => {
  const svc = makeService({ feeBps: 100 }); // 1%
  svc.testFundUser(USER, 'USDC', 100_000_000); // 100.000000 USDC
  const quote = svc.createQuote({ userId: USER, direction: 'USDC_TO_USD', amountIn: 100_000_000 });
  assert.equal(quote.fee, 1_000_000);
  assert.equal(quote.amountOut, 99_00); // $99.00
  const done = await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'fee-back' });
  assert.equal(done.state, STATES.SETTLED);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00 + 99_00);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 0);
  assert.equal(svc.ledger.balance('fees:USDC', 'USDC'), 1_000_000);
  assert.equal(svc.ledger.verifyBalanced(), true);

  // and its reversal restores everything, dust-free
  await svc.reverseConversion({ conversionId: quote.id, idempotencyKey: 'fee-back-undo' });
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 100_000_000);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.ledger.balance('fees:USDC', 'USDC'), 0);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('sub-cent dust on USDC -> USD is returned to the user, and reversal unwinds it', async () => {
  const svc = makeService();
  svc.testFundUser(USER, 'USDC', 1_234_567); // 1.234567 USDC
  const quote = svc.createQuote({ userId: USER, direction: 'USDC_TO_USD', amountIn: 1_234_567 });
  assert.equal(quote.amountOut, 123); // $1.23
  assert.equal(quote.dustReturned, 4_567); // 0.004567 USDC back
  await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'dust-1' });
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00 + 123);
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 4_567);
  assert.equal(svc.ledger.verifyBalanced(), true);

  await svc.reverseConversion({ conversionId: quote.id, idempotencyKey: 'dust-undo' });
  assert.equal(svc.getLedgerBalance(USER, 'USDC'), 1_234_567);
  assert.equal(svc.getLedgerBalance(USER, 'USD'), 100_00);
  assert.equal(svc.ledger.verifyBalanced(), true);
});

test('audit trail records the full state path in order', async () => {
  const svc = makeService();
  const quote = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 10_00 });
  await svc.executeConversion({ quoteId: quote.id, idempotencyKey: 'audit-1' });
  await svc.reverseConversion({ conversionId: quote.id, idempotencyKey: 'audit-2' });

  const trail = svc.getAuditTrail().filter((e) => e.conversionId === quote.id);
  const transitions = trail
    .filter((e) => e.type === 'STATE_TRANSITION')
    .map((e) => `${e.detail.from}->${e.detail.to}`);
  assert.deepEqual(transitions, [
    'QUOTED->RESERVED',
    'RESERVED->SETTLED',
    'SETTLED->REVERSED',
  ]);
  assert.ok(trail.some((e) => e.type === 'QUOTE_CREATED'));
});

test('every ledger entry balances per asset (trial-balance invariant)', async () => {
  const svc = makeService({ feeBps: 50 });
  const q1 = svc.createQuote({ userId: USER, direction: 'USD_TO_USDC', amountIn: 33_33 });
  await svc.executeConversion({ quoteId: q1.id, idempotencyKey: 'tb-1' });
  const q2 = svc.createQuote({ userId: USER, direction: 'USDC_TO_USD', amountIn: 10_000_001 });
  await svc.executeConversion({ quoteId: q2.id, idempotencyKey: 'tb-2' });
  // Top the user back up so q1's output is fully held again and reversible.
  svc.testFundUser(USER, 'USDC', 20_000_000);
  await svc.reverseConversion({ conversionId: q1.id, idempotencyKey: 'tb-3' });

  for (const entry of svc.ledger.entries()) {
    for (const asset of ['USD', 'USDC']) {
      const d = entry.postings.filter((p) => p.asset === asset).reduce((s, p) => s + p.debit, 0);
      const c = entry.postings.filter((p) => p.asset === asset).reduce((s, p) => s + p.credit, 0);
      assert.equal(d, c, `entry ${entry.txId} unbalanced for ${asset}`);
    }
  }
  assert.equal(svc.ledger.verifyBalanced(), true);
});
