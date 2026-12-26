/**
 * TRUTH AVE — KANSAS CITY · EPISODE 18: THE TWO PERCENT
 * Darkness Level 18
 *
 * Inspired by (fictionalized, no real persons): Beginning January 1,
 * 2027, Kansas City Municipal Court will assess a card processing
 * fee of $0.25 plus 2% of the total on fines and costs paid in
 * person by credit or debit card; the fee is collected by the
 * Court's third-party payment vendor and is not retained by the
 * Court, and cash, personal check, cashier's check, and money order
 * remain fee-free (City of Kansas City news release, kcmo.gov,
 * Dec 11, 2026; court at 511 E. 11th Street). No real defendant,
 * clerk, judge, or payer is named or depicted. The fictional night
 * clerk, the invented toll ledger on this route, and the Ledger
 * pressure over the courthouse block are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork of the courthouse rail and drop box: hands only
 *  - aero       Aero-Thermal Flight   -> Reading the courthouse lobby's breath: open window, closed window
 *  - endurance  High-Altitude Endurance -> The long payment line, docket after docket
 *  - pathfinder Pathfinder & Survey   -> Tracing every fee back to the line that assessed it
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep018-two-percent',
  episode: 18,
  title: 'THE TWO PERCENT',
  darknessLevel: 18,
  darkness: Object.freeze({
    nightShare: 0.9995,
    weather: 'Christmas night downtown, the courthouse block dark except the security lamps, the payment windows shuttered for the holiday, and a thin skin of refrozen melt shining on 11th Street from Oak to Holmes under a sky too clear for the cold it carries',
    stakes: 'Walk the courthouse block honestly on Christmas night: log that from January 1 a new toll stands at the payment window — a quarter plus two percent on every in-person card payment of fines and costs, collected by the vendor and not kept by the court, while cash, check, and money order still pass free — verify each fictional docket entry against that rule, and finish before the margin starts charging its own percentage on names.',
    paranormal: 'Ledger pressure: eighteen lines now. The eighteenth is a receipt that itemizes a soul — subtotal, a quarter for the window, two percent for the dark — and whatever holds the pen has learned to round up.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City news release, kcmo.gov, Dec 11, 2026 — Kansas City Municipal Court to Assess Fee for In-Person Card Payments: beginning January 1, 2027, a card processing fee of $0.25 plus 2% of the total payment amount will be assessed on Municipal Court fines and costs paid in person by credit or debit card; the fee is collected by the Court\u2019s third-party payment vendor and is not retained by the Court; online payment fees and other payment methods remain unchanged; cash, personal check, cashier\u2019s check, or money order incur no processing fee',
    stories: ['Beginning January 1, 2027, a card processing fee of $0.25 plus 2% of the total payment amount will be assessed on payments of Kansas City Municipal Court fines and costs made in person by credit or debit card. The fee is collected by the Court\u2019s third-party payment vendor and is not retained by the Court; it recovers processing costs historically absorbed by the Court. Individuals may still pay online through Missouri Case.net, or in person by cash, personal check, cashier\u2019s check, or money order without a processing fee (City of Kansas City, kcmo.gov, Dec 11, 2026).'],
    fictionalized: 'No real defendant, clerk, judge, vendor, or payer is depicted or named, and no real case or payment is recreated. The night clerk, the toll ledger on this route, and the five stops are fictional; only the civic situation — a small new fee at the window where the city\u2019s smallest debts are settled, arriving with the new year — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['endurance', 'pathfinder', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Courthouse ironwork on the Oak leg: work the payment drop-box latch and the 11th Street rail by hand, rung logic applied to civic steel — a toll gate is only as honest as the hands that can open it without paying.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Lobby breath read on the Locust leg: a window still staffed breathes warm paper and coffee; a shuttered window breathes cold stone, and the difference tells you which doors a person with a fine can actually walk through tonight.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish on Holmes: defense only, hands visible, voice low, so the last guard on the block sees a neighbor reading the fee schedule and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long payment line — Oak to Holmes, docket after docket, without letting the last entry be checked any faster than the first; small sums deserve the same stamina as summits.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Fee survey the whole route: trace each charge back to the line that assessed it, and log the true rule beside it — a quarter plus two percent, card only, vendor-collected, cash and check free — every time, without exception.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over 11th plus relic lore: this block has collected the city\u2019s fines for generations, through every courthouse the county has raised here, and the oldest lesson in its stone is that justice priced by the transaction quietly taxes the people least able to prepay it.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–17.
const P = {
  oak11th: { lat: 39.100600, lon: -94.578000, label: 'Oak St & E 11th St' },
  locust11th: { lat: 39.100600, lon: -94.576000, label: 'Locust St & E 11th St' },
  mcgee11th: { lat: 39.100600, lon: -94.574800, label: 'McGee St & E 11th St' },
  cherry11th: { lat: 39.100600, lon: -94.572800, label: 'Cherry St & E 11th St' },
  holmes11th: { lat: 39.100600, lon: -94.570800, label: 'Holmes St & E 11th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep018-two-percent',
  name: 'EP 18 · THE TWO PERCENT',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'For years the window just took the card: the court quietly ' +
    'absorbed what the card companies charged, and a fine paid was ' +
    'a fine settled. From January 1 that changes — a quarter plus ' +
    'two percent on every in-person card payment, collected by the ' +
    'vendor, not kept by the court, while cash, check, and money ' +
    'order still pass free. Tonight you walk the courthouse block ' +
    'with the night clerk\u2019s docket: Oak to Locust, McGee to ' +
    'Holmes — verifying fictional entries against the rule, ' +
    'logging every charge the margin tries to invent, and ' +
    'assessing none of them yourself.',
  steps: Object.freeze([
    { type: 'reach', ...P.oak11th, say: 'Oak and 11th, the west end of the courthouse block, and the long night begins the way every payment line begins: standing still, in the cold, doing arithmetic you did not choose. Endurance first. The posted notice is plain — January 1, a quarter plus two percent, card payments in person. In the margin of the docket, the same figures are already written in a smaller hand, with a third line underneath that the notice never printed. You log the notice exactly as posted. That is the whole job tonight.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.locust11th, say: 'Locust and 11th, outside the Violations Bureau at 511 East 11th, the fee survey. Lay the fictional docket entries out in order and trace each charge back to the line that assessed it: card, in person, vendor\u2019s toll — that one is real, and it is small, and it is exactly what the release says. The entries the margin added carry no line at all, just totals that grow between glances. A survey is a record, not a rumor, so you write the true rule beside every mark — and the invented charges stop growing wherever your pen has been.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.mcgee11th, say: 'McGee and 11th, the drop box, and hands on iron before anything else: latch, hinge, frame — check them the way you check a piton line. The box is where the fee-free road runs: check and money order, dropped in the dark, no quarter, no percent. The iron holds. But tonight the slot is narrower than the posted dimensions, a fraction at a time, as if something inside is learning to skim an envelope\u2019s edge. You log the true width beside the measured one, and the slot remembers its size.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.cherry11th, say: 'Cherry and 11th, the ridge pass along the courthouse rail, and the relic lore comes with the height: this block has taken the city\u2019s smallest debts for generations — fines, fees, costs — from people paying in whatever they had. Every generation re-prices the window. From the rail you can see the one lit office, a figure moving docket to docket, re-inking totals. You log the block as what it is: the place where the city learns, two percent at a time, what its justice costs the people who can least prepay it.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.holmes11th, say: 'Holmes and 11th, the east end of the block, deep in the long docket night and night-patrol stance to the finish: hands visible, voice low, defense only. Every entry checked as carefully at the end as at the start, because the last fine on a docket belongs to a person exactly as much as the first. You call the route in: rule verified, invented charges struck from the record, the fee-free roads logged open. In the margin, the eighteenth line presents its receipt — subtotal one soul, a quarter for the window, two percent for the dark, total due on signature. You close the docket on it, unsigned. A toll the payer never agreed to is not a fee. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
  ]),
});

/** Register this episode in a mission list without touching existing jobs.
 *  Returns a NEW array; the caller's list and any save/progress are untouched. */
export function registerEpisode(missionList) {
  const list = Array.isArray(missionList) ? missionList.slice() : [];
  if (!list.some((j) => j && j.id === EPISODE_JOB.id)) list.push(EPISODE_JOB);
  return list;
}

/** XP awards for this episode, in the MandingoPlayerSkills.awardXP shape. */
export function episodeSkillAwards() {
  return EPISODE_JOB.steps.filter((s) => s.skill).map((s) => ({ branch: s.skill, xp: s.xp }));
}

export default EPISODE;
