'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// USD <-> USDC conversion engine — LAB BUILD, TEST MODE ONLY.
//
// Flow (explicit state machine):
//
//     QUOTED ──execute──▶ RESERVED ──settle ok──▶ SETTLED ──reverse──▶ REVERSED
//       │                     │
//       │                     └──settle fails──▶ FAILED (funds returned)
//       └──insufficient funds / expired at execute──▶ FAILED
//
// Every movement of value is a balanced double-entry ledger transaction;
// the ledger is the source of truth. Execution and reversal are idempotent:
// replaying the same idempotency key returns the original record and never
// double-settles. Every state transition writes an audit-trail entry.
//
// Sandbox peg: exactly 1 USD = 1 USDC. USD amounts are integer cents;
// USDC amounts are integer micro-USDC (6dp). The fee is always denominated
// in USDC and charged in basis points, default 0 in test:
//   USD→USDC: fee comes out of the USDC output.
//   USDC→USD: fee comes out of the USDC input; sub-cent dust is returned
//             to the user, never silently kept.
// ─────────────────────────────────────────────────────────────────────────────

const {
  MODE,
  assertTestConfiguration,
  assertSandboxProcessor,
} = require('./gates');
const { Ledger, MICRO_PER_CENT } = require('./ledger');
const { SandboxProcessor } = require('./processor');

const DIRECTIONS = Object.freeze({
  USD_TO_USDC: Object.freeze({ from: 'USD', to: 'USDC' }),
  USDC_TO_USD: Object.freeze({ from: 'USDC', to: 'USD' }),
});

const STATES = Object.freeze({
  QUOTED: 'QUOTED',
  RESERVED: 'RESERVED',
  SETTLED: 'SETTLED',
  FAILED: 'FAILED',
  REVERSED: 'REVERSED',
});

class ConversionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ConversionError';
    this.code = code;
  }
}

// Account naming. All value lives under one of these prefixes.
const acct = {
  user: (userId, asset) => `user:${userId}:${asset}`,
  processor: (asset) => `processor:clearing:${asset}`,
  holds: (conversionId, asset) => `holds:${conversionId}:${asset}`,
  fees: (asset) => `fees:${asset}`,
  seed: (asset) => `system:seed:${asset}`, // test-only faucet counterparty
};

class ConversionService {
  /**
   * @param {object} [config]
   * @param {number} [config.feeBps=0] — fee in basis points, default 0.
   * @param {number} [config.quoteTtlMs=60000] — quote lifetime.
   * @param {function} [config.clock] — injectable clock (ms epoch).
   * @param {SandboxProcessor} [config.processor] — sandbox only; anything
   *   else throws GATE_CLOSED (see gates.js).
   * Gate-related config (mode/network/usdcContract/processorType/
   * allowRealFunds) is validated by assertTestConfiguration and throws
   * GATE_CLOSED on any attempt to leave the test sandbox.
   */
  constructor(config = {}) {
    this.gateConfig = assertTestConfiguration(config);
    this.mode = MODE;

    const feeBps = config.feeBps ?? 0;
    if (!Number.isSafeInteger(feeBps) || feeBps < 0 || feeBps > 10_000) {
      throw new ConversionError(
        'INVALID_FEE',
        `feeBps must be an integer 0..10000; got ${feeBps}`
      );
    }
    this.feeBps = feeBps;

    this.quoteTtlMs = config.quoteTtlMs ?? 60_000;
    this._clock = typeof config.clock === 'function' ? config.clock : () => Date.now();

    this.processor = config.processor ?? new SandboxProcessor({ clock: this._clock });
    assertSandboxProcessor(this.processor);

    this.ledger = new Ledger({ clock: this._clock });
    this._conversions = new Map(); // id -> record
    this._quoteKeys = new Map(); // idempotencyKey -> conversion id
    this._executeKeys = new Map(); // idempotencyKey -> conversion id
    this._reverseKeys = new Map(); // idempotencyKey -> conversion id
    this._auditTrail = [];
    this._auditSeq = 0;
    this._txSeq = 0;
    this._idSeq = 0;
  }

