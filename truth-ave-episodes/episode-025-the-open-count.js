/**
 * TRUTH AVE — KANSAS CITY · EPISODE 25: THE OPEN COUNT
 * Darkness Level 25
 *
 * Inspired by (fictionalized, no real persons): KCTV5 reported
 * Dec 25, 2026 that an inmate at the Jackson County Detention
 * Center released about 45 others from their cells and a housing
 * unit was damaged. No real detainee, officer, or staff member is
 * named or depicted, and no method of opening any door is described
 * or taught. The fictional night auditor, the invented annex, and
 * the Ledger pressure are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Steel, hinge and count: what a door that should stay shut sounds like
 *  - aero       Aero-Thermal Flight   -> Reading warmth: a corridor people passed through breathes different
 *  - endurance  High-Altitude Endurance -> A whole downtown grid walked at audit pace, no door skipped
 *  - pathfinder Pathfinder & Survey   -> Tracing the true count honestly: every door logged, none rounded
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep025-the-open-count',
  episode: 25,
  title: 'THE OPEN COUNT',
  darknessLevel: 25,
  darkness: Object.freeze({
    nightShare: 0.99998,
    weather: 'Downtown Kansas City the night after Christmas, near-midnight dark over the courthouse grid, damaged doors somewhere behind walls, and a count that no longer matches the doors it claims to describe',
    stakes: 'Walk the downtown grid honestly: log that about forty-five doors stood open that should have stayed shut and a housing unit was damaged, verify corner by corner that the true count is restored, and reach the last corner before the margin rewrites the count so the open doors were never opened at all — leaving a city that cannot tell a shut door from an open one.',
    paranormal: 'Ledger pressure: twenty-five lines now. The twenty-fifth is a door count with every number left blank, so any door can be opened forever and never be recorded.',
  }),
  newsHook: Object.freeze({
    source: 'KCTV5 (Dec 25, 2026): an inmate at the Jackson County Detention Center released about 45 others from their cells; a housing unit was damaged',
    stories: ['KCTV5 reported on Dec 25, 2026 that an inmate gained access at the Jackson County Detention Center and released about 45 other inmates from their cells, and that a housing unit was damaged. No names are used here.'],
    fictionalized: 'No real detainee, officer, or staff member is depicted or named, no real incident is recreated, and no method of opening any door is described. The night auditor, the fictional annex, and the five stops are invented; only the civic situation — a count of doors a city must be able to trust — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['crag', 'raider', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Steel-and-hinge check on the downtown legs: listen to what a sound door sounds like closing, log damage as damage, and never call a bent frame whole.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Warmth read down the grid: a corridor people moved through in a hurry still holds their heat; a corridor nobody entered sits cold, and the difference tells you which doors were really passed.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met on the walk meets a neighbor holding a logbook and never a guard.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole grid at audit pace: five legs of a night nobody planned, no corner checked faster because it is cold, no door skipped because the count is long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Count survey the whole walk: trace the count as reported — about forty-five doors, one unit damaged — and log the true count beside the blank one, without rounding a failure into a rumor.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above 13th plus relic lore: this grid has carried courthouses, jails and city business for generations, and its oldest lesson is that a city is mostly the doors it can account for.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–24.
const P = {
  grand13: { lat: 39.098500, lon: -94.581000, label: 'Grand Blvd & E 13th St' },
  oak14: { lat: 39.097000, lon: -94.578500, label: 'Oak St & E 14th St' },
  locust12: { lat: 39.099700, lon: -94.575500, label: 'Locust St & E 12th St' },
  cherry12: { lat: 39.099700, lon: -94.572800, label: 'Cherry St & E 12th St' },
  holmes13: { lat: 39.098500, lon: -94.570000, label: 'Holmes St & E 13th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep025-the-open-count',
  name: 'EP 25 · THE OPEN COUNT',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The count is reported plain, and it does not add up the way counts ' +
    'are supposed to: about forty-five doors stood open that should ' +
    'have stayed shut, and a housing unit was damaged. A count with ' +
    'its numbers left blank is what the margin likes to keep. Tonight ' +
    'you walk the downtown grid with the night auditor\u2019s log: Grand, ' +
    'Oak, Locust, Cherry, and out to Holmes — verifying the doors at ' +
    'every corner, logging the true count, and keeping the numbers ' +
    'on the page they belong to.',
  steps: Object.freeze([
    { type: 'reach', ...P.grand13, say: 'Grand and 13th, near midnight, and the survey begins the way every honest count begins: one corner, one door, one number accounted for. You listen to a sound door close — steel, hinge, weight — and log what whole sounds like, so damage has something true to be measured against. In the auditor\u2019s log the first entries sit clean. Below them, faint as a pencil line erased, the numbers are already trying to come off the page. You log the true count beside it. About forty-five opened, one unit damaged. That is the whole job tonight.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.oak14, say: 'Oak and 14th, and you read the street the way you read a thermal: where people moved in a hurry, warmth still ghosts along the corridor they used; where nobody passed, the cold sits undisturbed. Block by fictional block, the pattern shows — a route taken, and the rest of the grid untouched. That is the margin\u2019s blank stretch: doors with no heat behind them and no number beside them, as if they had agreed all at once to be uncounted. You log the true warmth beside the listed cold, and down the street the count holds again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.locust12, say: 'Locust and 12th, the heart of the grid, and the endurance check is the whole night at audit pace: a count this long tempts anyone to round, to skip, to call the last doors like the first. Real counts are heavy and they get into the seams of everything. One stretch on the route is perfect — and unnumbered, its doors drawn clean with no count beside any of them, doors a blank page says were never opened and never shut. You log it as what it is: a door without a number is not a safe door, it is an unrecorded one, and the false blanks frost over like the paper they were.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.cherry12, say: 'Cherry and 12th, and the overlook brings the relic lore with the height: this grid has carried courthouses, holding rooms and the city\u2019s hardest business for a very long time, and it has never once agreed to stop counting to make the carrying easier. From above you can see the pattern the walk is buying: not a perfect night, but a true count actually kept, so no single door stands unrecorded in the dark. The phantom ledger wants the opposite arithmetic: numbers blank, doors opened forever and never due. You log the count as what it is tonight. Opened, damaged, recorded — not erased.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.holmes13, say: 'Holmes and 13th, the last corner, deep in the long count and night-patrol stance to the end: hands visible, voice low, defense only. Every door checked as carefully at the finish as at the start, because the last door on a count matters exactly as much as the first. You call the walk in: the count restored, forty-five the number, one unit the damage, the grid accounted for on the night it happened. In the margin, the twenty-fifth line presents its door count — every number blank, the opening falling forever, signature line open. You close the log on it, unsigned. A door counted is a city that knows itself, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
