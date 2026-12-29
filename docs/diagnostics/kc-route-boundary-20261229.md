# KC call-manager routing boundary — 2026-12-29, 13:19 CST

**Validation only; never merge or deploy.** Current main inspected at
`2d167919707197df80b547dc2fb7d3bb19e955af` (Night Shift release), two commits
after `58022a0a5899dfeb0a2b72ab77632088f488f39d`. The comparison changes the
standalone title files, landing gallery and site-assets routing policy; no
KC 3D or Truth Ave runtime/geometry, Worker handler or build workflow changes.

## Reproducible offline test
From an exact checkout of current main containing the diagnostic, save the
earlier policy outside the checkout, then run Node 24:
```sh
git show 58022a0a5899dfeb0a2b72ab77632088f488f39d:src/site-assets.ts > /tmp/kc-prior-policy.ts
KC_PRIOR_POLICY=/tmp/kc-prior-policy.ts node --test docs/diagnostics/kc-route-boundary-20261229.test.mjs
```
Expected source blobs: current policy `6424e82e842ec04ef41b4a41ad3c4ecd285772e3`,
prior policy `da2f6c5518c79fe4d56b382892d5de22d44c4378`,
unchanged index handler `a85f42a92977f92d3f95f8efdcd06e95fa89b63b`,
KC HTML `af4a73cfb5e1cd77eddf4681891a66b140f5cc5e`,
KC module `973d1b9ade07ca7ac3d734d11266f707971addb9`,
manager `61da9c9e5bbba6de2f4594beb415a10afa823ee9`.
The exact remaining local source blobs (security, tenancy, release, outage,
monitor and smoke) were retrieved and Git-blob hashed before testing.
Node 24.24.0: **28/28 passed**, zero external network requests. Test extracts the
unchanged handler and security/routes declarations; imports actual policy,
tenancy and outage functions; only ASSETS/MACHINE and irrelevant dependency
bindings are fictional. No full Worker, built asset inventory, telemetry,
physical device, full real-browser or map rendering test claimed.

- Seventeen existing map/Truth Ave aliases, seven response policies, and KC call
  control/source markers survived the policy change.
- In the simulated asset 403 condition, the alias still returns 308 and the
  HTML response propagates 403; GET and HEAD /health still return 200 without
  reaching assets. Disabled/unconfigured mode and unknown tenant return
  503/421, respectively. This **does not reproduce** the actual common health
  403, and does not determine the production failure source. Investigate
  edge/access/serving provenance separately, do not bypass protections.
- Existing generic monitor has no explicit /kc-3d or call-control check; its
  “3D world (walk)” browser scenario uses /casino-floor/#/walk, not KC 3D.
  Its timeout cannot certify or refute KC call-manager availability. Existing
  #563, #567 and #588 cover actual map fixtures separately; do not duplicate
  their browser candidates. Full regression remains red.

## Production read-only evidence
- [Existing Worker run 52593306412](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52593306412)
  published current main at 13:11:39 CST, version
  `48581d5b-77ec-42fd-84cb-21298d828b85`. Focused run suites 20/20, 228/228,
  5/5; [Azure 52586239627](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52586239627)
  remains 636 pass / 7 fail / 3 skip, deploy skipped.
- [Monitor 52588963259](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52588963259)
  showed 22/34 service checks, 0/5 browser checks, **25/200 sampled files
  missing; republishing main now** at 12:45:49 CST.
- [Monitor 52593206479](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52593206479)
  showed 22/34 checks including twelve 403s and **18/200 sampled files
  missing; republishing main now** at 13:09:47 CST, action=restore. This
  precedes the 13:11:39 publish from the same main. These are observed
  automatic restore attempts, not proof of actual missing origin files or
  map-crash cause. Existing #309 is the report-only guard reserve. Do not
  dispatch or rerun; production workflow changes require owner approval.
- Active production cannot be certified, including the exact KC call control.
  #347 remains the incident and owner coordination thread.

Only these two diagnostics files are added. All 25 exact main workflows
were reviewed; neither the chosen reserve branch nor these docs-only paths
matches any production publish trigger. No workflow edits, provider
requests, deployments, main changes, credential changes, or georeferenced
content activation. No source/license or live feed changes; #586 remains
the separate tested offline EMS-source quarantine.
