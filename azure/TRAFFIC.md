# Private traffic report for Azure games

Run from Azure Cloud Shell signed in to the gaming subscription. This command needs VM Run Command permission. It does not issue a public admin key.

```bash
az vm run-command invoke --resource-group rg-blueback-games-efc95ff --name blueback-vm --command-id RunShellScript --scripts 'cd /srv/blueback/config && docker compose exec -T app node azure/traffic.mjs 7' --query 'value[0].message' -o tsv
```

Replace 7 with any number from 1 to 90 for UTC calendar days including today. The first table shows requests, pageviews, 4xx and 5xx by day. Missing metrics mean no count was recorded. The second table ranks up to 20 pages by successful HTML GET responses. A short route without a corresponding packaged HTML filename appears under other. Reports count visits to the Azure origin only. Cloudflare cache hits, WebSocket activity and in-game events are outside the report. Repeat views, automated clients and deployment tests can contribute. These are not unique visitor or concurrent player counts.

The app flushes every 15 seconds and on normal shutdown. A crash can lose unflushed totals. Daily buckets live in traffic.sqlite on the attached data disk, apart from player accounts. Only recognized packaged page names and counts are stored. Raw visitor addresses, cookies, query parameters and unknown paths are excluded. Historical copies can remain in existing backup retention. The reporting command prints only summary rows.

## Validation

1. Open the game homepage, then a named game. Wait 15 seconds.
2. Run the command. Verify the expected pages advanced and inspect error totals.
3. If the report fails, check the container logs for a database error, verify the disk is mounted, and check free space. Do not recreate the ledger disk.
4. If main is deployed again, verify it includes the analytics code first. The Azure pilot runs from a separate branch.
