/**
 * TRUTH AVE — KANSAS CITY · EPISODE 22: THE TWENTY-FIFTH DEGREE
 * Darkness Level 22
 *
 * Inspired by (fictionalized, no real persons): Kansas City, Kansas
 * moved its cold-weather overnight shelter this winter to the Jack
 * Reardon Center at 510 Minnesota Avenue, open on nights when the
 * temperature falls to 25 degrees or below, with the open-or-closed
 * determination made each morning at 8 a.m. (KCTV5, Dec 15, 2026).
 * No real guest, worker, or night is named or depicted. The fictional
 * door-keeper, the invented stolen degree, and the Ledger pressure
 * are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Hands on door iron, hinges and cot frames in the cold
 *  - aero       Aero-Thermal Flight   -> Reading warmth: a doorway that opened breathes, a closed one is cold
 *  - endurance  High-Altitude Endurance -> The full Minnesota corridor, corner after corner, no block skipped
 *  - pathfinder Pathfinder & Survey   -> Tracing the threshold honestly: 25 degrees, decided at 8 a.m., every day
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep022-twenty-fifth-degree',
  episode: 22,
  title: 'THE TWENTY-FIFTH DEGREE',
  darknessLevel: 22,
  darkness: Object.freeze({
    nightShare: 0.99995,
    weather: 'A night balanced on one degree, wind working down Minnesota Avenue corner by corner, and every thermometer in the corridor reading a slightly different winter',
    stakes: 'Walk the Minnesota corridor honestly: log that the shelter opens at 25 degrees or below, that the call is made fresh at 8 a.m. every day, and reach the Reardon door before the margin steals the twenty-fifth degree — leaving a whole corridor of nights that never quite qualify for warmth.',
    paranormal: 'Ledger pressure: twenty-two lines now. The twenty-second is a thermometer with its lowest mark filed off, so the cold can fall forever and never once reach the number that opens a door.',
  }),
  newsHook: Object.freeze({
    source: 'KCTV5, Dec 15, 2026 — local municipalities activate cold weather plans; KCK moved its cold-weather overnight shelter to the Jack Reardon Center, 510 Minnesota Avenue, available when the temperature is 25 degrees or below, determination made each day at 8 a.m. (Wyandotte County / KCK via KCTV5)',
    stories: ['Kansas City, Kansas officials partnered with Wyandot Behavioral Health Network to operate a temporary cold-weather overnight shelter at the Jack Reardon Center, 510 Minnesota Avenue, moved there this year; the shelter is available when the temperature is 25 degrees or below, and whether it opens each evening is determined that morning at 8 a.m. (KCTV5, Dec 15, 2026).'],
    fictionalized: 'No real guest, worker, or night is depicted or named, and no real shelter night is recreated. The door-keeper, the stolen degree, and the five stops are fictional; only the civic situation — a city drawing one honest line at 25 degrees and re-deciding it every morning — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['aero', 'pathfinder', 'endurance']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Door-and-cot iron check on the 5th Street leg: hinges, latches and cot frames in the cold, logging what will hold a full house on a qualifying night and what is only painted to look ready.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Doorway-warmth read down the corridor: a door that opened tonight breathes heat at the threshold; a door the margin has closed reads cold stone, and the difference tells you which blocks still remember the rule.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish outside the Reardon door: defense only, hands visible, voice low, so anyone arriving late sees a neighbor holding a logbook and never a guard.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full corridor at threshold pace: five legs against a falling thermometer, no corner checked faster because the night is cold, no block skipped because the wind is up.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Threshold survey the whole walk: trace the rule as written — 25 degrees or below, decided at 8 a.m., every day anew — and log the true number beside the filed-off one, without rounding a degree into a rumor.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over the Armstrong leg plus relic lore: this avenue has carried river workers, streetcar crowds and winter lines for a century, and its oldest lesson is that a threshold only means something if somebody stands at it.' },
  }),
});

// Real Kansas City, Kansas points (lat/lon), all new this episode — none repeat Episodes 1–21.
const P = {
  minnesota5th: { lat: 39.114500, lon: -94.625500, label: 'Minnesota Ave & N 5th St' },
  minnesota7th: { lat: 39.114500, lon: -94.629500, label: 'Minnesota Ave & N 7th St' },
  armstrong5th: { lat: 39.118000, lon: -94.625500, label: 'Armstrong Ave & N 5th St' },
  minnesota10th: { lat: 39.114500, lon: -94.635500, label: 'Minnesota Ave & N 10th St' },
  minnesota6thReardon: { lat: 39.114500, lon: -94.627500, label: 'Minnesota Ave & N 6th St · Jack Reardon Center' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep022-twenty-fifth-degree',
  name: 'EP 22 · THE TWENTY-FIFTH DEGREE',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The rule is written plain, and it is re-decided every morning: ' +
    'at 25 degrees or below, the Reardon door opens for the night. ' +
    'One honest degree is the whole distance between a corridor ' +
    'outside and a room inside. Thin rules are what the margin ' +
    'likes to file down. Tonight you walk Minnesota Avenue with ' +
    'the door-keeper\u2019s log: 5th, 7th, Armstrong, 10th, and back ' +
    'to the door itself — verifying the threshold at every corner, ' +
    'logging the true temperature, and keeping the twenty-fifth ' +
    'degree on the scale it was printed on.',
  steps: Object.freeze([
    { type: 'reach', ...P.minnesota5th, say: 'Minnesota and 5th, and the survey begins the way every honest threshold begins: one corner, one reading, one number accounted for. The door iron is cold, the hinges true, the cot frames stacked for a house that may or may not fill by morning. You log the corner as what it is: the first mark on a scale that runs down to 25 and stops there, by design. In the door-keeper\u2019s log the first entries sit clean. Below them, faint as a file line, the lowest mark is already trying to unprint itself. You log the true scale beside it. Twenty-five degrees opens the door. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.minnesota7th, say: 'Minnesota and 7th, and you read the doorways the way you read a thermal: where a door opened tonight, warmth ghosts along the threshold, breath and lamplight in the stone. Block by fictional block, the warmth is there. Then one listed doorway reads stone cold — no heat, no tracks in the frost, glass dark, as if its keeper had agreed all at once to forget a rule they were promised. That is the margin\u2019s closed door. You log the true warmth beside the listed cold, and down the block, one by one, the doorways breathe again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.armstrong5th, say: 'Armstrong and 5th, and the ridge pass along the avenue brings the relic lore with the height: this corridor has carried river hands, streetcar crowds and winter bread lines for a hundred years, and it has never once agreed to move its line to make the carrying easier. From above you can see the pattern the threshold is buying: not warmth for a season, but a decision remade every single morning, so no single night bears the winter alone. The phantom scale wants the opposite arithmetic: a lowest mark filed away, a cold that never qualifies, a door that never has to open. You log the avenue as what it is tonight. Decided daily, not dropped.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.minnesota10th, say: 'Minnesota and 10th, the far end of the corridor, and the endurance check is simply the walking: corner after corner against a falling thermometer, at the pace the work actually takes. Real cold is heavy and it gets into the seams of everything. One thermometer on the route is perfect — and bottomless, its mercury sliding past every mark ever printed on it, its glass opening onto the dark below the scale, where the margin keeps its unnumbered winters. You log it as what it is, and the false glass frosts over like the paper it was.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.minnesota6thReardon, say: 'The Reardon door, the end of the corridor, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every corner checked as carefully at the end as at the start, because the last degree on a scale matters exactly as much as the first. You call the walk in: the scale restored, 25 the mark, the 8 a.m. decision standing, the door opening on every night that earns it. In the margin, the twenty-second line presents its thermometer — the lowest mark filed smooth, the cold falling forever, signature line open. You close the log on it, unsigned. A degree counted is a door kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
