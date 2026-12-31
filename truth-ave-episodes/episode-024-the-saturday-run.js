/**
 * TRUTH AVE — KANSAS CITY · EPISODE 24: THE SATURDAY RUN
 * Darkness Level 24
 *
 * Inspired by (fictionalized, no real persons): Kansas City collected
 * no trash or recycling on Christmas Day, Friday Dec 25, 2026, and
 * Friday routes run one day late — collected Saturday Dec 26, 2026,
 * carts at the curb by 7 a.m. (kcmo.gov Trash page / holiday notices,
 * Dec 2026; Unified Government of Wyandotte County / KCK, Dec 21,
 * 2026). KCMO ended its post-Christmas no-tag amnesty after the move
 * to wheeled carts: extra bags beyond the cart need a prepaid tag.
 * No real resident, driver, or route is named or depicted. The
 * fictional route-walker, the invented unrun Saturday, and the Ledger
 * pressure are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Cart, lid and iron: what a loaded cart does to a curb in the cold
 *  - aero       Aero-Thermal Flight   -> Reading warmth: a house that was home for Christmas breathes different
 *  - endurance  High-Altitude Endurance -> A whole extra day of route, walked at route pace, no street skipped
 *  - pathfinder Pathfinder & Survey   -> Tracing the shifted week honestly: Friday becomes Saturday, by 7 a.m.
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep024-the-saturday-run',
  episode: 24,
  title: 'THE SATURDAY RUN',
  darknessLevel: 24,
  darkness: Object.freeze({
    nightShare: 0.99997,
    weather: 'The morning after Christmas on the 63rd Street corridor, pre-dawn dark, carts lined in the cold, and a whole city route that only exists because yesterday did not',
    stakes: 'Walk the Saturday makeup run honestly: log that Friday routes collect Saturday Dec 26, carts out by 7 a.m., extra bags tagged or left, and reach the last corner before the margin rewrites the week so the run was never owed at all — leaving a corridor of full carts standing in the dark past a day that already passed.',
    paranormal: 'Ledger pressure: twenty-four lines now. The twenty-fourth is a calendar page with Saturday torn out, so a debt of work can be owed forever and never come due.',
  }),
  newsHook: Object.freeze({
    source: 'Kansas City, Mo. — no trash & recycling collection Christmas Day Fri Dec 25, 2026; Friday collection delayed one day to Saturday Dec 26, 2026 (kcmo.gov Trash page and holiday notices, Dec 2026); Unified Government of Wyandotte County/KCK press release Dec 21, 2026 — Friday collection moves to Saturday Dec 26, carts at curb by normal collection time; KCMO post-Christmas no-tag amnesty ended with wheeled carts, extra bags require prepaid tags (Charleston Harbor HOA notice citing KCMO rules, Dec 2026)',
    stories: ['Christmas Day 2026 fell on a Friday: Kansas City collected nothing that day, Friday routes run Saturday Dec 26 instead, and households across the metro were told to have carts at the curb by 7 a.m. for the makeup run. In KCMO the old post-Christmas no-tag amnesty week is gone — beyond the closed cart, extra bags need a prepaid tag or they stay at the curb.'],
    fictionalized: 'No real resident, driver, or route is depicted or named, and no real collection day is recreated. The route-walker, the unrun Saturday, and the five stops are fictional; only the civic situation — a city owing its Friday neighborhoods a Saturday — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['endurance', 'pathfinder', 'blade']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Cart-and-iron check on the Swope leg: lids closed, wheels true, loads under the limit, logging what a week of Christmas does to a cart and a curb in the cold.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Warmth read down the corridor: a house that held people yesterday breathes heat at its windows; a cart the margin has claimed sits cold and unclaimed, and the difference tells you which stops were really lived in.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last corner before dawn: defense only, hands visible, voice low, so the first driver on the run meets a neighbor holding a logbook and never a guard.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole shifted route at route pace: five legs of an extra day nobody planned, no corner checked faster because the morning is cold, no street skipped because the week is already long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Week survey the whole walk: trace the shift as posted — Friday becomes Saturday, carts by 7 a.m. — and log the true run beside the torn-out one, without rounding a makeup day into a rumor.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above 63rd plus relic lore: this corridor has carried streetcars, shoppers and Saturday crowds for generations, and its oldest lesson is that a city is mostly the promises it keeps on the days that are not on the calendar.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–23.
const P = {
  swope63: { lat: 39.011500, lon: -94.536500, label: 'Swope Pkwy & E 63rd St' },
  prospect63: { lat: 39.011800, lon: -94.554800, label: 'Prospect Ave & E 63rd St' },
  troost63: { lat: 39.012000, lon: -94.576000, label: 'Troost Ave & E 63rd St' },
  holmes63: { lat: 39.012200, lon: -94.583500, label: 'Holmes Rd & E 63rd St' },
  brooksideMeyer: { lat: 39.007500, lon: -94.589500, label: 'Brookside Blvd & E Meyer Blvd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep024-the-saturday-run',
  name: 'EP 24 · THE SATURDAY RUN',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The week is posted plain, and it does not line up the way weeks ' +
    'usually do: nothing collected on Christmas Day, Friday\u2019s ' +
    'routes run Saturday instead, carts at the curb by seven. A day ' +
    'that is owed but not printed is what the margin likes to tear ' +
    'out. Tonight you walk the makeup run down 63rd with the ' +
    'route-walker\u2019s log: Swope, Prospect, Troost, Holmes, and ' +
    'out to Brookside and Meyer — verifying the carts at every ' +
    'corner, logging the true week, and keeping Saturday on the ' +
    'calendar it was promised to.',
  steps: Object.freeze([
    { type: 'reach', ...P.swope63, say: 'Swope and 63rd, before dawn, and the survey begins the way every honest week begins: one corner, one line of carts, one day accounted for. The lids are closed, the wheels set true against the curb, the loads heavy with a holiday. You log the corner as what it is: the first mark on a run that exists because Friday did not. In the route-walker\u2019s log the first entries sit clean. Below them, faint as a torn page edge, Saturday is already trying to come out of the calendar. You log the true week beside it. Friday\u2019s route, run Saturday. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.prospect63, say: 'Prospect and 63rd, and you read the street the way you read a thermal: where a house held people yesterday, warmth ghosts at the windows and the cart at its curb is claimed, lived with, real. Cart by fictional cart, the warmth is there. Then one stretch reads stone cold — carts out, lids shut, and not one breath of heat behind them, as if the whole block had agreed all at once to forget a Christmas it was promised. That is the margin\u2019s unrun block. You log the true warmth beside the listed cold, and down the street, one by one, the windows glow again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.troost63, say: 'Troost and 63rd, the heart of the corridor, and the endurance check is the whole shifted day at route pace: a week of wrapping, cooking and company compressed into carts, and a run that has to be walked at full length because a makeup day forgives nothing. Real weeks are heavy and they get into the seams of everything. One cart on the route is perfect — and untagged, its extra bags drawn beside it with no tag on any of them, bags the posted rules say stay at the curb. You log it as what it is: the amnesty is over, the tag is the rule, and the false bags frost over like the paper they were.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.holmes63, say: 'Holmes and 63rd, the far end of the run, and the overlook brings the relic lore with the height: this corridor has carried streetcars, Saturday shoppers and generations of people keeping ordinary promises for a very long time, and it has never once agreed to drop a day to make the carrying easier. From above you can see the pattern the run is buying: not a perfect week, but an owed day actually paid, so no single block stands in the dark past a collection that was promised. The phantom calendar wants the opposite arithmetic: Saturday torn out, the debt owed forever and never due. You log the run as what it is this morning. Friday\u2019s work, done Saturday, not dropped.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.brooksideMeyer, say: 'Brookside and Meyer, the last corner, deep in the long count and night-patrol stance to the end: hands visible, voice low, defense only. Every cart checked as carefully at the finish as at the start, because the last stop on a makeup run matters exactly as much as the first. You call the walk in: the week restored, Friday to Saturday the shift, seven the hour, the corridor run on the day it was owed. In the margin, the twenty-fourth line presents its calendar — Saturday torn out, the debt falling forever, signature line open. You close the log on it, unsigned. A day counted is a promise kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
