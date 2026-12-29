# Casino radio readiness and folded-panel verification

December 28, 2026. Reserve branch based on 26e9d8355c2e000f3901b760a326d3f97c985150.

## Reproduction

- The current-main-based [civic CI run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52433130718) built the casino. Its audio diagnostic stopped at the first Studio radio assertion. The main drawer is now deliberately folded into a tiny rendered box, so asking Chromium whether the whole box is hidden fails. Main's three old dock assertions also fail in the root suite. The [December 27 radio change](https://github.com/therealstablegenius/blueback-gaming/commit/94e2f27ec2b886d70c0376fc3e3fd0bc40756d9f) explicitly preserves radio playback while folded.
- Delayed player readiness also exposed a separate source defect. A hold can occur while the frame's start commands are queued. The ready handler flushes that queue and starts the current song based on the station's live flag, even when the station is held. The earlier stop paths could leave obsolete start commands queued. The regression fixture executes the production Station methods against a disposable frame object with recorded commands.
- On main the new fixture fails on hold. With the patch, the five offline test bodies pass in the JavaScript isolate. The new regression checks hold, power off, master mute, page hidden and active controls. It never loads a provider or music recording.

## Repair and limits

Clear commands queued before playback is stopped. At readiness, accept playback commands only when the station is live, allowed, unheld and visible. Keep the existing folded playback and persisted panel preference. Browser assertions check folded class, hidden panel controls, retained frame, player action reachability, and silence while master sound is off. Repository CI runs all specified gates sequentially and a disposable loopback Chromium demo without provider playback. Device speaker output and active provider behavior require separate verification.

Main's [Cloudflare release gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424200755) failed two Sky Run cases, and [Azure](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424200824) recorded 21 baseline failures. Current public [monitor detail](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52432217274) reports HTTP 403 for the lobby, floor and health route. That is access evidence from the runner. The run's top-level success masks the underlying check failures; production propagation and source parity remain unverified. The [existing monitor issue](https://github.com/therealstablegenius/blueback-gaming/issues/347) already tracks the access symptoms.

Existing Studio meter and TV cue drafts #454 and #447 are independent. This branch edits neither implementation. Verified the reserve branch does not match the production workflows' push filters. The new workflow has read-only permissions and no deployment step.

## First reserve CI result

[Exact first candidate run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52434257410) passed all 37 focused Node tests and all five SaaS checks. Casino build and graphics smoke passed. Root improved from 622 pass / 21 fail / 3 skip to 626 pass / 18 fail / 3 skip. Three stale radio failures are gone and a new regression passes. The release suite has the same failures as the base comparison (two Sky Run cases and a prebuild character-motion test without generated artifacts). No release gate was bypassed.

The loopback Chromium run passed first tap, mute and reload, poker layout at four viewport sizes, Classic 777 proof-mismatch and Oriole refusal/reset behavior, 16 pad signals, menu playback, all ten door targets, Ezmerelda welcome and 12 served hashes. It then failed the 821×600 lobby Voice tap because the test observed neighboring controls intercepting the touch after resizing. This separate failure needs fresh-page versus resize comparison. Continue independent TV and 3D checks before returning the lobby result, and log CSS viewport, geometry and hit ownership. Preserve the failing tap as a required assertion.

## Tablet isolation result

[Follow-up run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52435193391) passed an actual fresh 821×600 tablet tap. Browser hit testing selected the intended elements at their CSS centers after resize. The failed sequential touch trials retained a 400 CSS pixel visual viewport at 2.05× scale for 821×600, rising to 3.20× for 1280×800. The resize harness was mixing CSS geometry with the old mobile touch viewport. Continue checking every original width and every original target. Use CSS hit tests after hot resize and fresh browser contexts for actual touch trials at each width. Do not infer a physical-device result or change production layout based on the stale viewport. The follow-up loopback run also passed the TV exit, restore and muted-navigation tests and 3D promo master mute and hallway exit.
