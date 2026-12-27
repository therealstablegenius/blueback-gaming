/**
 * TRUTH AVE — KANSAS CITY · EPISODE 27: THE CLOSING WINDOW
 * Darkness Level 27
 *
 * Inspired by (fictionalized, no real persons): Daily Kansas City News
 * reported Dec 26, 2026 that MoDOT is accepting public feedback until
 * 4 p.m. Monday, Dec 28, 2026 on a proposed U.S. Route 40 improvement
 * project covering about three miles between I-435 and Blue Ridge
 * Boulevard in Kansas City and Independence, with construction
 * anticipated in 2028-2029. No real resident, commenter, or official
 * is named or depicted. The fictional comment keeper, the invented
 * unfiled-comment count, and the Ledger pressure are invented.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Reading a road built in layers: old pavement, new plans, iron and grade
 *  - aero       Aero-Thermal Flight   -> Reading cold air pooling in the low cuts of the corridor before nightfall
 *  - endurance  High-Altitude Endurance -> The whole three-mile corridor walked end to end before the window closes
 *  - pathfinder Pathfinder & Survey   -> Tracing every public comment honestly: filed is filed, unfiled is not agreement
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep027-the-closing-window',
  episode: 27,
  title: 'THE CLOSING WINDOW',
  darknessLevel: 27,
  darkness: Object.freeze({
    nightShare: 0.999995,
    weather: 'East Kansas City into Independence, the last full night before a public comment window closes, cold settling into every low cut of the U.S. 40 corridor, and a road everyone uses and almost no one has spoken for',
    stakes: 'Walk the three-mile corridor honestly: verify stop by stop that public comments about the road were actually filed before the 4 p.m. deadline, log the ones the margin tried to leave unspoken, and reach the last corner before the window closes and silence gets recorded as consent — leaving a city rebuilt on a road nobody was ever heard on.',
    paranormal: 'Ledger pressure: twenty-seven lines now. The twenty-seventh is a comment form with the comment left blank, so any silence can be filed forever as agreement.',
  }),
  newsHook: Object.freeze({
    source: 'Daily Kansas City News (Dec 26, 2026): Route 40 could change between Kansas City and Independence, residents have until Monday Dec 28, 2026 at 4 p.m. to weigh in; MoDOT U.S. Route 40 improvement project, I-435 to Blue Ridge Boulevard, about three miles, construction anticipated 2028-2029',
    stories: ['Daily Kansas City News reported on Dec 26, 2026 that MoDOT is accepting public feedback until 4 p.m. Monday, Dec 28, 2026 on a proposed U.S. Route 40 improvement project between I-435 and Blue Ridge Boulevard in Kansas City and Independence. No names are used here.'],
    fictionalized: 'No real resident, commenter, or official is depicted or named, and no real public comment is recreated. The comment keeper, the fictional unfiled-comment count, and the five stops are invented; only the civic situation — a deadline deciding whether a city is heard on its own road — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'crag']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Road-layer check on the east legs: read old pavement, grade and iron the way you read cut stone, and never call a planned road a built one.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Cold-pool read over the corridor: air that sinks and stays in the low cuts tells you where ice, fog and silence all gather first.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met on the dark shoulder meets a neighbor holding a logbook.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole corridor at walking pace: three miles end to end, no stop checked faster because the deadline is near, no comment skipped because the hour is late.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Comment survey the whole walk: trace each comment as filed or unfiled, and log the true record beside the blank one, without rounding silence into agreement.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above the corridor plus relic lore: U.S. 40 is one of the old national roads, carried wagons, streetcars and highways, and its oldest lesson is that a road belongs to the people who are heard on it.' },
  }),
});

// Real Kansas City / Independence points (lat/lon), all new this episode — none repeat Episodes 1–26.
const P = {
  us40Hardy: { lat: 39.045500, lon: -94.470000, label: 'E US-40 Hwy & Hardy Ave' },
  us40Sterling: { lat: 39.045500, lon: -94.485000, label: 'E US-40 Hwy & Sterling Ave' },
  us40I435: { lat: 39.045500, lon: -94.455000, label: 'E US-40 Hwy & I-435' },
  us40Noland: { lat: 39.045500, lon: -94.413000, label: 'E US-40 Hwy & Noland Rd' },
  us40LeesSummit: { lat: 39.045500, lon: -94.362000, label: 'E US-40 Hwy & Lees Summit Rd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep027-the-closing-window',
  name: 'EP 27 · THE CLOSING WINDOW',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'A road is about to be remade, and the window to be heard on it ' +
    'closes Monday at four. A comment form with its comment left blank ' +
    'is what the margin likes to file. Tonight you walk the corridor ' +
    'with the comment keeper\u2019s log: Hardy, Sterling, the ' +
    'I-435 crossing, Noland, and out to Lee\u2019s Summit Road — verifying ' +
    'the comments at every stop, logging the true record, and keeping ' +
    'silence from being filed as agreement before the window closes.',
  steps: Object.freeze([
    { type: 'reach', ...P.us40Hardy, say: 'Hardy and U.S. 40, early dark, and the survey begins the way every honest record begins: one stop, one comment, one voice accounted for. You read the road the way ironcraft reads a seam — old pavement under newer plans — and log what a filed comment looks like, so an unfiled one has something true to be measured against. In the keeper\u2019s log the first entries sit clean. Below them, faint as a pencil line erased, a blank form is already trying to file itself. You log the true record beside it. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.us40Sterling, say: 'Sterling and U.S. 40, and the overlook brings the relic lore with the height: this is one of the old national roads, and it has carried wagons, streetcars and whole lifetimes of commutes without ever once asking the people along it to stop being heard. Block by fictional block, the pattern shows — stops where comments arrived and were filed, and one stretch with no voice behind it and no filing beside it, as if its people had agreed all at once to say nothing. You log the true record beside the listed silence, and down the road the count holds again.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.us40I435, say: 'The I-435 crossing, the middle of the corridor, and the ironcraft check is the whole structure at once: layers of road built on layers of road, each one certain it was the final version. Real roads are heavy and they get into the seams of everything. One stretch of the record here is perfect — and blank, its comment forms clean with no words on any of them, comments a blank page says were agreement because they were never spoken. You log it as what it is: silence is not agreement, it is an unfiled comment, and the false blanks go cold like the pavement they were written on.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.us40Noland, say: 'Noland and U.S. 40, and the endurance check is the whole corridor at walking pace: a deadline this close tempts anyone to hurry, to skip, to call the last stops like the first. From the shoulder you can see the pattern the walk is buying: not a perfect night, but a true record actually kept, so no single voice stands unfiled in the dark. The phantom ledger wants the opposite arithmetic: forms blank, windows closed, silence filed forever as consent. You log the record as what it is tonight. Spoken, filed, recorded — not erased.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.us40LeesSummit, say: 'Lee\u2019s Summit Road and U.S. 40, the last corner, the window nearly closed and night-patrol stance to the end: hands visible, voice low, defense only. Every stop checked as carefully at the finish as at the start, because the last comment on a record matters exactly as much as the first. You call the walk in: the record restored, the corridor accounted for, the comments logged on the night before the window closed. In the margin, the twenty-seventh line presents its comment form — every comment blank, the silence filing forever, signature line open. You close the log on it, unsigned. A city heard on its own road is a city that knows what it asked for, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
