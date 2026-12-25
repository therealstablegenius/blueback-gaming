# Mandingo Wave Radio — engineering and release roadmap

Station owner: Howard Rice Media. DJ identity: SEXCHUN8. Public route:
`/mandingo-wave-radio`, with `/sexchun8-radio` preserved.

The worker's target is a globally available, high-quality, responsive and AI-assisted
radio experience. “Sentient” is a product ambition for contextual assistance, not a
claim that the software has consciousness. Ratings and performance claims require
measurement. All work stays isolated from game, wallet and payment functionality.

| Capability | Staged / next work |
|---|---|
| Original realistic 3D boombox | Responsive original CSS shell and three skin choices staged; optional interactive 3D renderer and device tests next. |
| AI DJ | Reviewed text shout-outs staged; authorized/generated voice announcements, context and moderation next. |
| Live DJ | Local two-deck DJ tools staged; authenticated broadcast operator controls and permitted audio source pending. |
| Worldwide synchronization | Shared UTC slot schedule, local/KC clocks and shared approved announcement queue staged; audio transport and synchronization pending licensed source. |
| Concerts | Design authorized-performance player and event access; no media bundled. |
| Equalizer | Ten filters, output volume, balance and compressor staged; real-device audio verification pending. |
| Visualization | Actual analyser-based peak/RMS and frequency meters staged; mock graph tests only. |
| Artist discovery | 50-entry directory, search and local favorites staged; verified bios, interviews and opt-in profiles next. |
| Listener requests | Persistent moderated request links/shout-outs staged; abuse-resistant voting next. |
| Listener map | Plan opt-in aggregated coarse regions with privacy thresholds; no synthetic audiences or exact addresses. |
| Mixing console | Two user-selected local files, native transports, equal-power crossfade, main-output solo cue staged; separate hardware headphone routing and audio testing pending. |
| Background listening | Independent app identity staged; browser/OS lock-screen and vehicle interoperability require real-device testing and a broadcast source. |
| Channels | Design regional and genre editorial schedules; only one existing station schedule preserved today. |
| Artist submissions | Design authorized upload intake, attribution, rights declarations, human review and storage quotas. Never publish without permission. |
| Personalization | Local boombox skins and artist favorites staged; opt-in listening history and additional preferences next. |

## Release gates
- No unrelated diffs; reconcile current main with the candidate branch before merging.
- All repository release tests and focused radio tests pass; real iOS/Android/desktop
  media, UI, keyboard and network recovery verification before production release.
- Confirm permitted broadcast source, rights, regions, format and moderation workflow.
  User-submitted external links remain review references, not media sources.
- Verify the radio route, tenant isolation, privacy controls, requests and shout-outs.
- Record measured startup/response latency, audible playback, performance and WCAG
  accessibility results; distinguish target metrics and test simulations from measurements.
- Obtain owner release approval; monitoring and a rollback plan must be ready.

## December 24, 2026 — queue/inbox hardening and browser verification
- On the stacked radio-only draft, an inbox receives a distinct in-memory
  session generation. Lock, navigation (including back/forward cache), and a
  new login immediately clear the private inbox and invalidate all prior
  responses, even when the same key is re-entered. An in-flight moderation
  response cannot unlock, refresh, or overwrite another operator session.
  Lock cannot reverse a server write already received; refresh the inbox before
  attempting a review after an ambiguous error. No automatic POST retries.
- The request dialog now has its accessible name attached to its visible title.
- Real browser smoke (Chromium 158, loopback MachineCore, allowlisted station
  files only) exercises desktop 1280×900 and emulated mobile 390×844,
  compact 320×640, and landscape 844×390 with reduced motion. All four routes
  and gallery reference, directory, favorites, skins, keyboard dialog and
  focus return, request approval, private inbox lock, queue outage/recovery,
  Web Audio initialization/silent suspend/resume, EQ/cue/crossfader and invalid
  file rejection passed. No media was loaded or played; external requests and
  media requests are blocked and asserted absent. Reproduce:
  `PLAYWRIGHT_MODULE=playwright node deploy/test-mandingo-radio-browser.mjs`
  (or specify an installed module path and `CHROMIUM_EXECUTABLE_PATH`).
- Observed local queue+directory readiness in a single four-profile run:
  202/155/175/187 ms, respectively. Target for later measurement: p95 under
  2 s on defined representative mobile broadband; queue request deadline 8 s
  is a configured bound, not latency evidence. No production performance,
  complete WCAG conformance, audible playback, background/vehicle support,
  or physical device result is asserted.
- Focused queue and mixer tests (19), related practice game/table and receipt
  tests (22), nine selected existing backend/checkout/accounting tests, and seven
  selected legacy station tests passed. The new
  session-generation regression fails on the prior implementation (stale
  private rows reappear); an independent two-tenant queue test checks storage,
  credential and ledger isolation. Full production build, complete root,
  release, SaaS and legacy media/build tests remain outstanding. The local
  text-only fixture deliberately omits media; it is not a release bundle.
- Read-only Git merge-tree checks found no content conflicts between main
  `df0bbc6` and either the approved player head `14fa6d8` or its queue draft
  parent `c7d9f27`. This does not authorize a merge or guarantee that current
  GitHub branch protection and the complete integrated release gates will pass.

