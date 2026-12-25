/** Wicked Cricket: The Twisted One. Puts the words (wicked-book.js) on the levels (wicked-levels.js) for the engine HEAVELL runs on (heavell.js, data-saga="wicked"). */
import { SERIES, ENDINGS } from './wicked-book.js';
import { build, GOALS } from './wicked-levels.js';
import { Rite, Sermon, KNITS, LITS, AGAIN } from './wicked-core.js';
import { STREETS } from './wicked-streets.js';
import { descent, SOVEREIGN_LINES, PACK, newSim } from './wicked-hell.js';
import { PRESENCE } from './wicked-dread.js';
import * as page from './wicked-page.js';
/** How many series are open to everybody. Raise it by one to release the next. ?preview=cricket opens all nine. */
export const OPEN = 1, PER = 9, HELL_OPEN = false;
const WHO = { C: 'Cricket', O: 'Mother Odessa', S: 'Shadow', L: 'Landlord', B: 'Bishop Pryor', M: 'Barker', V: 'Voice', N: 'Soul', H: 'Choir', Z: 'Sovereign' }, curl = (t) => t.replace(/'/g, '\u2019').replace(/\.\.\./g, '\u2026'), say = (t) => [WHO[t[0]], curl(t.slice(2))];
/** The one at the end of each series: his name, then what he says as it goes. */
const KINGS = [
  ['Bishop Pryor', "B:You put your hand to God's anointed, boy?", "B:I made you! Every word in your mouth, I put there!", "B:Say you're sorry! Say it! Say you're sorry!", "B:I only ever wanted them to behave."],
  ['The Block King', "N:Everybody pays, preacher. What've you got?", "N:You think you're better than me? We had the same water!", "N:I can't feel my shadow. Where's my shadow?", "N:You still got them socks?"],
  ['What Came Out of the Crack', "S:Don't look at his face. It's ours.", "N:I kept you alive. Is this how you thank me?", "N:There's no you without me! There's no you!", "C:That's all right. Sit down. You can sit down now."],
  ['The Bishop, With a Permit', "B:Dig them up! Every last one!", "B:They're nobody! They were always nobody!", "B:Who's that singing? Make them stop!", "C:Leave the bulldozer. We'll make a planter out of it."],
  ['The One Who Wore It First', "N:You're late. I've had it on for you.", "N:It gets so heavy. Don't you want me to keep it?", "N:Take it, then! Take it! Take it!", "N:Oh. Oh, that's better. My neck."],
  ['The Landlord', "L:Let's talk about what you owe, son.", "L:I've been very patient with this neighborhood!", "L:You'd have made such a good tenant!", "L:You'll want a receipt."],
  ['The Last Laugh', "M:Ha! Ha ha! Oh, he's going to try it!", "M:Again! Again! Do the bit with the crown!", "M:It isn't funny any more! Why isn't it funny?", "M:You had to be there."],
  ['The Friendly Voice', "N:There he is! My favorite. You're so much better than them.", "N:I'm on your side! I'm the only one who ever was!", "N:Think how right you'd be! Think how right!", "C:I'd rather be home."],
  ['The Twisted One', "C:Evening, Reverend. You know why I'm here.", "N:I'm what's left when you're right about everybody.", "N:Who's going to judge them, if you don't?", "C:Not me. Come on, now. Set it down."],
];
const NUM = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const short = (n) => n.replace(/^(North|South|East|West) (?=\D)/, (m) => m[0] + ' ').replace(/\bEast (?=\d)/, 'E ').replace(/\bAvenue\b/, 'Ave').replace(/\bStreet\b/, 'St').replace(/\bBoulevard\b/, 'Blvd');
const blurbOf = (key) => { const t = STREETS[key]; if (!t) return ''; const m = [...new Set(t.marks.filter(([n]) => !/Lower Viaduct/.test(n)).map((q) => q[0]))]; return `${t.street}, ${m[0]} to ${m.at(-1)}, ${t.city}`; };
function episode(s, e) {
  const S = SERIES[s], [name, place, forms, blurb, intro, finds, judge, outro] = S.eps[e], id = s * PER + e + 1, stages = build(s + 1, e + 1, forms, S.look), holds = stages.filter((t) => t.slots.length); if (!holds.length) throw Error('Nowhere to tell ' + name);
  const row = ([who, text, ...opts]) => ({ who: WHO[who], text: curl(text), options: opts.map(([label, line, book], k) => ({ label: curl(label), lines: [say(line)], ledger: [['mercy', 'debt', 'seen'][k], curl(book)] })) });
  const spots = [...finds.map(([label, ...lines], k) => ({ id: 'find' + k, label: curl(label), must: curl(label), lines: lines.map(say) })), { id: 'judge', label: 'Somebody\u2019s waiting', must: 'Somebody\u2019s waiting', lines: [], ask: row(judge) }], where = holds.length > 1 ? [holds[0], holds[0], holds[1]] : [holds[0], holds[0], holds[0]];
  const K = KINGS[s], out = stages.map((t, i) => { const mine = spots.filter((_, k) => where[k] === t).map((q, k) => { const [x, y, z] = t.slots[holds.length > 1 && q.id === 'judge' && t.form !== 'W' ? t.slots.length - 1 : k]; return { ...q, x, y: y + 0.9, z, r: 2.3 }; }); return Object.freeze({ ...t, spots: mine, intro: i ? [] : intro.map(say), words: t.form === 'K' ? { come: [say(K[1])], half: [say(K[2])], last: [say(K[3])], fall: [say(K[4])] } : undefined }); });
  const st = blurbOf(`${s + 1}-${e + 1}`); return Object.freeze({ id, series: s + 1, ep: e + 1, look: S.look, name: curl(name), place: curl(st || place), scenePlace: curl(place), blurb: curl(blurb), forms, foe: curl(K[0]), blade: true, Play: Rite, outro: [say(outro)], stages: out, scene: { at: [0, 2.2, 5], to: [0, 2.6, -30] } });
}
export const NIGHTS = Object.freeze(SERIES.flatMap((S, s) => S.eps.map((_, e) => episode(s, e))));
export const HELL = descent({ say, curl, WHO, Play: Rite }), ALL = Object.freeze([...NIGHTS, HELL]);
export const NAMES = NIGHTS.map((n) => n.name), KEY = 'wicked-cricket-v1', VOICE = 'wicked-voice/', SCRIBE = 'Shadow', NOGUN = true;
export { Sermon as Saga };
/** The voices. Kokoro 82M, as in the other story games. */
const CASTING = { Cricket: { voice: 'am_onyx', speed: 0.94, fire: 1.4 }, 'Mother Odessa': { voice: 'af_heart', speed: 0.88, fire: 1.3 }, Shadow: { voice: 'am_onyx+am_echo:0.6', speed: 0.86, fire: 1.1, radio: true }, Landlord: { voice: 'bm_george', speed: 0.94, fire: 1.45 }, 'Bishop Pryor': { voice: 'am_michael', speed: 0.9, fire: 1.7 }, Barker: { voice: 'bm_fable', speed: 1.1, fire: 1.7 }, Voice: { voice: 'af_sarah', speed: 0.94, fire: 1.4 }, Soul: { voice: 'am_eric', speed: 0.94, fire: 1.5 }, Choir: { voice: 'af_nicole', speed: 0.82, fire: 1.2 }, Sovereign: { voice: 'bm_george+am_onyx:0.5', speed: 0.78, fire: 1.1, radio: true }, Nobody: { voice: 'af_nicole+am_echo:0.3', speed: 0.74, fire: 0.9 }, Shout: { voice: 'af_heart', speed: 1.14, fire: 1.6 }, '': { voice: 'am_fenrir', speed: 0.92, fire: 1.4 } };
export const CAST = Object.freeze(Object.fromEntries(Object.entries(CASTING).map(([k, v]) => [k, Object.freeze({ ...v, kbps: 40, hz: 24000 })])));
export const PROLOGUE = 'The church made him. The streets hardened him. The darkness crowned him.', AFTER = 'You just have to wear it.';
export const label = (id) => id > 81 ? 'Take me to Hell' : `Series ${NUM[Math.ceil(id / PER) - 1].toLowerCase()}, episode ${NUM[(id - 1) % PER].toLowerCase()}`;
export const title = (c) => `${c.name}.`;
export const morning = (id) => id > 81 ? 'Crowned in ash.' : (id % PER ? '' : `You have ${SERIES[id / PER - 1].thorn}.`), ENDING = '';
export const SHOUTS = Object.freeze(['Get up on something!', 'It had you!', 'Listen before you step!', 'Go behind it, not in front!', 'It sees you! Get under something!', 'It knows you now! Run!', 'Not yet! Get up!']);
/** Mercy, debt, or neither. It has to lean a good way before it counts. */
export const ending = (ledger) => { const w = ledger.weight, [name, text] = ENDINGS[w >= 9 ? 'shepherd' : w <= -9 ? 'monster' : 'witness']; return [name, curl(text)]; };
/** Crickets that sound like crickets, and what comes when he calls. */
const trill = (snd, v, n = 3, f = 4300) => { const t = snd.ac?.currentTime || 0; for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) snd.tone(f + Math.random() * 160, 0.018, v, 'triangle', f - 200, t + k * 0.115 + j * 0.026); };
const knock = (snd, n, v) => { const t = snd.ac?.currentTime || 0; for (let k = 0; k < n; k++) snd.tone(88, 0.12, v, 'sine', 44, t + k * 0.52); };
export const EVENTS = Object.freeze({ hush: { sound: (snd) => { snd.tone(52, 3.4, 0.2, 'sine', 27); } }, here: { sound: (snd, d) => knock(snd, Math.min(4, d.n), 0.22) }, creep: { sound: (snd) => { snd.hiss(0.5, 0.05, 900, 1.4, 'bandpass'); } }, beheld: { sound: (snd) => { for (const f of [311, 329, 349, 370]) snd.tone(f, 2.8, 0.035, 'sine', f * 0.94); snd.tone(41, 2.6, 0.26, 'triangle', 30); } }, gone: { bump: 0.05, sound: (snd) => { snd.hiss(1.6, 0.1, 620, 1.2, 'bandpass'); } }, rift: { bump: 0.08, sound: (snd) => { snd.tone(190, 2, 0.2, 'triangle', 38); } },  deed: { bump: 0.16, sound: (snd) => { snd.tone(190, 2.4, 0.26, 'triangle', 38); snd.hiss(1.1, 0.16, 300, 0.8); } }, chirp: { sound: (snd, d) => trill(snd, 0.012 + d.near * d.near * (d.deaf ? 0.1 : 0.035), d.near > 0.8 ? 5 : 3, 4150 + d.near * 500) }, swarm: { cue: '', bump: 0.14, swarm: true, sound: (snd) => { for (let i = 0; i < 9; i++) trill({ ac: null, tone: (f, a, b, c, e) => snd.tone(f, a, b, c, e, (snd.ac?.currentTime || 0) + i * 0.09 + Math.random() * 0.05) }, 0.05, 1, 3700 + i * 160); snd.hiss(1.5, 0.3, 5200, 3, 'bandpass'); snd.tone(58, 1.2, 0.35, 'sawtooth', 34); } } });
const opts = (a) => (a ? [[a.who, a.text], ...a.options.flatMap((o) => [...o.lines, ['Shadow', o.ledger[1]]])] : []);
export const LINES = Object.freeze([['', PROLOGUE], ['', AFTER], ...SHOUTS.map((x) => ['Shout', x]), KNITS, LITS, ...Object.values(ENDINGS).map(([, t]) => ['', curl(t)]), ...SERIES.map((_, i) => ['', morning((i + 1) * PER)]), ['', morning(82)], ...PRESENCE.flat().map((t) => ['Nobody', t]), ...SOVEREIGN_LINES.map((t) => ['Sovereign', t]), ...opts(HELL.stages.at(-1).deal), ...Object.values(GOALS).map((g) => ['', g]), ...KINGS.flatMap((k) => k.slice(1).map(say)), ...ALL.flatMap((c) => [['', title(c)], ['', c.blurb], ...c.outro, ...c.stages.flatMap((s) => [...s.intro, ...(c.hell && s.words ? s.words.fall : []), ...s.spots.flatMap((q) => [...q.lines, ...opts(q.ask)])])])].filter(([, t]) => t));
export const VOICED = new Map(LINES.map(([who, text]) => [text, who]));
export { SERIES, AGAIN, STREETS, PACK, short };
/* the page: its menu, its picture and its noise (wicked-page.js) */
const ctx = { HELL_OPEN, newSim, SERIES, NIGHTS, HELL, ALL, OPEN, PER, ending, NUM, STREETS, PACK }; export const menu = (a) => page.menu({ ...ctx, ...a }), closing = (a) => page.closing({ ...ctx, ...a }), frame = (a) => page.frame(a), opening = (a) => page.opening({ ...ctx, ...a, newSim }), start = (save) => page.start({ ...ctx, save }), can = (id) => page.can({ ...ctx, id });
export { WickedZone as Zone } from './wicked-kit.js';