  // ── internal helpers ─────────────────────────────────────────────────────

  _nextId() {
    return `conv_${String(++this._idSeq).padStart(6, '0')}`;
  }

  _nextTx(prefix) {
    return `${prefix}:${++this._txSeq}`;
  }

  _audit(type, conversionId, detail = {}) {
    this._auditTrail.push(
      Object.freeze({
        seq: ++this._auditSeq,
        at: this._clock(),
        type,
        conversionId,
        detail: Object.freeze({ ...detail }),
      })
    );
  }

  _transition(record, to, detail = {}) {
    const from = record.state;
    record.state = to;
    record.updatedAt = this._clock();
    this._audit('STATE_TRANSITION', record.id, { from, to, ...detail });
  }

  _snapshot(record) {
    return Object.freeze({ ...record });
  }

  _requireRecord(id) {
    const record = this._conversions.get(id);
    if (!record) {
      throw new ConversionError('NOT_FOUND', `no conversion with id "${id}"`);
    }
    return record;
  }

  _validateQuoteInput({ userId, direction, amountIn }) {
    if (typeof userId !== 'string' || userId.length === 0) {
      throw new ConversionError('INVALID_INPUT', 'userId is required');
    }
    if (!DIRECTIONS[direction]) {
      throw new ConversionError(
        'INVALID_INPUT',
        `direction must be one of ${Object.keys(DIRECTIONS).join(', ')}`
      );
    }
    if (!Number.isSafeInteger(amountIn) || amountIn <= 0) {
      throw new ConversionError(
        'INVALID_AMOUNT',
        `amountIn must be a positive integer (minor units); got ${amountIn}`
      );
    }
  }

  /**
   * Pure quote math at the 1:1 sandbox peg.
   * Returns { grossOut, fee, amountOut, dustReturned } where grossOut and
   * amountOut are in the TO asset's minor units and fee is in USDC minor
   * units (micro-USDC). Dust only occurs USDC→USD when the net micro-USDC
   * is not a whole number of cents; dust is returned to the user.
   */
  _price(direction, amountIn) {
    const feeOf = (grossMicro) => Math.floor((grossMicro * this.feeBps) / 10_000);
    if (direction === 'USD_TO_USDC') {
      const grossOut = amountIn * MICRO_PER_CENT; // micro-USDC
      const fee = feeOf(grossOut);
      return { grossOut, fee, amountOut: grossOut - fee, dustReturned: 0 };
    }
    // USDC_TO_USD: amountIn is micro-USDC.
    const fee = feeOf(amountIn);
    const netMicro = amountIn - fee;
    const amountOut = Math.floor(netMicro / MICRO_PER_CENT); // cents
    const dustReturned = netMicro - amountOut * MICRO_PER_CENT; // micro-USDC
    const grossOut = Math.floor(amountIn / MICRO_PER_CENT); // cents, pre-fee
    return { grossOut, fee, amountOut, dustReturned };
  }

  /**
   * The settle postings for a record, as balanced debit/credit lines.
   * Splitting the record's amounts by side:
   *   feeFrom — fee taken on the input side  (USDC→USD only)
   *   feeTo   — fee taken on the output side (USD→USDC only)
   * Exactly one of feeFrom/feeTo equals record.fee; the other is 0,
   * because the fee is always USDC-denominated and exactly one side is USDC.
   */
  _settlePostings(record) {
    const { id, userId, fromAsset, toAsset, amountIn } = record;
    const feeFrom = fromAsset === 'USDC' ? record.fee : 0;
    const feeTo = toAsset === 'USDC' ? record.fee : 0;
    const dust = record.dustReturned; // in fromAsset units (USDC→USD only)

    const postings = [
      // Input side: holds → processor, less fee/dust carved out below.
      { account: acct.holds(id, fromAsset), asset: fromAsset, debit: amountIn },
      {
        account: acct.processor(fromAsset), asset: fromAsset,
        credit: amountIn - dust - feeFrom,
      },
      // Output side: processor → user (+ fee on this side if any).
      {
        account: acct.processor(toAsset), asset: toAsset,
        debit: record.amountOut + feeTo,
      },
      { account: acct.user(userId, toAsset), asset: toAsset, credit: record.amountOut },
    ];
    if (feeFrom > 0) {
      postings.push({ account: acct.fees(fromAsset), asset: fromAsset, credit: feeFrom });
    }
    if (feeTo > 0) {
      postings.push({ account: acct.fees(toAsset), asset: toAsset, credit: feeTo });
    }
    if (dust > 0) {
      postings.push({ account: acct.user(userId, fromAsset), asset: fromAsset, credit: dust });
    }
    return postings;
  }

