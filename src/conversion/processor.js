'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Processor adapter interface + SandboxProcessor.
//
// The interface exists so a future, separately-authorized build could attach
// a licensed processor WITHOUT changing the conversion engine. In THIS build
// the only implementation is SandboxProcessor, which simulates settlement
// entirely in-process: no network calls, no API keys, no financial services.
//
// There is intentionally no live processor class, stub, or code path here.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Processor adapter interface. Any implementation must provide:
 *
 *   kind: string  — 'sandbox' for the sandbox implementation. The conversion
 *                   service refuses any processor whose kind is not
 *                   'sandbox' (see gates.assertSandboxProcessor).
 *
 *   async reserve({ conversionId, asset, amount, idempotencyKey })
 *     → { receiptId, status: 'RESERVED' }
 *   async settle({ conversionId, receiptId, asset, amount, idempotencyKey })
 *     → { receiptId, status: 'SETTLED', settledAt }
 *   async reverse({ conversionId, receiptId, asset, amount, idempotencyKey })
 *     → { receiptId, status: 'REVERSED' }
 */
class ProcessorAdapter {
  constructor() {
    this.kind = 'abstract';
  }
  async reserve() {
    throw new Error('ProcessorAdapter.reserve is not implemented');
  }
  async settle() {
    throw new Error('ProcessorAdapter.settle is not implemented');
  }
  async reverse() {
    throw new Error('ProcessorAdapter.reverse is not implemented');
  }
}

class SandboxProcessor extends ProcessorAdapter {
  /**
   * @param {object} [opts]
   * @param {function} [opts.clock] — injectable clock (ms epoch).
   */
  constructor({ clock } = {}) {
    super();
    this.kind = 'sandbox';
    this._clock = typeof clock === 'function' ? clock : () => Date.now();
    this._receiptSeq = 0;
    this._failNextSettle = false;
    this.calls = []; // test/inspection record: [{method, conversionId, asset, amount}]
  }

  /** Test hook: make the next settle() call fail exactly once. */
  failNextSettle() {
    this._failNextSettle = true;
  }

  async reserve({ conversionId, asset, amount }) {
    this.calls.push({ method: 'reserve', conversionId, asset, amount });
    return {
      receiptId: `sbx_rcpt_${++this._receiptSeq}`,
      status: 'RESERVED',
    };
  }

  async settle({ conversionId, receiptId, asset, amount }) {
    this.calls.push({ method: 'settle', conversionId, asset, amount });
    if (this._failNextSettle) {
      this._failNextSettle = false;
      const err = new Error('SandboxProcessor: simulated settlement failure');
      err.code = 'SANDBOX_SETTLE_FAILED';
      throw err;
    }
    return { receiptId, status: 'SETTLED', settledAt: this._clock() };
  }

  async reverse({ conversionId, receiptId, asset, amount }) {
    this.calls.push({ method: 'reverse', conversionId, asset, amount });
    return { receiptId, status: 'REVERSED', reversedAt: this._clock() };
  }

  /** How many times a given method has been invoked (test assertions). */
  callCount(method) {
    return this.calls.filter((c) => c.method === method).length;
  }
}

module.exports = { ProcessorAdapter, SandboxProcessor };
