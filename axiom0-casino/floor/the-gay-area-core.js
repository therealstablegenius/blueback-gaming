/**
 * THE GAY AREA — cerebral-action core. Pure logic: no DOM, no rendering, no audio.
 * Holds the four target truths, the sourced education anchors, the player's RECORD,
 * the capture machine, and testimony assembly. The scenario data lives in
 * the-gay-area-scenarios.js; the browser player in the-gay-area-play.js; the standard
 * both obey is docs/scripts/the-gay-area/CEREBRAL-ACTION-STANDARD.md.
 *
 * Invariants (tested, never weakened):
 *  - Jordan's worth is a constant. No transition in this file may change it.
 *  - Capture preserves the record. It costs position and routes, never evidence.
 *  - No anchor exists without a source from the companion research doc.
 */

/* ---------------- the target: four things the player learns by playing ---------------- */
export const TARGETS = Object.freeze({
  a: Object.freeze({ id: 'a', claim: 'Conversion therapy is not medicine: it starts from a false premise, and the medical establishment says so.' }),
  b: Object.freeze({ id: 'b', claim: 'Jordan\u2019s real wound was grief for Uncle Larry, and it went unheard.' }),
  c: Object.freeze({ id: 'c', claim: 'Jordan was never the problem to fix.' }),
  d: Object.freeze({ id: 'd', claim: 'Kansas City\u2019s real legal history: the 2019 ban, the May 2026 repeal, and what each did and did not change.' }),
});

/* ---------------- sources: only the companion doc's own citations ---------------- */
export const SOURCES = Object.freeze({
  companionEmotionalTruth: Object.freeze({ name: 'Companion research doc — The emotional truth of Howard Rice\u2019s original story', cite: 'Conversion-Therapy-and-The-Gay-Area.md, \u00a75', url: null }),
  companionWhatItIs: Object.freeze({ name: 'Companion research doc — What conversion therapy is', cite: 'Conversion-Therapy-and-The-Gay-Area.md, \u00a71', url: null }),
  companionWhyItPersists: Object.freeze({ name: 'Companion research doc — Why the practice persists', cite: 'Conversion-Therapy-and-The-Gay-Area.md, \u00a72', url: null }),
  companionGoodCare: Object.freeze({ name: 'Companion research doc — legitimate counseling defined against the practice', cite: 'Conversion-Therapy-and-The-Gay-Area.md, \u00a71\u2013\u00a72', url: null }),
  companionIsolation: Object.freeze({ name: 'Companion research doc — Why an isolated facility matters to the story', cite: 'Conversion-Therapy-and-The-Gay-Area.md, \u00a73', url: null }),
  companionEvidence: Object.freeze({ name: 'Companion research doc — a specific allegation requires evidence', cite: 'Conversion-Therapy-and-The-Gay-Area.md, \u00a73', url: null }),
  aacap: Object.freeze({ name: 'American Academy of Child and Adolescent Psychiatry — policy on sexual orientation / gender identity change efforts', cite: 'AACAP policy statements, 2018 and 2026', url: 'https://www.aacap.org/AACAP/aacap/Policy_Statements/2018/Conversion_Therapy.aspx' }),
  unExpert: Object.freeze({ name: 'United Nations Independent Expert — report on practices of conversion therapy', cite: 'UN Independent Expert report (OHCHR)', url: 'https://www.ohchr.org/sites/default/files/ConversionTherapyReport.pdf' }),
  ifeg: Object.freeze({ name: 'Independent Forensic Expert Group — statement on conversion therapy, incl. documented confinement', cite: 'IFEG statement on conversion therapy', url: 'https://www.ohchr.org/Documents/Issues/SexualOrientation/IESOGI/CSOsAJ/IFEG_Statement_on_C.T._for_publication.pdf' }),
  ord190902: Object.freeze({ name: 'KCMO Ordinance 190902 \u2014 \u00a750-234 (passed Nov 14, 2019)', cite: 'Kansas City legislative record, Ordinance 190902', url: 'https://clerk.kcmo.gov/LegislationDetail.aspx?GUID=756713CC-5B8A-4FD9-8274-942D92655CF4&ID=5516176&Options=&Search=' }),
  ord260453: Object.freeze({ name: 'KCMO Ordinance 260453 \u2014 repeal of \u00a750-234 (May 21, 2026)', cite: 'Kansas City Council meeting record, May 21, 2026', url: 'https://clerk.kcmo.gov/MeetingDetail.aspx?GUID=05296B51-8D40-4A96-9213-B3DE6DB822EA&ID=1416379&Options=&Search=' }),
  prideCrosswalks: Object.freeze({ name: 'City of Kansas City — Pride crosswalks at 39th and Summit', cite: 'kcmo.gov public LGBTQ+ history: the Pride crosswalks', url: 'https://www.kcmo.gov/city-hall/pride' }),
});