  /**
   * Inverse of _settlePostings: debits and credits swapped, and the hold
   * account is replaced by the user's input account — the reserve step is
   * unwound in the same motion, so value lands back with the user rather
   * than in the (now meaningless) hold account.
   */
  _reversalPostings(record) {
    const userFrom = acct.user(record.userId, record.fromAsset);
    return this._settlePostings(record).map((p) => ({
      account: p.account.startsWith('holds:') ? userFrom : p.account,
      asset: p.asset,
      debit: p.credit,
      credit: p.debit,
    }));
  }

  // ── test-only funding (sandbox faucet) ───────────────────────────────────
  // These exist so tests and lab demos can seed balances. They post balanced
  // entries against the system:seed counterparty. Lab harness only — not a
  // product surface, and they can only move test value inside this process.

  testFundUser(userId, asset, amount) {
    if (!['USD', 'USDC'].includes(asset) || !Number.isSafeInteger(amount) || amount <= 0) {
      throw new ConversionError('INVALID_AMOUNT', 'testFundUser needs a valid asset and positive integer amount');
    }
    this.ledger.post(this._nextTx(`fund:${userId}:${asset}`), [
      { account: acct.seed(asset), asset, debit: amount },
      { account: acct.user(userId, asset), asset, credit: amount },
    ], { kind: 'TEST_FUND_USER' });
    this._audit('TEST_FUND_USER', null, { userId, asset, amount });
  }

  testFundProcessorFloat(asset, amount) {
    if (!['USD', 'USDC'].includes(asset) || !Number.isSafeInteger(amount) || amount <= 0) {
      throw new ConversionError('INVALID_AMOUNT', 'testFundProcessorFloat needs a valid asset and positive integer amount');
    }
    this.ledger.post(this._nextTx(`fundfloat:${asset}`), [
      { account: acct.seed(asset), asset, debit: amount },
      { account: acct.processor(asset), asset, credit: amount },
    ], { kind: 'TEST_FUND_PROCESSOR' });
    this._audit('TEST_FUND_PROCESSOR', null, { asset, amount });
  }

  // ── cabinet-facing API ───────────────────────────────────────────────────

  /**
   * Create a quote. Idempotent on idempotencyKey: a replay returns the
   * original quote and creates nothing new.
   */
  createQuote({ userId, direction, amountIn, idempotencyKey } = {}) {
    if (idempotencyKey && this._quoteKeys.has(idempotencyKey)) {
      return this._snapshot(this._requireRecord(this._quoteKeys.get(idempotencyKey)));
    }
    this._validateQuoteInput({ userId, direction, amountIn });
    const { from, to } = DIRECTIONS[direction];
    const priced = this._price(direction, amountIn);
    const now = this._clock();
    const record = {
      id: this._nextId(),
      userId,
      direction,
      fromAsset: from,
      toAsset: to,
      amountIn,
      grossOut: priced.grossOut,
      fee: priced.fee,
      feeAsset: 'USDC',
      amountOut: priced.amountOut,
      dustReturned: priced.dustReturned,
      feeBps: this.feeBps,
      rate: '1.000000', // sandbox peg, exactly 1:1
      state: STATES.QUOTED,
      failureReason: null,
      processorReceiptId: null,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.quoteTtlMs,
    };
    this._conversions.set(record.id, record);
    if (idempotencyKey) this._quoteKeys.set(idempotencyKey, record.id);
    this._audit('QUOTE_CREATED', record.id, {
      userId, direction, amountIn,
      amountOut: priced.amountOut, fee: priced.fee,
    });
    return this._snapshot(record);
  }

