/**
 * TRUTH AVE, KANSAS CITY · EPISODE 14: THE SEVENTY-SIXTH SIGN
 * Darkness Level 14. RESERVE: not released, not on the site.
 *
 * Place: the south end of the Crossroads, around the foot of what used to be Signboard Hill. East 20th Street and Walnut, down Grand
 *   Boulevard, across East 22nd to Oak, down Gillham Road and back up East Pershing Road to Grand. Every point is a shared corner in
 *   maps/streets/kc-crossroads.json, © OpenStreetMap contributors (ODbL 1.0).
 *
 * History (true, no news hook, read 2026-12-25):
 *  - When the streets around Union Station were cut (the station was finished in 1914) a bluff was left standing on the east side of Main.
 *    Dozens of billboards went up on it and people called it Signboard Hill. https://theclio.com/entry/190276
 *  - They advertised "everything from paint, batteries, and tires to cigars and liquor".
 *    Kansas City Public Library, https://kclibrary.org/blog/kcq-taps-history-early-kansas-city-beer-garden
 *  - The Kansas City Star counted the signs in 1923. The Clio entry gives the count as 75. The library's article gives it as 77.
 *  - By 1973 some 400,000 tons of rock and shale had been hauled away to build there. (both pages)
 * Fiction: the seventy-sixth sign, the hill coming back, the pictures on the signs and whoever pastes them up. No real person, sign company,
 *   advertiser or property owner is named or portrayed, and nothing here says any of them did anything wrong.
 *
 * New rule: the sign got there first. You start the job already wanted, two stars before the first stop, and you make two stops before you
 * can shake them. Then three stars after the third stop, and those never come off: you finish the job with KCPD right behind you. The clock
 * is half a minute shorter than episode 13's.
 *
 * Pattern: prospect-core.js STREET_JOBS. Steps are reach / heat / lose. Play credits only.
 */
export const EPISODE = Object.freeze({
  id: 'ep014-seventy-sixth-sign',
  episode: 14,
  title: 'THE SEVENTY-SIXTH SIGN',
  darknessLevel: 14,
  darkness: Object.freeze({
    nightShare: 0.99,
    weather: 'low cloud, lit from underneath, and a smell of wet paste on every corner',
    stakes: 'Signboard Hill was hauled away half a century ago. Tonight it’s back, and the one lit sign on it has your face on it. Take down every copy between here and the hill before the last frame gets filled.',
    paranormal: 'Ledger pressure: fourteen lines now. The fourteenth is an invoice for one sign, painted and hung, paid in full. It’s your signature.',
  }),
  history: Object.freeze({
    sources: Object.freeze([
      'https://theclio.com/entry/190276',
      'https://kclibrary.org/blog/kcq-taps-history-early-kansas-city-beer-garden',
    ]),
    facts: Object.freeze([
      'When the streets around Union Station were cut, a bluff was left on the east side of Main, and it filled up with billboards. People called it Signboard Hill.',
      'The signs were counted in 1923. One account of the count says 75, and another says 77.',
      'By 1973 some 400,000 tons of the hill had been hauled away.',
    ]),
    fictionalized: 'No real person, advertiser or sign company is depicted. The seventy-sixth sign, the pictures and whoever hangs them are invented. The hill, the billboards and the two different counts are real.',
  }),
  map: Object.freeze({ file: 'maps/streets/kc-crossroads.json', credit: '© OpenStreetMap contributors', license: 'ODbL 1.0' }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'blade', 'aero', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: '20th and Walnut: find the sign on the blind side of the building.' },
    raider: { name: 'Raider', cityUse: '22nd and Grand: go up the back of a billboard and see what’s pasted underneath.' },
    blade: { name: 'Blade', cityUse: '22nd and Oak: cut one down before the picture notices you.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Pershing and Gillham: hold your speed past a mile of signs that move when you do.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'Pershing and Grand: stand in the headlights.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Not used tonight. The hill isn’t there to climb. It only looks like it is.' },
  }),
});

// Real corners, longitude and latitude straight from the map file. None is in an earlier episode.
const P = {
  walnut20: { lat: 39.089077, lon: -94.58264, label: 'E 20th St & Walnut St' },
  grand22: { lat: 39.08639, lon: -94.581586, label: '22nd St & Grand Blvd' },
  oak22: { lat: 39.08661, lon: -94.57908, label: 'E 22nd St & Oak St' },
  gillhamPershing: { lat: 39.081647, lon: -94.578664, label: 'E Pershing Rd & Gillham Rd' },
  grandPershing: { lat: 39.084183, lon: -94.581695, label: 'E Pershing Rd & Grand Blvd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep014-seventy-sixth-sign',
  name: 'EP 14 · THE SEVENTY-SIXTH SIGN',
  rank: 0,
  time: 420,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: 'There used to be a hill across from the station with signs all over it. Paint, tires, cigars, dozens of them. In nineteen twenty-three somebody counted. One account says seventy-five. Another one says seventy-seven. Then they hauled the hill away, four hundred thousand tons of it. Tonight it’s back, and only one sign’s lit. It’s you. It doesn’t say what you did. It says where you’re going to be. The police can read it too.',
  steps: Object.freeze([
    { type: 'heat', stars: 2 },
    { type: 'reach', ...P.walnut20, say: 'Twentieth and Walnut. There’s one here too, on the blind side of the building, and the paste is still wet. It’s your face, nine feet high. It’s a good likeness. They’ve got you looking a little to the left, the way you would if somebody had just said your name. So you don’t look left. Then somebody says your name, and you find out how hard that is.', skill: 'pathfinder', xp: 40 },
    { type: 'reach', ...P.grand22, say: 'Twenty-second and Grand. You go up the ladder on the back of this one, and you get a corner loose, and you pull. There’s another one under it. It’s you again, younger. There’s one under that. You’re about six, and you’re holding somebody’s hand, and the paper’s torn off right at the wrist. Down where the printer puts his name, it says, see other side.', skill: 'raider', xp: 45 },
    { type: 'lose' },
    { type: 'reach', ...P.oak22, say: 'Twenty-second and Oak. This one isn’t you. It’s your kitchen, painted as big as a house, and they’ve got it all right, down to the dish towel. The light’s on in it. You get out your knife to cut it down. And somebody in the picture comes in from the other room, and stops, and puts a hand up to the window, and looks out into the dark, right at the place where you’re standing.', skill: 'blade', xp: 50 },
    { type: 'heat', stars: 3 },
    { type: 'reach', ...P.gillhamPershing, say: 'Pershing and Gillham. Don’t slow down. They’re all along the road here, one after another, and at this speed they move. It’s a man driving. He’s looking at the signs, and he ought to be looking at the road. You want to yell at him. Then you get to the last one, and there isn’t any man in it. There’s the car, and the door’s hanging open, and the paint’s still running.', skill: 'aero', xp: 55 },
    { type: 'reach', ...P.grandPershing, say: 'Pershing and Grand. Here’s the hill. You count seventy-five going up. You count seventy-seven coming down. In between there’s one empty frame, as wide as a man with his arms held out. The sirens pull up behind you and quit. Nobody gets out. They turn their headlights on the frame, and they wait. It’s a good spot. Everybody who drives by is going to see you, every day, for years. Nobody’s going to stop.', skill: 'endurance', xp: 60 },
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
