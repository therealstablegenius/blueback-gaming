# Discovery Flight — Wheeler Downtown Airport: Full Narration Script

Howard's order (2026-12-26): the Discovery Flight "should be fully narrated."
Narration standard: Ziggy narrates every written part with feeling, emotion
and storytelling fervor (2026-12-23). Voice of record: avocado_v2:vdc_12430
(the KC3D full-narration voice), rendered with the house TTS pipeline
(/opt/hatch/bin/tts speak, ffmpeg-normalized mono 64 kbps MP3).

Lines marked **sim** are the experience's own words, reproduced verbatim
(discovery-flight.js, kmkc-action.js STATIONS, chamber-flight.js
FLIGHT_DISCLAIMER) — never rewritten. Lines marked **connective** were
written for the silent stretches, in the pilot's register: warm, unhurried,
a pilot who loves this city showing it to someone for the first time.

Playback wiring is the house wiring: the flight's say() triggers the voice
(SimKit AudioEngine path); the casino floor's Narrator (narrator.js) plays
the recording of the exact words, named by its own name(text) hash, from
discovery-voice/ beside the module. Words with no recording fall back to
the AudioEngine robot, as the floor narrator leaves them.

Total lines: 63 (guest-only 7, lesson-only 14, both modes 42).

## Both modes

