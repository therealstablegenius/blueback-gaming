/**
 * Small-claims court for the 50,000. Cases come out of the residents' own lives: a loan between friends never paid
 * back, a fence over the line, a car repair paid for and never done, a dog, a party, a borrowed mower. The people in a
 * case are real residents tied to each other (friends, rivals, coworkers, neighbours); the witness knows them both;
 * twelve jurors are drawn from the 50,000 with no tie to anyone in the case. Howard presides.
 *
 * The verdict is real in their world: damages move in play money once (by case number, never twice), everyone in the
 * case remembers it, only they do, the jurors remember serving, and it all saves with the rest of the city. Play money
 * only; this is a game court, not legal advice, and nobody here is real.
 */
import { POP, soul, ties, describe, roll } from './kc-souls.js';

export const DISPUTES = Object.freeze([
  { kind: 'loan', title: 'an unpaid loan', amount: [150, 900], claim: (a, b, $) => `I lent ${b} $${$} to cover rent. Shook on it. Never saw a dime back.`, answer: (a, b) => `It was a gift. ${a} said so in front of people.`, about: 'money', ties: ['friend', 'coworker', 'sibling across town'] },
  { kind: 'fence', title: 'a fence over the property line', amount: [300, 1400], claim: (a, b, $) => `${b} built a fence two feet onto my side. Tearing it out and putting it back right is $${$}.`, answer: (a, b) => `That fence sits where the old one sat for thirty years. ${a} never complained until now.`, about: 'property', ties: ['friend', 'rival'] },
  { kind: 'repair', title: 'a car repair paid for and never done', amount: [200, 1100], claim: (a, b, $) => `I paid ${b} $${$} to fix my transmission. Car's still sitting on blocks.`, answer: (a, b) => `The part never came. I told ${a} to wait. Nobody waits anymore.`, about: 'work', ties: ['friend', 'coworker', 'rival'] },
  { kind: 'dog', title: 'a dog in the garden', amount: [80, 500], claim: (a, b, $) => `${b}'s dog tore up my whole garden. Tomatoes, greens, everything. $${$} in plants and seed.`, answer: (a, b) => `My dog was inside all day. Plenty of dogs on this block.`, about: 'neighbors', ties: ['friend', 'rival'] },
  { kind: 'party', title: 'a party that broke a window', amount: [120, 700], claim: (a, b, $) => `${b} threw a party, somebody put a bottle through my window. $${$} to replace it.`, answer: (a, b) => `I can't answer for every guest. And ${a} was at that party too.`, about: 'neighbors', ties: ['rival', 'friend'] },
  { kind: 'mower', title: 'a borrowed mower returned broken', amount: [90, 450], claim: (a, b, $) => `I lent ${b} my mower. It came back with a cracked deck. $${$} for a new one.`, answer: (a, b) => `It was cracked when I got it. I just didn't say anything.`, about: 'property', ties: ['friend', 'coworker', 'sibling across town'] },
]);
const first = (id) => soul(id).name.split(' ')[0];

/** File a case from the residents' ties. Same day and seed, same case. Returns null if nobody fits. */
export function fileCase(world, seed = world.day, city='KC') {
  const offset=city==='STL'?50000:0,size=offset?75000:50000;
  for (let k = 0; k < 40; k++) {
    const plaintiff = offset+Math.floor(roll(seed * 101 + k, 1) * size), d = DISPUTES[Math.floor(roll(seed * 101 + k, 2) * DISPUTES.length)];
    const t = ties(plaintiff).filter((x) => d.ties.includes(x.kind)); if (!t.length) continue;
    const def = t[Math.floor(roll(seed * 101 + k, 3) * t.length)], defendant = def.id;
    const known = new Set([...ties(plaintiff).map((x) => x.id), ...ties(defendant).map((x) => x.id)]), both = ties(plaintiff).filter((x) => ties(defendant).some((y) => y.id === x.id) && x.id !== defendant);
    const witness = (both[0] || ties(plaintiff).find((x) => x.id !== defendant) || {}).id; if (witness === undefined) continue;
    const [lo, hi] = d.amount, amount = Math.round((lo + roll(seed * 101 + k, 4) * (hi - lo)) / 10) * 10;
    const jury = [], ban = new Set([plaintiff, defendant, witness, ...known]);
    for (let j = 0; jury.length < 12 && j < 400; j++) { const id = offset+Math.floor(roll(seed * 977 + k * 13 + j, 5) * size); if (!ban.has(id) && !jury.includes(id) && soul(id).age >= 21) jury.push(id); }
    const id = `${offset?'STL':'KC'}-${world.day}-${(world.cases?.length || 0) + 1}`;
    return { id, day: world.day, kind: d.kind, title: d.title, plaintiff, defendant, witness, relation: def.kind, amount, jury, leans: roll(seed * 101 + k, 6), lie: roll(seed * 101 + k, 7) < 0.5, status: 'filed' };
  }
  return null;
}

