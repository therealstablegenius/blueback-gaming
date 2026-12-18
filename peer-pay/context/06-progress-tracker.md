# PeerPay — 06 Progress Tracker

## Current phase
Phase 4 — recipient onboarding built (2026-12-18): provider-hosted
identity/tax/destination, first-payout cap, destination-change hold.
40/40 tests green. No real funds, no live keys; live mode
refuses to start.

## Completed
- [x] Hardened `process-payout.js`: required stable `idempotencyKey`,
      concurrent-call dedupe, `outcomeUnknown` provider errors,
      validated/frozen response, HTTPS-only `checkoutUrl`, lazy client.
- [x] 6-file context set prepared (this folder), 2026-12-18.
- [x] Built `../peer-pay.js` ground-up behind Howard's exact interface:
      `PeerPayClient`, `prepareIntent` (bounds/recipient/fingerprint),
      `fundingPlan` (pure, reserve-aware), `reconcile` (pure, reports
      status/amount mismatches + missing on both sides).
- [x] Idempotent `createPayout`: serialized, ledger-record-first,
      same key + same payout = same payout across restarts (FileStore,
      atomic replace, corrupt-ledger refusal); same key + different
      payout = conflict; insufficient funds refuses before burning
      the key; provider failure = `outcome_unknown` ledger record.
- [x] `SandboxProvider` (deterministic `pay_sb_…`, sandbox claim URL)
      and `fromEnvironment()` sandbox wiring; live mode refused with
      `PEERPAY_LIVE_NOT_CONFIGURED`.
- [x] Tests 19/19 at Phase 1 (`npm test`): original snippet flow,
      wrapper on the real module, bounds, idempotency/conflict,
      funding, outcome-unknown, reconciliation, ledger
      restart/corruption, live-mode refusal.
- [x] Semantics decided and implemented (2026-12-18): **direct payout
      only** (brief: `../specs/01-payout-semantics-decision.md`).
      `recipientId` required and verified onboarded at the provider
      before the key is burned; email alone refused; `mode: 'claim'`
      rejected; `checkoutUrl` always null (provider returning one is
      a contract violation); lifecycle pending → paid/failed,
      paid → returned; provider without `getRecipient()` fails
      closed. Tests 22/22.
- [x] Authorization layer (`../authorization.js`, 2026-12-18):
      request → approve → HMAC-signed token binding amount +
      recipient + idempotencyKey + approvers + 15-min expiry.
      Approver registry with per-approver limits, recipient
      allowlists, active flag; dual control above $500 (two distinct
      approvers, requester cannot be second); expired/rejected
      requests cannot issue; tampered tokens fail signature check.
      Client with authorizer refuses tokenless/mismatched payouts and
      records requestId + approvers in the ledger (token never
      stored). Env wiring fail-closed on half configuration
      (`PEERPAY_AUTH_SECRET` + `PEERPAY_APPROVERS` together or
      neither). File request store survives restart. Tests 31/31.
- [x] Approver roster confirmed (Howard, 2026-12-18):
      **Howard-only, full $1,000 range, single approval**
      (`../config/approvers.json`; dual-control threshold at the
      $1,000 ceiling, 15-minute expiry stands). Roster locked by
      test; 32/32 green.
- [x] Recipient onboarding (`../onboarding.js`, 2026-12-18): signed
      single-use expiring invites → provider-hosted onboarding
      session (identity/tax/destination collected by provider only;
      sensitive fields rejected if sent to PeerPay) → syncStatus
      verdict (verified/restricted/rejected + requirements +
      destination fingerprint). Eligibility gate in client: verified
      only, first payout capped at $250, destination change triggers
      re-verification + 72-hour cooling-off hold. Sandbox provider
      simulates the hosted flow; file recipient store survives
      restart. Tests 40/40.

## In progress
- [ ] Nothing — next unit is Howard's call (below).

- [x] Context docs synced to the direct-only decision (01/02/05 +
      README no longer describe claim-open / unbuilt-module state);
      tests re-verified 22/22.

## Up next (in order, Howard's calls first)
1. Howard's onboarding policy calls: first-payout cap ($250
   proposed), destination-change hold (72h proposed), invite expiry
   (7 days proposed).
2. Live provider adapter: chosen rail (Stripe Connect is the Hidden
   Hands pattern), server-side idempotency, KYC/licensing posture,
   secrets in environment only.
3. Status lifecycle wiring: webhook or polling + `reconcile()`,
   return/reversal handling, audit record retention.
4. Provider test-mode end-to-end run before any live key.

## Architectural decisions log
- 2026-12-18: Wrapper requires caller-supplied stable idempotency key;
  it does not invent one (a generated key would defeat retry safety).
- 2026-12-18: Provider failure = outcome unknown until reconciled.
- 2026-12-18: Howard chose build-from-the-ground-up over supplying an
  existing module. Ledger-first core; provider behind an adapter
  interface; sandbox provider ships, live provider is a gated unit.
- 2026-12-18: `fundingPlan`/`reconcile` are pure functions (no provider
  calls, no silent overwrites); the client applies status updates from
  a reconcile report explicitly.
- 2026-12-18: Insufficient-funds refusal happens before the ledger
  record is written, so the same authorized payout can succeed under
  the same key once funds arrive.
- 2026-12-18: Howard chose **direct payout only** over the recommended
  hybrid. Consequence accepted: recipients must onboard before their
  first payout; no claim links, no unclaimed-funds custody, PeerPay
  never stores bank details.
- 2026-12-18: Authorization is a signed, expiring token, not a
  boolean flag — approval binds exact amount/recipient/key, and the
  ledger records who approved without storing the token.
- 2026-12-18: Roster is Howard-only single approval across the full
  range (his call over the dual-control recommendation). Revisit when
  a second trusted approver exists or volume grows.
- 2026-12-18: PeerPay stores destination fingerprints, never bank
  details; a fingerprint change is treated as a security event
  (re-verification + hold), not a routine update.
