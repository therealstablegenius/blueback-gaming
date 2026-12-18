# Blueback Gaming · White-glove deployment runbook
Release 4.0.0 · DEMO_ONLY · human-controlled deployment

## Topology

The default route is the new casino lobby; /cabinet retains the progressive slot. /room hosts seven two-player practice games. See [Cloudflare SaaS](CLOUDFLARE-SAAS.md) and [AWS alternative](aws/README.md).

- **Cloudflare Workers + Durable Object:** authoritative shared ledger, fixed paylines/RNG, progressive settlement, cabinet settings, fleet registry and status APIs. One shared machine pool in this build.
- **Any supported modern browser**: cabinet, phone or tablet PWA install or regular web session. All phones and browsers use the same enrollment system; a paired phone needs no Pi agent.
- **Pi Zero WH:** lightweight Python telemetry agent, optional browser/display; optional independently calibrated cabinet sensor adapter. Do not put Ollama or financial custody on the Pi.
- **Separate Linux oversight host:** dedicated AXIOM0 service, Ollama, Esmeralda read-only signed-ledger replication. No access to admin key, wager APIs or wallet signing keys.
- **Peer.xyz:** optional server-private wallet *reference*, not live wallet connection or verified funds. Demo credits only.

## 1. Deploy the Cloudflare demo

On a trusted Linux/macOS workstation (use WSL on Windows if necessary), install Git, Python 3.10+, Node 24+, and npm. Clone the repository and enter it:

```bash
git clone https://github.com/therealstablegenius/blueback-gaming.git
cd blueback-gaming
python3 deploy/whiteglove.py preflight
python3 deploy/whiteglove.py bootstrap
```

Bootstrap is required only once for a new deployment, creates a private owner-only secrets file at ~/.config/blueback/worker-secrets.json and refuses overwrite. Back it up securely. For later upgrades use the **same** secrets unless a planned credential rotation is required. Operator and Oracle keys are distinct. Optional Peer reference can be added at creation with `bootstrap --peer-wallet-reference`; it takes the public recipient wallet address only, not an API key, seed phrase or private key.

Authenticate Wrangler on the intended Cloudflare account. If the Worker name conflicts or there is an existing Worker you do not intend to update, stop and change its name in the config. This project uses one known Durable Object name within this Worker and preserves the existing storage migration. Do not create a duplicate Worker to bypass existing ledger state.

```bash
npm install
npx wrangler login
python3 deploy/whiteglove.py deploy --confirm-demo-deploy
```

The guided deployment runs tests, checks authenticated identity, dry-runs bundling, then requires an explicit typed confirmation before deploying with the private secrets file. It does not activate real money. The dependency lockfile is not bundled; review and retain the npm-generated lockfile for a reproducible production release. No account or domain is created by these instructions until you explicitly execute them.

After Wrangler returns your exact HTTPS origin:

```bash
python3 deploy/whiteglove.py verify https://YOUR-WORKER.workers.dev
```

The post-deploy verifier checks the demo mode, page routes, authenticated ledger audit and fleet release. It does not place bets, modify settings, probe third-party wallets or run transactions.

## 2. Operate the console

Open your Worker origin at /admin. Retrieve ADMIN_API_KEY from your private secret file using your own trusted password/secret manager and enter it. The console has a shared admin key in this prototype; put it behind an appropriate authenticated access proxy with individual roles and MFA before any production use. Do not share the administrator key with cabinet operators or phones.

Set screen layout, theme, approved game modes, audio and voice. Select Compact for constrained cabinet computers. Confirm the demo ledger audit passes. Publish the revision; idle clients retrieve the new configuration. Use pause before maintenance; available balances and existing receipts remain accessible.

## 3. Enroll devices

Generate a new device's pairing codes in Machine fleet. Each browser code and Pi-agent code expires after ten minutes and works once.

- **Phone/tablet:** open the HTTPS cabinet, install to the home screen if the browser supports it, open that installed app, and choose Pair this device. Enter the browser code. Verify its broad platform, viewport, install mode and heartbeat in admin. iOS and Android may suspend a background app, so the last heartbeat can become stale; foreground the app to continue.
- **Pi Zero WH:** use Raspberry Pi OS Lite and supported Python, Wi-Fi, power and storage; verify the sensor hardware separately. Copy the complete repository to a trusted local path and run:
  ```bash
  sudo bash deploy/install-pi.sh https://YOUR-WORKER.workers.dev
  ```
  Enter the separate Pi-agent code when asked. The script installs a restricted systemd user, writes the node config privately, sends one test heartbeat, and enables the service only after that succeeds. It refuses replacing an existing node config.
- **Pi display:** the standard browser enrollment works if a compatible browser is available. Pi Zero WH hardware/browser performance is not yet verified; a separate phone/tablet can instead function as the UI. Never assume all ARMv6 browsers support modern Web Crypto or PWA APIs.
- **Sensor array:** the executable agent reads safe OS health metrics and an optional timestamped JSON sensor file from a separate collector. Wire and calibrate actual devices using their specifications. Do not connect mains directly to GPIO. Unknown/stale readings are reported null, not healthy.

## 4. Install oversight

Run the existing AXIOM0 repository on a separate trusted Linux machine using its own gaming-only data directory, restricted loopback API, and separate operator/reviewer credentials. Install a supported local Ollama model on that host, binding it to loopback. Confirm each works on the host before integrating. No model can modify odds, accept spins, authorize payouts or operate hardware.

Create a private copy of deploy/observer.env.example, outside the repository. Insert the Worker origin, the two Oracle keys from the private secret file and the separate AXIOM0 service credential. Protect mode 600; do not put ADMIN_API_KEY in it.

Run:
```bash
sudo bash deploy/install-oracle.sh /secure/path/observer.env
```

The service reads signed event pages and reports status. Ollama's optional advisory draft is available in a manual `oracle/esmeralda.py --advisory` run with appropriate env; the installed service doesn't generate a model draft every heartbeat. Open admin Oracle section and check current Esmeralda cursor, observed service reachability and timestamp. REACHABLE is a reachability check only — no AXIOM0 verdict is consumed, nothing gates on it, and it is not proof that an AXIOM0 attestation is valid or that Ollama recommendations are true. The Ollama advisory is capped at 1 call/10s and 200/day (persistent counter) and guardrail-filtered before printing.

## 5. Web OTA

Each node has an independent queued update generation. Before updating code, record the current deployed release and state, pause when appropriate, run tests and verify the same progressive policy. For a distinct future web release update the version in src/fleet.ts and public/fleet-client.js, package.json, the service-worker cache name and compatible documentation. Deploy the reviewed code with whiteglove.py. In admin queue Web OTA per node; the browser checks the current service worker and reloads when there is no active spin or unresolved payout. Confirm reported release and update epoch. Keep nodes offline/pending in the report until explicitly observed. No Pi OS/firmware or Python-agent OTA is provided; those require a separate signed artifact and rollback mechanism. Never enable remote arbitrary shell commands.

This is web deployment/reload acknowledgement, not cryptographically verified firmware installation. A compromised/self-reporting client may lie. Cloudflare deployment distributes web assets, but cannot force an OS to wake a suspended PWA.

## 6. Acceptance and operations

Require a documented human acceptance decision for each machine release. Do not allow real-money play on this build. See deploy/ACCEPTANCE.md. For a larger fleet separate telemetry ingestion/storage by node and implement capacity testing, partitioned/queued data delivery, backups with restore exercises, alerting and authenticated per-operator identities. The no-fixed-enrollment-cap registry is not a claim of literally unlimited nodes or an audited production platform.
