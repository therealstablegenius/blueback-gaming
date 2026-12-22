# 11 — Azure foundation
Scope: run the existing casino and all four live hubs on Azure as a separate environment. No change to
game math, settlement, the live Worker, money movement or player accounts.
Gate: test-azure.mjs green, existing suites unchanged, template compiles. A real deployment needs
Howard's Azure subscription and his go-ahead; until then this unit is not Done.
Next, each needing Howard's decision (auth/schema/billing): server-side player saves; separating play
credits from the AfroLedger AFK token; a paid credit or cosmetics store.
