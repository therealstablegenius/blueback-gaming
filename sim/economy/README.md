# KC economy — #230 (development-only pilot)

Parent #228. **DRAFT / HOLD — no merge or deployment.** This original offline simulation is not a real wallet, shop, financial product, regulated product, tax calculation or municipal service. The only SKU is a fictional packet of chips. No network, purchases, credentials, actual data, actual checkout, existing save migration or production route/build edits. All amounts are **non-redeemable play credits**; internal integers are hundredths (100 = 1 play credit).

## Run the working pilot

Node 24, no packages for the focused pilot. From the repository root:

```sh
node --test sim/economy/*.test.mjs
node sim/economy/demo.mjs
node --test --test-name-pattern='the 50,000|citizen mind:|Kansas City Dash:' test-kc-map.mjs
```

The first two commands work offline without an installed game. The last uses unchanged KC map fixtures, not real queries. The pilot's synchronous API takes explicit commands; for local development, a caller can choose quantity and new intent ID:

```js
import { EconomyPilot } from './sim/economy/pilot.mjs';
const p = new EconomyPilot('my-scenario');
for (const kind of ['procure','produce','wholesale','restock']) {
  p.execute({id:kind,kind,quantity:5});
}
console.log(p.quote()); // unit total 210 hundredths; stock 5
console.log(p.execute({id:'visit-1',kind:'buy',quantity:2})); // 420 hundredths
console.log(p.snapshot());
```

No automatically connected player or store exists yet. The scenario uses a synthetic store ID `sim:corner-pilot` with a single synthetic visitor account; the existing unbranded KC corner-shop "Chips" menu suggested the SKU and base 2-credit price. This does not imply a real building, shop affiliation, sales tax rate, owner, address or merchant. All other amounts, positions in the chain, and budget parameters are invented provisional gameplay assumptions.

## Ledger / supply-chain rules

- Opening accounts: 50 play credits each for supplier, manufacturer, warehouse, retailer; visitor 20; treasury/sanitation zero; **220 credits total**. Opening normalized stock: 100 raw units. All funds originate in genesis; no mint, burn, real withdrawal, external wallet or conversion.
- Supplier → manufacturer raw procurement at 0.60 credit/unit; manufacturer transforms one normalized input into one packet; manufacturer → warehouse wholesale 1.00; warehouse → retailer restock 1.40; retailer → fictional visitor 2.00 plus 0.10 invented per-unit tax (5% of this *pilot* price). Each paid move has equal debit/credit and matched goods movement. Production currently has no labor, energy, loss or other inputs; visitor ownership is cumulative, not consumption or delivery.
- Treasury only spends cash collected by the pilot. A fictional 0.50-credit sanitation appropriation caps the department allocation; no service production, real budget, procurement or municipal dispatch. Treasury = opening + tax - allocation, and sanitation receipts equal allocation.
- All commands validate a bounded quantity/amount; account and product choices are fixed in code. One synchronous authority uses a tentative copy, then validates nonnegative integer stock/balances, total 220 credits, total 100 normalized units, tax per purchased unit and budget equality before commit. Refused orders are journaled with zero charge/zero entries, and no stock/balance/budget change.
- Idempotency key scoped to explicit world: exact command returns original immutable receipt, divergent reuse fails, and a refused key never becomes a purchase after recovery. A fresh intent gets a fresh ID. Max 4,096 unique commands; after that the pilot refuses new keys without eviction while continuing to honor exact retries. Explicit bounded v1 command replay reconstructs both refusal and committed IDs from genesis and checks world/version; not authenticated, durable or concurrent storage. Never trust a client replay or use the pilot as actual balances. No auth, cloud, multi-visitor concurrency, inventory decay, persistence transaction, real analytics or cross-device sync yet.
- Receipt ID `economy:v1:<worldId>:<commandId>` and explicit `fictional:true` allow future consumers to dedupe immutable events. Original receipts unchanged; scenario-only employment events now added for the new command kinds below. No canonical NPC or resident identity changes. The fixed visitor is not a canonical NPC or account identifier; eventual world/actor/command authorization belongs to #231.

