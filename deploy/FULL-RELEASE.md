# Blueback Gaming full premium release

[Sound issues, fixes and verification steps](SOUND-ISSUES.md) · [Live audio check](https://bluebackgaming.com/verify-audio.html)

The Grand Lobby is the entry page. The previous 3D floor lives at
/casino-floor/ (legacy root hash links redirect). The original premium
four-panel artwork is reused, not replaced. Ten remote two-seat rooms
use the existing /casino/ backend and require demo accounts; the floor's
house-AI dominoes is separate. All slot variants remain accessible.

## Verify locally
From the repo root using Node 24:
```sh
npm test
(cd axiom0-casino && npm test && node src/demo.js)
npm run build:casino
npm run test:release
CASINO_ASSETS_DIR=dist-casino npm start
```
The newer HRM floor-specific video and JPEG are absent from the checked-in
source. Build uses the existing lobby MP4 and WebP in that case. If both
original floor files are provided, the build preserves them. This does not
invent a new video or claim the two cuts are identical.

## Deployment gate
Review AUDIT-EZMERELDA-2026-12-18.md before releasing model-driven
narration. Approve the exact worker and asset bundle. Use a trusted
Cloudflare authorization for the existing bluebackgaming worker; do not
grant persistent broad repository/account permissions merely to upload
files. Confirm existing bindings/migrations and custom domain first.
With an appropriately authorized local Wrangler session, the prepared
command is `npm run deploy:casino`. No real money or wallet integration
is active. This command targets the existing bluebackgaming Worker,
with the existing domain and SQLite Durable Object, not a static-only
upload. Never run it against an unrelated account or conflicting
migration. Verify health, account creation, a two-player room on separate
devices, all asset routes, and Oriole/player receipts after deployment.
No CI credential, remote deployment or live verification is asserted.

## SaaS / AWS release profiles
See deploy/cloudflare/README.md and aws/README.md for separate targets.
Cloudflare production resolves exact allowlisted tenant hostnames and
preserves the primary database identity. Scoped TENANT_SECRETS must be
provisioned for admin/Oracle; legacy environment credentials are not shared.
The managed build disables model-driven narration until its audit is closed.
The AWS container runs the same backend using independent per-tenant SQLite
databases; the single-writer pilot template is not HA and creates costs only
if an authorized operator actually deploys it. Run npm run verify:saas.

## Ten-table release
Use Node 24 and npm install before building. npm start builds the complete site and starts the local server. Classic opens at /cabinet?mode=classic. Focus hides the sidebar, receipts and operator panels. Restore brings them back. Two separate player accounts are needed for table play. The three new tables are five-card draw, single-deck baccarat and single-zero roulette. These use practice scores. The lobby and table list use polling. Signing back in restores access to existing tables.

The production build bundles Three 0.170.0 locally with AxiomRenderEngine and Hyper-Engine v2 from therealstablegenius/blueback3dengine commit b64e1a1193a0d06ccdb7073ea4675ad0b1ab6c29. The shared renderer uses Hyper's Q32.32 motion and telemetry with procedural meshes. The standalone orbital shader is not started on casino pages. The meshes are not sealed Unit 04 GLBs. The HTML controls and original reel canvas remain usable without WebGL2.

Room introductions use local prompts. Configuring OLLAMA_MODEL enables a constrained introduction style selector on the local loopback Ollama service. Cloudflare additionally needs a private OLLAMA service binding implementing /api/generate. No model text is rendered or used for settlement. The managed standalone narration feature remains disabled. No account or hand data goes to the selector.

## December 20, 2026 — daily loss cap regression test

The original test expected a 100-credit net loss within 400 random spins. A failing demo run recorded 800 wagered and 1,220 won, so the cap correctly never triggered. This could falsely block a release.

The test now sets up the isolated in-memory guard row at 98 and 99 credits of net loss. It verifies a two-credit spin is accepted at the boundary, checks accounting against the actual award, then verifies HTTP status 409 and unchanged guard counters when a spin would exceed the cap. This covers the server guard, not long-run payout behavior. No production code, limits, odds or player records changed.

## December 20, 2026 — narrow hallway tap targets

At 320 × 640 the ambience picker wrapped to 102 CSS pixels. Its Ez picks button intercepted the center of Pinnacle Chess and the picker intercepted I-70. At 568 × 320 the picker also overlapped the upper doors. The mobile layout now keeps the buttons on one row, lets the collection selector shrink and reserves 320 pixels of corridor height. In local Chromium the picker measured 48 pixels high with clearance at both sizes.

Run the existing audio check after building. It now checks all ten hallway entrances with Playwright trial taps at 320 × 640, 568 × 320 and 390 × 844. These check hit targets without entering games. Physical phone playback and external TV streams remain separate checks.

## December 21, 2026 — Pitty Pat could recycle forever

The two-seat HTTP test reached 300 moves with an active table on 779b9f684ac8. A local replay of the same move strategy reproduced a blocked deal. One hand held three twos and the other held the fourth. All 48 other cards could circulate indefinitely without a match.

On a legal request to turn a card, Pitty Pat now checks whether any rank in either hand occurs in the stock or discard pile, including the upcard that can later recycle. When no match is possible the existing fewest-cards rule applies. This works on the next turn in an already blocked room. It does not cap normal games or change shuffling, player visibility, or other games.

Run npm test for both seat orders and a playable recycle. The blocked fixture failed before the change. Disposable local solo and two-seat HTTP checks also verified the result, duplicate request, private hands and reconnect. A separate 10,000-deal simulation finished all games including two blocked deals. This is a sample of one move policy. No production games were played.

## 2026-12-22 — Dungeon Chamber camera, art and controls (verified candidate)
- Spec 10 follow-on, presentation-only: fix camera occlusion at spawn, authored stone and floor details, original jointed adventurer, touch access and reduced decorative motion. Original quest, bounds, prop placement, movement speeds, F/E conditions and exit preserved.
- Local full build, 110 root + 22 mock Peer Pay + 51 nested + 113 release + 5 SaaS all pass; five-settlement/tamper demo SINGS/SILENT. Four paired browser profiles and high/normal motion desktop passed; camera inside bounds and actual keyboard/touch quest actions verified. No physical-device 60 FPS or AAA claim. Evidence in docs/graphics-evidence/2026-12-22-dungeon; deployment subject to expected-parent check and existing approved workflow.

## 2026-12-22 — Prison Werewolf art, animation and controls (verified candidate)

Only the standalone fictional Prison Werewolf page's HTML/CSS/JS, local regression harness and evidence are modified. Original wolf geometry and jointed humans, local Drac limbs, prison masonry/fixtures, material tiers, instanced intact bars and touch controls preserve the original simulation and shared Afro Drac module. See [graphics baseline, actual software frame measurements and limitations](../docs/graphics-quality-baseline.md#2026-12-22-cst--prison-werewolf--afro-drac-rotation) and [paired evidence](../docs/graphics-evidence/2026-12-22-prison-werewolf/). This is an incremental stylized improvement, not AAA or physical-device 60 FPS certification. Full build and 301 automated checks pass; verify the exact candidate assets and production routes following existing main workflow. No new expenses or financial/auth/backend changes.

## 2026-12-22 — Cave Expedition (Cave Kit) material, traversal camera and touch pass

Only Cave Kit HTML/CSS/JS, independent regression harness and evidence. Original stone materials and shaft/chamber geometry, jointed explorer, tapered eel, route-aware cameras, oxygen HUD, keyboard/touch and scalable resolution tiers. No changes to simulation constants, gameplay RNG logic, other games, finance, authentication, audio or backend. [Paired quality baseline, performance tradeoffs and limitations](../docs/graphics-quality-baseline.md#2026-12-22-cst--cave-expedition-cave-kit-rotation), [evidence](../docs/graphics-evidence/2026-12-22-cave-kit/). Four paired browser profiles plus high/ordinary-motion desktop, complete local traversal and 301 automated checks passed. Default actual software-render pacing improved at deliberately reduced buffer size; comparable fixed-buffer cost increased in three of four profiles. High PBR is opt-in only. Still stylized, no AAA, live multiplayer or physical-device 60 FPS claim. Verify existing main workflow, exact asset hashes and live routes after merge; no asset purchases or added costs.

## 2026-12-22 — Crossing / The Long Swim maritime environment and controls

Original lofted ship/pilot boat, instanced details, sky/ocean approximation, coastal geometry, jointed swimmer, underwater camera and scalable presentation, touch and keyboard controls, reduced decorative motion. Simulation core and unrelated experiences unchanged. [Graphics baseline, limitations and paired measurements](../docs/graphics-quality-baseline.md#2026-12-22-cst--crossing--the-long-swim-rotation), [comparisons and asset hashes](../docs/graphics-evidence/2026-12-22-crossing/). Four paired browser profiles passed; motion/quality opt-in and full regression recorded in evidence. Default measured software cadence improved at reduced render buffer; compact fixed-size cost increased, physical 60 FPS/photoreal criterion not verified. Release only via existing main workflow after expected-parent check, verify live exact assets and routes. No new cost, original art only, no change to finance, RNG, auth or backend.

## December 22, 2026 — Royale cabinet displayed the five-reel banner

On the live build d0ac3e960647, the served app.js matched its manifest. In a disposable local build of that commit, switching from Classic to both five-reel cabinets and then Royale displayed “400×” and “5 WILDS PER LINE” on Royale, despite the three-reel rule and 500× WILD award. The first paytable row also listed impossible four- and five-match awards as zero.

The cabinet now takes the non-Classic top-line label and reel count from the existing rules and uses the three-reel paytable format for Royale as well as Classic. No rules, odds, money, balances, settlement or verification change. The browser regression in deploy/check-audio.py selects each of the four machines, returns to Classic, and checks the banner, paytable and cleared receipt against their expected labels. It failed on the old Royale banner before the repair. The check is isolated to a local demo; actual device playback and external TV providers remain separate checks.

### 2026-12-22 — Ozark Deep original visual rotation
Original dive tender, lake/sky approximation, shoreline and town details, improved light/depth and scalable presentation, keyboard and touch controls and reduced-motion. Core dive world, physics, wildlife, existing photo plates, economy, voice/audio, auth and backend unchanged. See [baseline, benchmarks, evidence and limitations](../docs/graphics-quality-baseline.md#2026-12-22-cst--ozark-deep--cipher-hollow-rotation) and [evidence](../docs/graphics-evidence/2026-12-22-ozark/). Default desktop and three emulated phone layouts plus explicit high/normal-motion desktop passed. Synchronized to I-70 kit main, verified six byte-identical Ozark outputs and 302 automated checks. Physical 60 FPS and photorealism are unverified; no costs incurred; release only via existing expected-parent checked main workflow after verified quality-tier validation.

### 2026-12-22 — Sunken Town 390 ft visual rotation
Corrected inventory (distinct from Ozark Deep; existing story + playable 3D), authored procedural surfaces and landmark details, open belfry/cave art while preserving original collectible locations, jointed procedural aquatic/creature forms, depth-calibrated lighting and auto software/low fallback, independent HUD and isolated dive listener/resource lifecycle. Paired five-layout reduced-motion and explicit high/normal-motion browser verification, exact cipher/squeeze/spare/sauce completion and story/failed-launch return. 304 passing local automated checks (including mock-only Peer Pay). Actual auto-tier software median improved on tested layouts by trading render resolution; equal-resolution cost and initialization rose; physical 60 FPS and photorealism not established. No financial/auth/backend, speech or existing story rules/plates changes. [Baseline, evidence, hashes and raw measurements](../docs/graphics-quality-baseline.md#2026-12-22-cst--sunken-town-390-ft-rotation). Release via expected-parent checked main only; no new costs.

## December 22, 2026 CST — Sky Run graphics candidate

[Paired evidence, raw metrics and provenance](../docs/graphics-evidence/2026-12-22-sky-run/README.md). Visual-only equipment and seated flight pose, wing-detail fallback, weather-aware flight distance haze, original cloud/farmland approximations and touch controller changes. The existing flight core and reward logic remain byte-identical; no backend or wallet changes. Reproduce the isolated browser test with `BASELINE_ASSET_DIR` containing the base Sky Run files, `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE_PATH` if needed, `node deploy/test-sky-run-visual.mjs` after build. `PROFILE=desktop,mobile,compact,landscape`, `TERRAIN=offline WEATHER=cloudy QUALITY=high MOTION=normal SMOKE=1` test modes available. Physical FPS remains unverified. Release through the existing main-only Cloudflare workflow after branch, build, regression and main lease checks; verify production stamp and served hashes.

## December 22, 2026 CST — Standalone 777 cabinet rendering
Original curved reels and print, physical window geometry, scalable quality tiers, visible context-loss fallback, read-only matched-cell projection and cabinet-only touch/focus controls. Full build, 323 existing Node tests, 22 mock adapter checks, 2 new marker checks; paired desktop/three mobile-emulation layouts and high normal-motion desktop, plus existing Blackjack desktop/mobile and Dominoes mobile rendering regression. [Evidence and limitations](../docs/graphics-evidence/2026-12-22-cabinet/README.md). Actual software-render probe is not sustained FPS; explicit high slower, auto low trades clarity for performance. No gameplay/auth/backend/financial/voice changes or new costs. Release via existing main workflow only after exact-parent check; verify build and served hashes and local/live preview smoke without production wagers.

## December 22, 2026 CST — Start Yo Diesel / Truck It Up visual rotation

Original open cab, authored sectional tractor/trailer, independent steer/roll pivots, scalable quality, camera composition, reduced decorative motion, labeled mobile controls and reachable drawer. Diesel core, settlement rules, RNG, audio, financial/auth/backend unchanged. [Paired comparisons, same-buffer and high-tier measurements, raw results and limitations](../docs/graphics-evidence/2026-12-22-diesel/README.md). Synchronized fdce041 main, full build and 340 Node + 22 mock-only adapter checks passed, 10 isolated browser scenarios passed; staged local depot arrival and actual yard-dog/quiz interactions, not real production payouts. Default software frame probes improved at reduced buffer; same-size board/chase costs rose. No physical-device 60 FPS or AAA photorealism claim and no new cost. Release only existing expected-parent checked main/Cloudflare workflow; verify stamp, exact assets and public smoke after merge.

## December 22, 2026 CST — Show-Me Bullet graphical rotation

Original sectional train and visible open platforms, procedural narrow rail assemblies and scalable local-origin track meshes, coach material batching and axle motion, revised instrument framing and portrait driving/trivia controls. Train rules, route, 1,000-question rotation, voice, online protocol, economics and backend untouched. [Evidence and reproducible isolated browser checks](../docs/graphics-evidence/2026-12-22-bullet/README.md). Stylized, not verified AAA quality or physical 60 FPS. No purchased assets. Release gate: full build and existing verification, paired baseline desktop + four candidate profiles + same-buffer high-detail scenario, live assets/smoke only after approved main fast-forward.

Local gate: 345 Node tests passed, 22 mock-only adapter checks passed, eight isolated browser scenarios passed (desktop baseline, desktop/portrait/compact/landscape candidate, same-buffer high desktop, supplemental desktop/portrait input/reduced-motion). See linked evidence for actual metrics and uncertainties.

## December 22, 2026 CST — Kansas City in 3D map materials and input

Original metre-scaled UV/material maps, distance-based material LOD, map-only foliage and lamp arm details, known-software fallback, touch-safe movement and reachable mode/secondary controls, and cleanup of late/detached aerial textures. Real streets, building positions and colliders are preserved; Truth Ave's default tile mesh is unchanged. No change to casino, audio/Ezmerelda, card or domino rules, payout, RNG, auth, financial services, multiplayer protocols, or backend. [Paired controlled captures, raw measurements and limitations](../docs/graphics-evidence/2026-12-22-kc3d/README.md); [inventory and rubric](../docs/graphics-quality-baseline.md#2026-12-22-cst--kansas-city-in-3d-materials-streaming-and-controls). Software-render measurements are highly variable and not physical 60 FPS; explicit high costs more in near views. Final full build on e56a9ad preserved Black Salt and later assets, verified the six exact KC outputs and passed 379 Node + 22 mock-only adapter checks. Production release only via the existing expected-parent guarded main workflow after full tests. No new costs or assets purchased.

## December 22, 2026 CST — Ales Circle graphical rotation

Original detailed panel truck (appearance only, existing driving/rolling/light functions), wet-road dielectric PBR channels, high-tier synthetic environment/bump, software/mobile fallback, fog-cell instance batching preserving authored locations, short-landscape dialogue and reduced motion. Only Ales three runtime files changed; shared story/walker, Ales rules, all other games, payments, wallet/auth, backend and audio logic untouched. Local final gate: build, 386 Node tests (379 existing coverage + 7 Ales core), 22 mock-only adapter checks; 12 paired arrival browser scenarios across six profiles and two additional paired Act I transition/resumed convoy checks. Measured scoped visual and submitted-triangle improvement; no 60 FPS or AAA parity claim. [Evidence, raw actual-buffer software lab timings, asset provenance and remaining risks](../docs/graphics-evidence/2026-12-22-ales/README.md).

## December 22, 2026 CST — Howard Mall

Original scaled terrazzo, wall/fixture profiles; fog-aware cell batching and crowd draw-only compaction while preserving every simulated shopper, floorplan, receipt/clerk/elevator and ending. Scoped narrow-screen HUD layout. Full build, 379 Node tests, 22 mock-only adapter checks, ten matched browser scenarios, full nine-receipt ending and eight timing repeats passed. Exact parent `eb856f5` paired; no changes to shared walker, crowd rig, story rules, audio, casino, wallet/auth, backend or payments. [Screenshots, matched measurements, repeat gate, provenance and limitations](../docs/graphics-evidence/2026-12-22-mall/README.md). Lower CPU software-render work; actual device frame pacing, VRAM and audible playback remain unverified and art remains stylized. Release only via existing expected-parent main/Cloudflare workflow with served-byte and public smoke verification; no new costs.

## December 22, 2026 CST — Pinnacle Chess

Original chess-piece silhouettes, shared seeded mipmapped 2D seam/stone textures, restrained material contrast and instanced contact projection. Default and explicit-low geometry; scoped chess controls, board fit, desktop/portrait/landscape layout and reduced-motion preference. Legal moves, engines, bot/multiplayer and all financial/RNG/auth/backend/audio source remain unchanged. [Matched images, benchmark conditions, raw measurements, reproducible tests and outstanding gaps](../docs/graphics-evidence/2026-12-22-pinnacle/README.md). Actual physical-device frame pacing and HDR/GI/photorealism remain unverified. Release gated on final full build, Node/browser checks, expected-parent Cloudflare pathway and live served-asset verification.

Final local gate passed: full build, 384 Node + 22 mock-only adapter checks, 5 full app candidate profiles with actual board move/flip/capture/rewind/keyboard/exit and 14 isolated before/after arena probes incl. repeats. Explicit-low pooled player timings comparable, top improved; one adverse transient sample documented; no physical hardware claim. See evidence for exact viewport, software method and remaining limitations.

## December 22, 2026 CST — Badly Broken RV chase

Chapter II only: original period RV exterior with independent wheel rotation, material geometry batching and fog-aware cell partitioning (all original scenery transforms retained), reduced decorative rocking; Chapter I empty opening transition now uses real elapsed time. Existing preview, other chapters' RV, Black Salt's original models, dialogue/rules/control logic and shared story/walker preserved. [Paired captures, rejected iteration, repeats, measured software-render probes and limitations](../docs/graphics-evidence/2026-12-22-badly-chase/README.md). Full local build, 390 Node + 22 mock-only checks, 14 exact-final browser scenarios and eight shared-story/geometry checks passed. After one adverse low/portrait sample, repeat tests favored candidate; physical GPU/phone 60 FPS, actual audio and full narrative remain unverified. All finance/auth/backend/audio sources unchanged. No new costs. Release only with expected-parent checked main and existing Cloudflare pipeline, then verify served assets and public opening.

## December 22, 2026 CST — Black Salt field and playable opening

Original indexed soybean leaflet/stem geometry, one unchanged instance batch with identical seeded placement, 24→15 triangles/plant; bounded screen HUD, wall-time empty handoff, reduced decorative motion. Part I/II only, no changes to story/interaction rules, camera consent, shared walker/models, audio, finance, multiplayer, auth, betting or backend. [Actual images, asset provenance, repeated software timings and limitations](../docs/graphics-evidence/2026-12-22-salt-field/README.md). Pooled synchronous software median improved on desktop/portrait/low; desktop first pair and tail measurements mixed (not physical frame pacing). Full final build and 390 Node + 22 mock checks passed; five browser interaction profiles, sixteen repeated before/after field contexts, eight sequential shared-story launch checks, plus portrait boat transition. Prior parallel smoke local gltf request failure did not recur sequentially. No physical GPU 60 FPS/AAA or audible playback claims; no new costs. Expected-parent main lease, existing Cloudflare pipeline and live asset/opening verification only.

## December 22, 2026 CST — Estates equine surface and joint skin
- Presentation only: original continuous weighted leg skin (seven breeds, both existing LODs), differentiated roughness for coat, mane, eye, muzzle and hoof; same bone targets, existing seated rider/stirrups/tack, movement, missions, controls, ownership, audio, wallet, RNG and backend. No external assets or new costs. Main I-70 bike/traffic update retained.
- Evidence and reproduction: [Estates equine surface audit](../docs/graphics-evidence/2026-12-22-estates-surface/README.md). Local build + 401 Node tests, 22 mock-only Peer Pay adapter checks, 14 breed/tier geometry checks passed on current parent. Require current-main lease, complete paired browser and performance gate, live build/runtime fingerprints and route smoke before declaring release. Actual-device GPU, physical phone, real terrain and stable 60 FPS are not established; all whole-scene scores remain unchanged.

## December 23, 2026 — table radio player intercepted game controls

On the public build `2796e573930e`, all 93 manifest hashes matched, the 18
table page routes returned HTML successfully, and the served room.css and
sexchun8.css matched the local build byte for byte. The public read-only
casino lobby count endpoint responded successfully. In an isolated local replay at 390 × 844, the
station expanded after the first tap and covered the Blackjack Stand and
Poker Stand pat buttons. Playwright reported the radio iframe intercepting
the taps; the same obstruction reproduced with a blocked third-party
stream in a deterministic 320 × 640 browser fixture.

The shared station is now docked in normal document flow on table pages
only. Its power, volume, video and saved preferences are retained; the
corner-move button is hidden on the dock because it is no longer floating.
The radio's placement in other game spaces and all rules, controls, odds,
receipts, account data and audio behavior are unchanged.

After building, `python deploy/check-audio.py` includes a local demo poker
regression with the station on and its player present, both focused and
restored, at 320 × 640, 390 × 844, 568 × 320 and 1280 × 800. It checks
an accepted action and the radio controls without connecting to the
third-party media service. The separate `python deploy/check-solitaire.py`
fixture from the held Solitaire follow-up verifies the prior legal direct
destination-card tap repair (5♥ to 6♠) and reconnect, with a deterministic
disposable deck at three sizes. No live games are played. Actual device
playback and external stream availability remain separate checks.


### December 24, 2026 — stale initial session check after first-tap seating

Audit baseline: main and public build `76dbfe5ba61f4c1887371bb6ffaadbf21235fad2`
(fingerprint `9ec54c37bcc7`, all 93 served manifest hashes matched, demo mode).
On the disposable loopback casino, delaying the initial real anonymous
`GET /casino/me` 401 by five seconds let a single Roulette tap create a guest
(201) and room (201), then the old 401 hid the active room and reset the sign-in
label. Reproduced with touch at 390 px and mouse at 1100 px. This is a stale
client response, not evidence of a production outage or physical-device defect.
The earlier batch of eleven fresh test guests from one local IP correctly hit the
existing ten-guest rate limit (429); testing in independent disposable stores
preserves that limit.

`public/club-api.js` now records a local session revision on each update. The
initial session read may initialize an unchanged revision, but its stale success
or failure cannot overwrite a newer session. No server authorization, cookies,
guest limits, payment, odds, or existing game verification have changed.
`test-tables.mjs` checks both stale success and failure plus uncontested session
restoration and signed-out initialization. `deploy/check-club-auth.py` exercises
actual local HTTP guest creation, room rendering, the delayed 401, and reload
at both viewport sizes. It creates disposable demo data only. This does not
prove production latency behavior, external media availability, or device audio.


Validation at 09:42 UTC on the exact pinned baseline plus this repair: all 295
root tests and 22 mocked Peer Pay checks, 171 release tests, five SaaS tests,
casino build, full audio browser diagnostics (including all 16 Studio pads),
the new desktop/mobile browser race check, 51 nested core tests, and sandbox
demo/tamper refusal passed in order. The baseline 18 table setup/solo-render
checks passed in both a 390 px and 1100 px viewport after splitting guest batches
across fresh stores; representative reconnects and standalone Solitaire
single-player/system modes also passed. The old served club module directly
matched the baseline SHA-256 `42ed7b29d7b98a78d838de2cb5580ceafa6d7f6a49cc0d6226fb1d98eea8d172`
separately from the 93-file manifest. Candidate club module SHA-256:
`07634465a29997904514a9ca7051a8be0cb2d29dc019e14ac018d8c0313cc6e7`.

### December 24, 2026 — repeated first-tap table seating

Baseline main/public build `1698f43db9c4d7ec902e4c1fc31ac51e9da62592`.
Read-only production verification matched all 93 manifest assets and 27 casino
page responses; no production accounts or table actions were exercised.
In a disposable local store, 700-ms delays on genuine guest and room creation
requests reproduced two guest creations and two room creations (all HTTP 201)
from two rapid taps at 390 px and two mouse clicks at 1100 px, despite only one
room being displayed. The client now serializes seat creation and joining
with one in-flight guard, disabled setup buttons and an accessible busy state,
released on completion or failure; no backend, limits, verification, odds,
payment or financial behavior was changed. The expanded local
`deploy/check-club-auth.py` checks repeated taps, the preexisting delayed
anonymous probe and reload scenario, and a retry after a synthetic pre-write
503. This is not a claim of observed production duplication or physical-device
audio playback.

Verified candidate on December 24 at 22:41 UTC: 319 root tests and 22 mocked
Peer Pay checks; 172 release tests; five SaaS tests; casino build; browser
audio diagnostic (including all 16 Studio pads, ten hallway doors, verified
slot narration and refusal cases); repeated-tap and retry smoke at desktop
and mobile sizes; Solitaire direct destination and reload at three sizes;
51 nested tests and the tamper-refusal demo. All passed sequentially.

### December 24, 2026 — late table poll after restarting

Baseline main and public build `acf1e20604c90f3aae5a8593ca5135cf415c45a7`,
demo-only health, all 93 manifest hashes and 27 public routes matched. The
served room script matched the source after its build-stamp comment. In a
disposable local server, a genuine completed Roulette room (version 2) was
read with a 3-second response delay. Restart created a different table
(version 1). The late response then replaced the fresh table display with
the completed one while the URL stayed on the new room. Reproduced at 390
and 1100 CSS pixels; normal subsequent new-table polls could not repair it
because the old version was larger. No production game action was performed.

The poll now captures its room ID and user when requesting state. It accepts
a response only for that same current room and session, and disregards
obsolete errors. No table rules, server authorization, result verification,
odds, account data or payments changed. Run `python deploy/check-room-restart.py`
after building to replay the delayed read on desktop and touch emulation,
require the new table to remain displayed, and verify a new practice action
and reload use that table. Provider requests are blocked in this local
browser and server fixture; no physical audio playback is asserted.

Candidate validation: the new delayed-read browser regression passed at 390
and 1100 CSS pixels with touch/mouse respectively; it also settled a new
practice pick and restored the same table after reload. The sequential
required gates passed 319 root tests plus 22 mock Peer Pay checks, 172
release tests, five SaaS tests, full build, and the full browser audio
diagnostic (16 pads, welcome recording, ten doors, narration and mute).
All ten original table rooms rendered with real local guest/solo creation
and fit one desktop and one mobile viewport (20 checks). The nested 51
tests and sandbox receipt-tamper refusal passed. The existing club
duplicate-seat, transient retry and Solitaire destination/reload checks
passed with explicit offline GIS/news-provider stubs after an unexplained
outbound-access guard interrupted a supplemental test wait. No external
provider playback, device speakers or real-world device behavior asserted.
Read-only public routes returned health/open 200 and anonymous me/rooms
401 with JSON; all 93 manifest hashes and 27 stamped page routes passed.

Release hold: the base Cloudflare workflow succeeded; the separate
[Azure check](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51684680283)
failed an unrelated traffic/headlights assertion (`test-kc-map.mjs:124`).
The traffic test passed on this local candidate. Do not merge this
candidate or trigger a production release until the existing failed gate
is resolved and the latest main is reverified.

### December 24, 2026 — revalidation on current aerospace/graphics main

The prior tested room-restart repair was rebased without changing the fix
onto current main `9e64459ffaa08a47b72bca51897cd9a93f751227`. Main's raw
room.js is still byte-identical to the reproduced failing baseline
(SHA-256 14574b3057899407488f4955f5f6204d32d4f87a16dbcfd30ca35e2d61c3eb66);
the public room.js likewise matches that baseline after its generated
build comment is removed. No duplicate repair was introduced.

Read-only public checks: health 200 DEMO_ONLY, anonymous casino/open
200 JSON, casino/me and casino/rooms 401 JSON; all 27 page routes 200 and
stamped. During deployment propagation the build manifest for the same
commit changed from 00:25:01Z to 00:25:48Z; the first observed TV hash
mismatch resolved against the later manifest. All 11 changed stamped
files were rechecked and all 82 unchanged hashes retained their exact
matches: 93/93 on the later manifest. This is deployment propagation
evidence, not a TV code or physical device audio failure. The latest
Cloudflare and Azure runs both succeeded (51693583506, 51693583497).
No production game actions, sessions, wagers or player records were
created during the audit.

Current-main candidate revalidation completed: npm test (319 root and 22
mock Peer Pay), test:release (172), test:saas (5), casino build, and
check-audio.py (12/12 browser diagnostic checks) passed in sequence.
The restart regression passed on desktop 1100 and mobile 390 CSS pixels:
the stale completed-table response did not replace the new table, its
next practice action targeted the new table, and reload restored it.
All ten rooms separately rendered and fit both viewports (20/20) with
disposable local solo tables. The 51 nested casino tests and sandbox
tamper-refusal demo also passed. These are browser and local demo checks,
not confirmation of physical device playback or external media providers.

## 2026-12-24 — table restart failure recovery

On the public-source baseline 158d571 (healthy DEMO_ONLY, 27 stamped public route GETs and all 93 manifest hashes checked across the two builds), isolated practice roulette reproduced a false fresh-table status at 390 and 1100 CSS pixels after the next room creation was rejected before any server write with HTTP 503. The completed table ID remained in the URL, but the client discarded its current table and the retry did nothing; the actual error was hidden in the setup view.

Restart now serializes leave/create, retains the prior room or confirmed ended room until a fresh creation succeeds, and reports a failed creation visibly. Repeated taps cannot start two new tables during a request. No server, account, payment, settlement, odds, or audio changes. The new check `python deploy/check-room-restart-failure.py` uses only disposable loopback data: completed and active-forfeit cases at both widths, injected pre-write 503, visible retry, exactly one replacement, practice action and reload.

Sequential gates passed: 325 root + 22 mock-only Peer Pay, 175 release, five SaaS, casino build, browser audio signal diagnostic, new four-case test, existing delayed-guest/duplicate-tap and restart checks, all ten original table rooms desktop/touch, Solitaire and 51 nested checks, isolated five-settlement/tamper-refusal demo. No production games or transactions ran. Physical speaker output, the absent separate HRM floor cut and an ambiguous commit-but-response-lost create are not verified.

## Dec 24 — mid-width lobby navigation

After the radio link reached main, the lobby's one-row navigation extended Sign in to x=1180.4 at a 1101 px viewport in local Chromium. A read-only replay of the live HTML and CSS placed the right edge at x=1178.2. The page switched to its compact layout at 1100 px, so the narrow desktop overflow did not appear in the phone checks. The lobby navigation now wraps links within its flex space. The controls and room order use the same markup and actions.

The browser diagnostic now targets the current accessible radio name, Mandingo Wave Radio. The assertions for first tap, browser signal, saved mute and reload are unchanged. The layout regression additionally checks 1180 and 1280 px and tests that the radio link can be tapped alongside the sound, host and sign-in controls. Production checks are read-only. Local signal checks do not establish speaker playback.

## 2026-12-25 — recover a committed practice table after a lost response

Reproduced locally against main `0180410b` in a disposable loopback demo. The browser's first solo `POST /casino/rooms` was committed by the actual server (201), but its response was deliberately dropped. Pressing the same button again created a second table rather than recovering the first (two owned rooms instead of one). This is the ambiguous-response case left open in the December 24 restart audit; it is distinct from a pre-write 503.

The shared table client now retains the exact create envelope for the current account, game, mode and restart target across missing responses, 5xx and rate-limit replies. A successful create clears the page's pending create requests; definitive client errors discard the failed envelope, and a changed account clears the in-memory state. The existing server-side create idempotency returns the same room on retry. Deliberately restarting again uses a new request. No server, authentication, payment, game rules, settlement, odds, or audio changes.

`python deploy/check-room-create-retry.py` reproduces the original failure and checks the repair at 390px touch and 1100px desktop: initial solo, initial friend invite, active restart and completed restart. It commits the real local create, aborts the browser response, checks owned room counts and exact request replay, confirms new intent receives a new key, and reloads the recovered seat. Existing pre-write-failure and simultaneous-tap checks remain applicable. This is same-page recovery only; abandoning the page, changing accounts, or losing the guest-session creation response is not covered. No production play or player data was changed.

Release validation: the five sequential required gates passed on the initial repair and again after rebasing onto concurrent transit-link main `53473935`: 418 root tests plus 22 mock-only Peer Pay checks, 210 release tests, five SaaS tests, casino build, and browser audio diagnostics (first tap, mute persistence, recorded-clip verification, four cabinet selections, verified-result refusal/replay protection, all 16 Studio pads, menu, TV and 3D exit). All eight new lost-response cases passed on both builds. The original restart failure (four cases), stale poll, delayed guest probe, repeated-tap, and Solitaire mobile/desktop checks also passed on the repair. Browser signal was measured; physical speaker playback was not verified. The prior public build manifest matched all 93 served digests (rechecked changed stamped files after both subsequent releases).

Additional loopback desktop/touch smoke (1100px and 390px): both intro controls opened the actual 10-second checked-in media, preserved mute, paused on skip, and restored lobby focus; the floor Enter control reached the hallway. All ten original table rooms returned their recorded greeting asset on first gesture, registered a browser mixer signal, created an isolated solo room, rendered the game area without horizontal page overflow, and exposed controls when applicable. The separate HRM floor cut remains unavailable in source; the checked-in fallback decoded successfully.
