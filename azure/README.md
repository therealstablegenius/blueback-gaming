# Blueback Gaming and Blueback Radio on Azure

The full casino, every 3D game, live multiplayer and the radio station on one
small VM. Play credits only (`DEMO_ONLY`). It runs beside the Cloudflare site
and does not change it. **Accounts, credits and records are separate**: nothing
is copied from or shared with bluebackgaming.com.

## Set it up once

Open [Azure Cloud Shell](https://portal.azure.com/?feature.azureconsole.shell=bash#cloudshell)
signed in to the account you want billed, and paste:

```bash
git clone --depth 1 https://github.com/therealstablegenius/blueback-gaming blueback-azure
bash blueback-azure/azure/setup.sh
```

It asks you to type `yes` before creating anything and to sign in to GitHub
once. It then finds a region with the server in stock, builds everything, sets a
$50 monthly budget with email alerts, saves the settings to this repository and
starts the first deploy. It is safe to run again.

A budget **alerts**; it does not stop charges. After setup, every push to `main`
deploys to Azure as well as Cloudflare. Options: `LOCATION`, `VM_SIZE`, `BUDGET`,
`ALERT_EMAIL`, for example `BUDGET=75 bash blueback-azure/azure/setup.sh`.

## What it creates

Everything is in the `blueback-gaming` resource group: a `B2ats_v2` Linux VM,
two 64 GB disks (system and ledger), a static IP, private music storage, a private image registry, and
a sign-in for GitHub that has no stored password. Only ports 80 and 443 are
open. These are billable.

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
- **Backups**: before each deploy and nightly. Seven days stay on the server and
  30 days in the private `backups` storage container. To restore, stop the `app`
  service, copy a backup over `/srv/blueback/data/blueback.sqlite`, delete the
  `-wal` and `-shm` files beside it, and start `app` again.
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

## Voice storage only (no server)

The reserve's voice recordings can live in Azure without anything above. In
[Azure Cloud Shell](https://portal.azure.com/?feature.azureconsole.shell=bash#cloudshell), signed in to the account you want billed, paste:

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/therealstablegenius/blueback-gaming blueback-voices
git -C blueback-voices sparse-checkout set azure
bash blueback-voices/azure/voices.sh
```

It asks you to type `yes`, then creates one storage account in the `blueback-voices` resource group, sets $10 budget alerts and connects
GitHub. **Alerts don't stop charges.** Delete that resource group to stop them; that also deletes the recordings in it.

- `reserve` (private): every reserve recording. `.github/workflows/reserve-voices.yml` fills it on each push that changes `reserve/`, and
  records any line that has no recording yet.
- `voices` (each file readable by its address): for released episodes. Nothing uses it yet.
- Its settings are called `VOICE_...`, not `AZURE_...`, so this never starts the server deploy.