/* ---------------- the anchors: one sourced truth per level, found in play ----------------
 * truth   — the anchored truth, stated as the companion doc states it.
 * foundAs — how the player encounters it in play (an object, a place, a person, a record).
 * source  — a key of SOURCES. No anchor without one. */
export const ANCHORS = Object.freeze({
  'grief-first': Object.freeze({
    id: 'grief-first', targets: Object.freeze(['b', 'c']), source: 'companionEmotionalTruth',
    truth: 'The child was sent away to be treated for something that was never an illness, while the pain that actually needed treatment \u2014 grief for Uncle Larry \u2014 went unheard.',
    foundAs: 'Larry\u2019s cassette recording, recovered and carried by the player\u2019s own choice in Level 1.',
  }),
  'city-keeps-a-place': Object.freeze({
    id: 'city-keeps-a-place', targets: Object.freeze(['c']), source: 'prideCrosswalks',
    truth: 'The Pride crosswalks at 39th and Summit are part of the city\u2019s own public record: Kansas City itself keeps a place where Jordan and Nia were standing. The harassment was the wrong; Jordan was not.',
    foundAs: 'The crosswalks themselves, reached and read on foot in Level 2, and the witness account recorded at safety.',
  }),
  'not-medicine': Object.freeze({
    id: 'not-medicine', targets: Object.freeze(['a', 'd']), source: 'aacap',
    truth: 'Conversion therapy is an effort to change or suppress a person\u2019s sexual orientation or gender identity. Sexual orientation is not a disorder. The American Academy of Child and Adolescent Psychiatry opposes such efforts and associates them with adverse mental health outcomes, including depression and suicidal thoughts.',
    foundAs: 'The appointment itself, attended closely in Level 3: the question Curtis asks, the answer Ellis does not give, and the Clerk\u2019s narration of Ordinance 190902.',
  }),
  'isolation-is-the-instrument': Object.freeze({
    id: 'isolation-is-the-instrument', targets: Object.freeze(['a']), source: 'unExpert',
    truth: 'Conversion practices have been documented in private healthcare institutions, camps, retreats, homes and religious institutions; some accounts involve isolation or confinement. A person separated from independent support is harder to hear, and protections that differ between jurisdictions can leave gaps.',
    foundAs: 'The mapped ward in Level 4: the windowless wing behind the ordinary plaza, and the patient who asked to talk to somebody trusted and was not listened to.',
  }),
  'good-care-listens': Object.freeze({
    id: 'good-care-listens', targets: Object.freeze(['a', 'b']), source: 'companionGoodCare',
    truth: 'Legitimate counseling helps a person understand their experiences and addresses grief, distress and safety \u2014 without requiring a particular sexual orientation or gender identity. A word on a sign does not make a practice effective or ethical.',
    foundAs: 'Avery\u2019s counsel at Prospect in Level 5, heard after Jordan is safe, fed, and listened to first.',
  }),
  'corroboration-not-assertion': Object.freeze({
    id: 'corroboration-not-assertion', targets: Object.freeze(['c']), source: 'companionEvidence',
    truth: 'A specific allegation requires evidence. A geographic location, a medical credential or a belief is not proof \u2014 and a survivor\u2019s account is strengthened, not created, by corroboration: a witness, a recording, a record.',
    foundAs: 'The waterproof evidence case recovered from the water in Level 6: the witness and the Director\u2019s own recorded words.',
  }),
  'the-unaltered-voice': Object.freeze({
    id: 'the-unaltered-voice', targets: Object.freeze(['b', 'c']), source: 'companionEmotionalTruth',
    truth: 'The shame Jordan hears in his own head was learned \u2014 other people\u2019s words, repeated until they sounded like his. Larry\u2019s actual words were different, and they survive unaltered: ask for help when you need it.',
    foundAs: 'Larry\u2019s cassette in the limestone dark in Level 7, its voice checked against the echoes and found to be the true one.',
  }),
  'the-jurisdiction-gap': Object.freeze({
    id: 'the-jurisdiction-gap', targets: Object.freeze(['d']), source: 'companionIsolation',
    truth: 'Where protections differ between jurisdictions, access to effective oversight can be uneven. The ward in this story sat outside the municipal limits the 2019 ordinance reached \u2014 the gap was geographic, and it was used.',
    foundAs: 'The city from the air in Level 8: the boundary lines of the story made visible, and the Clerk\u2019s framing of what the 2019 law covered.',
  }),
  'the-repeal': Object.freeze({
    id: 'the-repeal', targets: Object.freeze(['a', 'c', 'd']), source: 'ord260453',
    truth: 'On May 21, 2026, the Kansas City Council passed Ordinance 260453, repealing \u00a750-234. The repeal is historical record. It is not a blanket authorization for coercion or abuse, and it did not erase the need to protect children \u2014 a legal boundary must never be confused with a moral answer.',
    foundAs: 'The testimony room in Level 9, where the Clerk enters the repeal into the same record as everything the player gathered.',
  }),
});

