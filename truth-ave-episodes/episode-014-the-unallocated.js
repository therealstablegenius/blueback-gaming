/**
 * TRUTH AVE — KANSAS CITY · EPISODE 14: THE UNALLOCATED
 * Darkness Level 14
 *
 * Inspired by (fictionalized, no real persons): Harvesters — The
 * Community Food Network announced Dec 15, 2026 that it will receive
 * $5.2 million as its share of a historic $1 billion unrestricted
 * gift from MacKenzie Scott to Feeding America (plus $75 million to
 * the national organization), the largest gift in Feeding America's
 * history. Harvesters serves 27 counties in northeast Kansas and
 * northwest Missouri through more than 900 partner agencies; more
 * than 420,000 neighbors in its service area face food insecurity.
 * Harvesters said allocation decisions would begin early in the new
 * year — the money has arrived, the plan has not. Reported by
 * Harvesters' own release (Dec 15, 2026), KCTV5 and KMBC (Dec 18,
 * 2026), and Kansas Public Radio / Lawrence Journal-World headlines
 * (Dec 24, 2026). No real pantry client, volunteer, donor, or staff
 * member is named or depicted. The fictional night keeper, the
 * invented pantry doors on this route, and the Ledger pressure over
 * the southeast corridor are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Loading-dock ironwork: dock plates, rails, hands only
 *  - aero       Aero-Thermal Flight   -> Reading cold air spilling off a warehouse roofline
 *  - endurance  High-Altitude Endurance -> The long southeast walk in Christmas-night cold
 *  - pathfinder Pathfinder & Survey   -> Mapping which pantry doors are lit, dark, or waiting
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep014-unallocated',
  episode: 14,
  title: 'THE UNALLOCATED',
  darknessLevel: 14,
  darkness: Object.freeze({
    nightShare: 0.998,
    weather: 'Christmas night in Kansas City, the first snow melting into black ice on the southeast corridor, warehouse roofs breathing cold, and every pantry door on the route either lit for someone or dark with no explanation offered',
    stakes: 'Walk the southeast food corridor honestly on Christmas night: log that a fortune arrived for hunger and that no allocation exists yet, survey the fictional pantry doors without promising any of them a dollar that is not yours to promise, and finish before the fourteenth line in the margin allocates the gift itself — to the hungriest paragraph instead of the hungriest block.',
    paranormal: 'Ledger pressure: fourteen lines now. The fourteenth is a column with no numbers in it — an allocation table the margin keeps trying to fill in on its own, one dark pantry door at a time.',
  }),
  newsHook: Object.freeze({
    source: 'Harvesters / Feeding America via KCTV5, KMBC, and Kansas Public Radio, Dec 15-24, 2026 — Harvesters to receive $5.2 million from MacKenzie Scott\u2019s $1 billion unrestricted gift to Feeding America; 900+ partner agencies, 27 counties, 420,000+ neighbors facing food insecurity; allocation decisions to begin early in the new year',
    stories: ['Harvesters, the regional food bank serving 27 counties in northeast Kansas and northwest Missouri, announced Dec 15, 2026 that it will receive $5.2 million as part of a historic $1 billion unrestricted gift from MacKenzie Scott to Feeding America, plus $75 million to the national organization — the largest gift in Feeding America\u2019s history. The funds flow through a network of more than 900 partner agencies; more than 420,000 people in Harvesters\u2019 service area face food insecurity. Harvesters said it had not decided how the money will be allocated, with decisions expected to begin early next year (Harvesters release, Dec 15, 2026; KCTV5/KMBC, Dec 18, 2026; Kansas Public Radio / Lawrence Journal-World, Dec 24, 2026).'],
    fictionalized: 'No real pantry client, volunteer, donor, or staff member is depicted or named, and no allocation is invented or predicted. The night keeper, the pantry doors on this route, and the five stops are fictional; only the civic situation — a record gift announced, a region still waiting to learn where it lands — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['raider', 'endurance', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Dock ironwork at Van Brunt: check the loading-dock plate and rail by hand, rung logic applied to steel — solid iron carries the load, tired iron ends the lift.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Cold-spill read over the warehouse rooflines on the Hardesty leg: tell a working cold room from a dead one by how the night air falls off the roof edge.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish on Swope: defense only, hands visible, voice low, so a keeper with a clipboard reads as a neighbor and never as a claim on anyone\u2019s dinner.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full southeast walk on Christmas night — Independence to Swope in melt-and-refreeze cold, paced, without skipping a single dark door because the lit ones were easier.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Pantry-door survey the whole route: map which fictional doors are lit, which are dark, which are waiting — and log the waiting ones as waiting, not as answered.' },
    raider: { name: 'Raider', cityUse: 'Ledge pass over Cleveland plus relic lore: this corridor fed the city long before it had a food bank — rail spurs, stockyard wages, and church-basement pantries were the first network, and the 900-agency web is their heir.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–13.
const P = {
  independenceVanBrunt: { lat: 39.089500, lon: -94.512000, label: 'Independence Ave & Van Brunt Blvd' },
  hardesty23rd: { lat: 39.085000, lon: -94.530000, label: 'E 23rd St & Hardesty Ave' },
  cleveland31st: { lat: 39.070500, lon: -94.536000, label: 'E 31st St & Cleveland Ave' },
  swope47th: { lat: 39.038500, lon: -94.545000, label: 'Swope Pkwy & E 47th St' },
  prospectSwope: { lat: 39.032000, lon: -94.556000, label: 'Prospect Ave & Swope Pkwy' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep014-unallocated',
  name: 'EP 14 · THE UNALLOCATED',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Five million dollars arrived in this city last week with one ' +
    'instruction: feed people. Nine hundred pantry doors, twenty-seven ' +
    'counties, four hundred twenty thousand neighbors who are not sure ' +
    'about next week\u2019s groceries — and no allocation yet, because the ' +
    'decisions start in the new year and honest waiting is part of the ' +
    'gift. Tonight you walk the southeast corridor door by door: ' +
    'Independence to Hardesty, Cleveland to Swope — logging lit doors, ' +
    'dark doors, and waiting doors, and promising none of them a dollar ' +
    'that is not yours to promise.',
  steps: Object.freeze([
    { type: 'reach', ...P.independenceVanBrunt, say: 'Independence and Van Brunt, the east mouth of the corridor. Hands on the dock iron first: plate, rail, hinge — check them the way you check a piton line, because everything this neighborhood eats once rode on iron like this. The dock reads solid. Behind it, the first pantry door is lit, and somebody\u2019s Christmas is coming off a truck one box at a time.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.hardesty23rd, say: '23rd and Hardesty, the cold-spill read. Stand where the warehouse air falls off the roofline and feel for the working cold: a live cold room breathes down on you steady and clean, a dead one just leaks the night. You log which is which and nothing more — a survey is a record, not a rumor, and tonight the margin is hungry for rumors.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.cleveland31st, say: '31st and Cleveland, the ledge pass, and the relic lore comes with the height: before there was a food bank there were rail spurs, stockyard paydays, and church basements with the lights on late — the first network, built by hand. Nine hundred agencies stand on those basements tonight. From the ledge you can see three doors lit and one dark, and you write the dark one down as dark, not as failed.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.swope47th, say: 'Swope and 47th, deep in the long walk, Christmas night thinning out around you. This is the endurance leg: meltwater refreezing underfoot, every block asking whether the far doors matter as much as the near ones. They do. That is the whole arithmetic of the gift — and the one column the margin cannot be allowed to total up by itself.', skill: 'endurance', xp: 40 },
    { type: 'reach', ...P.prospectSwope, say: 'Prospect and Swope, the end of the corridor, night-patrol stance to the finish: hands visible, voice low, defense only. You call the route in — gift logged, doors surveyed, allocation left blank on purpose, because the blank belongs to the people whose job the deciding is. In the margin, the fourteenth line stays an empty column. Tonight, a fortune unallocated is not a fortune lost. It is a promise still being aimed.', skill: 'blade', xp: 40 },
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
