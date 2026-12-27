/**
 * THE BIG DOCKET: 1,000 criminal cases, and you are the defendant. Judge Howard presides over all of them.
 * court-offences.js has the charges; a case is one charge with one of its scenes, one piece of evidence and one defense, so no two cases share all
 * four. Names, places and testimony come from the case number: case 412 is always the same case. State charges go to a jury. City ordinance cases
 * have no jury: Howard decides. Guilty sends you to the Prison Block (underground-store.js keeps the cell). Fiction; nobody here is real; not legal advice.
 */
import { OFFENCE_LIST, GROUPS } from './court-offences.js';
export { GROUPS };
export const TOTAL = 1000;
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Every charge once, then every charge again with a different mix, until there are 1,000. Then shuffled, the same way every time.
const PLAN = (() => { const p = []; for (let k = 0; k < 8; k++) for (let o = 0; o < OFFENCE_LIST.length && p.length < TOTAL; o++) p.push([o, k]); const r = rng(816); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; })();

const FIRST = 'Avery Blake Casey Dana Ellis Frankie Gale Harper Indigo Jamie Kendall Lane Morgan Noel Oakley Parker Quinn Reese Sage Taylor Val Winter Alex Bobbie Corey Devin Emerson Finley Hollis Jody Kerry Lee Marlow Nicky Perry Robin Shay Terry Tracy Whitney'.split(' ');
const LAST = 'Abbot Bellweather Castellan Dunmoor Eastlake Fairbourne Garrity Holloway Inglewood Jessop Kingsley Larkspur Montrose Nightingale Ostrander Pennywell Quarles Ravenel Stonebridge Thackeray Underhill Vantrease Wexler Yarborough Zeller Ashcombe Birdsong Coppersmith Delacroix Fontenot Gallowglass Hartwell Ironside Juniper Kestrel Loveless Merriweather Northcutt Pettibone Silverthorne'.split(' ');
// Spread evenly over the whole city: north, south, east and west.
const PLACES = ['in the Northland', 'in Waldo', 'in Brookside', 'in Westport', 'downtown', 'in the River Market', 'in the Crossroads', 'near the Plaza', 'in the West Bottoms', 'in Midtown', 'in the Northeast', 'in Hyde Park', 'in south Kansas City', 'near Swope Park', 'in Martin City', 'in Briarcliff', 'on the East Side', 'near the airport', 'in Red Bridge', 'on the Westside', 'near Zona Rosa', 'in Volker', 'in Hickman Mills', 'near Union Station'];
const HOURS = ['11:40 at night', '2:15 in the morning', '3:05 in the morning', '1:30 in the morning', '10:50 at night', '4:20 in the morning', 'half past midnight'];
const WHO = ['a neighbor', 'a passerby', 'a store clerk', 'a delivery driver', 'a building manager', 'a bus rider', 'a coworker', 'a security guard'];
/** What a witness may not say, and why. Objecting to one of these gets it struck. */
export const IMPROPER = Object.freeze([
  ['My cousin told me the defendant did it. She heard it from somebody at the barbershop.', 'Hearsay. The witness is repeating what somebody else said.'],
  ['The man next door said he saw everything. He couldn\u2019t come today.', 'Hearsay. If he saw it, he can come and say so.'],
  ['I read online that it was the defendant.', 'Hearsay, and nobody can cross-examine the internet.'],
  ['I wasn\u2019t there yet, but I can tell you how it must have gone.', 'Speculation. The witness wasn\u2019t there.'],
  ['I figure the defendant had it planned for months.', 'Speculation. The witness can\u2019t know what anyone was thinking.'],
  ['If you ask me, there was probably more we never found.', 'Speculation. Probably isn\u2019t evidence.'],
  ['The defendant has always been trouble. Everybody says so.', 'Improper character evidence. We are here about one day, not a reputation.'],
  ['The defendant did something just like it years ago.', 'Prior acts. That isn\u2019t proof of this charge.'],
  ['Look at the defendant. You can see it in the face.', 'Improper opinion. A face is not evidence.'],
  ['I\u2019m no doctor, but I know exactly what those marks mean.', 'Improper opinion. The witness is not an expert and just said so.'],
  ['You ought to find the defendant guilty. I would.', 'That is the decision of this court, not the witness.'],
  ['The defendant wouldn\u2019t talk to the police, so that tells you.', 'The defendant has the right to stay silent. It can\u2019t be held against anyone.'],
]);
/** Proper testimony. Objecting to one of these gets you overruled. */
export const PROPER = Object.freeze([
  'I was about thirty feet away. There was a streetlight, and nothing in between.', 'I called 911 myself. It is my voice on the recording.', 'I saw the defendant there. I am sure about that part.',
  'I wrote down what I saw that same night. These are my notes.', 'I don\u2019t know the defendant, and I have no reason to lie.', 'I stayed until the officers came, and I gave them my name.',
  'I had seen the defendant there twice before that day.', 'I heard it before I saw it. Then I looked out of my window.', 'I took that picture. The time on it is right.', 'I can only tell you what I saw. I saw the defendant leaving.',
]);
const YEARS = { R: [10, 30], A: [10, 30], B: [5, 15], C: [3, 10], D: [2, 7], E: [1, 4] }, DAYS = { a: [90, 365], b: [30, 180], c: [5, 15], M: [3, 90] };
export const CLASS_NAME = Object.freeze({ L: 'a class A felony, life', R: 'a felony', A: 'a class A felony', B: 'a class B felony', C: 'a class C felony', D: 'a class D felony', E: 'a class E felony', a: 'a class A misdemeanor', b: 'a class B misdemeanor', c: 'a class C misdemeanor', M: 'a city ordinance violation' });