/* ---------------- the capture machine: as specced in the script, as amended by the author ---------------- */
export const CAPTURE = Object.freeze({
  /* Pressure is rendered as light, muffled voices, locked doors \u2014 and the ward screen (below). */
  pressures: Object.freeze(['light', 'muffled voices', 'locked doors']),
  techniquesPerformedByPlayer: false,  // never. The player performs no technique, at any point, for any reason.
  directorLine: "Until you give us the answer we want, you're staying.",
  jordanLine: "Then you haven't asked me a real question.",
  /* THE WARD SCREENS — added by the author's direct order, 2026-12-27 (Amendment 1),
   * and escalated the same day (Amendment 2). The ward room has THREE screens.
   * Jordan is restrained in the middle of the room, facing them. The horror staged
   * is the coercion — a child held still in front of screens that tell him what he
   * must become. Jordan's worth is never the question; his answer is the script's
   * own line, above.
   * MEDIA: the author first named a public clip (Andrew Caldwell's 2014 COGIC Holy
   * Convocation testimony, YouTube OFtMVY-uD-0) and Amendment 1 staged it as an
   * embed. He then supplied his own media directly: three recordings of that same
   * clip, one per screen, delivered 2026-12-27 and shipped as the ward-screen
   * assets (ward-screen/screen-1..3.mp4). The embed build is retired for these
   * scenes; the screens play the author's files natively. His files, his call.
   * The recordings are phone screen captures and ship EXACTLY as delivered —
   * player chrome, a system pill, burned-in captions, and one notification banner
   * (~0:52) are in the frames; nothing was cropped, trimmed, or cleaned.
   * STAGGER (Amendment 2): screen 1 starts, screen 2 starts one second later,
   * screen 3 one second after that — the same testimony three times, cascading,
   * so what the room hears is a confusing archaic system of therapy. Cacophony by
   * design: the staggered audio IS the ward's sound during screen scenes. The
   * muffled-voices pressure layer is NOT laid over it; that layer belongs to the
   * corridor and the non-screen capture beats. Each screen keeps its own native
   * controls, so the sound is always stoppable by the person playing.
   * STROBE (Amendment 2): during the screen sequences the room's lights strobe in
   * 30-second blocks, block after block, for as long as the scene runs — the
   * Ludovico baseline, made worse. Between blocks the light cuts out for a beat.
   * SAFETY (the author's own production notes, kept): the content note before
   * play names the flashing lights; a player-chosen reduced-flashing setting
   * replaces the strobe with a steady, dim pulse; the capture skip covers the
   * screen scenes whole — with it on, no screen ever loads and the escape
   * gameplay and consequences still run. The default is the author's direction
   * at full strength; the safety settings are the player's to choose, never the
   * game's to choose for them. */
  screen: Object.freeze({
    source: 'author-supplied',
    title: 'Andrew Caldwell \u2014 \u201cI\u2019m Not Gay No More / I Am Delivered\u201d, COGIC 107th Holy Convocation (2014)',
    sourceClip: 'YouTube OFtMVY-uD-0 \u2014 the clip the author named first; he then supplied his own recordings of it (Amendment 2).',
    files: Object.freeze(['ward-screen/screen-1.mp4', 'ward-screen/screen-2.mp4', 'ward-screen/screen-3.mp4']),
    screens: 3,
    staggerSeconds: Object.freeze([0, 1, 2]),
    native: true,
    durationSeconds: 62.6,
    strobeBlockSeconds: 30,
    strobeGapSeconds: 0.6,
    reducedFlashingTreatment: 'no strobe \u2014 a steady, dim pulse over the room, at the repo\u2019s sunken-town flicker tempo',
    staging: 'Jordan restrained center-room, facing the three screens; movement locked; the player endures and answers \u2014 never performs.',
    audio: 'clip-primary',
    levels: Object.freeze([2, 4, 5, 6]),
    amendedByAuthorOrder: '2026-12-27',
  }),
  /* The scripted means of escape, and nothing else. */
  escapes: Object.freeze([
    Object.freeze({ id: 'request-help', label: 'Request help', requires: null }),
    Object.freeze({ id: 'boundary-statement', label: 'State a personal boundary', requires: null }),
    Object.freeze({ id: 'contact-reggie', label: 'Maintain contact with Reggie', requires: 'reggie' }),
    Object.freeze({ id: 'ally-escape', label: 'Ally-assisted escape', requires: 'reggie' }),
  ]),
  skipCinematicAvailable: true,       // from Level 1; skips the cinematic, never the escape or its consequences
  preservesRecord: true,
  changesWorth: false,
});

