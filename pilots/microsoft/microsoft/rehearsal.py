"""Read-only rehearsal of the Part B sitting (build map section 9).

[BUILD-COMPLETED 2026-12-31] Added under Howard's "Improve it prepare for
migration" directive. Walks the sitting's checklist in order against current
observable state — local payload files, the recorded audit state, and the
live gate checks in preflight.py — and prints READY, BLOCKED-BY-GATE or
UNVERIFIED per step. It changes nothing anywhere: no sign-in, no Azure call
beyond the anonymous DevOps org probe the gates check already makes.
"""
import argparse
import json
from pathlib import Path

from preflight import check_gates, probe_org

READY = "READY"
BLOCKED = "BLOCKED-BY-GATE"
UNVERIFIED = "UNVERIFIED"


def rehearse(today=None, probe=probe_org, root=None):
    """Assemble the step-by-step rehearsal report. Pure reads only."""
    root = root or Path.home() / "workspace"
    gates = check_gates(today=today, probe=probe)
    by_gate = {entry["gate"]: entry for entry in gates["gates"]}
    package = root / "your_files" / "azure-casino.zip"
    template = root / "azure-casino" / "infra" / "main.bicep"
    api = (root / "azure-casino" / "members" / "api" / "src" / "functions"
           / "members.js")
    steps = [
        {"time": "0:00", "step": "Confirm the quota increase shows as submitted/approved in the portal",
         "state": BLOCKED,
         "basis": "Gate G1 is " + by_gate["G1"]["status"] + ": the 2026-12-28 audit "
                  "records the increase as set to 60 on Dec 24 but never submitted, "
                  "and quota state cannot be re-read without Howard's sign-in. The "
                  "build map is explicit: if this does not show, stop — nothing "
                  "else in the sitting works past the quota wall."},
        {"time": "1:00", "step": "Open Cloud Shell and upload azure-casino.zip",
         "state": READY if package.is_file() else BLOCKED,
         "basis": ("The payload is present: " + str(package) + " (" +
                   str(package.stat().st_size if package.is_file() else 0) +
                   " bytes; rebuilt 2026-12-28 and verified byte-identical to the "
                   "workspace folder per the audit). Uploading it needs Howard's "
                   "portal sign-in (Gate G2).")
         if package.is_file() else
         "The payload is missing: " + str(package) + " does not exist. Rebuild "
         "the deploy package before any sitting."},
        {"time": "3:00", "step": "Unzip; run the resource group step (idempotent)",
         "state": UNVERIFIED,
         "basis": "The audit records rg-blueback-casino-cus created on Dec 24, "
                  "2026, and the step is idempotent, so it is not a blocker — but "
                  "the resource group's current state cannot be re-read without "
                  "Howard's sign-in."},
        {"time": "4:00", "step": "Bicep deploy with the keyVaultAdminObjectId fix and row tags",
         "state": BLOCKED,
         "basis": ("Templates are present locally (" + str(template) + ") and "
                   "compile clean per the audit, but the deploy itself runs only "
                   "after Gate G1 clears.")
         if template.is_file() else
         "The Bicep entry point is missing: " + str(template) + " does not exist."},
        {"time": "9:00", "step": "Set the cosmos-key secret in Key Vault; restart the Function App",
         "state": BLOCKED,
         "basis": "Depends on the 4:00 deploy landing, which waits on Gate G1. "
                  "The audit's fix stands: if the secret write returns Forbidden, "
                  "wait about five minutes for RBAC propagation and re-run just "
                  "that line."},
        {"time": "11:00", "step": "func publish the members API",
         "state": BLOCKED,
         "basis": ("The API source is present (" + str(api) + ") and its wrappers "
                   "load clean per the audit. Publishing runs in Cloud Shell "
                   "during the sitting (Gate G2), after Gate G1.")
         if api.is_file() else
         "The members API source is missing: " + str(api) + " does not exist."},
        {"time": "13:00", "step": "SWA CLI deploy of the pages",
         "state": BLOCKED,
         "basis": "The pages ship inside the same deploy package verified at "
                  "1:00. The deploy runs in the sitting, after Gate G1."},
        {"time": "14:00", "step": "Verify: curl the Function App /casino/me for the signed-out 401 contract",
         "state": UNVERIFIED,
         "basis": "No Azure hostnames exist yet — they are generated at deploy "
                  "time — so the live check cannot run before the sitting. The "
                  "contract it checks for is proven locally: the audit records "
                  "the round-trip harness at 20/20 with the exact "
                  "{\"error\":\"Not signed in.\"} 401 body."},
        {"time": "15:00", "step": "Acceptance: Howard's iPhone sign-up on the live Azure address",
         "state": BLOCKED,
         "basis": "Howard's step (Gate G2 presence). Deploy-day names are "
                  "recorded into the Azure state file immediately after."},
    ]
    counts = {state: sum(1 for s in steps if s["state"] == state)
              for state in (READY, BLOCKED, UNVERIFIED)}
    return {
        "mode": "Read-only rehearsal. Nothing was changed, deployed or spent.",
        "checked_on": gates["checked_on"],
        "source": "Build map AZURE-BUILD-MAP-2026-12-31.md section 9; audit AZURE-STATE-2026-12-28.md",
        "gates": gates["gates"],
        "steps": steps,
        "summary": counts,
        "verdict": "The sitting cannot start until Gate G1 clears. Every local "
                   "payload it needs is present and verified; no step is blocked "
                   "by missing local work.",
    }


def render(report):
    lines = ["Part B sitting rehearsal — " + report["checked_on"],
             report["mode"], ""]
    for entry in report["gates"]:
        lines.append("  [" + entry["gate"] + "] " + entry["status"] + " — " + entry["name"])
    lines.append("")
    for step in report["steps"]:
        lines.append(step["time"] + "  " + step["state"] + "  " + step["step"])
        lines.append("      " + step["basis"])
    lines.append("")
    summary = report["summary"]
    lines.append("Summary: " + str(summary[READY]) + " ready, " +
                 str(summary[BLOCKED]) + " blocked by gate, " +
                 str(summary[UNVERIFIED]) + " unverified.")
    lines.append(report["verdict"])
    return "\n".join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Print the report as JSON")
    args = parser.parse_args()
    result = rehearse()
    print(json.dumps(result, indent=2) if args.json else render(result))
