# KC 3D transport and law import closure — Dec 29, 2026, 19:10 CST

**Map Stability Stop / Map Expansion Pause / Release Freeze. Validation-only, no production repair, rollback, release, source acquisition, new map data or runtime changes.** Exact main `83e91f298e34b46bf66fc766ebf29ec47a37cd3d`; live manifest `99c7c2ab761716e2eb500532ba01c4ca1746db77`, 15 main commits ahead. The current published build was not independently proved restore-ready. The production worker [52648623081](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52648623081) refused assembly; Azure [52648623006](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52648623006) failed and its deployment was skipped. Exact main push/dispatch/workflow_run/schedule queries found no currently running jobs; live Cloudflare rollout state beyond the served public manifest is unverified.

## Confirmed blocker, not a production outage root-cause claim
The original `deploy/check-modules.mjs` refused the worker build at 00:47:51Z for six missing assembled modules. Source-pinned GitHub Contents reads distinguish:

| Parent | Missing build import | Source at expected floor path | Explicit floor inventory |
|---|---|---|---|
| kc-3d.js | flight-school-narration.js | HTTP 404 | absent |
| kc-3d.js | kc-marinas-desk.js | HTTP 404 | absent |
| kc-3d.js | kc-living-code.js | present | absent |
| kc-3d.js | kc-offense-copy.js | present | absent |
| kc-3d.js | kc-truth-logistics.js | present | absent |
| kc-law-enforcement-engine.js | kc-law-citations.js | present | absent |

Source-path HTTP 404 does not prove no original exists in another ref or authorized asset library. Do not invent a stub, remove import/feature, or overwrite original content. Retrieve the exact original missing source through its owner; check export contracts, referenced assets and all dependent modules. The preceding #602 `kc-on-the-beat.js` omission is now listed in this exact inventory; leave #602 and #610 owners' separate reserve work intact.

The four existing source files cannot simply be appended to the build inventory in isolation. The exact original project's checker in a disposable **partial** layout reproduces all six targeted missing imports; after staging only those four unchanged source modules, two original errors remain and 13 additional direct imports of the staged modules become visible. All thirteen source paths exist at exact main (Git blob hashes recorded in `source-status.json`); none is in the explicit floorFiles inventory, with no truth-logistics recursive copy in this build script. Eleven are truth-logistics helpers, two are code library/index. The checker found **15 targeted unresolved imports** in that hypothetical partial staging. This is not a claim of a full 15-error candidate build or complete dependency closure; deeper imports, other assets and exports need the real assembly. We did not modify the inventory or attempt to ship incomplete code.

## Local tests, reproducibility and limits
Eight exact Git blob hashes checked; original build inventory read as a bounded script of its declarations only (702 unique paths); actual original module checker and source parser exercised twice with identical JSON outputs. Negative control removes one staged real module and confirms its direct omission is reported. In local Node 24.24.0, use the embedded Acorn 8.19.0 via a temporary package wrapper because npm dependency unavailable locally; wrapper and source copies are not committed. The exact checker is unchanged. Repository reproducer with the normal installed Acorn:
```sh
git worktree add --detach /tmp/bb-main-83e91f29 83e91f298e34b46bf66fc766ebf29ec47a37cd3d
# normal installed dependencies must be present in that checkout
node docs/mobility/check-kc-import-closure-20261229.mjs /tmp/bb-main-83e91f29 --full
```
The optional --full flag verifies the thirteen additional source hashes and both missing expected paths in the full checkout. It was not locally executed against a full checkout. Fixture excludes unrelated artificial missing edges; the original six errors are also independently confirmed in the actual CI log. No map boot, mobility interactions, WebGL recovery or hardware claims for the hypothetical assembly. Full shared build, graphics, device gates and explicit Howard authorization remain mandatory.

## Read-only availability and feed qualification
- At 19:03–19:05 CST a cloud desktop browser loaded the existing Kansas City 3D view at the default 18th & Vine. Rendered street surfaces/buildings/photo ground and controls were visible. Only initial rendering inspected; no mode switches, movement, save, feed activation or navigation across boundaries. The lone logged error was browser metadata/extension-related; not a demonstrated map runtime failure. Default observed aircraft/streetcars checkboxes were off. Latest #347 automated monitor 22/36, 0/5 browser and repeated HTTP 403; split access evidence, not a universal outage or recovery claim.
- Public `/api/kmkc-air` returned source OBSERVED and 0 tracks; its state field wasn't captured in this pass, previously NOT_CONFIGURED. This is not proof of live aircraft. `/api/kc-rail` returned NOT_CONFIGURED / NONE / 0. No actual source timestamp verified, no raw provider records retained. Two currently near-due MCI commercial passenger schedules independently corroborated on Dec 29 local-date [Flightera MCI](https://www.flightera.net/en/airport/Kansas%20City/KMCI/departure) and [public departure listing](https://map.flights/airport/KMCI/departures); schedules only, no aircraft position/IDs/coordinates/trajectories retained. #271 sole-poller HOLD retained: zero direct ADS-B/rail-provider calls, no quota consumption, no eligible tracks or new data activation. No source collection or geographic acquisition batches. Existing provider drafts still present in Gmail and no matching sent/reply; no verified keys, clearance, rights, eligibility, cache/freshness or release-gate changes. FlightAware remains off.
- #621 native audio validation previously passed; current main transport-audio blob unchanged from its baseline (f7778aac78be3aedac53f2a36afe405cfe3b424e). Separate #617 candidate remains reserve; not a diagnosis of live crash. #626 roadmap checkpoint earlier today is not repeated.
- No fees or new service; no production feed secrets, maps, mission/save data, runtime, build inventory, gameplay or account writes. Existing stability owners coordinate via #347. All four files in this validation-only draft are additions under docs/mobility. Prior 25-workflow audit #626 applies because exact main compared from 19f041ec includes no .github/workflows changes. Reserve ref is not main/azure/school/exact release triggers. No deploy actions, rollout, or rollback.
