/**
 * TRUTH AVE — KANSAS CITY · EPISODE 28: THE EMPTY SEAT
 * Darkness Level 28
 *
 * Inspired by (fictionalized, no real persons): ChiefsWire / USA Today
 * and Yardbarker reported Dec 27, 2026 that Kansas City hosts San
 * Francisco on Sunday, Dec 27, 2026 at Arrowhead Stadium in Kansas
 * City, kickoff 3:25 p.m. CT on CBS, a Week 16 game with the home
 * team holding a wild-card place. No real player, fan, worker, or
 * official is named or depicted. The fictional seat keeper, the
 * invented unclaimed-seat count, and the Ledger pressure are invented.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Reading concrete, steel and grade around a stadium built to hold a city
 *  - aero       Aero-Thermal Flight   -> Reading game-day air: cold sinking over the lots while crowd heat rises off the bowl
 *  - endurance  High-Altitude Endurance -> The whole sports-complex loop walked lot by lot, gate by gate, to the last whistle
 *  - pathfinder Pathfinder & Survey   -> Tracing every seat honestly: claimed is claimed, empty is not the same as never wanted
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep028-the-empty-seat',
  episode: 28,
  title: 'THE EMPTY SEAT',
  darknessLevel: 28,
  darkness: Object.freeze({
    nightShare: 0.999996,
    weather: 'East Kansas City on a Sunday game night, cold pooling over the parking lots of the Truman Sports Complex while the heat of a full bowl rises and thins above Arrowhead, and tens of thousands of people moving home through the dark at once',
    stakes: 'Walk the sports-complex loop honestly: verify gate by gate and lot by lot which seats were truly claimed and which the margin marked empty, log the people a blank stub tried to erase, and reach the last gate before the count closes and an occupied city gets recorded as an absent one.',
    paranormal: 'Ledger pressure: twenty-eight lines now. The twenty-eighth is a ticket stub with the seat left blank, so anyone who was ever there can be filed forever as no one who came.',
  }),
  newsHook: Object.freeze({
    source: 'ChiefsWire / USA Today and Yardbarker (Dec 27, 2026): Kansas City hosts San Francisco at Arrowhead Stadium on Sunday, Dec 27, 2026, kickoff 3:25 p.m. CT, Week 16, home team holding an AFC wild-card place',
    stories: ['ChiefsWire reported on Dec 27, 2026 how to watch Kansas City host San Francisco at Arrowhead Stadium that afternoon, and Yardbarker previewed the same Week 16 game at Arrowhead. No names are used here.'],
    fictionalized: 'No real player, fan, worker, or official is depicted or named, and no real seat, ticket, or game moment is recreated. The seat keeper, the fictional unclaimed-seat count, and the five stops are invented; only the civic situation — a whole city gathering in one bowl on a winter Sunday — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'aero', 'endurance']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Structure check around the bowl: read concrete, steel and grade the way you read cut stone, and never call a full stadium an empty one because a form says so.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Game-day air read over the lots: cold sinks and stays at ground level while crowd heat lifts off the bowl, and the line between them shows you where people actually are.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last gate: defense only, hands visible, voice low, so anyone met in the dark lots meets a neighbor holding a logbook.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole complex loop at walking pace: lot by lot and gate by gate to the last whistle, no stop checked faster because the crowd is leaving, no seat skipped because the hour is late.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Seat survey the whole walk: trace each section as claimed or truly empty, and log the true record beside the blank stub, without rounding a present crowd into an absent one.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above the complex plus relic lore: this ground has held Kansas City crowds since the sports complex rose in the early 1970s, and its oldest lesson is that a seat is a promise a neighbor will be there.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–27.
const P = {
  stadiumRaytown: { lat: 39.049200, lon: -94.484500, label: 'Stadium Dr & Raytown Rd' },
  blueRidgeStadium: { lat: 39.055800, lon: -94.469000, label: 'Blue Ridge Cutoff & Stadium Dr' },
  arrowheadDr: { lat: 39.048900, lon: -94.483700, label: 'Arrowhead Dr & Blue Ridge Cutoff' },
  lancerRedCoat: { lat: 39.050500, lon: -94.472000, label: 'E Red Coat Dr & Lancer Ln' },
  raytownBlueRidge: { lat: 39.043000, lon: -94.466500, label: 'Raytown Rd & Blue Ridge Cutoff' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep028-the-empty-seat',
  name: 'EP 28 · THE EMPTY SEAT',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'It is game night at the sports complex, and a whole city has ' +
    'gathered in one bowl. A ticket stub with its seat left blank is ' +
    'what the margin likes to file. Tonight you walk the loop with ' +
    'the seat keeper\u2019s log: Stadium Drive at Raytown Road, Blue ' +
    'Ridge Cutoff, Arrowhead Drive, Red Coat Drive, and back down to ' +
    'Raytown Road — verifying the claimed seats at every stop, ' +
    'logging the true crowd, and keeping a present city from being ' +
    'filed as an absent one before the count closes.',
  steps: Object.freeze([
    { type: 'reach', ...P.stadiumRaytown, say: 'Stadium Drive and Raytown Road, late afternoon going dark, and the survey begins the way every honest record begins: one gate, one section, one crowd accounted for. You read the ground the way a survey reads a line — who arrived, who was counted, who the log actually holds — and log what a claimed seat looks like, so a blank stub has something true to be measured against. In the keeper\u2019s log the first sections sit full and clean. Below them, faint as a pencil line erased, a stub with no seat on it is already trying to file itself. You log the true record beside it. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.blueRidgeStadium, say: 'Blue Ridge Cutoff and Stadium Drive, and the air read tells the story before the log does: cold sinking and staying over the lots, crowd heat lifting off the bowl in a slow column, and between the two a clear line where tens of thousands of living people actually are. Block by fictional block, the pattern shows — sections where fans arrived and were counted, and one stretch the margin lists as empty while its heat still rises into the winter air above it. You log the true record beside the listed emptiness, and up the road the count holds again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.arrowheadDr, say: 'Arrowhead Drive and Blue Ridge Cutoff, the heart of the complex, and the endurance check is the whole loop at walking pace: a crowd this size tempts anyone to estimate, to round, to call the last lots like the first. Real gatherings are heavy and they get into the seams of everything. One stretch of the record here is perfect — and blank, its stubs clean with no seats on any of them, a crowd a blank page says was never there because it was never written down. You log it as what it is: empty on paper is not empty in fact, it is an uncounted neighbor, and the false blanks go cold like the lots they were written on.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.lancerRedCoat, say: 'Red Coat Drive and Lancer Lane, and the overlook brings the relic lore with the height: this ground has held Kansas City crowds since the sports complex rose, generation after generation taking the same seats their parents took, and a seat here was never just a seat — it was a promise a neighbor would be there. From above you can see the pattern the walk is buying: not a perfect night, but a true record actually kept, so no single person stands uncounted in the dark. The phantom ledger wants the opposite arithmetic: stubs blank, counts closed, a present city filed forever as absent. You log the record as what it is tonight. Present, counted, recorded — not erased.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.raytownBlueRidge, say: 'Raytown Road and Blue Ridge Cutoff, the last corner, the crowd streaming home and night-patrol stance to the end: hands visible, voice low, defense only. Every stop checked as carefully at the finish as at the start, because the last seat on a record matters exactly as much as the first. You call the walk in: the record restored, the complex accounted for, the crowd logged on the night the city gathered in one bowl. In the margin, the twenty-eighth line presents its ticket stub — every seat blank, the crowd filing forever as no one, signature line open. You close the log on it, unsigned. A city counted as it truly gathered is a city that knows it was there, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
