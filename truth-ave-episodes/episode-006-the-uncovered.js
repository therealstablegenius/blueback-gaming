/**
 * TRUTH AVE — KANSAS CITY · EPISODE 6: THE UNCOVERED
 * Darkness Level 6
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news
 * release, Dec 18, 2026 (kcmo.gov) — "Drink Safety Resources": as students
 * finished finals and residents gathered for holiday celebrations, the
 * Kansas City Health Department's RENEW KC team began distributing
 * prevention supplies in December — drink-drugging detection strips,
 * disposable drink covers, and medication deactivation pouches — with
 * outreach in the Power & Light and 18th & Vine districts, alongside its
 * existing naloxone and fentanyl test strip work. The department cautions
 * the strips cannot identify every substance and a negative test does not
 * guarantee a drink is safe. All characters, the outreach runner, the
 * untouched glasses, and the Ledger pressure over downtown are fictional.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on venue gates and service frames
 *  - aero       Aero-Thermal Flight   -> Cold gusts funnelled between downtown towers
 *  - endurance  High-Altitude Endurance -> The long night outreach run on foot
 *  - pathfinder Pathfinder & Survey   -> Surveying the outreach route before crowds thicken
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep006-uncovered',
  episode: 6,
  title: 'THE UNCOVERED',
  darknessLevel: 6,
  darkness: Object.freeze({
    nightShare: 0.92,
    weather: 'deep winter night, holiday crowds thinning after midnight, tower wind, breath fog, wet pavement reflecting half-lit signs',
    stakes: 'Carry a fictional outreach runner\u2019s restock kit — drink covers, detection strips, and medication pouches — from Power & Light through the Crossroads to the 18th & Vine district before the last venues close, checking every stop on the route card by hand while the city celebrates around you.',
    paranormal: 'Ledger pressure: every glass left uncovered too long gathers condensation in the shape of a letter. Six lines now in the margin — the sixth spells nothing yet, but the letters are learning to wait until nobody is watching the glass.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news release, Dec 18, 2026 — Drink Safety Resources; KCTV5 reporting carried in local coverage Dec 18, 2026',
    stories: ['Kansas City Health Department RENEW KC team distributing drink covers, drink-drugging detection strips and medication deactivation pouches in December, with outreach in the Power & Light and 18th & Vine districts during finals week and holiday celebrations'],
    fictionalized: 'No real person is depicted. The outreach runner, the route card, and the untouched glasses are invented; only the civic situation — a health department handing out drink-safety supplies in entertainment districts on holiday nights — is drawn from the news. No tampering method is described; the mission is prevention and delivery only.',
  }),
  skillsExercised: Object.freeze(['blade', 'pathfinder', 'raider']),
  skills: Object.freeze({
    blade: { name: 'Blade', cityUse: 'Night-patrol stance through the Power & Light crowds: keep the kit moving and people at ease, defense only, winnable without fighting.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey at Walnut: read the outreach route card against the real blocks before the crowd thickens and the signs go half-dark.' },
    raider: { name: 'Raider', cityUse: 'Ledge pass at Truman & Grand plus relic lore: the Vine district\u2019s music history is written on these walls — the route card keeps an older column for the clubs that stood here first.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Gate ironwork at Highland: climb the service gate frame and free a frozen latch by hand so the last stop can lock up safe.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Tower-gust hop over the 14th Street service gap when the wind funnels between the downtown towers.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long run east: on-foot legs from downtown to the Vine district drain slower while carrying the restock kit against the tower wind.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–5.
const P = {
  grand14th: { lat: 39.097159, lon: -94.581041, label: 'Grand Blvd & E 14th St' },
  walnut13th: { lat: 39.098552, lon: -94.582132, label: 'Walnut St & E 13th St' },
  grandTruman: { lat: 39.088200, lon: -94.580800, label: 'Grand Blvd & E Truman Rd' },
  highland18th: { lat: 39.089300, lon: -94.562200, label: 'E 18th St & Highland Ave' },
  vine19th: { lat: 39.087800, lon: -94.562800, label: 'E 19th St & Vine St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep006-uncovered',
  name: 'EP 6 · THE UNCOVERED',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Finals are done, the holiday crowds are out, and the health department\u2019s ' +
    'outreach teams are handing out drink covers, detection strips, and ' +
    'medication pouches across the entertainment districts. One runner\u2019s ' +
    'restock kit never made its last circuit — the route card is still on the ' +
    'first bar, unsigned. Start at Grand and 14th in Power & Light, survey ' +
    'the route at Walnut, cross at Truman, free the frozen gate at Highland, ' +
    'and finish the circuit at 19th and Vine — before the sixth line in the ' +
    'margin learns to spell what was left uncovered.',
  steps: Object.freeze([
    { type: 'reach', ...P.grand14th, say: 'Power & Light, Grand and 14th. Night-patrol stance through the crowd: kit on your shoulder, hands visible, nobody startled. The route card\u2019s first box is already ticked — in handwriting that is still drying.', skill: 'blade', xp: 35 },
    { type: 'reach', ...P.walnut13th, say: 'Survey the route at Walnut and 13th: five stops, two districts, one hour of open doors left. A strip from the kit reads clear on plain water. Clear is not a promise — the department says so itself. You write that on the card, word for word.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.grandTruman, say: 'Ledge pass over the service wall at Truman and Grand. Below you, the older city: streetcar ground, club ground. The route card has a column for the places that stood here first. The margin adds its sixth line — a single letter, patient as condensation.', skill: 'raider', xp: 40 },
    { type: 'reach', ...P.highland18th, say: 'The last Vine-district stop cannot lock up: its service gate latch is frozen shut. Up the gate frame, free it by hand, link by link. Somewhere behind you a glass has been sitting uncovered a long time, and the letters on it have stopped forming.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.vine19th, say: '19th and Vine. You sign the route card yourself — every stop checked, every kit delivered, the health department\u2019s own caution written on the back: a negative test guarantees nothing, so watch each other\u2019s glasses. The sixth line stays one letter long. Tonight, that is enough.', skill: 'endurance', xp: 40 },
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
