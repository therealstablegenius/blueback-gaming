# PeerPay — Approver Roster & Limits (Howard to confirm)

Prepared 2026-12-18. **Decided by Howard 2026-12-18: option 3 —
Howard-only, full $1,000 range, single approval.** Config confirmed in
`../config/approvers.json` (dualControlAboveCents at the $1,000
ceiling; 15-minute expiry stands). The dual-control mechanism remains
in code: naming a second approver and lowering the threshold
re-enables it without code changes. Analysis kept as decision record.

## Proposed roster

| Approver | Limit | Role |
|---|---|---|
| Howard Rice (`howard`) | $1,000 (full range) | Owner; sole approver at or below $500 |
| Second approver (TBD) | $1,000 proposed | Required co-approver above $500 |

Policy: dual control above **$500**, request + authorization expiry
**15 minutes** each, requester cannot be the second approver.

## Why a second person matters

Above $500, dual control means a compromised account, a mistaken tap,
or a pressured moment cannot move the money alone. The second approver
should be someone Howard trusts with a veto — family, business partner,
bookkeeper, attorney — who can actually be reached when a payout is
waiting, since approvals expire in 15 minutes.

## Howard's three options

1. **Name a second approver** (recommended): give the name/id and
   their limit; roster activates, full $10–$1,000 range works.
2. **Howard-only, cap at $500**: set dual-control threshold as the
   effective ceiling; payouts above $500 simply cannot issue until a
   second approver exists. Safest solo posture.
3. **Howard-only, full range**: raise dual-control threshold to
   $1,000 so one approval always suffices. Works solo, but a single
   compromised approval moves the maximum. Not recommended.

## Also to confirm

- Howard's own limit: $1,000 proposed (full intent range).
- Dual-control threshold: $500 proposed.
- Expiry: 15 minutes proposed (request and issued authorization).
- Any recipient allowlists (e.g., a second approver scoped to specific
  recipient accounts only).