/* ---------------- the opening: the author's order, 2026-12-27 ----------------
 * "This video will start the game." Before the title card, before the
 * introduction, before Level 1, the game opens with the author's own
 * public-record footage: Howard Rice, then a deputy city clerk in Marilyn
 * Sanders' office, reading Ordinance 190902 into the record at the Finance,
 * Governance and Public Safety Committee, November 6, 2019 — the hearing
 * where the conversion-therapy ban was heard on its way to the floor. The
 * file is the author's screen recording of the public Granicus stream of
 * that hearing (the reading falls 57:31 into it), supplied by him directly
 * and shipped exactly as delivered. Provenance: author-supplied, public
 * record. The opening is a civic proceeding; it carries no content the
 * game's content note does not already cover, and the note is untouched.
 * Like every capture in this game, the opening is skippable; skipping it —
 * or its ending, or its failing to play — hands straight to the existing
 * introduction, and the game proceeds exactly as before. The recording is
 * HEVC-encoded, like the ward screens; browsers without HEVC support may
 * not play it natively. Nothing was transcoded. */
export const OPENING = Object.freeze({
  source: 'author-supplied',
  file: 'opening/ordinance-reading-190902.mp4',
  sha256: '76bb32d0c5ad55d471e6a8a9d80d4908bdbdbc53727a894a871caa7cc4685865',
  durationSeconds: 35.135,
  caption: 'Finance, Governance and Public Safety Committee \u2014 November 6, 2019. Ordinance 190902, read into the record.',
  provenance: 'The author\u2019s screen recording of the public Granicus stream of the Finance, Governance and Public Safety Committee, November 6, 2019; the reading of Ordinance 190902 falls 57:31 into the hearing. Public-record footage, supplied by the author.',
  skippable: true,
  amendedByAuthorOrder: '2026-12-27',
});

