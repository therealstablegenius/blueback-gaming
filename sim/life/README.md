# KC life and household pilot — #229 (development only)

Parent roadmap #228. This is an isolated, offline, **fictional** projection, not a production feature, a real person database, or a replacement citizen engine. No production imports, map writes, asset imports, device/browser storage, migrations into existing citizen saves, networking, analytics, billing, model inference or external feeds. Do not merge or deploy until Howard explicitly approves and all full, graphics, visual and relevant regression checks pass.

## Run

Node 24; no packages required for these two focused commands on a full checkout.

```sh
node --test sim/life/lifecycle.test.mjs
node --test --test-name-pattern='the 50,000|citizen mind:|Kansas City Dash:' test-kc-map.mjs
node sim/life/demo.mjs 188
```

The last command displays a few fictional numeric IDs and their projections, not real addresses or player data. The core is `lifecycle.mjs`. The development-only Node adapter copies five original browser ESM files into a temporary `type:module` package (one module boundary per process, removed after import); no changes to the nested CommonJS package. It uses the actual `focalIds()` and `soul(id)` exports. The original KC route constructs `SoulsView` in kc-3d.js; that view creates the existing CitizenWorld, advances its clock, and uses local storage for existing save state. No edits to those integration points or existing save keys.

## Pilot contract

- The same 100 existing focal resident IDs (0, 500 … 49500); their canonical age at fictional day zero is unchanged. The canonical 50,000-soul registry is read only. It currently generates adults aged 19–88; no new children or ID scheme in this pass.
- Explicit game day 0…10,950 (30 fictional years of 365 days each); no wall-clock time or background advancement. Seed 229 by default, deterministic first birthday on day 1…365 and yearly thereafter, one year added per birthday. Stage thresholds 0–12 child, 13–17 teen, 18–64 adult, 65+ retirement-age. These are provisional game-design bands, not legal age/work/health rules. Existing adult jobs, names, relatives and routines are untouched; an age band is not retirement from a job. Child transitions are verified with separate synthetic fixtures.
- Detached immutable events carry canonical numeric `residentId`, game day, kind, `fictional:true`, and seeded event ID `life:v1:<seed>:<residentId>:<day>:<kind>`. Birthday and stage-transition events occur exactly on the birthday. Repeated/out-of-order reads generate the same events, not appended histories. Future consumers must dedupe by event ID and keep their own bounded history. Distinct play worlds must namespace these IDs at the authority seam.
- Daily calendar: at most one seeded 30-minute personal activity, chosen from slots where the original routine says home/on the block at both endpoints. This is an advisory projection from the initial routine, not a reservation, verified actual availability, job shift, commute, family obligation, or a real calendar. Appointment scheduling against current duty/commute changes requires economy/mobility/cognition contracts.
- Each snapshot returns at most 100 records and three events/appointments per resident, with no historical accumulation. Explicit opt-in v1 offline checkpoint is a bounded JSON string with clock/version, roster compatibility marker, seed and day; no cloud or automatic write. Restore requires opt-in, rejects unknown versions, mismatched roster/clock/seed, invalid day and extra fields. The compatibility marker is not authentication. No old schema exists to migrate; future migration must be explicit and tested, and cloud authority must enforce player isolation, authorization, deletion and consent.

## Checklist (December 26, 2026)

| #229 capability | Status and limits |
|---|---|
| Child-to-retirement aging/life stages | **Tested pilot** for 100 existing adults; fixture-only child and teen boundaries; no roster additions or job changes |
| Fictional family tree births, marriages, divorces and deaths | Planned; needs consistent household edges, stable new-ID allocation, opt-in event presentation and orphan/replay tests |
| NPC-initiated messages, conversations and invitations | Planned; coordinate with #234 on bounded, deduplicated event consumption; no unsolicited external messaging |
| Personal calendars, appointments and daily summaries | **Tested pilot** deterministic daily projection; no player-facing view, acceptance/reschedule, actual duty conflict resolver or calendar persistence |
| Autonomous social events and celebrations | Planned; birthday milestone is an immutable seed event, not a celebration or social event engine |
| Versioned opt-in cloud save & cross-device continuity | Local checkpoint format/restore tested; migration from a previous schema not applicable yet; authentication, sync/conflicts, privacy, deletion, real-device tests and cloud integration **not implemented** |