/** The trial as spoken lines. role: which seat speaks. lie marks the line an objection can strike. */
export function caseScript(c) {
  const d = DISPUTES.find((x) => x.kind === c.kind), P = soul(c.plaintiff), D = soul(c.defendant), W = soul(c.witness), pf = first(c.plaintiff), df = first(c.defendant);
  const wFor = c.leans > 0.5 ? pf : df, wAgainst = c.leans > 0.5 ? df : pf;
  return [
    { role: 'judge', name: 'Judge Howard', text: `Case ${c.id}. ${P.name} against ${D.name}, over ${d.title}. The claim is $${c.amount.toLocaleString()}. This court is in session.` },
    { role: 'prosecution', name: `${P.name} (plaintiff)`, text: d.claim(pf, df, c.amount.toLocaleString()) },
    { role: 'defense', name: `${D.name} (defendant)`, text: d.answer(pf, df) + (D.temperament.warmth > 60 ? ` I don't want trouble with ${pf}. We're ${c.relation === 'rival' ? 'not friends, but we are neighbors' : 'supposed to be friends'}.` : '') },
    { role: 'judge', name: 'Judge Howard', text: `The court calls ${W.name}. You know both parties?` },
    { role: 'witness', name: `${W.name} (witness)`, text: `I know them both. ${describe(W).split(',')[0][0].toUpperCase() + describe(W).split(',')[0].slice(1)} is how people describe me, so I'll say it straight: what I saw backs up ${wFor}.` },
    { role: 'witness', name: `${W.name} (witness)`, lie: c.lie, objection: `Objection! Speculation. The witness wasn't there and only heard it from ${wAgainst}'s cousin.`, text: c.lie ? `And everybody on the block knows ${wAgainst} has done this before. My cousin told me so.` : `That's all I saw with my own eyes, Your Honor.` },
    { role: 'judge', name: 'Judge Howard', text: `The jury has heard it. Twelve of you, none of you tied to these two. Go and decide.` },
    { role: 'jury', name: 'Jury foreperson', verdict: true, text: '' },
  ];
}

/** The jury decides, the judge rules, and it becomes real for the people in it. struck: an objection threw out the hearsay. */
export function decide(world, c, { struck = false } = {}) {
  if (c.status === 'decided') return c;
  let strength = 0.5 + (c.leans - 0.5) * 0.8 + (soul(c.defendant).temperament.grit - 50) / 400 - (soul(c.plaintiff).temperament.warmth - 50) / 600;
  if (c.lie) strength += struck ? (c.leans > 0.5 ? -0.12 : 0.12) : (c.leans > 0.5 ? 0.08 : -0.08); // hearsay helps whoever it was for, unless struck
  const votes = c.jury.map((id, i) => { const j = soul(id), lean = (j.temperament.warmth - 50) / 500; return roll(id * 31 + c.day, i + 40) < Math.min(0.95, Math.max(0.05, strength - lean)) ? 'P' : 'D'; });
  const forP = votes.filter((v) => v === 'P').length; c.votes = { plaintiff: forP, defendant: 12 - forP }; c.winner = forP >= 7 ? 'plaintiff' : 'defendant';
  c.award = c.winner === 'plaintiff' ? Math.min(c.amount, Math.round(world.balance(c.defendant))) : 0;
  if (c.award > 0) { const r = world.pay('court:' + c.id, c.defendant, c.plaintiff, c.award, `court judgment ${c.id}`); if (!r.ok) c.award = 0; }
  c.status = 'decided'; c.struck = !!struck; const P = soul(c.plaintiff).name, D = soul(c.defendant).name, money = c.award ? `$${c.award.toLocaleString()} (play money)` : 'nothing';
  world.remember(c.plaintiff, 'court', c.winner === 'plaintiff' ? `Took ${D} to court over ${c.title} and won. The jury went ${forP} to ${12 - forP}; I got ${money}.` : `Took ${D} to court over ${c.title} and lost, ${12 - forP} to ${forP}.`, [c.plaintiff]);
  world.remember(c.defendant, 'court', c.winner === 'plaintiff' ? `${P} sued me over ${c.title}. I lost, ${forP} to ${12 - forP}, and paid ${money}.` : `${P} sued me over ${c.title}. The jury sided with me, ${12 - forP} to ${forP}.`, [c.defendant]);
  world.remember(c.witness, 'court', `Testified in ${P} against ${D}. ${c.winner === 'plaintiff' ? P : D} won.${struck ? ' Part of what I said got thrown out.' : ''}`, [c.witness]);
  for (const j of c.jury) world.remember(j, 'jury', `Served on a jury in case ${c.id} over ${c.title}.`, [j]);
  (world.cases ||= []).push({ ...c, jury: c.jury.slice(0, 12) }); if (world.cases.length > 50) world.cases.shift(); world.save();
  return c;
}
/** What the foreperson and the judge say, from the result. */
export const verdictLines = (c) => {
  const P = soul(c.plaintiff).name, D = soul(c.defendant).name;
  return [
    { role: 'jury', name: 'Jury foreperson', text: `We find for the ${c.winner}, ${c.winner === 'plaintiff' ? c.votes.plaintiff : c.votes.defendant} to ${c.winner === 'plaintiff' ? c.votes.defendant : c.votes.plaintiff}.` },
    { role: 'judge', name: 'Judge Howard', text: c.winner === 'plaintiff' ? `Judgment for ${P}. ${D} pays $${c.award.toLocaleString()}${c.award < c.amount ? ', all they have on hand' : ''}. Play money. Court is adjourned.` : `Judgment for ${D}. ${P} takes nothing. Court is adjourned.` },
  ];
};
