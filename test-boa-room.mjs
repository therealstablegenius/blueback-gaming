// Harness for Stage 1: TALE 1 BOA ROOM — deep character play + cerebral escalation + climax gating.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { createBoaRoom, BOA_TARGETS, DAMAGE_MODEL, BOA_ROOM_STATE, ESCALATION_LAW } = require('./axiom0-casino/floor/boa-room.js');
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

ok(BOA_TARGETS.length === 6, 'room has 6 interactables (Big Mama, boa, Chestnut, ledger, closet/lamp, kitchen)');
ok(BOA_TARGETS.map(t => t.id).join(',') === 'bigmama,boa,chestnut,ledger,lamp,kitchen', 'interactable ids in order');
for (const t of BOA_TARGETS) { const r = createBoaRoom(); ok(r.optionsFor(t.id).length >= 2, `target ${t.id} offers >=2 actions`); }

// Climax is locked until the room has been worked
{ const r = createBoaRoom(); ok(!r.climaxReady(), 'climax locked at scene start');
  r.act('ledger', 'read-names'); ok(!r.climaxReady(), 'climax still locked after reading names only'); }

// Memory: Big Mama answers differently once the ledger's last page is read
{ const a = createBoaRoom().act('bigmama', 'ask-why-me').text;
  const r = createBoaRoom(); r.act('ledger', 'read-last'); const b = r.act('bigmama', 'ask-why-me').text;
  ok(a !== b && /prepaid/.test(b), 'Big Mama remembers the ledger was read (ask-why-me changes, reveals she prepaid)');
  const c = createBoaRoom().act('bigmama', 'ask-ledger').text;
  const r2 = createBoaRoom(); r2.act('ledger', 'read-last'); const d = r2.act('bigmama', 'ask-ledger').text;
  ok(c !== d, 'Big Mama\'s ledger answer changes after the last page is read'); }

// Memory: the boa answers differently after you flinch, and it comes closer
{ const r = createBoaRoom(); const s0 = r.snapshot();
  r.act('boa', 'flinch'); const s1 = r.act('boa', 'flinch').state;
  ok(s1.flinches === 2 && s1.boaAdvance > s0.boaAdvance, 'two flinches recorded; boa advances on the player');
  const steady = createBoaRoom(); steady.act('boa', 'hold-steady');
  ok(steady.snapshot().steady === 1 && steady.snapshot().truths.boa, 'holding steady earns the boa truth'); }

// Memory: boa speak changes after asking Big Mama about the boa
{ const a = createBoaRoom().act('boa', 'speak').text;
  const r = createBoaRoom(); r.act('bigmama', 'ask-boa'); const b = r.act('boa', 'speak').text;
  ok(a !== b, 'boa speak response changes after asking Big Mama about it'); }

// Truths + cerebral escalation, start to climax
{ const r = createBoaRoom();
  let res = r.act('ledger', 'read-last'); ok(res.truths === 1 && res.cerebral >= 1, 'truth 1 (ledger) — cerebral stage >=1');
  res = r.act('bigmama', 'ask-night'); ok(res.truths === 2 && res.events.includes('replay-start') && res.cerebral >= 2, 'truth 2 (last minutes) — replay event fires, cerebral >=2');
  res = r.act('boa', 'hold-steady'); ok(res.truths === 3 && res.events.includes('boa-view') && res.cerebral === 3, 'truth 3 (boa) — boa-view event fires, cerebral maxes at 3');
  ok(r.climaxReady(), 'climax unlocks only after all 3 truths earned through play');
  const fin = r.finish('keep'); ok(fin.events.includes('climax-keep') && /roll the skin/.test(fin.text), 'climax KEEP resolves with the tale\'s kept thing');
  ok(r.act('boa', 'approach').who === 'The Room', 'room refuses further play after the climax decision'); }

// Climax text carries memory: a player who flinched twice is followed; a steady player is settled
{ const mk = (fn) => { const r = createBoaRoom(); r.act('ledger', 'read-last'); r.act('bigmama', 'ask-night'); fn(r); r.act('boa', 'hold-steady'); return r.finish('leave').text; };
  const flinched = mk(r => { r.act('boa', 'flinch'); r.act('boa', 'flinch'); });
  const steady = mk(() => {});
  ok(flinched !== steady && /learned your fear/.test(flinched), 'finish text remembers the flinches');
  ok(/settles/.test(steady), 'finish text remembers holding steady'); }

// A full cautious playthrough: every target, every action — nothing throws, all text non-empty
{ const r = createBoaRoom(); let n = 0;
  for (const t of BOA_TARGETS) for (const o of r.optionsFor(t.id)) { const res = r.act(t.id, o.id); if (res.text && res.text.length > 20) n++; }
  ok(n >= 15, `full room sweep produced ${n} substantive responses (>=15)`); }

// Damage model + escalation law ("And worse.")
ok(ESCALATION_LAW === 'And worse.', 'escalation law recorded in Howard\'s words');
ok(DAMAGE_MODEL.length === 13, 'damage model covers all 13 tales');
ok(DAMAGE_MODEL.every((d, i) => d.tale === i + 1), 'damage model in tale order');
for (const k of ['severity', 'blood', 'cerebral', 'sound']) {
  ok(DAMAGE_MODEL.every((d, i) => i === 0 || d[k] > DAMAGE_MODEL[i - 1][k]), `${k} strictly rises tale by tale — no plateau`);
}
ok(DAMAGE_MODEL.every(d => d.sentience && d.sentience.perceives && d.sentience.signals && d.sentience.wants), 'every tale\'s thing has a sentience profile (perceives/signals/wants)');
ok(DAMAGE_MODEL.every(d => ['aftermath', 'replay', 'live'].includes(d.liveEvent)), 'every tale has a liveEvent value (aftermath/replay/live)');
ok(BOA_ROOM_STATE.liveEvent === 'replay', 'Tale 1 is a replay house (aftermath in the room, real-time in his head)');
ok(/half taken/.test(BOA_ROOM_STATE.face) && /constriction/.test(BOA_ROOM_STATE.body), 'Tale 1 body state: half face taken + constriction, creature-specific');
ok(/DIGESTED BY SPIDERS/.test(DAMAGE_MODEL[1].body) && /collapsed/.test(DAMAGE_MODEL[1].body), 'Tale 2 body state: digested by spiders — drained collapsed husk, not mauling');
ok(DAMAGE_MODEL.filter(d => d.genitalDestruction).length >= 4, 'total-feeding standard recorded for the male dead where the creature fed');
ok(DAMAGE_MODEL[12].severity > DAMAGE_MODEL[11].severity, 'finale (13) sits above the worst house before it');

// Examining the body: the gore is in the scene text, and it asks the sound layer for the soft crunch
{ const r = createBoaRoom(); const res = r.act('bigmama', 'examine');
  ok(/half taken/.test(res.text) && /coil is still on her/.test(res.text), 'examine-her renders the state of the body in the scene');
  ok(res.events.includes('focus-face'), 'examine-her fires the face-focus event for the 3D layer'); }

// Sentience: the boa chooses to show him the replay after he has held steady and speaks to it
{ const r = createBoaRoom(); r.act('boa', 'hold-steady'); const res = r.act('boa', 'speak');
  ok(res.events.includes('boa-shows-you') && res.truths >= 2, 'the boa, as a mind, chooses to show him her last minutes'); }

console.log(fail ? `\n${fail} FAILURES` : '\nALL BOA ROOM TESTS PASSED');
process.exit(fail ? 1 : 0);
