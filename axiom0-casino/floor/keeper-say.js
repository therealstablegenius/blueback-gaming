/** KEEPER OF THE RAGE, read out loud: every word the game shows, in order, to the end. Howard (Dec 25, 2026): "Game should be fully narrated".
 * The recordings and the player are the station narrator's (narrator.js). This page tells it what to say and when, so a card is never cut short and never talks over the next one.
 * ALL is what the voice worker records (deploy/narrate-lines.mjs). A line that is not in ALL has no voice, so add it there. */
import { STAGES, SERIES, PROLOGUE, INTROS, OUTCOMES, SERIES_ENDS, VERDICTS, LOSSES, LINES, HINTS } from './keeper-book.js';
import { PLACES } from './keeper-places.js';
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const number = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : 'one hundred');
const cap = (t) => t[0].toUpperCase() + t.slice(1), stop = (t) => (/[.!?]$/.test(t) ? t : t + '.');
/** How it is written, and how it is said. */
export const spoken = (t) => stop((t === 'Paused' ? 'The walk is paused' : /[a-z]/.test(t) ? t : t.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())).replace(/ & /g, ' and ').replace('60Hz', 'Sixty hertz').replace('Cavern/tunnel', 'Cavern and tunnel').replace('Check-Cashing', 'Check Cashing'));
export const WELCOME = ['Keeper of the Rage', 'He got up off the floor. Now he walks nine real Kansas City corridors to take back his name.'];
export const WARNING = ['Before it starts', 'The opening is real footage of a man lying on a floor while somebody stands over him. It runs fifteen seconds. You can skip it.'];
export const CHOICES = ['What does he do with it?', 'Hold Composure. Composure up eight, rage down six, heat up five.', 'File the Receipt. One more receipt, rage up seven, composure down four.', 'Stamp the Black Mark. Rage up sixteen, heat up eighteen, composure down twelve.'];
export const CLOSED = ['Series one is closed', 'The next door opens soon.'];
export const HEADS = { paused: 'Paused', broke: 'Composure gone', boxed: 'Boxed in' };
export const NEAR = { none: 'This device will not share a location.', wait: 'Finding you', fail: 'No location came back. The game plays the same without it.', kept: 'Your location stays on this device. It is only used to measure the distance.' };
export const CONTROLS = ['Arrows or A and D walk.', 'Space or W jumps.', 'Shift or H holds your breath and your ground.', 'F files.', 'E stamps a black mark.', 'P pauses.'];
export const ERASE = 'Press again to erase';
const LOG = { start: 'Run initialized on I-70. Keep the ledger straight.', hold: 'Held composure at', receipt: 'Filed a receipt into the ledger, at', mark: 'Black mark stamped on', next: 'Advanced to', end: 'The eighty-one run cycle is complete.' };
const SCORE = ['Runs you have cleared', 'Your rage is at', 'Your composure is at', 'Your heat is at', 'Your receipts'], WAYS = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' }, FAR = 30;
const seriesNo = (k) => `Series ${number(k + 1)}`, episodeNo = (n) => `Episode ${number(n + 1)}`, count = (n) => cap(number(Math.max(0, Math.min(100, Math.round(n)))));
const miles = (m) => (m < 0.1 ? 'You are standing on it' : m < 1 ? 'Less than a mile away' : Math.round(m) > FAR ? 'More than thirty miles away' : `About ${number(Math.round(m))} mile${Math.round(m) === 1 ? '' : 's'} away`), way = (c) => `To the ${WAYS[c]} of you`, closest = (n) => `The closest corridor to you is ${PLACES[n].name}`;
/* What is said at each moment. */
export const series = (k) => [seriesNo(k), ...SERIES[k]];
export const episode = (n) => [episodeNo(n), PLACES[n].name, ...STAGES[n]];
export const briefing = (k, n) => [...(n ? [seriesNo(k)] : [seriesNo(k), SERIES[k][0], SERIES[k][1]]), ...episode(n), INTROS[k][n], ...(n ? [] : [SERIES[k][2]]), HINTS[n]];
export const lost = (why, n) => [HEADS[why], LOSSES[why], HINTS[n]];
export const paused = (k, n) => [HEADS.paused, HINTS[n], SERIES[k][2]];
export const score = (s) => [SCORE[0], count(s.cleared.length), SCORE[1], count(s.rage), SCORE[2], count(s.composure), SCORE[3], count(s.heat), SCORE[4], count(s.receipts)];
/** The newest lines of the ledger log. */
export const ledger = (log, top = 3) => log.slice(0, top).flatMap((t) => { const e = /^\[S(\d)E(\d)\] (Held|Filed|BLACK)/.exec(t); if (e) return [LOG[{ Held: 'hold', Filed: 'receipt', BLACK: 'mark' }[e[3]]], STAGES[e[2] - 1][0]]; const s = SERIES.find(([n]) => t === `>>> Advanced to ${n}.`); if (s) return [LOG.next, s[0]]; const v = Object.keys(VERDICTS).find((q) => t.endsWith(`Verdict: ${q}.`)); return v ? [LOG.end, v] : t === LOG.start ? [t] : []; });
/** here: the corridor picked. list: from() in keeper-gps.js, nearest first. */
export const distance = (here, list) => { const q = list.find((o) => o.n === here), of = (o) => [miles(o.miles), ...(o.miles < 0.1 ? [] : [way(o.compass)])]; return [PLACES[here].name, ...of(q), ...(list[0].n === here ? [closest(here)] : [closest(list[0].n), ...of(list[0])]), NEAR.kept]; };
const to = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const ALL = [...new Set([...WELCOME, ...WARNING, ...CHOICES, ...CLOSED, ...Object.values(HEADS), ...Object.values(NEAR), ...CONTROLS, ERASE, ...Object.values(LOG), ...SCORE, ...PROLOGUE, ...SERIES.flat(), ...STAGES.flat(), ...INTROS.flat(), ...OUTCOMES.flat(), ...SERIES_ENDS, ...Object.entries(VERDICTS).flat(), ...Object.values(LOSSES), ...Object.values(LINES).flat(), ...HINTS, ...PLACES.map((p) => p.name), ...to(9, seriesNo), ...to(9, episodeNo), ...to(9, closest), ...to(101, count), ...Object.keys(WAYS).map(way), miles(0), miles(0.5), miles(99), ...to(FAR, (i) => miles(i + 1))].map(spoken))];

/* ---- the player ---- */
export const missing = new Set();
const me = () => { const n = globalThis.BBNarrator; return n?.on && !globalThis.document?.hidden ? n : null; }, put = (n, t) => { const clip = n.find(spoken(t)); if (clip) n.utter({ volume: 1 }, clip); else missing.add(spoken(t)); };
/** Say these, one after another, instead of whatever was being said. Nothing: be quiet. */
export function speak(lines = []) { globalThis.BBNarrator?.cancel(true); const n = me(); if (n) for (const t of lines) put(n, t); }
/** During a run: let the line being said finish, then say only the newest. */
export function call(t) { const n = me(); if (!n) return; n.queue.length = 0; put(n, t); }
export const talking = () => !!globalThis.BBNarrator?.current;
