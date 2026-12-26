/**
 * TRUTH AVE — KANSAS CITY · EPISODE 19: THE TWENTY-SIXTH NAME
 * Darkness Level 19
 *
 * Inspired by (fictionalized, no real persons): Kansas City's
 * Housing Gateway, a public-private partnership working to end
 * street homelessness, announced that an initial 25 people had
 * been connected to housing and three encampments in
 * downtown/central Kansas City had been resolved, beginning with
 * outreach in August 2026; Phase 1 aims to connect 600 people to
 * housing — 200 directly from the streets and 400 through shelters
 * — with each person housed directly from the streets receiving
 * 12 months of rent coverage and case management (City of Kansas
 * City news release, kcmo.gov, Dec 4, 2026; KCTV5, Dec 5, 2026).
 * No real resident, outreach worker, or housed person is named or
 * depicted. The fictional key-keeper, the invented phantom entry,
 * and the Ledger pressure over the resolved sites are invented.
 * Streets are real.
 *
 * Pattern: follows prospect-core.js STREET_JOBS — steps are reach / heat / lose,
 * points carry real lat/lon for the existing atlas latLonToMeters conversion.
 * Play credits only. No real money, crypto, or payment code. No campaign content.
 *
 * Skills (In the Margin -> Truth Ave KC adaptation):
 *  - crag       Crag & Ironcraft      -> Hands on the fences and gates of resolved sites: what is sealed, what is open
 *  - aero       Aero-Thermal Flight   -> Reading a doorway's breath: a home breathes warm, a vacancy breathes cold
 *  - endurance  High-Altitude Endurance -> The long westward walk, key after key, at the pace trust is built
 *  - pathfinder Pathfinder & Survey   -> Tracing every key back to a name, and every name back to a door
 *  - raider     Raider                -> Rooftop/ledge movement + relic lore of KC history
 *  - blade      Blade                 -> Night patrol: melee defense on foot, never firearms-first
 */