## December 24, 2026 — queue lifecycle and independent startup
- Queue displays now clear immediately on browser offline, hidden-page and
  pagehide events. In-flight reads are invalidated by epoch; late responses
  cannot republish withdrawn or cached moderated text. A fresh successful
  poll is required after online/visible/bfcache restoration. A user's explicit
  pause is retained across these transitions. Schedule clocks and local
  authorized-file mixing are independent; no automatic media playback.
- The optional directory imports load independently of request, shout-out and
  operator controls. A slow metadata response no longer prevents the queue
  from initializing or a listener from opening a submission form.
- Regression proof: the expanded Node lifecycle test fails on the prior
  implementation when a tab becomes hidden. The new Chromium startup test
  deliberately holds the schedule module; on the prior implementation queue
  initialization exceeds its five-second test timeout. Both regressions pass
  on this patch. Chromium also tests actual offline/online emulation and
  simulated pagehide/pageshow events (not a physical back-forward-cache test).
- Executed against a pinned, local-only integration of main `1900e92` with
  draft `168b82f` (73 verified source/icon files, no music/media): 19 queue/mixer,
  22 practice game/table/receipt, 9 selected backend/accounting/checkout/fleet
  tests and 7 selected legacy station tests passed, along with all four
  Chromium profiles. Local queue+directory readiness: 429 ms desktop (with
  deliberately held directory + dialog interaction), 136 ms mobile, 173 ms
  compact and 176 ms landscape. These are one local run, not production SLAs.
  No external requests or media playback occurred. Two additionally attempted
  legacy/full-lobby cases stopped at omitted build tooling and video fixture;
  full release/build/SaaS, actual audio, WCAG conformance and physical devices
  remain unverified. Main `e5a13c0` subsequently adds only a conversion module;
  its read-only integration has the same selected source files and no merge
  conflicts. No conversion or payment code changed in this radio patch.
- The approved #140 head remains unchanged, both production radio aliases
  still returned 404 while lobby, health, cabinet, room, Truth Ave, KC 3D and
  The Don returned 200. Existing graphics checks on #140 and the prior #143
  head succeeded, but are not complete release gates. Do not merge or deploy
  until the updated integration is reviewed, full gates are verified and
  owner approval applies to the exact candidate. No rights/source configuration
  has been supplied for worldwide audio; keep global broadcast disabled.

## December 24, 2026 — listener receipt isolation and full integration gates

- One listener write can be in flight at a time. The sending form's fields
  are read-only until its result, but Close/Escape remains available. A
  newly opened request or shout-out can be prepared while the previous
  submission completes. A late receipt can never reset that newer draft;
  the receipt identifies the previous submission kind and remains visible
  outside the dialog. No submitted private details are copied into this
  status, persisted by the new code, or automatically retried.
- A successful HTTP response is accepted as a receipt only if its payload
  has the expected submission kind, pending status, and bounded nonempty
  receipt ID. Unexpected success responses are reported as ambiguous
  delivery, retaining the current draft for manual checking.
- Regression evidence: real Chromium on the prior `93fbb36` code erased a
  newly typed shout-out when a held song request completed, and claimed a
  receipt for a malformed HTTP 200 response. Both regressions fail before
  this patch and pass after it. The test intercepts only the controlled
  local POSTs, asserts exactly one write per submission, and retains the
  prior keyboard, queue moderation, silent Web Audio and network checks.
- The original approved #140 head is unchanged; this patch is limited to
  standalone station markup, CSS, script, browser regression and roadmap.
  Main, game audio, payments, tenant code and broadcast configuration are
  untouched.
- The complete local integration was verified against current main
  `158d57112818144cc281f2eac1a25b007aabe1a9` plus parent draft `93fbb36`
  and the four changed functional/test files. A read-only merge-tree had no
  content conflicts (base integration tree `77bb186486cd0e7acab6459ab617a492de52debe`);
  all 9,299 tracked source/assets matched the expected blob IDs or exact
  tested patch bytes. The full verification used existing cached repo assets; neither the
  player nor the tests requested external music/media URLs, and no audio
  or music was generated or played.
- **Executed gates on this integration:** full build succeeded; root suite
  346/346 plus 22 mock Peer Pay checks (zero transfers); release suite
  194/194; complete SaaS suite 5/5 (including isolation and persistence);
  nested casino suite 51/51; sandbox evidence demo accepted clean records
  and rejected intentionally tampered records. Four real Chromium profiles
  passed with no media playback or external network requests. The built
  lobby and all four new/legacy route variants returned local HTTP 200;
  seven station assets were byte-identical to the tested source. The full
  gates also passed on the earlier observed main `6c04cb3`. The previous
  draft head's GitHub graphics gate #70 passed; the new commit's remote CI
  result must be verified separately.
- Observed local queue/directory ready times: 405 ms desktop (held metadata +
  dialog interaction), 104 ms mobile, 121 ms compact and 107 ms landscape.
  These are one loopback Chromium run, not production performance.
- Public GET checks still returned HTTP 404 for both radio aliases and
  trailing-slash variants; lobby, health, cabinet, solitaire room, Truth
  Ave, KC 3D and The Don returned 200. The hold is not a production outage
  of those games. The stacked candidate now has full local software-gate
  evidence, but still needs integrated review/owner approval for the exact
  head, production and real-device checks, and authorized audio/source
  configuration. No public merge/deployment or audio enablement.
