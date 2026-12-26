/**
 * TRUTH AVE — KANSAS CITY · EPISODE 12: THE THOUSANDTH DOOR
 * Darkness Level 12
 *
 * Inspired by (fictionalized, no real persons): KCTV5 reporting
 * (Dec 24, 2026) that the Salvation Army prepared and delivered
 * more than 1,000 Christmas dinners to seniors and homebound
 * residents in Kansas City on Christmas Eve — forty kitchen
 * volunteers packing dinner boxes at the Divisional Headquarters
 * at 3637 Broadway and more than sixty volunteer drivers running
 * the deliveries between 11 a.m. and 12:30 p.m.; and the Kansas
 * City Public Library's notice that ALL library locations are
 * closed Thursday, December 24, and Friday, December 25, for
 * Christmas, with only the always-open Digital Branch still up.
 * No real person, recipient, volunteer, or case is named or
 * depicted. The fictional route keeper, the invented doorstep
 * households, and the Ledger pressure over the Broadway corridor
 * are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on an iced headquarters loading gate
 *  - aero       Aero-Thermal Flight   -> Reading kitchen steam and heat lift off a dark block
 *  - endurance  High-Altitude Endurance -> The full Broadway-to-Waldo delivery walk
 *  - pathfinder Pathfinder & Survey   -> Mapping a thousand doors against the real grid
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep012-thousandth-door',
  episode: 12,
  title: 'THE THOUSANDTH DOOR',
  darknessLevel: 12,
  darkness: Object.freeze({
    nightShare: 0.995,
    weather: 'Christmas Eve in Kansas City, bitter cold under a clear sky, every library in the city locked for two days, the reading rooms and lobbies that anchor whole neighborhoods gone dark at once, and one corridor of kitchen steam and headlights carrying a thousand dinners to doors that do not open for just anyone',
    stakes: 'Walk the Broadway corridor from the closed Central Library to Waldo before the dinner count closes: log honestly which public doors are dark for the holiday and which one kitchen is lit, carry the fictional last boxes to the homebound doors on the route, and finish the count before the twelfth line in the margin writes an address where a thank-you should be.',
    paranormal: 'Ledger pressure: twelve lines now. The twelfth is a delivery list, not a sentence — a thousand doors written in a hand that keeps adding one more at the bottom, over a corridor where every dark library tonight is counted as a door that failed to open.',
  }),
  newsHook: Object.freeze({
    source: 'KCTV5, Dec 24, 2026 — Salvation Army delivers more than 1,000 Christmas dinners to seniors and the homebound in Kansas City; Kansas City Public Library notice, Dec 2026 — all locations closed Dec 24 and Dec 25 for Christmas, Digital Branch always open',
    stories: ['The Salvation Army prepared and delivered more than 1,000 Christmas dinners to seniors and homebound residents on Dec 24, 2026: volunteers began preparations at 9:30 a.m., forty kitchen volunteers packed the dinner boxes at the Divisional Headquarters at 3637 Broadway, distribution ran 11 a.m. to 12:30 p.m., and more than sixty volunteer drivers made the deliveries (KCTV5, via We Are Kansas City, Dec 24, 2026). The Kansas City Public Library announced all library locations closed Thursday, December 24, and Friday, December 25, for Christmas, pointing readers to its always-open Digital Branch for eBooks, audiobooks and movies.'],
    fictionalized: 'No real person, recipient, volunteer, or case is depicted or named. The route keeper, the doorstep households, and the five stops are fictional; only the civic situation — a thousand dinners moving through a cold city on the same two days every library door is locked — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey at 10th and Baltimore: lay a thousand fictional doors against the real grid and mark which public doors are dark tonight, starting with the closed Central Library.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the Waldo leg: hold each doorstep calm and defense-only while a box changes hands, hands visible, voice low, never a hand on a door that was not opened from inside.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full-corridor walk to 75th and Wornall: on-foot legs drain slower while the keeper stays honest past the hour the last driver went home.' },
    raider: { name: 'Raider', cityUse: 'Ledge check over Westport and Broadway plus relic lore: this crossing carried streetcars, saloons and parade routes for a century, and its old waiting corners still show where Kansas City once gathered out of the cold.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Loading-gate ironwork at 37th and Broadway: free an iced gate by hand, link by link, so the kitchen line behind it does not stop.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Steam read at the headquarters door: tell a working kitchen from a dark building by the heat lift off the vents, the way a thermal is read off a ridge.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–11.
const P = {
  baltimore10th: { lat: 39.102600, lon: -94.584800, label: 'W 10th St & Baltimore Ave' },
  broadway37th: { lat: 39.056800, lon: -94.591200, label: 'Broadway Blvd & W 37th St' },
  broadwayWestport: { lat: 39.052000, lon: -94.591500, label: 'Broadway Blvd & Westport Rd' },
  main63rd: { lat: 39.016000, lon: -94.585900, label: 'Main St & E 63rd St' },
  wornall75th: { lat: 39.011500, lon: -94.595000, label: 'Wornall Rd & E 75th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep012-thousandth-door',
  name: 'EP 12 · THE THOUSANDTH DOOR',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'On Christmas Eve the city locks its reading rooms and lights ' +
    'one kitchen. Every library in Kansas City is closed for two ' +
    'days, and out of a headquarters on Broadway a thousand dinners ' +
    'are moving to seniors and homebound neighbors who cannot come ' +
    'to the food. Start at the closed Central Library, read the ' +
    'steam at 37th and Broadway, cross Westport, walk the long ' +
    'south leg to 63rd, and finish at 75th and Wornall — before ' +
    'the twelfth line adds one more door to the bottom of the list.',
  steps: Object.freeze([
    { type: 'reach', ...P.baltimore10th, say: '10th and Baltimore, the Central Library, locked for Christmas Eve and Christmas Day both. You log it honestly: a dark door, counted once, no blame in the entry. Only the Digital Branch is up tonight, and a screen is not a warm room. The route starts where the city stopped answering in person.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.broadway37th, say: '37th and Broadway, the headquarters kitchen. Read the block the way you would read a ridge: steam off the vents means a working kitchen, and forty hands inside are packing boxes against a clock. An iced loading gate has stuck half-open — up the ironwork by hand and work it true, link by link, so the line behind it does not stop.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.broadwayWestport, say: 'Broadway and Westport Road. Ledge pass above the crossing, eyes over the corridor, and the relic lore comes with the height: streetcars, saloons and parade routes ran through here for a century, and the old waiting corners still show where Kansas City gathered out of the cold. From up here you count headlights — every one a driver carrying dinners south.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.main63rd, say: '63rd and Main, deep into the south leg. Night-patrol stance at each fictional doorstep, defense only, hands visible and voice low. A box changes hands only through a door opened from the inside. Nobody on this route gets hurried, questioned, or left standing in the cold for the look of a finished list.', skill: 'blade', xp: 40 },
    { type: 'reach', ...P.wornall75th, say: '75th and Wornall, Waldo, the last door of the count and the longest walk of the night, past the hour the drivers went home. You call the route in — doors counted honestly, the dark libraries logged without blame, the lit kitchen logged twice. In the margin, the twelfth line stays a delivery list with no address written where a thank-you should be. Tonight, a thousand doors knocked and answered is the win. You do not write an address in it.', skill: 'endurance', xp: 40 },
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
