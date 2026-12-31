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
