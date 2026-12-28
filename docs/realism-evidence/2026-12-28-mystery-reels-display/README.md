# Mystery Reels — neutral recessed display and narrow-screen symbol readability
**Reserve only. Pinned parent:** 992dfea289b87ef71f1d5c8d1f72a3321579e101 (Dec 28). Do not merge or deploy.

## Problem and change
The actual gallery's Mystery Reels route points to the floor HTML already in build inventory. On 320 CSS px, fourteen of fifteen rendered settled cells clipped either text or glyph; the long label sampler clipped ten of seventeen names. The fixed aspect ratio and large viewport-derived glyph competed for a roughly 46×56 px cell. At 390 px one settled cell and one sampled label clipped. This made the result difficult to read.

Only the inline stylesheet in `axiom0-casino/floor/mystery-reels.html` changes. Original, stylized recessed matte green display windows use restrained diffuse bevel/inset shading, a consistent five-track grid with zero min-content blowout, full wrapping labels and taller rows on narrow screens. No new outcome-dependent effects, win celebration, animation, promotional text, controls, sound, or external images. The existing gold/green visual theme and all glyphs, labels, order and highlight classes stay as authored. No copied assets; this is a 2D CSS approximation, not a metric 3D model or calibrated PBR material. No new texture, shader, dependency, licence obligation or HTTP endpoint. Browser-native desktop/mobile CSS; no cross-game runtime adoption.

## Evidence
| Check | Baseline | Candidate |
|---|---:|---:|
| Actual 15 settled cells clipped, 320px touch | 14 | 0 |
| All 17 symbol names clipped in sampler, 320px | 10 | 0 |
| Actual settled cells clipped, 390px touch | 1 | 0 |
| All 17 names clipped, 390px | 1 | 0 |
| Actual settled cells clipped, 1280px keyboard | 0 | 0 |
| All 17 names clipped, 1280px | 0 | 0 |
|Label font, 320px | 8.5px | 10px |
|Label font, desktop | 8.5px | 12px |
|Grid height, 320px | 184.28px | 284.31px |
|Grid height, 390px | 235.47px | 286.13px |
|Grid height, desktop | 389.13px | 389.13px |
|Existing Node tests | 18/18 | 18/18 |

The extra mobile height (100.03/50.66 CSS px) is intentional; no horizontal page overflow and measured spin/bet/end target sizes are unchanged. Labels can break within long words on the narrowest device. All label sampler cases measure text ranges within an existing cell; they are layout probes, not seventeen actual game outcomes. Test-only deterministic entropy in a loopback browser makes the actual settled 15-symbol grid identical across variants. Headless Chromium 158 / emulated touch at 320 and 390, keyboard at 1280; reduced motion enabled, sound switched off through that existing control before starting. Six actual local page cases: start → locked inputs → one paid **play-credit-only** spin → exact same receipt (250, 0, −250, Net loss), balance (2,250), history, banner, labels, class and control dimensions → end session. Zero JS/console errors or external network requests. No production interaction, no real-money action. Reproduced twice; six same-viewport machine screenshots and JSON evidence attached. Existing 18 core tests ran on exact baseline and revised HTML. The runtime JS blob 8828533c454e3e49b6cdebd00925cd6748975fed is unchanged, as is the existing test source d165ac2a030500ee425e5a4e3a0548a3636e59a6. HTML baseline blob 063f5703c0a41373ebb8703a689b5142e0d7102e.

## Reproduce in a disposable workspace
Stage the pinned HTML/JS and existing test from parent under before/ and the branch versions under after/ with matching axiom0-casino/floor/ paths. The repository axiom0-casino/package.json sets commonjs (a minimal equivalent package.json was used in each staged test folder). Run `(cd before && node --test test-mystery-reels.mjs)` and same for after. Run `CHROMIUM=/path/to/chromium python deploy/test-mystery-reels-display.py /path/to/disposable-workspace` with Python Playwright. It starts a private loopback server, blocks external requests, compares results and writes screenshots/JSON under evidence/. No production or payment APIs are used.

## Coordination and caveats
Current main gallery, router, build and 24 workflow sources inspected. The new branch is outside all production push filters. Opening a draft PR can start the graphics-live check (read-only build); it does not deploy. Current exact-main Cloudflare and Azure deploy workflows both report failure. No full build, integrated route/CSP, normal-motion/audio, actual phone, full accessibility, vault/free-spins/auto UI, physical GPU or frame-time claim. Scope deliberately limited to settled symbol display and unchanged control behavior. Preserve all session limit/wager/return, RNG, ledger, payout, account, wallet, shared AXIOM, map, audio, mission and other game code.
DON isolated branch verified at 31e042f; 29 MP3s present, prior catalog says 201 recordings remain. Library title search yielded no newly identified approved matching narration bundle; no audio generated or imported. Previous civilian orbital SDK #374 and other reserve branches left unchanged; no new aerospace assets imported on this rotation. See coverage.md.
