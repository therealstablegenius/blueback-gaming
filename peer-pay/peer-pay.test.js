'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  PeerPayClient,
  prepareIntent,
  fundingPlan,
  reconcile,
  SandboxProvider,
  MemoryStore,
  FileStore,
  PeerPayError,
} = require('./peer-pay');
const { createProcessPayout } = require('./process-payout');

const LIMITS = { minCents: 1000, maxCents: 100000 };

const RECIPIENT = 'acct_artist_1';

function authorized(overrides = {}) {
  return {
    amountCents: 5000,
    recipientId: RECIPIENT,
    recipientEmail: 'Recipient@Example.com',
    idempotencyKey: 'auth-100',
    ...overrides,
  };
}

function sandboxPeer(providerOptions = {}) {
  const provider = new SandboxProvider({
    recipients: [RECIPIENT],
    ...providerOptions,
  });
  return { provider, peer: new PeerPayClient({ provider, store: new MemoryStore() }) };
}

test("Howard's original snippet flow works end to end in sandbox", async () => {
  const peer = PeerPayClient.fromEnvironment({
    PEERPAY_SANDBOX_RECIPIENTS: RECIPIENT,
  });
  const intent = prepareIntent(authorized(), LIMITS);
  const payout = await peer.createPayout(intent);

  assert.match(payout.payoutId, /^pay_sb_/);
  assert.equal(payout.mode, 'direct');
  assert.equal(payout.checkoutUrl, null);
  assert.equal(payout.status, 'pending');
});

test('hardened processPayout wrapper runs on the real module', async () => {
  const peer = PeerPayClient.fromEnvironment({
    PEERPAY_SANDBOX_RECIPIENTS: RECIPIENT,
  });
  const processPayout = createProcessPayout({ peer, prepareIntent });

  const result = await processPayout(authorized());
  assert.equal(result.status, 'pending');
  assert.ok(result.payoutId);
  assert.equal(result.checkoutUrl, null);
});

test('prepareIntent bounds the amount and validates the recipient', () => {
  assert.throws(
    () => prepareIntent(authorized({ amountCents: 999 }), LIMITS),
    /outside the allowed/
  );
  assert.throws(
    () => prepareIntent(authorized({ amountCents: 100001 }), LIMITS),
    /outside the allowed/
  );
  assert.throws(
    () => prepareIntent(authorized({ amountCents: 50.5 }), LIMITS),
    /integer/
  );
  assert.throws(
    () =>
      prepareIntent(
        {
          amountCents: 5000,
          recipientEmail: 'someone@example.com',
          idempotencyKey: 'k',
        },
        LIMITS
      ),
    /Direct payout only/
  );
  assert.throws(
    () => prepareIntent(authorized({ mode: 'claim' }), LIMITS),
    /direct payout only/
  );
  assert.throws(
    () => prepareIntent(authorized({ currency: 'EUR' }), LIMITS),
    /not supported/
  );
  const intent = prepareIntent(authorized(), LIMITS);
  assert.equal(intent.mode, 'direct');
  assert.equal(intent.recipient.id, RECIPIENT);
  assert.equal(intent.recipient.email, 'recipient@example.com');
  assert.equal(Object.isFrozen(intent), true);
});

test('same key + same payout returns the same payout, once', async () => {
  const { provider, peer } = sandboxPeer();
  const intent = prepareIntent(authorized(), LIMITS);

  const [a, b] = await Promise.all([
    peer.createPayout(intent),
    peer.createPayout(intent),
  ]);
  const c = await peer.createPayout(intent);

  assert.equal(a.payoutId, b.payoutId);
  assert.equal(a.payoutId, c.payoutId);
  assert.equal((await provider.listPayouts()).length, 1);
});

test('same key + different amount is a conflict, never a second payout', async () => {
  const { peer } = sandboxPeer();
  await peer.createPayout(prepareIntent(authorized(), LIMITS));

  await assert.rejects(
    () =>
      peer.createPayout(
        prepareIntent(authorized({ amountCents: 6000 }), LIMITS)
      ),
    (err) => err.code === 'PEERPAY_IDEMPOTENCY_CONFLICT'
  );
  assert.equal(peer.listPayouts().length, 1);
});

test('fundingPlan is pure and exact, reserve included', () => {
  const intent = prepareIntent(authorized(), LIMITS);
  assert.deepEqual(
    { ...fundingPlan(intent, { availableCents: 5000 }) },
    {
      funded: true,
      source: 'balance',
      amountCents: 5000,
      currency: 'USD',
      availableCents: 5000,
      reserveCents: 0,
      requiredCents: 5000,
      shortfallCents: 0,
    }
  );
  const short = fundingPlan(intent, {
    availableCents: 5500,
    reserveCents: 1000,
  });
  assert.equal(short.funded, false);
  assert.equal(short.shortfallCents, 500);
});

test('insufficient funds refuses before burning the idempotency key', async () => {
  const { provider, peer } = sandboxPeer({ balanceCents: 4000 });
  const intent = prepareIntent(authorized(), LIMITS);

  await assert.rejects(
    () => peer.createPayout(intent),
    (err) => err.code === 'PEERPAY_INSUFFICIENT_FUNDS'
  );
  assert.equal(peer.listPayouts().length, 0);

  provider.balanceCents = 10000; // funds arrive; same key may now succeed
  const payout = await peer.createPayout(intent);
  assert.equal(payout.status, 'pending');
});

