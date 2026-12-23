/**
 * TRUTH AVE — KANSAS CITY · EPISODE 4: THE UNLIT MILE
 * Darkness Level 4
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news
 * release, Dec 21, 2026 (kcmo.gov) — "Ribbon Cutting for North Oak
 * Trafficway Project": a ribbon cutting on Wednesday, December 23, 2026
 * celebrates completed improvements on North Oak Trafficway from
 * NE 42nd Street / NE Briarcliff Parkway to NE 46th Street, including a
 * reconstructed four-lane roadway, upgraded streetlighting, and new
 * bicycle and pedestrian facilities. Weather colour from Flatland KC /
 * KCPBS' week-of-Dec. 21, 2026 preview: after a mild start to Christmas
 * week, a wintry blast could bring up to 2 inches of snow to parts of the
 * metro by Wednesday. All characters, the light-keeper's log, the lights
 * going dark in sequence, and the Ledger pressure over Shoal Creek are
 * fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on the new light standards and sign gantries
 *  - aero       Aero-Thermal Flight   -> Shoal Creek valley crosswinds and cold-air updrafts
 *  - endurance  High-Altitude Endurance -> The long cold walk north when the fresh road is dark
 *  - pathfinder Pathfinder & Survey   -> Surveying fresh markings before snow covers them
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep004-unlit-mile',
  episode: 4,
  title: 'THE UNLIT MILE',
  darknessLevel: 4,
  // Darkness 4: full winter night in the Northland, first snow arriving, the
  // brand-new streetlights go dark one by one from south to north, and the
  // Ledger margin now writes a fourth line — a countdown of unlit standards,
  // and it is counting faster than you can walk.
  darkness: Object.freeze({
    nightShare: 0.8,
    weather: 'winter night, first snow on a wintry blast, wind down Shoal Creek, fresh asphalt steaming cold',
    stakes: 'Walk a fictional light-keeper\u2019s log the length of the rebuilt North Oak mile — NE 42nd to NE Vivion Road — verifying each new light standard by hand before snow covers the fresh markings and the morning ribbon cutting opens a road nobody has checked in the dark.',
    paranormal: 'Ledger pressure: every standard that goes dark adds a line to the margin — four lines now, and the fourth is a countdown. When it reaches zero, the margin starts writing the names of streets that have not been built yet.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news release, Dec 21, 2026; Flatland KC / KCPBS week-of-Dec. 21, 2026 preview',
    stories: ['Ribbon cutting Dec 23, 2026 for completed North Oak Trafficway improvements, NE 42nd St / NE Briarcliff Pkwy to NE 46th St — reconstructed 4-lane roadway, upgraded streetlighting, new bicycle and pedestrian facilities', 'Wintry blast could bring up to 2 inches of snow to parts of the KC metro by Wednesday of Christmas week (Flatland KC preview, Dec. 21, 2026)'],
    fictionalized: 'No real person is depicted. The light-keeper, the log, and the sequence of darkening lights are invented; only the civic situation — a rebuilt Northland corridor with brand-new streetlighting, formally opened the morning of Dec. 23, with snow moving in — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['endurance', 'aero', 'blade']),
  skills: Object.freeze({
    endurance: { name: 'High-Altitude Endurance', cityUse: 'Cold-walk stamina: the on-foot legs up North Oak drain slower while carrying the light-keeper\u2019s lantern against the Shoal Creek wind.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Shoal Creek valley updraft: a short paraglider hop across the dark creek dip when the pedestrian path ices over — cold air off the water, not the mountain.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the dark NE 46th underpass: keep the log moving, defense only, winnable without fighting.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Light-standard ironwork at NE 42nd: climb the new standard and read its feeder by hand before anyone trusts the switch.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Snow survey at Briarcliff: surveyor flare reads the fresh lane markings before the first snow buries them.' },
    raider: { name: 'Raider', cityUse: 'Ledge route at Vivion: a relic note on the old North Oak road — this corridor carried the Northland long before it had lights (lore only this episode).' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–3.
const P = {
  oak42: { lat: 39.158500, lon: -94.574800, label: 'N Oak Trafficway & NE 42nd St' },
  briarcliff: { lat: 39.160500, lon: -94.578500, label: 'NE Briarcliff Pkwy & N Oak Trafficway' },
  oak46: { lat: 39.165800, lon: -94.574800, label: 'N Oak Trafficway & NE 46th St' },
  oak48: { lat: 39.169500, lon: -94.574800, label: 'N Oak Trafficway & NE 48th St' },
  vivion: { lat: 39.183000, lon: -94.574500, label: 'N Oak Trafficway & NE Vivion Rd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep004-unlit-mile',
  name: 'EP 4 · THE UNLIT MILE',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 125,
  brief:
    'They rebuilt the mile and gave it new lights, and tonight — the night before ' +
    'the ribbon is cut — the lights are going out one by one, south to north, like ' +
    'something is walking the corridor ahead of you and switching them off. Snow is ' +
    'coming on the blast behind it. Start at NE 42nd, read the first standard by ' +
    'hand, survey the fresh markings at Briarcliff before the snow takes them, ' +
    'hold the dark underpass at NE 46th, ride the creek wind over the iced dip at ' +
    '48th, and get the light-keeper\u2019s log to Vivion Road — before the countdown ' +
    'in the margin reaches zero.',
  steps: Object.freeze([
    { type: 'reach', ...P.oak42, say: 'Ribbon-cutting corner, pre-dawn dark. The first new standard is already out. Climb it and read the feeder by hand: warm, and switched — not burned.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.briarcliff, say: 'Surveyor flare over fresh paint: the new markings glow for nine seconds under first snow. Memorise them before the road forgets itself.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.oak46, say: 'The underpass at 46th is the darkest point on the mile. Blade stance, lantern high — nobody gets stopped in a blacked-out crossing. The margin adds its fourth line.', skill: 'blade', xp: 40 },
    { type: 'reach', ...P.oak48, say: 'The pedestrian path is sheet ice over the creek dip. Valley updraft off Shoal Creek — one short hop, down clean on the north bank. The walk is longer than the mile on the sign.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.vivion, say: 'Last standard at Vivion. A relic note on the old road: this corridor ran dark for a century and people walked it anyway. You relight one standard by hand — just one — and behind you the countdown stops at one. Not zero. One.', skill: 'endurance', xp: 40 },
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
