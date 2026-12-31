# Blueback Gaming Azure migration rehearsal

December 31, 2026 · Source efc95ff21561009557f1aeead637278f9a551e57 · Node 24.24.0

## Evidence

The isolated Azure Cloud Shell build passed 7 tests in azure/test-azure.mjs and 36 tests in the map, Institute, transport audio and engine suites. All 11,484 files matched a local staging copy with diff -qr. The separate module checker compared 1,272 files. The output directory measured 509,922,219 bytes with du -sb. Run bash azure/rehearse-games.sh in a disposable checkout with installed dependencies for a fresh build and tar round-trip. Cloud Shell testing does not establish Docker image parity, real player load, or live backup recovery.

## Hosting decision

Keep Cloudflare serving players. The free static app permits 250 MB per environment and its integrated API cannot proxy WebSockets. The school remains separate.

Microsoft.Compute registration succeeded. Central US, North Central US, East US 2 and West US 3 showed zero Basv2 family quota. Verify allocation for two Standard Basv2 family vCPUs and Standard_B2ats_v2 regional SKU eligibility before provisioning. The Central US B1ms and B2s alternatives had SKU restrictions despite unused BS family quota.

Central US USD retail rates from the Microsoft Retail Prices API, before credits, using 730 hours and 730/24 days. The current main.bicep defaults are one B2ats v2 Linux VM at $0.0106/hour, two P6 disks at $10.207/month each, Standard registry at $0.6666/day and a static IP at $0.005/hour. Baseline $52.08 per month. Backup and media storage, operations, network egress, monitoring and tax are additional. Do not run setup.sh without spending approval. A budget alert does not stop charges.

## Release checks

1. Compile the deployment image including the Rust chess module. Exercise each game, map startup, audio and interrupted sessions in browsers on mobile and desktop. Load test concurrent multiplayer reconnects on a private endpoint.
2. Restore a test backup to a separate disk and verify counts and balances. Keep one writer per ledger. The existing Azure implementation uses separate demo accounts and does not migrate Cloudflare player data. Establish and test an export and reconciliation process before switching writes.
3. Compare the delivered staging files to the verified package. Verify login, play credits, registrar separation, radio and external feed configuration. Check live speech separately because the Azure adapter currently uses scripted responses.
4. Keep the current origin available. Stop writes before final reconciliation. If counts differ, cancel the switch. If writes have occurred on the new origin, reconcile them before routing traffic back. Never run two writers against the same data.
