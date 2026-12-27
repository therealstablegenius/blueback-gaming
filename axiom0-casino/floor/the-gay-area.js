/** the gay area — a Misfits Theater game: Howard Rice's script (./the-gay-area-book.js) played by the story engine,
 * with the nine levels played as cerebral-action scenarios (./the-gay-area-play.js) where the script hands the
 * moment to the player. Standard: docs/scripts/the-gay-area/CEREBRAL-ACTION-STANDARD.md. */
import { run } from './story-engine.js';
import { BOOK } from './the-gay-area-book.js';
import { SCENARIOS } from './the-gay-area-scenarios.js';
import { playScenario } from './the-gay-area-play.js';
/* The opening (author's order, 2026-12-27): the game starts with the author's
 * ordinance-reading footage (./the-gay-area-opening.js). It runs BEFORE the
 * engine starts, so its skip / end / failure handoff cannot touch game
 * state; and a failure in the opening itself hands straight to the
 * introduction — the game is never held hostage by its first frame. */
try {
  const { playOpening } = await import('./the-gay-area-opening.js');
  await playOpening();
} catch { /* the opening failed before it could hand off — the introduction proceeds as before */ }
run({ id: 'the-gay-area', book: BOOK, home: [39.0771, -94.5525], scenarios: SCENARIOS, playScenario });
