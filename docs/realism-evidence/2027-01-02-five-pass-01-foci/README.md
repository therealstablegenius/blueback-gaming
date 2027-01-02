# January 2 five-pass rotation — 1: classroom ellipse foci

**Reserve-only; no production release.** Exact starting child of the completed coast momentum classroom (`00b3ac0455768fb7d041f014947d69f13689fc3b`). Current main inspected at `91d66196a60b5dd54e3a9ae93069614c59848455`. User has lifted the expansion work pauses, with the requirement that expansion breaks nothing. THE DON is excluded from this assignment; no changes made to it. No existing title is removed.

The original offline fictional two-body classroom has proportionate orbit, velocity, gravity, swept-area, flight-path, energy, and momentum displays; it lacks a visualization of the two-focus invariant. This independently derived panel displays a full ellipse (its upper half is the classroom coast), the gravitational and geometric foci, current marker, both distances, their constant sum, and eccentricity. In the circular case both foci visibly coincide. The geometric focus is explicitly not a second mass. Reference: NASA Science, [Orbits and Kepler’s Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/) (conceptual reference only, original code and vector geometry; no copied text, art, images, or third-party code). Prior MIT import and solver are byte-identical.

## Scoping and evidence

- Native parent suite 26/26, candidate 28/28. New test and module copied into exact parent: 1/2, missing entry integration; candidate 2/2. 505 geometry states, including both ratio-100 extremes, max relative two-focus distance sum error 3.33e-16, max display pixel-unit sum error 0.000120329 in a 272-unit ellipse major axis. 30 actual-entry DOM fixture states across desktop/coarse profiles; all four prior panel strings, eight numeric metric rows and controls preserved.
- At 50% coast for raising: 13,245.92 + 10,754.08 = 24,000 km; lowering is symmetric at this elapsed midpoint; same-radius case 8,000 + 8,000 = 16,000 km. Eccentricity 0.333 / 0.333 / 0.000 for raising/lowering/same radius.
- Three matched 400×621 offline vector-image pairs, visually reviewed. Existing upper momentum crop has zero differing pixels for all three. Before lower panel absent; after newly visible in reserved space. These are native SVG comparison images, not full-game browser screenshots. Original identical solver and SVGs for existing panels. No extra 3D triangles, texture bytes or runtime dependencies; one lightweight responsive SVG. Desktop and mobile share same vector scale; original orbit quality tiers preserved.
- Local Chromium attempted: installed launcher cannot find /usr/lib/chromium/chromium; underlying exit 127. Hosted paired exact-parent/head browser validation is supplied, ready for evidence from draft checks.
- No real ephemeris, geography, launch/control or operational mission planning, network data or new import. Full production-build/real-device/physical GPU evidence not claimed. No new map geometry or shared engine edits in this pass.
- Inspection of current main and exact baseline branch workflows shows push rules for main, azure-**, school/reconcile-main-20261230, voices and other explicit release branches only; selected realism child matches no deployment trigger. Read-only isolated PR workflow; no deploy, production write, rollback or merge.

## Reproduction

Run `node --test *.test.mjs` from `simkit/aerospace-sdk/hohmann-transfer`. Browser test:
```
python elapsed-area-browser.py --root . --out /tmp/foci-test --expect-sectors --expect-elapsed --expect-flight-path --expect-components --expect-energy --expect-momentum --expect-foci
```
Hosted workflow runs all inherited tests and all 30 real desktop/touch input states on exact parent and candidate, validates the focus geometry, compares previous result objects exactly, and artifacts screenshots/logs. Release remains gated separately.

## Rotation

This is the first candidate of Howard's five sequential verified engineering milestones, not five completed changes. Count it verified after hosted evidence is available. Next: rotate to an existing non-DON playable game environmental asset, then another character/interaction milestone, one verified geography or map stability/compatibility milestone as safe and supported, and a further civilian aerospace/environmental milestone. Select actual defects after inspecting fresh baseline and peers. No pause on safe expansion; no unverified release.
