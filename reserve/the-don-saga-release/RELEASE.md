# Authorized staged release
Howard authorized pushing two new franchise games per hour on 2026-12-28. Scope is exclusively this saga.
Promote files by copying from the pinned reserve commit, never by merging the entire reserve branch. At each hour, fetch latest main commit/tree and build a new tree based on it, with only new game directories and gallery index updated. Use non-forced fast-forward ref update and stop on concurrent changes. On first batch only add shared engine.js, game.css and README.md. Only push if actual browser smoke, branch logic tests, and current production release readiness pass. Verify main deployment workflows and direct public URLs before promoting next batch. Never overwrite existing games, shared routes, map assets or worker configuration. If main has already acquired the campaign files, compare hashes, do not overwrite; count a game only once.
Order:
1. cuban-smoke + truth-after-cuba (gallery-2.html)
2. river-of-glass + echoes-of-sand (gallery-4.html)
3. abyssal-cipher + whiteout-protocol (gallery-6.html)
4. nine-chairs + garden-under-glass (gallery-8.html)
5. legacy-of-truth (gallery-9.html)
Use explicit /the-don-saga/SLUG/index.html and /the-don-saga/index.html URLs. No modifications to existing homepage or Truth Ave production code.
