/**
 * TRUTH AVE — KANSAS CITY · EPISODE 2: THE CLOSED LOOP
 * Darkness Level 2
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news release,
 * Nov 30, 2026 — "Roy Blunt Luminary Park Construction Begins December 2, 2026"
 * (kcmo.gov): I-670 closed in both directions from I-35 to U.S. 71 through
 * September 2028 for Phase One of the park-over-the-highway project; Truman Road
 * closed Broadway Blvd to Baltimore Ave; intermittent downtown street closures.
 * All characters, the courier, the detour signs that move, and the Ledger
 * pressure under the closed loop are fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on the closed highway's sign trusses and detour scaffolds
 *  - aero       Aero-Thermal Flight   -> Downtown canyon updrafts between the towers over the loop
 *  - endurance  High-Altitude Endurance -> Long detour stamina on foot when the car cannot pass
 *  - pathfinder Pathfinder & Survey   -> Survey the true detour when signs disagree with the street
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep002-closed-loop',
  episode: 2,
  title: 'THE CLOSED LOOP',
  darknessLevel: 2,
  // Darkness 2: full night downtown, the loop is dark, detour signs lie once,
  // and the Ledger margin now writes a second line before it fades.
  darkness: Object.freeze({
    nightShare: 0.55,
    weather: 'clear, bitter, wind funnelling through the downtown canyon',
    stakes: 'Walk a fictional courier and a sealed neighbourhood archive box across a closed downtown before the last streetcar-side handoff window shuts — on foot where the loop is closed.',
    paranormal: 'Ledger pressure: under the dark I-670 deck, breath-fog spells two margin lines now — a street name, and underneath it, a name that is not a street.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news release, Nov 30, 2026',
    stories: ['Roy Blunt Luminary Park Construction Begins December 2, 2026 — I-670 closed I-35 to U.S. 71 through September 2028; Truman Road closed Broadway Blvd to Baltimore Ave'],
    fictionalized: 'No real person is depicted. The courier, the archive box, and the moving detour signs are invented; only the civic situation — a multi-year closure of the south downtown loop for a park-over-highway build, with Truman Road shut alongside — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'crag', 'aero']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Surveyor flare reveals the true detour when a moved sign points down a closed street; +XP on each verified beacon.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Truss and scaffold ironwork: climb the detour scaffold at Truman & Broadway to read the real closure map bolted above street level.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Downtown canyon updraft: a short paraglider hop from the Union Station side over the dark deck, landing on Main — thermals off the towers, not the mountain.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'Long-detour stamina: the on-foot legs between River Market and Westport drain slower (introduced as a passive this episode).' },
    raider: { name: 'Raider', cityUse: 'Rooftop lore at the River Market: a relic note on the old market sheds (lore only this episode).' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance if a Sentinel waits at Troost & Linwood (defense only, winnable without fighting).' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episode 1.
const P = {
  riverMarket: { lat: 39.108543, lon: -94.581668, label: 'River Market · E 5th St & Walnut St' },
  trumanBroadway: { lat: 39.096000, lon: -94.587500, label: 'Truman Rd & Broadway Blvd' },
  unionStation: { lat: 39.084027, lon: -94.584110, label: 'Main St & Pershing Rd · Union Station' },
  westport: { lat: 39.052600, lon: -94.590800, label: 'Westport Rd & Broadway Blvd' },
  troostLinwood: { lat: 39.068670, lon: -94.571420, label: 'Troost Ave & E Linwood Blvd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep002-closed-loop',
  name: 'EP 2 · THE CLOSED LOOP',
  rank: 0,
  time: 480,
  pay: 220, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 95,
  brief:
    'The south loop went dark on December 2 and stays dark for years while a park ' +
    'is built over the highway. Truman Road is closed, the detour signs have started ' +
    'disagreeing with the streets, and one of them was moved by hand in the night. ' +
    'Start at the River Market, read the real closure map above Truman & Broadway, ' +
    'ride the canyon wind over the closed deck at Union Station, and get the archive ' +
    'box to the handoff at Troost & Linwood — before whatever is writing under the ' +
    'street names finishes its second line.',
  steps: Object.freeze([
    { type: 'reach', ...P.riverMarket, say: 'Market sheds, pre-dawn dark. A relic note: this ground fed a city before there were highways.', skill: 'raider', xp: 20 },
    { type: 'reach', ...P.trumanBroadway, say: 'The street-level sign lies. The map bolted to the scaffold does not. Climb and read it.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.unionStation, say: 'Surveyor flare up: the true detour glows green for nine seconds. Memorise it.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.westport, say: 'Canyon updraft off the towers — a short hop over the dark deck, down clean on the Westport side.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.troostLinwood, say: 'Handoff made on Truth Ave itself. Under the fog on the sign, the second line is still there. It is not a street name.' },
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