## Six-capability owner checklist (updated Dec 27, 2026)

| Capability | Status / evidence |
|---|---|
| Supplier/manufacturer/warehouse/retailer/customer supply chains | **Tested offline slice**: one SKU, paid goods flow, inventory, refusal and recovery. Multiple SKUs, store placement and actual in-world UI pending. |
| Job-market promotion, resignation, unemployment | **Tested offline slice**: three scenario worker IDs, two retailer vacancies, application/withdrawal, hire, promotion, resignation, re-hire, unemployment, competing demand and capacity. Canonical IDs, authority, scaled city job market and actual schedules pending. |
| Education qualifications influence jobs and fictional wages | **Tested offline slice**: two fictional training flags, prerequisites, rates by grade, one funded shift payment per resident/day, refusal/recovery and ledger reconciliation. No actual school records or credential claims. |
| Fictional power, water, sewage, sanitation capacity | Planned; sanitation has only an allocation endpoint, not service capacity. Need dimensioned resource flow, shortage and recovery. |
| Municipal play-credit tax, budget and departmental spending | **Tested offline slice**: sales tax, cash limit, appropriation ceiling and zero reconciliation difference; other taxes/departments/jobs and budget periods pending. |
| Rentals, development, property values, housing demand | Planned; use synthetic housing scenarios, affordability/demand and no real parcel or owner data. |

Acceptance: conservation and idempotence **tested pilot**, inventory shortage/recovery and fiscal balance **tested pilot**; job demand and payroll **tested offline slice**; affordability, utility recovery, map/visitor UI, shared authority and integrated load **pending**. No production-verified capability.

## Evidence, provenance, coordination and release hold

Inspected main `a631fe00aec7257c12c782eb3bc6ab8b3492cc2e` (Dec 26). Current standalone KC `kc-3d.js` opens interiors via `openInside({...shop})`; `kc-shops.js` supplies deterministic fictional catalog and placement, `bb-interior.js` counter currently displays text by default. Source blobs reviewed: kc-shops `a75c9d0fe909bd41f4eadf1dc03ffffb20195b82`, bb-interior `3b04de253ee6c6ea71f2b905e1188f179cda1b0a`, kc-3d `afeaddb4f3cb87ed7075ffbacb11db4fbe78395e`, kc-society `2cacecd7336c318df414648ee43804177857f631`, kc-mind `6d23ebed65bb592491819d03a3b6da48bf433f86`. Truth storefronts are separate. No existing shop layout, names/brands, roads, games, allocation engine or resident saves changed.

#225 has its own separate draft PlayWallet and occupation directory; it already edits KC runtime, test and build. Do not hook a parallel wallet or duplicate the 50,000 resident IDs; reconcile an authority and stable shop anchor with #225/#229/#231/#232/#234 first. #244 life contract has canonical focal IDs and read-only bounded immutable events; #238 mobility, #217/#240 public safety, #214 geo and #227 court remain separate. Existing hourly engineers retain scopes. No new data or assets; no external license needed for original fictional mechanics. Existing map/data/license/anchor provenance for actual placement not re-audited and remains a dependency. No actual emergency response or patient data.

Local Node 24.24.0: **14/14 pilot tests; 3/3 unchanged KC fixture regressions**, including souls, Dash, CitizenWorld. Ten selected unchanged files checked against exact main git blob hashes; no whole-repo clone or full-suite run. The 500-command deterministic mixed workload checks conservation after each command, all six kinds, both refusal/commit, successful sale, exact retries and replay. Also checks full bounded journal, shortage/recovery and appropriation refusal. Demo: one shortfall, five packets supplied, one two-packet purchase, exact duplicate retry, one sanitation allocation; 3 saleable units left, 2 sold, 95 raw; 220 total play credits, 100 units, 0.20 tax, 0.15 allocation, 0.05 treasury balance, zero reconciliation difference. These figures are synthetic simulation output, not business metrics.