test('provider failure leaves an outcome_unknown ledger record', async () => {
  const provider = {
    async getRecipient(recipientId) {
      return { recipientId, status: 'verified' };
    },
    async getAvailableCents() {
      return 100000;
    },
    async createPayout() {
      throw new Error('socket reset');
    },
    async findByIdempotencyKey() {
      return null;
    },
  };
  const peer = new PeerPayClient({ provider, store: new MemoryStore() });
  const intent = prepareIntent(authorized(), LIMITS);

  await assert.rejects(
    () => peer.createPayout(intent),
    (err) => err.outcomeUnknown === true
  );
  assert.equal(peer.listPayouts()[0].status, 'outcome_unknown');

  // Retry with the same key does not blindly re-pay.
  await assert.rejects(
    () => peer.createPayout(intent),
    (err) => err.code === 'PEERPAY_OUTCOME_UNKNOWN'
  );
});

test('reconcile reports mismatches and missing records on both sides', () => {
  const report = reconcile(
    [
      { idempotencyKey: 'a', payoutId: 'p1', status: 'pending', amountCents: 5000 },
      { idempotencyKey: 'b', payoutId: null, status: 'outcome_unknown', amountCents: 2000 },
      { idempotencyKey: 'c', payoutId: 'p3', status: 'paid', amountCents: 3000 },
    ],
    [
      { idempotencyKey: 'a', payoutId: 'p1', status: 'paid', amountCents: 5000 },
      { idempotencyKey: 'c', payoutId: 'p3', status: 'paid', amountCents: 9999 },
      { idempotencyKey: 'd', payoutId: 'p4', status: 'paid', amountCents: 1000 },
    ]
  );

  assert.equal(report.clean, false);
  assert.deepEqual(report.matched, ['a', 'c']);
  assert.equal(report.statusMismatches[0].providerStatus, 'paid');
  assert.equal(report.amountMismatches[0].providerAmountCents, 9999);
  assert.deepEqual(report.missingAtProvider, ['b']);
  assert.deepEqual(report.missingLocally, ['d']);
});

test('reconcileWithProvider applies settled status to the ledger', async () => {
  const { provider, peer } = sandboxPeer();
  const payout = await peer.createPayout(prepareIntent(authorized(), LIMITS));

  provider.settle(payout.payoutId, 'paid');
  const report = await peer.reconcileWithProvider();

  assert.equal(report.statusMismatches.length, 1);
  assert.equal((await peer.getPayout(payout.payoutId)).status, 'paid');
  const second = await peer.reconcileWithProvider();
  assert.equal(second.clean, true);
});

test('file ledger survives a restart and blocks a duplicate payout', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peerpay-'));
  const ledgerPath = path.join(dir, 'ledger.json');
  try {
    const provider = new SandboxProvider({ recipients: [RECIPIENT] });
    const first = new PeerPayClient({
      provider,
      store: new FileStore(ledgerPath),
    });
    const payout = await first.createPayout(
      prepareIntent(authorized(), LIMITS)
    );

    const restarted = new PeerPayClient({
      provider,
      store: new FileStore(ledgerPath),
    });
    const again = await restarted.createPayout(
      prepareIntent(authorized(), LIMITS)
    );
    assert.equal(again.payoutId, payout.payoutId);
    assert.equal((await provider.listPayouts()).length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('corrupt ledger refuses to start empty', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peerpay-'));
  const ledgerPath = path.join(dir, 'ledger.json');
  try {
    fs.writeFileSync(ledgerPath, '{not json');
    assert.throws(
      () => new FileStore(ledgerPath),
      (err) => err.code === 'PEERPAY_LEDGER_CORRUPT'
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('live mode is refused until a live provider exists', () => {
  assert.throws(
    () => PeerPayClient.fromEnvironment({ PEERPAY_MODE: 'live' }),
    (err) =>
      err instanceof PeerPayError &&
      err.code === 'PEERPAY_LIVE_NOT_CONFIGURED'
  );
});

test('unonboarded recipient is refused before burning the key', async () => {
  const provider = new SandboxProvider(); // nobody onboarded
  const peer = new PeerPayClient({ provider, store: new MemoryStore() });
  const intent = prepareIntent(authorized(), LIMITS);

  await assert.rejects(
    () => peer.createPayout(intent),
    (err) => err.code === 'PEERPAY_RECIPIENT_NOT_ONBOARDED'
  );
  assert.equal(peer.listPayouts().length, 0);

  provider.registerRecipient(RECIPIENT); // onboarding completes
  const payout = await peer.createPayout(intent);
  assert.equal(payout.status, 'pending');
  assert.equal(payout.checkoutUrl, null);
});

test('direct lifecycle: pending -> paid -> returned, reconciled', async () => {
  const { provider, peer } = sandboxPeer();
  const payout = await peer.createPayout(prepareIntent(authorized(), LIMITS));

  assert.throws(() => provider.settle(payout.payoutId, 'returned'), /cannot move/);
  provider.settle(payout.payoutId, 'paid');
  await peer.reconcileWithProvider();
  assert.equal((await peer.getPayout(payout.payoutId)).status, 'paid');

  provider.settle(payout.payoutId, 'returned');
  const report = await peer.reconcileWithProvider();
  assert.equal(report.statusMismatches[0].providerStatus, 'returned');
  assert.equal((await peer.getPayout(payout.payoutId)).status, 'returned');
});

test('provider without recipient verification fails closed', () => {
  assert.throws(
    () =>
      new PeerPayClient({
        provider: { async createPayout() {} },
        store: new MemoryStore(),
      }),
    /getRecipient/
  );
});
