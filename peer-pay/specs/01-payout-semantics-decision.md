# PeerPay — Decision: Checkout-Claim vs Direct Payout

Prepared 2026-12-18. **Decided by Howard 2026-12-18: B — direct payout
only.** Implemented same night: recipient must be a verified onboarded
account (`recipientId` required, email alone refused), `checkoutUrl`
always null, lifecycle pending → paid/failed and paid → returned,
provider without `getRecipient()` fails closed. Tests 22/22.
The analysis below is kept as the decision record.

## The question

When PeerPay creates a payout, how does the money reach the recipient?

- **A. Checkout-claim** — recipient gets a link (`checkoutUrl`), verifies
  identity there, chooses where the money lands (bank, debit, wallet),
  and claims it.
- **B. Direct payout** — recipient is onboarded in advance (identity +
  payout destination on file with the provider); PeerPay sends straight
  to that destination. No link, `checkoutUrl` is null.
- **C. Hybrid** — one ledger, one intent shape, `mode: 'claim' | 'direct'`
  per payout. Claim is the default; direct only for recipients already
  verified and onboarded.

## Side by side

| | A. Checkout-claim | B. Direct payout |
|---|---|---|
| Recipient setup before first payout | None — email/phone is enough | Full onboarding: identity, tax info, bank/destination |
| Who holds bank details | Provider, at claim time | Provider, from onboarding |
| Speed to first dollar | Minutes after claim; claim itself is the delay | Fast once onboarded; onboarding is the delay |
| Repeat payouts | Link every time (friction, but no stored destination) | One tap; best for recurring earners |
| Main fraud surface | The link itself — a forwarded/leaked link is a bearer instrument unless claim binds identity (email/phone code, name match) | Wrong/stale destination, account takeover at onboarding |
| Failure modes | Unclaimed funds: expiry, reminders, return-to-sender, unclaimed-property (escheatment) rules | Returns/reversals: closed account, name mismatch, insufficient destination |
| Reversibility | Easy before claim (revoke the link); hard after | Hard once sent; recall is provider- and rail-dependent |
| Recipient trust | "Click this link to get money" reads like phishing unless sender/brand is unmistakable | Money just arrives; most trusted |
| Compliance weight | Provider handles claim-time KYC; we hold funds until claimed (custody question for legal) | Provider handles onboarding KYC; we never hold recipient funds if split at source |
| Fits Howard's products | AFROLEDGER deed rewards / community recipients, one-off contributors, anyone unbanked or not yet onboarded | Hidden Hands artists/DJs (Stripe Connect, split at checkout, never holds their money), marketplace sellers, recurring reporters |

## Recommendation: C, hybrid — claim first

1. **Default `mode: 'claim'`.** It matches the snippet Howard pasted, it
   works for a recipient we know nothing about except an email/phone,
   and it lets the provider do identity verification at claim time
   instead of PeerPay collecting bank details.
2. **Direct is earned, not assumed.** A recipient who claims once and
   onboards with the provider becomes eligible for `mode: 'direct'` on
   later payouts — that's the Hidden Hands artist/DJ path and any
   recurring earner.
3. **Same core either way.** Intent, fingerprint, funding plan, ledger,
   idempotency, and reconcile do not change. Only recipient
   requirements, the status lifecycle, and `checkoutUrl`
   (present for claim, null for direct) differ.

### Non-negotiables if claim wins (any variant)

- Claim link is single-use, expiring, and bound to the recipient's
  email/phone with a verification code — never a bare bearer link.
- Unclaimed payout can be revoked by the sender before claim; after
  expiry funds return to source automatically, with the ledger showing
  `expired`/`returned`, never quietly vanishing.
- Sender identity and amount are unmistakable on the claim page
  (anti-phishing), and the link is delivered from a known domain.
- Legal check on custody + unclaimed-property handling before live:
  holding claimable funds is exactly where money-transmission and
  escheatment questions live. Provider choice must answer who holds
  the money between create and claim.

### Non-negotiables if direct wins (any variant)

- PeerPay never stores raw bank details; onboarding and destination
  storage live with the provider (the Hidden Hands rule: never hold
  other people's money or credentials).
- Destination changes require re-verification; first payout to a new
  destination is delayed/limited.
- Return/reversal handling is in the status lifecycle from day one
  (`paid → returned` is a real transition, reconciled, not an error
  someone discovers in a spreadsheet).

## What changes in code after the decision

- `prepareIntent` gains `mode` (default per decision) and mode-specific
  recipient requirements; fingerprint includes mode.
- Status lifecycle per mode:
  claim: `pending → claimed → paid`, plus `expired`/`revoked`/`returned`;
  direct: `pending → paid`, plus `failed`/`returned`.
- Sandbox provider implements the chosen mode(s); tests for expiry,
  revocation, and return transitions.
- Authorization design (next unit) then knows what it is approving:
  amount + recipient + mode.

## Decision needed from Howard

A (claim only), B (direct only), or C (hybrid, claim default —
recommended). Everything downstream — provider choice, authorization,
status lifecycle — keys off this.
