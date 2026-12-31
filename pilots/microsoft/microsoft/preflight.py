"""Offline Signal Lab planning. Python 3.9+ with no third-party packages."""
import argparse
import csv
import json
import re
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

from policy import BLUEPRINT, EXPECTED, read_inventory, review
ROOT = Path(__file__).resolve().parent
PER_UNIT = 1000
TARGET_PCT = 80
USABLE = PER_UNIT * TARGET_PCT // 100
TIERS = (1, 2, 5, 10, 20, 50, 100)
LIMIT = 10000
SCENARIOS = (0, 24, 800, 801, 1600, 1601, 4000, 4001, 8000, 8001, LIMIT)
AGGREGATE = ("lab", "device_sessions", "completed_sessions", "missing_sessions",
             "unstarted_sessions", "attempted_incomplete_sessions", "total_attempts", "completion_pct")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def plan(sockets):
    """Distribute synthetic counters evenly, opening no real connections."""
    require(type(sockets) is int and 0 <= sockets <= LIMIT,
            f"Choose an integer from 0 to {LIMIT} concurrent sockets")
    minimum = (sockets + USABLE - 1) // USABLE
    tier = next(t for t in (0,) + TIERS if t >= minimum)
    counts = [0] * tier
    for i in range(sockets):
        counts[i % tier] += 1
    return {"simulated_sockets": sockets, "minimum_units": minimum, "tier_units": tier,
            "target_capacity": tier * USABLE, "headroom_to_target": tier * USABLE - sockets,
            "peak_per_unit": max(counts, default=0), "unit_loads": counts}


def check_template(source):
    """Static checks specific to storage.bicep. They do not compile Bicep."""
    lines = [s.strip() for s in source.splitlines() if s.strip() and not s.strip().startswith("//")]
    require("targetScope = 'resourceGroup'" in lines and
            [s for s in lines if s.startswith("param ")] == ["param enablePilot bool = false"],
            "The resource group module must default to disabled")
    require(not any(re.match(r"(module|output|extension|import)\b", line) for line in lines),
            "Review additional Bicep dependencies or outputs")
    starts = [i for i, line in enumerate(lines) if re.match(r"resource\b", line)]
    resources = [
        ("account", "Microsoft.Storage/storageAccounts@2023-05-01"),
        ("reviewed", "Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01"),
        ("instructorReader", "Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31"),
        ("readExercises", "Microsoft.Authorization/roleAssignments@2022-04-01"),
    ]
    require([lines[i] for i in starts] ==
            ["resource %s '%s' = if (enablePilot) {" % (symbol, kind) for symbol, kind in resources],
            "Check the four conditional resource declarations")
    header = lines[:starts[0]]
    require({"var labels = {", "blueprintRow: 'School'", "owner: 'Howard Rice'",
             "environment: 'pilot'", "var readerRole = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '2a2b9908-6ea1-4ae2-8e65-a410df84e7d1')"}.issubset(header),
            "Check pilot tags and Blob Data Reader role")
    account, container, identity, grant = [
        lines[i:j] for i, j in zip(starts, starts[1:] + [len(lines)])]
    require({"tags: labels", "name: 'Standard_LRS'", "kind: 'StorageV2'",
             "publicNetworkAccess: 'Disabled'", "allowBlobPublicAccess: false",
             "allowSharedKeyAccess: false", "supportsHttpsTrafficOnly: true",
             "minimumTlsVersion: 'TLS1_2'", "networkAcls: {", "bypass: 'None'",
             "defaultAction: 'Deny'"}.issubset(account), "Check storage safeguards")
    require({"metadata: labels", "publicAccess: 'None'"}.issubset(container),
            "Container must be private and labeled")
    require("tags: labels" in identity and {"scope: reviewed", "roleDefinitionId: readerRole",
            "principalType: 'ServicePrincipal'",
            "principalId: enablePilot ? instructorReader!.properties.principalId : ''"}.issubset(grant)
            and any(s.startswith("description: ") and all("labels." + k in s for k in
                    ("blueprintRow", "owner", "environment")) for s in grant),
            "Check the container reader identity and assignment scope")


def check_foundation(source):
    """Check the known offline subscription blueprint and both disabled switches."""
    lines = [line.strip() for line in source.splitlines()
             if line.strip() and not line.strip().startswith("//")]
    expected = [
        "targetScope = 'subscription'",
        "param enablePilot bool = false",
        "param enableReviewedStorage bool = false",
        "var rows = [", *[f"'{name}'" for name in BLUEPRINT], "]",
        "resource groups 'Microsoft.Resources/resourceGroups@2022-09-01' = [for row in rows: if (enablePilot) {",
        "name: 'rg-blueback-${toLower(row)}-pilot'",
        "location: deployment().location", "tags: {", "blueprintRow: row",
        "owner: 'Howard Rice'", "environment: 'pilot'", "}", "}]",
        "module schoolStorage './storage.bicep' = if (enablePilot && enableReviewedStorage) {",
        "name: 'bu-school-storage-pilot'", "scope: groups[0]", "params: {",
        "enablePilot: enablePilot && enableReviewedStorage", "}", "}",
    ]
    logic = [line for line in lines if not line.startswith("@description(")]
    require(logic == expected, "Review blueprint resource groups, switches, tags or module scope")


