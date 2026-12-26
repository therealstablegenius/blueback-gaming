/**
 * TRUTH AVE — KANSAS CITY · EPISODE 23: THE LAST LIGHTS
 * Darkness Level 23
 *
 * Inspired by (fictionalized, no real persons): Jackson County's
 * Christmas in the Park drive-through at Longview Lake runs nightly
 * through Dec 31, 2026, open Christmas night 5:30–11 p.m., free with
 * donations at the exit (Jackson County Parks + Rec via The KC Scene /
 * AVIA AREE, Dec 25, 2026); Country Club Plaza lights shine nightly
 * 5 p.m.–3 a.m. through mid-January. No real visitor, worker, or night
 * is named or depicted. The fictional light-keeper, the invented
 * unlit mile, and the Ledger pressure are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Hands on display frames, cable and iron in the cold
 *  - aero       Aero-Thermal Flight   -> Reading warmth: a lit display breathes, a dark one is cold
 *  - endurance  High-Altitude Endurance -> The full Longview loop, corner after corner, no display skipped
 *  - pathfinder Pathfinder & Survey   -> Tracing the route honestly: 5:30–11 p.m., through Dec 31, free
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep023-the-last-lights',
  episode: 23,
  title: 'THE LAST LIGHTS',
  darknessLevel: 23,
  darkness: Object.freeze({
    nightShare: 0.99996,
    weather: 'Christmas night over Longview Lake, wind off the water, and a whole drive-through of lights burning against a dark that keeps trying to count them out one by one',
    stakes: 'Walk the Longview loop honestly: log that the lights run 5:30 to 11 p.m. on Christmas night and nightly through Dec 31, free to every car, and reach the exit gate before the margin steals the last lit mile — leaving a lake road where families drive through darkness that was supposed to be decorated.',
    paranormal: 'Ledger pressure: twenty-three lines now. The twenty-third is a string of lights with every bulb unscrewed in the writing, so the road can be driven forever and never once be lit.',
  }),
  newsHook: Object.freeze({
    source: 'Jackson County Parks + Rec Christmas in the Park at Longview Lake, open Christmas night Dec 25, 2026 5:30–11 p.m., nightly through Dec 31, free drive-through with donations at exit (via The KC Scene, Dec 25, 2026; AVIA AREE, Dec 25, 2026); Plaza Lights nightly 5 p.m.–3 a.m. through mid-January (Visit KC)',
    stories: ['Christmas in the Park at Longview Lake is open nightly, Christmas included, through Dec. 31: Christmas night 5:30 to 11 p.m., free drive-through beginning at the Frank White Jr. Softball Complex and winding through the campground, donations accepted at the exit (Jackson County via The KC Scene / AVIA AREE, Dec 25, 2026).'],
    fictionalized: 'No real visitor, worker, or night is depicted or named, and no real drive-through night is recreated. The light-keeper, the unlit mile, and the five stops are fictional; only the civic situation — a county keeping a free lit road open on the darkest nights of the year — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'aero', 'crag']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Frame-and-cable check on the Grandview leg: display iron, cable runs and anchor stakes in the cold, logging what will hold through Dec 31 and what is only painted to look lit.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Display-warmth read down the loop: a lit display breathes heat and color at the roadside; a display the margin has darkened reads cold wire, and the difference tells you which stretches still remember the season.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish by the exit gate: defense only, hands visible, voice low, so any car arriving late sees a neighbor holding a logbook and never a guard.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The full lake loop at route pace: five legs against the wind off the water, no display checked faster because the night is cold, no corner skipped because the line of cars is long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Route survey the whole walk: trace the hours as posted — 5:30 to 11 p.m., nightly through Dec 31, free — and log the true route beside the darkened one, without rounding a lit mile into a rumor.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over the lake road plus relic lore: this county has lit this loop for decades of Decembers, and its oldest lesson is that a light only means something if somebody keeps it burning on the nights nobody would blame them for going home.' },
  }),
});

// Real Kansas City / Longview Lake points (lat/lon), all new this episode — none repeat Episodes 1–22.
const P = {
  longviewGrandview: { lat: 38.908500, lon: -94.486500, label: 'Longview Rd & Grandview Rd' },
  longviewBlueRidge: { lat: 38.915000, lon: -94.472000, label: 'Longview Rd & Blue Ridge Blvd' },
  raytownLongview: { lat: 38.925000, lon: -94.478000, label: 'Raytown Rd & Longview Rd' },
  longviewPkwy: { lat: 38.902000, lon: -94.492000, label: 'Longview Pkwy & SW Longview Rd' },
  frankWhite: { lat: 38.910000, lon: -94.480000, label: 'SW Longview Rd & Frank White Jr Softball Complex' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep023-the-last-lights',
  name: 'EP 23 · THE LAST LIGHTS',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The hours are posted plain, and they hold on the darkest night ' +
    'of the year: 5:30 to 11, Christmas night included, nightly ' +
    'through the 31st, free to every car that comes. A lit road is ' +
    'what the margin likes to unscrew, bulb by written bulb. Tonight ' +
    'you walk the Longview loop with the light-keeper\u2019s log: ' +
    'Grandview, Blue Ridge, Raytown Road, the Parkway, and back to ' +
    'the softball complex gate — verifying the lights at every ' +
    'corner, logging the true route, and keeping the last lights ' +
    'on the road they were strung for.',
  steps: Object.freeze([
    { type: 'reach', ...P.longviewGrandview, say: 'Longview and Grandview, and the survey begins the way every honest route begins: one corner, one display, one mile accounted for. The frame iron is cold, the cable true, the anchors set for a run that lasts through the 31st. You log the corner as what it is: the first mark on a road that runs lit from 5:30 to 11 and stops there, by design. In the light-keeper\u2019s log the first entries sit clean. Below them, faint as a pulled bulb, the first display is already trying to undraw itself. You log the true route beside it. Christmas night, lit. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.longviewBlueRidge, say: 'Longview and Blue Ridge, and you read the displays the way you read a thermal: where a display burns tonight, warmth and color ghost along the roadside, breath and lamplight in the wire. Stretch by fictional stretch, the warmth is there. Then one listed display reads stone cold — no heat, no color, cable dark, as if its keeper had agreed all at once to forget a season they were promised. That is the margin\u2019s dark display. You log the true warmth beside the listed cold, and down the road, one by one, the displays burn again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.raytownLongview, say: 'Raytown Road and Longview, and the frame check is hands-on: display iron, cable runs and anchor stakes in the cold, logging what will hold a full run of nights and what is only painted to look ready. Real winter is heavy and it gets into the seams of everything. One frame on the route is perfect — and hollow, its bulbs drawn but never wired, its sockets opening onto the dark behind the display, where the margin keeps its unlit Decembers. You log it as what it is, and the false frame frosts over like the paper it was.', skill: 'crag', xp: 35 },
    { type: 'reach', ...P.longviewPkwy, say: 'The Parkway and Longview, the far end of the loop, and the ridge pass brings the relic lore with the height: this road has carried holiday cars, county crews and winter lines of headlights for decades of Decembers, and it has never once agreed to shorten its lit miles to make the carrying easier. From above you can see the pattern the lights are buying: not brightness for a season, but a free road remade every single night, so no single family drives the dark alone. The phantom string wants the opposite arithmetic: every bulb unscrewed in the writing, a road driven forever and never lit. You log the loop as what it is tonight. Lit nightly, not dropped.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.frankWhite, say: 'The Frank White gate, the start that is also the finish, deep in the long count and night-patrol stance to the end: hands visible, voice low, defense only. Every display checked as carefully at the end as at the start, because the last bulb on a string matters exactly as much as the first. You call the walk in: the route restored, 5:30 to 11 the hours, the 31st the last night, the road lit on every night that earns it. In the margin, the twenty-third line presents its string — every bulb unscrewed in the writing, the dark falling forever, signature line open. You close the log on it, unsigned. A light counted is a road kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
