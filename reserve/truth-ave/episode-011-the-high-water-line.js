/**
 * TRUTH AVE, KANSAS CITY · EPISODE 11: THE HIGH-WATER LINE
 * Darkness Level 11. RESERVE: not released, not on the site.
 *
 * Place: the West Bottoms. Union Avenue, St. Louis Avenue, West 12th Street and Genessee Street.
 *   Every point is a shared corner in maps/streets/kc-west-bottoms.json, © OpenStreetMap contributors (ODbL 1.0).
 *
 * History (true, no news hook):
 *  - The Kansas River broke its banks on May 30, 1903. Sixteen of the seventeen bridges over it here were destroyed.
 *    Kansas City Public Library, "Devastation and Controversy: A History of Floods in the West Bottoms"
 *    https://kcpl.i8.dgicloud.com/blog/devastation-and-controversy-history-floods-west-bottoms
 *  - Union Depot stood at 1104 Union Avenue from 1878. The 1903 flood stood six feet, seven inches deep inside it. It was
 *    torn down in 1915, after Union Station opened. https://theclio.com/entry/158352
 *  - The water came again in July 1951. More than 5,000 head of livestock drowned in the stockyards.
 *    Kansas City Public Library, https://kclibrary.org/blog/rivers-rise-kcq-examines-1951-flood
 *  - The Livestock Exchange Building still has a plaque at the 1951 high-water mark. It is on the second floor.
 *    KCUR, https://www.kcur.org/history/2026-07-13/75-years-ago-kansas-city-1951-black-friday-flood-changed-city-forever-west-bottoms-kaw-river
 * Fiction: the gauge route, the wet marks, the siren, the voice on the stairs and the Ledger. No real person is named or portrayed.
 *
 * New rule: the job turns on you in the middle. Reading the third gauge sets off a dead flood siren, two stars come to the noise,
 * and the last two gauges can't be read until you've lost them. It's the first episode with heat in it, and the clock is a minute shorter than episode 10's.
 *
 * Pattern: prospect-core.js STREET_JOBS. Steps are reach / heat / lose. Play credits only.
 */
export const EPISODE = Object.freeze({
  id: 'ep011-high-water-line',
  episode: 11,
  title: 'THE HIGH-WATER LINE',
  darknessLevel: 11,
  darkness: Object.freeze({
    nightShare: 0.98,
    weather: 'dry and dead still, no rain in a week, and every brick wall below the bluff is wet to the same height',
    stakes: 'Read five flood gauges in the West Bottoms before the water that isn\u2019t there finishes rising. It was over the depot benches in 1903. It was on the second floor in 1951. Tonight it is keeping count of who is still downstairs.',
    paranormal: 'Ledger pressure: eleven lines now. The eleventh is not written in the margin. It is a level line, wet, at the height of your mouth, on every wall you pass.',
  }),
  history: Object.freeze({
    sources: Object.freeze([
      'https://kcpl.i8.dgicloud.com/blog/devastation-and-controversy-history-floods-west-bottoms',
      'https://theclio.com/entry/158352',
      'https://kclibrary.org/blog/rivers-rise-kcq-examines-1951-flood',
      'https://www.kcur.org/history/2026-07-13/75-years-ago-kansas-city-1951-black-friday-flood-changed-city-forever-west-bottoms-kaw-river',
    ]),
    facts: Object.freeze([
      'The Kansas River broke its banks on May 30, 1903, and sixteen of its seventeen bridges here were destroyed.',
      'The 1903 flood stood six feet, seven inches deep inside Union Depot, at 1104 Union Avenue.',
      'More than 5,000 head of livestock drowned in the stockyards in July 1951.',
      'A plaque marks the 1951 high-water line on the second floor of the Livestock Exchange Building.',
    ]),
    fictionalized: 'No real person is depicted. The gauge route, the wet marks, the siren and the voice on the stairs are invented. The two floods, the depot and the plaque are real.',
  }),
  map: Object.freeze({ file: 'maps/streets/kc-west-bottoms.json', credit: '© OpenStreetMap contributors', license: 'ODbL 1.0' }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'crag', 'aero', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Union Avenue: take the first level where the depot stood, and carry it down the street by eye.' },
    raider: { name: 'Raider', cityUse: 'St. Louis Avenue: read the old flood stones under the new brick.' },
    crag: { name: 'Crag & Ironcraft', cityUse: '12th and Liberty: climb the gauge post by its iron rungs, and get down fast.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: '12th and Genessee: read the cold air that comes ahead of moving water.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: '14th and Genessee: hold one breath longer than the stairs are deep.' },
    blade: { name: 'Blade', cityUse: 'Not drawn tonight. There is nothing down here a blade would stop.' },
  }),
});

