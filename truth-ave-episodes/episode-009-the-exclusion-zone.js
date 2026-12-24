/**
 * TRUTH AVE — KANSAS CITY · EPISODE 9: THE EXCLUSION ZONE
 * Darkness Level 9
 *
 * Inspired by (fictionalized, no real persons): KCTV5 / KCFD reporting,
 * Dec 22, 2026 — a vacant two-story home under construction in the
 * 2000 block of Olive Street collapsed just before 3 a.m. on Tuesday,
 * Dec 22, part of its roof landing in the roadway; initial indications
 * suggested wind, with south winds gusting up to 40 mph beforehand,
 * official cause not yet confirmed; firefighters closed 20th Street
 * between Olive and Park while crews cleared debris, established an
 * exclusion zone for structural instability, deployed a drone to
 * assess damage and search the area, and requested Dangerous
 * Buildings, City Planning and Public Works to evaluate; no injuries
 * were reported. All characters, the night inspector, the taped
 * perimeter, and the Ledger pressure over the 20th Street corridor
 * are fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on fallen framing and brace timbers
 *  - aero       Aero-Thermal Flight   -> Reading the 40 mph gust corridor that took the roof
 *  - endurance  High-Altitude Endurance -> The pre-dawn exclusion-zone watch on foot
 *  - pathfinder Pathfinder & Survey   -> Surveying the closed blocks against the real map
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep009-exclusion-zone',
  episode: 9,
  title: 'THE EXCLUSION ZONE',
  darknessLevel: 9,
  darkness: Object.freeze({
    nightShare: 0.97,
    weather: 'pre-dawn stillness after a night of 40 mph south gusts, dust and splintered framing hanging in the air over 20th Street, debris cooling in the roadway, tape snapping in a wind that has already done its work',
    stakes: 'Walk a fictional night inspector\u2019s exclusion-zone route along 20th Street from Troost to Olive before dawn: tape every unstable corner, log every shifted frame, and keep the closed blocks between Olive and Park empty until Dangerous Buildings can evaluate \u2014 because what fell once in the dark can settle, shift, and fall again.',
    paranormal: 'Ledger pressure: nine lines now. The ninth is not written in frost or chalk \u2014 it is written in the fallen framing itself, joists settled into the shape of a signature no builder drew, over a street the route card insists was never built on.',
  }),
  newsHook: Object.freeze({
    source: 'KCTV5 / Kansas City Fire Department reporting, Dec 22, 2026 \u2014 vacant home under construction collapses on Olive Street (also reported by KMBC and FOX4 Kansas City)',
    stories: ['Vacant two-story home under construction in the 2000 block of Olive Street collapsed just before 3 a.m. Tuesday, Dec 22, 2026, part of roof in roadway; wind believed a factor, gusts up to 40 mph, cause unconfirmed; 20th Street closed between Olive and Park for debris clearing; exclusion zone established, drone deployed to assess and search; Dangerous Buildings, City Planning and Public Works requested; no injuries reported'],
    fictionalized: 'No real person is depicted. The night inspector, the taped perimeter, and the five stops are invented; only the civic situation \u2014 a vacant frame house brought down in the night wind and a street held closed until it can be judged safe \u2014 is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['raider', 'crag', 'aero']),
  skills: Object.freeze({
    raider: { name: 'Raider', cityUse: 'Ledge pass over the Troost end of the closure plus relic lore: this corridor stood long before the frame house \u2014 the route card keeps an older column for the homes that held through every wind since.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Framing ironwork at The Paseo: brace a shifted stud wall by hand, link by link, so the tape line holds a true edge.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Gust-corridor read at Prospect: trace the south-wind shear that took the roof, the way a thermal is read off a ridge.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Closure survey at Park: read the taped blocks against the real map before the morning crews reopen anything.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The pre-dawn watch on foot down to Olive: on-foot legs drain slower while the dust settles and the temperature drops.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance inside the zone: keep curious feet outside the tape and the work calm, defense only, winnable without fighting.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–8.
const P = {
  troost20th: { lat: 39.091600, lon: -94.571500, label: 'Troost Ave & E 20th St' },
  paseo20th: { lat: 39.091600, lon: -94.565500, label: 'The Paseo & E 20th St' },
  prospect20th: { lat: 39.091600, lon: -94.554500, label: 'Prospect Ave & E 20th St' },
  park20th: { lat: 39.091600, lon: -94.542800, label: 'Park Ave & E 20th St' },
  olive20th: { lat: 39.091600, lon: -94.546500, label: 'Olive St & E 20th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep009-exclusion-zone',
  name: 'EP 9 · THE EXCLUSION ZONE',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'It fell just before three in the morning, when nobody was inside ' +
    'to hear it go. A vacant frame house on Olive, roof in the roadway, ' +
    '20th Street closed from Olive to Park, and one inspector\u2019s ' +
    'perimeter route never got walked. Start at Troost and 20th, tape ' +
    'The Paseo, read the gust corridor at Prospect, survey the closure ' +
    'at Park, and finish at Olive \u2014 before the ninth line in the ' +
    'margin finishes settling into the fallen frame.',
  steps: Object.freeze([
    { type: 'reach', ...P.troost20th, say: 'Troost and 20th, the open end of the closure. Ledge pass along the corridor\u2019s last standing eaves and down to the tape: the route card\u2019s older column names homes on this street that held through every wind since before the frame house was drawn. You tie off the first corner: ZONE CLOSED, in letters big enough for a headlight.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.paseo20th, say: 'The Paseo and 20th. A stud wall at the tape line has shifted since the crews pulled back, leaning into the sidewalk. Up the framing, brace it by hand, link by link, until the tape holds a true edge again. Under your glove, the timber is still ticking as it settles.', skill: 'crag', xp: 40 },
    { type: 'reach', ...P.prospect20th, say: 'Prospect and 20th, mid-corridor. Read the wind the way you would read a thermal off a ridge: south gusts funnelled between the standing houses, lifted at the unfinished roof, and let go all at once. You log the shear line on the route card. Behind you, the tape snaps \u2014 though the air has gone still.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.park20th, say: 'Park and 20th, the far end of the closure. Survey the taped blocks against the real map: five stops, two closed streets, and a morning decision \u2014 reopen or hold \u2014 that only works if tonight\u2019s measurements are honest. The drone\u2019s search found nobody. Your count agrees. You write it down twice.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.olive20th, say: 'Olive and 20th. The long watch ends at the fallen frame itself, kept at tape distance, defense only, nobody inside the zone but the dust. You call the route in: perimeter true, blocks empty, evaluation left to daylight. In the settled joists, the ninth line holds its shape \u2014 a signature no builder drew. You do not step inside to read it closer.', skill: 'endurance', xp: 40 },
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
