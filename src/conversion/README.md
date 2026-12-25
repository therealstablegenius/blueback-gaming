# cabinet-conversion

USD ↔ USDC conversion engine for Howard's AXIOM cabinet fleet — the future
conversion lane for the cabinets: US dollars in, converted to USDC for play,
converted back to US dollars at payout.

## ⚠️ LAB BUILD — TEST ONLY

**This module moves no real money and never will in its current form.**

- `MODE` is a constant locked to `"TEST"` in code (`gates.js`). It is never
  read from the environment or configuration.
- The only network is **Base Sepolia (testnet)**. The only USDC contract
  address in the codebase is the Base Sepolia testnet address
  (`0x036CbD53842c5426634e7929541eC2318f3dCF7e`). There is no mainnet
  address anywhere in this module.
- The only processor is `SandboxProcessor`, which simulates settlement
  in-process. There are **no** real-processor code paths — no Coinbase,
  Stripe, or Circle integrations, no API keys, no network calls to any
  financial service. That code does not exist here, disabled or otherwise.
- Any attempt to configure mainnet, a live processor, real funds, or
  `MODE != "TEST"` throws a `GATE_CLOSED` error naming the missing gates.
- It is a **library only**. It is not wired into any live Worker, fleet
  backend, cabinet, or website, and nothing here is deployed anywhere.
- **Cabinet #1 (the demo bartop) does not include this module.** It ships
  only if and when the gates below open and Howard directs a live build —
  which would be a separate, separately-reviewed implementation, not a
  config change to this one.

## The four gates

A live version may only exist when **all four** gates are open. They are
named in code (`REQUIRED_GATES` in `gates.js`) and appear in every
`GATE_CLOSED` error:

1. **ATTORNEY_OPINION** — a gaming attorney's written opinion covering the
   cash-in / sweepstakes-play / cash-out configuration.
2. **MONEY_TRANSMITTER_LICENSING** — the licensing analysis (and licenses,
   if required) for exchanging USD ↔ USDC for other people.
3. **LICENSED_PROCESSOR_ACCOUNT** — a real conversion account with a
   licensed processor, so the machine never holds custody of funds or keys.
4. **HOWARD_LIVE_GO_AHEAD** — Howard's explicit go-ahead for live operation.

## What's inside

| File | What it is |
|---|---|
| `gates.js` | The gate discipline: locked `MODE`, testnet-only network/contract, `GateClosedError`, config + processor validation. |
| `ledger.js` | Double-entry ledger — the source of truth. Every transaction must balance per asset or it is refused; balances are derived, never stored. Integer minor units only (USD cents, USDC micro-units, 6dp). |
| `processor.js` | The processor adapter interface, plus `SandboxProcessor` (simulated settlement, test hooks like `failNextSettle()`). |
| `conversion.js` | The conversion engine and cabinet-facing API. |
| `index.js` | Public exports. |
| `*.test.js` | Test suites (`node --test`). |

## Design

- **State machine:** `QUOTED → RESERVED → SETTLED`, with `FAILED` (expired
  quote, insufficient funds, insufficient processor float, or processor
  failure — reserves always unwind in full) and `REVERSED` (a settled
  conversion unwound by exact compensating postings, fee refunded).
- **Quotes** carry the full price up front: `amountIn`, `grossOut`, `fee`,
  `amountOut`, `dustReturned`, `rate`, `expiresAt`.
- **Pricing:** sandbox peg of exactly 1 USD = 1 USDC. Fee is configurable
  in basis points (default **0** in test) and is always USDC-denominated:
  out of the output on USD→USDC, out of the input on USDC→USD. Sub-cent
  dust on USDC→USD is returned to the user, never silently kept.
- **Idempotency:** `createQuote`, `executeConversion`, and
  `reverseConversion` all accept idempotency keys. Replaying a key returns
  the original record and never double-settles; executing one quote under
  two different keys is refused.
- **Audit trail:** every state transition and test-funding event appends a
  frozen, sequenced entry (`getAuditTrail()`).
- **Ledger-first:** following the PeerPay pattern — balances are always
  derived from balanced postings; the global trial balance must net to
  zero per asset, and the tests assert it after every operation.

## API

```js
const { createConversionService } = require('./cabinet-conversion');

const svc = createConversionService({ feeBps: 0 }); // test mode, always

const quote = svc.createQuote({
  userId: 'cabinet-001-user',
  direction: 'USD_TO_USDC',     // or 'USDC_TO_USD'
  amountIn: 25_00,              // integer minor units of the FROM asset
  idempotencyKey: 'q-…',
});

const settled = await svc.executeConversion({
  quoteId: quote.id,
  idempotencyKey: 'e-…',
});

const reversed = await svc.reverseConversion({
  conversionId: quote.id,
  idempotencyKey: 'r-…',
  reason: 'OPERATOR_REVIEW',
});

svc.getConversion(quote.id);
svc.getLedgerBalance('cabinet-001-user', 'USDC'); // -> integer micro-USDC
svc.getAuditTrail();
svc.ledger.verifyBalanced(); // -> true
```

`testFundUser` / `testFundProcessorFloat` on the service are lab-harness
faucets for seeding test balances against the `system:seed` counterparty.
They exist for tests and demos only.

## Tests

```sh
npm test   # node --test
```

Suites cover: round-trips in both directions, per-entry and global ledger
balance invariants, idempotent replay (no double-settle), double-execute
refusal, insufficient funds, processor failure with full reserve unwind,
quote expiry, reversal restoring balances exactly (including fee refund and
dust unwind), the audit trail's state path, and every gate refusal
(non-TEST mode, mainnet network, mainnet contract, live processor,
real-funds flag).
