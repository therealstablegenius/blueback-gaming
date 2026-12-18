# PeerPay — 04 AI Workflow Rules

1. Read `06-progress-tracker.md` and the active unit before touching code.
2. Mark the unit In Progress in the tracker; implement only that unit.
3. Stop and ask Howard on: authorization design, payout semantics
   (checkout-claim vs direct), schema/audit-record shape, any billing,
   any live key, any recipient-facing surface.
4. Verify before building: if the real `./peer-pay` module arrives,
   inspect it against the invariants in 02 before wiring anything.
5. Close a unit only with tests green and a summary of the diff +
   verification + what remains unproven.
6. Money honesty: sandbox/test results are labeled as such, never
   presented as live readiness.
