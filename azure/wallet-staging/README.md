# Blueback Gaming — universal wallet / provably fair staging

**DEMO_ONLY. No real value, custody, cryptocurrency deposit, prize redemption, transfer, or production change.** This is an isolated reference implementation for the existing Node 24 Azure deployment. Existing Blueback games remain untouched. The current demo ledger and production data are not migrated or shared.

## Run tests
From the repository root:
```sh
node --test azure/wallet-staging/wallet.test.mjs
```
Native Node SQLite and Web Crypto; no npm dependencies. The verifier HTML can be served over localhost or HTTPS for manual testing. Its online tabs require the authenticated demo route handler. Never expose the database, fixture provisioning, or raw seed secrets to the browser.

## What is implemented
- 55 declared game identifiers use one isolated demo account balance; each game has an explicit identifier in round records. Existing game UI/logic is **not** connected. Only the sample dice-style virtual demo round algorithm has been implemented, not the individual game rules. Extend registration through verified backend game adapters; do not convert non-casino titles into monetary wagering games by default.
- Three independent integer accounts: GC, SC_UNPLAYED, and SC_CLEARED_DEMO (nonredeemable). Each mutation appends a ledger record. A single SQLite BEGIN IMMEDIATE transaction encloses guard, idempotency, balance, nonce and round changes. Triggers prevent ordinary ledger/round update/delete; this does not defend against a privileged database administrator. One isolated ledger per tenant.
- Safe retries: per-account/route unique idempotency key and payload fingerprint; globally unique synthetic deposit event. Never accept amount or account attribution from an untrusted webhook; fixtures use a server-controlled package map.
- Signed fixture purchase callback over exact raw bytes with freshness window. Invalid signature length is rejected before constant-time comparison. This is a synthetic HMAC protocol, not an integration with a crypto provider. Webhook origin and authorization still require a trusted gateway.
- The gateway authenticates the player and verifies geography before invoking mutations. It must supply a trusted accountId, country and state from authenticated context, not browser inputs. Explicit fixture policy is deny-by-default. MO in tests is synthetic, not a legal determination.
- Atomic seed rotation archives previous seed, prior client seed, final nonce, epoch and server rotation timestamp. Current secret never returned via the APIs. GET returns up to 20 retired seed epochs. Optional client seed retains previous value. Rotation requires idempotency. Historical round nonces run from 1 through final_nonce, each within its own epoch.
- HMAC-SHA256, 32-byte hex-decoded key, SHA-256 commitment over raw seed bytes, JSON domain-separated signed message, uniform rejection sampling into 10,000 bins. Protocol is blueback-demo-v1; **not compatible** with earlier text-hex / colon-concatenation examples. Independent Web Crypto verifier recomputes commitment, outcome, proof and integer payout from a retired seed and original receipt. Player must retain the original published commitment/receipt; matching an operator-supplied later hash alone cannot prove a pre-round commitment.
- Treasury preview only: retain prize reserves, pending payouts (without double-counting), refund and tax liabilities, fees and other commitments before computing company-available proceeds. All figures must be in the same asset/units and mutually exclusive. This is not live accounting or a funds movement mechanism. No wallet key generation, hot-wallet signing, or cryptocurrency payouts are implemented.

## Staging API contract
`createHandler({wallet, authenticate, authorizeAmOE, fixtureSecret})` returns a Request → Response async handler. **Do not mount it on production.** Its authentication and fixture approval callbacks must be supplied by a trusted staging server. No Next.js dependency; a Next App Router adapter could delegate to this handler in a separate application. Existing Azure server uses plain Node.

| Route | Method | Notes |
|---|---|---|
| /api/fair/seed | GET | Active commitment, client seed, epoch and nonce; last 20 retired epochs |
| /api/fair/revealed?epoch=1 | GET | Retired seed only, own account |
| /api/fair/rotate | POST | Idempotency-Key; optional nextClientSeed |
| /api/wallet-staging/balance | GET | Demo balances |
| /api/sweepstakes/bet | POST | Idempotency-Key; gameId, currency, stake, targetUnder (basis units 100–9900) |
| /api/sweepstakes/purchase-gc | POST | Signed synthetic fixture event only, Idempotency-Key, eventId, packageId |
| /api/sweepstakes/amoe | POST | Trusted fixture approval, Idempotency-Key, requestId |
| /api/sweepstakes/redeem | POST | Idempotency-Key; always denies real-value redemption |
| /api/wallet-staging/health | GET | DEMO_ONLY, payouts disabled |

The verifier is a standalone accessible HTML interface, not a production modal. Manual round verification is offline once served; online seed operations depend on the gateway.

## Deployment gate
The owner does not currently have access to Azure. Do not create resources or trigger existing deploy workflows; no cloud resources were created. $25/month is a target, not a guaranteed cap. Existing Azure setup provisions a multi-service VM stack with a different budget; review actual costs and access before enabling it. Use a separate resource group, managed identity, restricted network ingress, private secret storage, logging with redaction, backups and spending alerts. For durable multi-instance production accounting, require an independently tested Azure SQL migration with append-only ledger, reconciliations, role separation and keys held outside application storage. This SQLite stage stores seeds in its isolated database; do not use for real-value activity.

Before any monetary launch require validated rules and legal jurisdiction review, authorized payment/custody partners, age/identity and geolocation verification, AML/sanctions controls, anti-fraud, data retention and responsible play, authoritative provider webhook verification and confirmation, reserved payout accounting with reconciliation, security review, game math certification as applicable, rate limits, CSRF/origin protection, real authenticated gateway, treasury approval separation, and a complete rollback plan. The entire catalog is not approved for sweepstakes. No restricted-state list is presumed correct.
