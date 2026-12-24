/**
 * TRUTH AVE — KANSAS CITY · EPISODE 3: THE DEAD WIRE
 * Darkness Level 3
 *
 * Inspired by (fictionalized, no real persons): KMBC 9 / KCTV5 reporting,
 * Dec 9, 2026 — a semi-truck collided with a KC Streetcar near the Plaza stop
 * at Brookside Boulevard and Dr. Martin Luther King Jr. Boulevard and pushed
 * it off its tracks; KC Streetcar suspended service about 3:30 p.m., the
 * Riverfront–Union Station section resumed shortly after, the southern
 * Union Station–UMKC section stayed suspended, and no injuries were reported.
 * All characters, the stranded night relay, the dead overhead wire, and the
 * Ledger pressure along the line are fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on the streetcar's overhead-wire poles and Plaza scaffolds
 *  - aero       Aero-Thermal Flight   -> Brush Creek valley updrafts (lore/passive this episode)
 *  - endurance  High-Altitude Endurance -> The long on-foot relay south when the line is dead
 *  - pathfinder Pathfinder & Survey   -> Reading the true walking route when the line map goes dark
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep003-dead-wire',
  episode: 3,
  title: 'THE DEAD WIRE',
  darknessLevel: 3,
  // Darkness 3: storm night, the overhead wire is dead the length of the south
  // line, headlights are the only beacons, and the Ledger margin now writes a
  // third line — in the player's own handwriting, one stop ahead.
  darkness: Object.freeze({
    nightShare: 0.7,
    weather: 'storm night, rain on hot rails, wind down Brush Creek, overhead wire dead',
    stakes: 'Walk a fictional relay of stranded night riders from the Plaza to the UMKC end of the suspended line before the last RideKC bridge bus gives up on the route — on foot, in the dark, because the wire is dead.',
    paranormal: 'Ledger pressure: at every dark stop the margin note is already written before you arrive — a third line now, and it knows the next street before you do.',
  }),
  newsHook: Object.freeze({
    source: 'KMBC 9 / KCTV5 reporting, Dec 9, 2026 (via KC Streetcar service announcements)',
    stories: ['Semi-truck collided with a KC Streetcar near the Plaza stop at Brookside Blvd & Dr. Martin Luther King Jr. Blvd, pushing it off its tracks; service suspended ~3:30 p.m., Riverfront–Union Station resumed, Union Station–UMKC stayed suspended; no injuries reported'],
    fictionalized: 'No real person is depicted, and the real collision — in which no one was reported injured — is not reenacted. The night relay, the stranded riders, and the dead wire are invented; only the civic situation — a streetcar line cut in two at the Plaza, with the whole southern leg dark — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['blade', 'crag', 'pathfinder']),
  skills: Object.freeze({
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the dark platform at Brookside & MLK: keep the relay moving, defense only, winnable without fighting.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Wire-pole and scaffold ironwork at Main & 47th: climb to read by hand whether the overhead wire is truly dead before anyone touches a rail.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'Relay stamina: the on-foot legs from the Plaza to UMKC drain slower while carrying the relay lantern.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Dark-map survey at Cleaver & Troost: when the line map goes black, the surveyor flare draws the walking route street by street.' },
    raider: { name: 'Raider', cityUse: 'Ledge route over Brush Creek at the UMKC stop; a relic note on the old streetcar barns (lore only this episode).' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Brush Creek valley updraft lore only this episode — nothing flies on a dead wire night.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–2.
const P = {
  plaza: { lat: 39.042101, lon: -94.586735, label: 'Main St & W 47th St · Country Club Plaza' },
  brooksideMlk: { lat: 39.039267, lon: -94.585312, label: 'Brookside Blvd & Dr Martin Luther King Jr Blvd' },
  cleaverTroost: { lat: 39.041000, lon: -94.571300, label: 'Emanuel Cleaver II Blvd & Troost Ave' },
  umkc: { lat: 39.034794, lon: -94.584253, label: 'Brookside Blvd & E 51st St · UMKC' },
  troost55: { lat: 39.027183, lon: -94.573794, label: 'Troost Ave & E 55th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep003-dead-wire',
  name: 'EP 3 · THE DEAD WIRE',
  rank: 0,
  time: 540,
  pay: 260, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 110,
  brief:
    'The line is cut in two. North of the Plaza the cars still run; south of it the ' +
    'wire is dead, the platforms are dark, and the last bridge bus is idling somewhere ' +
    'it should not be. Start at Main & 47th, check the wire by hand, and walk the relay ' +
    'of stranded riders down Brookside and across to Troost — Brookside & MLK, Cleaver ' +
    '& Troost, the UMKC stop, and the final handoff at Troost & 55th — while the notes ' +
    'in the margin arrive one stop before you do.',
  steps: Object.freeze([
    { type: 'reach', ...P.plaza, say: 'Plaza lights, wet stone. Climb the scaffold and read the wire by hand: dead, the whole south leg.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.brooksideMlk, say: 'Dark platform. Blade stance, lantern up — nobody gets left on a blacked-out stop. The margin note was already here.', skill: 'blade', xp: 40 },
    { type: 'reach', ...P.cleaverTroost, say: 'The line map is black. Surveyor flare: the walking route draws itself across Troost, one street at a time.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.umkc, say: 'UMKC stop, rain on the rails. A relic note on the old car barns: this line has gone dark before, and people walked it home.', skill: 'raider', xp: 30 },
    { type: 'reach', ...P.troost55, say: 'Last handoff at Troost & 55th. The bridge bus finally turns its lights toward you. On the wet sign, the third line stops mid-word.' },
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
