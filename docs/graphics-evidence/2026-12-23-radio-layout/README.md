# Sexchun 8 Radio box layout: evidence (Dec 23, 2026)

Branch graphics/radio-box-layout-20261223, on top of main b98b554e (merged in by root at 65fdb989). Only the position and presentation of the box change. What plays, playlists, volume, mute, autoplay, the saved on/off choice and the voice are unchanged. The YouTube player stays 200×200, YouTube's published minimum, and is never hidden or covered while it plays.

## What changed
- Portrait phone, song playing, and a large game panel (story card, settings sheet) leaves no clear spot:
  - The box docks as a full-width band at its corner's edge, top or bottom. The player sits on the left with its controls beside it.
  - The panel moves into the rest of the screen and gets its own scroll if it is too tall. A centred card inside starts at the top, so nothing is out of reach.
  - The box docks only if the band covers less than the best normal spot. It tries its own edge, then the other edge.
  - The panel's own inline styles come back when it closes, when the song stops, or when the player presses Move.
  - Game scenes (anything containing a canvas or video) are never moved.
- Read-outs (ids/classes such as fuel, depth, budget, speed, gauge, timer, clock, score, rr-inst) now count as 40 in the placement, against 2 for plain text. The box prefers covering a message to covering a gauge.
- A ResizeObserver re-places the box as soon as it grows, for example when the player frame arrives or a longer title appears.
- Fixes from the review of PR #103 (root's head 65fdb989):
  - Text is measured by its real line rectangles (Range.getClientRects), so a large story block counts and an empty container does not. Lines and boxes hidden by a scrolling or clipping ancestor are left out, so a docked panel's scrolled-away lines no longer count against the band.
  - panels() and redock() never take an element that is itself a canvas, video or iframe (or contains one). Scenes are never moved.
  - The band has no transition (`.sx8.band { transition: none }`) and the dock choice is measured with offsetLeft/offsetTop/offsetWidth/offsetHeight, which a running transform does not affect.
  - redock() keeps the band unless it covers a control. Story text under the band no longer undocks it, and a fresh dock gets 1.5 s to settle while a card slides in. Before this, She Devil's first mission card made the box dock and undock every ~3 s, sliding over the ←/→/DUCK/GO touch pad each time (before-/after-she-devil-mission-390x844.jpg; seen in 2 of 4 survey runs before the fix, 0 after).
  - Sunken Town's 3D dive (#d3, z-index 60) covered the box (z-index 41) while the song kept playing. While the dive is open the box now sits above it (`body.d3-active .sx8 { z-index: 61 }`), and the normal placement keeps it clear of the dive's gauges and swim controls.

## Before / after (390×844 with touch, and 1280×720)
| Page | Before (main 7cb9dbb5) | After |
|---|---|---|
| Killa City settings | Box over RUNNER, KILLA, MEDIUM, LARGE, XL, SOLID BACKGROUND | Band at top, settings sheet below it, all controls clear |
| She Devil intro | Box over the story text | Band at top, story card below |
| Paseo intro | Box over the story text | Band at top, story card below |
| River Run (riverboat) 1280×720 | Already clear of BUDGET/FUEL/DEPTH on main since #93 | Still clear |

| She Devil intro, real start, 65fdb989 | Box at [12,254] over the story for 20+ s (pr103-65fdb989-she-devil-realstart) | Band at top, story clear |
| Paseo intro, real start, 65fdb989 | The game's own canvas got max-height 627px and translate 0 213px (no visible change, but the scene was moved; pr103-65fdb989-paseo-realstart) | Canvas untouched |
| Sunken Town 3D dive | Box hidden under the dive while the song plays | Box above the dive, clear of gauges and Rise/SWIM/Sink (after-sunken-town-dive-390x844) |

After pictures are from real starts (a blank tap at 12,40, then 7 s). Files: before-*.jpg / after-*.jpg / pr103-65fdb989-*.jpg. The video area shows a blank stand-in because the test build blocks outside sites.

## Checks
- deploy/test-radio-start.mjs with BAND=1: real starts at 390×844 with touch on she-devil intro, paseo intro, killa-city settings, i70, truth-ave, heist, prospect, fleet, causeway, gate70 and the sunken-town 3D dive: 11/11 pass. Each asserts the box and its On switch are on screen and nothing is drawn over the box, a band is flush with the top or bottom edge, no canvas or video inline style changed, no control is under the box, and on the two story intros no line of story text is under it. On 65fdb989 the same check fails she-devil (story text) and paseo (canvas moved). band-realstart-report.json.
- deploy/test-radio-start.mjs, every page with the box (36), 390×844, real touchscreen taps: 36/36 pass (rerun on this head). Known limit: index. touch-start-report.json.
- deploy/survey-radio.mjs, 36 pages × 1280×720 / 390×844 / 844×390 (108 views). It now also fails a view if the box or its On switch is outside the screen.
  - main e734252 (before #93): 72 views with a gauge or control under the box. Off-screen was not checked then.
  - The survey now counts only the part of a control that a scrolling or clipping ancestor leaves visible. A control scrolled out of its own panel is not under the box. This matters for Bullet Train's phone menu: with the band docked at the bottom, the menu scrolls in the space above it. Its two route buttons and two check boxes sit further down that scroll and are reached by scrolling the menu, not hidden by the box.
  - This branch before the review fixes: 23 of 108.
  - This branch now (head after the review fixes): 16 of 108, no view that was clear before is a problem now. survey-after.json.
  - Data: survey-before-e734252.json, survey-after.json.

## Remaining overlaps (this branch, survey rectangles [left, top, right, bottom])
- index (casino hall), phone: buttons fill the screen. The box covers 2–4 menu or door buttons (Every RTP, Blueback Flagship, ›, Ez picks), never Enter. This was already the known limit in #93.
- room: the box is below the viewport, at y 819–1108 on desktop and 969+ on phone. It is the same on main and comes from the room page, not this change. Not fixed here.
- fleet: the board's grid cells (A5–A10, H1–H5) at all three sizes. The board fills most of the screen and no spot is free of cells.
- courtroom, phone and landscape: the form fields (Defendant name, Offence, Sentence days) span the width.
- cave-world, phone: the right-hand chamber buttons.
- stl-nights, desktop: Ledger/Pause, measured when the survey's start click had failed. Its menu state is clear.
- sunken-town: in landscape the box covers DEPTH/AIR/LIGHTS read-outs.
- causeway and paramotor, landscape: one button each at the edge of the box.
- truth-ave, desktop: the map read-out.
- bullet-train, phone: with the band docked at the bottom, the two route buttons and two check boxes are further down the menu's own scroll (after-bullet-train-menu-390x844.jpg). They are not under the box, but a player has to scroll the menu to reach them.
- heist, phone: Name the job, in the forced-playing state.
- causeway, phone (real start): the box covers the left part of the title "The Chroma Toxic Causeway"; the band would cover All doors/Lobby, and no other spot is free of the card and touch pad.
- fleet, phone (real start): the box covers the label "Your water"; no control is under it.

Untested: real phones and tablets, iOS Safari, a real playing YouTube video (outside sites are blocked; a stand-in of the same size was used), and keyboard use of the band beyond Tab/Enter on Move/On, which are the same buttons as before.