Focused PR-only Node CI requested on exact candidate head. Full test, build, graphics, live visual, physical-device, real runtime/shop integration and deployment approval not satisfied. #225 head `c0c9395aff13eb6a06280e57bd1e112b18a736df` remains held: module-loading issue was addressed in draft, full verify failed (473 pass/1 fail/3 skipped reported, missing narrator assets), graphics live succeeded; no bypass. #227 merged development-only. No deployment/merge pending explicit Howard approval and all gates, fresh main reconciliation.

## Revenue experiment (assumptions, no activation)

Once authorized, run a limited fictional shop usability experiment with a stockout/recovery path. Count unique eligible exposed visitors, distinct committed receipt IDs, conversion to first play transaction, repeat fictional transactors over 7 days, refused purchases by reason, opt-in storefront creator interest, and institutional scenario demo requests. Dedupe by world+receipt ID; retries and test fixtures never count as users or sales. Record only consented aggregate authorized analytics; actual traffic, conversion, creator adoption, repeat transactions, institutional demand, revenue, margin and infrastructure costs are **unknown** in this run. Do not add real checkout or analytics collection now.

Illustrative only, after separate commerce approval: five incremental paying creators at roadmap's assumed 100 USD/month plus one incremental institutional scenario license at assumed 2,500 USD/month = 3,000 USD incremental gross/month; hypothetical incremental infra/ops 250 USD/month leaves 2,750 USD before labor, fees, taxes, refunds and other costs. Three such creator subscriptions would cover that illustrative 250 USD, with no guarantee. No price, spend, sales, customer volume or conversion approved/measured. This is a sensitivity calculation, not current revenue or a forecast of the aspirational 1,000,000 USD monthly gross target.

Original checkpoint next action: build vacancy/lifecycle and wage contract. The Dec 27 increment below implements that offline slice; canonical resident-ID mapping remains deliberately held.


## Dec 27 increment — local job demand, qualifications and payroll (reserve only)

This is an additive extension to **the same** EconomyPilot transaction and bounded receipt journal, not a second wallet. The original one-SKU rules/receipt IDs and v1 replay envelope are retained; older logs replay under the extension. The old engine will fail closed on new command kinds; do not downgrade a workforce log or treat this as a canonical KC save migration. Snapshots gain a read-only workforce projection. The three fixed, scenario-only IDs `pilot-worker-a/b/c` are not numeric canonical NPC IDs, real people or mapped workplaces. No roster, #225 wallet, #244 calendar, #256 practice role or #234 cognition mutation. The retailer is still fixture shop `sim:corner-pilot`.

- One clerk and one lead position at the synthetic retailer. Two workers begin with invented retail-basics, a third unqualified; training completion for basic and lead is an explicit local scenario input, not an actual certificate. Lead training needs a clerk job and at least one paid shift. The job applicant supplies a fixture ID + fixed role and may withdraw; hire requires that application's consent, qualification and a vacancy. Clerk-to-lead promotion additionally requires a lead application and qualification. Resignation clears the job and application, releases capacity, preserves earned wages, prior qualifications and paid-day history. Applicant counts, filled/vacant roles and unemployment are projected from committed state; applications can queue when a position is full.
- Trusted local controller commands: `completeTraining` (workerId, training), `applyJob` (workerId, role), `withdrawApplication` (workerId), `hire` (workerId, role), `promote` (workerId), `resign` (workerId), `workShift` (workerId, day). Each also takes a unique id. Example: `p.execute({id:'apply-a',kind:'applyJob',workerId:'pilot-worker-a',role:'clerk'})`. Commands do not authenticate a remote actor or verify task completion, location, real consent, a physical shift or a clock. A future authority must supply these facts after role/clock/consent checks. WorkShift means one completed fictional paid shift, not attendance telemetry.
- Invented wage per paid shift: clerk 1.50 credits, lead 2.50 credits. Each payment is an existing ledger transfer from retailer to lazy-created zero-opening `labor:<fixture worker ID>` account. No minting, real wage, withdrawal, worker spending (yet) or new budget. One payment per worker per synthetic day 1–365, including after promotion/resignation/re-hire; no backwards scenario paid day. A funded sale can recover an unfunded payroll, but only under a **new intent**: past refused receipts remain refused. The balance and workforce lifetime payroll must agree; each worker balance equals cumulative wage, total remains 220 credits, goods remain 100 normalized units, fiscal reconciliation zero. No wage tax/benefits, production labor capacity, recurring job-market pricing or actual calendar alignment yet.
- Committed job events are contained in immutable receipts with the parent world/command ID, fixture worker/shop, kind, previous/current job, application, qualifications, wage and optional scenario day; refusals contain no transition, postings or goods. This proposed read-only boundary can feed #229/#234/#231 only after authoritative mapping and contract review (do not interpret fixture identities as actual shared residents). No network or persistence; single synchronous trusted controller only.

