# Doctor Academy public game v1.0.0 — 2026-12-27

School-only release candidate derived from the owner-authorized private University v6
Doctor Academy curriculum and schematic model design. No changes to the private
Site's access, existing games, school registrar, or data collection.

- DA-01–DA-50: 50 introductory narrated missions with transcripts, 50 formative
  checks with retry explanations, 16 reused schematic model families rendered
  with Three.js WebGL, camera buttons, selection, inspection and text fallback.
- Model coverage is not anatomical completeness; not to scale; not clinical
  training. Hypothalamus/pituitary positioning corrected schematically; reference:
  OpenStax Anatomy & Physiology 2e, sections 17.3 and 17 chapter review.
  https://openstax.org/books/anatomy-and-physiology-2e/pages/17-3-the-pituitary-gland-and-hypothalamus
  https://openstax.org/books/anatomy-and-physiology-2e/pages/17-chapter-review
- Local practice coverage only, no account IDs, no new network telemetry.
  The 3D room has camera and inspection actions; practice is separate.
- Local evidence: 45 prior SimKit tests + 64 school/worker/Doctor tests passed;
  school-only asset build passed; Chromium (Sparticuz) desktop 50 mission
  navigation, WebGL draw counters, structure inspection, separate assessment
  correct/incorrect feedback, storage persistence, keyboard, 390 px touch layout,
  WebGL-denied fallback and no external requests passed. Narration controls and
  transcripts tested, actual audible output and physical iPhone not tested.
- Not a 50-course completion claim: one formative check per mission, incomplete
  anatomy landmarks, no clinical expert review, no WCAG certification.
  Continue source-level review, multi-item assessment, structure-specific feedback,
  high-quality model refinement, physical-device audio and accessibility tests.
- Production gate: existing school-only workflow runs all legacy and new browser
  tests before independent Worker deployment and rechecks public routes afterward.
  No shared game or main release authorized by this change.
