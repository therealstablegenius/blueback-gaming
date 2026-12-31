"""Compare two calendar months of local USD cost details by blueprintRow."""
import argparse
from collections import Counter
import csv
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation, localcontext
import json
from pathlib import Path
import re

ROWS = ("School", "Registrar", "Simulation", "Speech", "Broadcast", "Reporting",
        "Operations", "Unallocated")
LABELS = {s.casefold(): s for s in ROWS}
REQUIRED = {"date", "costinbillingcurrency", "billingcurrencycode", "tags"}
ZERO = Decimal(0)


def unique(pairs):
    obj = {}
    for key, value in pairs:
        key = key.strip().casefold()
        if key in obj:
            raise ValueError("Duplicate key")
        obj[key] = value
    return obj


def amount(raw):
    value = str(raw).strip()
    if not re.fullmatch(r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[Ee][+-]?[0-9]{1,3})?", value):
        raise ValueError("Expected a decimal USD amount")
    n = Decimal(value)
    if n.as_tuple().exponent < -40 or n.adjusted() > 24:
        raise ValueError("Amount exceeds supported precision")
    return n if n else ZERO


def budgets(path):
    limits = dict.fromkeys(ROWS, ZERO)
    if path is not None:
        obj = json.loads(path.read_text(encoding="utf-8-sig"), parse_float=Decimal,
                         object_pairs_hook=unique)
        if not isinstance(obj, dict) or obj.keys() - LABELS.keys():
            raise ValueError("Budget must be an object keyed by known blueprint rows")
        for key, raw in obj.items():
            n = amount(raw)
            if n < 0:
                raise ValueError("Budgets cannot be negative")
            limits[LABELS[key]] = n
    return limits


def allocation(raw):
    if not raw.strip():
        return "Unallocated", "missing"
    try:
        tags = json.loads(raw, object_pairs_hook=unique)
    except (ValueError, RecursionError):
        return "Unallocated", "malformed"
    if not isinstance(tags, dict):
        return "Unallocated", "malformed"
    key = tags.get("blueprintrow")
    if key is None or isinstance(key, str) and not key.strip():
        return "Unallocated", "missing"
    label = LABELS.get(key.strip().casefold()) if isinstance(key, str) else None
    if not label:
        return "Unallocated", "unknown"
    return label, "explicit" if label == "Unallocated" else None


def period(raw):
    value = raw.strip()
    if re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        return date.fromisoformat(value).isoformat()[:7]
    if re.fullmatch(r"[0-9]{1,2}/[0-9]{1,2}/[0-9]{4}", value):
        return datetime.strptime(value, "%m/%d/%Y").date().isoformat()[:7]
    raise ValueError("Use YYYY-MM-DD or US M/D/YYYY for Date")


def display(n):
    if n is None:
        return None
    whole, _, fraction = format(n or ZERO, "f").partition(".")
    return whole + "." + fraction.rstrip("0").ljust(2, "0")


def review(paths, month, budget=None):
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}", month):
        raise ValueError("Use YYYY-MM for the review month")
    previous = (date.fromisoformat(month + "-01") - timedelta(days=1)).isoformat()[:7]
    months = [previous, month]
    limits = budgets(budget)
    totals, positive, counts, reasons = (Counter() for _ in range(4))
    sources = {}
    ignored = 0
    with localcontext() as ctx:
        ctx.prec = 96
        for file_id, path in enumerate(paths, 1):
            with path.open("r", encoding="utf-8-sig", newline="") as src:
                data = csv.reader(src, strict=True)
                fields = [h.strip().casefold() for h in next(data, [])]
                if len(fields) != len(set(fields)) or not REQUIRED.issubset(fields):
                    raise ValueError(f"File {file_id} needs unique headers and all required columns")
                for vals in data:
                    if not vals:
                        continue
                    where = f"File {file_id}, line {data.line_num}"
                    if len(vals) != len(fields):
                        raise ValueError(f"{where} has a different column count")
                    row = dict(zip(fields, vals))
                    try:
                        m = period(row["date"])
                    except ValueError:
                        raise ValueError(f"{where} has an invalid Date") from None
                    if m not in months:
                        ignored += 1
                        continue
                    if sources.setdefault(m, file_id) != file_id:
                        raise ValueError(f"Overlapping files for {m}. Use one extract per month.")
                    if row["billingcurrencycode"].strip().upper() != "USD":
                        raise ValueError(f"{where} requires USD in BillingCurrencyCode")
                    try:
                        n = amount(row["costinbillingcurrency"])
                    except (ValueError, InvalidOperation):
                        raise ValueError(f"{where} has an invalid CostInBillingCurrency") from None
                    label, issue = allocation(row["tags"])
                    if issue:
                        reasons[m, issue] += 1
                    totals[m, label] += n
                    positive[m, label] += max(n, ZERO)
                    counts[m, label] += 1

        if month not in sources:
            raise ValueError(f"No records for {month}. Missing data cannot establish zero cost.")
        baseline = previous in sources
        warnings = [] if baseline else [f"No records for {previous}. Month-to-month change unavailable."]
        for m in months:
            if counts[m, "Unallocated"]:
                warnings.append(f"{m} includes unallocated records. Check the blueprintRow tags.")

        def compare(labels, name):
            current = sum(totals[month, row] for row in labels)
            gross = sum(positive[month, row] for row in labels)
            prior = sum(totals[previous, row] for row in labels) if baseline else None
            delta = current - prior if baseline else None
            cap = sum(limits[row] for row in labels)
            flags = []
            if current > cap:
                flags.append("over_budget")
            if cap == 0 and gross > 0:
                flags.append("positive_charge_on_zero_budget")
            if baseline and delta > 0:
                flags.append("spend_increased")
            if name == "Unallocated" and counts[month, name]:
                flags.append("review_tags")
            return {"blueprintRow": name, "current_records": sum(counts[month, row] for row in labels),
                    "budget_usd": display(cap), "spend_usd": display(current),
                    "positive_charges_usd": display(gross), "vs_budget_usd": display(current - cap),
                    "previous_usd": display(prior), "change_usd": display(delta),
                    "change_pct": format(delta * 100 / prior, ".2f") if baseline and prior > 0 else None,
                    "flags": flags}

        rows = [compare([row], row) for row in ROWS]
        return {"month": month, "previous_month": previous, "currency": "USD",
                "warnings": warnings, "ignored_outside_period": ignored,
                "unallocated_records": {m: {k: reasons[m, k] for k in
                    ("missing", "unknown", "malformed", "explicit")} if m in sources else None for m in months},
                "total": compare(ROWS, "Total"), "rows": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs="+", help="One combined export or separate months")
    parser.add_argument("--month", required=True, help="YYYY-MM")
    parser.add_argument("--budget", type=Path, help="Local USD budget JSON. Unset rows default to zero.")
    parser.add_argument("--output", type=Path, help="New JSON output path. Defaults to standard output.")
    args = parser.parse_args()
    try:
        body = json.dumps(review(args.files, args.month, args.budget), indent=2, allow_nan=False)
        if args.output:
            with args.output.open("x", encoding="utf-8") as out:
                print(body, file=out)
        else:
            print(body)
    except (OSError, ValueError, InvalidOperation, OverflowError, csv.Error, RecursionError) as e:
        parser.error(str(e))


if __name__ == "__main__":
    main()
