/**
 * TRUTH AVE — KANSAS CITY · EPISODE 13: THE SECOND STORY
 * Darkness Level 13
 *
 * Inspired by (fictionalized, no real persons): KCTV5 and KMBC
 * reporting (Dec 23, 2026) that Kansas City Fire Department crews
 * were called at 3:26 p.m. to a two-story home in the 3300 block of
 * Charlotte Street, just north of Hyde Park, and found heavy fire
 * on the second story; crews attacked with three hose lines and an
 * aerial stream from a ladder truck, stayed for hot spots, reported
 * NO injuries, and the cause remained under investigation. No real
 * resident, neighbor, firefighter, or case is named or depicted.
 * The fictional night keeper, the invented households on the block,
 * and the Ledger pressure over Hyde Park are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ladder-truck ironwork and a fire-escape climb, hands only
 *  - aero       Aero-Thermal Flight   -> Reading smoke and heat lift off a roofline at night
 *  - endurance  High-Altitude Endurance -> The long Hyde Park perimeter walk in winter air
 *  - pathfinder Pathfinder & Survey   -> Mapping which doors answered on one dark block
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep013-second-story',
  episode: 13,
  title: 'THE SECOND STORY',
  darknessLevel: 13,
  darkness: Object.freeze({
    nightShare: 0.997,
    weather: 'The night after the first snowfall in Kansas City, bitter air over Hyde Park, smoke long gone from the Charlotte Street roofline but the smell of a burned second story still sitting in the porches, and every window on the block dark except the ones watching the street',
    stakes: 'Walk the Charlotte Street block honestly the night after the fire: log that no one was hurt and that the cause is not yours to name, check the fictional neighboring doors without inventing a culprit, and finish the perimeter before the thirteenth line in the margin writes a name where the report leaves a blank.',
    paranormal: 'Ledger pressure: thirteen lines now. The thirteenth is a blank where a cause should go — and the margin keeps warming the page, as if an unnamed thing wants to be written into the empty space first.',
  }),
  newsHook: Object.freeze({
    source: 'KCTV5 / KMBC via Kansas City Fire Department, Dec 23, 2026 — two-story home fire, 3300 block of Charlotte Street, north of Hyde Park; heavy fire on second story, three hose lines and aerial stream, no injuries, cause under investigation',
    stories: ['Kansas City Fire Department crews were called at 3:26 p.m. Wednesday, Dec 23, 2026, to a two-story home in the 3300 block of Charlotte Street, just north of Hyde Park, and found heavy fire on the second story. Crews attacked with three hose lines and an aerial stream from a ladder truck and stayed nearly an hour working hot spots. No injuries were reported and the cause remained under investigation (KCTV5, Natalie Dattilio; KMBC, Sara Porter; both via KCFD, Dec 23-24, 2026).'],
    fictionalized: 'No real resident, neighbor, firefighter, or case is depicted or named, and no cause is invented. The night keeper, the doorstep households, and the five stops are fictional; only the civic situation — a neighborhood counting itself lucky the night after a second-story fire nobody was hurt in — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['crag', 'aero', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Fire-escape ironwork on the Armour leg: climb and check the iron by hand, rung by rung, the way pitons are set — and come down the moment the metal says no.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Smoke read over the Charlotte roofline: tell leftover heat lift from a cold roof by how the winter air bends above the shingles, the way a thermal is read off a ridge.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the perimeter walk: defense only, hands visible, voice low, so a keeper checking doors reads as a neighbor and never as a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full Hyde Park perimeter in below-freezing air: the long way around the block, paced, without cutting through a single yard that was not offered.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Door survey at 33rd and Charlotte: map which fictional doors answered, which stayed dark, and log the dark ones without inventing a reason for any of them.' },
    raider: { name: 'Raider', cityUse: 'Ledge check over Gillham plus relic lore: Hyde Park was one of the city\u2019s first great streetcar suburbs, and its wide porches were built for exactly the watching this block is doing tonight.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–12.
const P = {
  armourCharlotte: { lat: 39.067500, lon: -94.575500, label: 'Armour Blvd & Charlotte St' },
  charlotte33rd: { lat: 39.064000, lon: -94.575500, label: 'Charlotte St & E 33rd St' },
  gillham33rd: { lat: 39.064000, lon: -94.578500, label: 'Gillham Rd & E 33rd St' },
  charlotte36th: { lat: 39.059500, lon: -94.575500, label: 'Charlotte St & E 36th St' },
  troost36th: { lat: 39.059500, lon: -94.571500, label: 'Troost Ave & E 36th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep013-second-story',
  name: 'EP 13 · THE SECOND STORY',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Yesterday afternoon a two-story home on Charlotte Street, just ' +
    'north of Hyde Park, burned hard on its second story — three hose ' +
    'lines, a ladder truck, and by grace no one hurt. The cause is ' +
    'under investigation, which means it is not yours to guess. Tonight ' +
    'you walk the block the long way: Armour to 33rd, Gillham to 36th, ' +
    'and out at Troost — logging answered doors, cold roofs, and one ' +
    'blank line the margin wants filled before the investigators speak.',
  steps: Object.freeze([
    { type: 'reach', ...P.armourCharlotte, say: 'Armour and Charlotte, the north mouth of the block. Up the fire-escape iron by hand, rung by rung, and check it the way you would check a piton line: solid metal carries the night, tired metal ends the climb. From the landing you can see the whole street settle — porches lit, curtains still, a neighborhood doing its own quiet patrol.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.charlotte33rd, say: '33rd and Charlotte, the burned house itself, seen only from the street and only with respect. You log the two facts the day actually gave: heavy fire on the second story, and nobody hurt. No cause. No culprit. No story pasted over a family\u2019s worst afternoon. The survey marks the address as a loss, not a clue.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.gillham33rd, say: 'Gillham and 33rd, the west edge. Ledge pass above the crossing and the relic lore comes with the height: Hyde Park rose with the streetcars, all wide porches and deep lots, built so neighbors would know each other\u2019s faces. Tonight those porches are doing the job they were built for — watching over the block until it feels like a block again.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.charlotte36th, say: '36th and Charlotte, the south end, where the smoke smell finally lets go of the air. Read the rooflines the way you read a ridge at altitude: a cold roof bends no air, a warm one still breathes. Every roof on this leg reads cold, and you write that down plainly, because a true nothing is worth more tonight than an exciting something.', skill: 'aero', xp: 40 },
    { type: 'reach', ...P.troost36th, say: 'Troost and 36th, the end of the perimeter, the long walk done in winter air without one yard cut through or one door knocked twice. Night-patrol stance to the finish: hands visible, voice low, defense only. You call the block in — fire logged, no injuries, cause left blank on purpose. In the margin, the thirteenth line stays empty, because some blanks belong to the people whose job it is to fill them. Tonight, leaving it empty is the win.', skill: 'blade', xp: 40 },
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
