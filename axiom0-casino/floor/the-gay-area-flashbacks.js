/**
 * THE GAY AREA — the flashback bank. The author's order, 2026-12-27: the
 * long council-session reel "can be chopped up and replayed for flash backs
 * an on the run from hell." The master reel is the author's screen recording
 * of the public Granicus stream of the Council Legislative Session,
 * November 14, 2019 — the session where Ordinance 190902 passed — held
 * byte-identical and untouched under the author's standing raw-capture
 * rule. The chopping the author directed happens HERE, as data: timestamped
 * source ranges into the one master file, played back by seek-and-stop.
 * No derivative clip files exist.
 *
 * THE CUT MAP was built from the master itself: ffmpeg silence analysis of
 * its audio (speech segments at −25 dB / 0.5 s, sub-pauses at −20 dB /
 * 0.4 s) plus frame inspection for the camera's two shots — the clerk's
 * lectern (the reading) and the wide chamber. No transcription tooling was
 * available locally, so no cut is labeled with words it cannot be heard to
 * say: labels name the shot and the moment's place in the item, nothing
 * more. The full analysis record is docs/scripts/the-gay-area/
 * flashback-cut-map-2026-12-27.md.
 *
 * Flashback eligibility: a flashback surfaces DURING a run beat and must
 * recede without breaking it, so only cuts of 15 seconds or less are
 * eligible. The longer cuts stay in the bank as record — the whole item,
 * held — flagged ineligible with the reason.
 */

export const REEL = Object.freeze({
  source: 'author-supplied',
  file: 'flashback/council-session-2019-11-14-reel.mp4',
  sha256: '74e71f10f1b70b1ac7540c1bb450d5d2c88f34d77dcd6ab50082263e27341c7b',
  bytes: 50721166,
  durationSeconds: 200.103,
  provenance: 'The author\u2019s screen recording of the public Granicus stream of the Council Legislative Session, November 14, 2019 \u2014 the session where Ordinance 190902 passed. Public-record footage, supplied by the author; the master ships exactly as delivered.',
  amendedByAuthorOrder: '2026-12-27',
});

const cut = (id, start, end, shot, label, flashback) => Object.freeze({
  id, start, end, shot, label, flashback,
  ...(flashback ? {} : { flashbackReason: 'long-form bank record \u2014 held whole, not a flashback beat' }),
});

/* Source ranges are speech bounds from the silence analysis; cuts never
 * overlap and never leave the master's duration. The camera holds the
 * clerk's lectern until ~2:06, cuts wide to the chamber until ~3:12, and
 * returns to the lectern for the close. */
export const FLASHBACK_CUTS = Object.freeze([
  cut('FB-01', 2.892, 17.792, 'lectern', 'The reading opens \u2014 the clerk\u2019s lectern, the ordinance entering the record', true),
  cut('FB-02', 18.294, 31.194, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-03', 31.996, 46.280, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-04', 46.867, 55.282, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-05', 55.959, 61.581, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-06', 62.179, 69.960, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-07', 70.643, 80.469, 'lectern', 'The reading \u2014 the clerk\u2019s lectern, short exchanges', true),
  cut('FB-08', 81.158, 85.165, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-09', 85.624, 90.952, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-10', 91.360, 93.873, 'lectern', 'The reading \u2014 the clerk\u2019s lectern', true),
  cut('FB-11', 94.477, 118.000, 'lectern', 'The reading, unbroken \u2014 a long window of the continuous passage', false),
  cut('FB-12', 118.000, 142.218, 'lectern-to-wide', 'The reading, unbroken \u2014 the camera leaves the lectern for the chamber mid-passage', false),
  cut('FB-13', 142.703, 150.073, 'wide', 'The chamber, wide \u2014 the reading carries over the room', true),
  cut('FB-14', 150.541, 157.443, 'wide', 'The chamber, wide \u2014 the reading carries over the room', true),
  cut('FB-15', 158.363, 169.957, 'wide', 'The chamber, wide \u2014 the session takes the item up', true),
  cut('FB-16', 170.505, 192.418, 'wide', 'The chamber, wide \u2014 the closing minutes of the item', false),
  cut('FB-17', 193.255, 200.103, 'lectern', 'The lectern again \u2014 the record closes the item', true),
]);

/** The step kinds that are the run: fleeing, pursued, timed, or driving out.
 * A flashback may surface on these beats and no others. */
export const FLASHBACK_KINDS = Object.freeze(['sprint', 'drive', 'escort', 'stealth', 'route', 'swim', 'flight']);

/** District presets for the scenes whose own text anchors them to a
 * district (the scenario module is the evidence): Level 2 walks 39th and
 * Summit in the rain; Levels 3 and 5 run the Prospect corridor \u2014 Troost's
 * sodium light is that corridor's preset; Level 8 flies the Crossroads.
 * Every other level carries no district key, and the ward never does: the
 * theater path passes no district, exactly as before. Keys are
 * kc_district_presets.js keys, resolved through the staged preset wiring. */
export const LEVEL_DISTRICTS = Object.freeze({
  2: 'thirty_ninth_rain',
  3: 'troost_sodium',
  5: 'troost_sodium',
  8: 'crossroads_steel',
});

export function eligibleFlashbacks() {
  return FLASHBACK_CUTS.filter((c) => c.flashback);
}

/** Deterministic rotation through the eligible cuts. */
export function nextFlashback(cursor = 0) {
  const pool = eligibleFlashbacks();
  const cut = pool[Math.abs(cursor) % pool.length];
  return { cut, nextCursor: (Math.abs(cursor) + 1) % pool.length };
}
