/**
 * TRUTH AVE — KANSAS CITY · EPISODE 17: THE SAFETY NET
 * Darkness Level 17
 *
 * Inspired by (fictionalized, no real persons): Kansas City is
 * changing how healthcare providers qualify for funding through its
 * Safety Net Provider Program, replacing longstanding funding
 * arrangements with a competitive application process. Applications
 * opened December 9, 2026 and close January 25, 2027; the change
 * follows City Council Resolution 260822 (adopted October 1, 2026),
 * current services continue uninterrupted, and new contracts are
 * scheduled to begin May 1, 2028 (City of Kansas City news release,
 * kcmo.gov, Dec 9, 2026). No real provider, clinic, official, or
 * patient is named or depicted. The fictional night registrar, the
 * invented qualification ledger on this route, and the Ledger
 * pressure over Hospital Hill are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork of the old hospital gates: hands only
 *  - aero       Aero-Thermal Flight   -> Reading a clinic corridor's breath: heat on, heat off
 *  - endurance  High-Altitude Endurance -> The long qualification night, file after file
 *  - pathfinder Pathfinder & Survey   -> Tracing every struck name back to the line that struck it
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep017-safety-net',
  episode: 17,
  title: 'THE SAFETY NET',
  darknessLevel: 17,
  darkness: Object.freeze({
    nightShare: 0.999,
    weather: 'Christmas night on Hospital Hill, the clinic windows dark floor by floor as the holiday shutdown takes them, one qualification office still lit on the ridge, and the wind off the bluff carrying the smell of snow that has already fallen somewhere else',
    stakes: 'Walk the Hospital Hill corridor honestly on Christmas night: log that the safety net is being re-woven by competition — every longtime provider re-qualifying from zero, applications due January 25, services promised uninterrupted — verify each fictional provider file against the standard, and finish before the margin finishes the list — and starts striking names that were never struck.',
    paranormal: 'Ledger pressure: seventeen lines now. The seventeenth is a roster of the healed that keeps editing itself in the margin, one name fading at a time, and whatever holds the pen has learned to write in the small, neat hand of an eligibility form.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City news release, kcmo.gov, Dec 9, 2026 — Health Department opens a new competitive process for Safety-Net Healthcare Providers: Health Levy funding applications opened Dec 9, 2026, close Jan 25, 2027, under Resolution 260822 (adopted Oct 1, 2026); existing services continue; new contracts begin May 1, 2028',
    stories: ['Kansas City is changing how healthcare providers qualify for funding through its Safety Net Provider Program, replacing longstanding funding arrangements with a competitive application process. Beginning December 9, 2026, eligible providers within city limits can submit qualifications through the City\u2019s Request for Supplier Qualifications process, with applications accepted through January 25, 2027. The change follows the City Council\u2019s adoption of Resolution 260822 on October 1, 2026; current services will not be interrupted, and new contracts are scheduled to begin May 1, 2028 (City of Kansas City, kcmo.gov, Dec 9, 2026).'],
    fictionalized: 'No real provider, clinic, official, or patient is depicted or named, and no real application is recreated. The night registrar, the qualification ledger on this route, and the five stops are fictional; only the civic situation — a whole safety net re-qualifying at once, on a deadline, with care promised uninterrupted in the meantime — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['crag', 'aero', 'pathfinder']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Gate ironwork on Hospital Hill: work the old hospital gate latches and railing frames by hand, rung logic applied to steel — a net is only as honest as the knots it was tied with.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Corridor breath read on the Holmes leg: a clinic floor still seeing patients breathes warm and uneven; a floor shut for the holiday breathes cold and flat, and the difference tells you which doors are truly still open tonight.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish on the Paseo: defense only, hands visible, voice low, so the last watcher on the ridge sees a neighbor checking the roster and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long qualification night — Charlotte to the Paseo, file after file, without letting the last review run any sloppier than the first.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Roster survey the whole route: trace each faded name back to the line that faded it, and log the true standard beside it — qualified on the record, services uninterrupted — every time, without exception.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over 24th plus relic lore: this hill has carried the city\u2019s sick for generations, through every name the hospitals have worn, and the oldest lesson in its stone is that a net is not the rope — it is the promise that someone is holding the other end.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–16.
const P = {
  charlotte24th: { lat: 39.084500, lon: -94.575500, label: 'Charlotte St & E 24th St' },
  holmes24th: { lat: 39.084500, lon: -94.578000, label: 'Holmes St & E 24th St' },
  gillham24th: { lat: 39.084500, lon: -94.580500, label: 'Gillham Rd & E 24th St' },
  troost25th: { lat: 39.083500, lon: -94.571000, label: 'Troost Ave & E 25th St' },
  paseo24th: { lat: 39.084500, lon: -94.563500, label: 'The Paseo & E 24th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep017-safety-net',
  name: 'EP 17 · THE SAFETY NET',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'For years the safety net just held: the same providers, the ' +
    'same funding, renewed on trust. Now the city has opened the ' +
    'whole net to competition — every provider re-qualifying from ' +
    'zero, applications in by January 25, services promised ' +
    'uninterrupted while the weaving is redone. Tonight you walk ' +
    'Hospital Hill with the night registrar\u2019s roster: Charlotte ' +
    'to Holmes, Gillham to Troost — verifying fictional provider ' +
    'files against the standard, logging every name the margin ' +
    'tries to fade, and striking none of them yourself.',
  steps: Object.freeze([
    { type: 'reach', ...P.charlotte24th, say: 'Charlotte and 24th, at the foot of Hospital Hill, the south gate of the corridor. Hands on the old gate iron first: latch, hinge, frame — check them the way you check a piton line, because a net is a promise tied in knots and promises get inspected by hand. The iron holds. The roster in the registrar\u2019s box does not: the first name on it is already fading, ink thinning like it was never approved. You log the name exactly as written. That is the whole job tonight.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.holmes24th, say: 'Holmes and 24th, the corridor breath read. Press your palm to the clinic wall the way you read a thermal on the mountain: this floor breathes warm and uneven — patients still being seen on Christmas night, care uninterrupted, just as promised. The floor above breathes cold and flat, shut for the holiday. In the margin of the roster, something notes which floors are warm, in handwriting that is learning triage.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.gillham24th, say: 'Gillham and 24th, the roster survey. Lay the fictional provider files out in order and trace each faded name back to the line that faded it: a deadline moved, a standard rewritten, a whole net re-woven at once. A survey is a record, not a rumor, so you write the true standard beside every mark — qualified on the record, services uninterrupted, applications due the twenty-fifth of January — and the fading stops wherever your pen has been.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.troost25th, say: 'Troost and 25th, the ridge pass, and the relic lore comes with the height: this hill has carried the city\u2019s sick for generations, through every name its hospitals have worn, and every generation has had to decide again whether the net holds. From the ridge you can see the one lit qualification office, a figure moving file to file, re-inking. You log the hill as what it is: the place where the city promises the vulnerable, in writing, that someone is holding the other end.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.paseo24th, say: 'The Paseo and 24th, the east end of the corridor, deep in the long qualification night and night-patrol stance to the finish: hands visible, voice low, defense only. Every file reviewed as carefully at the end as at the start, because the last name on a roster is a person exactly as much as the first. You call the route in: files verified, faded names restored to the record, the net logged whole. In the margin, the seventeenth line offers you a shorter list, cleaner and cheaper, with whole blocks of the city quietly missing. You close the roster on it, unsigned. A net with holes cut on purpose is not a net. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
