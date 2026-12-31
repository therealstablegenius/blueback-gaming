# Service cross-check — pilot inventory vs. blueprint and build map

**Date:** 2026-12-31. **Nature:** comparison only. `services.csv` and `policy.py`
are unchanged by this report; the reconciled list at the end is a proposal for
Howard's review, not an edit.

**Sources compared**

- `services.csv` in this folder — the pilot's 20 proposed services, each with
  one primary `blueprintRow`. `policy.py` enforces the same mapping as a closed
  list (`EXPECTED`), so the CSV and the policy script agree with each other by
  construction.
- Howard's blueprint, `~/workspace/azure-casino/AZURE-BLUEPRINT-2026-12-31.md`
  — seven rows of Microsoft services, his text.
- The build map, `~/workspace/azure-casino/AZURE-BUILD-MAP-2026-12-31.md` —
  what concretely gets built per row, standing on the 2026-12-28 audit
  (`AZURE-STATE-2026-12-28.md`).

## A. The service sets match exactly — 20 for 20

Every service named in the blueprint appears in the pilot inventory, and the
inventory names nothing the blueprint does not. Three are the same service
under a variant name:

| Blueprint name | Pilot inventory name |
|---|---|
| Azure SQL | Azure SQL Database |
| Storage Queues | Azure Queue Storage |
| Azure GPU virtual machines | Azure GPU compute |

One row label also varies: the blueprint's row is **Speech and AI**; the
pilot's row name everywhere (`services.csv`, `policy.py`, `blueprint.bicep`)
is **Speech**.

## B. Seven services sit in a different primary row than the blueprint assigns

The set agrees; the seating does not. In each case the pilot inventory (and
therefore `policy.py`'s closed map) assigns the service to a different primary
row than Howard's blueprint does.

| Service | Blueprint row | Pilot row | Reading |
|---|---|---|---|
| Microsoft Entra ID | Registrar | Operations | The build map (§1) builds the Registrar row on Entra identity — sign-in, enrollment, the later `AUTH_MODE=entra` flip. The blueprint's seating is the load-bearing one. |
| Azure Monitor | Reporting | Operations | Build map §6 makes Monitor the Reporting row's collection spine (progress, traffic, performance, errors). |
| Outlook | Operations | School | Build map §7 seats Outlook in Operations (scheduling, the platform mail surface). The pilot's School seating reflects its classroom use ("Schedule review sessions"). |
| Azure Blob Storage | Registrar **and** Broadcast | School | The only service the blueprint names in two rows. The pilot's single primary row is School because the pilot's own `storage.bicep` is a School-row module for reviewed materials — a pilot-local use the blueprint does not name. A one-primary-row inventory cannot express the blueprint's two rows. |
| Azure Queue Storage | Broadcast (as Storage Queues) | Registrar | The pilot's use is a grading-request buffer — a Registrar use the blueprint does not name. The blueprint's Broadcast row is where queues prepare bulletins. |
| Azure Functions | Broadcast | Registrar | Genuinely dual-row in the build map: the Registrar members API is a Function App (§1, §9), and Broadcast's prepare/review/distribute steps are Functions (§5). The blueprint names Functions only under Broadcast. |
| Azure Container Apps | Simulation | Broadcast | The pilot's use is a private bulletin review API. The build map seats Container Apps in Simulation (§3, session services) and runs Broadcast on Functions, Queues and Blob (§5) — no Container Apps. A pilot-local repurposing. |

## C. In the build map and the audit, but in neither the blueprint nor the inventory

| Item | Where it stands |
|---|---|
| **Cosmos DB** | The audited, working members store: free tier, Bicep compiles clean, round-trip harness 20/20 (2026-12-28). The blueprint names Azure SQL for the same Registrar duties. This is build-map **Gate G6** — Howard's decision. Until he decides, the working stack and the blueprint disagree and neither document should pretend otherwise. |
| **Azure Static Web Apps** | In the Part B payload (build map §9, 13:00 — SWA CLI deploy of the pages). Named in no blueprint row and absent from the inventory. |
| **Azure DevOps** | Gate G8 tooling (the repo/pipeline story), not a blueprint service. The org `bluebackgaming` probed 404 on 2026-12-28 and again on 2026-12-31 — it does not exist yet; creation is Howard's sign-in step. |
| **AMD Developer Cloud** | Playbook priority 1 (free proof before paid proof) for model evaluation. External to Azure; listed so the migration checklist does not lose it. |

## D. Reconciled services list — PROPOSED, awaiting Howard's word

Recommendation: adopt the blueprint's rows as canonical. The build map's
tagging scheme and per-row cost reckoning already assume them, and the
blueprint is Howard's architecture statement of 2026-12-31. The pilot's
divergent seatings are real uses, so they are recorded as **secondary uses**
rather than deleted. Two services are genuinely multi-row and are marked as
such.

| Service | Canonical row (blueprint) | Secondary use on record |
|---|---|---|
| Microsoft Teams | School | — |
| OneNote | School | — |
| SharePoint | School | — |
| Microsoft Entra ID | Registrar | Governance placement in the pilot inventory |
| Azure SQL Database | Registrar | — |
| Azure Blob Storage | Registrar | Broadcast (blueprint); School (pilot `storage.bicep` module) |
| Azure Container Apps | Simulation | Broadcast (pilot bulletin review API) |
| Azure Web PubSub | Simulation | — |
| PlayFab | Simulation | — |
| Azure AI Speech | Speech (blueprint: Speech and AI) | — |
| Microsoft Foundry | Speech | — |
| Azure GPU virtual machines | Speech | — |
| Azure Functions | Broadcast | Registrar (build map members API) |
| Storage Queues | Broadcast | Registrar (pilot grading-request buffer) |
| Power BI | Reporting | — |
| Microsoft Fabric | Reporting | — |
| Azure Monitor | Reporting | Operations placement in the pilot inventory |
| Outlook | Operations | School (pilot classroom scheduling) |
| Azure Key Vault | Operations | — |
| Microsoft Cost Management | Operations | — |

Pending Howard's decisions, not seated above: **Cosmos DB** (working stack;
Gate G6) and **Azure Static Web Apps** (Part B payload).

**What adopting this list later requires:** `services.csv` and `policy.py`'s
`SERVICES` map must change together — the policy script's closed list rejects
any reassignment on its own (`Duplicate, unknown or misassigned service`), and
its tests assert the current mapping. That is a deliberate, reviewed change
for a later pass, with the tests updated in the same pass. Nothing in this
report makes it.
