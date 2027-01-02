# Blueback Gaming · 4.0 — Grand Lobby, Two-Player Rooms, Cabinet Fleet and Oracle

A cinematic casino lobby, two-player practice games and a touchscreen-capable digital slot cabinet. This package is **DEMO ONLY**. Credits are free, nonredeemable and do not represent currency or crypto. The application deliberately cannot accept or transfer real money; the separate Peer Pay adapters are reference code for a separately approved and audited live integration.

## Publishing bluebackgaming.com

Merging to `main` does **not** automatically publish the shared production Worker. After the owner authorizes a release and its exact complete build passes the release gates, manually dispatch the "Deploy casino (bluebackgaming worker)" workflow on `main` with the reviewed full 40-character `expected_sha`. The workflow rejects other branches, mismatched SHAs and a stale main head, and serializes shared releases. Do not upload to the `bluebackgaming` Worker directly with Wrangler or the Cloudflare API: a direct upload replaces every file, and one on December 23, 2026 removed most of the site. Run `node deploy/live-files.mjs` in report-only mode; never pass `--restore` or dispatch a release from routine monitoring. Keep incident reports open until independent production boot and dependency verification passes. A separately authorized, exact known-good recovery must not be replaced by a speculative rebuild from main.

The production dispatch also requires `expected_map_js_sha256` and `expected_map_html_sha256` from the exact reviewed **built** map artifacts, not from whatever happens to be serving live and not from an unreviewed main checkout. On an isolated reviewed candidate, run `npm run build:casino` and calculate `sha256sum dist-casino/casino-floor/kc-3d.js dist-casino/casino-floor/kc-3d.html` after confirming the Visiphone tab, weather, Big Blue, ON THE BEAT, dependencies, and actual browser boot. The release gate requires both hashes and feature markers; it checks the current main head again immediately before uploading, then independently verifies the live bytes via bounded streaming reads. Failed live verification reports an incident, never triggers a second upload. The old `--restore` argument is rejected before any network operation. If a known-good artifact is missing from Git, recover and review its exact bytes first; do not invent a new pin for the incomplete build. Restrict the production Cloudflare credential to the authorized single release lane; revoke credentials from any separately scheduled restore jobs after inventory and coordination.

## White-glove deployment

Follow [deploy/DEPLOYMENT.md](deploy/DEPLOYMENT.md) for the guided Cloudflare installer, private secret bootstrap, post-deploy verification, phone/browser enrollment, Pi Zero WH systemd installation and Oracle oversight. The operator acceptance checklist is [deploy/ACCEPTANCE.md](deploy/ACCEPTANCE.md). Nothing deploys until the owner explicitly runs the guided deploy command and confirms.

## Start locally

Install Node.js 24 or newer. Extract the package and run these commands in the `axiom-vlt` folder:

```bash
npm test
npm start
```

Open **http://127.0.0.1:3000/** on the machine running the server. No dependency installation is necessary for the local demo or its unit tests. The local SQLite store is placed in `data/machine.sqlite`. Keep it private. Do not expose the loopback server publicly.

## Grand Lobby and multiplayer

- / — opening HRM video (once per tab), parallax game selector, sign-in and open tables.
- /room — two-player rooms: Classic 777 duel, Klondike solitaire race, blackjack,
  Tunk, Pitty Pat, craps, and draw dominoes. Create a table, share the invite
  link, or join a waiting table after signing in. Each room has exactly two seats.
- /cabinet — original AXIOM VLT with its separate demo ledger, 10× seven
  alignment and Oracle progressive.
- /admin — existing administration, fleet, OTA and Oracle panels.
- Truck It Up: external link to https://truckitup.io as requested.

Practice room scores and chips cannot be transferred or redeemed and never
contribute to the cabinet progressive. Room games use server-side CSPRNG and
atomic/versioned actions, with opponent hidden cards removed from responses.
Room RNG is not the cabinet's commit/reveal protocol. Solitaire is a parallel
race, blackjack plays against a dealer (3:2 blackjack, no split or insurance),
Tunk uses the included five-card house variant, Pitty Pat uses the included
match/discard variant, and dominoes uses double-six draw rules. Craps includes
pass/don't pass, come/don't come, 3–4–5× odds, place, buy/lay, field, hardways
and major proposition bets; not every casino's proprietary or exotic bet.
See the in-room rules and listed payout schedule. All are practice rules and
not certified casino rules. Account sign-in is a local prototype rather than
an existing external identity provider. Account recovery, MFA, production
anti-abuse, load testing and independent review remain required.

