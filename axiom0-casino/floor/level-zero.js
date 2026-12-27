// Heartland-stack integration: reuse the repository's shared Kansas City story engine.
import { run } from './story-engine.js';
import { BOOK } from './level-zero-book.js';
run({ id: 'level-zero', book: BOOK, home: [39.0771, -94.5525] });
