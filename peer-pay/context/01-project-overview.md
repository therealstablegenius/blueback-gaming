# PeerPay — 01 Project Overview

Prepared 2026-12-18 in Howard's 6 File Context Methodology, from his pasted
`processPayout` snippet and the hardened wrapper in `../process-payout.js`.
Howard chose build-from-the-ground-up, then **direct payout only**
(2026-12-18; decision record `../specs/01-payout-semantics-decision.md`).
The core is built and sandbox-tested; see `06-progress-tracker.md`.

## Summary
A payout function that takes an already-authorized payout, prepares an
intent ($10–$1,000) to a verified onboarded recipient, creates the
payout through PeerPay, and returns `payoutId`, `checkoutUrl` (always
null — direct payout only, no claim links), and `status` — safely,
exactly once per authorized payout, with a reconcilable record.

## Measurable goals
- One authorized payout = at most one provider payout, across retries,
  double-taps, and concurrent calls (stable idempotency key).
- Every provider failure is classified: definitely-not-created vs
  outcome-unknown (reconcile before any retry).
- No real funds move until all gates in `06-progress-tracker.md` clear,
  including a sandbox end-to-end run.
- Tests stay green (22/22 at Phase 2: core + wrapper, sandbox only).

## Core user flow
1. Upstream authorization approves amount + recipient + approver.
2. Caller constructs `authorizedPayout` with a stable `idempotencyKey`.
3. `prepareIntent` validates and bounds the amount (1000–100000 cents).
4. Funding is checked (`fundingPlan`, pure; shortfall refuses before
   the idempotency key is burned).
5. `peer.createPayout(intent)` runs once per key.
6. Response is validated (payoutId, status; a non-null `checkoutUrl`
   is a contract violation) and frozen.
7. Status is followed to paid/failed via webhook or polling + `reconcile`,
   with an audit record per payout.

## Explicitly out of scope (until Howard says otherwise)
- Moving real money, live keys, or production recipients.
- Checkout-claim in any form — decided against 2026-12-18. An email
  alone is not a recipient; `recipientId` must be verified onboarded.
- Any public page, announcement, or integration into another product.
