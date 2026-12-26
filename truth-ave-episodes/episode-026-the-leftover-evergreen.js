/**
 * TRUTH AVE — KANSAS CITY · EPISODE 26: THE LEFTOVER EVERGREEN
 * Darkness Level 26
 *
 * Inspired by (fictionalized, no real persons): FOX4/WDAF published
 * Dec 26, 2026 a list of where to recycle Christmas trees in the
 * Kansas City area, and KCTV5/FOX4 forecast a low chance of an
 * evening wintry mix on Dec 26, 2026, otherwise a quiet weekend.
 * No real resident, crew member, or household is named or depicted.
 * The fictional tree warden, the invented south-lot count, and the
 * Ledger pressure are invented. Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Handling cut timber and frozen ground without tearing either
 *  - aero       Aero-Thermal Flight   -> Reading the wintry mix arriving: warm breath of rain turning to ice
 *  - endurance  High-Altitude Endurance -> A whole south corridor walked and hauled at steady pace before dark
 *  - pathfinder Pathfinder & Survey   -> Tracing the true tree count honestly: every tree logged, none rounded
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep026-the-leftover-evergreen',
  episode: 26,
  title: 'THE LEFTOVER EVERGREEN',
  darknessLevel: 26,
  darkness: Object.freeze({
    nightShare: 0.99999,
    weather: 'South Kansas City the evening after Christmas, light failing early, a weak rain-and-snow mix moving in late, and lots full of cut evergreens waiting to be counted before the mix turns every surface to glass',
    stakes: 'Walk the south corridor honestly: log every leftover tree turned in for recycling, verify lot by lot that none were left uncounted in the dark, and reach the last corner before the wintry mix lands and the margin rewrites the count so the trees were never brought in at all — leaving a city that cannot tell a recycled tree from a dumped one.',
    paranormal: 'Ledger pressure: twenty-six lines now. The twenty-sixth is a tree count with the total left blank, so any tree can be left forever in any lot and never be recorded.',
  }),
  newsHook: Object.freeze({
    source: 'FOX4/WDAF (Dec 26, 2026): list of where to recycle Christmas trees in the Kansas City area; KCTV5/FOX4 (Dec 26, 2026): low chance for evening wintry mix, otherwise quiet weekend',
    stories: ['FOX4/WDAF published on Dec 26, 2026 a list of places to recycle Christmas trees in the Kansas City area. KCTV5/FOX4 forecast on Dec 26, 2026 a low chance for an evening wintry mix, otherwise a quiet weekend. No names are used here.'],
    fictionalized: 'No real resident, crew member, or household is depicted or named, and no real drop-off transaction is recreated. The tree warden, the fictional south-lot count, and the five stops are invented; only the civic situation — a city counting what the holiday left behind before weather moves in — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'endurance', 'aero']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Timber-and-ground check on the south legs: lift cut trees without tearing frozen ground, stack them square, and never call a dumped tree a recycled one.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Mix read over the corridor: rain that starts warm on the breath and ends cold on the pavement tells you how much walking time is left before every lot goes slick.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met in the dark lots meets a neighbor holding a logbook.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole corridor at hauling pace: five legs of lifting and logging, no lot checked faster because the mix is coming, no tree skipped because the count is long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Count survey the whole walk: trace the count as reported — trees turned in, lot by lot — and log the true count beside the blank one, without rounding a leftover into a rumor.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above Bannister plus relic lore: this south corridor has carried farms, rail and suburbs for generations, and its oldest lesson is that what a city does with what it cuts down says what it is.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–25.
const P = {
  holmesRedBridge: { lat: 38.962000, lon: -94.582000, label: 'Holmes Rd & E Red Bridge Rd' },
  wornall95: { lat: 38.965500, lon: -94.610000, label: 'Wornall Rd & W 95th St' },
  troostBannister: { lat: 38.965500, lon: -94.573000, label: 'Troost Ave & E Bannister Rd' },
  blueRidgeBannister: { lat: 38.965500, lon: -94.528000, label: 'Blue Ridge Blvd & E Bannister Rd' },
  jamesReedBannister: { lat: 38.965500, lon: -94.505000, label: 'James A Reed Rd & E Bannister Rd' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep026-the-leftover-evergreen',
  name: 'EP 26 · THE LEFTOVER EVERGREEN',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'The holiday is over and the count is plain: lots across the south ' +
    'corridor are filling with cut evergreens turned in for recycling, ' +
    'and a wintry mix is due before the night is out. A count with its ' +
    'total left blank is what the margin likes to keep. Tonight you ' +
    'walk the corridor with the tree warden\u2019s log: Red Bridge, ' +
    'Wornall, Troost, Blue Ridge, and out to James A. Reed — verifying ' +
    'the trees at every lot, logging the true count, and keeping the ' +
    'numbers on the page they belong to before the mix lands.',
  steps: Object.freeze([
    { type: 'reach', ...P.holmesRedBridge, say: 'Holmes and Red Bridge, early dark, and the survey begins the way every honest count begins: one lot, one tree, one number accounted for. You lift the first evergreen the way timber wants to be lifted — square, steady, no tearing at the frozen ground — and log what a turned-in tree looks like, so a dumped one has something true to be measured against. In the warden\u2019s log the first entries sit clean. Below them, faint as a pencil line erased, the total is already trying to come off the page. You log the true count beside it. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.wornall95, say: 'Wornall and 95th, and you read the sky the way you read a thermal: the mix starts warm on the breath, rain before it is anything else, and ends cold where it touches pavement. That difference is your clock. Block by fictional block, the pattern shows — lots where trees arrived in family cars and were logged, and one stretch with no warmth behind it and no number beside it, as if its trees had agreed all at once to be uncounted. You log the true warmth beside the listed cold, and down the street the count holds again.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.troostBannister, say: 'Troost and Bannister, the heart of the corridor, and the endurance check is the whole evening at hauling pace: a count this long tempts anyone to round, to skip, to call the last lots like the first. Real counts are heavy and they get into the seams of everything. One stretch on the route is perfect — and unnumbered, its trees stacked clean with no count beside any of them, trees a blank page says were never brought in and never left. You log it as what it is: a tree without a number is not a recycled tree, it is an unrecorded one, and the false blanks frost over like the paper they were.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.blueRidgeBannister, say: 'Blue Ridge and Bannister, and the overlook brings the relic lore with the height: this corridor has carried farms, rail lines and new suburbs for a very long time, and it has never once agreed to stop counting to make the carrying easier. From above you can see the pattern the walk is buying: not a perfect night, but a true count actually kept, so no single tree stands unrecorded in the dark. The phantom ledger wants the opposite arithmetic: totals blank, trees left forever and never due. You log the count as what it is tonight. Turned in, stacked, recorded — not erased.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.jamesReedBannister, say: 'James A. Reed and Bannister, the last corner, the first flakes mixing into the rain and night-patrol stance to the end: hands visible, voice low, defense only. Every tree checked as carefully at the finish as at the start, because the last tree on a count matters exactly as much as the first. You call the walk in: the count restored, the lots accounted for, the corridor logged on the night the mix came in. In the margin, the twenty-sixth line presents its tree count — every total blank, the leaving falling forever, signature line open. You close the log on it, unsigned. A tree counted is a city that knows what it kept and what it let go, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
