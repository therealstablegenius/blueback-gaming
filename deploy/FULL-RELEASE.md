# Blueback Gaming full premium release

[Sound issues, fixes and verification steps](SOUND-ISSUES.md) · [Live audio check](https://bluebackgaming.com/verify-audio.html)

The Grand Lobby is the entry page. The previous 3D floor lives at
/casino-floor/ (legacy root hash links redirect). The original premium
four-panel artwork is reused, not replaced. Ten remote two-seat rooms
use the existing /casino/ backend and require demo accounts; the floor's
house-AI dominoes is separate. All slot variants remain accessible.

## Verify locally
From the repo root using Node 24:
```sh
npm test
(cd axiom0-casino && npm test && node src/demo.js)
npm run build:casino
npm run test:release
CASINO_ASSETS_DIR=dist-casino npm start
```
The newer HRM floor-specific video and JPEG are absent from the checked-in
source. Build uses the existing lobby MP4 and WebP in that case. If both
original floor files are provided, the build preserves them. This does not
invent a new video or claim the two cuts are identical.

## Deployment gate
Review AUDIT-EZMERELDA-2026-12-18.md before releasing model-driven
narration. Approve the exact worker and asset bundle. Use a trusted
Cloudflare authorization for the existing bluebackgaming worker; do not
grant persistent broad repository/account permissions merely to upload
files. Confirm existing bindings/migrations and custom domain first.
With an appropriately authorized local Wrangler session, the prepared
command is `npm run deploy:casino`. No real money or wallet integration
is active. This command targets the existing bluebackgaming Worker,
with the existing domain and SQLite Durable Object, not a static-only
upload. Never run it against an unrelated account or conflicting
migration. Verify health, account creation, a two-player room on separate
devices, all asset routes, and Oriole/player receipts after deployment.
No CI credential, remote deployment or live verification is asserted.

## SaaS / AWS release profiles
See deploy/cloudflare/README.md and aws/README.md for separate targets.
Cloudflare production resolves exact allowlisted tenant hostnames and
preserves the primary database identity. Scoped TENANT_SECRETS must be
provisioned for admin/Oracle; legacy environment credentials are not shared.
The managed build disables model-driven narration until its audit is closed.
The AWS container runs the same backend using independent per-tenant SQLite
databases; the single-writer pilot template is not HA and creates costs only
if an authorized operator actually deploys it. Run npm run verify:saas.

## Ten-table release
Use Node 24 and npm install before building. npm start builds the complete site and starts the local server. Classic opens at /cabinet?mode=classic. Focus hides the sidebar, receipts and operator panels. Restore brings them back. Two separate player accounts are needed for table play. The three new tables are five-card draw, single-deck baccarat and single-zero roulette. These use practice scores. The lobby and table list use polling. Signing back in restores access to existing tables.

The production build bundles Three 0.170.0 locally with AxiomRenderEngine and Hyper-Engine v2 from therealstablegenius/blueback3dengine commit b64e1a1193a0d06ccdb7073ea4675ad0b1ab6c29. The shared renderer uses Hyper's Q32.32 motion and telemetry with procedural meshes. The standalone orbital shader is not started on casino pages. The meshes are not sealed Unit 04 GLBs. The HTML controls and original reel canvas remain usable without WebGL2.

Room introductions use local prompts. Configuring OLLAMA_MODEL enables a constrained introduction style selector on the local loopback Ollama service. Cloudflare additionally needs a private OLLAMA service binding implementing /api/generate. No model text is rendered or used for settlement. The managed standalone narration feature remains disabled. No account or hand data goes to the selector.

## December 20, 2026 — daily loss cap regression test

The original test expected a 100-credit net loss within 400 random spins. A failing demo run recorded 800 wagered and 1,220 won, so the cap correctly never triggered. This could falsely block a release.

The test now sets up the isolated in-memory guard row at 98 and 99 credits of net loss. It verifies a two-credit spin is accepted at the boundary, checks accounting against the actual award, then verifies HTTP status 409 and unchanged guard counters when a spin would exceed the cap. This covers the server guard, not long-run payout behavior. No production code, limits, odds or player records changed.

## December 20, 2026 — narrow hallway tap targets

At 320 × 640 the ambience picker wrapped to 102 CSS pixels. Its Ez picks button intercepted the center of Pinnacle Chess and the picker intercepted I-70. At 568 × 320 the picker also overlapped the upper doors. The mobile layout now keeps the buttons on one row, lets the collection selector shrink and reserves 320 pixels of corridor height. In local Chromium the picker measured 48 pixels high with clearance at both sizes.

Run the existing audio check after building. It now checks all ten hallway entrances with Playwright trial taps at 320 × 640, 568 × 320 and 390 × 844. These check hit targets without entering games. Physical phone playback and external TV streams remain separate checks.
