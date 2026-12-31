# Blueback University Microsoft pilot

Run the four Signal Lab exercises, review the proposed Microsoft services and test the cost model locally. This branch adds no deployment workflow. The pilot uses a **$0 new spending limit** and leaves cloud integration disabled.

## Try Signal Lab

Open [Blueback-Signal-Lab.html](Blueback-Signal-Lab.html) from a local checkout in a modern browser. Try rerouting the shuttle, checking the traffic bulletin, reconciling a payment and timing a narration sample. **Lab report** downloads a practice record to the device. Use fictional information and keep downloaded files private.

The administrator reviewer stays in the private pilot package. It relies on local device access controls and has no sign-in. Keep reports and billing exports outside this repository.

## Check the pilot

From this directory, use Python 3.9 or later. The checks require no account, network connection or external packages.

```sh
(cd microsoft && python3 -B -m unittest -v test_preflight test_policy)
(cd cost-review && python3 -B -m unittest -v test_review)
(cd microsoft && python3 -B preflight.py && python3 -B policy.py)
(cd cost-review && python3 -B review.py --month 2026-02 synthetic-costs.csv --budget budget.json)
```

The [service inventory](microsoft/services.csv) lists 20 proposed services across seven areas. All 20 have unverified access and remain unprovisioned for this pilot. The [Microsoft review](microsoft/README.md) covers the proposed resource groups, optional school storage and the Power Query import for aggregate data. Both deployment switches default to false. The Python checks inspect Bicep source locally. The [GitHub check](../../.github/workflows/microsoft-pilot-check.yml) also compiles both templates and verifies the disabled switches in the compiled output. Neither step signs in to Azure or verifies subscription permissions.

The [cost review](cost-review/README.md) uses synthetic data. The local policy rejects cloud activation and new spending, including a simulated one-cent request. It has no connection to Azure billing and cannot enforce a subscription limit.

## Addendum — 2026-12-31: migration preparation pass

[BUILD-COMPLETED 2026-12-31, under Howard's "Improve it prepare for migration"
directive. Preparation and verification only: nothing was deployed, no Azure
state changed, nothing was spent, and Howard's gates stand — G1 (quota
submission), G5 (PlayFab studio), G8 (DevOps org creation), G9 (traffic
cutover).]

What improved:

1. **Service cross-check** — [`microsoft/crosscheck.md`](microsoft/crosscheck.md)
   compares the inventory against Howard's blueprint and the build map. The
   service sets match exactly (20 for 20); seven services sit in a different
   primary row than the blueprint assigns, and Cosmos DB and Azure Static Web
   Apps stand in the build map but in neither document. A reconciled list is
   proposed there for Howard's review. `services.csv` and `policy.py` are
   unchanged — adopting the reconciled list later means changing both
   together, with their tests, in one reviewed pass.
2. **Gates in preflight** — `python3 -B preflight.py --gates` now reports the
   migration gates by name: G1 and G5 as UNVERIFIED (they cannot be read
   without Howard's sign-in, and the report says why), G8 from a live probe
   of the DevOps org address, and the $200 credit expiry (2027-01-21) with
   days remaining. The default planning report is unchanged and still
   reproduces `sample-report.json`. Covered by `test_gates.py`.
3. **Part B rehearsal** — `python3 -B rehearsal.py` walks the build map's
   Part B sitting checklist in order against observable state and prints
   READY, BLOCKED-BY-GATE or UNVERIFIED per step. Read-only; it changes
   nothing. `--json` prints the machine-readable report. Covered by
   `test_rehearsal.py`.
4. **Real budget of record** — [`cost-review/azure-budget.json`](cost-review/azure-budget.json)
   records the audited figures: budget Blueback-Gaming-Stage-1 at $100/month,
   the $200 credit expiring 2027-01-21. `budget.json` stays at $0 per row on
   purpose — those are the pilot's local review limits, not the subscription
   budget, and no per-row split of the $100 has been decided. See the
   cost-review README addendum. The synthetic fixture is labeled synthetic
   there in plain words.
5. **Signal Lab pilot desk** — Blueback-Signal-Lab.html gains a "Migration
   pilot desk" panel beside the instructor results: load the tools' JSON
   reports (preflight, policy, cost review, gates, rehearsal) and read them
   together in one view. Local files only, read-only rendering, in the lab's
   existing style.

Updated check list, from this directory:

```sh
(cd microsoft && python3 -B -m unittest -v test_preflight test_policy test_gates test_rehearsal)
(cd cost-review && python3 -B -m unittest -v test_review)
(cd microsoft && python3 -B preflight.py && python3 -B policy.py)
(cd microsoft && python3 -B preflight.py --gates && python3 -B rehearsal.py)
(cd cost-review && python3 -B review.py --month 2026-02 synthetic-costs.csv --budget budget.json)
```
