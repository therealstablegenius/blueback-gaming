/**
 * Chapter 36: the weigh-in. Howard's numbers, his four endings, and his idea that the verdict be written out of what you did and
 * that one last choice can still overrule the scales (2026-12-23). Pure rules and words: heavell-weigh.js draws it, Game Four will use it.
 * The words are put together here, sentence by sentence, from recordings. No AI writes them.
 */
const o = (id, label, c, m, plain, but, more = {}) => Object.freeze({ id, label, c, m, plain, but, ...more });
/** c: corruption. m: mercy. plain and but: the same act, said on its own or against what came before it. */
export const PIVOTS = Object.freeze([
  { id: 'witness', at: 'The First Severing', q: 'The blade drinks for the first time, and somebody saw it.', options: [o('dark', 'Kill the witness', 18, -6, 'You killed the only one who saw what you did the first night.', 'But you killed the only one who saw what you did the first night.'), o('spare', 'Spare the witness', -2, 16, 'You let the witness walk away, knowing they would talk.', 'But you let the witness walk away, knowing they would talk.')] },
  { id: 'wish1', at: 'Chapter 2: The First Wish', q: 'The figurine is warm. One of its hands is reaching.', options: [o('take', 'Take the wish', 20, -8, 'You asked to be faster than death, and somebody else went cold for it.', 'But you had already asked to be faster than death, and somebody else went cold for it.', { wish: true }), o('keep', 'Keep your hands closed', 0, 18, 'You took the cut and left the wish lying in its hand.', 'But you took the cut and left the wish lying in its hand.')] },
  { id: 'crown', at: 'The Hollow Offer', q: 'The architect holds out a crown made of ash.', options: [o('dark', 'Take the crown', 18, -6, 'You took the crown of ash, and it fit.', 'But you took the crown of ash, and it fit.'), o('spare', 'Refuse the crown', -2, 16, 'You left the architect standing there holding his crown.', 'But you left the architect standing there holding his crown.')] },
  { id: 'wish2', at: 'Chapter 7: The Second Wish', q: 'Surrounded, in a flooded underpass. It moves against your ribs.', options: [o('take', 'Wish for a sharper edge', 25, -15, 'You wished your sword sharper, and stopped hearing what it did.', 'But you wished your sword sharper, and stopped hearing what it did.', { wish: true }), o('keep', 'Fight your way out', 0, 20, 'In the underpass you had only your own two hands, and you used them.', 'But in the underpass you had only your own two hands, and you used them.')] },
  { id: 'child', at: 'The Child at the Gate', q: 'A child is standing in the only way out.', options: [o('dark', 'Force the child aside', 18, -6, 'You moved a child out of your way and didn’t look at their face.', 'But you moved a child out of your way and didn’t look at their face.'), o('spare', 'Find another way', -2, 16, 'You spared the child at the gate, and went the long way around.', 'But you spared the child at the gate, and went the long way around.')] },
  { id: 'wish3', at: 'Chapter 15: The Third Wish', q: 'A gate that won’t open. One hand left.', options: [o('take', 'Spend the last wish', 35, -25, 'You spent the last wish on a door.', 'But you spent the last wish on a door.', { wish: true }), o('keep', 'Find another way up', 0, 25, 'At the last gate you climbed, when you could have asked.', 'But at the last gate you climbed, when you could have asked.')] },
  { id: 'mirror', at: 'The Mirror of Unmaking', q: 'The mirror shows the version of you that won.', options: [o('dark', 'Step through', 18, -6, 'You stepped through the mirror to be the one who won.', 'But you stepped through the mirror to be the one who won.'), o('spare', 'Shatter the mirror', -2, 16, 'You broke the mirror before it could finish its sentence.', 'But you broke the mirror before it could finish its sentence.')] },
  { id: 'mercy', at: 'The Last Mercy', q: 'The last one left is begging.', options: [o('dark', 'Let the blade answer', 18, -6, 'The last one begged, and the blade answered.', 'But the last one begged, and the blade answered.'), o('spare', 'Put the sword down', -2, 16, 'The last one begged, and you put the sword down.', 'But the last one begged, and you put the sword down.')] },
]);
/** One way to each ending, for anybody who only wants to look. */
export const WAYS = Object.freeze({ redemption: ['spare', 'keep', 'spare', 'keep', 'spare', 'keep', 'spare', 'spare'], architect: ['dark', 'take', 'dark', 'take', 'dark', 'take', 'dark', 'dark'], warden: ['dark', 'take', 'dark', 'keep', 'spare', 'keep', 'spare', 'spare'], reset: ['dark', 'take', 'dark', 'take', 'dark', 'keep', 'dark', 'dark'] });
export const DEEDS = Object.freeze([{ id: 'lit', label: 'Times you fed the blade', max: 20, c: 4.5, m: -2 }, { id: 'turned', label: 'Blows you turned aside', max: 30, c: 0, m: 2.5 }, { id: 'died', label: 'Times it wrote you back', max: 10, c: 12, m: -5 }]);
export const ENDINGS = Object.freeze({
  redemption: { name: 'Redemption', last: 'The glass opens, and there is nobody on the other side keeping count.' },
  architect: { name: 'The New Architect', last: 'The throne was never empty. It was being kept warm for you.' },
  warden: { name: 'The Eternal Warden', last: 'Neither side will have you, so you stand at the gate, and nothing gets past you either way.' },
  reset: { name: 'The Reset Veil', last: 'It is one minute to midnight. Somewhere a box is sitting on a table, and a hand is reaching for it.' },
});
const FINGERS = ['All three of its hands are still open.', 'One of its hands has closed.', 'Two of its hands have closed, and the third is thinking about it.', 'All three of its hands are closed. It looks like a fist now, because it is one.'];
const BLADE = { fed: 'The blade remembers being fed more than it remembers being held.', held: 'You turned more blows than you gave.', even: 'What the sword took and what it turned away come out about even.', clean: 'Nobody can say what that sword wants, because you never gave it any.' };
const OPEN = { first: 'Howard. Step up on the scales.', often: 'Howard. It has written you back so many times that the page is thin.', again: 'Howard. You have stood here before. The scales remember, even if you don’t.' };
const TILT = { debt: 'The scales go down on the dark side, slowly, like they’re sorry.', mercy: 'The scales lift. Something you did for somebody is heavier than all of it.', even: 'The scales don’t move. That has never happened.' };
/** One more, after the numbers are in. It can't be taken back, and it doesn't care what the scales said. */
export const LAST = Object.freeze({ q: 'The scales have finished. The figurine hasn’t.', options: [
  { id: 'break', label: 'Break it, and carry every debt yourself', said: 'You put it on the stone and bring the sword down. Every debt it ever made lands on your own shoulders, and you stay standing.', to: (e, s) => (e === 'redemption' || s.m > s.c ? 'redemption' : 'warden') },
  { id: 'ask', label: 'Ask it for one more', said: 'There was no fourth hand. You asked anyway, and one opened.', to: () => 'architect' },
  { id: 'hand', label: 'Put it back in the box, for somebody else', said: 'You wrap it in the newspaper and set it in the box. You don’t write a return address.', to: () => 'reset' },
  { id: 'leave', label: 'Leave it. Let the scales stand', said: 'You leave it where it is. For once it has nothing to say.', to: (e) => e },
] });
export const fresh = () => ({ picks: {}, deeds: { lit: 0, turned: 0, died: 0 }, last: null });
/** Everything in the order it happens, never below nothing. */
export function weigh(s) { let c = 0, m = 0, wishes = 0; const add = (x, y) => { c = Math.max(0, c + x); m = Math.max(0, m + y); }; for (const p of PIVOTS) { const k = p.options.find((q) => q.id === s.picks[p.id]); if (k) { add(k.c, k.m); if (k.wish) wishes++; } } for (const d of DEEDS) { const n = Math.max(0, Math.min(d.max, s.deeds[d.id] | 0)); add(d.c * n, d.m * n); } return { c, m, wishes }; }
export const whole = (s) => PIVOTS.every((p) => s.picks[p.id]);
/** His rules, as he wrote them. */
export function scales({ c, m, wishes }) { if (m >= 50 && c < 25 && wishes === 0) return 'redemption'; if (c >= 75 && wishes >= 3) return 'architect'; if (m >= 40 && c >= 40) return 'warden'; return 'reset'; }
export function ending(s) { const w = weigh(s), e = scales(w), l = LAST.options.find((q) => q.id === s.last); return l ? l.to(e, w) : e; }
/** The verdict, as sentences. Something kind and something owed are set against each other, a different pair for different lives; the wishes show in the hands. */
export function verdict(s, before = 0) {
  const w = weigh(s), did = PIVOTS.map((p, i) => ({ ...p.options.find((q) => q.id === s.picks[p.id]), i })).filter((k) => k.plain), turn = did.reduce((n, k) => n * 3 + (k.m > 0 ? 1 : 2), 7) % 5, pull = (k) => (/^wish/.test(PIVOTS[k.i].id) ? 10 : 0) + (k.i + turn) % 8, good = did.filter((k) => k.m > 0).sort((x, y) => pull(x) - pull(y)), bad = did.filter((k) => k.m < 0).sort((x, y) => pull(x) - pull(y)), out = [before ? OPEN.again : s.deeds.died > 3 ? OPEN.often : OPEN.first], dark = w.c > w.m, A = dark ? good : bad, B = dark ? bad : good;
  if (A.length && B.length) { out.push(A[0].plain, B[0].but); if (B[1]) out.push(B[1].plain); } else for (const k of (A.length ? A : B).slice(0, 4).sort((x, y) => x.i - y.i)) out.push(k.plain);
  const { lit, turned } = s.deeds; out.push(FINGERS[w.wishes], !lit ? BLADE.clean : lit > turned ? BLADE.fed : turned > lit * 2 ? BLADE.held : BLADE.even, Math.abs(w.c - w.m) <= 1 ? TILT.even : dark ? TILT.debt : TILT.mercy); const l = LAST.options.find((q) => q.id === s.last); if (l) out.push(l.said, ENDINGS[ending(s)].last); return out;
}
export const WORDS = Object.freeze([...PIVOTS.flatMap((p) => p.options.flatMap((k) => [k.plain, k.but])), ...FINGERS, ...Object.values(BLADE), ...Object.values(OPEN), ...Object.values(TILT), LAST.q, ...LAST.options.map((k) => k.said), ...Object.values(ENDINGS).map((e) => e.last)]);
