# PeerPay — 02 Architecture

## Stack / runtime
- Node.js, CommonJS (`require('./peer-pay')` in Howard's snippet).
- `PeerPayClient.fromEnvironment()` — secrets from environment, read
  lazily at first use, never at import time, never in chat or files.
- Wrapper (`process-payout.js`) is the only caller-facing surface;
  the provider client sits behind it.

## Layer boundaries
- Authorization (upstream, not yet built): who may approve a payout,
  amount/recipient limits, approval record. The wrapper trusts
  `authorizedPayout` only because this layer constructed it.
- Wrapper: input validation, idempotency, concurrency dedupe,
  response validation, error classification. No business policy.
- Core module (`../peer-pay.js`, built ground-up 2026-12-18):
  `prepareIntent`, `fundingPlan` and `reconcile` (both pure),
  ledger-first idempotent `createPayout`, `SandboxProvider` behind an
  adapter interface; live mode refuses to start.
- Reconciliation/audit: status lifecycle + one durable record per payout.

## Invariants (never break)
1. Same `idempotencyKey` never creates two provider payouts — enforced
   in-process today; must be verified server-side before real funds.
2. A provider error after send = `outcomeUnknown`. Reconcile with the
   same key; never retry as a brand-new payout.
3. Amounts are integer cents, 1000–100000, validated before any call.
4. Direct payout only: `checkoutUrl` is always null; a provider
   returning one is a contract violation (recorded, URL withheld).
   `recipientId` must be verified onboarded before the key is burned;
   a provider without `getRecipient()` fails closed.
5. Importing the module reads no secrets and opens no connections.
6. No live key touches this code before a sandbox run passes.