## Hosting options

Intended primary domain: **https://bluebackgaming.com** (DNS/TLS activation and domain ownership verification pending).

- [Cloudflare SaaS rollout notes](deploy/CLOUDFLARE-SAAS.md)
- [AWS EC2 + persistent SQLite container](deploy/aws/README.md)
- [Azure VM, with live multiplayer](azure/README.md)

Use exactly one authority for a given ledger. Neither service has been deployed
by this release.

## Deploy the demo on Cloudflare

The Cloudflare deployment uses a Worker, static assets, and one strongly consistent, SQLite-backed Durable Object. Its storage migration is included in `wrangler.jsonc`. The static assets include a manifest, app icons and a service worker that caches the shell but never balances or payment/session data. Wagers require connectivity; offline mode is not an offline gaming ledger.

```bash
npm install
npx wrangler login
npm run dev
npm run deploy
```

Wrangler will return your Worker URL. Open that HTTPS URL on the intended device. Use the browser's **Install app** / **Add to Home Screen** feature where supported. For a cabinet, open the HTTPS URL in a browser's kiosk mode on the intended touchscreen computer.

The deployment name is `axiom-vlt-demo`. Change it in the Wrangler configuration if that name conflicts. The Durable Object is a single shared authoritative demo ledger and fleet registry. Enrollment has no fixed application-level node cap, but the current storage, polling, rate limits and shared coordinator impose finite capacity. Do not claim unlimited throughput; use paginated fleet views, shard telemetry per node and keep progressive settlement authoritative before large-scale deployment. We have not deployed to your account, tested Wrangler / workerd, benchmarked Cloudflare load, or obtained regulatory certification.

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

Each accepted wager allocates 8% to the operator, 91% to the base prize reserve, and 1% to the Oracle progressive reserve, using integer hundredths of demo credits. All three modes contribute, but only aligned **three TENX7 symbols in Classic 777** win the accrued progressive, in addition to the 250× base award. The triggering wager contributes before settlement. The player balance is whole-credit, so fractional jackpot credits remain in the pool. The base prize reserve must cover worst-case base liability and the account ceiling must accommodate the full possible progressive before any new wager can settle. The exact base RTP remains unchanged; the classic base RTP already exceeds the 91% contribution, and payouts/solvency are not guaranteed. A closed reserve refuses the wager; weights never change based on balances. A separate append-only Oracle journal links every new spin to its contribution, award, and before/after pool.

The player verifies base RNG and paytable plus progressive arithmetic. This doesn't independently verify the shared jackpot balance; the independent signed observer compares the complete event sequence. HMAC authentication is shared-secret authentication, not public-key nonrepudiation. Old outstanding commitments are retired when new rules are requested; new commitments include the progressive rule. Legacy accepted receipts are not re-settled.

## Operator administration (demo only)

Open **/admin**. Set a unique random secret of at least 32 characters (Cloudflare: `npx wrangler secret put ADMIN_API_KEY`; local: environment). The console unlocks only after an authenticated API read and holds the entered key only in tab memory. Use HTTPS remotely. This prototype has a single shared operator key, not individual operator accounts or MFA; use an authenticated access proxy and scoped roles before production.

- Configure default game and permitted modes, screen layout, theme, local sound pack/volume, speech voice/language/rate, announcement scope, player theme override, and pause/resume. A revision-checked atomic save creates an append-only settings record. Cabinets refresh when idle.
- Monitor prize/operator/progressive reserves, reconciliation, pending demo settlements and configuration history. Fixed RNG, payouts, rates and wallet credentials cannot be edited from this UI.
- Enroll cabinets with two one-time, 10-minute pairing codes (browser and optional Pi agent). Each node uses its own revocable token; browser credentials are HttpOnly cookies, agent credentials are stored locally under restricted permissions. Enrolled browser spins are attributed to the node; unpaired demo spins are shown separately. The admin API never returns node secrets.
- Fleet views are paginated at 50 rows; online is defined as a browser or agent heartbeat within 90 seconds. Machine accounting is authoritative; device health readings are self-reported. Raw samples are retained for seven days, with latest readings retained on the node. Export up to 500 recent samples/node as JSON. No player names, wallet addresses or payment details appear in the telemetry.
- Queue **web OTA** on an individual node. The next idle browser checks the service worker for the currently deployed same-origin release, reloads and reports its release/generation. No arbitrary remote commands or package URL are accepted. Offline nodes remain pending; this does not upgrade Pi firmware, OS, Python agent or install a not-yet-deployed release. An agent-native signed release/rollback pipeline is a separate production requirement.
- Open **/display** for the read-only progressive display; **/pair** or the cabinet footer to pair a cabinet browser, smartphone or tablet. Android and iOS devices can install the HTTPS PWA (browser support varies) or use it in the browser. Pair inside the actual installed app if its storage is separate. Phone nodes report viewport, broad platform, install mode, browser release and heartbeat; no GPS, raw user-agent, device fingerprint, or personal data. Pi agent pairing is optional. Mobile OS background suspension can stop heartbeats/OTA; update resumes when the PWA becomes active. Older browsers and individual phone models require validation.
- Operator vault sweeps require an explicit action, same-origin request and idempotency key; no real money is transferred.

