// Harness for Stage 2: TALE 2 SPIDER ROOM — the colony as one distributed mind + digestion spec + climax gating.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { createSpiderRoom, SPIDER_TARGETS, SPIDER_ROOM_STATE } = require('./spider-room.js');
const { DAMAGE_MODEL } = require('./boa-room.js');
const audio2 = require('./spider-audio.js');
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

ok(SPIDER_TARGETS.length === 6, 'room has 6 interactables (husk, colony, Chestnut, notebook, nursery, walls)');
ok(SPIDER_TARGETS.map(t => t.id).join(',') === 'husk,colony,chestnut,notebook,nursery,walls', 'interactable ids in order');
for (const t of SPIDER_TARGETS) { const r = createSpiderRoom(); ok(r.optionsFor(t.id).length >= 2, `target ${t.id} offers >=2 actions`); }

// The damage spec: digested, not mauled — and the room state matches the model's Tale 2 row
ok(SPIDER_ROOM_STATE.liveEvent === 'aftermath', 'Tale 2 is an aftermath house (the digestion already happened)');
ok(/DIGESTED BY SPIDERS/.test(SPIDER_ROOM_STATE.body) && /collapsed, hollow husk/.test(SPIDER_ROOM_STATE.body), 'body state: digested by spiders — liquefied, drained, collapsed husk');
ok(/mask over nothing/.test(SPIDER_ROOM_STATE.face), 'face state: unmarked mask over nothing (internal digestion, distinct from the boa)');
ok(SPIDER_ROOM_STATE.body === DAMAGE_MODEL[1].body && SPIDER_ROOM_STATE.face === DAMAGE_MODEL[1].face, 'spider room state is the DAMAGE_MODEL tale-2 row, verbatim');
ok(SPIDER_ROOM_STATE.severity === DAMAGE_MODEL[0].severity + 1 && SPIDER_ROOM_STATE.cerebral === DAMAGE_MODEL[0].cerebral + 1, 'severity 2 — exactly one step above Tale 1 on the curve');

// Climax is locked until the room has been worked
{ const r = createSpiderRoom(); ok(!r.climaxReady(), 'climax locked at scene start');
  r.act('notebook', 'read-breeding'); ok(!r.climaxReady(), 'climax still locked after the breeding pages only'); }

// Truth 1: examining the husk earns the digestion truth — the gore is in the scene text
{ const r = createSpiderRoom(); const res = r.act('husk', 'examine');
  ok(res.truths === 1 && res.cerebral >= 1, 'truth 1 (digestion) — cerebral stage >=1');
  ok(/liquefied/.test(res.text) && /packaging/.test(res.text) && /mask/.test(res.text), 'examine-him renders the digestion in the scene (liquefied, packaging, the mask of a face)');
  ok(res.events.includes('focus-face') && res.events.includes('sound-wet'), 'examine fires face-focus + wet digestion sound events');
  const res2 = r.act('husk', 'examine'); ok(/still in residence/.test(res2.text) && res2.truths === 1, 'second examination finds them still in residence — and earns nothing twice'); }

// Truth 2: the notebook's late pages — he fed them the street, and left the door
{ const r = createSpiderRoom(); const res = r.act('notebook', 'read-late');
  ok(res.truths === 1 && /MORRIS, C/.test(res.text) && /expecting him/.test(res.text), 'truth 2 (notebook) — the schedules, the self-serving, the door left for Chestnut');
  const again = r.act('notebook', 'read-late'); ok(/developing an opinion about being expected/.test(again.text), 're-reading the last entry darkens — he has been expected in two houses now'); }

