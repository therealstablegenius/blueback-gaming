# Silver Solitaire: original printed card face presentation

**Reserve only; do not merge or deploy.** December 27, 2026 CST. The current main has a verified one-center-symbol rendering for all numerical cards. The graphics owner already has open #131 touching the same two files; this milestone is a CHILD of its pinned `6dfc25e05d65ee124c4d04ee507ccc9634344d11`, not a replacement/merge or a branch from current main. The defect was also present on that baseline. Reviewed actual game, source gallery, universe, package and host build. All seven locally fetched baseline source blobs were checked with git hash-object against their GitHub blob SHAs. No broad refactor.

## Changes
- Original simple French-suited rank-count layouts for 2–10, conventional outer columns and inverted lower symbols. Preserve Ace, J/Q/K, back, original blue-and-gold palette and face dimensions including 1.4 height/width. This is a two-dimensional approximation of a printed card, not a physical scanned deck, 3D model or claim about exact card dimensions.
- Subtle cream paper finish and inset edge highlights. Decorative center groups are aria-hidden and pointer-events:none, retaining existing card label, corner rank/suit, drag hit geometry and rules. Densest ranks use 0.15 × card width glyphs versus 0.17 for other numeral cards. No new textures, fonts, external asset URLs, scripts, sound, images, engine or dependencies. No real-world gaming/payment logic or account changes.
- Lawful reference: [Byron Knoll, 7 of spades.svg, March 2011](https://commons.wikimedia.org/wiki/File:7_of_spades.svg), specifically marked public-domain by the author, as verified Dec 27. Reference for conventional rank pip presentation only. No SVG or code imported/copy; all positions, symbols and finish authored independently using existing system font/suit glyphs. No attribution obligation asserted for the original code; credit this reference voluntarily.

## Before / after
| Metric | #131 baseline | This child |
|---|---:|---:|
| Numeral cards with matching number of center suit symbols | 0/36 | 36/36 |
| Total center pips on those cards across four suits | 36 | 216 |
| Card hit/face bounding dimensions and existing text labels compared | 52 | 52 unchanged in each of 5 view configurations |
| Candidate pip bounds/corner/other pip/orientation/suit/hit/ARIA failures | n/a | 0 in all 5 views (1,080 marks checked) |
| Board DOM descendants | 428 | 644 (+216) |
| Hosted desktop card-face computed width × height | 124.58 × 174.41 CSS px | unchanged |
| Hosted compact card-face computed width × height | 38.84 × 54.39 CSS px | unchanged |
| Standalone web zip | 12,358 B | 13,037 B (+679 B) |
| Rules test groups | 9/9 | 9/9 |
| Local matched playable cases | 5/5 | 5/5 |
| Unhandled page errors / failed requests | 0 / 0 | 0 / 0 |

Measured only with local Chromium 158.0.8127.0, Node 24.24.0. Desktop 1280×720, emulated touch 390×844, compact 320×568, landscape 568×320, separate raw portal 390×844. 10 JPEG screens are from the same valid deterministic deal and matched viewport; selected cards 4–10 visible, all 36 numeric layouts inspected even when occluded in the deal. For measurement temporarily face up each card then restore its original class; screenshots show actual playable board. No GPU or frame timing measured. Earlier attempted pip spacings caused corner/mark overlap on smaller viewport, corrected with adjusted positions and 9/10-specific font size. Final measurements zero overlap. The system / friend match page and audio playback were not tested; no source changes to them. Muted fixture prevents audio playback during local tests.

## Reproduce
Create two local directories `before` and `after`, each with the corresponding `portal/solitaire` source from this exact parent/current commit. Include the actual package.json or a local module-type package for Node. Run `node --test portal/solitaire/test/rules.test.mjs` in each (ran 9/9 on both). Copy this evidence directory and run its `build-scoped.mjs` from common parent; it extracts the **exact source host packaging block** used by main and parent (copies four files and substitutes host nav/legal note/CSS). This is not the full build: the marketplace plain source is tested separately. Run `python -m http.server 8765 --bind 127.0.0.1` and `CHROMIUM_PATH=/path/to/chromium python evidence/check.py` from the common parent with Playwright installed. The script records paired screenshots & results.json. Existing window.__solitaire is used to check state only, with fixture loaded through real save initialization. Actual player events test legal numeral tap and undo, interrupted desktop capture or touch cancellation, stock draw, moving Ace to foundation, reload persistence, draw-three new game, undo, focused keyboard hint and reduced-motion static hints. Original copied rules and platform unchanged.

Also ran repository `tools/build-portals.mjs solitaire` locally in both scopes: all three archives emitted, existing missing Playgama config warning persists in both. Never contacted platform SDKs or uploaded archives. Full casino build, full suite/CI, production CSP and routing, actual hardware accessibility/performance, multiplayer/system play, real device, physical GPU tests **not run**. Release remains HOLD.

## Freeze verification
Main SHA inspected: 0553700a4f2a95da9a64812e621ef9466cf5919f. Parent branch 6dfc25e0 (193 behind main, 6 ahead) owns pointer fixes. Reviewed all 24 main workflow files and parent workflow directory (identical shared files; extra read-only graphics Solitaire workflow). Cloudflare deploy watches main; Azure main or azure-*; voice push only voices; In the Margin main paths; other push release gates match explicit branches. Draft PR targets existing graphics branch, not main; extra workflow explicitly gates on that existing branch name, not this child. No production trigger on this child. No force push, merge, deploy or production edits.
