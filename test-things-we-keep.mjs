// Start-to-finish harness for THE THINGS WE KEEP (our own code only).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { EPISODES, FINALE, endingFor } = require('./axiom0-casino/floor/the-things-we-keep.js');
const EXPECTED = ["Big Mama's Boa","Eight Legs on Prospect","The Gator on 39th","The Bug Man","Rat Season","Everybody Eats","Pretty Bird","No Pets Allowed","The Fish Room","Little Brother","Forever Home","Lost and Found"];
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };
ok(EPISODES.length === 12, '12 house tales + finale = 13');
ok(EPISODES.every((e, i) => e.title === EXPECTED[i]), 'exact titles and order, tales 1-12');
ok(FINALE.title === 'Chestnuts Roasting' && FINALE.n === 13, 'tale 13 is Chestnuts Roasting');
for (const e of EPISODES) {
  ok(e.body.length >= 2 && e.thing && e.item && e.line && e.keep && e.leave && e.destroy && e.place && e.map, `tale ${e.n} complete (body/thing/item/line/3 outcomes/place/map)`);
}
ok(EPISODES.slice(0, 8).every(e => e.city === 'Kansas City, MO'), 'tales 1-8 are KC (East Side route)');
ok(EPISODES.slice(8).every(e => e.city === 'St. Louis, MO'), 'tales 9-12 are STL route');
ok(EPISODES.slice(8,12).every(e => /Repo STL maps: maps\/streets\/stl-/.test(e.map)), 'STL tales 9-12 re-traced to repo STL street maps');
// simulate three full playthroughs
function play(strategy) { let kept = [], haunt = 0; for (const e of EPISODES) { const c = strategy(e); if (c === 'keep') { kept.push(e.item); haunt = Math.min(100, haunt + 8); } if (c === 'destroy') haunt = Math.min(100, haunt + 2); } return endingFor(kept.length, 'keep'); }
const a = play(() => 'leave'), b = play((e) => e.n % 2 ? 'keep' : 'leave'), c = play(() => 'keep');
ok(a.id === 'clean-hands', 'all-leave playthrough reaches ending: ' + a.id);
ok(b.id === 'the-shelf', 'mixed playthrough (6 kept) reaches ending: ' + b.id);
ok(c.id === 'the-house-keeps-you', 'all-keep playthrough (12 kept) reaches ending: ' + c.id);
ok(new Set([a.id, b.id, c.id]).size === 3, '3 distinct endings');
console.log(fail ? `\n${fail} FAILURES` : '\nALL TESTS PASSED');
process.exit(fail ? 1 : 0);
