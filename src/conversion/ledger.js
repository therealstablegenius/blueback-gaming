'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Double-entry ledger. The ledger is the SOURCE OF TRUTH for all balances:
// no balance is ever stored anywhere else; every balance is derived by
// summing postings. Every transaction must balance per asset
// (total debits == total credits for each asset) or it is refused.
//
// Amounts are integers only:
//   USD  → cents            (100 = $1.00)
//   USDC → micro-USDC, 6dp  (1_000_000 = 1.00 USDC)
// Sandbox peg is exactly 1 USD = 1 USDC, so 1 cent = 10_000 micro-USDC.
// ─────────────────────────────────────────────────────────────────────────────

const ASSETS = Object.freeze(['USD', 'USDC']);
const MICRO_PER_CENT = 10_000; // at the 1:1 sandbox peg

class LedgerError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

function assertIntegerAmount(value, field) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new LedgerError(
      'INVALID_POSTING',
      `${field} must be a non-negative safe integer; got ${value}`
    );
  }
}

class Ledger {
  constructor({ clock } = {}) {
    this._clock = typeof clock === 'function' ? clock : () => Date.now();
    this._entries = []; // append-only
    this._seq = 0;
  }

  /**
   * Append one balanced transaction.
   * postings: [{ account, asset, debit, credit }] — exactly one of
   * debit/credit must be positive per posting.
   * Returns the stored entry (frozen).
   */
  post(txId, postings, meta = {}) {
    if (typeof txId !== 'string' || txId.length === 0) {
      throw new LedgerError('INVALID_POSTING', 'txId is required');
    }
    if (!Array.isArray(postings) || postings.length === 0) {
      throw new LedgerError('INVALID_POSTING', 'postings must be a non-empty array');
    }
    const totals = new Map(); // asset -> {debit, credit}
    for (const p of postings) {
      if (!ASSETS.includes(p.asset)) {
        throw new LedgerError('INVALID_POSTING', `unknown asset "${p.asset}"`);
      }
      if (typeof p.account !== 'string' || p.account.length === 0) {
        throw new LedgerError('INVALID_POSTING', 'posting account is required');
      }
      const debit = p.debit ?? 0;
      const credit = p.credit ?? 0;
      assertIntegerAmount(debit, 'debit');
      assertIntegerAmount(credit, 'credit');
      if ((debit > 0) === (credit > 0)) {
        throw new LedgerError(
          'INVALID_POSTING',
          `posting for ${p.account} must have exactly one of debit/credit positive`
        );
      }
      const t = totals.get(p.asset) || { debit: 0, credit: 0 };
      t.debit += debit;
      t.credit += credit;
      totals.set(p.asset, t);
    }
    for (const [asset, t] of totals) {
      if (t.debit !== t.credit) {
        throw new LedgerError(
          'UNBALANCED',
          `transaction ${txId} does not balance for ${asset}: debits ${t.debit} != credits ${t.credit}`
        );
      }
    }
    const entry = Object.freeze({
      seq: ++this._seq,
      txId,
      at: this._clock(),
      meta: Object.freeze({ ...meta }),
      postings: Object.freeze(
        postings.map((p) =>
          Object.freeze({
            account: p.account,
            asset: p.asset,
            debit: p.debit ?? 0,
            credit: p.credit ?? 0,
          })
        )
      ),
    });
    this._entries.push(entry);
    return entry;
  }

  /** Derived balance: credits − debits for one account + asset. */
  balance(account, asset) {
    let sum = 0;
    for (const e of this._entries) {
      for (const p of e.postings) {
        if (p.account === account && p.asset === asset) {
          sum += p.credit - p.debit;
        }
      }
    }
    return sum;
  }

  /** All entries (frozen copies of the internal list). */
  entries() {
    return [...this._entries];
  }

  /**
   * Global invariant check: across ALL accounts, each asset must net to
   * zero (every unit came from somewhere and went somewhere).
   */
  verifyBalanced() {
    const nets = { USD: 0, USDC: 0 };
    for (const e of this._entries) {
      for (const p of e.postings) {
        nets[p.asset] += p.credit - p.debit;
      }
    }
    return nets.USD === 0 && nets.USDC === 0;
  }
}

module.exports = { Ledger, LedgerError, ASSETS, MICRO_PER_CENT };
