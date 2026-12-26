/**
 * Everything Badly Broken says out loud: the script, the opening, chapter names, goals, hints, choices, endings and all 1,000
 * small cues. Each is a recording in badly-voice/, named by its words (clip()), so changing any of them means recording it
 * again: node deploy/badly-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <models> badly-voice am_onyx
 */
import { SCRIPT, FLAGSHIP, BOOKS, ENDINGS, CHAPTERS, cue } from './badly-core.js';
import { JOBS } from './badly-jobs.js';
/** Kokoro voices. '' is the narrator. radio: heard over a scanner. */
export const CAST = Object.freeze({ ...Object.assign({}, ...JOBS.map((j) => j.cast)), '': { voice: 'am_onyx+am_fenrir:0.4', speed: 0.98, fire: 1.55 }, Ray: { voice: 'am_michael', speed: 0.96, fire: 1.55 }, Cody: { voice: 'am_puck', speed: 1.06, fire: 1.6 }, Lena: { voice: 'af_sarah', speed: 1, fire: 1.55 }, Derrick: { voice: 'am_adam', speed: 0.98, fire: 1.5 }, Marco: { voice: 'am_fenrir', speed: 0.94, fire: 1.55 }, Scanner: { voice: 'af_alloy', speed: 1.05, radio: true, fire: 1.4 } });
const SCANNER = ['HEAT_108', 'HEAT_112', 'TURF_203', 'WRLD_901'], N = (...t) => t.map((q) => ['', q]), R = (...t) => t.map((q) => ['Ray', q]), NUM = ['one', 'two', 'three', 'four', 'five', 'six'];
/** Every question you're asked: who asks, the words, the choices. */
export const ASKS = Object.freeze([
  ['', 'The RV is dead. The load isn\u2019t.', ['Hide the RV and take the horses', 'Try to fix it here first']], ['Cody', SCRIPT.two[0][1], ['Draw them', 'Come to me']], ['', 'Two cars at the gate. Rotors over the river.', ['Leave the RV', 'Take the RV']],
  ['Cody', 'Your call, Ray.', ['Walk away with him', 'One more']], ['', 'The road out is one lane, and everybody knows your roads.', ['Take the highway', 'Take the horse down the quarry trail']], ...BOOKS.map((b) => ['', b.text, b.picks.map((p) => p[0])]),
]);
export const chapterLine = (i) => `Chapter ${NUM[i]}. ${CHAPTERS[i]}.`, endLine = (e) => `${e.title}. ${e.text}`, choiceLine = (list) => list.map((o) => o.replace(/ \(.*\)$/, '')).join('. Or: ') + '.';
const NOTES = [
  ...N('It comes out clean. Cleaner than it should, out of this.', 'It comes out. That\u2019s all you\u2019d say for it.', 'It comes out wrong, and you bag it anyway.', 'They clip his back wheel. He goes over a fence without the bicycle and comes back without two teeth.', 'It saw you.', 'You take the push bar with you.'),
  ...R('Got it.', 'That\u2019s going to be a phone call.', 'Glass everywhere.', 'Paint and sirens.', 'It\u2019s an RV. It\u2019s always an RV.'),
  ...N('Keep the batch alive', 'Kill the generator', 'Finish the batch', 'Finish the batch. Nobody is watching the trees', 'Get it started', 'Reach the highway', 'Get the bags to Lena\u2019s landing', 'Ride to the corner and look', 'Lose them in the alley, past the last warehouse', 'Get to the bridge', 'Run it out', 'The bottoms', 'Three nights with the ledger', 'The last one', 'Hold still', 'You\u2019re under the trees'),
  ...N('Tap a gauge to deal with it.', 'Keys 1, 2, 3 for the gauges. 4 for the fly.', 'Hold W. Stay right of the line, off the shoulder.', 'When the light comes, stop. Or get under the trees.', 'Every block leaves a gap. Find it early.', 'When the light comes, stop.', 'Dark. Nothing is running.', 'Halted. Not with that in here.', 'Tap W again and again to rock it out'),
  ['', 'Hold \u25b2. Stay right of the line.', 'Hold the up arrow. Stay right of the line.'], ['', 'Tap \u25b2 again and again to rock it out', 'Tap the up arrow again and again to rock it out.'],
];
/** [who, words on the screen, words said if they differ, small: one of the thousand] */
export const LINES = Object.freeze([
  ...Array.from({ length: 1000 }, (_, i) => ['', cue(i + 1).text, null, true]), ...NOTES, ...Object.values(SCRIPT).flat(), ...Object.entries(FLAGSHIP).map(([id, f]) => [SCANNER.includes(id) ? 'Scanner' : '', f[0]]),
  ...ASKS.flatMap(([who, text, picks]) => [[who, text], ['', choiceLine(picks)]]), ...BOOKS.flatMap((b) => b.picks.map((p) => ['', p[2]])), ...CHAPTERS.map((_, i) => ['', chapterLine(i)]), ...Object.values(ENDINGS).map((e) => ['', endLine(e)]),
  ...JOBS.flatMap((j) => [...j.lines, ...j.asks.flatMap(([who, text, picks]) => [[who, text], ['', choiceLine(picks)]]), ...j.titles.map((t) => ['', t + '.']), ...Object.values(j.endings).map((e) => ['', endLine(e)])]),
]);
/** words on the screen → who says them. */
export const VOICED = new Map(LINES.map(([who, text]) => [text, who]));
