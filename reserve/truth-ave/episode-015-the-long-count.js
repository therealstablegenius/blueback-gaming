/**
 * TRUTH AVE, KANSAS CITY · EPISODE 15: THE LONG COUNT
 * Darkness Level 15. RESERVE: not released, not on the site.
 *
 * Place: the four streets around the old ballpark at 22nd and Brooklyn. East 21st Street and Woodland, over to Garfield Avenue, down to
 *   East 22nd Street, along it to Brooklyn Avenue, and up to East 21st. Every point is a shared corner in
 *   maps/streets/kc-18th-and-vine.json, © OpenStreetMap contributors (ODbL 1.0).
 *
 * History (true, no news hook, read 2026-12-26):
 *  - The ballpark opened July 3, 1923, on what was once a swimming hole, a frog pond and an ash heap. Home plate was near 22nd and Brooklyn.
 *    It was torn down in 1976, and there is a community garden on the site. https://sabr.org/bioproj/park/ruppert-stadium-kansas-city/
 *  - It stood between 21st, 22nd, Brooklyn and Euclid. The home team there in the 1960s had a mechanical rabbit that rose out of the ground
 *    behind home plate with a basket of fresh baseballs for the umpire. https://theclio.com/entry/5886
 *  - It was made in 1961 by an elevator company. Its eyes flashed while the organ played. When foundations are dug there now, pieces of
 *    concrete, seats and signs still come up. Kansas City Public Library,
 *    https://kclibrary.org/blog/kansas-city-%E2%80%99s-had-plenty-pizzazz-and-some-hare-raising-adventures
 *  - The last football game there was on Christmas Day, 1971, and it went to a second overtime.
 *    https://www.chiefs.com/news/a-christmas-story-remembering-the-final-game-at-municipal-stadium
 * Fiction: the game that is still going, the count, the thing that comes up out of the ground and everything in its basket. The rabbit in the
 *   story is not the real one, which went to California with its team. No real player, umpire, owner, team or neighbor is named or portrayed.
 *
 * New rule: the count only goes up. One star after the first stop, two after the second, three after the third, and the job never gives you a
 * stop to shake them in between. You get one chance, after the fourth, to lose all three. The clock is half a minute shorter than episode 14's.
 *
 * Pattern: prospect-core.js STREET_JOBS. Steps are reach / heat / lose. Play credits only.
 */
export const EPISODE = Object.freeze({
  id: 'ep015-long-count',
  episode: 15,
  title: 'THE LONG COUNT',
  darknessLevel: 15,
  darkness: Object.freeze({
    nightShare: 1,
    weather: 'cold and clear, with stadium light on the bottoms of the clouds and no stadium',
    stakes: 'They tore the ballpark down in 1976, and nobody ever called the last man out. The game’s been going ever since. Tonight you’re up. You get three strikes, and whatever’s under home plate is keeping the count.',
    paranormal: 'Ledger pressure: fifteen lines now. The fifteenth is a box score. It has your name, no hits, and a number under Left On that keeps going up while you look at it.',
  }),
  history: Object.freeze({
    sources: Object.freeze([
      'https://sabr.org/bioproj/park/ruppert-stadium-kansas-city/',
      'https://theclio.com/entry/5886',
      'https://kclibrary.org/blog/kansas-city-%E2%80%99s-had-plenty-pizzazz-and-some-hare-raising-adventures',
      'https://www.chiefs.com/news/a-christmas-story-remembering-the-final-game-at-municipal-stadium',
    ]),
    facts: Object.freeze([
      'The ballpark at 22nd and Brooklyn opened in 1923, on what was once a swimming hole, a frog pond and an ash heap.',
      'In the 1960s a mechanical rabbit rose out of the ground behind home plate there, with a basket of fresh baseballs for the umpire.',
      'The last football game there was on Christmas Day, 1971, and it went to a second overtime.',
      'The ballpark was torn down in 1976. A community garden is there now.',
    ]),
    fictionalized: 'No real player, umpire, team or neighbor is depicted. The game that never ended, the count and what comes up out of the ground are invented. The ballpark, the pond, the rabbit and the garden are real.',
  }),
  map: Object.freeze({ file: 'maps/streets/kc-18th-and-vine.json', credit: '© OpenStreetMap contributors', license: 'ODbL 1.0' }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'blade', 'aero', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: '21st and Woodland: follow a crowd you can hear and can’t see.' },
    raider: { name: 'Raider', cityUse: '21st and Garfield: read an old seat that came up out of the dirt by itself.' },
    blade: { name: 'Blade', cityUse: '22nd and Garfield: cut the basket loose, and don’t look at what’s holding it.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: '22nd and Brooklyn: get past home plate at speed, while the lights are on you.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: '21st and Brooklyn: stand in, and don’t swing.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Not used tonight. The upper deck is full. It’s been full since they tore it down.' },
  }),
});