  /**
   * Execute a quoted conversion: reserve the input, settle through the
   * (sandbox) processor, post the output. Idempotent on idempotencyKey —
   * a replay returns the original record and never double-settles.
   */
  async executeConversion({ quoteId, idempotencyKey } = {}) {
    if (idempotencyKey && this._executeKeys.has(idempotencyKey)) {
      return this._snapshot(this._requireRecord(this._executeKeys.get(idempotencyKey)));
    }
    const record = this._requireRecord(quoteId);
    if (record.state === STATES.SETTLED || record.state === STATES.RESERVED) {
      throw new ConversionError(
        'ALREADY_EXECUTED',
        `conversion ${record.id} was already executed (state ${record.state}); replay with the original idempotency key to read it back`
      );
    }
    if (record.state !== STATES.QUOTED) {
      throw new ConversionError(
        'INVALID_STATE',
        `conversion ${record.id} is ${record.state} and cannot be executed`
      );
    }
    if (idempotencyKey) this._executeKeys.set(idempotencyKey, record.id);

    // Expired quote → FAILED, no value moves.
    if (this._clock() > record.expiresAt) {
      record.failureReason = 'QUOTE_EXPIRED';
      this._transition(record, STATES.FAILED, { reason: 'QUOTE_EXPIRED' });
      return this._snapshot(record);
    }

    const { id, userId, fromAsset, toAsset, amountIn } = record;

    // Insufficient input balance → FAILED, no value moves.
    if (this.ledger.balance(acct.user(userId, fromAsset), fromAsset) < amountIn) {
      record.failureReason = 'INSUFFICIENT_FUNDS';
      this._transition(record, STATES.FAILED, { reason: 'INSUFFICIENT_FUNDS' });
      return this._snapshot(record);
    }

    // The processor must hold enough output float to settle.
    const feeTo = toAsset === 'USDC' ? record.fee : 0;
    if (this.ledger.balance(acct.processor(toAsset), toAsset) < record.amountOut + feeTo) {
      record.failureReason = 'PROCESSOR_FLOAT_INSUFFICIENT';
      this._transition(record, STATES.FAILED, { reason: 'PROCESSOR_FLOAT_INSUFFICIENT' });
      return this._snapshot(record);
    }

    // RESERVE: move input from the user into this conversion's hold account.
    this.ledger.post(`${id}:reserve`, [
      { account: acct.user(userId, fromAsset), asset: fromAsset, debit: amountIn },
      { account: acct.holds(id, fromAsset), asset: fromAsset, credit: amountIn },
    ], { kind: 'RESERVE', conversionId: id });
    this._transition(record, STATES.RESERVED);

    // Processor round-trip (sandbox simulation only — no network, no keys).
    let receipt;
    try {
      const reservation = await this.processor.reserve({
        conversionId: id, asset: fromAsset, amount: amountIn, idempotencyKey,
      });
      record.processorReceiptId = reservation.receiptId;
      receipt = await this.processor.settle({
        conversionId: id,
        receiptId: reservation.receiptId,
        asset: fromAsset,
        amount: amountIn,
        idempotencyKey,
      });
    } catch (err) {
      // Unwind the reserve in full and fail the conversion.
      this.ledger.post(`${id}:reserve-unwind`, [
        { account: acct.holds(id, fromAsset), asset: fromAsset, debit: amountIn },
        { account: acct.user(userId, fromAsset), asset: fromAsset, credit: amountIn },
      ], { kind: 'RESERVE_UNWIND', conversionId: id });
      record.failureReason = err.code || 'PROCESSOR_ERROR';
      this._transition(record, STATES.FAILED, { reason: record.failureReason });
      return this._snapshot(record);
    }

    // SETTLE.
    this.ledger.post(`${id}:settle`, this._settlePostings(record), {
      kind: 'SETTLE', conversionId: id, processorReceiptId: receipt.receiptId,
    });
    this._transition(record, STATES.SETTLED, { processorReceiptId: receipt.receiptId });
    return this._snapshot(record);
  }