| line id | trigger beat | source | text |
|---|---|---|---|
| df-both-disclaimer | session start (on attach, before the welcome) | sim | Fictional flight simulator on a game flight model. Numbers are the model’s own, tolerances are the house spec’s; no real flight instruction or operating guidance is given or implied. |
| df-both-weather-calm | constructor — weather brief | connective | Weather’s a gift this morning — calm air, clear sky. Kansas City will sit still for her portrait. |
| df-both-weather-crosswind | constructor — weather brief | connective | Weather note: a crosswind, twelve knots off the west. Nothing to fear — she’ll crab a little, and so will we. |
| df-both-weather-gusty | constructor — weather brief | connective | Weather note: a gusty front, sixteen knots and restless. We’ll fly her firmly and keep the circuit snug. |
| df-st-prop | walkaround — prop & spinner worked | connective | Prop’s honest — smooth through the arc, spinner tight. Good hands make good flights. |
| df-st-cowl | walkaround — cowl opened | connective | Cowl’s open — that’s where you look before the engine ever has to prove itself. |
| df-find-nest | walkaround — finding at the cowl | sim | A bird’s nest packed against the baffling. |
| df-remedy-nest | walkaround — nest cleared | connective | Nest’s out, baffling clear. Birds build fast at Wheeler — we check every time. |
| df-st-wing-l | walkaround — left wing walked | connective | Left wing walked — surfaces free, hinges honest, nothing hanging that shouldn’t. |
| df-st-tire | walkaround — at the left tire | connective | Down at the tire — your thumb tells you more than the gauge sometimes. |
| df-find-soft-tire | walkaround — finding at the tire | sim | The left tire is soft — she’d pull on the roll. |
| df-remedy-soft-tire | walkaround — tire pumped | connective | Tire’s pumped to pressure — she’ll roll straight now. |
| df-st-sump | walkaround — sump drained | connective | Sump drained and read — fuel tells the truth in a clear cup. |
| df-find-water | walkaround — finding at the sump | sim | Water beads in the sample. Drain her again. |
| df-remedy-water | walkaround — sump drained again | connective | Drained her again — now work the sump once more and read what comes out. |
| df-st-sump-clean | walkaround — sump re-worked clean | connective | Second drain runs clean — that’s how water leaves an aeroplane: patiently, before flight. |
| df-st-tail | walkaround — tail & rudder worked | connective | Tail worked — rudder free stop to stop. She’ll steer where you point her. |
| df-both-preflight-done | walkaround complete | connective | That’s the walkaround — every station worked, every finding handled. She’s ready. So are we. |
| df-both-refused | start refused — walkaround incomplete | connective | Not yet — she doesn’t fly on a skipped inspection. Finish the walkaround, and then we’ll go see the city. |
| df-leg-downtown | departure — first leg | connective | First leg takes us downtown — watch the skyline stand up as we climb. This is the part where people fall for this city. |
| df-both-rolling | takeoff roll begins | connective | Rolling — power’s in, runway’s ours. |
| df-chat-downtown | waypoint — Downtown Kansas City | sim | Downtown off the left wing — the Power & Light roof, the library’s bookshelf, City Hall where the tower cab gives us our clearances. |
| df-next-riverfront | waypoint call — next | sim | Next: The Riverfront. |
| df-chat-riverfront | waypoint — The Riverfront | sim | The Missouri riverfront — the river that named the town twice. Wheeler sits on its bank; we’ll be home over it. |
| df-next-stadiums | waypoint call — next | sim | Next: The Stadiums District. |
| df-chat-stadiums | waypoint — The Stadiums District | sim | East side now — the stadiums district. On a game night this whole bowl of parking lots glows. |
| df-next-truth-ave | waypoint call — next | sim | Next: The Truth Ave Corridor. |
| df-leg-eastside | the long leg — stadiums to Truth Ave | connective | Now the long leg east and south — settle in. The stadiums behind us, Truth Ave ahead, and the whole East Side spread out like a map of where we’re from. |
| df-chat-truth-ave | waypoint — The Truth Ave Corridor | sim | Troost Avenue running south under us — the Truth Ave corridor, straight as a ruled line through the East Side. |
| df-both-td-ok | touchdown — a good one | sim | Welcome home. That’s a discovery flight in the logbook. |
| df-both-td-firm | touchdown — a firm one | sim | We’re down — firmly. The debrief will be honest, and kind. |
| df-both-crash | the flight ends the hard way | connective | We’re down — down hard. Sit still a moment. The debrief will be honest, and we’ll fly again. |
| df-both-shutdown | stopped on the strip — shutdown | connective | Engine’s off, mixture lean, mags cold. The aeroplane rests — and Kansas City keeps the memory. |
| df-db-d1-ok | debrief — walkaround verdict, good | connective | First, the walkaround: every station worked by hand, and every finding handled before the prop ever turned. That’s where safe flights are born. |
| df-db-d1-no | debrief — walkaround verdict, lacking | connective | First, the walkaround: it wasn’t complete — and everything after it inherits that. We walk her fully next time. |
| df-db-d2-ok | debrief — circuit verdict, good | connective | The circuit: flown in order — downtown, the riverfront, the stadiums, Truth Ave — the whole tour, no shortcuts. |
| df-db-d2-no | debrief — circuit verdict, lacking | connective | The circuit: not completed in order. Some of the city went unseen this time; the route keeps. |
| df-db-d3-ok | debrief — arrival verdict, good | connective | Home again: down at Wheeler, on the strip, at a kindness of a descent rate. Textbook enough for the logbook. |
| df-db-d3-no | debrief — arrival verdict, lacking | connective | The arrival: down, but not on the mark — firm, or off the strip. It’s in the log honestly, and it’s the first thing we polish. |
| df-db-score-high | debrief — score, strong band | connective | The score: strong — the kind of flight that makes a pilot, or reminds one why they fly. |
| df-db-score-mid | debrief — score, middle band | connective | The score: a fair middle — real flying, honestly graded, with clear things to polish. |
| df-db-score-low | debrief — score, low band | connective | The score is low, and it stays in the log — because the next flight is where it gets answered. |

## Guest mode

