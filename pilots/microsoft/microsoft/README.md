# Blueback University Microsoft pilot

**Offline only. New cloud spending is $0.** The pilot is unprovisioned. Existing accounts, licenses, quotas, regions and permissions are unverified. These files do not sign in, deploy, send messages or upload student records. Signal Lab runs independently.

## Run the local checks

In this directory, use Python 3.9 or later. No packages or credentials are needed.

```sh
python3 -B preflight.py --sockets 24 800 801 10000
python3 -B policy.py
python3 -B -m unittest -v test_preflight test_policy
```

The first command prints JSON. Omit `--sockets` to reproduce `sample-report.json`. The script checks both Bicep source files, the inventory and query headings. It rejects inputs outside 0–10,000. The second command lists outstanding access checks by row. The third runs the local regression tests.

## Check a proposed request without sending it

Run `python3 -B policy.py --request-cents 1` to simulate one cent of new spending. Run `python3 -B policy.py --review-cloud` to simulate integration at zero cost. Both requests return `DENIED` with exit code 1. An invalid inventory or amount returns exit code 2. A successful local review returns exit code 0 and `OFFLINE_REVIEW_ONLY`.

All 20 services start unverified. Changing every access entry to `Verified` would only clear the inventory checklist. The offline rule still denies integration and new spending. This script cannot grant access, enforce an Azure spending limit, stop resources or change a subscription.

## Read the results

The Web PubSub exercise assumes 1,000 concurrent sockets per unit and a target of 80%, or 800 per unit. Divide the socket count by 800, round up and choose the first listed size that fits from 1, 2, 5, 10, 20, 50 or 100 units. Zero demand selects zero units.

For 10,000 synthetic connections, the minimum is 13 units. The model selects 20 and distributes 500 counters per unit. It opens no sockets. Count connections from multiple tabs or devices separately. A simulated character needs a connection only if the application assigns it one. Real sizing needs measured message rates, recipients per message, reconnection bursts, latency and region-specific limits. Verify the available tiers before using the model for procurement.

## Review the aggregate CSV locally

In a local Power Query editor, create a blank query and paste `SignalLab.pq` into Advanced Editor. Replace `LocalCSV` with an absolute path to the aggregate Signal Lab export on a local, unsynced drive. Keep the report local. Avoid network drives and online refresh.

The query accepts only the eight aggregate headings, validates six count columns and converts percentage points to a percentage. Both 75 and 75% display as 75%. A blank percentage remains unknown. Device sessions can include repeats. Keep results at the lab level and avoid identifying individuals in small groups. The M script has been checked as text only. Its execution in Power Query remains unverified.

## Review the proposed services

`services.csv` assigns each of 20 proposed services to one primary `blueprintRow`. The seven rows are School, Registrar, Simulation, Speech, Broadcast, Reporting and Operations. Every entry records `owner` as Howard Rice and `environment` as pilot. These are planning labels. No tenant settings have changed.

`blueprint.bicep` is a subscription-level proposal. Its seven resource groups use the names `rg-blueback-<row>-pilot` with the row name in lowercase. Each group uses the deployment location and the three tags from the inventory. The `enablePilot` switch defaults to false. The optional School storage module requires a second switch, `enableReviewedStorage`, which also defaults to false. This plan leaves all other services in the inventory unprovisioned.

`storage.bicep` proposes a resource-group module for the School row. Every resource depends on the disabled-by-default `enablePilot` switch. The proposal includes Standard LRS storage, one private container, a managed identity and a container-scoped Storage Blob Data Reader grant. It includes no compute, keys, public access, private endpoint or writer permissions. Local redundancy leaves regional recovery unresolved.

The account and identity support native resource tags. The container stores the same labels in metadata, and the role assignment records them in its description. Only native tags can be used directly for Azure cost grouping. The preflight checks this module’s source text. The separate [offline check](../../../.github/workflows/microsoft-pilot-check.yml) compiles both templates and verifies the conditions on every resource. Azure provider validation remains pending.

A future instructor application would need a private network path and DNS, restricted use of the identity, instructor authorization and a separate controlled upload process. Review inherited access, provider validation, naming, region, prices and a shutdown plan before seeking separate authorization. Budget alerts alone cannot enforce a spending cap. Leave the template undeployed under the current $0 limit.
