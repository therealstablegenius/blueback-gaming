/**
 * TRUTH AVE — KANSAS CITY · EPISODE 20: THE THIRTY-SIXTH GROWER
 * Darkness Level 20
 *
 * Inspired by (fictionalized, no real persons): Kansas City invested
 * more than $250,000 in local agriculture through the PLANT
 * (Promoting Local Agriculture and Neighborhood Transformation)
 * Microgrant Program, awarding grants to 35 community organizations
 * — community gardens, urban farms, orchards and food networks —
 * to expand access to fresh, healthy food (City of Kansas City news
 * release, kcmo.gov, Dec 2, 2026; KCTV5, Dec 2, 2026). No real
 * grower, organization, or grant recipient is named or depicted.
 * The fictional seed-keeper, the invented thirty-sixth plot, and
 * the Ledger pressure over the garden rows are invented.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Hands on cold frames, trellis wire and hoop-house ribs in winter
 *  - aero       Aero-Thermal Flight   -> Reading soil and hoop-house warmth: living ground breathes, hollow ground is cold
 *  - endurance  High-Altitude Endurance -> The long cross-city walk between scattered plots, row after row
 *  - pathfinder Pathfinder & Survey   -> Tracing every grant dollar in fiction to a row, and every row to a table it feeds
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep020-thirty-sixth-grower',
  episode: 20,
  title: 'THE THIRTY-SIXTH GROWER',
  darknessLevel: 20,
  darkness: Object.freeze({
    nightShare: 0.9998,
    weather: 'Christmas night deepening, frost sealing every garden bed from Ivanhoe to the West Bottoms, hoop houses ticking as they cool, and a thin wind moving through bare trellis wire like fingers counting strings',
    stakes: 'Walk the PLANT route honestly on Christmas night: log that thirty-five fictional growers hold real grants and real ground — no more, no less — verify each plot on the route against a row and a table it feeds, and finish before the margin plants a thirty-sixth grower that grows nothing, so it can harvest a neighborhood that was never fed.',
    paranormal: 'Ledger pressure: twenty lines now. The twentieth is a planting list with thirty-five true growers — and a thirty-sixth row that seeds itself overnight, in soil that has never been turned, bearing fruit photographed from other gardens.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City news release, kcmo.gov, Dec 2, 2026 — Kansas City Awards $250K to Local Growers: more than $250,000 awarded through the PLANT Microgrant Program (Neighborhood Services Department) to 35 community organizations to expand access to fresh, healthy food and strengthen the local food system (also KCTV5, Dec 2, 2026)',
    stories: ['Kansas City awarded more than $250,000 on December 2, 2026 through the Promoting Local Agriculture and Neighborhood Transformation (PLANT) Microgrant Program to 35 community organizations — gardens, farms, orchards and food networks rooted in Kansas City neighborhoods — to address food insecurity by investing directly in growers (City of Kansas City, kcmo.gov, Dec 2, 2026; KCTV5, Dec 2, 2026).'],
    fictionalized: 'No real grower, organization, farmer, or grant recipient is depicted or named, and no real grant is recreated. The seed-keeper, the phantom thirty-sixth plot, and the five stops are fictional; only the civic situation — thirty-five small growers sharing a quarter-million dollars against citywide food insecurity, in the dead of winter — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'crag', 'raider']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Cold-frame and trellis work on the Ivanhoe leg: hands on hoop-house ribs, latch wire and frozen latch iron, logging what is built to hold through winter and what is only drawn to look built.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Soil-warmth read on the Antioch leg: living ground under mulch and cover breathes a degree warmer than the air; a plot the margin has hollowed reads stone cold straight through, and the difference tells you which rows are real.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish in the Bottoms: defense only, hands visible, voice low, so anyone still out among the market stalls sees a neighbor carrying a seed book and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long cross-city walk — Ivanhoe to the Northland and back down to the Bottoms, plot after plot, at winter pace: no row checked faster because the night is cold, no bed skipped because the list is long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Grant survey the whole route: trace each fictional grant back to a plot and each plot forward to a table it feeds, and log the true count beside it — thirty-five growers, a quarter-million shared, every row accounted — without rounding a garden into a headline.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over the Troost leg plus relic lore: this corridor has fed Kansas City through victory gardens, church plots and vacant-lot farms for a century, and the oldest lesson in its soil is that a neighborhood that can feed itself is harder to erase.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–19.
const P = {
  linwoodIvanhoe: { lat: 39.066800, lon: -94.562500, label: 'Linwood Blvd & Ivanhoe Blvd' },
  troost33rd: { lat: 39.062800, lon: -94.571800, label: 'Troost Ave & E 33rd St' },
  antiochVivion: { lat: 39.172500, lon: -94.544500, label: 'NE Antioch Rd & NE Vivion Rd' },
  gillham36th: { lat: 39.056500, lon: -94.578500, label: 'Gillham Rd & E 36th St' },
  belleview17th: { lat: 39.091500, lon: -94.604500, label: 'Belleview Ave & W 17th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep020-thirty-sixth-grower',
  name: 'EP 20 · THE THIRTY-SIXTH GROWER',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Thirty-five growers share a quarter-million dollars and a ' +
    'winter. That is not a fortune — it is seed, soil, wire and ' +
    'time, spread thin across a whole city — and thin spreads are ' +
    'exactly what the margin likes to thicken with a lie. Tonight ' +
    'you walk the planting route with the seed-keeper\u2019s book: ' +
    'Ivanhoe, Troost, up to Antioch, Gillham, and down into the ' +
    'Bottoms — verifying fictional plots against rows and tables, ' +
    'logging the true count, and keeping a thirty-sixth grower ' +
    'off a list it never planted a seed to join.',
  steps: Object.freeze([
    { type: 'reach', ...P.linwoodIvanhoe, say: 'Linwood and Ivanhoe, the learning-farm ground, and the survey begins the way every honest planting begins: one plot, one row, one table it feeds. Under the hoop houses the winter greens are tucked under cover, alive and waiting, and your hands find the ribs and latch wire solid — iron that will still be holding in March. You log the plot as what it is: small, real, and accounted for. In the seed-keeper\u2019s book the first entries sit clean. Below them, faint as frost fern on glass, a new row is already trying to seed itself. You log the true count beside it. Thirty-five, citywide. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.troost33rd, say: 'Troost and 33rd, and the ridge pass along the corridor brings the relic lore with the height: victory gardens in two wars, church plots, vacant lots turned by hand — this avenue has been feeding itself, on purpose, for a hundred years. From above you can see the pattern the grants are buying: not one big farm, but a net of small ones, so no single failure starves a block. The phantom row wants the opposite arithmetic: one grower, no ground, harvesting credit for all of it. You log the corridor as what it is tonight. Many hands. Real soil.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.antiochVivion, say: 'Antioch and Vivion, the north leg, and you read the beds the way you read a thermal: living ground under mulch breathes a degree warm against the night; compost works even in December, and the covered rows hold that warmth like a held breath. Bed by fictional bed, the warmth is there. Then one listed plot reads stone cold straight through — no mulch, no cover, no turned earth under the frost, only a sign, freshly painted, in ground that has never been dug. That is the thirty-sixth grower\u2019s field. You log the true temperature beside the listed one, and the painted sign fades to bare board.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.gillham36th, say: 'Gillham and 36th, the market-garden leg, cold frames in a row like low glass houses, and the ironcraft check is hands-on: latches, hinges, trellis wire, every frame that claims to shelter a crop. Real frames are scarred, patched, and true. One frame on the route is perfect — and hollow, its glass clean because nothing has ever grown under it, its soil a flat drawing of soil. You work its latch and it opens onto the dark between the rows, where the margin keeps its unplanted acres. You log it as what it is, and the drawn soil tears like the paper it was.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.belleview17th, say: 'Belleview and 17th, down in the Bottoms at the public-market edge, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every plot checked as carefully at the end as at the start, because the thirty-fifth grower on a list matters exactly as much as the first. You call the route in: thirty-five growers, a quarter-million shared, three dozen tables fed by name, the phantom entry struck from the record. In the margin, the twentieth line presents its harvest — baskets of fruit photographed from other gardens, a yield grown nowhere, signature line open. You close the book on it, unsigned. A garden counted is a neighborhood fed, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
