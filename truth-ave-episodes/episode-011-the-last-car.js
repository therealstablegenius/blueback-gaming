/**
 * TRUTH AVE — KANSAS CITY · EPISODE 11: THE LAST CAR
 * Darkness Level 11
 *
 * Inspired by (fictionalized, no real persons): KCTV5 reporting
 * (updated Dec 23-24, 2026) that Kansas City-area outreach teams
 * and shelters were working to move people out of subfreezing
 * cold, with Johnson County warming centers opening Christmas
 * Day because other public buildings that normally serve as
 * warming centers are closed on holidays; and RideKC / KC
 * Streetcar holiday hours for Christmas Eve, Dec 24, 2026 —
 * streetcar service 7 a.m. to 11 p.m., an early end, with regular
 * bus service on a weekday schedule. No real person, guest, or
 * case is named or depicted. The fictional night guide, the
 * invented last-car riders, and the Ledger pressure over the
 * Main Street corridor are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on a frozen platform gate and rail
 *  - aero       Aero-Thermal Flight   -> Reading breath-fog and heat lift off a cold platform
 *  - endurance  High-Altitude Endurance -> The last-car walk the full Main Street corridor
 *  - pathfinder Pathfinder & Survey   -> Mapping which doors stay open on a holiday night
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep011-last-car',
  episode: 11,
  title: 'THE LAST CAR',
  darknessLevel: 11,
  darkness: Object.freeze({
    nightShare: 0.99,
    weather: 'Christmas Eve in Kansas City, subfreezing and still, holiday lights burning over empty sidewalks, every public lobby that warms people on an ordinary night going dark for the holiday, and one free streetcar making its final run an hour early',
    stakes: 'Ride and walk the Main Street corridor from the River Market to Cleaver Boulevard before the last streetcar ends service at 11 p.m.: log honestly which doors are open and which are closed for the holiday, guide the fictional last-car riders toward the warming places that remain, and finish the count before the eleventh line in the margin writes a name in place of an address.',
    paranormal: 'Ledger pressure: eleven lines now. The eleventh is a timetable, not a sentence — departures written in a hand that keeps moving the last one earlier, over a corridor where every closed door tonight is counted twice.',
  }),
  newsHook: Object.freeze({
    source: 'KCTV5, Dec 23-24, 2026 — Out of the cold: Kansas City-area outreach teams, shelters work to move people out of the cold; RideKC Holiday Service Hours, Christmas Eve Dec 24, 2026 (KC Streetcar 7 a.m.–11 p.m.)',
    stories: ['Outreach teams, Shelter KC and warming centers across the Kansas City metro worked to move unhoused people indoors in subfreezing temperatures, including two Johnson County warming centers opening Christmas Day, Dec 25, 9 a.m. to 5 p.m., because other public buildings that typically serve as warming centers are closed on holidays; phone charging, meals and hot drinks offered (KCTV5). RideKC listed Christmas Eve service: fixed-route bus on a regular weekday schedule and KC Streetcar 7 a.m. to 11 p.m.'],
    fictionalized: 'No real person, guest, outreach worker, or case is depicted or named. The night guide, the last-car riders, and the five stops are fictional; only the civic situation — holiday closures shrinking warming options on a subfreezing night and an early-ending last streetcar — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'endurance', 'blade']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Open-door survey at 3rd and Grand: map which lobbies, centers and shelters are actually open tonight against the real grid, not the weekday list.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at 12th and Main: hold the downtown platform calm and defense-only while the last riders sort out where they can go.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full-corridor walk to Cleaver and Main: on-foot legs drain slower while the guide stays honest past the hour the car stops running.' },
    raider: { name: 'Raider', cityUse: 'Ledge check at 31st and Main plus relic lore: this corridor carried KC streetcars for generations before this line, and its old stops still mark where people once waited out the cold.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Platform-gate ironwork at Armour and Main: free a frozen gate by hand so the morning crews have one clear way in.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Breath-fog read at the first stop: tell a waiting crowd from an empty platform by the heat lift off the shelter glass, the way a thermal is read off a ridge.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–10.
const P = {
  grand3rd: { lat: 39.109000, lon: -94.581000, label: '3rd St & Grand Blvd' },
  main12th: { lat: 39.100500, lon: -94.585500, label: 'Main St & W 12th St' },
  main31st: { lat: 39.070000, lon: -94.585900, label: 'Main St & W 31st St' },
  mainArmour: { lat: 39.063000, lon: -94.586000, label: 'Main St & Armour Blvd' },
  mainCleaver: { lat: 39.041000, lon: -94.586000, label: 'Main St & Emanuel Cleaver II Blvd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep011-last-car',
  name: 'EP 11 · THE LAST CAR',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'On Christmas Eve the city runs on a shorter clock. The free ' +
    'streetcar starts late and ends early, the lobbies that warm ' +
    'people on ordinary nights go dark for the holiday, and the ' +
    'outreach teams are out in subfreezing cold doing the counting ' +
    'nobody else will. Start at 3rd and Grand, survey the open ' +
    'doors at 12th, check the old stops at 31st, free the frozen ' +
    'gate at Armour, and finish at Cleaver — before the last car ' +
    'leaves at eleven and the eleventh line finishes its timetable.',
  steps: Object.freeze([
    { type: 'reach', ...P.grand3rd, say: '3rd and Grand, River Market, where the last run begins. Read the platform the way you would read a ridge: breath-fog over the shelter glass means people are still waiting, and waiting people need a true answer about tonight, not a weekday one. You log the real last departure twice.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.main12th, say: '12th and Main, downtown. Night-patrol stance, defense only, hands visible and voice low while the platform sorts itself out. Nobody here gets moved along into the cold for the look of an empty sidewalk. You walk each rider to the list of doors that are actually open.', skill: 'blade', xp: 35 },
    { type: 'reach', ...P.main31st, say: '31st and Main. Ledge pass above the stop, eyes over the corridor, and the relic lore comes with the height: streetcars ran this hill for generations, and the old waiting places still show where Kansas City once sheltered its own. From up here you survey which lights tonight are welcome and which are only decoration.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.mainArmour, say: 'Armour and Main. A platform gate has frozen half-shut. Up the ironwork by hand, link by link, and work it true without breaking the latch, so the morning crews have one clear way in and nobody tonight has to climb a frozen gate in the dark.', skill: 'crag', xp: 40 },
    { type: 'reach', ...P.mainCleaver, say: 'Cleaver and Main, the end of the corridor and the longest walk of the night, past the hour the car stopped running. You call the route in — doors counted honestly, riders guided to warmth that remains, platform empty and safe. In the margin, the eleventh line stays a timetable with no name in it. Tonight, an empty last car is the win. You do not write a name in it.', skill: 'endurance', xp: 40 },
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