/** Case n, 1 to 1000. The same number is always the same case. */
export function caseAt(n) {
  if (!Number.isInteger(n) || n < 1 || n > TOTAL) return null;
  const [o, k] = PLAN[n - 1], off = OFFENCE_LIST[o], r = rng(n * 7919), pick = (a) => a[Math.floor(r() * a.length)], range = ([a, b]) => a + Math.floor(r() * (b - a + 1));
  const name = () => pick(FIRST) + ' ' + pick(LAST), v = name(); let w = name(); while (w === v) w = name();
  const slot = { v, at: pick(PLACES), t: pick(HOURS), m: '$' + (Math.round(range([1200, 9800]) / 50) * 50).toLocaleString('en-US') }, fill = (s) => s.replace(/\{(v|at|t|m)\}/g, (_, x) => slot[x]);
  const city = off.cls === 'M', years = YEARS[off.cls] && range(YEARS[off.cls]), days = off.cls === 'L' ? Infinity : years ? years * 365 : range(DAYS[off.cls]);
  const bad = [], good = [], many = r() < 0.5 ? 2 : 1; while (bad.length < many) { const x = pick(IMPROPER); if (!bad.includes(x)) bad.push(x); } while (good.length < 3 - many) { const x = pick(PROPER); if (!good.includes(x)) good.push(x); }
  const testimony = [...bad.map(([text, why]) => ({ text, why })), ...good.map((text) => ({ text }))].map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { n, id: 'KC-' + String(n).padStart(4, '0'), offence: off.id, group: off.group, charge: off.charge, cls: off.cls, city, mix: k, scene: fill(off.scenes[k & 1]), evidence: fill(off.evidence[(k >> 1) & 1]), defense: fill(off.defenses[(k >> 2) & 1]), other: v, witness: w, witnessIs: pick(WHO), testimony, strength: 0.5 + r() * 0.35, days, term: off.cls === 'L' ? 'life without parole' : years ? `${years} year${years === 1 ? '' : 's'}` : `${days} days` };
}
/** The next case you haven't heard, from one group or all of them. When every one has been heard, it starts over. */
export function nextCase(heard = [], group = '', rand = Math.random) {
  const all = []; for (let n = 1; n <= TOTAL; n++) if (!group || OFFENCE_LIST[PLAN[n - 1][0]].group === group) all.push(n); const seen = new Set(heard), left = all.filter((n) => !seen.has(n)), from = left.length ? left : all;
  return from.length ? caseAt(from[Math.floor(rand() * from.length)]) : null;
}
export const countIn = (group) => PLAN.filter(([o]) => OFFENCE_LIST[o].group === group).length;