| line id | trigger beat | source | text |
|---|---|---|---|
| df-g-welcome | constructor — welcome aboard | sim | Welcome aboard. I’m your pilot out of Wheeler — first we walk her around together, then we go see the city. |
| df-g-runup | startFlight — runup clean | sim | Runup’s clean. Wheeler Tower, Discovery One is ready — and away we go. |
| df-g-liftoff | liftoff | sim | And we’re flying. Feel her lighten — that’s Wheeler falling away. |
| df-g-final | circuit complete — turning home (pilot flies the approach) | connective | That’s the circuit — turning for home now. Wheeler’s runway is waiting, and I’ll bring her down the way we came up: gently. |
| df-db-intro-guest | debrief — opening | connective | Now the debrief — the part where a flight becomes a lesson you keep. Here’s how it reads. |
| df-db-d4-guest | debrief — the ride verdict | connective | And the ride itself: the city from above, a pilot who loves it, and a guest who’ll never see Kansas City quite the same way. |
| df-db-close-guest | debrief — closing | connective | Thank you for flying with the Chamber. Wheeler will be here when the sky calls again — and it will. |

## First-lesson mode

| line id | trigger beat | source | text |
|---|---|---|---|
| df-l-welcome | constructor — welcome aboard | sim | Welcome to your first lesson. You’ll work the walkaround, then the controls are yours — I’ll talk, and my hands stay close. |
| df-l-runup | startFlight — runup clean, controls handed over | sim | Runup’s clean. Your controls: full power, ease her off at fifty-five, climb for three hundred metres. I’ll be right here. |
| df-l-liftoff | liftoff — the student flew it | sim | You’re flying her. That moment never gets old — climb on, gentle hands. |
| df-l-cue-drift-downtown | instructor cue — drifted from the route | sim | Easy — Downtown Kansas City is the other way. Roll gently toward it and let her come around. |
| df-l-cue-drift-riverfront | instructor cue — drifted from the route | sim | Easy — The Riverfront is the other way. Roll gently toward it and let her come around. |
| df-l-cue-drift-stadiums | instructor cue — drifted from the route | sim | Easy — The Stadiums District is the other way. Roll gently toward it and let her come around. |
| df-l-cue-drift-truth-ave | instructor cue — drifted from the route | sim | Easy — The Truth Ave Corridor is the other way. Roll gently toward it and let her come around. |
| df-l-cue-climb | instructor cue — below the cruise band | sim | She wants to climb a touch — a little more power, nose easy. |
| df-l-cue-descend | instructor cue — above the cruise band | sim | Ease her down toward the cruise band — no hurry, small hands. |
| df-l-final | circuit complete — the student brings her home | sim | That’s the circuit. Bring her home — line up for runway 01 at Wheeler, flaps as you need them, aim for sixty-five on final. I’ve got the tolerances; you’ve got the aeroplane. |
| df-l-takeover | approach left the tolerances — the pilot takes the landing | sim | I have the controls — my aeroplane. Watch the hands, feel how she settles. The landing is mine this time; the next one is yours. |
| df-db-intro-lesson | debrief — opening | connective | Now the debrief — honest and kind, the way instruction should be. Here’s how your first lesson reads. |
| df-db-d4-lesson | debrief — the lesson verdict | connective | And the lesson: real time at the controls, cues when you drifted, help when you needed it — that’s how pilots are made. |
| df-db-close-lesson | debrief — closing | connective | Same time next lesson — the controls will be waiting, and so will I. Good flying, student. |

## Notes

- The debrief is read aloud off the flight's real report card: each
  decision's verdict line is chosen by how the flight actually went
  (ok / lacking), the score line by its band, so the spoken debrief is the
  flight's own record, not a canned ending. df-db-d1-no is in the verdict
  table for completeness — a completed flight always has a complete
  walkaround behind it, so that one verdict has a clip but no live
  trigger today.
- The instructor's drift cue names the waypoint the student drifted from;
  it exists once per waypoint (df-l-cue-drift-*), all four rendered from
  the sim's own template and names.
- Clips are named name(text) + ".mp3" (the narrator's hash of the exact
  words) under discovery-voice/ — see clip-manifest.json for the
  line id → file → duration map.
