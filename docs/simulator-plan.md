# Blueback University simulator plan

A scheduled worker builds one new simulator for the Blueback Institute each run, from the assets
already in this repository, and links it to the courses it teaches. Howard asked on Dec 26, 2026 for
a worker that keeps expanding what the school can simulate.

## Rules every run must follow

1. One simulator (or one clear upgrade of an existing one) per run. Read the code and assets you will reuse first.
2. Build from what the repo already has: the anatomy models (`axiom0-casino/floor/anatomy/`, BodyParts3D, CC BY 4.0, keep the credit),
   the Operating Room core (`operating-room-core.js`, `operating-room-mpm.js`), the aerospace kernel, the KC city kit, the courtroom,
   the trucks, boats and planes in the games, `institute/surgical-sim/`. New outside assets only if their license allows it and you credit them.
3. Pages live in `axiom0-casino/floor/`, load three.js only as `./three.module.js` (add-ons through an esbuild bundle like `anatomy-kit.js`),
   have no inline scripts, and are wired the way `/operating-room` is: `deploy/build-casino.mjs` floorFiles, `src/site-assets.ts`
   redirects and CSP list, a door in `universe.js`, a card in `public/index.html` and the floor lobby, an entry in `deploy/policies.mjs`.
4. Every simulator teaches something in the catalog. Link it from the matching course's practice bank or the Institute page, and add
   practice questions when it opens a new topic. Keep `axiom0-casino/floor/institute-catalog.js` and `institute/src/catalog.mjs` identical.
5. Measure what the student does and show it (time, accuracy, path, errors). Offer JSON export where it helps research. Never fake a
   number: model values are labelled as model values.
6. Never claim a simulator is certified, accredited, FAA/FMCSA/USCG/AHA/FLS-approved, a medical device, or that it counts toward a license
   or clinical hours. Never use a commercial simulator's brand name as ours. No real patients, residents or private people.
7. Phone play (portrait and sideways) keeps working. No Cross-Origin-Opener-Policy / Cross-Origin-Embedder-Policy headers (so no
   SharedArrayBuffer). Do no harm to the live site. Howard's mole on the right side of his face stays in any picture of him.
8. Add a Node test (in `test-institute.mjs` or a new file wired into `npm test`) for the simulator's logic. Run `npm test`,
   `npm run build:casino`, `npm run test:release`, `npm run test:saas`, `npm --prefix institute test`, `npm run test:azure`.
   Open the page in headless Chrome at 1280x720 and 844x390 (touch), check for page errors, and look at a screenshot.
9. Push only if everything passes. Tick the item below with the date and one line. If it doesn't pass, push nothing but a note here.
10. When the list is done, invent the next simulator yourself by the same rules, add it to the bottom of the list, and build it.
    Aim each new one a step past the last: more realism, a new sense (sound, touch), a new kind of data, or a research tool.

## Order

- [x] 2026-12-26 Operating Room (`/operating-room`): 7 procedures, MLS-MPM soft tissue, incisions, bleeding, haptic bridge.
- [ ] Suturing and knot-tying trainer: needle driver and thread on the OR tissue; uses `institute/surgical-sim/drills/lap_intracorporeal_knot_v1.json`; MED-220.
- [ ] Laparoscopic box trainer: peg transfer and cutting through ports, with the fulcrum effect and a camera view; motion metrics; MED-220.
- [x] 2026-12-26 EKG Lab (`/ekg`): 14 rhythms on real-scale paper, calipers, strip quiz, code-scenario monitor, 12-lead placement; MED-140.
- [ ] Heart rhythm lab in 3D: the BodyParts3D heart with an animated conduction system driven by the EKG Lab rhythms (`ekg-core.js`); MED-140, MED-120.
- [ ] Drug in the bloodstream: a one- and two-compartment model drawn on the anatomy arteries, with dose and half-life sliders; MED-120.
- [ ] Courtroom objections trainer: develop the existing `/courtroom` into a mock-trial drill (hearsay, leading, relevance); a pre-law start.
- [ ] CDL pre-trip inspection: walk around a truck from the diesel game and find the defects; CDL-101.
- [ ] Navigation lights and rules of the road on the river from the riverboat game; CAP-101.
- [ ] Part 107 airspace and METAR reading with the aerospace kernel; PIL-101.
- [ ] Freight rate negotiation and load board drill; BRK-101.
- [ ] EMT scene triage (START) in a Kansas City street scene; MED-210.
- [ ] Ultrasound physics sandbox: waves, echoes, depth and Doppler; MED-230.
- [ ] Cross-section viewer: slice the BodyParts3D body like a CT scan, in three planes; MED-110, MED-230.
- [ ] Research mode: compare saved OR/JSON runs, learning curves over sessions, CSV export for studies.
- [ ] WebGPU soft tissue: an optional 100k-particle MPM path for browsers that have WebGPU, falling back to the current worker.
