# Reserve QA — v2
- Node deterministic test suite: 8 passed (chapter manifest, gate logic, bounds/collision, patrol/pursuit/search, resource depletion/recovery, fictional medical escape timeout and symbol-lock validation).
- Chromium headless software WebGL: opened main menu, started a chapter, rendered gameplay and completed Chapter 1 through its exit with actual keyboard inputs; loaded chapters 2–9 without reported WebGL context loss in the chapter checks.
- Narration asset requests observed, ten nonempty MP3 files generated locally. Human listening and physical iPhone testing remain outstanding.
- Final revision: fresh Chromium startup, chapter 9 loading, pause/resume and checkpoint reload tested separately. Symbol-lock order and escape timer are unit-tested; full browser interaction still needs acceptance.
- Full campaign, every encounter, mobile hardware, performance benchmark, and actual separate surgery simulator integration are not verified.
- Release: standalone reserve archive. No push, main merge or deployment.

# Reserve QA — v3 (December 27, 2026)
- 15 deterministic Node tests passed; seven new tests cover correct answers, third-error failure, four-correct minimum, timer/pause/review behavior, lab target/tool checks, bounds/mode separation, and question data validation.
- Browser verification on Chromium 158, software WebGL: opened the synthetic lab from the real game menu, verified rendered canvas, completed all four stations with actual controls, and tested an incorrect placement.
- Chapter 9: real keyboard movement to emergency release and observation room; opened the new chapter examination, rendered the 3D room, verified pause freezes timer, answered six questions correctly, released player and Marcus, escorted Marcus to exit, reached original ending.
- Replayed Chapter 9, entered three wrong answers, confirmed failure/retry with no rescue. Confirmed 390px mobile-width layout and no page/HTTP errors in the campaign run.
- Initial path timed out; revised lateral route and sprint passed. System Chromium wrapper was broken; an existing alternate Chromium binary was used.
- Narration content is visible; browser speech synthesis is implemented but audible playback was not tested in headless Chromium. Physical iPhone, full nine-chapter replay, performance and production deployment are not verified.
- Existing separate Blueback surgery simulator not available in this archive and was not integrated. V3 is a fictional anatomy-quiz encounter and synthetic game precision lab, not a medical procedure simulator. No graphic injury or live tissue procedure is represented.
- All work is standalone reserve; V2 original preserved. No main push or production deployment.