### Evidence for this increment

Node 24.24.0: 25/25 focused tests (14 prior + 11 new), including 600 mixed labor/stock/tax commands with invariant checks at every step, exact retries of every command, replays and rejection/recovery. Unchanged main-source KC map tests (50,000 resident identity, Dash, CitizenWorld) 3/3 against pinned main `c0c40bb09dd47c06d5dc4af470c158252aa273b4` (11 exact Git blob hashes); same 3/3 against branch parent `b24a5bd90e36f9b2115ec597d21b05dc5cccc2a4` (9 exact blobs, two later municipal files correctly absent). These are selected fixture regressions, not whole-repo/actual map/browser/graphics tests. Demo: five units supplied, two sold once, three on shelf; clerk day 1 and lead day 2 pay 1.50+2.50 once, retailer closes at 43.00 credits, worker at 4.00; after resignation both vacancies reopen. Total 220 credits and 100 units, 0.20 tax, 0.15 sanitation allocation, 0.05 treasury, zero reconciliation difference.

Fresh inspection: pinned main now includes #225 (historical module/narrator failure preserved; later exact head `892ca0e0266e` municipal verification run [51976459403](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51976459403) and graphics [51976459387](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51976459387) succeeded, and PR metadata reports merged). This does **not** satisfy this draft's gates or authorize release. #227 dev-only. At intake draft was 109 main commits behind; no merge/rebase, main, production, or shared runtime changes. Main KC map `kc-3d.js` now imports the living-city view and existing play wallet/occupation systems remain independent; keep authority reconciliation as a prerequisite. #256 owns actor permissions; #244/#234 resident schedule/lifecycle/cognition; #232 fictional anchor & map provenance. No new external data/licenses/assets. No actual shop place, visitor transaction, institutional interest, student records, or real checkout.

Next: capacity inputs for fictional power/water/sewage/sanitation, with shortages/recovery and a fiscal ceiling; then synthetic rentals/development/affordability. Agree canonical resident and shop keys with #229/#231/#232/#234, an authenticated single transaction owner and durable atomic persistence before a shop UI. Require all release/graphics/visual/browser/integration gates and explicit approval; hold the existing-game update in reserve.

Experiment after authorization: evaluate a 2-seat creator/institutional usability session comparing purpose-enabled shop shifts to static shop tasks. Hypothetical 20 eligible consenting testers with 12 fictional transactions and 6 repeat testers yields 60% first-transaction and 50% repeat-among-transactors, **illustrative thresholds, not observations**; exclude synthetic tests, refusals and duplicate receipts. For pricing sensitivity only, one $100/month creator plus one $2,500/month institution would add $2,600 gross/month versus an assumed $200/month operational cost, i.e. $2,400 before labor/fees/taxes/refunds and other costs. Two creator subscriptions alone cover that assumed operating cost. No real checkout or data collection enabled, no actual counts/traffic/payments/revenue/margin/cost known.