export const EPISODE = Object.freeze({
  id: 'ep019-twenty-sixth-name',
  episode: 19,
  title: 'THE TWENTY-SIXTH NAME',
  darknessLevel: 19,
  darkness: Object.freeze({
    nightShare: 0.9997,
    weather: 'Christmas night, the city gone quiet after the holiday, resolved encampment ground lying empty and frost-hard from Forest Avenue to the West Bottoms, and a wind off the river finding every gap in every fence the day left standing',
    stakes: 'Walk the Housing Gateway route honestly on Christmas night: log that twenty-five people have real homes tonight and three sites stand resolved — no more, no less — verify each fictional key on the route against a name and a door, and finish before the margin adds a twenty-sixth name that belongs to no one, so it can collect on a home that was never given.',
    paranormal: 'Ledger pressure: nineteen lines now. The nineteenth is a housing list with twenty-five true names — and a twenty-sixth line that writes itself in whenever no one is looking, addressed to a door that opens onto the dark between floors.',
  }),
  newsHook: Object.freeze({
    source: 'City of Kansas City news release, kcmo.gov, Dec 4, 2026 — Kansas City Housing Gateway Announces 25 People Have Moved into Housing: the public-private partnership has connected an initial 25 people to housing and resolved three encampments in downtown/central Kansas City since outreach began in August 2026; Phase 1 goal is 600 people connected to housing (200 directly from the streets, 400 through shelters); people housed directly from the streets receive 12 months of rent coverage and case management; supported by $4 million from the City and approximately $11 million in private fundraising commitments (also KCTV5, Dec 5, 2026)',
    stories: ['Kansas City Housing Gateway announced on December 4, 2026 that an initial 25 people had moved into housing and three encampments — including a site near 22nd and Forest streets, a Beardsley Road site, and Mulkey Square — had been resolved. The program uses a Housing First model, pays the first year of rent for people housed directly from the streets, and aims to connect 600 people to housing in Phase 1 (City of Kansas City, kcmo.gov, Dec 4, 2026; KCTV5, Dec 5, 2026).'],
    fictionalized: 'No real resident, outreach worker, case manager, or housed person is depicted or named, and no real placement is recreated. The key-keeper, the phantom twenty-sixth entry, and the five stops are fictional; only the civic situation — a young program that has housed its first twenty-five people against a goal of six hundred, on the coldest week of the year — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'endurance']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Gate and fence ironwork on the Forest leg: work the resolved site\u2019s chain and latch by hand and log what is sealed against return and what is left open for outreach — a resolved site is a promise kept in steel, not just in a report.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Doorway breath read on the Jefferson leg: a lived-in home breathes warm air, cooking, and lamplight at its seams; a unit the margin has hollowed breathes river cold, and the difference tells you which doors on the route are truly occupied tonight.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the finish in the Bottoms: defense only, hands visible, voice low, so anyone still out on this route sees a neighbor carrying keys and never a threat.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The long westward walk — Forest to the Bottoms, key after key, at the pace trust is actually built: no name checked faster because the night is cold, no door skipped because the list is long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Key survey the whole route: trace each key back to a name and each name back to a door, and log the true count beside it — twenty-five housed, three sites resolved, six hundred the goal — every time, without rounding a person into a number or a number into a person.' },
    raider: { name: 'Raider', cityUse: 'Ridge pass over Mulkey Square plus relic lore: this west-side ground has sheltered travelers since the river trade, through every camp and settlement the city has raised and cleared here, and the oldest lesson in its stone is that a city is counted by who gets to come in out of the weather.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–18.
const P = {
  forest22nd: { lat: 39.087500, lon: -94.559000, label: 'Forest Ave & E 22nd St' },
  beardsley12th: { lat: 39.100500, lon: -94.596500, label: 'Beardsley Rd & W 12th St' },
  summit13th: { lat: 39.098800, lon: -94.601500, label: 'Summit St & W 13th St · Mulkey Square' },
  jefferson16th: { lat: 39.092500, lon: -94.602500, label: 'Jefferson St & W 16th St' },
  hickory9th: { lat: 39.107500, lon: -94.602000, label: 'Hickory St & W 9th St' },
};

export const EPISODE_JOB = Object.freeze({
  id: 'ep019-twenty-sixth-name',
  name: 'EP 19 · THE TWENTY-SIXTH NAME',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'Twenty-five people sleep indoors tonight who were sleeping ' +
    'outside in August. Three encampments stand resolved. Against ' +
    'a goal of six hundred, that is a beginning — and beginnings ' +
    'are exactly what the margin likes to edit. Tonight you walk ' +
    'the route west with the key-keeper\u2019s ring: Forest and 22nd, ' +
    'Beardsley Road, Mulkey Square, Jefferson, and down into the ' +
    'Bottoms — verifying fictional keys against names and doors, ' +
    'logging the true count, and keeping a twenty-sixth name off ' +
    'a list it was never given a home to match.',
  steps: Object.freeze([
    { type: 'reach', ...P.forest22nd, say: 'Forest and 22nd, the first resolved site, and the survey begins the way every honest count begins: one name, one key, one door. Five people were listed from this ground in the late summer; tonight the ground is empty and frost-hard, and the fence iron is cold in your hands. You work the chain and latch the way you check a piton line and log the site as what it is — resolved, not erased. In the key-keeper\u2019s book the first five entries sit clean. Below them, faint as breath on glass, a sixth line is already trying to form. You log the true count beside it. Five, from here. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...P.beardsley12th, say: 'Beardsley Road and 12th, the second site, twelve people listed off this slope in the fall, and the long walk is already teaching its pace: outreach took weeks of returning before anyone here believed a key was real. Endurance is not speed. You check each fictional key on the ring against its name and walk the slope once, slowly, the way the teams walked it — because a count you rush is a count the margin can rush past you. At the bottom of the page, the forming line has followed you west. It has a key number now. It still has no door.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...P.summit13th, say: 'Summit and 13th, Mulkey Square, eight people listed from this ground, and the ridge pass along the square\u2019s edge brings the relic lore with the height: this west-side ground has sheltered travelers since the river trade, camp after camp, settlement after settlement, and the city has cleared it and filled it again for two hundred years. From above you can see the route whole — three dark, empty sites behind you, and across the city twenty-five lit windows the list can point to. The phantom line wants the opposite arithmetic: a name with a window that lights nothing. You log the square as what it is tonight. Empty ground. Full houses elsewhere.', skill: 'raider', xp: 35 },
    { type: 'reach', ...P.jefferson16th, say: 'Jefferson and 16th, the doorway-breath leg, and you read the route\u2019s homes the way you read a thermal: a lived-in unit breathes warm at its seams — cooking, lamplight, a life being lived at ordinary volume. Door by fictional door, the warmth is there. Then one doorway on the route breathes river cold through a lit window, and behind its glass the furniture is drawn, not placed — a home rendered for a photograph, occupied by no one. That is the twenty-sixth name\u2019s address. You log the true temperature beside the listed one, and the drawn room folds flat, like the paper it was.', skill: 'aero', xp: 35 },
    { type: 'reach', ...P.hickory9th, say: 'Hickory and 9th, down in the Bottoms, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every key checked as carefully at the end as at the start, because the twenty-fifth name on a list belongs to a person exactly as much as the first. You call the route in: twenty-five housed, three sites resolved, six hundred the goal, the phantom entry struck from the record. In the margin, the nineteenth line presents its lease — one name, no door, twelve months of a home that was never given, signature line open. You close the book on it, unsigned. A home counted is a person housed, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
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