## Raspberry Pi Zero WH sensor node

The Zero WH has 512 MB RAM and a single-core processor. Use Raspberry Pi OS Lite and the Python 3 standard-library agent; keep Cloudflare as the ledger host and Ollama on a separate capable host. The graphical kiosk/browser must be tested for ARMv6 compatibility and performance; the agent does not require a browser. On constrained display clients choose Compact and disable audio or voice if resources are insufficient. This code has not been exercised on physical Pi hardware.

1. Copy `pi/agent.py` to the node. From administration enroll a cabinet, then pair its browser separately at /pair.
2. From the Pi, run `python3 pi/agent.py --pair https://YOUR-WORKER-HOST`. Enter the agent code at the prompt. The config contains the node token; do not publish it.
3. Run `python3 pi/agent.py --once`, then `python3 pi/agent.py` to report every 30 seconds with bounded retry/backoff. For unattended Linux operation use the supplied `pi/blueback-node.service` example after creating a restricted blueback service account, placing the script in /opt/blueback/pi and pairing under that account to /var/lib/blueback/node.json. Review the unit on the target OS before enabling it.

The agent reads CPU temperature, free RAM/storage, OS uptime and current undervoltage status where supported. An external, independently calibrated sensor reader may atomically write /run/blueback/sensors.json (or pass --sensor-file) at least every 30 seconds using the following schema; readings older than 60 seconds or invalid values become unknown:

```json
{"observedAt": 1797570000, "cabinetTempC": 24.1, "humidityPct": 46.2, "doorOpen": false, "vibrationRms": 0.02}
```

The timestamp here is only an example. Use epoch seconds for the actual sample. Hardware selection, bus addresses, GPIO pin mapping, voltage levels and calibration require the actual sensor parts. Do not wire mains or actuator control into this telemetry agent; no sensor input influences game outcomes, wallet payments or game RNG. Multiple machines may have different sensor arrays.

## Esmeralda oracle observer + AXIOM0 reachability check + Ollama advisory

Configure distinct strong `ORACLE_READ_KEY` and `ORACLE_SIGNING_KEY` (both also distinct from ADMIN_API_KEY). Set Cloudflare secrets using `npx wrangler secret put` for each. The optional `ORACLE_PEER_WALLET_ADDRESS` is a Base-style EVM wallet reference for the existing Peer.xyz account, not a verified ownership connection or live custody instruction. It remains on the server; only an SHA-256 fingerprint appears in the private signed feed. Never supply a wallet private key to this service. Actual verified payment integration and wallet funding remain disabled.

