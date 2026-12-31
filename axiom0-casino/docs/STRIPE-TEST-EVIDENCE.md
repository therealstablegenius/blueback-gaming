# Stripe Test-and-Refund Evidence — Cosmetic Shop (L1-99) / Chamber Tickets Gate

Purpose: prove the Stripe **test-mode** purchase + refund path end to end.
This is the same evidence the Chamber tickets gate has been waiting on —
kc3d-tickets.js names it `STRIPE_TEST_AND_REFUND_PATH`. When the run below
completes, its record satisfies both this shop's evidence loader
(`bb-cosmetic-shop.js` → `validateTestEvidence`) and that gate.

## Attempt of 2026-12-27 (~02:21 CST) — BLOCKED, at the account-context step

What was done, in order, through the Stripe connector (`/opt/hatch/bin/stripe`):

1. `status` → **connected**, authenticated. Tools available include
   `stripe_api_read`, `stripe_api_write`, `list_available_accounts_or_orgs`.
2. `list_available_accounts_or_orgs` → exactly **one** account context:
   - `stripe_context`: `acct_1UgbWQANIOYWyTs9`
   - `name`: "Howard Rice Media"
   - `livemode`: **true**
   
   No test-mode / sandbox account context is connected to this session.
3. Test-mode probe (read-only): `stripe_api_read` `GetProducts` with
   `livemode: false` against that context → **HTTP 422**:
   > "No account found for the provided stripe_context and livemode.
   > Use the list_available_accounts_or_orgs tool to see the accounts
   > you can access."

**The exact blocking step:** step 2/3 — there is no test-mode Stripe
account context available through the connector. The only connected
account is the live Howard Rice Media account, and the connector
requires `livemode` to match the context. Running the purchase against
the live account would be a real charge; per standing orders that
substitution is never made. The run therefore stops here, before any
product, price, payment, or refund was created. Nothing was created in
Stripe in either mode during this attempt.

## What unblocks it (one of)

- Connect a Stripe **test/sandbox account** so
  `list_available_accounts_or_orgs` returns a context with
  `livemode: false`, or
- Re-run the connector authorization in test mode so a test context is
  available alongside the live one.

## The run, ready to execute the moment a test context exists

All calls `stripe_api_write` with `livemode: false` and the test
`stripe_context` returned above:

1. `PostProducts` — name: "Comet Gold Trail (TEST)", description:
   test product for the Blueback cosmetic shop test-and-refund path.
   Record `product.id`, `product.livemode` (must be `false`).
2. `PostPrices` — product above, `unit_amount: 1500`, `currency: "usd"`.
   Record `price.id`, `price.livemode`.
3. `PostPaymentIntents` — amount 1500, currency "usd",
   `payment_method: "pm_card_visa"` (Stripe's test Visa),
   `confirm: true`. Record `paymentIntent.id`, `.status`
   (must be `"succeeded"`), `.livemode`.
4. `PostRefunds` — `payment_intent` from step 3. Record `refund.id`,
   `.status`, `.livemode`.
5. Read back the refund (`stripe_api_read`) and confirm its status.
6. Write the four records into an evidence JSON of the shape
   `validateTestEvidence` accepts —
   `{ mode: "test", product: {id, livemode:false}, price: {...},
   paymentIntent: {id, status:"succeeded", livemode:false},
   refund: {id, status, livemode:false} }` — and file it beside this
   document. The shop's test descriptor and the Chamber gate both
   open on that file, and on nothing less.

## Standing note

Test mode only, forever, until Howard separately approves live prices
(the tickets gate's second half, `HOWARD_PRICING_APPROVAL`, is untouched
by this document). No live charge was made, attempted, or substituted
in the 2026-12-27 attempt.
