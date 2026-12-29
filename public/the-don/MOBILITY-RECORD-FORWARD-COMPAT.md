# Mobility record compatibility — reserve checkpoint, 2026-12-29

## Scope and defect
The older hangar saved the entire normalized Garden profile when a single course best changed. Normalization is an intentional *display* projection, but persistence through that projection deleted unknown future Garden fields, unknown craft IDs and unrecognized unrelated values. The branch divergence makes this especially important.

This change patches only improved or previously absent pending course/support scores into the latest successfully parsed raw record. All other fields remain as read. If a group required by a pending improvement is not an object, the save fails closed and retains the pending bests; no half-save of a relief pair occurs. An untouched opaque group is preserved. The established score bounds, role/episode aggregation, read-only browsing, retry and acknowledgement rules remain unchanged. No new models, UI, audio, game content, real-world data or dependencies. No edits to character, facial, dialogue, campaign, production or other games.

## Executed checks
The shell environment did not initialize (relay handshake error). The exact fetched parent and candidate JavaScript function bodies were executed in a V8 tool isolate: named ESM imports/exports were translated to in-memory bindings, and the test file ran using a small equality/regex assertion adapter rather than Node's native runner. Inputs and dependencies were the fetched source for mobility-core, garden-profile, mobility-hangar and mobility-records. Existing tests and the four appended regressions ran on both versions.

| Scope | Parent | Candidate |
| --- | ---: | ---: |
| Mobility-record cases | 12 pass / 4 fail | 16 pass / 0 fail |
| Assertions executed | 862 | 897 |

The parent failed all four new cases: unrelated data loss on a course save, data loss on retry after a newer write, write into a malformed affected group, and replacement of an opaque unaffected group. Candidate passes those and all existing tests, including all 33 craft, zero-ring records, storage denial, retry, acknowledgement and paired relief records.

Re-run the native checks when the environment returns:
```sh
node --test the-don-tests/mobility-records.test.mjs
```
Native Node test runner, real browser/localStorage, multitabbing race behavior, physical mobile/controller, GPU/FPS and integrated campaign/release tests were **not executed** this checkpoint. Browser storage provides no cross-tab compare-and-swap; this patch preserves the raw record from the latest successful read, not a guarantee against simultaneous writers.

## Branch coordination
Parent: 13f162a06acf4d739b58b14c2f8ff815d17ef332. Production foundation observed at 1c87fde006311308057cfebc6186f38cb372e8e6, main at 958da5fbdb6e71c58cf9a2c241d584d047e04043. Prior to the change the arsenal branch was 147 ahead and 42 behind the production foundation, with a separate production character/narration/arena lane. Do not reconcile by replacing either branch. Reserve review only, no main/production push or deployment. Six existing reserve branch workflow definitions were checked: production push triggers target main (Azure check also azure-**), voice push targets voices; none of these targets the-don-arsenal. Main workflow definitions also checked for push triggers. The existing PR is draft #266.
