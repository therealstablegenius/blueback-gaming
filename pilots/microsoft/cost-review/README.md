# Monthly Azure cost review

Run this local check against cost details you already have. It reads CSV files and prints aggregate JSON. It never signs in, makes API calls, sends notifications, schedules reviews or changes spending. The included budget is **$0 for every row**. A review flag cannot enforce a spending cap.

## Try the synthetic example

Use Python 3.9 or newer in this directory. No package installation is needed.

```sh
python3 -B review.py --month 2026-02 synthetic-costs.csv --budget budget.json
python3 -B -m unittest -v test_review
```

Compare the output with `synthetic-review.json`. The fictional February total is $16 against $12 in January, up $4 (33.33%). Of the $16, $1 lacks a recognized allocation. A $2 Broadcast charge and a matching credit net to zero. The original positive charge still triggers review. All amounts in the example are invented.

## Review a real month

1. Choose two complete, consecutive months from the same billing scope and cost basis. Keep local files in a private, unsynced directory. Treat raw cost details and aggregate totals as sensitive.
2. Copy `budget.json` and enter the approved USD limit for each row for the requested month. Omitted limits and an omitted budget file default to zero. Negative limits, duplicate names and unknown categories stop the review.
3. Replace the period and paths below. Supply one CSV containing both periods or one file per month. Use a new output filename. Omit `--output` to print only. Keep the example data separate from real exports.

```sh
python3 -B review.py --month 2026-02 january.csv february.csv --budget approved-february.json --output review-2026-02.json
```

4. Check the report against the export's total for that calendar month. Inspect individual row flags even if the combined budget has headroom. Review unknown allocations in the original file. A valid report returns exit code 0 even if it contains flags. Invalid input returns 2.

## Required CSV columns

Use UTF-8 comma-separated files with a header row. Extra columns are ignored. Header and tag comparisons ignore case and surrounding spaces.

- `Date` accepts YYYY-MM-DD or US M/D/YYYY. Calendar months come from this date. Records outside the requested and preceding months are counted and skipped.
- `CostInBillingCurrency` takes decimal amounts without currency symbols or grouping separators. Credits are negative. The review preserves sub-cent values.
- `BillingCurrencyCode` must be USD in both months. Missing or different currencies stop the review. There is no exchange-rate conversion.
- `Tags` contains a JSON object such as `{"blueprintRow":"Speech"}`. Recognized rows are School, Registrar, Simulation, Speech, Broadcast, Reporting, Operations and Unallocated. Blank, malformed, unknown or explicitly unallocated tags remain in totals under Unallocated. The report counts each reason separately.

## Interpret the output

- Amounts are decimal strings in USD. `spend_usd` includes credits. A positive `vs_budget_usd` means spending exceeds the limit. `positive_charges_usd` excludes credits. A positive charge on a zero budget is flagged even after a refund.
- A positive `change_usd` triggers `spend_increased` for any increase from the preceding calendar month. A nonpositive prior total makes `change_pct` unavailable. A value of 50.00 means a 50% increase.
- No records for the target month stops the run. An absent prior month yields a warning and null comparisons. In an available month, a category with no matching records contributes zero. This assumes complete input.
- Overlapping months across files are rejected to prevent double counting. The tool cannot detect incomplete exports, duplicate lines within one file, or changes in billing scope or accounting basis. It uses the supplied headers and tag convention. Tests used synthetic data only.

## Addendum — 2026-12-31: the real Azure budget of record, and what stays synthetic

[BUILD-COMPLETED 2026-12-31, under Howard's "Improve it prepare for migration" directive.]

The subscription's actual figures, from the 2026-12-28 audit, are recorded in
[`azure-budget.json`](azure-budget.json): the Azure Cost Management budget
**Blueback-Gaming-Stage-1 allows $100 per month** at subscription level, and
the **$200 credit expires 2027-01-21**, as does the paid Standard Support
plan. Those are the real numbers the migration prepares against.

`budget.json` in this folder is **not** that budget, and it deliberately
stays at $0 for every row. It holds this tool's local per-row review limits
for the pilot, and the pilot is unprovisioned under a $0 new-spending rule —
any positive charge reviewed against it is flagged, which is the behavior
the tests assert. The $100 subscription budget has no per-row split: no
allocation of it across blueprint rows has been decided, and this folder
does not invent one. When Howard allocates the $100 across rows, per-row
limits for real exports are set at that time, in a private budget file kept
out of the repository.

`synthetic-costs.csv` and `synthetic-review.json` are **synthetic fixtures**
— invented amounts that exist only to test `review.py`. No real Azure costs
exist yet: nothing is deployed in Azure, so there are no real cost rows to
review. The first real export, when the Part B sitting has landed and a
billing cycle exists, is handled by the "Review a real month" steps above.