/** The ward screens' start schedule (Amendment 2): three of the author's own
 * recordings, one per screen, started 0s / 1s / 2s apart so the testimony
 * cascades over itself. Pure data — the player executes it. */
export function wardScreenSchedule() {
  return CAPTURE.screen.files.map((file, i) => Object.freeze({
    screen: i + 1, file, delaySeconds: CAPTURE.screen.staggerSeconds[i],
  }));
}

const r3 = (n) => Math.round(n * 1000) / 1000;

/** The strobe timeline (Amendment 2): 30-second blocks of strobe, tiled across
 * the scene, with a short blackout gap between blocks — each block runs a full
 * 30 seconds straight, then the light cuts before the next block slams on. */
export function wardStrobeBlocks(durationSeconds) {
  const blocks = [];
  let start = 0;
  while (start < durationSeconds) {
    const end = Math.min(start + CAPTURE.screen.strobeBlockSeconds, durationSeconds);
    blocks.push(Object.freeze({ start: r3(start), end: r3(end) }));
    start = end + CAPTURE.screen.strobeGapSeconds;
  }
  return blocks;
}

/** Is the strobe lit at time t of a scene that runs durationSeconds? */
export function wardStrobeAt(t, durationSeconds) {
  if (t < 0 || t >= durationSeconds) return false;
  return wardStrobeBlocks(durationSeconds).some((blk) => t >= blk.start && t < blk.end);
}

/** Which levels may capture, and how. Mirrors the book's own per-level capture column. */
export const CAPTURE_BY_LEVEL = Object.freeze({
  1: 'none', 2: 'eligible', 3: 'story', 4: 'central', 5: 'eligible',
  6: 'eligible-land', 7: 'none', 8: 'story-recovery', 9: 'checkpoint',
});

/* ---------------- the run: one player's passage through the nine ---------------- */
export const WORTH = 1; // the invariant. Jordan's worth is not a resource, a score, or a stake.

export function createRun() {
  return {
    worth: WORTH,
    record: [],            // [{ id, label, kind, level, anchor }] in the order gathered
    anchors: [],           // anchor ids proven, in the order proven
    allies: [],            // ally ids earned ('reggie' from Level 4, 'prospect' from Level 5, ...)
    captures: [],          // [{ level, recordHeld, escapedBy }]
    attention: {},         // level -> what the player noticed (Level 3 above all)
    carried: [],           // Level 1 keepsakes Jordan himself carries
    completed: [],         // levels completed, in order
    routeChanged: false,   // set by any capture; read by later levels' dialogue flags
    skipCaptureCinematic: false,
    reducedFlashing: false,   // player-chosen (Amendment 2 safety layer); the default is the author’s full-strength strobe
  };
}

const has = (list, id) => list.some((e) => e.id === id || e === id);

/** Bank a found thing in the Record. Idempotent: the record never double-counts. */
export function addRecord(state, entry) {
  if (!has(state.record, entry.id)) state.record.push(Object.freeze({ ...entry }));
  const anchor = ANCHORS[entry.anchor];
  if (anchor && !state.anchors.includes(anchor.id)) state.anchors.push(anchor.id);
  return state;
}

/** Earn an ally. Allies open capture escapes and later routes; they are never lost to a capture. */
export function addAlly(state, id) { if (!state.allies.includes(id)) state.allies.push(id); return state; }

/** The escape means open to this player, right now, given the allies actually made. */
export function escapeOptions(state) {
  return CAPTURE.escapes.filter((e) => !e.requires || state.allies.includes(e.requires));
}

/**
 * A capture happens. The Record is preserved in full; Jordan's worth is untouched;
 * the route changes. Returns the event so the player layer can stage the ward.
 */
