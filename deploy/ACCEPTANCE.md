# White-glove acceptance record (blank operator checklist)

All checks require observed evidence; no checklist item is pre-marked. Record date, tester, device model, OS/browser, Worker version and result. Stop on any financial/audit mismatch.

## Deployment
- [ ] Confirm intended Cloudflare account, Worker name, HTTPS domain, DEMO_ONLY.
- [ ] Run whiteglove preflight, Wrangler dry-run and deployed verify; retain outputs.
- [ ] Confirm public pages but authenticated admin APIs; no admin key or Oracle secret in source/assets.
- [ ] Verify no live provider credentials, payment calls or funds; use demo credits only.
- [ ] Verify actual Durable Object persistence across restart/deployment; export/recovery plan tested.

## Fairness and accounting
- [ ] Reconcile base, operator, progressive reserve, player balance and payouts.
- [ ] Verify positive classic bonus test and no progressive for mixed 7s/other modes.
- [ ] Verify 8/91/1 allocation and signed observer sequence match.
- [ ] Replay idempotent spin and payout; no duplicate settlement.
- [ ] Verify insufficient reserve refuses the wager; no manipulation of payout table.
- [ ] Verify client seed commitment, rules hash, stops, paytable and progressive arithmetic.
- [ ] Verify operator cannot alter math or sweep prize/progressive balances.

## Node
- [ ] Enroll phone, tablet and/or Pi independently; confirm correct node identity.
- [ ] Test duplicate/expired enrollment and revoked token.
- [ ] Verify browser and Pi heartbeats, timestamps, sensor calibration and stale nulls.
- [ ] Test network loss and power interruption; no false online/normal status or double settlement.
- [ ] Verify mode and theme update, audio/voice available on the actual OS, pause enforced.
- [ ] Queue web OTA when idle; confirm version and epoch; interruption test with in-flight spin.
- [ ] Download node telemetry report; confirm no credentials/payment data/GPS.
- [ ] Validate UI and performance on actual iOS, Android and Pi Zero WH.
- [ ] Verify backups and restore procedures before a deployment at scale.

## Capacity and assurance gates
- [ ] Define target concurrent nodes, telemetry retention and heartbeat rate; measure sustained throughput, latency and storage growth with margin.
- [ ] Confirm meaningful availability monitoring, alert escalation, independent signed auditing and incident response.
- [ ] Establish individual operator authentication, MFA, role separation and access review.
- [ ] Plan forward recovery for schema/ledger changes; do not deploy incompatible older code against newer progressive ledger.
- [ ] Document separate physical-device signed OTA/A-B rollback if required.
- [ ] Obtain independent regulatory, security and payment-provider review for any future live-money product. This demo cannot process real funds.

## Release 4 room acceptance

- [ ] Opening video plays/skips; reduced-motion and mobile layout work.
- [ ] Two separate accounts join each practice game; third seat rejected.
- [ ] Verify table scores never enter redeemable or cabinet ledger balances.
- [ ] Verify deployment with exact HTTPS origin and video byte-range support.
