# Slaughterhaus 8 — original metric limestone lining (reserve)

**Release freeze:** reserve only. Baseline main `197af95505d4ce03dbb482688b8a12bc87582d01`; branch `realism/slaughterhaus8-limestone-20261227-0147`. No production, gallery, main, payment, ledger, account or audio changes. All 23 main workflow files were inspected before pushing: production branch filters select main/azure-**, voices or the-don-release, not this reserve. Documentation and paired evidence are part of the candidate; assembled release gate remains HOLD.

## Verified defect and scope
Act VII's limestone complex used thirty isolated rectangular blocks on flat walls, including nearby protrusions into walk bounds. The existing original fictional 22 × 34 m, 6 m high chamber retains its floor, ceiling, backing walls, existing lamps and story, input, controls, encounters, saves and navigation. Only `slaughterhaus-8` cave rendering replaces the placeholder wall detail with four original, deterministic inward-facing meshes. No other game's cave dispatch is affected. The existing Three.js 0.170.0 MeshStandardMaterial pipeline supplies normal/albedo/roughness maps; no new engine dependency or claim of engine-wide adoption. Existing low/touch setting chooses mobile; desktop defaults medium; high is opt-in. Generated nonmetal tile is shared lazily (no image download or external dependency). Tier tests verify normals, mesh envelope, deterministic geometry and material identity. No dynamic displacement shader, environmental physics or real cave survey is implied.

## Measured checks (same test camera per mode)
| Check | Baseline | Candidate |
|---|---:|---:|
| Wall-detail meshes | 30 | 4 |
| Wall-detail triangles (desktop medium) | 360 | 10,272 |
| Wall-detail triangles (touch mobile) | 360 | 4,416 |
| Renderer calls, desktop | 16 | 10 |
| Rendered scene triangles, desktop | 46,536 | 54,684 |
| Renderer calls, touch | 15 | 10 |
| Rendered scene triangles, touch | 17,724 | 21,180 |
| Minimum verified wall clearance from walkable edge | some placeholders project inside collision boundary | mobile 0.1606 m; medium 0.1589 m; high 0.1570 m |
| Modeled relief | independent boxes | 0.014–0.243 m |
| Texture storage, RGB(A) generated | no detailed maps | 3 × 128 × 128 × 4 = 196,608 bytes before mipmaps (~256 KiB with mips) |

High tier wall triangles: 21,000. Mobile/medium/high mesh budgets and exact per-wall gap/relief in [node.txt](node.txt). The 1.6 m tile has sRGB albedo, linear normal and roughness maps, metallic=0, base roughness 0.89. Triangle counts increase in exchange for fewer detail meshes/render calls and continuous geometry; **this is not measured frame-time or hardware performance improvement**. Existing collision stays authoritative; detail vertices outside the walkable envelope. Floor/ceiling, chamber silhouette, local lighting and environmental water remain stylized; more realistic geology at playable camera distances is the intended limited change.

[Desktop before](desktop-before.jpg) · [Desktop after](desktop-after.jpg) · [Touch before](touch-before.jpg) · [Touch after](touch-after.jpg)

Fixed camera (5.5, 1.62, 3.5) looking at (10.72, 2.7, −6), same viewport within each pair, deterministic RNG and authored chamber, no postprocessing of captures.

## References and asset provenance
- General limestone dissolution and joint/bedding pattern: [Missouri DNR, Caves](https://dnr.mo.gov/land-geology/geology/karst-missouri/caves), and [NPS, Solution Caves](https://www.nps.gov/subjects/caves/solution-caves.htm). General geology informs original stratification and shallow relief; no source photos, models or textures copied, traced or downloaded; no assertion of exact real-world location, dimensions or accuracy. The location and chamber are fictional.
- Original code-generated wall geometry and 3 maps in `axiom0-casino/floor/slaughterhaus-8-cave.js`. In-repository original candidate, no third-party asset license/attribution obligations added. Runtime Three.js version pinned by existing build. High/medium/mobile discrete meshes (not dynamic LOD), collision remains existing story-engine walk bound; no compressed files, new network payload or streaming claims. Not an approved cross-game library asset: qualify per title before reuse.
- Spaceflight prospect (not an acquisition): [NASA LRO (A)](https://science.nasa.gov/3d-resources/lunar-reconnaissance-orbiter-a/) credits NASA/Christopher R. Meaney; repository `nasa/NASA-3D-Resources` commit `11ebb4ee043715aefbba6aeec8a61746fad67fa7`, path `3D Models/Lunar Reconnaissance Orbiter (A)/Lunar Reconnaissance Orbiter (A).glb`, Git blob `1f39b1d63fcaa1dbd9a2098ff4eb1d927558dca2`, 654,500 bytes as listed. [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) and repository public-use README inspected; individual insignia/third-party texture rights, intended commercial redistribution, axis/units and LOD remain unverified. No binary fetched/imported, no new SDK code, no costs; prior civilian satellite.js MIT reserve remains separate.

## Executed evidence
- Node 3/3 new groups ([log](node.txt)): quality resolution, four inward-facing tiered walls, maintained playable envelope, deterministic PBR maps and material/triangle budgets.
- Existing pinned story test 8/8 ([log](misfits.txt)): five script continuity groups, four game routes/pages/doors, Crossroads choice persistence, every objective becomes a task. Run against candidate source.
- Six browser cases, [machine-readable results](browser-results.json), Chromium 158 / SwiftShader: desktop 960×540 and touch 390×844 (emulated), baseline/candidate resume a synthetic chapter-six save, carry Remember choice, enter Act VII; real keyboard W / CDP touch movement after authored dialogue waits; direct existing walk update at x=10.45 blocks wall crossing; direct test placement at first objective followed by actual KeyE/touch USE advances to “Find protective routes”; save chapter stays 6. Classroom shared-renderer checks before/after identical six batch counts and no limestone mesh. No JavaScript page errors or external requests. Optional campaign pack and offline map/weather endpoints intentionally return 404, fallback exercised; character kit explicitly off, audio muted. Dialogue waits accelerated and camera/avatar placed by test harness; not full natural playthrough.
- Main aerospace-core.js syntax passed; no assembled build, hardware FPS, measured frame pacing, dense-scene hardware, production route, CI, live GIS, complete character rigs/audio or full gameplay checks. Existing deployment/other worker checks not retried or claimed. No release readiness.

## Reproduction
At the candidate checkout, install existing pinned Three.js dependency and copy the baseline floor tree from the pinned main commit to `before/floor`; copy `node_modules/three/build/three.module.js` into both `before/floor/three.module.js` and `axiom0-casino/floor/three.module.js` (Three.js 0.170.0, as used by the existing build). The browser harness uses Playwright Python and an available Chromium executable, intercepts localhost requests and does not access production. Browser captures and logs in this folder were generated by local sparse trees populated with exact source files and Three.js, not a deployed build.

```sh
node --test tests/realism/slaughterhaus8-limestone.test.mjs
node --test test-misfits.mjs
CHROMIUM_PATH=/path/to/chromium python tests/realism/slaughterhaus8-browser.py
```

For the browser run use the full six-case invocation (do not set the debug ONLY variable), and a baseline floor copy before any edits. Runtime page paths and route overrides in the harness are explicit. Review [coverage.md](coverage.md) for current portfolio status, next queued ALONE and individually qualifying LRO. THE DON stays on its dedicated isolated branch (29/230 reconciled cues, 201 outstanding; no fresh audio proof).
