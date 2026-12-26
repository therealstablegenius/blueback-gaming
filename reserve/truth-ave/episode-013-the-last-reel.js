/**
 * TRUTH AVE, KANSAS CITY · EPISODE 13: THE LAST REEL
 * Darkness Level 13. RESERVE: not released, not on the site.
 *
 * Place: the Crossroads, on old Film Row. West 17th Street and Wyandotte Street, down West 18th Street, out to Broadway Boulevard and
 *   back to Baltimore Avenue. Every point is a shared corner in maps/streets/kc-crossroads.json, © OpenStreetMap contributors (ODbL 1.0).
 *
 * History (true, no news hook, read 2026-12-25):
 *  - From the 1920s to the 1970s the blocks around 18th and Wyandotte were Film Row. Film companies kept their prints here and shipped them out
 *    to theaters, and theater people came here to see pictures before they booked them.
 *    Flatland, https://flatlandkc.org/curiouskc/kansas-city-film-row-links-crossroads-arts-district-to-hollywood/
 *    City of Kansas City, Old Film Row Urban Design Concept Plan, https://kcmo.gov/home/showpublisheddocument/1411/636958607016430000
 *  - The old film was nitrate, which burns fast and makes its own oxygen as it goes. When a run was over the cans came back, and inspectors
 *    went through the film by hand. https://theclio.com/entry/210309
 *  - The building at 1800 Wyandotte had a firewall between the front of the house and the film vaults, with more vaults in the basement.
 *    https://theclio.com/entry/156628
 * Fiction: the overdue can, the picture on it, the man in the picture and the people watching it. No real person is named or portrayed, no
 *   film company is named, and nothing here says that any of this happened in any building on the Row.
 *
 * New rule: a double feature. KCPD comes twice, two separate times. One star after the second stop, and you lose it. Then three stars after the
 * third, and you have to make the fourth stop with all three behind you before you shake them. The clock is a minute shorter than episode 12's.
 *
 * Pattern: prospect-core.js STREET_JOBS. Steps are reach / heat / lose. Play credits only.
 */
export const EPISODE = Object.freeze({
  id: 'ep013-last-reel',
  episode: 13,
  title: 'THE LAST REEL',
  darknessLevel: 13,
  darkness: Object.freeze({
    nightShare: 0.99,
    weather: 'no moon and no wind, with one white light flickering on the underside of the clouds and no building under it',
    stakes: 'A can of film is seventy years overdue on Film Row. Whoever opens it sees the next few minutes of their own life. Carry it back to the last vault before the picture runs out, because nobody has ever seen what happens to the man in it after that.',
    paranormal: 'Ledger pressure: thirteen lines now. The thirteenth is a shipping label. It says one print, one night only, return to sender, and the sender is you.',
  }),
  history: Object.freeze({
    sources: Object.freeze([
      'https://flatlandkc.org/curiouskc/kansas-city-film-row-links-crossroads-arts-district-to-hollywood/',
      'https://kcmo.gov/home/showpublisheddocument/1411/636958607016430000',
      'https://theclio.com/entry/210309',
      'https://theclio.com/entry/156628',
    ]),
    facts: Object.freeze([
      'From the 1920s to the 1970s the blocks around 18th and Wyandotte were Kansas City\u2019s Film Row.',
      'Prints were kept there, shipped out to theaters, and sent back when the run was over.',
      'Old nitrate film burned fast and made its own oxygen, so it was kept in fireproof vaults.',
    ]),
    fictionalized: 'No real person or film company is depicted. The overdue can, the picture on it and the people watching are invented. Film Row, the vaults and the nitrate are real.',
  }),
  map: Object.freeze({ file: 'maps/streets/kc-crossroads.json', credit: '© OpenStreetMap contributors', license: 'ODbL 1.0' }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'blade', 'aero', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: '17th and Wyandotte: find the doorway in the picture by the bricks around it.' },
    raider: { name: 'Raider', cityUse: '18th and Wyandotte: open a can that should have gone to dust, and don\u2019t strike a light.' },
    blade: { name: 'Blade', cityUse: '18th and Central: cut one frame out of the film before it catches up with you.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: '20th and Broadway: hold a fast line you have already watched yourself take.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: '19th and Baltimore: sit through the end.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Not used tonight. In the picture, the man on the fire escape doesn\u2019t make it.' },
  }),
});

