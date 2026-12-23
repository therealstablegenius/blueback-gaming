/**
 * TRUTH AVE — KANSAS CITY · EPISODE 7: THE UNDELIVERED
 * Darkness Level 7
 *
 * Inspired by verified local reporting from December 21, 2026 (The Beacon
 * and The Community Voice) about the Kansas City response to upcoming
 * Medicaid changes, including the December 12 Trusted Messengers training.
 * January 1 is a rule-change date, not a universal individual deadline.
 * Characters, packet, conversations, Ledger pressure and winter night are
 * fictional; no actual household, clinic, case record or eligibility is used.
 * Street points are shared 2026 Census TIGER/Line centerline vertices;
 * see sources/episode-007-tiger2026.json. Script only, not gameplay-certified.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Notice-board materials and winter safety observations
 *  - aero       Aero-Thermal Flight   -> Cold gusts funnelling down the Troost corridor
 *  - endurance  High-Altitude Endurance -> The long night messenger run on foot
 *  - pathfinder Pathfinder & Survey   -> Surveying the delivery route against the real blocks
 *  - raider     Raider                -> Route observations + lore of KC history
 *  - blade      Blade                 -> De-escalation on the public footpath
 */

export const EPISODE = Object.freeze({
  id: 'ep007-undelivered',
  episode: 7,
  title: 'THE UNDELIVERED',
  darknessLevel: 7,
  darkness: Object.freeze({
    nightShare: 0.94,
    weather: 'scripted winter night: snowbanks at the curb, cold breath, patchy wet asphalt, amber streetlight reflections; weather is dramatic staging',
    stakes: 'Carry a fictional trusted messenger\u2019s last packet of plain-language Medicaid change notices from the Health Department corridor on Troost to five fictional meeting points around Hospital Hill. Explain that changes begin January 1 and each household must check its own notice. No paperwork or personal information is collected.',
    paranormal: 'Ledger pressure: every undelivered notice in the packet gains a line in the margin overnight. Seven lines now — the seventh is addressed, in handwriting like frost, to a house the route has never listed.',
  }),
  newsHook: Object.freeze({
    source: 'The Beacon and The Community Voice, December 21, 2026',
    sources: Object.freeze([
      { publisher: 'The Beacon', date: '2026-12-21', url: 'https://thebeaconnews.org/stories/2026/12/21/kansas-city-leaders-worry-that-people-will-lose-medicaid-next-year/' },
      { publisher: 'The Community Voice', date: '2026-12-21', url: 'https://www.communityvoiceks.com/2026/12/21/medicaid-snap-changes-stay-covered-kc/' },
      { publisher: 'Kansas City Health Department', url: 'https://www.kcmo.gov/city-hall/departments/health/medicaid-changes' },
    ]),
    stories: ['Local health organizations prepared trusted messengers ahead of January 2027 Medicaid changes. Reporting describes changes to community engagement and eligibility reviews for some beneficiaries. Individual renewal dates and eligibility vary.'],
    fictionalized: 'The story, locations of interactions, dialogue and characters are fictional. No real person, household or clinic is identified. Players are referred to official public information rather than offered eligibility advice.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'blade', 'raider', 'crag', 'endurance']),
  skills: Object.freeze({
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey at 24th & Troost: read the delivery packet against the real blocks before the ice fog thickens and the porch lights go out.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the Forest Ave leg: keep the packet dry and the street calm, defense only, winnable without fighting.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The southbound leg of Troost: account for winter walking time.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Notice-board ironwork at the fictional Holmes meeting point: observe weathering from the public street.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Read the wind on the Cherry Street approach; the mission does not require climbing or entering hospital property.' },
    raider: { name: 'Raider', cityUse: 'At Cherry and 20th, read the story card about Hospital Hill. Keep the route on public streets.' },
  }),
});

// Shared TIGER/Line centerline vertices; source evidence in sources/episode-007-tiger2026.json.
const P = {
  troost24th: { lat: 39.083677, lon: -94.570650, label: 'Troost Ave & E 24th St' },
  forest24th: { lat: 39.083633, lon: -94.569341, label: 'Forest Ave & E 24th St' },
  cherry20th: { lat: 39.088810, lon: -94.576821, label: 'Cherry St & E 20th St' },
  holmes25th: { lat: 39.081530, lon: -94.575987, label: 'Holmes St & E 25th St' },
  troost27th: { lat: 39.077726, lon: -94.570970, label: 'Troost Ave & E 27th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep007-undelivered',
  name: 'EP 7 · THE UNDELIVERED',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'December 2026. Local health groups have trained trusted messengers ahead of the January Medicaid changes. ' +
    'A fictional volunteer has five stops left around Hospital Hill. Meet Nia at Troost and 24th; ' +
    'carry public information cards to Forest, Cherry and Holmes, then close the route at Troost and 27th. ' +
    'Each person must confirm their own renewal date through official channels. Stay on public streets. ' +
    'The seventh line in the packet is the Ledger’s fiction, and it is yours to investigate.',
  steps: Object.freeze([
    { type: 'reach', ...P.troost24th, say: 'Nia, fictional volunteer: Five meeting points. Keep the envelopes dry. The new rules start January 1; that is not everybody’s renewal date. Nobody asks for a name, case number or document tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.forest24th, say: 'Calvin, fictional neighbor: My notice is hard to follow. Nia: Keep it private. Check your own date with Missouri DSS or the Health Department. Take this public information card. The margin gains another line.', skill: 'blade', xp: 35 },
    { type: 'reach', ...P.cherry20th, say: 'Ruth, fictional courier: Cherry and 20th. The hill looks different from the map at night. Stay on the public sidewalk; no shortcuts through hospital grounds. The packet now carries a seventh line that was never printed.', skill: 'raider', xp: 40 },
    { type: 'reach', ...P.holmes25th, say: 'Marlon, fictional volunteer: You made it to Holmes and 25th. Leave a public resource card with me. No personal papers, no eligibility promises. The Ledger’s fictional seventh line is addressed to tomorrow.', skill: 'crag', xp: 40 },
    { type: 'reach', ...P.troost27th, say: 'Nia: Last stop. Five fictional meeting points completed. Keep your own renewal date and use the city’s official information. The seventh line is still blank. We close the route and walk back by the public streets.', skill: 'endurance', xp: 40 },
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
