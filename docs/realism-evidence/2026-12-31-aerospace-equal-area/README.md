# Reserve milestone — equal-time swept regions, 2026-12-31

**HOLD.** Branch `realism/aerospace-equal-area-20261231-2147`, exact parent `1a532846325a5b58a8429364e282b455fea52370` (draft #735). Current main reviewed at `d94bbc30014d74c80d4d04918cdda35eea77ebc9`. Child of the current independent classroom stack, not main. No runtime map/shared engine/site/payment/production changes or new acquisition. No release approval.

## Scientific and visual evidence

| Check | Exact parent | Candidate |
|---|---:|---:|
| Native existing tests | 13/13 | 13/13 |
| Native tests including new sector regression | 13/16 (3 expected negative failures) | 16/16 |
| SVG states (3 scenarios × 3 tiers × 5 times) | no sectors | 45/45; 180 sectors |
| Independent area integration | absent | 24,576 samples; maximum relative error 6.459e-8 |
| Maximum sector endpoint rounding error | n/a | 0.000431 SVG units |
| Actual browser entry states, desktop + emulated touch | 18/18 without sectors | 18/18, 72 measured SVG paths |
| Actual SVG path area relative error (native path length integration) | absent | max 2.823e-5 (0.002823%) |
| Existing circle, transfer arc SHA, position, velocity, gravity, metrics, selected actual elapsed, viewbox and frame | 18 states | all 18 identical |
| SVG nodes | 16 | 22 |
| Runtime raw file size (diagram + index) | 4,930 B | 6,005 B |
| New runtime dependencies, requests, models, textures | 0 | 0 |

Conceptual reference: NASA, [Orbits and Kepler's Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/). Original SVG visuals and original regression code; no NASA images, protected content or third-party code imported this pass. The existing pinned MIT scalar adapter and its notice are unchanged. Uses the existing classroom's synthetic metric radii (8,000/16,000 km; equal-radius scenario), not a geographic or space-object dataset. 27.2 minutes per quarter for raise/lower, 14.8 for equal radius. No physical launch, flight controls, ephemeris, targeting, terrain, 3-D/PBR, asset LODs or textures. Quality: all existing high/medium/mobile arc tiers checked; just four new paths, a group, a label; no texture memory. No frame-time/fps measured.

## Reproduce

Node v24.24.0, Python 3.12.16, Playwright with local offline test-only cached @sparticuz/chromium 158.0.1 (Chromium 158.0.8127.0), system Fontconfig. Exact parent files read by Git blob SHA. Run `node --test *.test.mjs` in the classroom. On a checkout of the exact parent, copy candidate `equal-area.test.mjs` for negative control. Run candidate browser script against each local root, with and without `--expect-sectors` respectively:
```sh
CHROMIUM=/path/to/chromium python equal-area-browser.py --root /path/to/exact-parent/classroom --out ./before
CHROMIUM=/path/to/chromium python equal-area-browser.py --root /path/to/candidate/classroom --out ./after --expect-sectors
```
Both used localhost only, actual Chromium keyboard and touch-tap input, desktop 1000×750 and emulated touch 390×844, 3 scenarios × 3 elapsed positions each. No JS errors, failed requests (favicon excluded) or external requests. Browser SVG screenshot dimensions: 712×420 desktop; 362×301 touch. Six identical-frame before/after pairs at target 50%; all visually inspected. Existing parent gravity browser harness separately passed, see JSON log. Node logs, browser JSON, checksummed captures, and HTTP observations retained here. Emulated touch is not a physical device; no full-game, dense 3-D scene, hardware GPU, CI, shared engine, live map gameplay, release build or WebGL recovery gate performed. Actual browser here is only the independent HTML/SVG classroom.

## Production read-only check

HTTP GET results in live-readonly.txt: health, KC 3D redirected document, Truth Ave, THE DON and narration manifest all returned 200. This does not verify map gameplay or current deployed commit, asset streaming, controls or WebGL. Map-worker workflow disabled manually when checked. Current main's Azure push outcome failed; no Worker push run for current SHA observed in the scope checked. No deployment, rollback, dispatch, production write or map expansion. 26 parent and 26 main workflow triggers reviewed; reserve branch matches no production push branch and changed paths match no PR deploy trigger. Main casino deployment is manual with expected exact reviewed main SHA. Parent casino workflow only pushes on main or explicit dispatch. No main push planned. Keep all reserves unmerged until Howard's explicit authorization and applicable gates.