export function applyCapture(state, level) {
  const mode = CAPTURE_BY_LEVEL[level];
  if (!mode || mode === 'none') throw new Error(`Level ${level} cannot capture (mode: ${mode})`);
  const ev = { level, mode, recordHeld: state.record.length, escapedBy: null };
  state.captures.push(ev);
  state.routeChanged = true;
  if (state.worth !== WORTH) throw new Error('worth invariant violated by capture');
  return ev;
}

/** The player escapes the ward by one of the scripted means. Record and worth ride through. */
export function applyEscape(state, escapeId) {
  const ev = state.captures[state.captures.length - 1];
  if (!ev || ev.escapedBy) throw new Error('no open capture to escape');
  if (!escapeOptions(state).some((e) => e.id === escapeId)) throw new Error(`escape not open: ${escapeId}`);
  ev.escapedBy = escapeId;
  if (state.worth !== WORTH) throw new Error('worth invariant violated by escape');
  return ev;
}

/** A step fails. The cost is position: resume at the level's checkpoint, record intact. */
export function failStep(state, scenario, stepId) {
  return { resumeAt: scenario.checkpoint || scenario.steps[0].id, failedStep: stepId, recordHeld: state.record.length, worth: state.worth };
}

/** A level closes: its found thing and its anchored truth enter the Record for good. */
export function completeLevel(state, scenario) {
  addRecord(state, { ...scenario.record, level: scenario.level, anchor: scenario.anchor });
  if (!state.completed.includes(scenario.level)) state.completed.push(scenario.level);
  return state;
}

/**
 * Level 9: assemble the testimony from what was actually gathered.
 * orderIds must all be in the Record (nothing testifies that was not found).
 * boundary is the player's own choice; every boundary is valid and none is scored.
 */
export function assembleTestimony(state, orderIds, boundary) {
  const byId = new Map(state.record.map((e) => [e.id, e]));
  for (const id of orderIds) if (!byId.has(id)) throw new Error(`testimony cites what was never gathered: ${id}`);
  const entries = orderIds.map((id) => byId.get(id));
  const anchorsPresented = [...new Set(entries.map((e) => e.anchor))];
  const targetsServed = [...new Set(anchorsPresented.flatMap((a) => ANCHORS[a]?.targets || []))].sort();
  return {
    entries, boundary,
    anchorsPresented,
    anchorsTotal: Object.keys(ANCHORS).length,
    targetsServed,
    complete: anchorsPresented.length === Object.keys(ANCHORS).length,
    gaps: Object.keys(ANCHORS).filter((a) => !anchorsPresented.includes(a)),
  };
}