const named = (l) => ({ ...l, name: l.who }); // who: is also how the voice recorder knows whose line it is (deploy/narrate-lines.mjs)
/** The trial, in the order a real one runs. You are the defendant. */
export function caseLines(c) {
  const side = c.city ? 'The City' : 'The State', dc = c.charge.replace(' (city ordinance)', '');
  return [
    { role: 'bailiff', who: 'Bailiff', text: 'All rise. This court is in session, the Honorable Judge Howard presiding. Be seated.' },
    { role: 'judge', who: 'Judge Howard', text: `Case ${c.id}, ${side} against the defendant. The charge is ${dc[0].toLowerCase() + dc.slice(1)}, ${CLASS_NAME[c.cls]}. How do you plead?` },
    { role: 'defendant', who: 'You', text: 'Not guilty, Your Honor.' },
    { role: 'prosecution', who: 'Prosecutor', text: `${side} will prove that the defendant ${c.scene}.` },
    { role: 'prosecution', who: 'Prosecutor', text: `Exhibit one. ${c.evidence}` },
    { role: 'judge', who: 'Judge Howard', text: `Exhibit one is received. ${side} calls ${c.witness}, ${c.witnessIs}. Raise your right hand. Do you swear to tell the truth?` },
    { role: 'witness', who: c.witness, text: 'I do.' },
    ...c.testimony.map((l) => ({ role: 'witness', who: c.witness, text: l.text, canObject: true, improper: !!l.why, objection: l.why })),
    { role: 'prosecution', who: 'Prosecutor', text: `${side} rests, Your Honor.` },
    { role: 'judge', who: 'Judge Howard', text: 'The defense may speak. You don\u2019t have to, and nobody may hold it against you if you don\u2019t.' },
    { role: 'defendant', who: 'You', text: c.defense },
    { role: 'judge', who: 'Judge Howard', text: c.city ? `This is a city case, so there is no jury. I decide it. ${side} has to prove it beyond a reasonable doubt.` : 'Members of the jury, the defendant is presumed innocent. Unless you all agree beyond a reasonable doubt, you may not say guilty. Go and decide.' },
    { role: c.city ? 'judge' : 'jury', who: c.city ? 'Judge Howard' : 'Jury foreperson', verdict: true, text: '' },
  ].map(named);
}
/** How likely a guilty verdict is. Each improper line you get struck helps a lot; each bad objection hurts a little. */
export const odds = (c, { struck = 0, missed = 0 } = {}) => Math.min(0.97, Math.max(0.04, c.strength - 0.22 * struck + 0.08 * missed));
/** The verdict: { guilty, lines }. rand is for tests. */
export function verdict(c, play = {}, rand = Math.random) {
  const guilty = rand() < odds(c, play), J = { role: 'judge', who: 'Judge Howard' };
  const said = c.city ? { ...J, who: 'Judge Howard', text: guilty ? 'I have weighed it. I find you guilty.' : 'The City hasn\u2019t proved it. I find you not guilty.' } : { role: 'jury', who: 'Jury foreperson', text: guilty ? `Your Honor, all twelve of us agree. We find the defendant guilty.` : 'Your Honor, we find the defendant not guilty.' };
  return { guilty, lines: [said, { ...J, who: 'Judge Howard', text: guilty ? `The sentence of this court is ${c.term}. Officers, take the defendant to the Prison Block.` : 'You are free to go. This case is closed.' }].map(named) };
}
