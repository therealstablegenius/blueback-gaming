# Verification and release handoff (December 23 CST)

| Gate | Observed result |
|---|---|
| `npm run build:casino` | Passed twice, including final candidate |
| Focused actual DOM room UI | 138/138 final candidate across three profiles; desktop and small-phone build, 390px final source; initial source suite all 138/138 |
| Existing video poker / holdem browser checks | 80/80 |
| Existing spades / bid-whist browser checks | 68/68 |
| Casino package suite | 51/51 |
| Release suite | 170/170 |
| SaaS suite | 5/5 |
| Engine unit suite | 2/2 |
| THE DON suite (matching CI asset staging) | 48/48 |
| Narrator isolated | 7/7 |
| Peer Pay adapter self-test | 22 mock checks, zero real transfers |
| Root suite (serial attempt) | 271/272 passed; STL Nights process did not complete |
| Isolated KC map and STL Nights | Both SIGKILL, no conclusion about behavior |
| Shared 3D visual regression | 5/10 passed: Killa City phone; Ozark Dive desktop and phone; engine smoke desktop and phone. Each passed with 0.000% baseline diff. I-70 both, Killa City desktop, She Devil both browser crashes. No diagnosis of underlying game or runner asserted. |
| Real physical devices, gameplay on live authenticated rooms, actual audio listening, network multiplayer | Not run |
| Main and live at final public check | Both `36f1e435c0e52d5249a293bd3ee7396213374052`, health 200 DEMO_ONLY. The concurrent THE DON Director Cam change was not made or certified by this pass. No changes to targeted three source paths from parent to new main. |
| Production gate | HOLD; no merge/deploy, no live changed assets to verify. |

A full-root test first lacked Acorn in the environment; subsequent runs used the existing local dependency cache. A first THE DON run also lacked the staged shared browser assets, then passed after matching CI staging. The shared visual runner first lacked pixelmatch, then used the existing installed engine cache; the subsequent five page crashes are the relevant regression status. No installation purchase or deployment. See attached runner log for partial 3D result. Contact reliability owner before retrying high-memory suites and confirm CI against the latest integrated main.