  /**
   * Reverse a SETTLED conversion with exact compensating postings (the fee
   * is refunded; dust treatment unwinds symmetrically). Idempotent:
   * reversing a REVERSED conversion returns it unchanged, and replaying an
   * idempotency key returns the original record.
   */
  async reverseConversion({ conversionId, idempotencyKey, reason } = {}) {
    if (idempotencyKey && this._reverseKeys.has(idempotencyKey)) {
      return this._snapshot(this._requireRecord(this._reverseKeys.get(idempotencyKey)));
    }
    const record = this._requireRecord(conversionId);
    if (record.state === STATES.REVERSED) {
      if (idempotencyKey) this._reverseKeys.set(idempotencyKey, record.id);
      return this._snapshot(record);
    }
    if (record.state !== STATES.SETTLED) {
      throw new ConversionError(
        'INVALID_STATE',
        `only a SETTLED conversion can be reversed; ${record.id} is ${record.state}`
      );
    }
    const { id, userId, fromAsset, toAsset, amountIn } = record;
    const feeFrom = fromAsset === 'USDC' ? record.fee : 0;

    // Everything the reversal must claw back must still be there.
    if (this.ledger.balance(acct.user(userId, toAsset), toAsset) < record.amountOut) {
      throw new ConversionError(
        'REVERSAL_INSUFFICIENT_FUNDS',
        `user no longer holds the ${record.amountOut} ${toAsset} needed to reverse ${id}`
      );
    }
    if (record.dustReturned > 0 &&
        this.ledger.balance(acct.user(userId, fromAsset), fromAsset) < record.dustReturned) {
      throw new ConversionError(
        'REVERSAL_INSUFFICIENT_FUNDS',
        `user no longer holds the ${record.dustReturned} ${fromAsset} dust needed to reverse ${id}`
      );
    }
    if (this.ledger.balance(acct.processor(fromAsset), fromAsset) < amountIn - record.dustReturned - feeFrom) {
      throw new ConversionError(
        'REVERSAL_INSUFFICIENT_FUNDS',
        `processor no longer holds the ${fromAsset} needed to reverse ${id}`
      );
    }

    await this.processor.reverse({
      conversionId: id,
      receiptId: record.processorReceiptId,
      asset: fromAsset,
      amount: amountIn,
      idempotencyKey,
    });

    this.ledger.post(`${id}:reversal`, this._reversalPostings(record), {
      kind: 'REVERSAL', conversionId: id, reason: reason || 'UNSPECIFIED',
    });
    if (idempotencyKey) this._reverseKeys.set(idempotencyKey, record.id);
    this._transition(record, STATES.REVERSED, { reason: reason || 'UNSPECIFIED' });
    return this._snapshot(record);
  }

  /** Read one conversion back by id. */
  getConversion(id) {
    return this._snapshot(this._requireRecord(id));
  }

  /** A user's ledger balance for one asset (minor units, integer). */
  getLedgerBalance(userId, asset) {
    if (!['USD', 'USDC'].includes(asset)) {
      throw new ConversionError('INVALID_INPUT', `asset must be USD or USDC; got "${asset}"`);
    }
    return this.ledger.balance(acct.user(userId, asset), asset);
  }

  /** Full audit trail (state transitions + test funding), in order. */
  getAuditTrail() {
    return [...this._auditTrail];
  }
}

function createConversionService(config) {
  return new ConversionService(config);
}

module.exports = {
  ConversionService,
  createConversionService,
  ConversionError,
  DIRECTIONS,
  STATES,
};
