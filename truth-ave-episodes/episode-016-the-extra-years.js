/**
 * TRUTH AVE — KANSAS CITY · EPISODE 16: THE EXTRA YEARS
 * Darkness Level 16
 *
 * Inspired by (fictionalized, no real persons): election certificates
 * for all 163 Missouri House members were printed with four-year
 * terms, though the Missouri Constitution sets House terms at two
 * years; a follow-up apology then named January 4, 2027 as the
 * swearing-in date when lawmakers are due to be sworn in on
 * January 6, 2027, and corrected certificates are required before
 * members can take their seats (The Kansas City Star, Dec 22, 2026,
 * via The Kansas City Record, Dec 24, 2026). No real officeholder,
 * clerk, or lawmaker is named or depicted. The fictional night
 * clerk, the invented certificate room on this route, and the
 * Ledger pressure over the downtown civic corridor are invented.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Seal-press and binding ironwork: hands only
 *  - aero       Aero-Thermal Flight   -> Reading a records room's breath: heat on, heat off
 *  - endurance  High-Altitude Endurance -> The long recount night, certificate after certificate
 *  - pathfinder Pathfinder & Survey   -> Mapping every wrong date to the line that spawned it
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep016-extra-years',
  episode: 16,
  title: 'THE EXTRA YEARS',
  darknessLevel: 16,
  darkness: Object.freeze({
    nightShare: 0.999,
    weather: 'Christmas night downtown, the civic buildings dark except for one records floor lit green-white, certified mail sacks stacked by the elevator, and every clock in the corridor quietly agreeing it is a date that has not happened yet',
    stakes: 'Walk the downtown civic corridor honestly on Christmas night: log that one hundred sixty-three certificates carried two extra years the constitution never granted and that the correction itself named the wrong day, verify each fictional certificate against the two-year line, and finish before the margin finishes the set — and starts seating people in years that do not belong to them.',
    paranormal: 'Ledger pressure: sixteen lines now. The sixteenth is a term of office that keeps extending itself in the margin, two quiet years at a time, and whatever holds it has started practicing a signature that is almost, but not quite, a clerk\u2019s.',
  }),
  newsHook: Object.freeze({
    source: 'Missouri House election certificates via The Kansas City Star, Dec 22, 2026, and The Kansas City Record, Dec 24, 2026 — certificates for all 163 House members printed 4-year terms; the constitution sets 2-year terms; a follow-up message named Jan 4, 2027 for swearing-in, due Jan 6, 2027; corrected certificates required before members can take their seats',
    stories: ['The Kansas City Star reported Dec 22, 2026 that election certificates signed for all 163 Missouri House members stated four-year terms, even though the Missouri Constitution elects House members to two-year terms; a follow-up apology message then named January 4, 2027 as the swearing-in date, when lawmakers are due to be sworn in on January 6, 2027. Corrected certificates are required before the members can take their seats, and a Kansas City representative questioned why the originals were sent by certified mail to all 163 members (The Kansas City Star, Dec 22, 2026; summarized by The Kansas City Record, Dec 24, 2026).'],
    fictionalized: 'No real officeholder, clerk, or lawmaker is depicted or named, and no real certificate is recreated. The night clerk, the certificate room on this route, and the five stops are fictional; only the civic situation — a whole chamber\u2019s paperwork carrying two extra years and a correction carrying the wrong date — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Seal-press ironwork at City Hall: work the old embossing press and binding frame by hand, rung logic applied to steel — a seal is only as honest as the die it was struck from.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Records-room breath read on the Grand leg: a room full of fresh paper and hot copiers breathes differently from an archive at rest, and the difference tells you which stacks were printed tonight.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish on Troost: defense only, hands visible, voice low, so the last watcher on the corridor sees a neighbor checking the record and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long recount night — Oak to Troost, certificate after certificate, without letting the hundred-and-sixty-third check run any sloppier than the first.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Date survey the whole route: trace each wrong year and each wrong day back to the line that spawned it, and log the true line beside it — two years, the sixth of January — every time, without exception.' },
    raider: { name: 'Raider', cityUse: 'Ledge pass over 11th plus relic lore: this corridor has kept the city\u2019s paper for a century — charter, deed, and roll — and the oldest lesson in its stone is that a record outlives the hand that wrote it, so the hand had better write it true.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–15.
const P = {
  oak12th: { lat: 39.099500, lon: -94.578500, label: 'Oak St & E 12th St' },
  grand11th: { lat: 39.101500, lon: -94.581000, label: 'Grand Blvd & E 11th St' },
  walnut9th: { lat: 39.105000, lon: -94.583000, label: 'Walnut St & E 9th St' },
  central11th: { lat: 39.102000, lon: -94.585500, label: 'Central St & W 11th St' },
  troost12th: { lat: 39.100000, lon: -94.571000, label: 'Troost Ave & E 12th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep016-extra-years',
  name: 'EP 16 · THE EXTRA YEARS',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'One hundred sixty-three certificates, and every one of them ' +
    'carried two years that were never granted: four printed where ' +
    'the constitution writes two. Then the correction came, and the ' +
    'correction named the wrong day — the fourth for the sixth — so ' +
    'now a whole chamber waits on paper that has to be done again ' +
    'before anyone can sit down. Tonight you walk the civic corridor ' +
    'with the night clerk\u2019s log: Oak to Grand, Walnut to Central — ' +
    'verifying fictional certificates against the true line, logging ' +
    'every wrong year and every wrong day, and granting none of them.',
  steps: Object.freeze([
    { type: 'reach', ...P.oak12th, say: 'Oak and 12th, under City Hall, the south mouth of the corridor. Hands on the seal press first: die, frame, handle — check them the way you check a piton line, because a seal is a promise struck in metal and promises get inspected by hand. The die reads true. The paper stacked beside it does not: four years, printed clean, where the charter line says two. You log the first wrong year. That is the whole job tonight.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.grand11th, say: 'Grand and 11th, the date survey. Lay the fictional certificates out in order and trace each error to its source line: the term that doubled, the apology that moved a swearing-in two days early. A survey is a record, not a rumor, so you write the true line beside every false one — two years, the sixth of January — and in the margin of the log, something writes a third date underneath yours, in handwriting that is learning.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.walnut9th, say: 'Walnut and 9th, the ledge pass, and the relic lore comes with the height: a century of this city\u2019s paper has moved through these blocks — charters, deeds, rolls of names — and every stone cornice up here was cut by someone who knew the record would outlive the hand. From the ledge you can see the one lit records floor, a figure moving stack to stack, re-printing. You log the corridor as what it is: the place where the city promises itself, in writing.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.central11th, say: 'Central and 11th, by the library, deep in the long recount. This is the endurance leg: a hundred sixty-three certificates to verify, each one a person the voters chose for exactly two years and not a day more, and the temptation at number ninety is to start trusting the stack. You do not. You pace it out in the Christmas-night cold and keep the last check exactly as careful as the first.', skill: 'endurance', xp: 40 },
    { type: 'reach', ...P.troost12th, say: 'Troost and 12th, the east end of the corridor, night-patrol stance to the finish: hands visible, voice low, defense only. You call the route in — certificates verified, extra years struck, the true date logged, and the corrected set left ready for hands that will really sign it. In the margin, the sixteenth line offers you two extra years of your own, blank and waiting. You close the log on it, unsigned. Time that was not granted is not time anyone gets to keep. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
