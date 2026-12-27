# Blueback Gaming sound issues and fixes

> “This is one of the most challenging projects yet and I love it.”
>
> — Howard Rice

Reviewed December 18, 2026. The scope is the casino and its embedded ELI Studio. The separate ELI workstation has its own release process.

[Check audio on this device](https://bluebackgaming.com/verify-audio.html) · [Current build manifest](https://bluebackgaming.com/build.json) · [ELI Studio](https://bluebackgaming.com/casino-floor/#/studio)

## What failed and what changed

| ID | Reported or reproduced problem | Change | Verification and limits |
| --- | --- | --- | --- |
| S01 | The first tap on “Sound on” muted a fresh session. The control showed the saved preference before audio started. | The button now says “Enable sound” until the audio context is running. The global gesture handler skips the sound button. A failed start offers a retry. | Reproduced zero output before the fix. After the fix, the first tap produced a signal in Chromium. |
| S02 | The floor could enable sound but could not reliably mute it. Settings differed by room. | One mixer saves master sound and narration separately. Mute disconnects the output and cancels speech. | Verified silence after mute, sound after re-enabling, and voice preference across navigation. Storage restrictions may prevent persistence. |
| S03 | Ezmerelda could appear as text only on browsers without a local English voice. | Added recorded synthetic speech for introductions, turns and outcomes, independent voice controls, and optional After Hours phrases. | The public check plays the welcome clip. Unrecorded dynamic lines still depend on local speech synthesis. After Hours recombines recorded phrases every 48 hours. |
| S04 | Classic 777 had minimal spin audio. An occasional animation stall could prevent a result announcement. | Added reel motion and stop cues, clamped negative animation progress, and gated result announcements on receipt verification and operator settings. | Local demo spins completed. A positive return below the wager is a net loss. No win cue should play for it. |
| S05 | Multiplayer moves lacked distinct feedback. | Added card, tile, dice, wheel and reel cues tied to the table state. | Room greetings produced browser audio in ten rooms. Full two-device listening checks for each move remain open. |
| S06 | Studio Play and decorative meters could suggest sound without demonstrating output. The menu pushed pads off the first screen. | Play now runs a 92 BPM pattern. The meters sample audio. Test sound plays a tone. The menu overlays the pads and the studio requests a screen wake lock. | All 16 pads produced a signal locally. Menu toggling preserved playback. Mute and Stop silenced it. Screen wake depends on permission and the visible tab. |
| S07 | Opening video, TV and studio playback had separate sound paths. | The HRM replay respects master mute. Leaving the lounge mutes the YouTube player or unloads the Granicus frame. The studio stops when hidden or exited. | Verified muted HRM replay and return to the lobby. External player audio still requires provider and device checks. |
| S08 | A session alone could not establish which voice code was served. Mixed versions briefly caused a missing mixer error during deployment. | Added build IDs, versioned script URLs, a SHA-256 manifest, expandable served code excerpts and a public welcome signal check. | A stale test copy of stage.js produced 11/12 matches. The correct release produced 12/12. The hashes check consistency with the served manifest. The manifest has no independent signature. |

## If the player still hears silence

1. Open the [audio check](https://bluebackgaming.com/verify-audio.html) in the affected browser. Record the build ID and any failed file. If versions differ, reload after deployment and check again.
2. Tap **Enable sound** if shown. Select **Voice off** to turn narration on if needed. Tap **Play welcome**. Record the result.
3. If the signal is present but inaudible, check tab mute, site audio permissions, media volume, the OS volume mixer, Bluetooth routing and headphones. Compare with another browser on the same device.
4. If the signal is absent, retry in the foreground after a tap. Compare **Test sound** in ELI Studio with **Play welcome**. A working tone and silent welcome narrow the failure to narration, clip loading or decoding.
5. For a reproducible failure, record the URL, build ID, device, OS, browser version, output device, button labels, exact steps, observed signal and audible result. Omit credentials, session cookies and account data.

## Evidence and remaining checks

The production check on build [df1aa4810295](https://github.com/therealstablegenius/blueback-gaming/commit/df1aa48102955d094ec5b8dc72d753a33df0b77a) matched 12 files and detected a welcome signal. The 12 checks cover ten code files and two voice samples. They do not play every clip. Use the current manifest for subsequent releases.

- **Open — reported speech dropouts.** [HRM issues 16 and 17](../hrm-issues/ISSUES-2026-12-18.md) reported possible missing MP3 routes, unavailable audio context, persisted mute and speech cancellation on iPhone. Record the exact failing request, HTTP status and clip name. Compare the first gesture with subsequent lines and test the silent switch in both positions. Two successful MP3 checks cannot rule out failures on other paths.
- **Open — physical playback.** Confirm first tap, voice, mute, resume after interruption, and Bluetooth switching on iPhone Safari, Android Chrome and Windows Chrome. Record actual listening results before closing.
- **Open — room transitions.** With two demo accounts, verify one cue per move, no duplicates on reconnect, and no carryover from TV or studio after leaving. Test each supported TV provider.
- **Open — deployment continuity.** With an existing tab open during an update, check both a reload and a fresh tab. Both must load the new build with no missing mixer errors. A version query alone cannot pin an asset to a historical deployment.

## Repeatable local checks

Use Node 24 and installed project dependencies. Run the suites sequentially because release builds share the output directory.

```sh
npm test
npm run test:release
npm run test:saas
npm run build:casino
```

For the additional browser check, use Python 3 with Playwright and Chromium installed. Set CHROMIUM_PATH to use an existing Chromium executable.

```sh
python -m pip install playwright
python -m playwright install chromium
python deploy/check-audio.py
```

The browser check uses a temporary loopback server, an in-memory database and a fresh mobile-sized Chromium context. It blocks external requests and samples the browser's audio output. It checks first-tap activation, each pad, the running beat with the menu open and closed, mute, saved narration preference, served file integrity and welcome playback. It makes no bets and requires no microphone.

## Change history

- [Shared sound and Ezmerelda voice](https://github.com/therealstablegenius/blueback-gaming/commit/9083ac54dd8031d2e2112e0b8534bb3e6a9f74fa)
- [HRM replay thumbnail](https://github.com/therealstablegenius/blueback-gaming/commit/660e643e5d2bfe88a22011f0faf010880f917541)
- [First-tap activation and studio controls](https://github.com/therealstablegenius/blueback-gaming/commit/bf54f7d51cee449bdf283562803b97677503a12a)
- [Build stamp and public voice checks](https://github.com/therealstablegenius/blueback-gaming/commit/df1aa48102955d094ec5b8dc72d753a33df0b77a)

## December 20, 2026 — repeated Truth Ave introductions

The release test caught consecutive identical shuffle lines. With storage denied and a fixed random draw of 0.5, two normal starts both selected index 576. The selector now remembers the last opening per mode in page memory and still saves it for reloads where storage works. The regression test in test-truth-ave.mjs alternates normal and hunt starts with blocked storage and identical draws. With storage blocked, history ends at page reload. This tests line selection only. Physical playback remains unverified.

## December 21, 2026 — missing parlor greetings

On ccb9515b9e52, Spades, Bid Whist, Texas Hold’em, Three Card Poker, Pai Gow Poker, Video Poker, Bingo and Trucker Bingo requested `/voice/<game>.mp3` on entry. All eight URLs repeatedly returned HTTP 404 in production. The original ten tables had clips. In a fresh 390 × 844 Chromium demo without a usable local speech voice, tapping the room title produced a zero mixer peak for each new table. The manifest still passed because it listed only files already present.

Added eight synthetic introductions based on the existing room tips (Kokoro 82M v1.0, af_heart, mono 24 kHz MP3 at 48 kbps). Only the recordings ship. The mixer, caption text, player settings and result verification are unchanged.

The release test now requests the greeting for every entry in the server’s GAMES list, checks the response status, audio type and nonempty body, and compares the bytes to the manifest hash. It failed on the missing Spades file before the repair. All 18 passed after the repair. Repeating the local tap check produced audio signals in all eight affected rooms (peaks 0.459–0.602). To repeat, open each `/room?game=<game>` in a fresh local demo with sound and voice enabled, tap the room title and check the matching MP3 response and mixer output. Physical iPhone playback, Bluetooth routing and perceived voice consistency remain device checks.

## December 21, 2026 — Blueback Royale greeting

On build 2c4570f51f57, three public GETs for `/voice/royale.mp3` returned 404. In a fresh local mobile Chromium demo without a usable speech voice, both tapping the title at `/cabinet?mode=royale` and switching back to Royale produced a zero mixer peak. The other three cabinet greetings and verified result narration worked. The voice test covered all table games but sampled only Classic among the cabinets.

Added a recorded synthetic greeting, “Welcome to Blueback Royale. Three reels, one payline.” It uses the parlor introductions’ Kokoro af_heart voice and mono 24 kHz, 48 kbps MP3 format. The release test now checks status, media type, nonempty content and manifest hash for each cabinet in RULES and each table in GAMES. It failed on the missing Royale file before the repair.

To repeat without playing, tap the Royale title in a fresh demo, then use Switch machine to visit Classic, both five-reel modes and Royale. Allow each greeting to finish. The repaired clip returned 200 and produced a 0.438 mixer peak on both Royale entries at 390 × 844. Physical playback and voice consistency still require device checks.

## December 21, 2026 — duplicate greetings on floor tabs

On c399385d0c00, a single tap from the floor’s Dominoes room to ELI Studio requested the studio greeting twice. Switching to TV Lounge also requested two lines, about 170 ms apart in one local Chromium run. Each new narration cancels the previous one. Both the tab click and the hash router were opening the destination.

The hash router now handles changes of room. The click handler still handles a tap on the current room and works without the router. The audio check starts at the floor’s Dominoes room, taps the Studio tab, waits for routing to finish and counts narration requests. It failed with two studio requests before the change and expects exactly one. This checks browser behavior only. Physical playback and third-party TV audio require separate verification.

## December 21, 2026 — lobby Voice and Sign in controls overflow

On a96c223c86d7 the Invitation link increased the space needed by the single-row header. At 844 CSS pixels wide in Chromium, Voice extended to pixel 901 and Sign in to 990. On 408900109f14 Voice fit at that width, but Sign in already extended to 908. At 960 pixels both had fit before the change. Mobile auto-zoom could hide the overflow by shrinking the page.

The lobby header now uses its existing wrapped layout through 1100 pixels. Other sections keep their original breakpoints. All links remain available.

The browser audio check now compares the header controls with the requested viewport width and tests tap targets for sound, voice and sign-in without activating them. Before the repair it failed at 821 pixels with controls extending to 988.5 pixels. These are Chromium layout checks. Physical device playback and browser-specific text scaling remain separate checks.

## December 21, 2026 — TV Lounge rotation ignored mute and exit

In a local replay of e63e4d24da74, Channel 1 advanced from YouTube to Granicus clip 14624. Leaving for the hallway or muting TV left the frame pointed at the clip. Selecting channel 7 directly also loaded that frame with master audio off. The guide still identified Channel 1 as the rotation, so the exit handler missed its active provider. Granicus does not use the YouTube mute command.

The lounge now tracks the active Granicus URL separately from the guide selection. It unloads the frame when muted, hidden or outside the lounge and offers “Load clip with sound” on return. Restoring sound reloads the selected clip and may restart it. This also applies when TV volume reaches zero. YouTube keeps its own mute commands.

The browser audio check blocks external requests, simulates the end of the first rotation item, and checks the frame address on exit, restore, TV mute and direct tuning with master audio off. It failed on the retained frame before the repair. These checks cover the casino controls. They do not verify external stream availability, player behavior or physical speaker output.

## December 22, 2026 — TV release check assumed a fixed first rotation item

Commit 5885bb1 added the verified Blueback Gaming 2027 lineup video before Kansas City Bomber in the Blueback Main rotation. The TV correctly advanced from the lineup to Kansas City Bomber, but `deploy/check-audio.py` still required the first simulated ending to land directly on a Granicus clip. On current main 718c84a, the otherwise complete browser gate therefore ended with `Main rotation did not advance to a Granicus clip`.

The check now simulates at most ten consecutive YouTube endings and requires the configured rotation to reach a Granicus clip. It then retains the existing exit, sound-restore, TV-mute and master-mute assertions against that exact clip. This makes the gate tolerant of verified YouTube additions without weakening the provider transition or mute tests. TV code, channels, playback behavior and provider URLs are unchanged. External provider playback and physical speaker output remain separate checks.

After the repair, the sequential candidate gates passed 197 repository tests plus 22 mock Peer Pay checks, 51 nested casino tests, the five-settlement tamper-refusal demo, 137 release tests, 5 SaaS tests, the full casino build and the complete browser audio/UI/3D-exit suite. The browser detected a signal; physical device playback was not tested.

## December 21, 2026 — 3D world continued sounding after master mute and browser Back

On c50b08ea0193, a local two-tab check enabled world sound and tapped Stop on the decks. Muting the lobby left the world control on and its Web Audio signal peaked at 0.238. Navigating directly to the hallway bypassed Leave. The vinyl loop continued there, including a peak of 0.018 with master sound off. The detached promo video also stayed unmuted when tested separately.

The world now mutes its Three.js audio, stage, chess and promo on master mute, when hidden or on room exit. During testing, stopping chess speech replaced the world mute with a slower fade and left a measurable signal after 1.2 seconds. Chess now adjusts the world mix only while sound is on. Only the explicit world sound control can re-enable a muted master from the walkthrough. Deck effects and questions respect the saved setting. Turning master sound back on elsewhere does not restart world sound.

The browser check uses the local low-quality 3D view, blocks external streams, disables hallway narration for the signal measurement and checks master mute, promo state, sound restore and hash navigation. The old code failed the master mute assertion. WebGL is needed for this check. Browser measurements cannot verify external streams or physical speaker output.

## December 21, 2026 — stale cabinet result after a rejected receipt

On build 4aa7f667e884, a verified Classic 777 spin played the loss clip. In a disposable local demo, changing the next response’s proof nonce caused the expected mismatch warning. The cabinet skipped the announcement, but toggling master sound and then Voice requested the earlier loss clip twice. The mixer had stopped playback but retained the previous line for replay.

The cabinet now clears that line when a spin or retry starts. A verified result can still supply a new announcement. Receipt verification, game rules and settlement are unchanged.

After building, run `python deploy/check-audio.py`. Its loopback test requires a result clip for the first verified spin and rejects any result clip request for the mismatched spin or either sound toggle. The test changes only a local browser response. It cannot confirm physical speaker output or iPhone silent-switch behavior.

## December 21, 2026 — returning to Sound from Help and Decks on phones

At 390 × 844 on 779b9f684ac8, the 3D audio check timed out tapping the hidden Sound button. Sound worked under MENU, but opening Help or Spin the decks hid the drawer containing the only panel toggles. Neither panel had its own close button. Players lost access to Sound and Leave.

The phone drawer now puts a Close help or Close decks button inside each panel. It uses the existing toggle and returns focus to it. Desktop controls are unchanged. After building, run python deploy/check-audio.py to open both panels through the drawer, close them, return to Sound and check master mute, promo mute, reactivation and hallway exit. This exercises local Chromium with touch emulation. Actual phone speakers and external streams require separate checks.

The nested floor test also failed on an obsolete “Demo pads only” string. Its remaining expectations referenced a room-owned AudioContext, an old Three.js version in a comment and an outdated script policy. The test now checks the demo disclosure and pad label, shared mixer activation, actual local Three.js import and package pin, and current script directive. No site policy or asset permissions changed.

## December 21, 2026 — Oriole Classic replayed an earlier result after refusal or reset

In a disposable touch Chromium session on source 8cac35131274, a settled push played a 2.125-second result clip. The next spin supplied a deliberately invalid payout claim to the original local verifier. The gate refused it. Toggling Sound and then Voice each started the previous clip again. The same clip replayed in a new session while its receipt said “No spin recorded”. The earlier Classic 777 repair covered the separate cabinet page.

The browser floor now clears the mixer's saved line before a new commitment and when replacing an existing session. A settled spin can supply a fresh line. The settlement gate, receipt history, payout rules and session balances are unchanged.

After building, run `python deploy/check-audio.py`. The loopback test observes the embedded result clips, requires a settled result on either side of a session reset, then checks both controls after the reset and after a genuine refusal. Its pre-fix run requested the old push clip twice on reset. Only the isolated browser session receives the invalid claim. No production play is required. This checks clip selection in Chromium. Physical playback, iPhone silent mode and third-party TV availability remain separate checks.

## December 23, 2026 — welcome diagnostic accepted the readiness chime

On public build `37eb1ba16b56`, all 93 manifest hashes matched. A disposable local replay of that source then verified the manifest, blocked only the subsequent welcome MP3 request, disabled local speech voices and tapped Enable sound followed immediately by Play welcome. All three attempts reported a welcome signal (-17.7, -21.0 and -17.7 dBFS) even though no welcome recording or speech fallback could play. The diagnostic sampled the shared output bus, which included the readiness chime.

The public diagnostic now taps the recorded source of its own narration request rather than the entire mixer. It samples only while the original master output remains enabled and running; sound effects, prior speech, and speech synthesis fallback cannot establish a recorded welcome signal. Ordinary narration, mute, media, and result verification are unchanged. A recorded-source signal is not proof of actual speaker output, and the diagnostic cannot measure browser speech synthesis fallback.

The loopback regression in `deploy/check-audio.py` tests the failed request immediately after enabling sound, requires a negative result, restores the MP3 request, then requires a positive result. No production playback, account or game state was modified.

## December 23, 2026 — casino master mute and the station

On public build `6e25fc990fe2`, the served radio module matched main. Its separate Web Audio graph started when a Studio pad was tapped with master sound already off. In a disposable replay, switching the Studio master off left a peak of 0.336 in the browser signal. The radio preference and the master mute were independent, so Master Sound did not silence the station.

On pages with the casino mixer, the station now respects the saved master state before starting. Master mute immediately silences its local fallback, stops recorded station voice, and sends mute and pause to the embedded player. It clears queued playback commands if that player has not yet initialized. When Master Sound is restored, the current gesture can resume the station if the separate radio preference is on. Pages without the casino mixer keep their existing radio controls.

The local browser regression in `deploy/check-audio.py` exercises a first pad tap under saved mute, explicit restore, re-mute and a reload with the radio preference still on. The separate pad test turns the station off so background music cannot pass a silent-pad check. This uses browser signals and blocks external media requests. Live YouTube behavior and physical-device playback remain separate checks.

### Dec 24 browser probe maintenance

The Studio continued exposing the Radio switch after the region name changed to Mandingo Wave Radio. The old region name in the test caused an element lookup failure before any assertion about audio. A local replay with the current name passed first-tap, mute, restore and reload. The full browser diagnostic covers the corrected selector and the widened lobby navigation checks. Physical device playback remains a separate check.

## December 26, 2026 — Music controls disappeared in mobile ELI Studio

The music dock release moved the shared Music button into the phone drawer even when the casino was in ELI Studio. At 390 × 844, the Studio pads and master sound still responded, but the drawer belonged to the hidden 3D walk view. A local replay of the served scripts reproduced the hidden button. Moving the button outside the drawer also exposed an overlap with the Studio sound button.

The 3D walk view now adopts the dock only while its stage is visible. ELI Studio places the same Music button inside its toolbar. The dock closes when it moves between views. The browser checks explicitly open the dock, test a first pad tap with a saved master mute, confirm the radio preference survives reload, and verify the Music drawer and hallway button during a 3D transition. Table checks verify the dock starts collapsed and loads its player only when opened.

The browser tests use a disposable loopback demo and block external media. Physical-device audio and external player playback remain unverified.

The patched UI passed locally, including opening Music in the 3D walk drawer and reopening it in Studio after the transition. The initial release was held. The main revision used for this candidate, `a4211711`, already lacks the `HyperAerospaceCore` and `ISA` exports used by several bundled games. The deployed revision `e1307e14` still provides them.

After the flight kernel repair, the combined candidate passed the full local browser audio check, including the 3D exit. Physical speakers and third-party playback remain unverified.

## December 27, 2026 — HRM opening media recovery (reserve)

On main c0c40bb09dd47c06d5dc4af470c158252aa273b4 the lobby and floor each used a single child source. A loopback 404 for the opening MP4 left the introductory screen up until Skip. Desktop and emulated 390px touch reproduced the issue on both pages. The available local checkout matches main's two opening scripts and both HTML source blobs. This is a local failure injection, with no production media outage established.

Both players now give the sole MP4 URL directly to the video element so its error persists even when the browser discovers the failure before the scripts load. An unavailable intro returns visitors to the lobby or hallway, with the floor route guard preserving room deep links. A lobby replay retries the failed source and restores focus to its trigger if the retry also fails. Autoplay refusal still leaves the normal controls available. The floor bundle retains the original source path and existing fallback substitution.

Build the casino and run `CHROMIUM_PATH=/path/to/chromium python deploy/check-intro-media-recovery.py`. The loopback test forces the media 404, checks fallback and replay focus, and checks ordinary Skip on both surfaces at desktop and emulated mobile widths. It blocks all nonlocal traffic and mutes Chromium output. Physical playback, other browsers and independent provider availability remain outside this check.

## December 27, 2026 — independent ELI Studio interruption regression coverage (reserve)

The current Studio and mixer source blobs match GitHub main `9050710a16fed8f7226a78e29a153c77e9d34714`. Added `deploy/check-studio-interruptions.py`: in a disposable loopback casino, deny wake-lock requests until explicitly allowed, verify a manual retry and release, use keyboard Escape or touch to close the Studio menu, close the real Chromium audio context, then verify a genuine tap creates a replacement context. A sampled replacement-bus signal exceeds the threshold in both desktop and 390px touch emulation. Continue the pattern, leave Studio, and require its pattern state and the simulated wake lock to be released. External requests and WebSockets are blocked; Chromium is muted. This establishes browser signals and recovery behavior, not audible speakers or actual OS wake-lock permissions.

The test passed in both viewports without page errors. No new runtime regression was reproduced in this supplemental check; the previously diagnosed intro media and graphics issues remain reserved. No production player actions, data, payments, odds, pushes or deployments were performed. The current hosted Cloudflare run fails on the existing missing AxiomHyperEngine export, and the Azure check fails before deployment. The root and release gates remain blocked. Do not release.