// Real corners, longitude and latitude straight from the map file. None is in an earlier episode.
const P = {
  wyandotte17: { lat: 39.092779, lon: -94.58592, label: 'W 17th St & Wyandotte St' },
  wyandotte18: { lat: 39.091895, lon: -94.585973, label: 'W 18th St & Wyandotte St' },
  central18: { lat: 39.091949, lon: -94.587387, label: 'W 18th St & Central St' },
  broadway20: { lat: 39.089258, lon: -94.588941, label: 'W 20th St & Broadway Blvd' },
  baltimore19: { lat: 39.090923, lon: -94.584788, label: 'W 19th St & Baltimore Ave' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep013-last-reel',
  name: 'EP 13 · THE LAST REEL',
  rank: 0,
  time: 450,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: 'They used to ship every picture in this part of the country out of a few blocks around Eighteenth and Wyandotte. Film Row. The prints went out, and the prints came back. One didn\u2019t. It\u2019s seventy years late, and it turned up tonight on the seat of your car. Take it home. You can look at it if you want to. But everybody who looks at it is in it.',
  steps: Object.freeze([
    { type: 'reach', ...P.wyandotte17, say: 'Seventeenth and Wyandotte. You hold the end of the film up to the streetlight. It\u2019s this corner. It\u2019s tonight. There\u2019s a car at the curb, and somebody next to it, holding a strip of film up to the light. You don\u2019t turn around. In the next frame, he doesn\u2019t turn around either. In the one after that, there\u2019s somebody standing behind him.', skill: 'pathfinder', xp: 40 },
    { type: 'reach', ...P.wyandotte18, say: 'Eighteenth and Wyandotte. They kept the film behind a firewall here, and down in the basement, because that old stock burned like a fuse. It made its own air. You couldn\u2019t smother it. The can\u2019s getting warm in your hands. You look at the next few feet. It\u2019s a police car, coming around this corner, and you can read the number on the door. So you look up. And there it is.', skill: 'raider', xp: 45 },
    { type: 'heat', stars: 1 },
    { type: 'lose' },
    { type: 'reach', ...P.central18, say: 'Eighteenth and Central. That was just the short before the feature. There\u2019s a part coming up where the man in the picture opens his mouth and doesn\u2019t close it again. You take your knife and you cut that piece out. It\u2019s one second. Twenty-four little pictures. They curl up in your palm like something that wants to be held. Then every siren in the Crossroads starts up at once.', skill: 'blade', xp: 50 },
    { type: 'heat', stars: 3 },
    { type: 'reach', ...P.broadway20, say: 'Twentieth and Broadway. Don\u2019t brake. You\u2019ve seen this part. You\u2019ve seen the left turn, and the one that nearly hits you. What you didn\u2019t see was the back seat. There are people in it. Three across, in their good clothes, looking straight ahead, and the light\u2019s going white and black on their faces. They\u2019re not looking at the road. They\u2019re watching you.', skill: 'aero', xp: 55 },
    { type: 'lose' },
    { type: 'reach', ...P.baltimore19, say: 'Nineteenth and Baltimore. There\u2019s one vault still open. You slide the can onto the shelf, and it fits, and the door\u2019s swinging to. Then you remember the piece you cut. One second. It\u2019s in your pocket. And out here on the street it gets quiet, and it goes white, and your mouth comes open. Behind you, in the dark, a whole room full of people leans forward.', skill: 'endurance', xp: 60 },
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