// Real corners, longitude and latitude straight from the map file. None is in Episodes 1 to 10.
const P = {
  unionSantaFe: { lat: 39.102419, lon: -94.5982, label: 'Union Ave & Santa Fe St' },
  stLouisMulberry: { lat: 39.103362, lon: -94.599753, label: 'St Louis Ave & Mulberry St' },
  liberty12: { lat: 39.100827, lon: -94.602425, label: 'W 12th St & Liberty St' },
  genessee12: { lat: 39.099816, lon: -94.604695, label: 'W 12th St & Genessee St' },
  genessee14: { lat: 39.097956, lon: -94.604808, label: 'Genessee St & W 14th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep011-high-water-line',
  name: 'EP 11 · THE HIGH-WATER LINE',
  rank: 0,
  time: 540,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: 'It hasn\u2019t rained in a week, and the walls in the West Bottoms are wet. Same height, every wall, both sides of the street. Somebody has to read the five old flood gauges tonight, from Union Avenue to Genessee. The man who used to do it left you his flashlight and one piece of advice. If you hear the siren, don\u2019t be standing next to it.',
  steps: Object.freeze([
    { type: 'reach', ...P.unionSantaFe, say: 'Union and Santa Fe. The old depot stood on this avenue, and in nineteen oh three the river stood in the depot, six feet, seven inches deep. You put your light on the wall. There\u2019s a line across the brick, a little over your knee. You wipe it with your sleeve. It isn\u2019t old. It\u2019s still running.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.stLouisMulberry, say: 'St. Louis and Mulberry. The line\u2019s at your belt now, and the street didn\u2019t go down any. The river took sixteen bridges out of seventeen that spring. There\u2019s a doorway here bricked up to the lintel, and behind the brick, real polite, somebody is knocking. Low down. About where a hand would be, if they were floating.', skill: 'raider', xp: 40 },
    { type: 'reach', ...P.liberty12, say: 'Twelfth and Liberty. You climb the post to read the gauge, and the needle\u2019s moving. It goes past nineteen oh three. It goes past nineteen fifty-one. Then the siren over your head starts up. That siren hasn\u2019t had a wire on it in years. You can see the end of the wire. Get down. Everybody with a badge heard that.', skill: 'crag', xp: 45 },
    { type: 'heat', stars: 2 },
    { type: 'lose' },
    { type: 'reach', ...P.genessee12, say: 'Twelfth and Genessee. You lost them. You lost everybody. No trucks, no trains, no dogs. Then the cold comes down the street ahead of something big, the way it does before a wave. And under it you can hear cattle. More than five thousand head drowned down here in July of fifty-one. They\u2019re not screaming. They\u2019re just walking, all together, toward you.', skill: 'aero', xp: 45 },
    { type: 'reach', ...P.genessee14, say: 'Fourteenth and Genessee. Two blocks down there\u2019s a plaque for the high-water mark, and it\u2019s on the second floor. You write the last number in the book. The line on the wall is even with your mouth. So you hold your breath, and you hear it. All up and down the street, in the dark, everybody else down here is holding theirs. They have been for a long time.', skill: 'endurance', xp: 50 },
  ]),
});

/** Register this episode in a mission list without touching existing jobs. Returns a new array. */
export function registerEpisode(missionList) {
  const list = Array.isArray(missionList) ? missionList.slice() : [];
  if (!list.some((j) => j && j.id === EPISODE_JOB.id)) list.push(EPISODE_JOB);
  return list;
}
/** XP awards for this episode, in the MandingoPlayerSkills.awardXP shape. */
export function episodeSkillAwards() { return EPISODE_JOB.steps.filter((s) => s.skill).map((s) => ({ branch: s.skill, xp: s.xp })); }
/** Everything the narrator reads: the brief, then each stop. */
export const LINES = Object.freeze([EPISODE_JOB.brief, ...EPISODE_JOB.steps.filter((s) => s.say).map((s) => s.say)]);
export default EPISODE;
