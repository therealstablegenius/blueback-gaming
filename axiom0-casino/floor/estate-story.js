/**
 * THE LEDGER RUN — the story chase across Missouri, estate to estate.
 * Each leg: ride for the hangar with the county Mounted Police behind you, fly to the next estate with
 * the Missouri Air Patrol on your tail, land. Shake the Air Patrol and you land clean (full pay, a head start
 * on the next ride); land with them still on you and they've radioed ahead (half pay, the riders start closer).
 * Story fiction; play credits only.
 */
export const LEDGER_RUN = Object.freeze([
  { from: 'kc', to: 'como', title: 'Leg 1 · Out of Kansas City',
    intro: 'Howard\u2019s ledger — the real one, every name and every dollar — is in your saddlebag. Somebody at the county told the Mounted Police where you were. They\u2019re coming up the lane at Bluff House. Get to the hangar, get in the air, get it to Columbia.',
    arrive: 'Ash Hill. The wheels are down in Boone County and the ledger is still yours. But the radio in the barn is crackling with your tail number.' },
  { from: 'como', to: 'jc', title: 'Leg 2 · Columbia to the Capitol',
    intro: 'They know you\u2019re at Ash Hill. Riders on the gravel road, lights flashing between the trees. Jefferson City is next — the ledger has pages that only make sense under the Capitol dome.',
    arrive: 'Capitol Bluff. From the porch you can see the dome over the river. The pages about the 1983 contracts match what\u2019s in the Walls.' },
  { from: 'jc', to: 'stl', title: 'Leg 3 · Down the river to St. Louis',
    intro: 'Last leg. The Air Patrol has every strip between here and the Mississippi on watch. River House is waiting, and so is the one person in St. Louis who can make the ledger public.',
    arrive: 'River House. The Arch catches the last light. You walk the ledger inside and hand it over. Every name, every dollar — out in the open, the way Howard wanted it. All but one page: 1931. The day the dam closed, somebody weighted it with eight golden ciphers and dropped it into Cipher Hollow Lake, down in the Ozarks, where the town drowned. (Ozark Deep — /dive)' },
]);
export const LEG_PAY = 200, FINALE_PAY = 500;

/** Where the run stands: { leg, done } from the save. */
export function runOf(save) { const r = save.ledgerRun || {}; return { leg: Math.max(0, Math.min(LEDGER_RUN.length, r.leg | 0)), done: !!r.done, best: r.best || 0 }; }
/** Finish a leg. hot = the Air Patrol was still on you when you landed. Returns { pay, done, next } */
export function finishLeg(save, hot) {
  const r = runOf(save), pay = Math.round(LEG_PAY * (hot ? 0.5 : 1)) + (r.leg === LEDGER_RUN.length - 1 ? FINALE_PAY : 0);
  const leg = r.leg + 1, done = leg >= LEDGER_RUN.length;
  save.ledgerRun = { leg: done ? 0 : leg, done: done || r.done, best: Math.max(r.best, leg), hot: !!hot };
  save.afk = (save.afk ?? 250) + pay;
  return { pay, done, next: done ? null : LEDGER_RUN[leg] };
}