On a dedicated secure monitoring host, run a separate AXIOM0 instance ([repository](https://github.com/therealstablegenius/axiom0)) with a gaming-only data directory and its authenticated local API; do not mix municipal data. Run Ollama locally on that host. Set these environment variables in a restricted secret manager:

- BLUEBACK_ORIGIN (trusted HTTPS Worker URL)
- ORACLE_READ_KEY and ORACLE_SIGNING_KEY
- AXIOM0_API_KEY (separate local AXIOM0 service key)
- optional AXIOM0_URL (default http://127.0.0.1:8765), OLLAMA_URL (default http://127.0.0.1:11434), OLLAMA_MODEL

```bash
python3 oracle/esmeralda.py --once
python3 oracle/esmeralda.py --advisory
```

Esmeralda replicates HMAC-authenticated pages, checks freshness, request nonce, sequence, pool continuity, contribution/award arithmetic and account fingerprint continuity, and preserves signed page evidence and checkpoints in a local SQLite database. The AXIOM0 stage is a **reachability check only**: the observer GETs AXIOM0 /v1/verify and reports REACHABLE/UNKNOWN — it sends no ledger data, consumes no verdict, and nothing gates on the result. There is no AXIOM0 → Ollama → Ezmerelda pipeline in this repo. Real AXIOM0 integration would require sending the verified checkpoint (sequence/pool/digest) to AXIOM0, consuming a signed verdict bound to that checkpoint, and gating observer status on it; that contract does not exist yet. Ollama /api/tags is likewise reachability-only. The optional Ollama advisory uses only aggregate verified demo facts, is rate-capped at 1 call/10s and 200/day with a persistent counter in the observer database, and every draft passes the same guardrail denylist as Ezmerelda's host lines before printing — unsafe drafts are dropped, never printed raw. Changing the wallet fingerprint requires a reviewed monitor checkpoint migration; never silently overwrite evidence. The observer cannot create spins, settle funds, adjust game math, or change admin settings. This is a new gaming bridge, not a deployed or independently certified AXIOM0 service. An HMAC verifier holding the key can forge signatures; independent public-key witnessing and tamper-evident external retention are future requirements.

The current implementation prioritizes the strict shared ledger. An expandable production deployment should separate telemetry into per-node Durable Objects or partitioned storage, maintain asynchronous indexed summaries, use bounded queues and batch ingestion, implement operator SSO/MFA, signed release artifacts with staged rollout and rollback, external monitoring and backups, and load-test defined node/heartbeat targets. No finite deployment is literally unlimited.

## Wallet and payment integration boundary

The PWA ships with:
- simulated credit deposits and simulated cash-outs to a demo wallet;
- durable payout reservation and settlement status;
- **`peer-checkout.mjs`** — reference Peer Pay hosted checkout intent/creation adapter;
- **`peer-pay.cjs`** — Peer Pay payout creation, quote validation, status polling and reconciliation adapter.

Live payments are intentionally disconnected from the demonstration. Peer Pay hosted checkout needs a merchant API key and verified payment fulfillment; a browser return URL does not credit funds. Payouts require verified merchant/customer approval and an independently authorized treasury signer. Peer identifies the player by email, returns an exact crypto funding quote/address and lets the player select a payout app or cryptocurrency destination. Payouts are live-only per Peer Pay docs; the reference adapter has mocks and does **not** broadcast money. The final production version needs documented eligibility, jurisdiction licensing, age/location restrictions, AML/KYC where applicable, approved payment rails, verified provider webhooks and independent reconciliation. Do not treat successful order creation, listing, funded status, or a timeout as actual external payment settlement. No real-money action is triggered by this demo.

For an approved future integration, obtain the current official Peer Pay SDK (the checkout reference dynamically imports `@zkp2p/pay-sdk`) and confirm the exact merchant contract prior to activation. The existing code never includes the API key or treasury signing credentials in frontend assets.

## Verification

Run `npm test`. Included tests cover the reel weights and exact arithmetic, special-bonus alignment, deterministic seeds, idempotent requests, access/CSRF, accounting split, demo deposits and payouts, ledger audit, reserve guard, and mock Peer Pay API behavior. The local PWA and administration console were exercised in desktop and mobile Chromium: unlock, settings publication, pairing, spin proof and fleet heartbeat. Automated tests cover a positive progressive award, authenticated signed feed, device telemetry and OTA acknowledgement. The cloud runtime itself was not available for execution here.

References:
- https://www.raspberrypi.com/products/raspberry-pi-zero-w/
- https://www.raspberrypi.com/news/raspberry-pi-product-series-explained/
- https://docs.ollama.com/api/generate
- https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://docs.pay.peer.xyz/api/payouts
- https://www.npmjs.com/package/@zkp2p/pay-sdk

## Play against the system

Every table game offers a choice: **Play against the system** or **Invite a second player**. Against the system, "Ezmerelda's House" takes seat two. It plays by the same rules engine with a plain, deterministic policy (no Ollama, nothing in the settlement path) and reads only what seat two may see: its own hand or board, the upcard and the public table. In poker, baccarat and roulette it locks its choice before seeing yours. In slots it spins once per spin of yours, in solitaire it makes one move per move of yours, and in craps it bets, readies up and rolls when it is the shooter. The house account cannot be signed into.

## Raspberry Pi 5 touchscreen cabinet

Use a Pi 5 (4 or 8 GB) with a large HDMI + USB touchscreen. On the Pi's desktop user run
`bash pi/kiosk-pi5.sh` (lobby), or pass `walk`, `cabinet`, a table name such as `blackjack`, or a full URL.
It boots straight into full-screen Chromium and relaunches if closed; `--remove` undoes it.
The Pi Zero WH stays a fleet node (`pi/agent.py`), not a display. Not yet verified on physical Pi 5 hardware.