// Real corners, longitude and latitude straight from the map file. None is in an earlier episode.
const P = {
  woodland21: { lat: 39.087069, lon: -94.561224, label: 'E 21st St & Woodland Ave' },
  garfield21: { lat: 39.086906, lon: -94.557778, label: 'E 21st St & Garfield Ave' },
  garfield22: { lat: 39.085687, lon: -94.557836, label: 'E 22nd St & Garfield Ave' },
  brooklyn22: { lat: 39.085665, lon: -94.556703, label: 'E 22nd St & Brooklyn Ave' },
  brooklyn21: { lat: 39.086887, lon: -94.556633, label: 'E 21st St & Brooklyn Ave' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep015-long-count',
  name: 'EP 15 · THE LONG COUNT',
  rank: 0,
  time: 390,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: 'There was a ballpark at Twenty-second and Brooklyn. Before that it was a frog pond, and an ash heap. In the sixties they had a mechanical rabbit that came up out of the ground behind home plate, with a basket of baseballs. They tore it all down in nineteen seventy-six. There’s a garden there now. But nobody ever called the last man out. The lights came on tonight, and somebody’s announcing your name. You get three strikes. Don’t ask me what happens after three.',
  steps: Object.freeze([
    { type: 'reach', ...P.woodland21, say: 'Twenty-first and Woodland. You can hear them from here. Thousands of them, and there isn’t a soul on the street. It’s that sound a crowd makes when they’ve all just sat down. Then a voice comes over the loudspeaker, soft, like it’s sorry to bother you, and it says who’s up. It says it right. It even gets your middle name. And everybody turns around in their seats. That’s one.', skill: 'pathfinder', xp: 45 },
    { type: 'heat', stars: 1 },
    { type: 'reach', ...P.garfield21, say: 'Twenty-first and Garfield. When folks dig a foundation around here, the old seats come up. This one came up by itself. It’s sitting on the sidewalk, wood slats, iron arms, wet dirt all over it. There’s a number on the back, and there’s a scorecard on it, folded, the way you do to save somebody’s place. It’s your place. They’ve kept score on you since you were born. It’s all errors. That’s two.', skill: 'raider', xp: 50 },
    { type: 'heat', stars: 2 },
    { type: 'reach', ...P.garfield22, say: 'Twenty-second and Garfield. The ground opens up, neat and square, like an elevator. The ears come first. That thing they had was a machine, and it went out to California years ago. This isn’t it. This is what lived in the pond. It’s holding up a basket, and it wants you to take one. They aren’t baseballs. They’re round, and they’re white, and every one of them blinks. You cut the handle. That’s three.', skill: 'blade', xp: 55 },
    { type: 'heat', stars: 3 },
    { type: 'reach', ...P.brooklyn22, say: 'Twenty-second and Brooklyn. Home plate. Go, go, don’t you stop here. The lights hit you, all of them at once, and you see the shadow of the car out in front of you on the road. And you see the shadow of the man behind the wheel. And there’s another one, standing up in back, with a mask on, bent down low, looking over your shoulder. It’s got one arm out to the side. It’s about to make the call.', skill: 'aero', xp: 60 },
    { type: 'lose' },
    { type: 'reach', ...P.brooklyn21, say: 'Twenty-first and Brooklyn. It’s just a garden. Dead vines, a hose, somebody’s glove on a stake. You made it home, and you wait for them to cheer. They don’t. You hear the seats go up, thousands of them, one row and then the next. They’re leaving. That’s what happens when it’s over. Then the lights go out, and right down by your shoe, in the dark, something pats the dirt smooth. And it says, real gentle, you’re out.', skill: 'endurance', xp: 65 },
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
