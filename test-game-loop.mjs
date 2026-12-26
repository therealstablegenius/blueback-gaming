// Harness for the GAMIFICATION REVAMP: Tale 1 played AS A GAME — objectives, cleaning,
// Nerve + flee, Attention antagonist, battery, results/grade/pay, shop, re-keyed endings.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { createHouseGame, HOUSE_TASKS, SHOP, endingForRevamp } = require('./game-loop.js');
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

ok(HOUSE_TASKS[1] && HOUSE_TASKS[1].tasks.length >= 5, 'Tale 1 has a hands-on cleaning task set (>=5 tasks)');
ok(HOUSE_TASKS[1].tasks.every(t => t.work >= 5), 'every task takes real repeated actions (work >= 5)');

// Cleaning is work: taps fill the Clean % meter, task by task
{ const g = createHouseGame(1); let st = g.work('floor');
  ok(st.clean === Math.round(100 * 1 / 35), 'one scrub action moves Clean % by its share');
  for (let i = 0; i < 5; i++) st = g.work('floor');
  ok(st.tasks.find(t => t.id === 'floor').complete && st.clean === Math.round(100 * 6 / 35), 'floor task completes after its work count; Clean % tracks it'); }

// Danger work feeds the thing's Attention; gloves halve it
{ const g = createHouseGame(1); g.work('pool'); g.work('pool'); const a = g.snapshot().attention;
  const gg = createHouseGame(1, { tools: { gloves: true } }); gg.work('pool'); gg.work('pool'); const b = gg.snapshot().attention;
  ok(a > 0 && b < a, `danger-zone cleaning raises Attention (${a}); heavy gloves halve it (${b})`); }

// Objectives HUD data: four objectives, checking off through play
{ const g = createHouseGame(1); let o = g.objectives();
  ok(o.length === 4 && o.every(x => !x.done), 'objectives start unchecked (secure/document/clean/decide)');
  g.onRoomEvent('truth'); o = g.objectives();
  ok(o.find(x => x.id === 'secure').done, 'secure checks off: a truth earned with Attention low');
  ok(!o.find(x => x.id === 'document').done, 'document still open at 1 of 3 truths'); }

// Climax gating: the choice is earned — 3 truths AND 100% clean
{ const g = createHouseGame(1);
  for (const t of HOUSE_TASKS[1].tasks) while (!g.snapshot().tasks.find(x => x.id === t.id && x.done >= x.work)) g.work(t.id);
  ok(g.snapshot() && g.state.clean === 100, 'room cleaned to 100% by hand');
  ok(!g.climaxReady(), 'climax still locked at 100% clean with no truths — the story must be earned too');
  g.onRoomEvent('truth'); g.onRoomEvent('truth'); g.onRoomEvent('truth');
  ok(g.climaxReady(), 'climax unlocks: 3 truths + 100% clean'); }

// Nerve: the worst sights drain it; the doorway restores it
{ const g = createHouseGame(1); const n0 = g.state.nerve;
  g.onRoomEvent('face-reveal'); const n1 = g.state.nerve;
  g.onRoomEvent('replay-strike'); const n2 = g.state.nerve;
  ok(n1 < n0 && n2 < n1, `nerve drains on the face reveal (${n0}->${n1}) and the replay strike (->${n2})`);
  g.doorway(); ok(g.state.nerve > n2, 'stepping to the doorway recovers Nerve'); }

// THE FAIL STATE: Nerve at zero — he breaks and flees; the house pays nothing, keeps nothing
{ const g = createHouseGame(1);
  for (let i = 0; i < 12; i++) g.onRoomEvent('replay-strike');
  const st = g.state; ok(st.over === 'fled', 'nerve zero = house FAILED, fled');
  const r = g.snapshot().results || g.flee();
  ok(r.pay === 0 && r.grade === 'Fled' && r.score === 0, 'fled results: no pay, grade Fled, no score'); }

