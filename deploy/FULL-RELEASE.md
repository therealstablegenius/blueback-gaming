# Blueback Gaming full premium release
The Grand Lobby is the entry page. The previous 3D floor lives at
/casino-floor/ (legacy root hash links redirect). The original premium
four-panel artwork is reused, not replaced. Seven remote two-seat rooms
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
