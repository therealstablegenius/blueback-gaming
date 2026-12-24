/**
 * TRUTH AVE — KANSAS CITY · EPISODE 5: THE UNCOLLECTED
 * Darkness Level 5
 *
 * Inspired by (fictionalized, no real persons): City of Kansas City news
 * release, Dec 17, 2026 (kcmo.gov) — "Kansas City Extends Leaf and Brush
 * Drop-Off Services": the city added 13 extra free drop-off days for
 * residents (Dec 21–23, Dec 28–30, Jan 2, 4–9) at Missouri Organic
 * Recycling sites at 10301 Raytown Road, 7700 E. U.S. Highway 40, and
 * 11660 N. Main Street, 8 a.m.–4 p.m. Weather colour from KCTV5 reporting
 * carried Dec 21, 2026: KC Public Works snow crews start 7:30 a.m.
 * Wednesday, Dec. 23, rain changing to snow around 9 a.m., 12-hour shifts
 * and up to 60 plow routes, with refreeze risk on Northland and east-side
 * arterials. All characters, the yard-keeper's tally sheet, the extra
 * piles, and the Ledger pressure over Raytown Road are fictional.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Ironwork on the drop-off gates and loader frames
 *  - aero       Aero-Thermal Flight   -> Cold front gusts over the open Raytown lots
 *  - endurance  High-Altitude Endurance -> The long night tally walk when the plows pass first
 *  - pathfinder Pathfinder & Survey   -> Surveying pile rows before snow buries the count
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep005-uncollected',
  episode: 5,
  title: 'THE UNCOLLECTED',
  darknessLevel: 5,
  // Darkness 5: the last free drop-off day ends at 4 p.m., but after dark the
  // piles at the east-side sites keep growing — loads nobody hauled, counted
  // on a tally sheet nobody is holding. Rain turns to snow over Raytown Road,
  // the plows take the arterials first, and the Ledger margin writes a fifth
  // line: a list of addresses that never brought anything in.
  darkness: Object.freeze({
    nightShare: 0.88,
    weather: 'winter night, rain changing to snow, refreeze on bridges and east-side arterials, wind across open lots',
    stakes: 'Walk a fictional yard-keeper\u2019s tally the length of the Raytown Road corridor — U.S. 40 down to the 10301 Raytown Road site — verifying each pile row by hand before the snow crews bury the count and the uncollected loads are written off as never having existed.',
    paranormal: 'Ledger pressure: every uncounted pile adds a line to the margin — five lines now, and the fifth is an address list. When an address is finished being written, a pile appears somewhere in the city for a house that burned down years ago.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City (kcmo.gov) news release, Dec 17, 2026; KCTV5 reporting via Dec 21, 2026 snow-crews coverage',
    stories: ['Kansas City extends leaf and brush drop-off services — 13 additional free days (Dec 21–23, Dec 28–30, Jan 2, 4–9), 8 a.m.–4 p.m., at 10301 Raytown Road, 7700 E. U.S. Highway 40, and 11660 N. Main Street', 'KC Public Works snow crews start 7:30 a.m. Wednesday Dec. 23 — rain changing to snow around 9 a.m., 12-hour shifts, up to 60 routes, refreeze risk (KCTV5, reported Dec. 21, 2026)'],
    fictionalized: 'No real person is depicted. The yard-keeper, the tally sheet, and the extra piles are invented; only the civic situation — a last-minute extension of free yard-waste drop-off on the same morning snow crews roll for a holiday storm — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['raider', 'pathfinder', 'crag']),
  skills: Object.freeze({
    raider: { name: 'Raider', cityUse: 'Ledge route at Gregory: a relic note on the old Raytown trail — wagons and streetcars ran this corridor before the drop-off lots, and the tally keeps an older column for them (lore plus the rooftop pass over the loader shed).' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Pile-row survey at Blue Ridge: surveyor flare reads the row markers before rain-turned-snow buries the count.' },
    crag: { name: 'Crag & Ironcraft', cityUse: 'Gate ironwork at U.S. 40: climb the drop-off gate frame and read the chain count by hand before anyone trusts the lock.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Cold-front gust hop across the open lot at MO-350 when the service lane ices — front air off the fields, not the mountain.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance on the dark service lane: keep the tally moving, defense only, winnable without fighting.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long tally walk south: on-foot legs down Raytown Road drain slower while carrying the yard-keeper\u2019s lantern against the front wind.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–4.
const P = {
  us40BlueRidge: { lat: 39.045500, lon: -94.458000, label: 'E US Highway 40 & Blue Ridge Blvd' },
  blueRidgeRaytown: { lat: 39.007800, lon: -94.482500, label: 'Raytown Rd & Blue Ridge Blvd' },
  gregoryRaytown: { lat: 38.992500, lon: -94.472000, label: 'Raytown Rd & E Gregory Blvd' },
  mo350Raytown: { lat: 38.988000, lon: -94.463500, label: 'Raytown Rd & MO-350 Hwy' },
  raytownSite: { lat: 38.984500, lon: -94.459000, label: '10301 Raytown Rd · Drop-Off Site' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep005-uncollected',
  name: 'EP 5 · THE UNCOLLECTED',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The city gave everybody thirteen extra days to bring in their leaves and ' +
    'brush, and today — the last day before Christmas, gates closed at four — ' +
    'the piles are still growing after dark. Loads nobody hauled. A tally sheet ' +
    'nobody is holding, filling itself in. Snow is coming over the rain behind ' +
    'the plows. Start at the U.S. 40 gate, read the chain count by hand, survey ' +
    'the rows at Blue Ridge before the snow takes them, cross the old Raytown ' +
    'trail ground at Gregory, ride the front gust over the iced lane at 350, ' +
    'and get the yard-keeper\u2019s tally to 10301 Raytown Road — before the ' +
    'fifth line in the margin finishes writing your address.',
  steps: Object.freeze([
    { type: 'reach', ...P.us40BlueRidge, say: '7700 East U.S. 40, gates chained at four. Climb the gate frame and read the chain count by hand: one link too many, and it is warm.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.blueRidgeRaytown, say: 'Surveyor flare over the pile rows: every row counts one load heavier than the sheet allows. Memorise the true count before the snow buries the markers.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.gregoryRaytown, say: 'Ledge pass over the loader shed at Gregory. A relic note on the old Raytown trail: this ground collected tolls long before it collected brush. The tally has a column for that, too. The margin adds its fifth line.', skill: 'raider', xp: 40 },
    { type: 'reach', ...P.mo350Raytown, say: 'The service lane is sheet ice under rain turning to snow. Front gust off the open fields — one short hop, down clean on the far side. A plow passes and does not slow for you. It is not avoiding you. It did not see you.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.raytownSite, say: 'Last site, 10301 Raytown Road. You finish the tally by hand — every real load counted, every phantom load struck through. Behind you the fifth line stops mid-address. Not finished. Waiting for the next drop-off day.', skill: 'endurance', xp: 40 },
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
