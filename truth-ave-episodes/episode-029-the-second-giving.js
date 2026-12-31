/**
 * TRUTH AVE — KANSAS CITY · EPISODE 29: THE SECOND GIVING
 * Darkness Level 29
 *
 * Inspired by (fictionalized, no real persons): The StatePageMO
 * morning briefing of Dec 27, 2026 reported that over 350 families
 * lined up outside a shop at 1219 Brooklyn Avenue in Kansas City on
 * Saturday, Dec 26, 2026 for a first-ever post-Christmas giveaway of
 * free toys and food, first-come, first-served, 2 p.m. to 6 p.m. No
 * real organizer, volunteer, family, or child is named or depicted.
 * The fictional second receipt, the invented duplicate count, and
 * the Ledger pressure are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Reading brick, loading docks and storefront steel on an old commercial row
 *  - aero       Aero-Thermal Flight   -> Reading winter air over a line of waiting people: breath, exhaust, kitchen heat
 *  - endurance  High-Altitude Endurance -> A line walked family by family to the last one, no count rushed at closing
 *  - pathfinder Pathfinder & Survey   -> Tracing every gift honestly: given is given, promised is not the same as received
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep029-the-second-giving',
  episode: 29,
  title: 'THE SECOND GIVING',
  darknessLevel: 29,
  darkness: Object.freeze({
    nightShare: 0.999997,
    weather: 'East Kansas City the night after the day after Christmas, cold settling hard over Brooklyn Avenue, the giveaway tables folded, the line gone home, and the street holding the shape of four hundred people who stood in the winter for their children',
    stakes: 'Walk the Brooklyn Avenue row honestly: verify stop by stop which gifts were truly given and which the margin counted twice, log the families a duplicate receipt tried to erase, and reach the last corner before the count closes and a generous street gets recorded as a greedy one.',
    paranormal: 'Ledger pressure: twenty-nine lines now. The twenty-ninth is a second receipt printed for the same gift, so anyone who ever received can be filed forever as someone who took twice.',
  }),
  newsHook: Object.freeze({
    source: 'The StatePageMO morning briefing (Dec 27, 2026): over 350 families lined up at 1219 Brooklyn Ave, Kansas City, on Saturday Dec 26, 2026 for a first-ever post-Christmas giveaway of free toys and food, 2-6 p.m., first-come, first-served',
    stories: ['The StatePageMO briefing of Dec 27, 2026 reported the post-Christmas toy and food giveaway on Brooklyn Avenue the day before, where more than 350 families came through in four hours. No names are used here.'],
    fictionalized: 'No real organizer, volunteer, family, or child is depicted or named, and no real gift, line, or moment is recreated. The duplicate receipt, the fictional second count, and the five stops are invented; only the civic situation — a neighborhood giving to itself the day after Christmas — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'crag']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Structure check along the row: read brick, dock and storefront steel the way you read cut stone, and never call a giving street a taking one because a form says so.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Winter air read over the avenue: cold pooling at curb level while the warmth of a crowd that stood here all afternoon still lifts off the pavement, and the line between them shows you where the giving actually happened.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met on the dark avenue meets a neighbor holding a logbook.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole row at walking pace: stop by stop to the last family, no gift checked faster because the hour is late, no name skipped because the line was long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Gift survey the whole walk: trace each stop as given once and truly, and log the true record beside the duplicate receipt, without rounding a generous street into a greedy one.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above the avenue plus relic lore: Brooklyn Avenue has carried Kansas City working families for a century, and its oldest lesson is that what this street gives, it gives once and means it.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–28.
const P = {
  brooklyn12th: { lat: 39.100300, lon: -94.561600, label: 'Brooklyn Ave & E 12th St' },
  brooklynTruman: { lat: 39.094800, lon: -94.561600, label: 'Brooklyn Ave & E Truman Rd' },
  brooklyn17th: { lat: 39.090900, lon: -94.561600, label: 'Brooklyn Ave & E 17th St' },
  brooklyn18th: { lat: 39.089300, lon: -94.561600, label: 'Brooklyn Ave & E 18th St' },
  brooklyn9th: { lat: 39.104900, lon: -94.561600, label: 'Brooklyn Ave & E 9th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep029-the-second-giving',
  name: 'EP 29 · THE SECOND GIVING',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'It is the night after the day after Christmas on Brooklyn ' +
    'Avenue, where yesterday afternoon more than three hundred ' +
    'families came through a giveaway of toys and food in four ' +
    'hours. A second receipt printed for the same gift is what ' +
    'the margin likes to file. Tonight you walk the row with the ' +
    'volunteers\u2019 log: 12th Street, Truman Road, 17th, 18th, ' +
    'and back up to 9th — verifying the gifts at every stop, ' +
    'logging the true count, and keeping a generous street from ' +
    'being filed as a greedy one before the count closes.',
  steps: Object.freeze([
    { type: 'reach', ...P.brooklyn12th, say: 'Brooklyn Avenue and 12th Street, full dark now, the corner where the line began, and the survey begins the way every honest record begins: one stop, one gift, one family accounted for. You read the ground the way a survey reads a line — who came, who received, what the log actually holds — and log what a gift given once looks like, so a duplicate receipt has something true to be measured against. In the volunteers\u2019 log the first stops sit clean and single. Below them, faint as carbon paper, a second receipt for the same gift is already trying to file itself. You log the true record beside it. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.brooklynTruman, say: 'Brooklyn Avenue and Truman Road, and the overlook brings the relic lore with the height: this avenue has carried Kansas City working families for a hundred years, through streetcar days and hard winters, and what this street gives it gives once and means it. From above you can see the pattern the walk is buying: not a perfect day, but a true record actually kept, so no single family stands counted twice in the dark. The phantom ledger wants the opposite arithmetic: receipts doubled, counts closed, a giving street filed forever as a taking one. You log the record as what it is tonight. Given, once, recorded — not doubled.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.brooklyn17th, say: 'Brooklyn Avenue and 17th Street, the middle of the row, and the structure check is the storefronts themselves: brick, dock and steel read the way you read cut stone, every loading door a place where boxes came off a truck and went into small hands. One stretch of the record here is perfect — and doubled, its receipts clean in pairs, a day of giving a second page says happened twice because it was written down twice. You log it as what it is: given on paper twice is not taken in fact twice, it is a neighbor counted against themselves, and the false copies go cold like the pavement they were printed on.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.brooklyn18th, say: 'Brooklyn Avenue and 18th Street, and the endurance check is the whole row at walking pace: a line of hundreds tempts anyone to estimate, to tally from the truck, to call the last families like the first. Real giving is heavy and it gets into the seams of everything. You check this stop as carefully as the corner where the line began, because the last family in a record matters exactly as much as the first, and a count that tires at the end is a count the margin finishes for you. Up the avenue the true tally holds again, single and clean.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.brooklyn9th, say: 'Brooklyn Avenue and 9th Street, the last corner, the avenue empty and night-patrol stance to the end: hands visible, voice low, defense only. Every stop checked as carefully at the finish as at the start. You call the walk in: the record restored, the row accounted for, the giving logged once on the night after the street gave. In the margin, the twenty-ninth line presents its second receipt — every gift doubled, every family filing forever as someone who took twice, signature line open. You close the log on it, unsigned. A street recorded as it truly gave is a street that knows its own name, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
