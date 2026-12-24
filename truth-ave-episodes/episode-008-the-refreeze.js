/**
 * TRUTH AVE — KANSAS CITY · EPISODE 8: THE REFREEZE
 * Darkness Level 8
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news
 * release, Dec 23, 2026 (kcmo.gov) — "Crews Responding to Winter Weather
 * in Kansas City": snow crews began 24-hour operations at midnight on
 * Wednesday, December 23, continuing at least through Thursday,
 * December 24, with the priority on addressing refreezing on streets,
 * bridges, and overpasses; bulky item pickups were canceled so crews
 * could support snow operations, recycling drop-off centers were closed
 * that day, and residents were asked to wait until 24 hours after snow
 * stops falling before reporting slick spots through myKCMO so routes
 * can be completed first. All characters, the night checker, the chalk
 * marks, and the Ledger pressure over the 39th Street corridor are
 * fictional. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on bridge rails and salt-bin lids
 *  - aero       Aero-Thermal Flight   -> Bridge-deck gusts and corridor wind shear
 *  - endurance  High-Altitude Endurance -> The all-night refreeze watch on foot
 *  - pathfinder Pathfinder & Survey   -> Surveying the refreeze route against the real blocks
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep008-refreeze',
  episode: 8,
  title: 'THE REFREEZE',
  darknessLevel: 8,
  darkness: Object.freeze({
    nightShare: 0.96,
    weather: 'second-night refreeze, black ice sheeting the 39th Street corridor after the day storm, bridge decks colder than the streets they carry, breath fog, salt dust hanging in still air',
    stakes: 'Walk a fictional night checker\u2019s refreeze route along 39th Street and down to Volker and Troost before dawn: chalk every sheeting corner, every slick bridge approach, and every dark crossing, so the morning crews \u2014 running 24-hour operations since midnight \u2014 hit the ice that re-formed after the plows passed, not the ice that was already cleared.',
    paranormal: 'Ledger pressure: the ice on this corridor does not melt where the margin is written. Eight lines now \u2014 the eighth is forming under your feet, in frost, spelling a street the checker\u2019s route has never listed, in a hand that writes from underneath the ice.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news release, Dec 23, 2026 \u2014 Crews Responding to Winter Weather in Kansas City',
    stories: ['Kansas City snow crews in 24-hour operations from midnight Wednesday, December 23, 2026, continuing at least through Thursday, December 24, priority on refreezing on streets, bridges and overpasses; bulky item pickups canceled Dec 23 so crews could support snow operations; recycling drop-off centers closed that day; residents asked to wait 24 hours after snow stops to report slick spots via myKCMO'],
    fictionalized: 'No real person is depicted. The night checker, the chalk route, and the five stops are invented; only the civic situation \u2014 a city running round-the-clock snow operations against a second-night refreeze \u2014 is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['aero', 'pathfinder', 'endurance']),
  skills: Object.freeze({
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Bridge-deck gust hop at Main and 39th: read the corridor wind shear where the deck runs colder than the street and the ice comes back first.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey at Broadway and 39th: read the checker\u2019s chalk map against the real blocks before the refreeze erases the morning\u2019s work.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The all-night watch on foot from 39th down to Volker: on-foot legs drain slower while the temperature keeps falling.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Salt-bin ironwork at The Paseo: climb the bin frame and free a frozen lid by hand so the last grit on the route can be scattered.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the Prospect leg: keep the chalk dry and the crossing calm, defense only, winnable without fighting.' },
    raider: { name: 'Raider', cityUse: 'Ledge pass at Volker plus relic lore: the old streetcar ran this corridor long before the plows \u2014 the route card keeps an older column for the rails under the ice.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–7.
const P = {
  main39th: { lat: 39.057000, lon: -94.585700, label: 'Main St & E 39th St' },
  broadway39th: { lat: 39.057000, lon: -94.590800, label: 'Broadway Blvd & W 39th St' },
  paseo39th: { lat: 39.057000, lon: -94.565500, label: 'The Paseo & E 39th St' },
  prospect39th: { lat: 39.057000, lon: -94.554500, label: 'Prospect Ave & E 39th St' },
  troostVolker: { lat: 39.039500, lon: -94.571500, label: 'Troost Ave & Volker Blvd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep008-refreeze',
  name: 'EP 8 · THE REFREEZE',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The plows did their work in daylight. The ice is doing its work now. ' +
    'Crews have run 24 hours since midnight with one priority \u2014 the ' +
    'refreeze on streets, bridges, and overpasses \u2014 and one checker\u2019s ' +
    'chalk route along 39th Street never got called in. Start at Main and ' +
    '39th, walk Broadway, The Paseo, and Prospect, scatter the last grit, ' +
    'and finish at Volker and Troost before dawn \u2014 before the eighth ' +
    'line in the margin finishes writing itself from underneath the ice.',
  steps: Object.freeze([
    { type: 'reach', ...P.main39th, say: 'Main and 39th. The deck approach is colder than the street behind you and already glassing over. You ride the gust shear across the approach, land past the sheet ice, and chalk the first corner: REFREEZE, in letters big enough for a plow cab.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.broadway39th, say: 'Broadway and 39th, Westport\u2019s dark edge. Survey the chalk map against the real blocks: five stops, one corridor, and a morning route that only works if tonight\u2019s marks survive until the crews roll. Behind you, the first chalk corner is already frosting over at the edges.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.paseo39th, say: 'The salt bin at The Paseo and 39th is latched frozen, last grit on the route inside. Up the bin frame, free the lid by hand, link by link, and scatter the crossing by handfuls. The margin adds its eighth line \u2014 from underneath, so the letters read backwards.', skill: 'crag', xp: 40 },
    { type: 'reach', ...P.prospect39th, say: 'Prospect and 39th. Night-patrol stance at the dark crossing, chalk inside your coat against the cold. You walk two fictional neighbors across the sheet ice by lantern light and read the rule aloud: wait a full day after the snow stops before you report the slick spots \u2014 let the routes finish first.', skill: 'blade', xp: 40 },
    { type: 'reach', ...P.troostVolker, say: 'Volker and Troost, above the old streetcar\u2019s buried run. Ledge pass down the corridor\u2019s last rise, then the long walk in: route called in, every mark standing, dawn coming up grey. The eighth line stays unfinished \u2014 a street name with no street attached. Yet. You do not step on the ice where it formed.', skill: 'endurance', xp: 40 },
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
