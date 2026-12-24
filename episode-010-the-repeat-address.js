/**
 * TRUTH AVE — KANSAS CITY · EPISODE 10: THE REPEAT ADDRESS
 * Darkness Level 10
 *
 * Inspired by (fictionalized, no real persons): KCUR reporting,
 * Dec 23, 2026 — Jackson County formed a new arson task force
 * (prosecutors with KCPD bomb-and-arson detectives and KCFD and
 * city officials) after arson cases filed by the county prosecutor
 * doubled since 2024 and dozens of fires were set in 2026 at two
 * Kansas City apartment complexes less than a mile apart in the
 * Northeast, including a March 11 fire where three firefighters
 * fell through a collapsed basement floor and were rescued with
 * minor injuries; both complexes are being demolished, and
 * neighborhood advocates say arson has cost the surrounding area
 * housing for years. No real complex, person, suspect, or case is
 * named or depicted. The fictional night fire-watch keeper, the
 * two invented complexes, and the Ledger pressure over the Benton
 * corridor are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on a fire-weakened stair rail and gate
 *  - aero       Aero-Thermal Flight   -> Reading smoke drift and heat lift off a dark roofline
 *  - endurance  High-Altitude Endurance -> The all-night fire-watch walk down the Benton corridor
 *  - pathfinder Pathfinder & Survey   -> Mapping repeat addresses against the real street grid
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep010-repeat-address',
  episode: 10,
  title: 'THE REPEAT ADDRESS',
  darknessLevel: 10,
  darkness: Object.freeze({
    nightShare: 0.98,
    weather: 'deepest night of the season so far over Northeast Kansas City, snow light and wind thin, smoke-smell that may only be memory hanging over dark rooflines, every unlit window a question the watch has to answer on foot',
    stakes: 'Walk a fictional fire-watch keeper\u2019s route down the Benton corridor from 9th Street to 17th Street before dawn: log every repeat address honestly, check every dark stairwell from the sidewalk, and keep two invented, half-empty complexes standing empty and safe until the new task force can work in daylight \u2014 because an address that burns again and again stops being an address and becomes a warning nobody answered.',
    paranormal: 'Ledger pressure: ten lines now. The tenth is not written at all \u2014 it is the blank space where an address used to be, repeated down the margin in a hand that keeps erasing the number before the ink dries, over a corridor the route card insists has already been counted and closed.',
  }),
  newsHook: Object.freeze({
    source: 'KCUR, Dec 23, 2026 \u2014 Jackson County\u2019s new arson task force comes amid repeat fires at 2 Kansas City apartment complexes',
    stories: ['Arson cases filed by the Jackson County prosecutor doubled since 2024; dozens of fires were set in 2026 at two Kansas City apartment complexes less than a mile apart, including a March 11 fire in which three firefighters fell through a collapsed basement floor and were rescued with minor injuries; the county formed a task force of dedicated prosecutors, KCPD bomb-and-arson detectives, and KCFD and city officials; both complexes are being demolished; neighborhood advocates say arson has destroyed housing in the surrounding neighborhood for years'],
    fictionalized: 'No real person, suspect, complex, or case is depicted or named. The fire-watch keeper, the two invented complexes, and the five stops are fictional; only the civic situation \u2014 repeat fires at two nearby complexes and a new joint task force answering them \u2014 is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['blade', 'pathfinder', 'endurance']),
  skills: Object.freeze({
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at 9th and The Paseo: hold the start of the watch calm and defense-only, so the route begins with presence, not force.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Repeat-address survey at 12th and Benton: plot each fictional call against the real grid until the pattern, not the rumor, is what gets logged.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The all-night corridor walk to 17th and Benton: on-foot legs drain slower while the watch stays honest past the hour most routes quit.' },
    raider: { name: 'Raider', cityUse: 'Rooftop-ledge check at Independence and Benton plus relic lore: this corridor\u2019s older brick held whole blocks of KC history long before the newest fires.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Stair-rail ironwork at Truman and Benton: shore a fire-weakened rail by hand so the morning crews have one safe way up.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Smoke-drift read at the last stop: tell memory-smell from real heat lift off a dark roof, the way a thermal is read off a ridge.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–9.
const P = {
  paseo9th: { lat: 39.103600, lon: -94.564800, label: 'The Paseo & E 9th St' },
  independenceBenton: { lat: 39.091900, lon: -94.537200, label: 'Independence Ave & Benton Blvd' },
  trumanBenton: { lat: 39.088300, lon: -94.537200, label: 'Truman Rd & Benton Blvd' },
  benton12th: { lat: 39.099800, lon: -94.537200, label: 'Benton Blvd & E 12th St' },
  benton17th: { lat: 39.085500, lon: -94.537200, label: 'Benton Blvd & E 17th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep010-repeat-address',
  name: 'EP 10 · THE REPEAT ADDRESS',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Some addresses the city has to answer twice. Then ten times. ' +
    'Then so many times the number itself starts to feel like an ' +
    'alarm. Tonight a new task force exists on paper, two half-empty ' +
    'complexes stand dark on the Benton corridor, and one fire-watch ' +
    'route never got walked. Start at 9th and The Paseo, survey the ' +
    'pattern at 12th, check the rooflines at Independence, shore ' +
    'the stair rail at Truman, and finish at 17th \u2014 before the tenth ' +
    'line in the margin finishes erasing another address.',
  steps: Object.freeze([
    { type: 'reach', ...P.paseo9th, say: '9th and The Paseo, where the watch begins. Night-patrol stance, defense only, hands visible and voice low: the first job of a fire-watch is that nobody on this sidewalk feels hunted by it. You log the start time twice. The second copy is for whoever walks this route after you.', skill: 'blade', xp: 35 },
    { type: 'reach', ...P.benton12th, say: '12th and Benton. Spread the fictional call log against the real map and plot it cold: same blocks, same dark hours, a pattern that only appears when somebody bothers to count honestly. You survey it, sign it, and send the pattern \u2014 not the rumors around it \u2014 up to the task force.', skill: 'pathfinder', xp: 40 },
    { type: 'reach', ...P.independenceBenton, say: 'Independence and Benton. Ledge pass along a parapet, eyes over the rooflines of the first dark complex, and the relic lore comes with the height: this corridor\u2019s older brick carried whole generations of Kansas City before any of these fires. From up here every window is accounted for. Every one is cold.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.trumanBenton, say: 'Truman and Benton. A fire-weakened stair rail at the second complex gives under your glove. Up the ironwork by hand, link by link, and shore it true, so the daylight crews have one safe way up and nobody tonight has an excuse to climb a bad rail in the dark.', skill: 'crag', xp: 40 },
    { type: 'reach', ...P.benton17th, say: '17th and Benton, the end of the corridor and the longest hour of the watch. Read the air over the last roofline one final time: memory-smell and cold snow, no heat lift, no real smoke. You call the route in \u2014 addresses counted, complexes empty, nothing burning. In the margin, the tenth line stays blank. Tonight, blank is the win. You do not write an address in it.', skill: 'endurance', xp: 40 },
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
