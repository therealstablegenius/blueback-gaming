/**
 * TRUTH AVE — KANSAS CITY · EPISODE 1: THE LAST INTAKE
 * Darkness Level 1
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news releases,
 * Dec 15, 2026 — "Kansas City is Prepared for Winter Weather" and
 * "2026 Cold-Weather Shelter Activation" (kcmo.gov / Zero KC Extreme Weather Plan):
 * 498 low-barrier beds, intake at 2 / 4 / 6 / 8 p.m., coldest morning of the season.
 * All characters, the van, and the Ledger cold are fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Rooftop & ledge ironwork: fire escapes, loading docks
 *  - aero       Aero-Thermal Flight   -> Bridge / overpass updrafts and paraglider drops
 *  - endurance  High-Altitude Endurance -> Cold endurance: stamina drains slower in the freeze
 *  - pathfinder Pathfinder & Survey   -> Surveyor flare: reveals the warm route / next beacon
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep001-last-intake',
  episode: 1,
  title: 'THE LAST INTAKE',
  darknessLevel: 1,
  // Darkness 1: mostly dusk, first freeze, Ledger ink only at the edges.
  darkness: Object.freeze({
    nightShare: 0.35,
    weather: 'first-freeze, light snow, wind off the Missouri',
    stakes: 'Get three fictional neighbours to warmth before the 8 p.m. last intake.',
    paranormal: 'Ledger cold: breath-fog spells a margin note that fades before it can be read.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news releases, Dec 15, 2026',
    stories: ['Kansas City is Prepared for Winter Weather', '2026 Cold-Weather Shelter Activation / Zero KC Extreme Weather Plan'],
    fictionalized: 'No real person is depicted. The shelter run, driver, and passengers are invented; only the civic situation — expanded cold-weather beds and timed intakes on the coldest morning — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'endurance', 'raider']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Surveyor flare lights the warm route between intakes; +XP on each beacon found.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'Cold endurance: stamina drain in the freeze is reduced while on foot between stops.' },
    raider: { name: 'Raider', cityUse: 'Rooftop/ledge shortcut over the E 31st St loading docks; unlocks a KC history relic note at 18th & Vine.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Fire-escape and dock ironwork grip (introduced, not required this episode).' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Updraft lore only this episode — no flight segment at Darkness 1.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance if a Sentinel blocks Virginia Ave (defense only, winnable without fighting).' },
  }),
});

// Real Kansas City points (lat/lon). Existing-game points reused where they exist
// in prospect-core.js (vine, indep); new points follow the same pattern.
const P = {
  vine:       { lat: 39.091232, lon: -94.563359, label: '18th & Vine' },
  prospect31: { lat: 39.069866, lon: -94.552845, label: 'Prospect Ave & E 31st St' },
  virginia:   { lat: 39.106867, lon: -94.565878, label: 'Independence Ave & Virginia Ave' },
  meyer:      { lat: 39.007413, lon: -94.556416, label: 'Prospect Ave & E Meyer Blvd' },
  indep:      { lat: 39.106769, lon: -94.563426, label: 'Independence Ave & The Paseo' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep001-last-intake',
  name: 'EP 1 · THE LAST INTAKE',
  rank: 0,
  time: 420,
  pay: 180, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 80,
  brief:
    'Coldest night of the season. The city has opened every cold-weather bed it has, ' +
    'but the last intake is at 8 p.m. and the van is running late. Start at 18th & Vine, ' +
    'pick up neighbours waiting at Prospect & 31st and on Independence Ave, and make the ' +
    'final intake on Meyer Blvd before the doors close — while a cold that is not weather ' +
    'starts writing in the margins of the street signs.',
  steps: Object.freeze([
    { type: 'reach', ...P.vine, say: 'The van is warm. The night is not. Roll.' },
    { type: 'reach', ...P.prospect31, say: 'One aboard, wrapped in every blanket the van has.', skill: 'pathfinder', xp: 30 },
    { type: 'reach', ...P.virginia, say: 'Two aboard. The fog on the sign reads like ink — then it is just fog.', skill: 'endurance', xp: 30 },
    { type: 'reach', ...P.indep, say: 'A relic note under the Paseo sign: this corner has sheltered people before.', skill: 'raider', xp: 30 },
    { type: 'reach', ...P.meyer, say: 'Last intake. Doors open, lights on, everybody in.' },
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
