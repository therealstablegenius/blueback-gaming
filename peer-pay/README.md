# PeerPay

Ledger-first payout core, built from the ground up at Howard's direction
(2026-12-18) behind the exact interface from his snippet:

```js
const {
  PeerPayClient,
  prepareIntent,
  fundingPlan,
  reconcile
} = require('./peer-pay');

const peer = PeerPayClient.fromEnvironment();

async function processPayout(authorizedPayout) {
  const intent = prepareIntent(authorizedPayout, {
    minCents: 1000,
    maxCents: 100000
  });

  const payout = await peer.createPayout(intent);

  return {
    payoutId: payout.payoutId,
    checkoutUrl: payout.checkoutUrl,
    status: payout.status
  };
}
```

That flow runs today — in **sandbox**, with fake money, as a **direct
payout only** system (Howard's decision, 2026-12-18): `checkoutUrl`
is always null, and `authorizedPayout.recipientId` must name a verified
onboarded recipient account. `process-payout.js`
is the hardened caller-facing wrapper; `peer-pay.js` is the core.

## What's inside

- `prepareIntent(authorizedPayout, {minCents, maxCents})` — validates and
  freezes an intent: integer cents within bounds, USD, required
  verified-onboarded `recipientId` (email alone refused), required
  stable `idempotencyKey`, and a fingerprint
  binding the key to one exact amount + recipient.
- `fundingPlan(intent, {availableCents, reserveCents})` — pure funding
  check with exact shortfall; no side effects.
- `reconcile(localRecords, providerRecords)` — pure comparison reporting
  matched, status mismatches, amount mismatches, and records missing on
  either side. Nothing is silently overwritten.
- `PeerPayClient.createPayout(intent)` — serialized, idempotent: same key
  + same payout returns the same payout (even across restarts with the
  file ledger); same key + different payout is a conflict, never a second
  payment. Ledger record is written before the provider call, so a crash
  mid-flight reconciles instead of re-paying. Provider failure leaves an
  `outcome_unknown` record.
- `SandboxProvider` — deterministic fake provider: `pay_sb_…` ids,
  onboarded-recipient registry (`registerRecipient`), configurable
  balance, direct lifecycle pending → paid/failed, paid → returned.
- `FileStore` — JSON ledger with atomic replace; a corrupt ledger refuses
  to start empty.
- `PeerPayClient.fromEnvironment()` — sandbox by default
  (`PEERPAY_SANDBOX_BALANCE_CENTS`, `PEERPAY_STORE_PATH`,
  `PEERPAY_RESERVE_CENTS`). **Live mode is refused** until a live provider
  adapter exists and the gates below clear.

## Tests

`npm test` — 40/40 passing (16 core + 6 wrapper + 10 authorization + 8 onboarding), covering the original
snippet flow, bounds, idempotency/conflict, funding, outcome-unknown,
reconciliation, ledger restart/corruption, and the live-mode refusal.

## Authorization

`authorization.js`: request → approve → HMAC-signed token binding
amount + recipient + idempotencyKey + approvers, 15-minute expiry.
One approver at or below $500; two distinct approvers above it, and
the requester cannot be the second. Per-approver limits and recipient
allowlists enforced; tampered tokens fail signature verification.
Enable via `PEERPAY_AUTH_SECRET` (>= 32 chars) + `PEERPAY_APPROVERS`
(`howard:100000,second:50000`) — both or neither, fail closed. A
client with an authorizer refuses tokenless or mismatched payouts and
records requestId + approvers in the ledger; the token is never stored.

## Recipient onboarding

`onboarding.js`: signed single-use invite → provider-hosted session
(identity/tax/destination collected by the provider only; sensitive
fields sent to PeerPay are rejected) → synced verdict with
requirements and a destination fingerprint. Payout eligibility:
verified only, **first payout capped at $250**, and a destination
change triggers re-verification plus a **72-hour cooling-off hold**.
PeerPay stores fingerprints and counts, never bank details.

## Open gates before real funds (Howard's calls)

1. ~~Approver roster + policy~~ — confirmed 2026-12-18: Howard-only,
   full $1,000 range, single approval (`config/approvers.json`).
2. **Onboarding policy** — first-payout cap, destination-change hold,
   invite expiry (mechanism built; numbers are Howard's to confirm).
3. **Live provider adapter** — chosen rail, its server-side idempotency,
   KYC/licensing posture, and where secrets live (environment only).
4. **Status lifecycle** — webhook vs polling into `reconcile`, audit
   record retention.
5. Sandbox end-to-end against the real provider's test mode before any
   live key.

Planning lives in `context/` (Howard's 6-file context methodology);
`context/06-progress-tracker.md` is the source of truth for state.