def check_inventory(rows):
    return review(rows)


def review_files(folder=ROOT):
    check_foundation((folder / "blueprint.bicep").read_text(encoding="utf-8"))
    check_template((folder / "storage.bicep").read_text(encoding="utf-8"))
    policy = check_inventory(read_inventory(folder))
    query = (folder / "SignalLab.pq").read_text(encoding="utf-8")
    require("File.Contents(" in query and "Web.Contents(" not in query
            and all('"' + name + '"' in query for name in AGGREGATE), "Check CSV import contract")
    return policy


def check_files(folder=ROOT):
    review_files(folder)
    return len(EXPECTED)


def report(scenarios):
    policy = review_files()
    return {
        "mode": "Offline planning only", "new_cloud_spend_usd": 0,
        "services_reviewed_locally": len(EXPECTED), "account_access": "No live verification",
        "policy": policy,
        "pilot_status": "Unprovisioned", "template": "Bicep source checks passed. Compilation is a separate GitHub check. Azure provider validation is pending.",
        "blueprint_rows": BLUEPRINT, "owner": "Howard Rice", "environment": "pilot",
        "assumptions": {"sockets_per_unit": PER_UNIT, "target_pct": TARGET_PCT,
                        "simulation_limit": LIMIT, "target_by_units": {t: t*USABLE for t in TIERS}},
        "model": [plan(n) for n in scenarios],
        "limitations": "Synthetic counters only. No network load, latency, throughput, quota or license test."
    }


# [BUILD-COMPLETED 2026-12-31] Migration gates section, added under Howard's
# "Improve it prepare for migration" directive. The planning report above is
# untouched; this section only reads public or recorded state and changes
# nothing anywhere.
CREDIT_EXPIRES = date(2027, 1, 21)
ORG_URL = "https://dev.azure.com/bluebackgaming"


def probe_org(url=ORG_URL, timeout=10):
    """HTTP status for the Azure DevOps org page, or None if unreachable."""
    request = urllib.request.Request(url, headers={"User-Agent": "blueback-preflight"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code
    except (urllib.error.URLError, OSError):
        return None


def check_gates(today=None, probe=probe_org):
    """Report the migration gates by name. Statuses are read, never assumed.

    G1 and G5 cannot be read without Howard's sign-in, so they report
    UNVERIFIED with the reason. G8 is probed live. The credit line is dated
    arithmetic from the 2026-12-28 audit, not a billing reading.
    """
    today = today or date.today()
    status = probe()
    if status is None:
        org_state, org_detail = "UNVERIFIED", (
            "The probe could not reach dev.azure.com from this machine, so the "
            "organization's existence is unverified from here. The 2026-12-28 "
            "audit probe and a repeat probe on 2026-12-31 both answered 404.")
    elif status == 404:
        org_state, org_detail = "NOT_FOUND", (
            "https://dev.azure.com/bluebackgaming answered HTTP 404: the "
            "organization does not exist yet. Creating it is Howard's sign-in "
            "step (build map Gate G8).")
    else:
        org_state, org_detail = "RESPONDS", (
            f"https://dev.azure.com/bluebackgaming answered HTTP {status}. "
            "An anonymous probe cannot confirm ownership or contents; verify "
            "signed in before relying on it.")
    return {
        "checked_on": today.isoformat(),
        "gates": [
            {"gate": "G1", "name": "App Service quota increase (value 60) submission",
             "status": "UNVERIFIED",
             "detail": "Quota state cannot be read without Howard's Azure sign-in. "
                       "The 2026-12-28 audit records the increase as set to 60 on "
                       "Dec 24 but never submitted; submission waits on his "
                       "Microsoft Authenticator approval. This is the critical path."},
            {"gate": "G5", "name": "PlayFab studio 'Blueback Gaming' and title creation",
             "status": "UNVERIFIED",
             "detail": "No PlayFab Title ID exists in the record and studio "
                       "existence cannot be checked without Howard's PlayFab "
                       "sign-in. Creation is his step (build map Gate G5)."},
            {"gate": "G8", "name": "Azure DevOps organization 'bluebackgaming'",
             "status": org_state, "detail": org_detail},
            {"gate": "CREDIT", "name": "$200 Azure credit and Standard Support expiry",
             "status": "DATED", "expires": CREDIT_EXPIRES.isoformat(),
             "days_remaining": (CREDIT_EXPIRES - today).days,
             "detail": "Per the 2026-12-28 audit: the $200 credit and the $100 "
                       "Standard Support plan both expire 2027-01-21. The Part B "
                       "sitting is the only step that must land before then to "
                       "use the credit."},
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sockets", type=int, nargs="+", default=SCENARIOS,
                        help="Concurrent synthetic socket counts from 0 through 10000")
    parser.add_argument("--gates", action="store_true",
                        help="Print the migration gates report instead of the planning model")
    args = parser.parse_args()
    try:
        output = check_gates() if args.gates else report(args.sockets)
    except (ValueError, OSError, KeyError, TypeError, csv.Error) as error:
        parser.error(str(error))
    print(json.dumps(output, indent=2))
