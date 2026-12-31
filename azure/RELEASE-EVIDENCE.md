# Azure gaming release evidence · December 31, 2026

The active public origin remains Cloudflare. These checks concern the separate Azure staging candidate. Do not infer that Azure is live from an infrastructure deployment or a successful build.

| Check | Result |
| --- | --- |
| Original build at efc95ff | 11,484 files matched after packaging and extraction |
| Recovered voice assets | 1,038 additional files from 5acdfb95, existing coverage test passed |
| Repaired application | 655 tests passed, three image tests skipped in GitHub Actions |
| Separate Pillow rerun in Azure Cloud Shell | 14 passed, zero skipped, including those three |
| Azure container | 543,690,437 bytes, startup and six routes returned 200 |
| Traffic check | Counts HTML and error requests without persisting raw unknown paths |
| Radio test | Synthetic tone reached the test stream |
| Dedicated VM | Central US, Standard_D2als_v7, NVMe data disk mounted on /srv/blueback |
| Billing | $110 monthly alert budget, not a cap. Estimated base cost $103.03/month before variable charges |
| Application release | Check the [deployment job](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53040320237) for current status |

The earlier $52.08 estimate in GAME-MIGRATION.md applies to the unavailable B2ats v2 configuration only. The deployed server costs $0.0804 per hour for compute before credits. The registry and persistent disks accrue their own charges.

[Traffic reporting instructions](TRAFFIC.md) apply after the app container is live. Exclude initial smoke tests when interpreting early traffic. No Cloudflare player records, student registrations, balances or media libraries have been imported. The Azure application is play-credit only. Confirm the source of truth and validate independent, quiescent SQLite snapshots with compare-snapshots.mjs before any account transition.
