# Blueback Gaming and Blueback Radio on Azure

The full casino, every 3D game, live multiplayer and the radio station on one
small VM. Play credits only (`DEMO_ONLY`). It runs beside the Cloudflare site
and does not change it. **Accounts, credits and records are separate**: nothing
is copied from or shared with bluebackgaming.com.

## Set it up once

1. In [Azure Cloud Shell](https://shell.azure.com) (Bash), signed in to the
   subscription you want billed:

   ```bash
   git clone --depth 1 https://github.com/therealstablegenius/blueback-gaming
   bash blueback-gaming/azure/setup.sh
   ```

   Azure sells out of small VMs in some regions. If it refuses, rerun with
   another: `LOCATION=eastus2 bash blueback-gaming/azure/setup.sh`
2. Save the seven printed values as repository **variables** (Settings > Secrets
   and variables > Actions > Variables). They are IDs, not passwords.
3. Run **Deploy casino to Azure** from the Actions tab. After that, every push
   to `main` deploys to Azure as well as Cloudflare.

The address is the `AZURE_HOST` value, over HTTPS.

## What it creates

Everything is in the `blueback-gaming` resource group: a `B2ats_v2` Linux VM,
two 64 GB disks (system and ledger), a static IP, private music storage, a private image registry, and
a sign-in for GitHub that has no stored password. Only ports 80 and 443 are
open. These are billable. Set a budget alert in Cost Management.

Delete the resource group to stop all charges. That also deletes the ledger.

## Differences from Cloudflare

- Pedestrians in the street-talk games use their scripted lines. The live AI
  replies come from Cloudflare Workers AI, which Azure does not have.
- One server, not a global edge network. Do not run a second copy against the
  same ledger disk: the ledger allows one writer.

## Running it

Run a command on the VM without opening SSH:

```bash
az vm run-command invoke -g blueback-gaming -n blueback-vm --command-id RunShellScript \
  --scripts 'cd /srv/blueback/config && docker compose ps && docker compose logs --tail 40 app'
```

- **Admin keys** are generated on the VM at first deploy, in
  `/srv/blueback/config/app.env`. They are never in Git or in the deploy log.
- **Backups**: before each deploy and nightly, kept 7 days in
  `/srv/blueback/data/backups`. They are on the same disk as the ledger, so also
  turn on Azure Backup or disk snapshots before the records matter.
- **Bad release**: a version that fails its health check is replaced by the
  previous one, and the deploy is marked failed.

## Blueback Radio

The stream is `https://<AZURE_HOST>/radio/live.mp3`. Use it in any player,
including the one on the station's site.

**Adding music**: in the Azure portal open the storage account (`AZURE_STORAGE`)
> Storage browser > Blob containers > `radio`, and upload into these folders:
`kc` (Kansas City artists, played most), `rotation`, `shows`, `ids` (recorded
station IDs). The station picks changes up within 5 minutes. **Until there is
music, it streams silence.** Upload only recordings you have the rights to stream.

- Track choice uses the built-in rules. There is no Ollama on this machine; it
  has too little memory for a model.
- Listeners are capped at 100 at once (`MAX_LISTENERS` in `vm-deploy.sh`). One
  listener uses about 58 MB an hour, and Azure bills for outbound data.
- AutoDJ only. Live shows and OBS are not connected yet.

## Test it locally

`npm install && npm run test:azure` (Node 24) covers every game file and short
link, two-player sessions in Truth Ave, the Oracle world and the arena, refused
cross-site sockets, and records surviving a restart.