## Evidence and release hold

Source-reviewed main `431c794f44fe5ab4d6d27e8305659617b5eae9fe` (Dec 26), canonical blobs: kc-souls 3a271438342bb8030109f9ba391f0284edbb0cc6, kc-mind 6d23ebed65bb592491819d03a3b6da48bf433f86, kc-grid 5dad32a701c5e63236f18e879f4c303e032fa380, kc-society 2cacecd7336c318df414648ee43804177857f631, kc-home 4ac06de8d983297618800323b40243e4533065cb. Locally fetched text blob hashes match GitHub; Node 24.24.0. The whole repo was not cloned (direct Git access unavailable); the test subset used exact source blobs and fake map fixtures, not live queries.

- 12/12 new pilot tests, 3/3 selected unchanged existing KC map tests (souls, Dash, CitizenWorld), zero selected failures. This is not a full-suite result.
- Default-seed simulation: day zero 73 adult and 27 retirement-age; fictional days 1–365 yield 100 birthdays, 2 stage transitions, 36,500 personal appointment projections. These are synthetic play mechanics, not players, sales, citizen observations or popularity.
- A single local CPU-only diagnostic generated and serialized 36,500 resident-days in 195.98 ms; largest 100-person daily snapshot 37,753 bytes; max 3 events/appointments per resident/day; 30-year direct day jump 0.065 ms; example checkpoint 88 UTF-8 bytes. Timing varies; not a hard SLA, heap measurement, physical device speed or GPU frame test.
- PR-only isolated focused CI requested; exact-head CI, overall test/build, graphics, live visual, device and integration gates **pending** until observed. No release or live verification. PR #225 still draft/unmergeable at c0c9395: full suite failed (narrator backlog; earlier module loading fixed in draft), Graphics succeeded at that head; not a passed full gate. PR #227 merged development-only, not a production court release.

## Coordination and provenance

#225 changes kc-souls/kc-mind/kc-souls-view, standalone KC route and build; do not rewrite. #234 consumes immutable life events, should not duplicate lifecycle or assign conflicting IDs. #230 owns play jobs/ledger; #231 owns multiplayer authority and player permissions; #232 owns mapping and provenance; #233 owns mobility. Other drafts reviewed: #217 (public-safety links), #238 (mobility), #240 (EMS aggregate provenance), #214 (atlas). Pilot uses only existing repository fictional population logic and original rules, no third-party assets, external provider data, incident feeds or actual People/parcel records. No external data license is needed for the new rules; existing map license/provenance is unchanged and not re-audited by this workstream. No purchases, credentials, regulated features or real dispatch. Do not run this on actual municipal data.

## Next experiment (no activation)

Next pass: reconcile the latest #225/#234 source contract; test a bounded daily appointment acceptance/reschedule model off the live path. Before opening a player-facing pilot, validate clock alignment and accessibility, exact-head full gates, browser/mobile performance and Howard approval. Proposed opt-in pilot: a calendar view returning a brief fictional activity and tomorrow's optional plan, compared with the existing resident interface; no artificial urgency. Measure D1/D7/D30 cohort retention, sessions per active player, returning players, opt-in rate, calendar interactions, paid conversion only through authorized aggregate analytics and approved monetization. Baselines/actual revenue/actual active players/cost per player **unknown**.

Illustrative sensitivity only: 10,000 eligible exposed players × assumed 5 percentage-point D7 lift = 500 extra returning players; × assumed 5% eventual membership conversion = 25 incremental subscribers; × roadmap's illustrative $15/month = $375 gross/month. Hypothetical $100/month incremental operating cost leaves $275 before other expenses, fees, taxes, refunds and labor; about seven additional $15 memberships just cover that illustrative cost. Neither the 10,000 audience nor any lift, price, conversion or cost is measured or approved. No spend or pricing changes; actual marginal infrastructure costs unknown. This informs a test, not a revenue forecast or evidence of progress toward $1M gross monthly.
