/**
 * TRUTH AVE — KANSAS CITY · EPISODE 15: THE FIFTEENTH RING
 * Darkness Level 15
 *
 * Inspired by (fictionalized, no real persons): United Way of
 * Greater Kansas City's 211 help line — calls up 21% this year,
 * with contacts for homelessness prevention up 129%, home
 * rehabilitation up 76%, and motel vouchers up 64% in the past
 * month, and about one in three Kansas City area households unable
 * to afford the basics (KCTV5, Dec 16, 2026). United Way's own
 * Dec 23, 2026 account adds that callers are arriving with more
 * needs per call — total identified needs up 9% and needs per
 * contact up 15% over the past six months — and that 211 answers
 * free and confidentially, 24/7, in 150 languages. Volunteers at a
 * midtown charity center spent the holiday season moving food,
 * clothing, and gifts while the line kept ringing. No real caller,
 * volunteer, or staff member is named or depicted. The fictional
 * night operator, the invented call room on this route, and the
 * Ledger pressure over the midtown corridor are invented. Streets
 * are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Headset-rack and switchboard ironwork: hands only
 *  - aero       Aero-Thermal Flight   -> Reading a building's breath: heat on, heat off
 *  - endurance  High-Altitude Endurance -> The long night on the line, call after call
 *  - pathfinder Pathfinder & Survey   -> Mapping every caller's second and third need
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep015-fifteenth-ring',
  episode: 15,
  title: 'THE FIFTEENTH RING',
  darknessLevel: 15,
  darkness: Object.freeze({
    nightShare: 0.999,
    weather: 'Christmas night in Kansas City, the snow gone to black ice in the gutters, midtown windows lit one by one like switchboard lamps, and somewhere in the city a phone ringing for the fifteenth time with nobody yet free to pick it up',
    stakes: 'Walk the midtown help corridor honestly on Christmas night: log that need in this city rose twenty-one percent this year and that every caller now carries more than one need, answer the fictional calls without inventing help that does not exist, and finish before the fifteenth line in the margin picks up a call itself — and starts answering in the caller\u2019s own voice.',
    paranormal: 'Ledger pressure: fifteen lines now. The fifteenth is a telephone line that rings in the margin at all hours, and whatever answers it has started finishing people\u2019s sentences — correctly, kindly, and one sentence too early.',
  }),
  newsHook: Object.freeze({
    source: 'United Way of Greater Kansas City 211 via KCTV5, Dec 16, 2026, and United Way GKC, Dec 23, 2026 — 211 contacts up 21% this year; homelessness prevention +129%, home rehabilitation +76%, motel vouchers +64% in the past month; about 1 in 3 KC-area households cannot afford the basics; needs per contact up 15% over six months',
    stories: ['KCTV5 reported Dec 16, 2026 that calls to United Way\u2019s 211 help line are up 21% this year as Kansas City-area families struggle to make ends meet during the holidays: contacts rose sharply in the past month for homelessness prevention programs (up 129%), home rehabilitation programs (up 76%), and motel voucher requests (up 64%), and United Way said about one in three Kansas City area households cannot afford the basics. Volunteers at a midtown charity center were helping families with food, clothing, and holiday gifts while United Way\u2019s volunteer spots through the end of the year were full. United Way\u2019s own Dec 23, 2026 account added that callers increasingly arrive with multiple needs at once — total identified needs up 9% and needs per contact up 15% over the past six months — and that 211 is free, confidential, and answered 24/7 in 150 languages (KCTV5, Dec 16, 2026; United Way of Greater Kansas City, Dec 23, 2026).'],
    fictionalized: 'No real caller, volunteer, or staff member is depicted or named, and no real call is recreated. The night operator, the call room on this route, and the five stops are fictional; only the civic situation — a help line ringing 21% more often, each ring carrying more than one need — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'endurance', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Switchboard ironwork at Linwood: check the headset rack and the old exchange frame by hand, rung logic applied to steel — a line is only as honest as the connection it hangs from.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Heat read on the Indiana leg: tell a heated home from a cold one by how the air lifts off the roofline, because utility help is the second need hiding inside almost every first one.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish on Troost: defense only, hands visible, voice low, so the last caller of the night hears a neighbor on the line and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long night on the line — Linwood to State Line in refreeze cold, call after call, without letting the fifteenth ring sound any less important than the first.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Needs survey the whole route: map each fictional caller\u2019s first need, then the second and third underneath it — rent under food, heat under rent, a ride under all of it — and log all three, not just the one that was asked for.' },
    raider: { name: 'Raider', cityUse: 'Ledge pass over Armour plus relic lore: midtown has answered its neighbors\u2019 calls for a century — parish halls, union halls, and settlement houses were this city\u2019s first switchboard, and the three-digit line is their heir.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–14.
const P = {
  linwoodPaseo: { lat: 39.068000, lon: -94.565000, label: 'Linwood Blvd & The Paseo' },
  indiana31st: { lat: 39.071000, lon: -94.543000, label: 'E 31st St & Indiana Ave' },
  broadwayArmour: { lat: 39.063000, lon: -94.591000, label: 'Broadway Blvd & Armour Blvd' },
  stateLine39th: { lat: 39.057000, lon: -94.608000, label: 'W 39th St & State Line Rd' },
  troost47th: { lat: 39.039000, lon: -94.571000, label: 'Troost Ave & E 47th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep015-fifteenth-ring',
  name: 'EP 15 · THE FIFTEENTH RING',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Twenty-one percent more calls this year. One in three households ' +
    'in this city cannot afford the basics, and the calls do not come ' +
    'one need at a time anymore — they come in stacks: rent under food, ' +
    'heat under rent, a ride under all of it, needs per caller up ' +
    'fifteen percent while the line rings around the clock, free and ' +
    'confidential, in a hundred and fifty languages. Tonight you walk ' +
    'the midtown corridor with the night operator\u2019s log: Linwood to ' +
    'Indiana, Armour to State Line — answering fictional calls, logging ' +
    'every need in each one, and inventing none of the help.',
  steps: Object.freeze([
    { type: 'reach', ...P.linwoodPaseo, say: 'Linwood and the Paseo, the west mouth of the corridor. Hands on the switchboard iron first: rack, frame, patch bay — check them the way you check a piton line, because a help line is a lifeline and lifelines get inspected by hand. The frame reads solid. Behind it the first lamp lights: a caller who asked for food and, underneath the asking, needs the rent to hold until January. You log both needs. That is the whole job tonight.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.indiana31st, say: '31st and Indiana, the heat read. Stand where the roofline air lifts and feel for the working warmth: a heated home breathes up steady, a cold one sits flat under the night. The second call on the log is a furnace question wearing a grocery question\u2019s coat, and you write it down as heat, not as food — a survey is a record, not a guess, and tonight the margin is guessing at every caller before they finish speaking.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.broadwayArmour, say: 'Broadway and Armour, the ledge pass, and the relic lore comes with the height: a century ago this corridor answered its neighbors from parish halls, union halls, and settlement-house desks — the first switchboard was a person who knew every name on the block. Three digits inherited all of that. From the ledge you can see the charity center windows still lit past midnight, volunteers moving boxes in the warm, and you log the corridor as what it is: the old network, still answering.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.stateLine39th, say: '39th and State Line, deep in the long night, the city split under your feet and the calls not splitting at all. This is the endurance leg: motel vouchers up sixty-four percent, homelessness prevention up a hundred and twenty-nine, and every ring asking whether the far end of the log matters as much as the near end. It does. You pace it out on refreezing pavement and keep the fifteenth ring exactly as important as the first.', skill: 'endurance', xp: 40 },
    { type: 'reach', ...P.troost47th, say: 'Troost and 47th, the end of the corridor, night-patrol stance to the finish: hands visible, voice low, defense only. You call the route in — calls logged, needs stacked honestly, no help invented that does not exist, and the line left ringing into hands that will really answer it. In the margin, the fifteenth line rings once more, and for tonight, nobody picks it up. A city that keeps asking for help out loud has not gone quiet. That is not the darkness. That is the part the darkness has not reached.', skill: 'blade', xp: 40 },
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
