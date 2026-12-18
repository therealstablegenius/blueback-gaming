'use strict';

/**
 * Hardened wrapper around the PeerPay payout call.
 *
 * What this does NOT do (by design, until ./peer-pay is inspected):
 *  - verify the caller's authorization (that must happen upstream, and
 *    `authorizedPayout` must only be constructed after it passes);
 *  - call fundingPlan() / reconcile() — their signatures are unknown, so
 *    wiring them in blind would be guessing with money;
 *  - move real funds. Tests run against a fake client only.
 */

const MIN_CENTS = 1000; // $10.00
const MAX_CENTS = 100000; // $1,000.00

class PayoutInputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PayoutInputError';
    this.code = 'PAYOUT_INPUT_INVALID';
  }
}

class PayoutProviderError extends Error {
  constructor(message, { code, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'PayoutProviderError';
    this.code = code || 'PAYOUT_PROVIDER_ERROR';
    // A provider failure after the request was sent may still have created
    // the payout. Callers must reconcile with the same idempotency key
    // before retrying as a new payout.
    this.outcomeUnknown = true;
  }
}

function requireIdempotencyKey(authorizedPayout) {
  if (!authorizedPayout || typeof authorizedPayout !== 'object') {
    throw new PayoutInputError('authorizedPayout must be an object.');
  }
  const key = authorizedPayout.idempotencyKey;
  if (typeof key !== 'string' || key.trim() === '' || key.length > 255) {
    throw new PayoutInputError(
      'authorizedPayout.idempotencyKey must be a non-empty string (max 255 chars), ' +
        'stable across retries of the same authorized payout.'
    );
  }
  return key;
}

function validatePayout(payout) {
  if (!payout || typeof payout !== 'object') {
    throw new PayoutProviderError('PeerPay returned no payout object.');
  }
  if (typeof payout.payoutId !== 'string' || payout.payoutId.trim() === '') {
    throw new PayoutProviderError('PeerPay returned a payout without a payoutId.');
  }
  if (typeof payout.status !== 'string' || payout.status.trim() === '') {
    throw new PayoutProviderError('PeerPay returned a payout without a status.');
  }

  let checkoutUrl = null;
  if (payout.checkoutUrl != null) {
    let parsed;
    try {
      parsed = new URL(payout.checkoutUrl);
    } catch {
      throw new PayoutProviderError('PeerPay returned an invalid checkoutUrl.');
    }
    if (parsed.protocol !== 'https:') {
      throw new PayoutProviderError('PeerPay returned a non-HTTPS checkoutUrl.');
    }
    checkoutUrl = parsed.toString();
  }

  return Object.freeze({
    payoutId: payout.payoutId,
    checkoutUrl,
    status: payout.status,
  });
}

/**
 * Build a processPayout function with injected dependencies (testable,
 * no environment access at import time).
 */
function createProcessPayout({ peer, prepareIntent } = {}) {
  if (!peer || typeof peer.createPayout !== 'function') {
    throw new PayoutInputError('A peer client with createPayout(intent) is required.');
  }
  if (typeof prepareIntent !== 'function') {
    throw new PayoutInputError('prepareIntent(authorizedPayout, limits) is required.');
  }

  // Concurrent calls with the same idempotency key share one provider call.
  // Cross-process / retry safety still depends on PeerPay honoring the key.
  const inFlight = new Map();

  async function processPayout(authorizedPayout) {
    const idempotencyKey = requireIdempotencyKey(authorizedPayout);

    const existing = inFlight.get(idempotencyKey);
    if (existing) return existing;

    const run = (async () => {
      const prepared = prepareIntent(authorizedPayout, {
        minCents: MIN_CENTS,
        maxCents: MAX_CENTS,
      });

      if (!prepared || typeof prepared !== 'object') {
        throw new PayoutInputError('prepareIntent did not return an intent object.');
      }
      if (
        prepared.idempotencyKey != null &&
        prepared.idempotencyKey !== idempotencyKey
      ) {
        throw new PayoutInputError(
          'prepareIntent produced a different idempotencyKey than the authorized payout.'
        );
      }

      const intent = { ...prepared, idempotencyKey };

      let payout;
      try {
        payout = await peer.createPayout(intent);
      } catch (err) {
        throw new PayoutProviderError(
          'PeerPay createPayout failed; outcome unknown until reconciled ' +
            'with the same idempotency key.',
          { code: typeof err?.code === 'string' ? err.code : undefined, cause: err }
        );
      }

      return validatePayout(payout);
    })();

    inFlight.set(idempotencyKey, run);
    try {
      return await run;
    } finally {
      inFlight.delete(idempotencyKey);
    }
  }

  return processPayout;
}

/**
 * Default wiring, created lazily so importing this file never reads
 * environment secrets or fails before the caller is ready.
 */
let defaultProcessPayout;
function processPayout(authorizedPayout) {
  if (!defaultProcessPayout) {
    const { PeerPayClient, prepareIntent } = require('./peer-pay');
    defaultProcessPayout = createProcessPayout({
      peer: PeerPayClient.fromEnvironment(),
      prepareIntent,
    });
  }
  return defaultProcessPayout(authorizedPayout);
}

module.exports = {
  MIN_CENTS,
  MAX_CENTS,
  PayoutInputError,
  PayoutProviderError,
  createProcessPayout,
  processPayout,
};
