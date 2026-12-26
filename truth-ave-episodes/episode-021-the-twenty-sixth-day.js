/**
 * TRUTH AVE — KANSAS CITY · EPISODE 21: THE TWENTY-SIXTH DAY
 * Darkness Level 21
 *
 * Inspired by (fictionalized, no real persons): Kansas City's
 * published holiday schedule — no trash or recycling collection on
 * Christmas Day, Friday Dec 25, 2026, with Friday routes collected
 * instead on Saturday Dec 26, 2026 (City of Kansas City calendar /
 * Leaf & Brush page, kcmo.gov, Dec 2026). No real resident, driver,
 * or route is named or depicted. The fictional route-keeper, the
 * invented stolen day, and the Ledger pressure are invented.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Hands on cart lids, hinges and truck iron in the cold
 *  - aero       Aero-Thermal Flight   -> Reading warmth: an occupied curb breathes, an erased one is cold
 *  - endurance  High-Altitude Endurance -> The full Saturday route, street after street, no block skipped
 *  - pathfinder Pathfinder & Survey   -> Tracing the shifted route day-by-day so no Friday street is lost
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep021-twenty-sixth-day',
  episode: 21,
  title: 'THE TWENTY-SIXTH DAY',
  darknessLevel: 21,
  darkness: Object.freeze({
    nightShare: 0.9999,
    weather: 'Christmas night into a day the calendar almost lost, frost on every cart lid from Holmes to Blue Ridge, and a wind that keeps trying to turn the page back to the 25th',
    stakes: 'Walk the shifted Friday route honestly: log that Dec 25 had no collection by design, that Dec 26 is a real working day, and finish the route before the margin erases the 26th entirely — leaving a week of Friday streets uncollected and unmissed.',
    paranormal: 'Ledger pressure: twenty-one lines now. The twenty-first is a calendar page with only thirty days in December, the 26th razored out so cleanly that even the people who set their carts out cannot remember why they did it.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City, kcmo.gov, Dec 2026 — Christmas Day, Dec 25, 2026: no trash & recycling collection; Friday routes collected Saturday, Dec 26, 2026 (city calendar / Leaf & Brush page)',
    stories: ['Kansas City published that there would be no regular trash or recycling collection on Friday, December 25, 2026 for Christmas Day, with Friday routes instead collected on Saturday, December 26, 2026, and extra leaf & brush drop-off days following Dec 28-30 (City of Kansas City, kcmo.gov, Dec 2026).'],
    fictionalized: 'No real resident, driver, or route is depicted or named, and no real collection is recreated. The route-keeper, the stolen calendar day, and the five stops are fictional; only the civic situation — a whole city shifting one day of work by one day, on a holiday weekend — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'endurance', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Cart-and-truck iron check on the Holmes leg: lids, hinges and lift arms in the cold, logging what will hold a full holiday load and what is only painted to look ready.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Curb-warmth read on the Wornall leg: a street that set its carts out breathes household warmth at the curb line; a street the margin has erased reads cold and empty, and the difference tells you which blocks still remember the 26th.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish on Blue Ridge: defense only, hands visible, voice low, so anyone still awake sees a neighbor carrying a route book and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full Saturday route at holiday pace: five legs, a week of Friday weight in every cart, no block checked faster because the day was almost stolen, no street skipped because the list is long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey the whole shift: trace each Friday street forward one day to its Saturday collection, and log the true calendar beside the cut one — thirty-one days in December, the 26th a working day — without rounding a route into a rumor.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over the Prospect leg plus relic lore: Kansas City has moved its work around holidays, floods and snow for a century, and the oldest lesson on this corridor is that a city is the days it refuses to drop.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–20.
const P = {
  holmes75th: { lat: 39.034200, lon: -94.576200, label: 'Holmes Rd & E 75th St' },
  wornall85th: { lat: 38.989800, lon: -94.596800, label: 'Wornall Rd & W 85th St' },
  prospect85th: { lat: 38.984500, lon: -94.555200, label: 'Prospect Ave & E 85th St' },
  troost75th: { lat: 39.034000, lon: -94.571500, label: 'Troost Ave & E 75th St' },
  blueRidge87th: { lat: 38.976800, lon: -94.488500, label: 'Blue Ridge Blvd & E 87th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep021-twenty-sixth-day',
  name: 'EP 21 · THE TWENTY-SIXTH DAY',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Christmas Day, no trucks run — that is the plan, written plain. ' +
    'Friday\u2019s streets roll to Saturday the 26th, and the whole ' +
    'city holds one extra day of living in its carts. Thin plans ' +
    'are what the margin likes to cut. Tonight you walk the shifted ' +
    'route with the route-keeper\u2019s book: Holmes, Wornall, Prospect, ' +
    'Troost, and out to Blue Ridge — verifying each Friday street ' +
    'against its Saturday collection, logging the true calendar, ' +
    'and keeping the 26th on the page it was printed on.',
  steps: Object.freeze([
    { type: 'reach', ...P.holmes75th, say: 'Holmes and 75th, and the survey begins the way every honest route begins: one street, one cart, one day accounted for. The lids are frosted shut, the hinges true, the holiday weight real inside them. You log the street as what it is: a Friday street, waiting for Saturday, by design. In the route-keeper\u2019s book the first entries sit clean. Below them, faint as a razor line, a date is already trying to unprint itself. You log the true calendar beside it. Thirty-one days in December. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.wornall85th, say: 'Wornall and 85th, and you read the curb the way you read a thermal: where families set carts out, household warmth ghosts along the curb line, bins breathing with a week of living. Block by fictional block, the warmth is there. Then one listed street reads stone cold — no carts, no tracks in the frost, doors dark, as if its people had agreed all at once to forget a day they were promised. That is the margin\u2019s erased block. You log the true warmth beside the listed cold, and down the street, one by one, the cart lids lift as if set out again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.prospect85th, say: 'Prospect and 85th, and the ridge pass along the corridor brings the relic lore with the height: this avenue has carried shifted work through snow years, flood years and holiday weeks for a hundred years, and it has never once agreed to drop a day to make the carrying easier. From above you can see the pattern the shift is buying: not a skipped week, but a moved one, so no single street bears the holiday alone. The phantom calendar wants the opposite arithmetic: one day, no trucks, a week of streets unmissed. You log the corridor as what it is tonight. Moved, not lost.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.troost75th, say: 'Troost and 75th, the long middle of the route, and the endurance check is simply the walking: cart after cart, block after block, at the pace the work actually takes. Real carts are heavy with a real week. One cart on the route is perfect — and weightless, its lid clean because nothing has ever been lived into it, its inside a flat drawing of refuse. You lift it and it opens onto the dark between the days, where the margin keeps its uncollected weeks. You log it as what it is, and the drawn refuse tears like the paper it was.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.blueRidge87th, say: 'Blue Ridge and 87th, the end of the shifted route, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every street checked as carefully at the end as at the start, because the last Friday street on a list matters exactly as much as the first. You call the route in: thirty-one days, the 26th restored, Friday\u2019s streets collected on Saturday as promised, no block erased. In the margin, the twenty-first line presents its calendar — thirty neat days, the cut so clean it looks like mercy, signature line open. You close the book on it, unsigned. A day counted is a promise kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
