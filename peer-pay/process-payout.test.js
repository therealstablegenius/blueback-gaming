'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createProcessPayout,
  PayoutInputError,
  PayoutProviderError,
} = require('./process-payout');

function fakeDeps(overrides = {}) {
  const calls = { prepare: [], create: [] };
  const peer = {
    async createPayout(intent) {
      calls.create.push(intent);
      return {
        payoutId: 'pay_123',
        checkoutUrl: 'https://example.com/checkout/pay_123',
        status: 'pending',
      };
    },
  };
  const prepareIntent = (authorizedPayout, limits) => {
    calls.prepare.push({ authorizedPayout, limits });
    return { amountCents: authorizedPayout.amountCents };
  };
  return { calls, peer, prepareIntent, ...overrides };
}

test('creates a payout within the $10-$1,000 limits and returns a frozen result', async () => {
  const { calls, peer, prepareIntent } = fakeDeps();
  const processPayout = createProcessPayout({ peer, prepareIntent });

  const result = await processPayout({ amountCents: 5000, idempotencyKey: 'auth-1' });

  assert.deepEqual(calls.prepare[0].limits, { minCents: 1000, maxCents: 100000 });
  assert.equal(calls.create[0].idempotencyKey, 'auth-1');
  assert.deepEqual(result, {
    payoutId: 'pay_123',
    checkoutUrl: 'https://example.com/checkout/pay_123',
    status: 'pending',
  });
  assert.equal(Object.isFrozen(result), true);
});

test('refuses to call the provider without a stable idempotency key', async () => {
  const { calls, peer, prepareIntent } = fakeDeps();
  const processPayout = createProcessPayout({ peer, prepareIntent });

  await assert.rejects(
    () => processPayout({ amountCents: 5000 }),
    PayoutInputError
  );
  assert.equal(calls.create.length, 0);
});

test('concurrent calls with the same key make one provider call', async () => {
  const { calls, peer, prepareIntent } = fakeDeps();
  const processPayout = createProcessPayout({ peer, prepareIntent });
  const input = { amountCents: 5000, idempotencyKey: 'auth-2' };

  const [a, b] = await Promise.all([processPayout(input), processPayout(input)]);

  assert.equal(calls.create.length, 1);
  assert.equal(a, b);
});

test('rejects a mismatched idempotency key from prepareIntent', async () => {
  const { calls, peer } = fakeDeps();
  const processPayout = createProcessPayout({
    peer,
    prepareIntent: () => ({ amountCents: 5000, idempotencyKey: 'someone-else' }),
  });

  await assert.rejects(
    () => processPayout({ amountCents: 5000, idempotencyKey: 'auth-3' }),
    PayoutInputError
  );
  assert.equal(calls.create.length, 0);
});

test('provider failure is marked outcome-unknown, not safe-to-retry-as-new', async () => {
  const processPayout = createProcessPayout({
    peer: {
      async createPayout() {
        const err = new Error('socket reset');
        err.code = 'ECONNRESET';
        throw err;
      },
    },
    prepareIntent: () => ({ amountCents: 5000 }),
  });

  await assert.rejects(
    () => processPayout({ amountCents: 5000, idempotencyKey: 'auth-4' }),
    (err) => {
      assert.equal(err instanceof PayoutProviderError, true);
      assert.equal(err.code, 'ECONNRESET');
      assert.equal(err.outcomeUnknown, true);
      return true;
    }
  );
});

test('rejects a non-HTTPS checkout URL from the provider', async () => {
  const processPayout = createProcessPayout({
    peer: {
      async createPayout() {
        return {
          payoutId: 'pay_9',
          checkoutUrl: 'http://example.com/checkout/pay_9',
          status: 'pending',
        };
      },
    },
    prepareIntent: () => ({ amountCents: 5000 }),
  });

  await assert.rejects(
    () => processPayout({ amountCents: 5000, idempotencyKey: 'auth-5' }),
    PayoutProviderError
  );
});
