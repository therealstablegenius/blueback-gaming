# AXIOM VLT — Cloudflare-ready demo PWA

A touchscreen-capable digital slot cabinet. This package is **DEMO ONLY**. Credits are free, nonredeemable and do not represent currency or crypto. The application deliberately cannot accept or transfer real money; the separate Peer Pay adapters are reference code for a separately approved and audited live integration.

## Start locally

Install Node.js 24 or newer. Extract the package and run these commands in the `axiom-vlt` folder:

```bash
npm test
npm start
```

Open **http://127.0.0.1:3000/** on the machine running the server. No dependency installation is necessary for the local demo or its unit tests. The local SQLite store is placed in `data/machine.sqlite`. Keep it private. Do not expose the loopback server publicly.

## Deploy the demo on Cloudflare

The Cloudflare deployment uses a Worker, static assets, and one strongly consistent, SQLite-backed Durable Object. Its storage migration is included in `wrangler.jsonc`. The static assets include a manifest, app icons and a service worker that caches the shell but never balances or payment/session data. Wagers require connectivity; offline mode is not an offline gaming ledger.

```bash
npm install
npx wrangler login
npm run dev
npm run deploy
```

Wrangler will return your Worker URL. Open that HTTPS URL on the intended device. Use the browser's **Install app** / **Add to Home Screen** feature where supported. For a cabinet, open the HTTPS URL in a browser's kiosk mode on the intended touchscreen computer.

The deployment name is `axiom-vlt-demo`. Change it in the Wrangler configuration if that name conflicts. The Durable Object is a single shared machine; it is not a distributed fleet or high-throughput production system. We have not deployed to your account, tested Wrangler / workerd, benchmarked Cloudflare load, or obtained regulatory certification.

## Game formats

| Mode | Grid | Active lines | Exact base RTP |
| --- | --- | ---: | ---: |
| Classic 777 | 3 × 1 | 1 | 92.818996% |
| Five Reels — Single | 5 × 3 | 1 | 66.929692% |
| Five Reels — Five | 5 × 3 | 5 | 66.929692% |

Cabinet themes: **Midnight, Sovereign Gold, Emerald, Neon**. Themes change presentation only; they never change the math.

Classic three special 10×-marked sevens must align on the sole active line. The interpretation used here is a single 10× multiplier on the ordinary 25× triple-seven award, producing a 250× total wager award. Mixed ordinary and special sevens do not qualify. This rule and the classic virtual stop counts were design decisions, not previously certified specifications.

Five-reel modes use the latest provided 64-stop weights and exact 3/4/5 payouts, with the strongest qualifying left-to-right match selected per line. WILD substitutes for ordinary symbols but only actual WILDs qualify for a WILD award. Five paylines are center, top, bottom, V and inverted V. **The latest supplied table does not reproduce the earlier stated 92.15% RTP.** The exact result with the implemented wild rule is 718,652,096 / 1,073,741,824 = 66.929692%. This is a base theoretical expectation, not an observed or guaranteed return.

The RNG uses Web Crypto HMAC-SHA256 with rejection sampling. The server issues a hash commitment before the client generates a seed; the server consumes a unique nonce and reveals the seed after the accepted spin. The browser checks the commitment, rules hash, stop indices, grid and payout independently. The public reel-strip construction and math are in `src/slot-engine.ts`. This provides an inspectable commit/reveal mechanism, not an independent gaming certification.

## Accounting

Each accepted wager is split into integer hundredths of a **demo** credit: 8% operator allocation and 92% prize reserve contribution; progressive allocation is disabled. Awards debit the prize reserve. This is an allocation, not guaranteed profit or solvency. The classic RTP exceeds the 92% prize contribution, so the reserve has negative expected drift for that mode before other costs. A starting demonstration reserve of 5,000 credits permits testing. If the reserve cannot cover a conservative maximum spin liability, the machine refuses the wager, rather than changing weights, lowering RTP or suppressing a winning outcome. No progressive jackpot award or contribution is configured. The reserve is tracked separately, without a fictitious jackpot.

## Operator administration (demo only)

Admin endpoints are disabled unless a secret of at least 32 characters is configured. On Cloudflare, run `npx wrangler secret put ADMIN_API_KEY` and provide a strong randomly generated secret. For local testing, set the ADMIN_API_KEY environment variable. Never share or embed it in frontend code.

- GET /api/admin/audit with X-Admin-Key returns aggregate vault balances and audit status, not player identifiers.
- POST /api/admin/sweep-rake with X-Admin-Key, Idempotency-Key, and an application/json body containing a positive integer amountHundredths moves that exact amount from the demo operator vault into an append-only sweep receipt. It releases no player balance or prize reserve and transfers no real money.

Player ledger and machine journal changes, payout reservations, idempotency responses and nonce consumption occur in atomic SQLite transactions. The ledgers are append-only through normal SQL operations but are not tamper-proof against a privileged database administrator. The code is not an audited production accounting system.

## Wallet and payment integration boundary

The PWA ships with:
- simulated credit deposits and simulated cash-outs to a demo wallet;
- durable payout reservation and settlement status;
- **`peer-checkout.mjs`** — reference Peer Pay hosted checkout intent/creation adapter;
- **`peer-pay.cjs`** — Peer Pay payout creation, quote validation, status polling and reconciliation adapter.

Live payments are intentionally disconnected from the demonstration. Peer Pay hosted checkout needs a merchant API key and verified payment fulfillment; a browser return URL does not credit funds. Payouts require verified merchant/customer approval and an independently authorized treasury signer. Peer identifies the player by email, returns an exact crypto funding quote/address and lets the player select a payout app or cryptocurrency destination. Payouts are live-only per Peer Pay docs; the reference adapter has mocks and does **not** broadcast money. The final production version needs documented eligibility, jurisdiction licensing, age/location restrictions, AML/KYC where applicable, approved payment rails, verified provider webhooks and independent reconciliation. Do not treat successful order creation, listing, funded status, or a timeout as actual external payment settlement. No real-money action is triggered by this demo.

For an approved future integration, obtain the current official Peer Pay SDK (the checkout reference dynamically imports `@zkp2p/pay-sdk`) and confirm the exact merchant contract prior to activation. The existing code never includes the API key or treasury signing credentials in frontend assets.

## Verification

Run `npm test`. Included tests cover the reel weights and exact arithmetic, special-bonus alignment, deterministic seeds, idempotent requests, access/CSRF, accounting split, demo deposits and payouts, ledger audit, reserve guard, and mock Peer Pay API behavior. The local PWA was also exercised in desktop and mobile Chromium, including switching formats/themes, proof verification and wallet simulation. The cloud runtime itself was not available for execution here.

References:
- https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://docs.pay.peer.xyz/api/payouts
- https://www.npmjs.com/package/@zkp2p/pay-sdk