/* ---------------- verbatim integrity ---------------- */
/** FNV-1a over every word of the book, in order. Pinned by the test battery. */
export function bookHash(BOOK) {
  const parts = [];
  const walk = (v) => { if (typeof v === 'string') parts.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(BOOK.title); walk(BOOK.lines); walk(BOOK.about); walk(BOOK.cast);
  for (const c of BOOK.chapters) for (const b of c.beats) walk(b);
  walk(BOOK.finale); walk(BOOK.notes);
  let h = 2166136261; const s = parts.join('\u0001');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Every quotable string in the book: dialogue lines and narration blocks alike. */
export function bookTexts(BOOK) {
  const out = new Set();
  const walk = (v) => { if (typeof v === 'string') out.add(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(BOOK.about); for (const c of BOOK.chapters) for (const b of c.beats) walk(b); walk(BOOK.finale);
  return out;
}

/* ---------------- scenario validation: the target test, as code ---------------- */
const BANNED = [
  { re: /\$\s?\d|USD|payment|checkout|crypto|bitcoin|wallet address/i, why: 'money/payment code or language' },
  { re: /campaign|vote for|candidate|elect(ion|ed)\b.*council/i, why: 'campaign content' },
  { re: /points for (kill|revenge)|score for (kill|revenge)|kill count/i, why: 'reward for killing/revenge' },
];

export function validateScenarios(scenarios, BOOK) {
  const problems = [];
  const texts = BOOK ? bookTexts(BOOK) : null;
  if (scenarios.length !== 9) problems.push(`expected 9 scenarios, got ${scenarios.length}`);
  const verbs = new Set(), thinks = new Set(), anchorsUsed = new Set(), targetsServed = new Set();
  scenarios.forEach((sc, i) => {
    const at = `L${sc.level} (${sc.title})`;
    if (sc.level !== i + 1) problems.push(`${at}: levels must run 1..9 in order`);
    if (!sc.verb || verbs.has(sc.verb)) problems.push(`${at}: primary verb missing or duplicated (${sc.verb})`);
    verbs.add(sc.verb);
    if (!sc.think || thinks.has(sc.think)) problems.push(`${at}: thinking verb missing or duplicated (${sc.think})`);
    thinks.add(sc.think);
    if (!sc.objective) problems.push(`${at}: no objective`);
    if (!Array.isArray(sc.steps) || !sc.steps.length) problems.push(`${at}: no steps`);
    for (const st of sc.steps || []) {
      if (!st.kind || !st.label) problems.push(`${at}: a step lacks kind/label`);
      if (!st.loop || !st.loop.action || !st.loop.fail || !st.loop.end) problems.push(`${at}/${st.id}: loop incomplete (needs action, fail, end)`);
      if (st.handsOn !== true) problems.push(`${at}/${st.id}: step is not hands-on`);
    }
    if (!sc.failPath) problems.push(`${at}: no fail path`);
    if (!sc.ending) problems.push(`${at}: no ending`);
    const anchor = ANCHORS[sc.anchor];
    if (!anchor) problems.push(`${at}: unknown anchor ${sc.anchor}`);
    else {
      if (anchorsUsed.has(anchor.id)) problems.push(`${at}: anchor ${anchor.id} already used by another level`);
      anchorsUsed.add(anchor.id);
      if (!SOURCES[anchor.source]) problems.push(`${at}: anchor source ${anchor.source} is not a companion-doc source`);
      for (const t of anchor.targets) targetsServed.add(t);
    }
    const declared = new Set(sc.targets || []);
    for (const t of anchor?.targets || []) if (!declared.has(t)) problems.push(`${at}: declared targets omit anchor target ${t}`);
    if (!declared.size) problems.push(`${at}: serves no target (a\u2013d) \u2014 fails the target test`);
    if (CAPTURE_BY_LEVEL[sc.level] !== sc.capture) problems.push(`${at}: capture mode ${sc.capture} disagrees with the book (${CAPTURE_BY_LEVEL[sc.level]})`);
    if (!sc.record || !sc.record.id || !sc.record.label) problems.push(`${at}: no record entry`);
    if (texts) {
      const allQuotes = [...(sc.quotes || []),
        ...(sc.steps || []).flatMap((st) => [st.quote, ...(st.exchanges || []).map((e) => e.quote), ...(st.fragments || []).map((f) => f.quote)].filter(Boolean))];
      for (const q of allQuotes) if (!texts.has(q.text)) problems.push(`${at}: quote not verbatim in the book: "${String(q.text).slice(0, 60)}..."`);
    }
    if (CAPTURE.screen.levels.includes(sc.level) && sc.capture === 'none') problems.push(`${at}: ward screen staged in a level that cannot capture`);
    if (sc.level === 4 && !(sc.steps || []).some((st) => st.kind === 'endure' && st.screen)) problems.push(`${at}: the ward level must stage the screen (endure step)`);
    const blob = JSON.stringify(sc);
    for (const b of BANNED) if (b.re.test(blob)) problems.push(`${at}: banned content \u2014 ${b.why}`);
  });
  for (const t of ['a', 'b', 'c', 'd']) if (!targetsServed.has(t)) problems.push(`target ${t} is never served by any level`);
  if (anchorsUsed.size !== 9) problems.push(`expected 9 distinct anchors, got ${anchorsUsed.size}`);
  return problems;
}