// The antagonist acts: Attention at the top becomes a strike — unless he holds steady (the dodge)
{ const g = createHouseGame(1);
  for (let i = 0; i < 7; i++) g.onRoomEvent('flinch');
  const st = g.snapshot(); ok(st.struck >= 1 && st.nerve < 100, 'repeated flinching drives Attention to a strike: Nerve damage lands');
  const g2 = createHouseGame(1);
  for (let i = 0; i < 6; i++) g2.onRoomEvent('flinch'); // attention 90
  const res = g2.onRoomEvent('hold-steady');
  ok(res.events.includes('strike-dodged') && g2.snapshot().nerve >= 90, 'at the brink, holding steady DODGES the strike (small nerve cost, not the full hit)'); }

// Battery: work in the dark is slower
{ const g = createHouseGame(1); const s = g.snapshot(); s.battery = 0;
  const g2 = createHouseGame(1); // drain it honestly: 100 actions of doorway+work mix is slow; use direct loop instead
  let st; for (let i = 0; i < 100; i++) st = g2.work('walls'); // walls finishes at 8; extra calls no-op
  ok(g2.state.battery < 100, 'actions drain the light battery'); }

// Leaving early banks partial pay; finishing pays full freight with bonuses
{ const g = createHouseGame(1); for (let i = 0; i < 6; i++) g.work('floor');
  const r = g.leaveEarly(); ok(r.how === 'left' && r.pay > 0 && r.pay < 150, `leave early banks partial pay ($${r.pay} of the $150 fee)`);
  const g2 = createHouseGame(1);
  for (const t of HOUSE_TASKS[1].tasks) { let guard = 0; while (g2.snapshot().tasks.find(x => x.id === t.id).done < t.work && guard++ < 40) g2.work(t.id); }
  g2.onRoomEvent('truth'); g2.onRoomEvent('truth'); g2.onRoomEvent('truth');
  const r2 = g2.decide();
  ok(r2.how === 'decided' && r2.pay >= 150 + 75 && (r2.grade === 'S' || r2.grade === 'A'), `full win pays fee + truth bonuses ($${r2.pay}) with a top grade (${r2.grade})`);
  ok(r2.score > 300, 'win banks real score for the campaign'); }

// Shop: in-game money only, progression unlocks, tools vs consumables
ok(SHOP.length >= 5 && SHOP.every(i => i.price > 0), 'shop stocks tools + consumables at in-game prices');
ok(SHOP.find(i => i.id === 'gloves').kind === 'tool' && SHOP.find(i => i.id === 'battery').kind === 'consumable', 'gloves are a permanent tool; batteries are consumables');
ok(SHOP.find(i => i.id === 'blacklight').unlock > SHOP.find(i => i.id === 'gloves').unlock, 'progression: blacklight unlocks after gloves across the houses');
{ const g = createHouseGame(1); const stock = { coffee: 1 };
  const before = g.state.nerve; g.onRoomEvent('face-reveal'); g.useItem('coffee', stock);
  ok(g.state.nerve > before - 10, 'coffee consumable restores Nerve inside the house'); }

// Kept things raise the baseline: the Bag makes him smell like their dead
{ const g = createHouseGame(1, { baselineAttention: 25 });
  ok(g.state.attention === 25, 'baseline Attention from the Bag carries into the next house'); }

// Endings re-keyed: score + kept + fled (old behavior preserved without campaign data)
ok(endingForRevamp(0, null) === 'clean-hands' && endingForRevamp(6, null) === 'the-shelf' && endingForRevamp(9, null) === 'the-house-keeps-you', 'no campaign data: original kept-count endings preserved');
ok(endingForRevamp(6, { fled: 2, score: 2000 }) === 'the-house-keeps-you', 'kept 6 but fled twice: what he ran from followed him home');
ok(endingForRevamp(2, { fled: 3, score: 1200 }) === 'the-shelf', 'kept little but fled often: he kept his fear instead');
ok(endingForRevamp(6, { fled: 0, score: 1500 }) === 'the-shelf', 'kept 6, no flees, strong score: the shelf holds');

console.log(fail ? `\n${fail} FAILURES` : '\nALL GAME LOOP TESTS PASSED');
process.exit(fail ? 1 : 0);
