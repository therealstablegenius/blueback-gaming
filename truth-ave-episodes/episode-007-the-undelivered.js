/**
 * TRUTH AVE — KANSAS CITY · EPISODE 7: THE UNDELIVERED
 * Darkness Level 7
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news
 * release, Dec 15, 2026 (kcmo.gov) — "Health Dept. Acts on Medicaid
 * Changes": with new Medicaid requirements taking effect January 1, 2027,
 * the Kansas City Health Department formed an HR1 Policy Changes Planning
 * and Information Work Group, pointed residents to KCMO.gov/medicaid, and
 * held a Trusted Messengers Training at the Health Department on
 * December 12 to help residents understand new community-engagement
 * requirements and eligibility reviews moving to every six months, so
 * nobody loses coverage for missing a notice they never understood.
 * All characters, the messenger, the undelivered packet, and the Ledger
 * pressure over Hospital Hill are fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on the clinic gate and notice-board frames
 *  - aero       Aero-Thermal Flight   -> Cold gusts funnelling down the Troost corridor
 *  - endurance  High-Altitude Endurance -> The long night messenger run on foot
 *  - pathfinder Pathfinder & Survey   -> Surveying the delivery route against the real blocks
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep007-undelivered',
  episode: 7,
  title: 'THE UNDELIVERED',
  darknessLevel: 7,
  darkness: Object.freeze({
    nightShare: 0.94,
    weather: 'deep winter night, blowing snow left from the day storm, streetlights haloed in ice fog, mail slots frozen, breath fog on every porch',
    stakes: 'Carry a fictional trusted messenger\u2019s last packet of plain-language Medicaid change notices from the Health Department corridor on Troost to five stops around Hospital Hill before the January 1 rules take effect, hand-delivering each one and reading the deadline aloud — because a notice nobody receives is a deadline nobody can meet.',
    paranormal: 'Ledger pressure: every undelivered notice in the packet gains a line in the margin overnight. Seven lines now — the seventh is addressed, in handwriting like frost, to a house the route has never listed.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news release, Dec 15, 2026 — Health Dept. Acts on Medicaid Changes; KCTV5 coverage of Missouri Medicaid changes starting Jan. 1 carried in local reporting',
    stories: ['Kansas City Health Department acting ahead of new Medicaid requirements taking effect January 1, 2027 — HR1 Policy Changes Planning and Information Work Group, KCMO.gov/medicaid information, Trusted Messengers Training held at the Health Department December 12, eligibility reviews moving to every six months for the adult expansion group'],
    fictionalized: 'No real person is depicted. The messenger, the packet, and the five stops are invented; only the civic situation — a health department racing a January 1 rule change so residents do not lose coverage over a missed or misunderstood notice — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'blade', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey at 24th & Troost: read the delivery packet against the real blocks before the ice fog thickens and the porch lights go out.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the Forest Ave leg: keep the packet dry and the street calm, defense only, winnable without fighting.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long run south on Troost carrying the packet against the corridor wind: on-foot legs drain slower while the deadline clock runs.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Gate ironwork at Holmes: climb the clinic gate frame and free a frozen notice-board latch by hand so the last posting can go up.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Corridor-gust hop over the 22nd Street service cut when the wind funnels between the hospital towers.' },
    raider: { name: 'Raider', cityUse: 'Ledge pass at Cherry plus relic lore: Hospital Hill\u2019s wards stood here long before the packet — the route card keeps an older column for the buildings that served this hill first.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–6.
const P = {
  troost24th: { lat: 39.085500, lon: -94.571500, label: 'Troost Ave & E 24th St' },
  forest24th: { lat: 39.085500, lon: -94.567800, label: 'Forest Ave & E 24th St' },
  holmes25th: { lat: 39.084200, lon: -94.576800, label: 'Holmes St & E 25th St' },
  cherry22nd: { lat: 39.088300, lon: -94.578300, label: 'Cherry St & E 22nd St' },
  troost27th: { lat: 39.081200, lon: -94.571500, label: 'Troost Ave & E 27th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep007-undelivered',
  name: 'EP 7 · THE UNDELIVERED',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'New Medicaid rules land January 1 — new reporting, reviews every six ' +
    'months — and the Health Department has been training trusted messengers ' +
    'so nobody loses coverage over a notice they never saw. One messenger\u2019s ' +
    'last packet never went out: five plain-language notices, still sealed, ' +
    'still warm from the copier. Start at Troost and 24th, walk the packet ' +
    'through Hospital Hill — Forest, Holmes, Cherry — and finish at 27th ' +
    'and Troost, reading every deadline aloud at every door, before the ' +
    'seventh line in the margin delivers itself.',
  steps: Object.freeze([
    { type: 'reach', ...P.troost24th, say: 'Troost and 24th, outside the Health Department corridor. Survey the packet against the real blocks: five notices, five stops, one week of rules left. The top envelope is already heavier than paper should be.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.forest24th, say: 'Forest and 24th. Night-patrol stance, packet inside your coat against the blowing snow. You read the first deadline aloud to an empty porch — January 1, reviews every six months — and somewhere a porch light that was off comes on.', skill: 'blade', xp: 35 },
    { type: 'reach', ...P.holmes25th, say: 'The clinic notice board at Holmes and 25th is latched frozen, last posting space empty. Up the gate frame, free the latch by hand, link by link, and pin the third notice where the whole hill can read it. The margin adds its seventh line — addressed, not signed.', skill: 'crag', xp: 40 },
    { type: 'reach', ...P.cherry22nd, say: 'Ledge pass over the service cut at Cherry and 22nd. Below you, the older hill: wards and clinics that served these blocks before any packet existed. The route card has a column for them. The seventh line now has a street number — this street\u2019s.', skill: 'raider', xp: 40 },
    { type: 'reach', ...P.troost27th, say: '27th and Troost. Last notice delivered by hand, deadline read aloud, receipt signed in your own handwriting — not frost. The seventh line stays addressed to a house that does not exist yet. Yet is doing a lot of work in that sentence. You walk home the long way, checking every porch.', skill: 'endurance', xp: 40 },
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
