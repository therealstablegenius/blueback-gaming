/**
 * TRUTH AVE, KANSAS CITY · EPISODE 12: THE LAST WAGON
 * Darkness Level 12. RESERVE: not released, not on the site.
 *
 * Place: Westport. Westport Road from Pennsylvania Avenue west to Holly Street, then back by West 43rd Street and Archibald Avenue.
 *   Every point is a shared corner in maps/streets/kc-westport.json, © OpenStreetMap contributors (ODbL 1.0).
 *
 * History (true, no news hook):
 *  - The building at Westport Road and Pennsylvania Avenue was finished in 1850, and was an outfitting store for wagon trains.
 *    Historical marker, 500 Westport Road: https://www.hmdb.org/m.asp?m=20921
 *    Kansas City Public Library, on the same store: https://kcpl.i8.dgicloud.com/node/72247
 *  - Westport was a starting point for the Santa Fe, Oregon and California trails.
 *    Flatland, https://flatlandkc.org/news-issues/westport-history-wagon-trails/
 *  - The railroad, after the Civil War ended in 1865, finished Westport's boom. https://theclio.com/tour/2877/34
 * Fiction: the wagon, everybody in it, the chalk list and the stone at Holly Street. No real person is named or portrayed, and nothing here
 *   says that anything happened in the building or to anyone who left from it.
 *
 * New rule: you run it hot. What's behind you can't stand a siren, so you pull two stars at the second stop and keep them. The third and fourth
 * stops are made with KCPD on you, and you only lose them on the way to the last. The clock is half a minute shorter than episode 11's.
 *
 * Pattern: prospect-core.js STREET_JOBS. Steps are reach / heat / lose. Play credits only.
 */
export const EPISODE = Object.freeze({
  id: 'ep012-last-wagon',
  episode: 12,
  title: 'THE LAST WAGON',
  darknessLevel: 12,
  darkness: Object.freeze({
    nightShare: 0.98,
    weather: 'clear and cold, with trail dust hanging in the streetlights and no wind to bring it',
    stakes: 'There is a wagon in Westport with nothing pulling it, and one space left on the bench. It stops for anybody who is alone and quiet. Lead it out of town with the law behind you, and come back without it.',
    paranormal: 'Ledger pressure: twelve lines now. The twelfth is an outfitter\u2019s list. Flour, rope, bacon, and one more, and the one more has your plate number next to it.',
  }),
  history: Object.freeze({
    sources: Object.freeze([
      'https://www.hmdb.org/m.asp?m=20921',
      'https://kcpl.i8.dgicloud.com/node/72247',
      'https://flatlandkc.org/news-issues/westport-history-wagon-trails/',
      'https://theclio.com/tour/2877/34',
    ]),
    facts: Object.freeze([
      'The building at Westport Road and Pennsylvania Avenue was finished in 1850 and outfitted wagon trains.',
      'Westport was a starting point for the Santa Fe, Oregon and California trails.',
      'After the Civil War the railroad ended Westport\u2019s boom.',
    ]),
    fictionalized: 'No real person is depicted. The wagon, its riders, the chalk list and the stone are invented. The store, the trails and the railroad are real.',
  }),
  map: Object.freeze({ file: 'maps/streets/kc-westport.json', credit: '© OpenStreetMap contributors', license: 'ODbL 1.0' }),
  skillsExercised: Object.freeze(['pathfinder', 'blade', 'raider', 'aero', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Westport and Pennsylvania: find the old road under the new one, and see which way it leaves town.' },
    blade: { name: 'Blade', cityUse: 'Westport and Clark: feel something watching from behind, and don\u2019t let it see that you know.' },
    raider: { name: 'Raider', cityUse: 'Westport and Holly: read a stone that isn\u2019t here in the daytime.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: '43rd and Madison: hold a fast line with company behind you.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'Archibald and Pennsylvania: sit still in the quiet, and count the seats.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Not used tonight. There is nothing to climb but the wagon step.' },
  }),
});

// Real corners, longitude and latitude straight from the map file. None is in Episodes 1 to 11.
const P = {
  westportPenn: { lat: 39.052857, lon: -94.591461, label: 'Westport Rd & Pennsylvania Ave' },
  westportClark: { lat: 39.051274, lon: -94.595473, label: 'Westport Rd & Clark Ave' },
  westportHolly: { lat: 39.049913, lon: -94.60044, label: 'Westport Rd & Holly St' },
  madison43: { lat: 39.049649, lon: -94.597001, label: 'W 43rd St & Madison Ave' },
  archibaldPenn: { lat: 39.051994, lon: -94.59078, label: 'Archibald Ave & Pennsylvania Ave' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep012-last-wagon',
  name: 'EP 12 · THE LAST WAGON',
  rank: 0,
  time: 510,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: 'There\u2019s a covered wagon in Westport tonight, and nothing\u2019s pulling it. It rolls up behind whoever\u2019s alone, and it stops, and it waits for them to climb in. Three people have told me about it. A fourth one was going to. It can\u2019t stand a siren. So here\u2019s the job, and you won\u2019t like it. Get the police behind you, keep them there, and lead that thing out of town.',
  steps: Object.freeze([
    { type: 'reach', ...P.westportPenn, say: 'Westport and Pennsylvania. That corner building was finished in eighteen fifty. It sold the wagon trains whatever they\u2019d need between here and the far end. Tonight somebody\u2019s chalked a list on the brick. Flour. Rope. Bacon. One more. That\u2019s all it says on the last line, one more. Then you see there\u2019s something written after it, small. It\u2019s your plate number.', skill: 'pathfinder', xp: 40 },
    { type: 'reach', ...P.westportClark, say: 'Westport and Clark. It\u2019s in your mirror. Canvas top, four wheels, no mules. The tongue\u2019s dragging on the pavement and throwing sparks. You stop. It stops. The canvas opens up in front, nice and easy, like somebody holding a door for you. Do something loud. Do it now. Make somebody call it in.', skill: 'blade', xp: 45 },
    { type: 'heat', stars: 2 },
    { type: 'reach', ...P.westportHolly, say: 'Westport and Holly. The law\u2019s behind you and the wagon\u2019s behind them, hanging back. It hates that siren. Good. Don\u2019t lose them yet. There\u2019s a stone on this corner that isn\u2019t here in the daytime. It says, this is as far as they would walk with us. It\u2019s cut fresh. There\u2019s still dust in the letters. And under that, there\u2019s room left for a name.', skill: 'raider', xp: 45 },
    { type: 'reach', ...P.madison43, say: 'Forty-third and Madison. You can see inside it now, when the blue light goes across the canvas. Two long benches. Folks sitting up straight with their hats in their laps, and one space left in the middle. They look up at the siren the way you\u2019d look up at rain. They can wait. When it quits, they\u2019re coming. So lose the law fast, and get back to where there\u2019s people.', skill: 'aero', xp: 50 },
    { type: 'lose' },
    { type: 'reach', ...P.archibaldPenn, say: 'Archibald and Pennsylvania. It\u2019s quiet, and the mirror\u2019s empty. The railroad put those wagons out of business after the war. There hasn\u2019t been one through here in a hundred and fifty years. You tell yourself that. Then you see the dust. It\u2019s all over the seat next to you, thick as flour, except for one clean place. It\u2019s about as wide as somebody sitting down. And it\u2019s still warm.', skill: 'endurance', xp: 55 },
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