// Truth 3: the colony as a mind — it must be TOUCHED, then answered in stillness
{ const r = createSpiderRoom(); const stillFirst = r.act('colony', 'hold-still');
  ok(stillFirst.truths === 0 && /has not decided|waiting for data|hasn\'t touched|not touched/.test(stillFirst.text) || stillFirst.truths === 0, 'stillness before contact earns nothing — the colony reads contact, not posture');
  r.act('colony', 'touch-web'); const res = r.act('colony', 'hold-still');
  ok(res.truths === 1 && res.events.includes('drum-signal') && res.events.includes('colony-view'), 'truth 3 (colony) — after touch, stillness is answered: it drums his own pulse back');
  ok(/one mind, distributed/.test(res.text) && /reading you since the door/.test(res.text), 'colony truth names it: one distributed mind that has been reading him'); }

// Memory: the colony tracks vibration — touches converge it, fast movement advances it
{ const r = createSpiderRoom(); const s0 = r.snapshot();
  r.act('colony', 'touch-web'); const s1 = r.snapshot();
  ok(s1.webTouches === 1 && s1.colonyAdvance > s0.colonyAdvance, 'touching the web registers: the colony becomes aware (advance rises)');
  r.act('colony', 'jerk-back'); const s2 = r.act('colony', 'jerk-back').state;
  ok(s2.jerks === 2 && s2.colonyAdvance >= 2, 'two fast movements recorded; the colony descends/advances on the player'); }

// Memory: the husk answers differently once the notebook's late pages are read
{ const a = createSpiderRoom().act('husk', 'ask-neighbors').text;
  const r = createSpiderRoom(); r.act('notebook', 'read-late'); const b = r.act('husk', 'ask-neighbors').text;
  ok(a !== b && /first course/.test(b), 'the husk remembers the notebook was read (ask-neighbors changes: he served himself first)');
  const c = createSpiderRoom().act('husk', 'ask-why-me').text;
  const r2 = createSpiderRoom(); r2.act('notebook', 'read-late'); const d = r2.act('husk', 'ask-why-me').text;
  ok(c !== d && /distribution/.test(d), 'ask-why-me changes after the notebook (you are talking to the distribution)');
  const e = createSpiderRoom().act('husk', 'ask-last').text;
  ok(e !== b && /Read the book in order/.test(e), 'ask-last refuses out of order — the colony insists on sequence'); }

// Memory: the colony's speech response changes with contact, and again once it has answered
{ const a = createSpiderRoom().act('colony', 'speak').text;
  const r = createSpiderRoom(); r.act('colony', 'touch-web'); const b = r.act('colony', 'speak').text;
  ok(a !== b && /wrong address/.test(a), 'speaking before touching reaches nothing — it reads contact, not sound');
  r.act('colony', 'hold-still'); const c = r.act('colony', 'speak').text;
  ok(c !== b && /changes key/.test(c), 'after it drums back, speaking to it changes key — it remembers being answered'); }

// Memory: Chestnut's inward answers change with what the colony has taught him
{ const a = createSpiderRoom().act('chestnut', 'pulse').text;
  const r = createSpiderRoom(); r.act('colony', 'touch-web'); r.act('colony', 'hold-still'); const b = r.act('chestnut', 'pulse').text;
  ok(a !== b && /who taught who/.test(b), 'pulse answer changes after the colony truth (a second rhythm under his)');
  const r2 = createSpiderRoom(); r2.act('notebook', 'read-late'); const n = r2.act('chestnut', 'say-name').text;
  ok(/falter/.test(n) && /Vance/.test(n), 'saying his name after the notebook: the drumming falters at the name'); }

// Full path: three truths through play, cerebral maxes, climax unlocks
{ const r = createSpiderRoom();
  r.act('husk', 'examine'); r.act('notebook', 'read-late'); r.act('colony', 'touch-web');
  const res = r.act('colony', 'hold-still');
  ok(res.truths === 3 && res.cerebral === 3, 'all 3 truths earned through play — cerebral maxes at 3');
  ok(r.climaxReady(), 'climax unlocks only after all 3 truths');
  const fin = r.finish('keep'); ok(fin.events.includes('climax-keep') && /cradle it/.test(fin.text), 'climax KEEP resolves with the tale\'s kept thing (the warm sac)');
  ok(r.act('colony', 'touch-web').who === 'The Room', 'room refuses further play after the climax decision'); }

// Climax text carries memory: the hurried player is followed by tempo; the still player is let go gently
{ const mk = (fn) => { const r = createSpiderRoom(); r.act('husk', 'examine'); r.act('notebook', 'read-late'); fn(r); r.act('colony', 'touch-web'); r.act('colony', 'hold-still'); return r.finish('leave').text; };
  const hurried = mk(r => { r.act('colony', 'jerk-back'); r.act('colony', 'jerk-back'); });
  const still = mk(() => {});
  ok(hurried !== still && /tempo.*is an address/.test(hurried), 'finish text remembers the fast movements (tempo is an address)');
  ok(/longer strand/.test(still), 'finish text remembers the stillness (a longer strand, not a mercy)'); }

// The nursery is the climax's subject, and it is already keeping time with him
{ const r = createSpiderRoom(); const res = r.act('nursery', 'warm-sac');
  ok(/keeping time/.test(res.text) && /Warm Sac|warm/.test(res.text), 'the warm sac pulses in time with his heart — the choice is about the unborn argument'); }

// A full cautious playthrough: every target, every action — nothing throws, all text non-empty
{ const r = createSpiderRoom(); let n = 0;
  for (const t of SPIDER_TARGETS) for (const o of r.optionsFor(t.id)) { const res = r.act(t.id, o.id); if (res.text && res.text.length > 20) n++; }
  ok(n >= 15, `full room sweep produced ${n} substantive responses (>=15)`); }

// The colony's voice exists as an API (synthesized, labeled — no audio files)
ok(Array.isArray(audio2.api) && ['strum', 'drum', 'drumSoft', 'skitter', 'wet'].every(k => audio2.api.includes(k)), 'spider audio API: strum/drum/drumSoft/skitter/wet (WebAudio-synthesized)');

console.log(fail ? `\n${fail} FAILURES` : '\nALL SPIDER ROOM TESTS PASSED');
process.exit(fail ? 1 : 0);
