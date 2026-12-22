# Blueback Gaming on Azure

Same games and ledger engine as the live site, **with live multiplayer**. Play credits only.
The live Cloudflare site is untouched: this is a separate environment with its own accounts and data.

## Why a server and not Container Apps
Every account, room, deed and leaderboard lives in SQLite with exactly one writer. Container Apps
offers temporary disk or a network file share; SQLite's write-ahead log is not safe on a network share.
So phase 1 is one VM with a managed data disk. Moving to PostgreSQL (needed for several servers, and
before any paid balance) is a separate piece of work: the engine's store is synchronous today.

## What is here
- `sockets.mjs` runs the Oracle world, chess, Truth Ave and Arena hubs unchanged on Node.
  Adds one runtime dependency, `ws`: hand-writing the WebSocket protocol would be the riskier choice.
- `server.mjs`, `Dockerfile`: the service. `main.bicep`, `cloud-init.yaml`: the infrastructure.
- `deploy.sh`: one command from Azure Cloud Shell. It asks before creating anything billable.

## Deploy a test environment
In https://shell.azure.com (Bash), clone the repo, check out this branch, then:
```sh
bash azure/deploy.sh azure-dev centralus
```
It prints a working HTTPS address on Azure's own hostname, so no DNS change is needed to test.

## Cost
Defaults match the 12-month free allowances where one exists: one B2ats v2 server (750 hours a month),
64 GiB Premium disks and one Standard registry. **Not free:** the public IP, key vault use, image
builds and traffic past the allowance. Free allowances are per account, so a second environment is billed.
Check Cost analysis the day after deploying. To stop paying for a test environment, delete its whole
resource group, which **also deletes its ledger disk**; `az vm deallocate` pauses only the server charge.

## Release and rollback
`deploy.sh` builds and records a new image, but cloud-init runs only on a VM's **first** boot. To move an
existing server to a new image, change the image in `/usr/local/sbin/blueback-start` with
`az vm run-command`, then `systemctl restart blueback`. Take a ledger backup first.

## Before real players
- Backups: schedule disk snapshots with the app stopped, or use SQLite's backup API; rehearse a restore.
- Alerts for CPU, disk, errors and spend; a budget cap in Cost Management.
- Pin the Node and Caddy images by digest. Load test on the real VM size.

## Differences from the live site
- Pedestrian street talk uses scripted lines: the live site uses Cloudflare's AI, which isn't on Azure.
- Accounts, rooms, ledgers and leaderboards start empty. Nothing is copied from Cloudflare.
- Device saves (AFK, gear, deeds) belong to one web address, so they don't appear on a new hostname.

## Verified, and not
Verified: `test-azure.mjs` with real sockets, a rehearsal of the image build steps, Bicep compilation.
**Not verified:** an actual Docker build, or anything running in an Azure subscription. No resources were created.
