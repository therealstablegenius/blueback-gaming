# THE GAY AREA — Book Drift Diff (2026-12-27)

**Order:** Howard, 2026-12-27 13:10 CST — "Pull the script and book together in the most disturbing way possible." This lifts the earlier hold on the book, under the ratified procedure: **diff before regenerating**. This document is that diff — the permanent record of what the drift was, produced and saved before any regeneration.

**Method:** the book was compared against a fresh parse of the script source, using the book's own generator parser (`tools/script-book.mjs` → `parse()`), the same inputs the book was originally generated from: `THE-GAY-AREA-Nine-Levels.md` + `Scene-Camera-Breakdown.csv`. Every string-bearing section of the book object was compared element by element, in order: title, subtitle, lines, about, cast, every chapter's metadata and beats, finale, notes.

## Result: there is no drift between the script and the book

**Lines added: 0 · Lines removed: 0 · Lines changed: 0** — across the entire book.

| Section | Script (fresh parse) | Book (current) | Differences |
|---|---|---|---|
| Title | "THE GAY AREA" | "THE GAY AREA" | 0 |
| Subtitle | "" | "" | 0 |
| Title lines | 1 | 1 | 0 |
| About (all keys: intro, game subtitle, genre, cast, setting, dramatic foundation, historical setting, content) | — | — | 0 |
| Cast entries | 13 | 13 | 0 |
| Ch. 1 · L1 WHAT LARRY LEFT BEHIND | 24 beats | 24 beats | 0 |
| Ch. 2 · L2 THE CROSSWALKS | 17 beats | 17 beats | 0 |
| Ch. 3 · L3 THE APPOINTMENT | 34 beats | 34 beats | 0 |
| Ch. 4 · L4 HIDDEN IN PLAIN SIGHT | 28 beats | 28 beats | 0 |
| Ch. 5 · L5 PROSPECT DOES NOT LEAVE YOU | 19 beats | 19 beats | 0 |
| Ch. 6 · L6 THE WATERLINE | 15 beats | 15 beats | 0 |
| Ch. 7 · L7 THE THING IN THE MIRROR | 19 beats | 19 beats | 0 |
| Ch. 8 · L8 ABOVE KANSAS CITY | 17 beats | 17 beats | 0 |
| Ch. 9 · L9 THE RECORD REMAINS OPEN | 38 beats | 38 beats | 0 |
| Finale | 6 beats | 6 beats | 0 |
| Production/continuity notes | 24 | 24 | 0 |

Chapter metadata (act, act title, level, title, and the camera-breakdown row attached to each chapter) also matches exactly, all nine chapters.

**Regeneration:** the book was rebuilt from the current script with the official generator (`node tools/script-book.mjs the-gay-area …`). The regenerated file is **byte-identical** to the book that was already there — 44,718 bytes, same bytes. The book was generated from the *current* revision of the script, not an earlier one.

**Book hash (FNV-1a, the core's `bookHash`): 4534344f → 4534344f — unchanged.** No re-pin was needed; the pin asserted in `test-gay-area.mjs` still stands as written.

## What the "drift" actually was

The failing test — `test-misfits.mjs`, "the-gay-area: the game holds every line of the script, in order" — does not name the script file. Its source picker takes the *first* `.md` file in `docs/scripts/the-gay-area/` whose name does not contain "Conversion":

```js
const md = readdirSync(d).find((f) => f.endsWith('.md') && !/Conversion/.test(f));
```

Since the cerebral-action build placed `CEREBRAL-ACTION-STANDARD.md` in this folder, the picker resolves to the **standard**, not the script. A parse of the standard yields **0 chapters**, so the comparison fails no matter what the book contains. Before the standard was added to this folder, the picker resolved to `THE-GAY-AREA-Nine-Levels.md` and the test passed.

Verified by simulation: with the picker resolving to the Nine-Levels script, **every assertion in that test passes against the current book** — chapter beats deep-equal, spoken-line count 81 = book line beats 81, every non-narrator line's text found verbatim in the script, 9 chapters.

So the earlier diagnosis ("book generated from an earlier doc revision") was wrong. The book and the design doc were never touched by the build — that much was true — but the failure was introduced by the standard document landing in the script's folder, not by any revision of the script. The fix, when it is taken up, is a one-line change to the picker's selection in `test-misfits.mjs` (or relocating the standard). That file is outside the scope of this task and was **not** touched; neither was the standard.

## "In the most disturbing way possible" — what pulling them together means here

Howard's direction was that where script and book differed, the unified book would take the script's current, darker reading at full strength, nothing softened. The diff shows there was nothing to soften and nothing missing: **the book already carries the current script's darkest material verbatim, at full strength.** Verified present in both, word for word:

- **L1 — the grief:** "Larry's chair sits empty. Family photographs line the mantel. Larry has died by suicide. No death scene is shown." — and: "Jordan tries to explain that his grief and fear are overwhelming. His family begins talking about his sexuality instead."
- **L4 — the ward:** a patient whispers the ward's name — "The Gay Area." — "Jordan is brought to the ward. His belongings are set aside." The Director: "Until you give us the answer we want, you're staying." Jordan: "Then you haven't asked me a real question."
- **L7 — the mirror:** "Echoes of his parents and the Ward Director surround him."
- **L9 — the record:** "A law is a record of what a city says it will do. What happens to a child is the record of what the adults actually did." — and the repeal, on the record: "On May 21, 2026, the Kansas City Council voted to repeal the specific municipal provision established in 2019…"

The author's standing rules hold throughout, in the script and therefore in the book: no self-harm methods or depiction (Larry's death is stated, never shown), the ward works by pressure, isolation and confinement as written, and no line was invented in the author's voice — regeneration is mechanical, from his text alone.

## Scope confirmation

Touched by this task: this diff document, and the book file rewritten by its own generator to identical bytes. Not touched: the script doc, the standard, the core, scenarios, player, theater files, the staged meltdown pair, or any test file. The release gate (route unregistered; survivor-informed and legal review) is untouched.
