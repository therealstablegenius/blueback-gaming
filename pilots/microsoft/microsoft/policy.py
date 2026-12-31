"""Read-only local decision aid. No Azure policy, permissions or billing changes."""
import argparse
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
# Closed list. A renamed or reassigned service requires review of the mapping.
SERVICES = {
    "School": ("Microsoft Teams", "OneNote", "SharePoint", "Outlook", "Azure Blob Storage"),
    "Registrar": ("Azure SQL Database", "Azure Queue Storage", "Azure Functions"),
    "Simulation": ("Azure Web PubSub", "PlayFab"),
    "Speech": ("Azure AI Speech", "Microsoft Foundry", "Azure GPU compute"),
    "Broadcast": ("Azure Container Apps",),
    "Reporting": ("Power BI", "Microsoft Fabric"),
    "Operations": ("Microsoft Entra ID", "Microsoft Cost Management", "Azure Monitor", "Azure Key Vault")
}
BLUEPRINT = tuple(SERVICES)
EXPECTED = {service: row for row, services in SERVICES.items() for service in services}
FIELDS = {"Stage", "Service", "Proposed use", "Review before activation", "Access",
          "Pilot status", "blueprintRow", "owner", "environment"}


def read_inventory(folder=ROOT):
    with (folder / "services.csv").open(encoding="utf-8-sig", newline="") as source:
        data = csv.DictReader(source, strict=True)
        names = data.fieldnames or []
        if len(names) != len(FIELDS) or set(names) != FIELDS:
            raise ValueError("Missing, extra or duplicate inventory columns")
        return list(data)


def review(rows, requested_cents=0, cloud_request=False):
    """Only offline review can pass. Nothing in this function grants authorization."""
    if type(requested_cents) is not int or requested_cents < 0 or type(cloud_request) is not bool:
        raise ValueError("Use nonnegative whole cents and a true/false cloud request")
    seen = set()
    pending = {row: [] for row in BLUEPRINT}
    for entry in rows:
        if set(entry) != FIELDS or not all(isinstance(v, str) and v.strip() for v in entry.values()):
            raise ValueError("Incomplete or malformed inventory row")
        service = entry["Service"]
        row = entry["blueprintRow"]
        if service in seen or EXPECTED.get(service) != row:
            raise ValueError("Duplicate, unknown or misassigned service: " + service)
        seen.add(service)
        if entry["owner"] != "Howard Rice" or entry["environment"] != "pilot":
            raise ValueError("Unexpected owner or environment for " + service)
        if entry["Pilot status"] != "Unprovisioned" or entry["Access"] not in {"Verified", "Unverified"}:
            raise ValueError("Review status for " + service)
        if entry["Access"] != "Verified":
            pending[row].append(service)
    if seen != set(EXPECTED):
        raise ValueError("Missing services: " + ", ".join(sorted(set(EXPECTED) - seen)))
    missing = sum(len(items) for items in pending.values())
    denied = []
    if cloud_request or requested_cents:
        if missing:
            denied.append(f"Access remains unverified for {missing} services")
        if requested_cents:
            denied.append("The approved new spending limit is zero")
        if cloud_request:
            denied.append("Cloud integration is disabled, including no-charge trials")
    return {
        "decision": "DENIED" if denied else "OFFLINE_REVIEW_ONLY",
        "budget_limit_cents": 0, "requested_cents": requested_cents,
        "cloud_request": cloud_request, "spending_authorized": False,
        "cloud_integration_authorized": False, "denial_reasons": denied,
        "all_access_marked_verified": missing == 0,
        "unverified_services": missing, "unverified_by_row": pending,
        "scope": "Local inventory review only. No Azure billing controls are applied."
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--request-cents", type=int, default=0, help="Hypothetical new USD cost in whole cents")
    parser.add_argument("--review-cloud", action="store_true", help="Simulate a cloud request locally")
    args = parser.parse_args()
    try:
        result = review(read_inventory(), args.request_cents, args.review_cloud)
    except (ValueError, OSError, csv.Error) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))
    raise SystemExit(1 if result["decision"] == "DENIED" else 0)
